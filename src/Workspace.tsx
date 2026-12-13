import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { readKey } from './keyboard';
import { useRelay } from './useRelay';
import { WindowView } from './WindowView';
import { Shortcuts } from './Shortcuts';

const touchScreen = () => matchMedia('(pointer: coarse)').matches;
type Props = { token: string; account?: ReactNode; home?: ReactNode };

export function Workspace({ token, account, home }: Props) {
  const relay = useRelay(token);
  const { selected, interactive } = relay;
  const [draft, setDraft] = useState('');
  const [enter, setEnter] = useState(true);
  const [keys, setKeys] = useState(() => touchScreen() && innerHeight > 480);
  const [toolbar, setToolbar] = useState<HTMLElement | null>(null);
  const [typing, setTyping] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const windowFocus = useRef<HTMLDivElement>(null);
  const output = useRef<HTMLPreElement>(null);
  const following = useRef(true);
  const windowSelected = selected?.kind === 'window';
  const chatSelected = selected?.kind === 'chat';
  const workspaceSelected = selected?.aiWorkspace === true;
  const parent = relay.sources.find(source => source.aiWorkspace && source.id === selected?.workspaceId && source.deviceId === selected?.deviceId);
  const connected = relay.status === 'Connected';
  useEffect(() => { if (relay.undelivered) setDraft(current => current || relay.undelivered!.text); }, [relay.undelivered]);
  useEffect(() => { following.current = true; setTyping(false); }, [selected?.id, selected?.deviceId]);
  // The newest output is at the bottom; stop following only while the reader has scrolled up.
  useEffect(() => { if (output.current && following.current) output.current.scrollTop = output.current.scrollHeight; }, [relay.text]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (draft && relay.input(draft, windowSelected ? enter : true)) setDraft('');
  }
  function press(event: KeyboardEvent) {
    if (chatSelected || !interactive || event.nativeEvent.isComposing || (event.target as HTMLElement).closest('button')) return;
    if (event.shiftKey && event.key === 'Escape') { (event.target as HTMLElement).blur(); return; }
    const typed = readKey(event.nativeEvent);
    if (!typed) return;
    // Selected terminal text is copied here, where the reader is, instead of interrupting the session.
    if ('key' in typed && typed.key === 'C' && !windowSelected && getSelection()?.toString()) return;
    event.preventDefault();
    if ('text' in typed) relay.type(typed.text); else relay.pressKey(typed.key, typed.modifiers, event.repeat);
  }
  const capture = interactive && !chatSelected ? { tabIndex: 0, onKeyDown: press, onFocus: () => setTyping(true), onBlur: () => setTyping(false) } : { tabIndex: 0 };

  return <div className={selected ? 'app viewing' : 'app'}>
    <aside className="sidebar">
      <button type="button" className="brand" onClick={relay.clear}>Remote Code</button>
      <p className={connected ? 'connection' : 'connection offline'} role="status">{relay.status}</p>
      <h2>Shared now</h2>
      <nav className="sources" aria-label="Shared now">
        {relay.sources.map(source => <button type="button" key={source.deviceId + source.id}
          className={selected?.id === source.id && selected.deviceId === source.deviceId ? 'source active' : 'source'}
          onClick={() => relay.select(source)}>
          <strong>{source.name}</strong>
          <small>{source.deviceName} · {source.aiWorkspace ? 'AI workspace' : source.kind === 'window' ? 'Window' : source.kind === 'chat' ? 'AI session' : 'Terminal'}{source.interactive ? '' : ' · View only'}</small>
        </button>)}
        {relay.sources.length === 0 && <div className="empty"><h3>Nothing shared yet</h3>
          <p>Share a terminal or window from your computer and it appears here.</p></div>}
      </nav>
      {account}
    </aside>
    {selected ? <main className="session" ref={stage}>
      <header className="session-bar">
        <button type="button" className="back" aria-label="Back to shared list" onClick={relay.clear}>‹</button>
        <div className="session-name"><h1>{selected.name}</h1>
          <small>{selected.deviceName}{' · '}{!relay.ready ? connected ? 'Opening…' : relay.status : interactive ? selected.keepUnlocked ? 'Live · Stays unlocked' : 'Live' : 'Live · View only'}</small></div>
        {!touchScreen() && <div className="view-tools" ref={setToolbar} />}
        {parent && <button type="button" onClick={() => relay.select(parent)}>AI workspace</button>}
        {interactive && selected.keepUnlocked !== undefined && <button type="button" aria-pressed={selected.keepUnlocked} aria-label="Keep computer unlocked"
          title="Stop the computer locking itself while this window is shared. Anyone at it can use it." onClick={() => relay.keepUnlocked(!selected.keepUnlocked)}>
          {selected.keepUnlocked ? '🔓' : '🔒'}<span className="mouse-only"> Keep unlocked</span></button>}
        {interactive && !chatSelected && <button type="button" aria-pressed={keys} onClick={() => setKeys(value => !value)}>Keys</button>}
        {document.fullscreenEnabled && <button type="button" className="mouse-only" onClick={() => void (document.fullscreenElement
          ? document.exitFullscreen() : stage.current?.requestFullscreen())}>Full screen</button>}
      </header>
      <div className={typing && !windowSelected ? 'stage typing' : 'stage'}>
        {workspaceSelected ? <section className="ai-workspace" aria-label="AI workspace">
          <p>{relay.text || 'Loading conversations…'}</p>
          <div className="ai-actions">
            <button type="button" disabled={!interactive || relay.pending} onClick={() => relay.manage('/new claude')}>New Claude Code</button>
            <button type="button" disabled={!interactive || relay.pending} onClick={() => relay.manage('/new codex')}>New Codex</button>
            <button type="button" disabled={!interactive || relay.pending} onClick={() => relay.manage('/refresh')}>Refresh conversations</button>
          </div>
          <h2>Continue a conversation</h2>
          {relay.sessions.map(session => <button type="button" className="source" key={session.provider + session.id} disabled={!interactive || relay.pending}
            onClick={() => relay.manage(`/open ${session.provider} ${session.id}`)}>
            <strong>{session.name}</strong><small>{session.provider === 'claude' ? 'Claude Code' : 'Codex'}</small></button>)}
          {relay.sources.filter(source => source.workspaceId === selected.id && source.deviceId === selected.deviceId).map(source => <div className="ai-actions" key={source.id}>
            <button type="button" onClick={() => relay.select(source)}>{source.name}</button>
            <button type="button" disabled={!interactive || relay.pending} onClick={() => relay.manage('/close ' + source.id)}>Close share</button>
          </div>)}
        </section> : windowSelected ? <div ref={windowFocus} className="window-focus" {...capture} role="application" aria-label="Shared window. Type here to type in the app. Shift+Escape leaves.">
          <WindowView key={selected.deviceId + selected.id} frame={relay.frame} interactive={interactive} toolbar={toolbar}
            onPointer={(x, y, button, frameId) => {
              if (relay.pointer(x, y, button, frameId)) windowFocus.current?.focus({ preventScroll: true });
            }} onScroll={relay.scroll} onDrag={relay.drag} /></div>
          : <pre ref={output} className={chatSelected ? 'conversation-output' : undefined} aria-label="Terminal output" {...capture} onScroll={event => {
            const element = event.currentTarget;
            following.current = element.scrollHeight - element.scrollTop - element.clientHeight < 40;
          }}>{relay.text || 'Waiting for terminal output…'}</pre>}
        {typing && !windowSelected && !chatSelected && <span className="typing-hint">Typing goes straight to the terminal</span>}
        {windowSelected && <Feedback text={relay.notice} failed={relay.failed} pending={false} inWindow />}
      </div>
      {!windowSelected && <Feedback text={relay.notice} failed={relay.failed} pending={relay.pending} />}
      {interactive && !chatSelected && keys && <Shortcuts enabled terminal={!windowSelected} onKey={relay.pressKey} />}
      {workspaceSelected ? null : relay.ready && !interactive ? <p className="view-only">View only. Share it again with --interactive to type and click.</p>
        : <form className="composer" onSubmit={submit}>
          <textarea rows={1} autoCapitalize="off" autoCorrect="off" spellCheck={false} maxLength={8000}
            aria-label={chatSelected ? 'Message to AI session' : windowSelected ? 'Text for application' : 'Message to terminal'} value={draft} disabled={!interactive}
            placeholder={chatSelected ? 'Send a follow-up, /new or /stop…' : windowSelected ? 'Type into the window…' : 'Write a message…'}
            onChange={event => setDraft(event.target.value)}
            onKeyDown={event => {
              // Phone keyboards have no Shift+Enter, so there Enter starts a new line.
              if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
              if (touchScreen() && !event.ctrlKey && !event.metaKey) return;
              event.preventDefault(); event.currentTarget.form?.requestSubmit();
            }} />
          {windowSelected && <label className="enter-option" title="Press Enter in the app after the text is sent">
            <input type="checkbox" aria-label="Press Enter after typing" checked={enter} onChange={event => setEnter(event.target.checked)} />then Enter</label>}
          <button className="primary" disabled={!interactive || relay.pending || !draft}>Send ↵</button>
        </form>}
    </main> : <main className="home">
      {relay.notice && <Feedback text={relay.notice} failed={relay.failed} pending={false} />}
      {home}
    </main>}
  </div>;
}

function Feedback({ text, failed, pending, inWindow }: { text: string; failed: boolean; pending: boolean; inWindow?: boolean }) {
  return <div className={`feedback${failed ? ' failed' : ''}${inWindow ? ' window-feedback' : ''}`} role="status">
    {text ? <span key={text} className={failed ? '' : text.length > 40 ? 'brief long' : 'brief'}>{text}</span> : pending ? <span className="slow">Sending…</span> : null}
  </div>;
}
