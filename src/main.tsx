import { createRoot } from 'react-dom/client';
import { useState } from 'react';
import { SignIn } from './SignIn';
import { Dashboard } from './Dashboard';
import { api, type Session } from './api';
import './style.css';

function App() {
  const [session, setSession] = useState<Session | null>(null);
  async function logout() {
    if (session) await api('/auth/logout', session.token, {}, 'POST').catch(() => {});
    setSession(null);
  }
  return session ? <Dashboard session={session} onLogout={() => void logout()} /> : <SignIn onSession={setSession} />;
}
createRoot(document.getElementById('root')!).render(<App />);
