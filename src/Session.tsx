import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Conversations, Transcript } from './Conversation';
import { kindOf } from './Home';
import { Dictate } from './Dictate';
import { Icon } from './icons';
import { readKey } from './keyboard';
import { LiveKeys } from './LiveKeys';
import { Settings } from './Settings';
import { Shortcuts } from './Shortcuts';
import { Choice, Dialog, touchScreen } from './ui';
import { WindowView } from './WindowView';
import { conversationName } from './Waiting';
import { useFollowing } from './useFollowing';
import { keyOf, type SharedSource, type useRelay } from './useRelay';

// What survives switching between sources: unsent text for each, and whether the key row is open for each kind.
export type Kept = { drafts: Record<string, string>; keys: Partial<Record<SharedSource['kind'], boolean>> };
type Props = { relay: ReturnType<typeof useRelay>; selected: SharedSource; kept: Kept; onShare(): void };

export function Session({ relay, selected, kept, onShare }: Props) {
  const { interactive, ready } = relay;
  const isWindow = selected.kind === 'window', isChat = selected.kind === 'chat', isTerminal = selected.kind === 'terminal';
  const workspace = selected.aiWorkspace ? selected : relay.sources.find(source => source.aiWorkspace && source.id === selected.workspaceId && source.deviceId === selected.deviceId);
  // Replies belong where the conversation is open, so here it can only be watched until it is closed there.
  const elsewhere = isChat ? selected.openIn : undefined;
  const [draft, setDraft] = useState(kept.drafts[keyOf(selected)] ?? '');
  const [enter, setEnter] = useState(true);
  const [keys, setKeys] = useState(() => kept.keys[selected.kind] ?? (isTerminal && innerHeight > 480));
  const [live, setLive] = useState(false);
  const [list, setList] = useState(false);
  const [toolbar, setToolbar] = useState<HTMLElement | null>(null);
  const [typing, setTyping] = useState(false);
  const stage = useRef<HTMLElement>(null);
  const windowFocus = useRef<HTMLDivElement>(null);
  const output = useRef<HTMLPreElement>(null);
  const following = useFollowing(40);
  const returned = useRef(relay.undelivered);
  useEffect(() => { kept.drafts[keyOf(selected)] = draft; kept.keys[selected.kind] = keys; }, [draft, keys]);
  useEffect(() => {
    if (!relay.undelivered || relay.undelivered === returned.current) return;
    returned.current = relay.undelivered; const { text } = relay.undelivered;
    setLive(false); setDraft(current => current || text);
  }, [relay.undelivered]);
  // The newest output is at the bottom; stop following only while the reader has scrolled up.
  useEffect(() => { if (output.current && following.end) output.current.scrollTop = output.current.scrollHeight; }, [relay.text, live, keys]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (draft && relay.input(draft, isWindow ? enter : true)) setDraft('');
  }
  function press(event: KeyboardEvent) {
    if (!interactive || event.nativeEvent.isComposing || (event.target as HTMLElement).closest('button')) return;
    if (event.shiftKey && event.key === 'Escape') { (event.target as HTMLElement).blur(); return; }
    const typed = readKey(event.nativeEvent);
    if (!typed) return;
    // Selected terminal text is copied here, where the reader is, instead of interrupting the session.
    if ('key' in typed && typed.key === 'C' && !isWindow && getSelection()?.toString()) return;
    event.preventDefault();
    if ('text' in typed) relay.type(typed.text); else relay.pressKey(typed.key, typed.modifiers, event.repeat);
  }
  const capture = interactive ? { tabIndex: 0, onKeyDown: press, onFocus: () => setTyping(true), onBlur: () => setTyping(false) } : { tabIndex: 0 };
  const state = relay.link !== 'connected' ? 'Reconnecting' : selected.away ? 'Reconnecting' : !ready ? 'Opening' : !interactive || elsewhere ? 'Live, watch only' : selected.keepUnlocked ? 'Live, stays unlocked' : 'Live';
  const failed = relay.notice && relay.failed;
  const feedback = <Feedback text={relay.notice} failed={relay.failed} pending={relay.pending} />;
  const composer = <form className="composer" onSubmit={submit}>
    <textarea className="field" rows={1} autoCapitalize={isChat ? 'sentences' : 'off'} autoCorrect={isChat ? 'on' : 'off'} spellCheck={isChat} maxLength={8000}
      aria-label={isChat ? 'Message to AI session' : isWindow ? 'Text for application' : 'Message to terminal'} value={draft} disabled={!selected.interactive}
      placeholder={isChat ? selected.status === 'working' ? 'Add something while it works' : 'Send a follow-up' : isWindow ? 'Type in the window' : 'Type a command or reply'}
      onChange={event => setDraft(event.target.value)}
      onKeyDown={event => {
        // Phone keyboards have no Shift+Enter, so there Enter starts a new line.
        if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
        if (touchScreen() && !event.ctrlKey && !event.metaKey) return;
        event.preventDefault(); event.currentTarget.form?.requestSubmit();
      }} />
    {isWindow && <label className="check" title="Press Enter in the app after the text is sent">
      <input type="checkbox" aria-label="Press Enter after typing" checked={enter} onChange={event => setEnter(event.target.checked)} />Press Enter after</label>}
    {isChat && selected.interactive && <Dictate relay={relay} source={selected} onText={text => setDraft(current => `${current.trimEnd()}${current.trim() ? ' ' : ''}${text}`.slice(0, 8000))} />}
    <button className="b main send" aria-label="Send" disabled={!interactive || selected.away || relay.pending || !draft.trim()}><span>Send</span><Icon name="send" size={18} /></button>
  </form>;

  return <main className={`session session-${selected.kind}`} ref={stage}>
    <header className="session-bar">
      <button type="button" className="b icon-only plain back" aria-label="Back to shared list" onClick={relay.clear}><Icon name="back" /></button>
      <div className="session-name"><h1>{isChat ? conversationName(selected) : selected.name}</h1><p aria-live="polite">{selected.away ? `${selected.deviceName} is reconnecting` : `${kindOf(selected).label} on ${selected.deviceName}`}</p></div>
      <p className="live-state" role="status"><span className={ready && !selected.away ? 'cursor' : 'cursor waiting-cursor'} />{state}</p>
      {isChat && selected.status === 'working' && interactive && !elsewhere && <button type="button" className="b stop" aria-label="Stop" disabled={relay.pending} onClick={() => relay.command('/stop')}><Icon name="stop" size={18} /><span>Stop</span></button>}
      {workspace && !selected.aiWorkspace && <button type="button" className="b list-button" aria-label="Conversations" onClick={() => setList(true)}><Icon name="chat" /><span>Conversations</span></button>}
      {interactive && selected.keepUnlocked !== undefined && <button type="button" className="b unlock" aria-pressed={selected.keepUnlocked} aria-label="Keep computer unlocked"
        title="Stop the computer locking itself while this window is shared. Anyone at it can use it." onClick={() => relay.keepUnlocked(!selected.keepUnlocked)}>
        <Icon name={selected.keepUnlocked ? 'unlock' : 'lock'} /><span className="wide-only">Keep unlocked</span></button>}
      {!isChat && document.fullscreenEnabled && <button type="button" className="b icon-only mouse-only" aria-label="Full screen" title="Full screen" onClick={() => void (document.fullscreenElement
        ? document.exitFullscreen() : stage.current?.requestFullscreen())}><Icon name="full" /></button>}
    </header>
    {isChat ? <div className={`chat${workspace ? ' with-list' : ''}${selected.aiWorkspace ? ' list-first' : ''}`}>
      {workspace && <aside className="list-side"><Conversations relay={relay} workspace={workspace} /></aside>}
      {selected.aiWorkspace ? <div className="pick-one">{relay.pending ? <p className="working"><span className="cursor" />Opening the conversation</p>
        : <><h2>Choose a conversation</h2><p>Continue one from the list, or start a new one. It runs in this project on {selected.deviceName}.</p></>}{feedback}</div>
        : <Transcript relay={relay} source={selected} composer={<>{feedback}{ready && !interactive ? <WatchOnly source={selected} onShare={onShare} /> : elsewhere ? <OpenElsewhere source={selected} /> : <>{composer}<Settings relay={relay} source={selected} /></>}</>} />}
      {list && workspace && <Dialog title="Conversations" onClose={() => setList(false)}><Conversations relay={relay} workspace={workspace} onPick={() => setList(false)} /></Dialog>}
    </div> : <>
      <div className={typing ? 'stage typing' : 'stage'}>
        {isWindow ? <div ref={windowFocus} className="window-focus" {...capture} role="application" aria-label="Shared window. Type here to type in the app. Shift+Escape leaves.">
          <WindowView frame={relay.frame} interactive={interactive} toolbar={toolbar}
            onPointer={(x, y, button, frameId) => { if (relay.pointer(x, y, button, frameId)) windowFocus.current?.focus({ preventScroll: true }); }} onScroll={relay.scroll} onDrag={relay.drag} /></div>
          : <pre ref={output} className="terminal" aria-label="Terminal output" {...capture} onScroll={event => {
            const element = event.currentTarget;
            following.moved(element.scrollTop, element.scrollHeight, element.clientHeight);
          }}>{relay.text || (ready ? 'Nothing on this terminal yet.' : 'Waiting for the terminal…')}</pre>}
        {typing && !isWindow && <span className="typing-hint">Typing goes straight to the terminal</span>}
        {isWindow && <div className={`window-feedback${failed ? ' failed' : ''}`}>{feedback}</div>}
      </div>
      <div className="controls">
        {!isWindow && feedback}
        {ready && !interactive && <WatchOnly source={selected} onShare={onShare} />}
        <div className="tools">
          {isWindow && <div className="window-tools" ref={setToolbar} />}
          {isTerminal && interactive && <Choice label="How to type" value={live ? 'live' : 'message'} onChange={value => setLive(value === 'live')} options={[['message', 'Write, then send'], ['live', 'Type live']]} />}
          {interactive && <button type="button" className="b" aria-pressed={keys} onClick={() => setKeys(value => !value)}><Icon name="keys" />Keys</button>}
        </div>
        {interactive && keys && <Shortcuts terminal={isTerminal} onKey={relay.pressKey} />}
        {live && interactive ? <LiveKeys onText={relay.type} onKey={relay.pressKey} onLeave={() => setLive(false)} /> : (!ready || interactive) && composer}
      </div></>}
  </main>;
}

const WatchOnly = ({ source, onShare }: { source: SharedSource; onShare(): void }) => <div className="watch-only"><Icon name="eye" size={22} />
  <p>You can watch this but not type in it. To type, share it again from {source.deviceName} and allow control.</p>
  <button type="button" className="b" onClick={onShare}>How to share it</button></div>;

const OpenElsewhere = ({ source }: { source: SharedSource }) => <div className="watch-only"><Icon name="eye" size={22} />
  <p>This is open in {source.openIn} on {source.deviceName}, so you can follow it here but not reply. To reply from here, close it there first.</p></div>;

export function Feedback({ text, failed, pending }: { text: string; failed: boolean; pending: boolean }) {
  return <div className={`feedback${failed ? ' failed' : ''}`} role="status">
    {text ? <span key={text} className={failed ? '' : text.length > 40 ? 'brief long' : 'brief'}>{text}</span> : pending ? <span className="slow">Sending…</span> : null}
  </div>;
}
