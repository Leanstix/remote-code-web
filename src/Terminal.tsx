import { useEffect, useState, type FormEvent } from 'react';
import { useRelay } from './useRelay';
import { WindowView } from './WindowView';
import { Shortcuts } from './Shortcuts';

export function Terminal({ token }: { token: string }) {
  const relay = useRelay(token);
  const [draft, setDraft] = useState('');
  const [enter, setEnter] = useState(true);
  useEffect(() => { if (relay.undelivered) setDraft(current => current || relay.undelivered!.text); }, [relay.undelivered]);
  const windowSelected = relay.selected?.kind === 'window';
  function submit(event: FormEvent) {
    event.preventDefault();
    if (relay.input(draft, windowSelected ? enter : true)) setDraft('');
  }
  return <section className="live-workspace">
    <div className="section-heading"><h2>Shared sources</h2><span className="connection">{relay.status}</span></div>
    <div className="live-grid"><aside className="card source-list">
      {relay.sources.length === 0 && <><h3>Waiting for your workstation</h3><p>Choose an application window or terminal on your computer.</p>
        <code>remote-code windows<br/>remote-code share --window WINDOW_ID</code><small>Terminal sharing is available through remote-code panes.</small></>}
      {relay.sources.map(source => <button key={source.deviceId + source.id}
        className={relay.selected?.id === source.id && relay.selected.deviceId === source.deviceId ? 'source active' : 'source'}
        onClick={() => relay.select(source)}><div><strong>{source.name}</strong><small>{source.deviceName}
          {' · '}{source.interactive ? 'Interactive' : 'View only'}</small></div><span>→</span></button>)}
    </aside><div className="terminal-panel"><div className="terminal-heading"><span>{relay.selected?.name ?? 'Shared source'}</span>
      <small>{relay.ready ? 'Live' : 'Awaiting connection'}</small></div>
      {windowSelected ? <WindowView frame={relay.frame} interactive={relay.ready && !!relay.selected?.interactive} busy={relay.pending}
        onPointer={relay.pointer} onScroll={relay.scroll} onDrag={relay.drag} /> : <pre aria-label="Terminal output" tabIndex={0}>{relay.text || (relay.selected ? 'Waiting for terminal output…' : 'Select a shared source to see its output.')}</pre>}
      <div className="terminal-keys">{['Up', 'Down', 'Left', 'Right', 'Tab', 'Space', 'Enter', 'Escape', 'C-c'].map(key =>
        <button key={key} disabled={!relay.ready || !relay.selected?.interactive || relay.pending}
          onClick={() => relay.pressKey(key)}>{key === 'C-c' ? (windowSelected ? 'Ctrl+C' : 'Interrupt') : key}</button>)}</div>
      <Shortcuts enabled={relay.ready && !!relay.selected?.interactive && !relay.pending} onKey={relay.pressKey} />
      <form className="composer" onSubmit={submit}><textarea autoCapitalize="off" autoCorrect="off" spellCheck={false} aria-label={windowSelected ? 'Text for application' : 'Message to terminal'} placeholder="Send a follow-up or answer…" rows={3}
        value={draft} onChange={event => setDraft(event.target.value)} maxLength={8000}
        onKeyDown={event => { if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
          event.preventDefault(); event.currentTarget.form?.requestSubmit();
        } }}
        disabled={!relay.ready || !relay.selected?.interactive || relay.pending} required />
        <button className="primary" disabled={!relay.ready || !relay.selected?.interactive || relay.pending || !draft}>Send ↵</button></form>
      {windowSelected && relay.selected?.interactive && <label className="enter-option"><input type="checkbox" checked={enter}
        onChange={event => setEnter(event.target.checked)} />Press Enter after typing</label>}
      <div className="delivery" role="status">{relay.notice || (windowSelected
        ? relay.selected?.interactive ? 'Tap a field in the shared window before typing.' : 'This window is shared for viewing.'
        : 'Sending enters your text into the selected terminal and presses Enter.')}</div>
    </div></div>
  </section>;
}
