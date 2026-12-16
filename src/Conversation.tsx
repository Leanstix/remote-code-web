import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from './icons';
import { withTables, type Table } from './table';
import { useFollowing } from './useFollowing';
import { keyOf, type Entry, type SharedSource, type useRelay } from './useRelay';
import { conversationName, WaitingCard, whereabouts } from './Waiting';

type Relay = ReturnType<typeof useRelay>;

// Conversations already open in this workspace, then the saved ones it can continue.
export function Conversations({ relay, workspace, onPick }: { relay: Relay; workspace: SharedSource; onPick?(): void }) {
  const open = relay.sources.filter(source => source.workspaceId === workspace.id && source.deviceId === workspace.deviceId);
  const saved = (relay.sessions[keyOf(workspace)] ?? []).filter(session => !open.some(source => source.provider === session.provider && source.sessionId === session.id));
  const idle = workspace.interactive && !relay.pending;
  const manage = (command: string) => { relay.manage(workspace, command); onPick?.(); };
  return <div className="conversations">
    <div className="new"><button type="button" className="b" disabled={!idle} onClick={() => manage('/new claude')}><Icon name="plus" />New Claude Code</button>
      <button type="button" className="b" disabled={!idle} onClick={() => manage('/new codex')}><Icon name="plus" />New Codex</button></div>
    {open.length > 0 && <nav aria-label="Open conversations"><h2>Open</h2>{open.map(source => {
      const current = !!relay.selected && keyOf(relay.selected) === keyOf(source);
      return <div className="conversation" key={source.id}><button type="button" className="pick" aria-current={current || undefined} onClick={() => { relay.select(source); onPick?.(); }}>
        <span><strong>{conversationName(source)}</strong><small>{source.provider === 'codex' ? 'Codex' : 'Claude Code'}{source.openIn && ` · Open in ${source.openIn}`}</small></span>
        {source.waiting?.length ? <span className="tag">Needs you</span> : source.status === 'working' ? <small>Working</small> : null}</button>
        <button type="button" className="b icon-only plain" title="Stop sharing this conversation. It stays saved on the computer." aria-label={`Close ${conversationName(source)}`} disabled={!idle} onClick={() => relay.manage(workspace, '/close ' + source.id)}><Icon name="close" size={16} /></button></div>;
    })}</nav>}
    <nav aria-label="Saved conversations"><div className="list-title"><h2>Saved on {workspace.deviceName}</h2>
      <button type="button" className="b icon-only plain" aria-label="Refresh conversations" disabled={!idle} onClick={() => relay.manage(workspace, '/refresh')}><Icon name="refresh" size={18} /></button></div>
      {saved.map(session => <button type="button" className="pick" key={session.provider + session.id} disabled={!idle} onClick={() => manage(`/open ${session.provider} ${session.id}`)}>
        <span><strong>{session.name}</strong><small>{[session.provider === 'claude' ? 'Claude Code' : 'Codex', whereabouts(session)].filter(Boolean).join(' · ')}</small></span></button>)}
      {saved.length === 0 && <p className="hint">{relay.sessions[keyOf(workspace)] ? 'No other conversations in this project yet.' : 'Looking for conversations…'}</p>}</nav>
  </div>;
}

export function Transcript({ relay, source, composer }: { relay: Relay; source: SharedSource; composer: ReactNode }) {
  const log = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null), following = useFollowing(60);
  useEffect(() => { following.start(); }, [source.id, source.deviceId]);
  // The newest message is at the bottom; stop following only while the reader has scrolled up.
  useEffect(() => {
    const follow = () => { if (log.current && following.end) log.current.scrollTop = log.current.scrollHeight; };
    const observer = new ResizeObserver(follow);
    observer.observe(inner.current!); observer.observe(log.current!);
    return () => observer.disconnect();
  }, []);
  const working = source.status === 'working' && !source.waiting?.length;
  const empty = relay.ready && (relay.messages ? relay.messages.length === 0 : !relay.text);
  return <div className="talk">
    <div className="log" ref={log} role="log" aria-label="Conversation" tabIndex={0} onScroll={event => {
      const element = event.currentTarget; following.moved(element.scrollTop, element.scrollHeight, element.clientHeight);
    }}><div className="log-inner" ref={inner}>
      {relay.messages ? relay.messages.map((entry, index) => <Line key={index} entry={entry} />) : relay.text && <div className="plain-text">{relay.text}</div>}
      {!relay.ready && !relay.messages && !relay.text && <p className="hint">Opening the conversation…</p>}
      {empty && <p className="hint">Say what you want done. The assistant works on {source.deviceName} and answers here.</p>}
      {working && <p className="working"><span className="cursor" />Working</p>}
    </div></div>
    <div className="dock">
      {source.waiting?.map(item => <WaitingCard key={item.id} source={source} item={item} respond={relay.respond} inside />)}
      {composer}</div>
  </div>;
}

function Line({ entry }: { entry: Entry }) {
  if (entry.who === 'you') return <p className="you">{entry.text}</p>;
  if (entry.who === 'assistant') return <div className="assistant"><Text>{entry.text}</Text></div>;
  return entry.detail ? <details className="step"><summary><Icon name="check" size={18} />{entry.text}<Icon name="down" size={18} /></summary>
    <pre>{entry.detail.split('\n').map((line, index) => <span key={index} className={/^\+(?!\+\+)/.test(line) ? 'added' : /^-(?!--)/.test(line) ? 'removed' : undefined}>{line + '\n'}</span>)}</pre></details>
    : <p className="step"><Icon name="check" size={18} />{entry.text}</p>;
}

// Shows the parts of Markdown assistants use most. Everything stays text, so nothing in a reply can become markup.
function Text({ children }: { children: string }) {
  return <>{children.split(/^(```[^\n]*\n[\s\S]*?(?:\n```[ \t]*$|$(?![\s\S])))/m).map((part, index) => {
    if (part.startsWith('```')) return <pre key={index}>{part.replace(/^```[^\n]*\n/, '').replace(/\n?```[ \t]*$/, '')}</pre>;
    return withTables(part).map((piece, at) => {
      if (typeof piece !== 'string') return <Grid key={`${index} ${at}`} table={piece} />;
      const text = piece.replace(/^\n+|\n+$/g, '');
      return text ? <p key={`${index} ${at}`}>{styled(text)}</p> : null;
    });
  })}</>;
}
const styled = (text: string) => text.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*|^#{1,6} [^\n]+)/m).map((piece, at) => /^`.+`$/.test(piece) ? <code key={at}>{piece.slice(1, -1)}</code>
  : /^\*\*.+\*\*$/.test(piece) ? <strong key={at}>{piece.slice(2, -2)}</strong> : /^#{1,6} /.test(piece) ? <strong key={at}>{piece.replace(/^#+ /, '')}</strong> : piece);

// Columns shrink to fit, but never so far that sentences become a tower of words. Then the table scrolls sideways.
function Grid({ table: { head, rows, align, lines } }: { table: Table }) {
  return <div className="table"><table>
    <thead><tr>{head.map((cell, at) => <th key={at} scope="col" style={{ textAlign: align[at], minWidth: `${Math.min(lines[at], 16)}ch` }}>{styled(cell)}</th>)}</tr></thead>
    <tbody>{rows.map((row, index) => <tr key={index}>{row.map((cell, at) => <td key={at} style={{ textAlign: align[at] }}>{styled(cell)}</td>)}</tr>)}</tbody></table></div>;
}
