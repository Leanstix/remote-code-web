import { useState, type FormEvent } from 'react';
import { useRelay } from './useRelay';

export function Terminal({ token }: { token: string }) {
  const relay = useRelay(token);
  const [draft, setDraft] = useState('');
  function submit(event: FormEvent) {
    event.preventDefault();
    if (relay.input(draft)) setDraft('');
  }
  return <section className="live-workspace">
    <div className="section-heading"><h2>Shared sources</h2><span className="connection">{relay.status}</span></div>
    <div className="live-grid"><aside className="card source-list">
      {relay.sources.length === 0 && <><h3>Waiting for your workstation</h3><p>Choose a terminal on your computer to share here.</p>
        <code>remote-code panes<br/>remote-code share --pane %0</code><small>Add --interactive to allow remote input.</small></>}
      {relay.sources.map(source => <button key={source.deviceId + source.id}
        className={relay.selected?.id === source.id && relay.selected.deviceId === source.deviceId ? 'source active' : 'source'}
        onClick={() => relay.select(source)}><div><strong>{source.name}</strong><small>{source.deviceName}
          {' · '}{source.interactive ? 'Interactive' : 'View only'}</small></div><span>→</span></button>)}
    </aside><div className="terminal-panel"><div className="terminal-heading"><span>{relay.selected?.name ?? 'Terminal'}</span>
      <small>{relay.ready ? 'Live' : 'Awaiting connection'}</small></div>
      <pre aria-label="Terminal output" tabIndex={0}>{relay.text || (relay.selected ? 'Waiting for terminal output…' : 'Select a shared source to see its output.')}</pre>
      <div className="terminal-keys">{['Up', 'Down', 'Left', 'Right', 'Tab', 'Space', 'Enter', 'Escape', 'C-c'].map(key =>
        <button key={key} disabled={!relay.ready || !relay.selected?.interactive || relay.pending}
          onClick={() => relay.pressKey(key)}>{key === 'C-c' ? 'Interrupt' : key}</button>)}</div>
      <form className="composer" onSubmit={submit}><input aria-label="Message to terminal" placeholder="Send a follow-up or answer…"
        value={draft} onChange={event => setDraft(event.target.value)} maxLength={8000}
        disabled={!relay.ready || !relay.selected?.interactive || relay.pending} required />
        <button className="primary" disabled={!relay.ready || !relay.selected?.interactive || relay.pending || !draft}>Send ↵</button></form>
      <div className="delivery" role="status">{relay.notice || 'Sending enters your text into the selected terminal and presses Enter.'}</div>
    </div></div>
  </section>;
}
