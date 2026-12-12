import { useEffect, useState, type FormEvent } from 'react';
import { api, type Session } from './api';
import { Terminal } from './Terminal';

type Device = { id: string; name: string };
export function Dashboard({ session, onLogout }: { session: Session; onLogout: () => void }) {
  const [devices, setDevices] = useState<Device[]>([]);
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
  return <div className="dashboard">
    <header><a className="brand" href="/">Remote Code</a>
      <div className="account"><span>{session.user.email}</span><button onClick={onLogout}>Sign out</button></div></header>
    <main><div className="page-heading"><h1>Pick up where you left off.</h1></div>
      <Terminal token={session.token} />
      <div className="workspace-grid"><section className="card"><h2>Workstations</h2>
        {devices.length === 0 && <p>Your connected computers will appear here. Pair your first workstation to get started.</p>}
        {devices.map(device => <div className="device" key={device.id}><div><strong>{device.name}</strong>
          <small>Paired workstation</small></div><button onClick={() => void revoke(device)}>Disconnect</button></div>)}
      </section><section className="card"><h2>Connect a workstation</h2>
        <p>Install Node.js 24 or newer. The agent installs its desktop capture runtime.</p>
        <details><summary>Install the workstation agent</summary><pre><code>{`git clone https://github.com/Leanstix/remote-code-agent.git
cd remote-code-agent
npm ci
npm run build
npm link`}</code></pre></details>
        <code>remote-code pair --server YOUR_SERVER_URL</code>
        <form onSubmit={approve}><label>Code displayed on your workstation<input name="code" required
          autoComplete="off" maxLength={10} placeholder="Pairing code" /></label>
          <button className="primary" disabled={busy}>{busy ? 'Connecting…' : 'Approve workstation'} →</button></form>
        <details><summary>Share a terminal session</summary><pre><code>{`remote-code panes
remote-code share --pane %0 --interactive`}</code></pre>
          <p>Use the exact pane ID from the list. The session must run inside tmux. Leave out --interactive to watch without typing.</p></details>
        <details><summary>Share an application window</summary><pre><code>{`remote-code windows
remote-code share --window WINDOW_ID`}</code></pre>
          <p>Run share again in another terminal to follow several sessions at once.</p>
          <p>Use the exact ID from the window list. Add --interactive to allow clicks, typing, scrolling, dragging, and keyboard shortcuts.</p>
          <p>Windows uses native controls. On macOS, allow Accessibility and Screen Recording. Linux X11 requires xdotool, xclip, and x11-utils. On Wayland, use portal:window and choose one application in the workstation system picker. Portal backend compatibility varies. Terminal sessions use the tmux adapter.</p></details>
      </section></div>
      <p role="status">{notice}</p>
      <section className="card setup"><h2>Continue on Android</h2><p>The Android app is in development.
        Build instructions are available in its repository.</p>
        <a href="https://github.com/Leanstix/remote-code-android">Android setup →</a></section>
    </main>
  </div>;
}
