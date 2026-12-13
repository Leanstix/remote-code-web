import { useEffect, useState, type FormEvent } from 'react';
import { api, apiOrigin, type Session } from './api';
import { Workspace } from './Workspace';

type Device = { id: string; name: string };
function Command({ children }: { children: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(children); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* Select and copy by hand. */ }
  }
  return <div className="command"><pre><code>{children}</code></pre><button type="button" aria-label="Copy command" onClick={() => void copy()}>{copied ? 'Copied' : 'Copy'}</button></div>;
}

export function Dashboard({ session, onLogout }: { session: Session; onLogout: () => void }) {
  const [devices, setDevices] = useState<Device[] | null>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const refresh = () => api<{ devices: Device[] }>('/devices', session.token).then(value => setDevices(value.devices));
  useEffect(() => { void refresh().catch(error => setNotice(error.message)); }, []);
  async function approve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setNotice('');
    const form = event.currentTarget;
    try {
      const result = await api<{ device: Device }>('/pairings/approve', session.token,
        { code: new FormData(form).get('code') });
      setNotice(`Connected ${result.device.name}.`); form.reset(); await refresh();
    } catch (error) { setNotice((error as Error).message); }
    finally { setBusy(false); }
  }
  async function revoke(device: Device) {
    if (!confirm(`Disconnect ${device.name}? Its agent must pair again to regain access.`)) return;
    try { await api(`/devices/${device.id}`, session.token, undefined, 'DELETE'); await refresh(); }
    catch (error) { setNotice((error as Error).message); }
  }
  const paired = !!devices?.length;
  return <Workspace token={session.token}
    account={<div className="account"><span title={session.user.email}>{session.user.email}</span><button type="button" onClick={onLogout}>Sign out</button></div>}
    home={<div className="home-content">
      <h1>{paired ? 'Choose something to open' : 'Connect your computer'}</h1>
      <p>{paired ? 'Pick a terminal or window from the list. To share something new, run one of these on your computer.'
        : 'Do this once on the computer you want to reach.'}</p>
      <p className="home-notice" role="status">{notice}</p>
      {paired && <section>
        <h2>Share from your computer</h2>
        <details open><summary>Share a terminal session</summary>
          <p>Best for AI assistants: real text, quick to load. The session must run inside tmux.</p>
          <Command>remote-code panes</Command>
          <Command>remote-code share --pane %0 --interactive</Command>
          <p>Replace %0 with the ID from the list. Leave out --interactive to watch without typing.</p></details>
        <details><summary>Share an application window</summary>
          <Command>remote-code windows</Command>
          <Command>remote-code share --window WINDOW_ID --interactive</Command>
          <p>Replace WINDOW_ID with the ID from the list. On Linux with Wayland it is always portal:window, and you pick the window in a pop-up on that computer.</p>
          <p>macOS asks for Accessibility and Screen Recording access. Linux X11 needs xdotool, xclip and x11-utils.</p></details>
        <p>Run share again in another terminal to share several things at once.</p>
      </section>}
      <section><h2>{paired ? 'Your computers' : 'Set up the agent'}</h2>
        {devices?.map(device => <div className="device" key={device.id}><strong>{device.name}</strong>
          <button type="button" onClick={() => void revoke(device)}>Disconnect</button></div>)}
        <details open={devices !== null && !paired}><summary>{paired ? 'Connect another computer' : 'Steps'}</summary>
          <ol className="steps">
            <li><details><summary>Install the workstation agent</summary><p>Needs Node.js 24 or newer.</p>
              <Command>{`git clone https://github.com/Leanstix/remote-code-agent.git
cd remote-code-agent
npm ci
npm run build
npm link`}</Command></details></li>
            <li>Run this to get a code<Command>{`remote-code pair --server ${apiOrigin || location.origin}`}</Command></li>
            <li><form onSubmit={approve}><label>Code displayed on your workstation<input name="code" required
              autoComplete="off" autoCapitalize="characters" maxLength={10} placeholder="Pairing code" /></label>
              <button className="primary" disabled={busy}>{busy ? 'Connecting…' : 'Approve workstation'} →</button></form></li>
          </ol></details>
      </section>
      <p className="home-foot"><a href="https://github.com/Leanstix/remote-code-android">Android app setup</a></p>
    </div>} />;
}
