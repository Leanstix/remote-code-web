import { useState, type FormEvent } from 'react';
import { api, type Session } from './api';

export function SignIn({ onSession }: { onSession: (value: Session) => void }) {
  const [register, setRegister] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true); setError('');
    try {
      onSession(await api<Session>(`/auth/${register ? 'register' : 'login'}`, undefined,
        { email: form.get('email'), password: form.get('password') }));
    } catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  }
  return <main className="auth-layout">
    <section className="intro"><a className="brand" href="/">Remote Code<span>↗</span></a>
      <h1>Your workstation.<br/>Within reach.</h1>
      <p>Follow your terminal. Answer your coding assistant.<br/>Keep things moving from wherever you are.</p>
      <a href="https://github.com/Leanstix/remote-code-agent">Follow development on GitHub ↗</a>
    </section>
    <form className="card auth-card" onSubmit={submit}>
      <h2>{register ? 'Create your account' : 'Welcome back'}</h2>
      <p>Connect to your shared workstations.</p>
      <label>Email<input name="email" type="email" autoComplete="email" required /></label>
      <label>Password<input name="password" type="password" minLength={12} maxLength={256}
        autoComplete={register ? 'new-password' : 'current-password'} required /></label>
      {register && <small>Use at least 12 characters.</small>}
      {error && <p role="alert" className="error">{error}</p>}
      <button className="primary" disabled={busy}>{busy ? 'Connecting…' : register ? 'Create account' : 'Sign in'} →</button>
      <button type="button" className="text-button" onClick={() => { setRegister(!register); setError(''); }}>
        {register ? 'Already have an account? Sign in' : 'New here? Create an account'}</button>
    </form>
  </main>;
}
