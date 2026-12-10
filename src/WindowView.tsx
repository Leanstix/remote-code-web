import { useState, type MouseEvent } from 'react';
import type { WindowFrame } from './useRelay';

type Props = {
  frame: WindowFrame | null;
  interactive: boolean;
  onPointer(x: number, y: number, button: 'left' | 'right'): void;
};

export function WindowView({ frame, interactive, onPointer }: Props) {
  const [zoom, setZoom] = useState(1);
  function pointer(event: MouseEvent<HTMLImageElement>, button: 'left' | 'right') {
    if (!interactive) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    onPointer((event.clientX - bounds.left) / bounds.width, (event.clientY - bounds.top) / bounds.height, button);
  }
  return <><div className="window-tools">
    <button disabled={zoom <= 1} onClick={() => setZoom(value => Math.max(1, value - 0.5))}>Zoom out</button>
    <span aria-live="polite">{zoom * 100}%</span>
    <button disabled={zoom >= 4} onClick={() => setZoom(value => Math.min(4, value + 0.5))}>Zoom in</button>
  </div><div className="window-surface">
    {frame ? <img src={`data:image/jpeg;base64,${frame.jpeg}`} alt="Shared application window"
      draggable={false} width={frame.width} height={frame.height}
      className={interactive ? 'interactive-window' : ''} style={{ width: `${zoom * 100}%` }}
      onClick={event => pointer(event, 'left')}
      onContextMenu={event => { event.preventDefault(); pointer(event, 'right'); }} />
      : <p role="status">Waiting for the selected application window…</p>}
  </div></>;
}
