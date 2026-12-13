import { useEffect, useRef, useState } from 'react';
import { ComputersPage, Connect, presence, useComputers } from './Computers';
import { Home, kindOf } from './Home';
import { Icon, Logo } from './icons';
import { navigate, usePath } from './path';
import { Feedback, Session, type Kept } from './Session';
import { ShareDialog } from './ShareDialog';
import { conversationName, waitingIn } from './Waiting';
import { keyOf, useRelay, type SharedSource } from './useRelay';

type Props = { token: string; account?: { email: string; onSignOut(): void }; base?: string };
const status = { connecting: 'Connecting…', connected: 'Connected', reconnecting: 'Reconnecting…', refused: 'Signed out', broken: 'Not connected' };

export function Workspace({ token, account, base = '/app' }: Props) {
  const relay = useRelay(token);
  const computers = useComputers(account && token);
  const path = usePath();
  const [share, setShare] = useState<'ai' | 'terminal' | 'window' | null>(null);
  const [menu, setMenu] = useState(false);
  const [welcome, setWelcome] = useState('');
  const kept = useRef<Kept>({ drafts: {}, keys: {} });
  const { selected, sources, link } = relay;
  const page = path.slice(base.length);
  const go = (next: string) => navigate(base + next);
  const address = (source: SharedSource) => `/open/${encodeURIComponent(source.deviceId)}/${encodeURIComponent(source.id)}`;
  const current = selected && keyOf(selected);
  const waiting = waitingIn(sources).length;

  // The relay reports names and presence as they change; the list itself comes from the account.
  useEffect(() => { if (relay.devices) computers.setDevices(relay.devices); }, [relay.devices]);
  // The address follows what is open, so the browser's Back button returns to the list instead of leaving.
  useEffect(() => {
    const open = page.startsWith('/open/');
    if (selected) navigate(base + address(selected), open || !!history.state?.closed);
    else if (open) { navigate(base, true); history.replaceState({ closed: true }, ''); }
  }, [current]);
  useEffect(() => {
    if (!page.startsWith('/open/')) { if (selected) relay.clear(); return; }
    if (selected && page === address(selected)) return;
    const source = sources.find(source => address(source) === page);
    if (source) relay.select(source); else navigate(base, true);
  }, [page]);
  useEffect(() => { document.title = waiting ? `(${waiting}) Remote Code` : 'Remote Code'; return () => { document.title = 'Remote Code'; }; }, [waiting]);
  useEffect(() => {
    if (!menu) return;
    const close = (event: Event) => { if (event instanceof KeyboardEvent ? event.key === 'Escape' : !(event.target as HTMLElement).closest('.account')) setMenu(false); };
    addEventListener('pointerdown', close); addEventListener('keydown', close);
    return () => { removeEventListener('pointerdown', close); removeEventListener('keydown', close); };
  }, [menu]);

  const devices = computers.devices;
  const first = !!account && devices?.length === 0;
  const groups = [...new Map(sources.map(source => [source.deviceId, source.deviceName]))].map(([id, name]) => ({ id, name, items: sources.filter(source => source.deviceId === id && !source.workspaceId) }));
  // Computers with nothing shared still belong in the list, so it is clear whether they can be reached.
  const quiet = (devices ?? []).filter(device => !groups.some(group => group.id === device.id));
  const onHome = !selected && page !== '/computers' && page !== '/connect';
  const pages = <nav className="pages" aria-label="Pages">
    <button type="button" className="nav" aria-current={onHome ? 'page' : undefined} onClick={() => go('')}><Icon name="home" /><span>Home</span>{waiting > 0 && <b aria-label={`${waiting} waiting`}>{waiting}</b>}</button>
    {account && <button type="button" className="nav" aria-current={page === '/computers' || page === '/connect' ? 'page' : undefined} onClick={() => go('/computers')}><Icon name="computer" /><span>Computers</span></button>}
    <button type="button" className="nav narrow-only" onClick={() => setShare('ai')}><Icon name="plus" /><span>Share</span></button>
  </nav>;

  return <div className={selected ? 'app in-session' : 'app'}>
    <aside className="side">
      <button type="button" className="brand" onClick={() => go('')}><Logo /><span>Remote Code</span></button>
      <p className={`link link-${link}`} role="status">{status[link]}</p>
      {pages}
      <nav className="sources" aria-label="Shared now">
        {groups.map(group => <div key={group.id}><h2><i className="dot on" />{group.name}</h2>{group.items.map(source => {
          const children = sources.filter(child => child.workspaceId === source.id && child.deviceId === source.deviceId);
          const count = waitingIn([source, ...source.aiWorkspace ? children : []]).length;
          const active = current === keyOf(source) || (source.aiWorkspace && children.some(child => keyOf(child) === current));
          return <button type="button" key={keyOf(source)} className="nav" aria-current={active || undefined} onClick={() => relay.select(source)}>
            <Icon name={kindOf(source).icon} /><span>{source.kind === 'chat' ? conversationName(source) : source.name}</span>
            {count > 0 && <b aria-label={`${count} waiting`}>{count}</b>}{!source.interactive && <i className="watch" title="Watch only"><Icon name="eye" size={18} /></i>}</button>;
        })}</div>)}
        {quiet.map(device => { const state = presence(device, sources); return <div key={device.id}><h2><i className={state.online ? 'dot on' : 'dot'} />{device.name}</h2><p>{state.online ? 'Online, nothing shared' : state.online === false ? 'Offline' : 'Nothing shared'}</p></div>; })}
      </nav>
      <button type="button" className="nav share" onClick={() => setShare('ai')}><Icon name="plus" /><span>Share something</span></button>
      {account && <div className="account"><button type="button" className="nav" aria-label="Account" aria-expanded={menu} onClick={() => setMenu(value => !value)}><Icon name="user" /><span>{account.email}</span></button>
        {menu && <div className="menu"><p title={account.email}>{account.email}</p>
          <button type="button" className="b" onClick={() => { setMenu(false); go('/computers'); }}><Icon name="computer" />Computers</button>
          <button type="button" className="b" onClick={account.onSignOut}><Icon name="out" />Sign out</button></div>}</div>}
    </aside>
    <div className="content">
      {link === 'reconnecting' && <p className="banner" role="status">Connection lost, reconnecting. Your computer keeps working, and nothing you type is sent until you’re back.</p>}
      {link === 'refused' && <p className="banner" role="status">You were signed out. Sign in again to reconnect.{account && <button type="button" className="b" onClick={account.onSignOut}>Sign in</button>}</p>}
      {link === 'broken' && <p className="banner" role="status">The connection stopped working. Reload the page to reconnect.<button type="button" className="b" onClick={() => location.reload()}>Reload</button></p>}
      {selected ? <Session key={current} relay={relay} selected={selected} kept={kept.current}
        onShare={() => setShare(selected.kind === 'chat' ? 'ai' : selected.kind)} />
        : <div className="scroll">
          {(relay.notice || welcome) && <Feedback text={relay.notice || welcome} failed={!!relay.notice && relay.failed} pending={false} />}
          {account && page === '/computers' ? <ComputersPage computers={computers} sources={sources} onConnect={() => go('/connect')} />
            : account && (page === '/connect' || first) ? <Connect computers={computers} first={first} onDone={name => { setWelcome(`Connected ${name}.`); go('/computers'); }} />
            : <Home relay={relay} devices={account ? devices : null} onShare={() => setShare('ai')} />}
          {account && onHome && !first && computers.error && <p className="notice page-notice" role="status">{computers.error}</p>}
        </div>}
    </div>
    {share && <ShareDialog start={share} onClose={() => setShare(null)} />}
  </div>;
}
