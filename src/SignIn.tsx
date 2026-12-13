import { useState, type FormEvent } from 'react';
import { api, type Session } from './api';
import { Logo } from './icons';
import { follow, navigate } from './path';
import { PhoneArt } from './PhoneArt';

export function SignIn({ register, onSession }: { register: boolean; onSession: (value: Session) => void }) {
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
  return <div className="auth">
    <section className="auth-art"><a className="brand" {...follow('/')}><Logo size={26} />Remote Code</a>
      <p className="auth-line">Your workstation,<br />within reach</p><PhoneArt /></section>
    <main><form onSubmit={submit}>
      <a className="brand auth-brand" {...follow('/')}><Logo size={26} tone="var(--brand)" />Remote Code</a>
      <h1>{register ? 'Create your account' : 'Sign in'}</h1>
      <label>Email<input className="field" name="email" type="email" autoComplete="email" required /></label>
      <label>Password<input className="field" name="password" type="password" minLength={12} maxLength={256}
        autoComplete={register ? 'new-password' : 'current-password'} required /></label>
      {register && <p className="hint">Use at least 12 characters. There is no password reset yet, so keep it somewhere safe.</p>}
      {error && <p role="alert" className="error">{error}</p>}
      <button className="b main" disabled={busy}>{busy ? 'One moment…' : register ? 'Create account' : 'Sign in'}</button>
      <button type="button" className="b plain" onClick={() => { setError(''); navigate(register ? '/sign-in' : '/create-account', true); }}>
        {register ? 'I already have an account' : 'Create an account'}</button>
    </form></main>
  </div>;
}
