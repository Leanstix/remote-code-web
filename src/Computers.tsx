import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, apiOrigin } from './api';
import { Icon } from './icons';
import { install } from './links';
import { Command } from './ui';
import type { Device, SharedSource } from './useRelay';

export function useComputers(token?: string) {
  const [devices, setDevices] = useState<Device[] | null>(null);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    if (!token) return;
    try { setDevices((await api<{ devices: Device[] }>('/devices', token)).devices); setError(''); } catch (error) { setError((error as Error).message); }
  }, [token]);
  useEffect(() => { void refresh(); }, [refresh]);
  return { devices, setDevices, error, refresh,
    async approve(code: string, name: string) {
      const { device } = await api<{ device: Device }>('/pairings/approve', token, { code, ...(name ? { name } : {}) });
      await refresh(); return device;
    },
    async rename(id: string, name: string) { await api(`/devices/${id}`, token, { name }, 'PATCH'); await refresh(); },
    async remove(id: string) { await api(`/devices/${id}`, token, undefined, 'DELETE'); await refresh(); } };
}
export type Computers = ReturnType<typeof useComputers>;

export function lastSeen(time: number, now = Date.now()) {
  const minutes = Math.max(0, Math.round((now - time) / 60_000));
  const ago = (count: number, unit: string) => `${count} ${unit}${count === 1 ? '' : 's'} ago`;
  if (minutes < 1) return 'Last online just now';
  if (minutes < 60) return 'Last online ' + ago(minutes, 'minute');
  if (minutes < 60 * 24) return 'Last online ' + ago(Math.round(minutes / 60), 'hour');
  if (minutes < 60 * 24 * 14) return 'Last online ' + ago(Math.round(minutes / 60 / 24), 'day');
  return 'Last online on ' + new Date(time).toLocaleDateString(undefined, { dateStyle: 'long' });
}

// Older servers do not say which computers are online. There, sharing something is the only sign of it.
export function presence(device: Device, sources: SharedSource[]) {
  const count = sources.filter(source => source.deviceId === device.id && !source.workspaceId).length;
  const online = device.online ?? (count > 0 ? true : undefined);
  const sharing = count ? `Sharing ${count} thing${count === 1 ? '' : 's'}` : 'Not sharing anything';
  return { online, text: online ? `Online. ${sharing}` : online === false ? device.lastSeen ? lastSeen(device.lastSeen) : 'Has not connected yet' : sharing };
}

export function ComputersPage({ computers, sources, onConnect }: { computers: Computers; sources: SharedSource[]; onConnect(): void }) {
  const [notice, setNotice] = useState('');
  // Keeps "minutes ago" true while the page stays open.
  const [, tick] = useState(0);
  useEffect(() => { const timer = setInterval(() => tick(value => value + 1), 60_000); return () => clearInterval(timer); }, []);
  return <main className="page computers">
    <div className="page-title split"><h1>Your computers</h1><button type="button" className="b main" onClick={onConnect}><Icon name="plus" />Connect a computer</button></div>
    <p className="notice" role="status">{notice || computers.error}</p>
    {computers.devices?.length === 0 && <div className="empty"><h3>No computer is connected</h3><p>Connect one to see its terminals, windows and AI conversations here.</p></div>}
    {!!computers.devices?.length && <ul className="device-list">{computers.devices.map(device => <Computer key={device.id} device={device} computers={computers} sources={sources} onNotice={setNotice} />)}</ul>}
    {!!computers.devices?.length && <p className="hint">A computer shows as online while it shares something, or while <code>remote-code online</code> runs on it.</p>}
  </main>;
}

function Computer({ device, computers, sources, onNotice }: { device: Device; computers: Computers; sources: SharedSource[]; onNotice(text: string): void }) {
  const [mode, setMode] = useState<'' | 'rename' | 'disconnect'>('');
  const [busy, setBusy] = useState(false);
  const state = presence(device, sources);
  async function run(action: () => Promise<void>, done: string) {
    setBusy(true); onNotice('');
    try { await action(); setMode(''); onNotice(done); } catch (error) { onNotice((error as Error).message); }
    finally { setBusy(false); }
  }
  function rename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get('name')).trim();
    if (!name || name === device.name) { setMode(''); return; }
    void run(() => computers.rename(device.id, name), `Renamed to ${name}.`);
  }
  return <li className="device">
    <span className={state.online ? 'device-icon online' : 'device-icon'}><Icon name="computer" size={28} /></span>
    {mode === 'rename' ? <form className="device-form" onSubmit={rename}>
      <input className="field" name="name" aria-label="Computer name" defaultValue={device.name} maxLength={80} required autoFocus autoComplete="off" />
      <button className="b main" disabled={busy}>Save</button><button type="button" className="b" onClick={() => setMode('')}>Cancel</button></form>
      : <div className="device-text"><h2>{device.name}</h2><p>{state.text}</p></div>}
    {mode === '' && <div className="row">{device.online !== undefined && <button type="button" className="b" aria-label={`Rename ${device.name}`} onClick={() => setMode('rename')}><Icon name="edit" size={18} />Rename</button>}
      <button type="button" className="b" aria-label={`Disconnect ${device.name}`} onClick={() => setMode('disconnect')}>Disconnect</button></div>}
    {mode === 'disconnect' && <div className="row confirm"><p>It needs a new code to come back.</p>
      <button type="button" className="b" onClick={() => setMode('')}>Keep it</button>
      <button type="button" className="b danger" disabled={busy} onClick={() => void run(() => computers.remove(device.id), `Disconnected ${device.name}.`)}>Disconnect</button></div>}
  </li>;
}

export function Connect({ computers, first, onDone }: { computers: Computers; first: boolean; onDone(name: string): void }) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function approve(event: FormEvent) {
    event.preventDefault(); setError('');
    if (code.length < 8) { setError('That code is too short. Check the one your computer shows.'); return; }
    setBusy(true);
    try { onDone((await computers.approve(code, name.trim())).name); } catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  }
  return <main className="page connect">
    <div className="page-title"><h1>{first ? 'Connect your computer' : 'Connect a computer'}</h1><p>You do this once for each computer.</p></div>
    {computers.error && <p className="notice" role="status">{computers.error}</p>}
    <ol className="steps">
      <li><h2>Install the agent on that computer</h2><p>Install Node.js 24 or newer, which includes npm, then run this on the computer you want to connect. If the agent is already installed, skip to the next step.</p><Command>{install}</Command><p>You only need tmux to share terminals that are already open.</p></li>
      <li><h2>Ask it for a code</h2><Command>{`remote-code pair --server ${apiOrigin || location.origin}`}</Command></li>
      <li><form onSubmit={event => void approve(event)}><h2>Enter the code it shows</h2>
        <label>Code from your computer<input className="field code-field" name="code" required autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={10} placeholder="7F3A9C04E2"
          value={code} aria-invalid={!!error} onChange={event => { setCode(event.target.value.toUpperCase().replace(/[^0-9A-Z]/g, '')); setError(''); }} /></label>
        <label>Name this computer <span className="hint">Optional. You can change it later.</span><input className="field" name="computer" maxLength={80} autoComplete="off" placeholder="Office desk" value={name} onChange={event => setName(event.target.value)} /></label>
        {error && <p role="alert" className="error">{error}</p>}
        <p className="hint">Codes work for ten minutes.</p>
        <div><button className="b main" disabled={busy}>{busy ? 'Connecting…' : 'Connect computer'}</button></div></form></li>
    </ol></main>;
}
