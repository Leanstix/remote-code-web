import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './icons';
import { Choice, touchScreen } from './ui';
import type { WindowFrame } from './useRelay';
import { FIT, MAX_SCALE, inside, pictureSize, settle, toPicture, zoomAt, type Point, type Size, type View } from './viewport';

type Props = {
  frame: WindowFrame | null;
  interactive: boolean;
  // Where the mode and zoom buttons go, so that they never cover the picture.
  toolbar: HTMLElement | null;
  onPointer(x: number, y: number, button: 'left' | 'right', frameId: number): void;
  onScroll(x: number, y: number, deltaX: number, deltaY: number): void;
  onDrag(points: Point[], durationMs: number, frameId: number): void;
};
type Gesture = { kind: 'press' | 'drag' | 'pan' | 'scroll' | 'pinch' | 'done'; start: Point; last: Point; started: number; frameId: number;
  points: Point[]; outside: boolean; rest: Point; pinch?: { view: View; middle: Point; spread: number }; hold?: ReturnType<typeof setTimeout> };
type Mode = 'use' | 'drag' | 'look';
const STEP = 1.5, TOUCH_SCROLL = 24, WHEEL_SCROLL = 40;

export function WindowView({ frame, interactive, toolbar, onPointer, onScroll, onDrag }: Props) {
  const surface = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<Size>({ width: 0, height: 0 });
  const [view, setView] = useState<View>(FIT);
  const [mode, setMode] = useState<Mode>('use');
  const moving = mode === 'look', selecting = mode === 'drag';
  const [notice, setNotice] = useState('');
  const gesture = useRef<Gesture | null>(null);
  const fingers = useRef(new Map<number, Point>());
  const picture = { width: frame?.width ?? 1, height: frame?.height ?? 1 };
  const measured = room.width > 0 && room.height > 0;
  const shown = measured ? settle(view, room, picture) : FIT;
  const size = measured ? pictureSize(shown.scale, room, picture) : { width: 0, height: 0 };
  const zoomed = shown.scale > 1;
  const touch = fingers.current.size > 0;

  useEffect(() => {
    const element = surface.current!;
    const observer = new ResizeObserver(() => setRoom({ width: element.clientWidth, height: element.clientHeight }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => { cancel(); }, [frame?.sourceId, frame?.width, frame?.height, interactive]);

  function cancel() { clearTimeout(gesture.current?.hold); gesture.current = null; }
  function at(event: { clientX: number; clientY: number }): Point {
    const bounds = surface.current!.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  }
  const locate = (position: Point) => toPicture(position, view, room, picture);
  const zoom = (factor: number, position = { x: room.width / 2, y: room.height / 2 }) =>
    setView(current => zoomAt(current, settle(current, room, picture).scale * factor, position, room, picture));
  const pan = (x: number, y: number) => setView(current => {
    const now = settle(current, room, picture);
    return settle({ ...now, x: now.x + x, y: now.y + y }, room, picture);
  });

  const wheel = useRef<(event: WheelEvent) => void>(() => {});
  wheel.current = event => {
    event.preventDefault();
    if (!frame) return;
    const position = at(event), unit = event.deltaMode === 0 ? 1 : WHEEL_SCROLL;
    if (event.ctrlKey) { zoom(Math.exp(-event.deltaY * unit / 200), position); return; }
    if (!interactive || moving) { pan(-event.deltaX * unit, -event.deltaY * unit); return; }
    const spot = locate(position);
    const steps = (value: number) => Math.sign(value) * Math.min(20, Math.ceil(Math.abs(value * unit) / WHEEL_SCROLL));
    if (inside(spot) && (event.deltaX || event.deltaY)) onScroll(spot.x, spot.y, steps(event.deltaX), steps(event.deltaY));
  };
  useEffect(() => {
    const listen = (event: WheelEvent) => wheel.current(event);
    const element = surface.current!;
    element.addEventListener('wheel', listen, { passive: false });
    return () => element.removeEventListener('wheel', listen);
  }, []);

  function down(event: PointerEvent<HTMLDivElement>) {
    if (!frame || event.button === 2) return;
    const position = at(event);
    event.currentTarget.setPointerCapture(event.pointerId);
    setNotice('');
    const isTouch = event.pointerType === 'touch';
    if (isTouch) {
      fingers.current.set(event.pointerId, position);
      if (fingers.current.size > 1) { cancel(); gesture.current = { ...begin(position), kind: 'pinch', pinch: { view: shown, ...grip() } }; return; }
    }
    gesture.current = begin(position);
    if (event.button === 1) { event.preventDefault(); gesture.current.kind = 'pan'; return; }
    if (moving) gesture.current.kind = 'pan';
    else if (isTouch && interactive && !selecting) {
      const current = gesture.current;
      current.hold = setTimeout(() => {
        if (gesture.current !== current || current.kind !== 'press') return;
        current.kind = 'done'; const spot = current.points[0];
        if (inside(spot)) { navigator.vibrate?.(15); onPointer(spot.x, spot.y, 'right', current.frameId); }
      }, 500);
    }
  }
  function grip() {
    const [a, b] = [...fingers.current.values()];
    return { middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, spread: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
  }
  function begin(position: Point): Gesture {
    return { kind: 'press', start: position, last: position, started: Date.now(), frameId: frame!.frameId,
      points: [locate(position)], outside: !inside(locate(position)), rest: { x: 0, y: 0 } };
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const current = gesture.current;
    if (!current) return;
    const position = at(event), step = { x: position.x - current.last.x, y: position.y - current.last.y };
    if (current.kind === 'pinch') {
      if (!fingers.current.has(event.pointerId)) return;
      fingers.current.set(event.pointerId, position);
      if (fingers.current.size < 2) return;
      // Measured from where the pinch began, so the picture cannot drift away from the fingers.
      const { view: first, middle, spread } = current.pinch!, now = grip();
      const grown = zoomAt(first, first.scale * now.spread / spread, middle, room, picture);
      setView(settle({ ...grown, x: grown.x + now.middle.x - middle.x, y: grown.y + now.middle.y - middle.y }, room, picture));
      return;
    }
    const isTouch = event.pointerType === 'touch';
    if (current.kind === 'press' && Math.hypot(position.x - current.start.x, position.y - current.start.y) >= (isTouch ? 10 : 5)) {
      clearTimeout(current.hold);
      current.kind = isTouch && !selecting ? zoomed || !interactive ? 'pan' : 'scroll' : interactive ? 'drag' : 'pan';
    }
    if (current.kind === 'pan') pan(step.x, step.y);
    if (current.kind === 'scroll') {
      current.rest.x -= step.x; current.rest.y -= step.y;
      const steps = { x: Math.trunc(current.rest.x / TOUCH_SCROLL), y: Math.trunc(current.rest.y / TOUCH_SCROLL) };
      if ((steps.x || steps.y) && !current.outside) {
        current.rest.x -= steps.x * TOUCH_SCROLL; current.rest.y -= steps.y * TOUCH_SCROLL;
        const bound = (value: number) => Math.max(-20, Math.min(20, value));
        onScroll(current.points[0].x, current.points[0].y, bound(steps.x), bound(steps.y));
      }
    }
    if (current.kind === 'drag') {
      const spot = locate(position);
      if (!inside(spot)) current.outside = true;
      else {
        if (current.points.length >= 64) current.points = current.points.filter((_point, index) => index % 2 === 0);
        current.points.push(spot);
      }
    }
    current.last = position;
  }
  function up(event: PointerEvent<HTMLDivElement>) {
    const current = gesture.current;
    if (current?.kind !== 'pinch') move(event);
    fingers.current.delete(event.pointerId);
    if (!current) return;
    if (current.kind === 'pinch') { if (fingers.current.size === 0) cancel(); return; }
    cancel();
    if (current.kind === 'press' && interactive && !current.outside) onPointer(current.points[0].x, current.points[0].y, 'left', current.frameId);
    if (current.kind !== 'drag') return;
    if (current.outside) { setNotice('Drag cancelled outside the shared window.'); return; }
    if (current.points.length > 1) onDrag(current.points, Math.max(100, Math.min(3000, Date.now() - current.started)), current.frameId);
  }

  const help = { use: touchScreen() ? 'Tap, swipe and hold work on the window.' : 'Clicks, drags and scrolling go to the window. Click it, then type.',
    drag: 'Drag to select text or move things in the window.', look: 'Dragging moves the picture only. Nothing reaches the window.' }[mode];
  const tools = <>
    {interactive && <><Choice label="Mode" value={mode} onChange={setMode} options={[['use', touchScreen() ? 'Tap' : 'Click'], ['drag', 'Drag', 'touch-only'], ['look', 'Look around']]} />
      <p className="mode-help">{help}</p></>}
    <div className="zoom-tools" role="group" aria-label="View">
      <button type="button" className="b icon-only" aria-label="Zoom out" disabled={!zoomed} onClick={() => zoom(1 / STEP)}><Icon name="minus" /></button>
      <button type="button" className="b fit" aria-label="Fit window to screen" disabled={!zoomed} onClick={() => setView(FIT)}>{zoomed ? `${Math.round(shown.scale * 100)}%` : 'Fit'}</button>
      <button type="button" className="b icon-only" aria-label="Zoom in" disabled={shown.scale >= MAX_SCALE} onClick={() => zoom(STEP)}><Icon name="plus" /></button>
    </div></>;
  return <div className="window-stage">
    <div ref={surface} className={`window-surface${moving ? ' moving' : interactive ? ' interactive' : ''}`}
      onPointerDown={down} onPointerMove={move} onPointerUp={up}
      onPointerCancel={event => { fingers.current.delete(event.pointerId); cancel(); }}
      onContextMenu={event => {
        event.preventDefault();
        // Touch screens report a long press here too; it is already handled above.
        if (!frame || !interactive || moving || touch || gesture.current) return;
        const spot = locate(at(event)); if (inside(spot)) onPointer(spot.x, spot.y, 'right', frame.frameId);
      }}>
      {frame ? <img src={`data:image/jpeg;base64,${frame.jpeg}`} alt="Shared application window" draggable={false}
        style={{ width: size.width, height: size.height, transform: `translate(${shown.x}px, ${shown.y}px)` }} />
        : <p className="stage-message" role="status">Waiting for the picture from your computer…</p>}
    </div>
    {toolbar && createPortal(tools, toolbar)}
    {notice && <p className="stage-notice" role="status">{notice}</p>}
  </div>;
}
