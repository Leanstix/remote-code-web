import { useEffect, useRef } from 'react';
import { Icon, type IconName } from './icons';
import { keyOf, type Device, type Preview, type SharedSource, type useRelay } from './useRelay';
import { conversationName, WaitingCard, waitingIn } from './Waiting';

export const kindOf = (source: SharedSource): { label: string; icon: IconName } => source.aiWorkspace ? { label: 'AI workspace', icon: 'chat' }
  : source.kind === 'chat' ? { label: source.provider === 'codex' ? 'Codex' : source.provider === 'claude' ? 'Claude Code' : 'AI conversation', icon: 'chat' }
  : source.kind === 'window' ? { label: 'App window', icon: 'window' } : { label: 'Terminal', icon: 'terminal' };
const numbers = ['Nothing is', 'One thing is', 'Two things are', 'Three things are', 'Four things are', 'Five things are', 'Six things are', 'Seven things are', 'Eight things are', 'Nine things are'];

type Props = { relay: ReturnType<typeof useRelay>; devices: Device[] | null; onShare(): void };
export function Home({ relay, devices, onShare }: Props) {
  const { sources } = relay;
  const waiting = waitingIn(sources);
  // A conversation opened from a workspace is reached through it, unless only the conversation was shared.
  const cards = sources.filter(source => !sources.some(parent => parent.aiWorkspace && parent.id === source.workspaceId && parent.deviceId === source.deviceId));
  const shown = useRef(cards); shown.current = cards;
  const names = cards.map(keyOf).join();
  useEffect(() => {
    const look = () => { if (document.visibilityState === 'visible') relay.preview(shown.current.filter(source => !source.aiWorkspace)); };
    look();
    const timer = setInterval(look, 20_000);
    document.addEventListener('visibilitychange', look);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', look); };
  }, [names, relay.features]);
  const online = devices?.filter(device => device.online) ?? [];
  return <main className="page home">
    <div className="page-title"><h1>{relay.discovering ? 'Looking for what you share' : `${numbers[waiting.length] ?? `${waiting.length} things are`} waiting for you`}</h1>
      {!relay.discovering && waiting.length === 0 && <p>When an assistant asks a question or wants permission, it shows up here.</p>}</div>
    {waiting.length > 0 && <div className="waiting-list">{waiting.map(({ source, item, key }) =>
      <WaitingCard key={key} source={source} item={item} respond={relay.respond}><button type="button" className="b plain" onClick={() => relay.select(source)}>Read the conversation</button></WaitingCard>)}</div>}
    <section><div className="section-title"><h2>Shared now</h2><button type="button" className="b" onClick={onShare}><Icon name="plus" />Share something</button></div>
      {relay.discovering ? <div className="empty"><p>Shared conversations, terminals and windows appear here once the connection is up.</p></div> : cards.length === 0 ? <div className="empty"><h3>Nothing shared yet</h3><p>{devices && devices.every(device => device.online === false) && devices.length > 0
        ? `${devices.length === 1 ? `${devices[0].name} is offline` : 'All your computers are offline'}. Wake the computer and share from it again.`
        : `Share a conversation, a terminal or a window from ${online.length === 1 ? online[0].name : 'your computer'} and it appears here.`}</p></div>
        : <div className="cards">{cards.map(source => <Card key={keyOf(source)} source={source} preview={relay.previews[keyOf(source)]}
          needs={waiting.filter(item => item.source === source || (source.aiWorkspace && item.source.workspaceId === source.id && item.source.deviceId === source.deviceId)).length}
          open={sources.filter(child => child.workspaceId === source.id && child.deviceId === source.deviceId)} onOpen={() => relay.select(source)} />)}</div>}
    </section></main>;
}

function Card({ source, preview, needs, open, onOpen }: { source: SharedSource; preview?: Preview; needs: number; open: SharedSource[]; onOpen(): void }) {
  const kind = kindOf(source);
  return <button type="button" className="card" onClick={onOpen}>
    <span className="card-text"><span className="card-name">{source.kind === 'chat' ? conversationName(source) : source.name}</span>
      <span className="card-kind">{kind.label} on {source.deviceName}</span>
      {!source.interactive && <span className="card-kind"><Icon name="eye" size={16} />Watch only</span>}</span>
    <span className={`thumb ${source.kind === 'chat' ? 'thumb-chat' : source.kind === 'window' ? 'thumb-window' : 'thumb-terminal'}`} aria-hidden="true">
      {source.kind === 'window' ? preview?.jpeg ? <img src={`data:image/jpeg;base64,${preview.jpeg}`} alt="" /> : <Icon name="window" size={36} />
        : source.kind === 'terminal' ? preview?.text ? <span>{preview.text.split('\n').slice(-7).join('\n')}</span> : <Icon name="terminal" size={36} />
        : <><Icon name="chat" size={24} /><span>{needs ? `${needs === 1 ? 'One thing needs' : `${needs} things need`} you`
          : source.aiWorkspace ? open.some(child => child.status === 'working') ? 'Working' : open.length ? `${open.length} open conversation${open.length === 1 ? '' : 's'}` : 'Start or continue a conversation'
          : preview?.text || 'Open the conversation'}</span></>}
    </span></button>;
}
