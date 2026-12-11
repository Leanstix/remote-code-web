import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { WindowFrame } from './useRelay';

type Point = { x: number; y: number };
type Props = {
  frame: WindowFrame | null;
  interactive: boolean;
  busy: boolean;
  onPointer(x: number, y: number, button: 'left' | 'right'): void;
  onScroll(x: number, y: number, deltaX: number, deltaY: number): void;
  onDrag(points: Point[], durationMs: number, frameId: number): void;
};

type Gesture = { points: Point[]; frameId: number; started: number; x: number; y: number; outside: boolean };
export function WindowView({ frame, interactive, busy, onPointer, onScroll, onDrag }: Props) {
  const [zoom, setZoom] = useState(1);
  const [control, setControl] = useState(true);
  const [notice, setNotice] = useState('');
  const image = useRef<HTMLImageElement>(null);
  const gesture = useRef<Gesture | null>(null);
  function point(clientX: number, clientY: number) {
    const bounds = image.current!.getBoundingClientRect();
    return { x: (clientX - bounds.left) / bounds.width, y: (clientY - bounds.top) / bounds.height };
  }
  useEffect(() => {
    const element = image.current;
    if (!element) return;
    const wheel = (event: WheelEvent) => {
      if (!interactive || !control || event.altKey) return;
      event.preventDefault();
      if (busy) return;
      const position = point(event.clientX, event.clientY);
      const steps = (value: number) => Math.sign(value) * Math.min(20, Math.ceil(Math.abs(value) / (event.deltaMode === 0 ? 40 : 1)));
      if (event.deltaX || event.deltaY) onScroll(position.x, position.y, steps(event.deltaX), steps(event.deltaY));
    };
    element.addEventListener('wheel', wheel, { passive: false });
    return () => element.removeEventListener('wheel', wheel);
  }, [frame?.sourceId, interactive, control, busy, onScroll]);
  useEffect(() => { gesture.current = null; }, [frame?.sourceId, frame?.width, frame?.height, interactive, control]);
  function start(event: PointerEvent<HTMLImageElement>) {
    if (!interactive || !control || busy || event.button !== 0 || !frame) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { points: [point(event.clientX, event.clientY)], frameId: frame.frameId,
      started: Date.now(), x: event.clientX, y: event.clientY, outside: false };
    setNotice('');
  }
  function move(event: PointerEvent<HTMLImageElement>) {
    const current = gesture.current;
    if (!current) return;
    const value = point(event.clientX, event.clientY);
    if (value.x < 0 || value.x > 1 || value.y < 0 || value.y > 1) { current.outside = true; return; }
    if (current.points.length >= 64) current.points = current.points.filter((_point, index) => index % 2 === 0);
    current.points.push(value);
  }
  function end(event: PointerEvent<HTMLImageElement>) {
    const current = gesture.current;
    if (!current) return;
    move(event); gesture.current = null;
    if (current.outside) { setNotice('Drag cancelled outside the shared window.'); return; }
    if (Math.hypot(event.clientX - current.x, event.clientY - current.y) < 5) {
      const value = current.points[0]; onPointer(value.x, value.y, 'left');
    } else {
      const duration = Math.max(100, Math.min(3000, Date.now() - current.started));
      onDrag(current.points, duration, current.frameId);
    }
  }
  return <><div className="window-tools">
    {interactive && <button aria-pressed={!control} onClick={() => setControl(value => !value)}>{control ? 'Pan preview' : 'Control app'}</button>}
    <button disabled={zoom <= 1} onClick={() => setZoom(value => Math.max(1, value - 0.5))}>Zoom out</button>
    <span aria-live="polite">{zoom * 100}%</span>
    <button disabled={zoom >= 4} onClick={() => setZoom(value => Math.min(4, value + 0.5))}>Zoom in</button>
  </div><div className="window-surface">
    {frame ? <img ref={image} src={`data:image/jpeg;base64,${frame.jpeg}`} alt="Shared application window"
      draggable={false} width={frame.width} height={frame.height}
      className={interactive && control ? 'interactive-window' : ''}
      style={{ width: `${zoom * 100}%`, touchAction: interactive && control ? 'none' : 'auto' }}
      onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={() => { gesture.current = null; }}
      onContextMenu={event => { event.preventDefault(); if (interactive && control && !busy) {
        const value = point(event.clientX, event.clientY); onPointer(value.x, value.y, 'right');
      } }} /> : <p role="status">Waiting for the selected application window…</p>}
  </div>{notice && <p className="delivery" role="status">{notice}</p>}</>;
}
