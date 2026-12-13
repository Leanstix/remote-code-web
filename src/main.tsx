import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './base.css';
import './app.css';
import { lazy, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api, type Session } from './api';
import { navigate, usePath } from './path';
import { SignIn } from './SignIn';
import { Workspace } from './Workspace';

// Visitors download the landing page and signed-in users do not.
const Landing = lazy(() => import('./landing/Landing'));

function App() {
  const path = usePath();
  const [session, setSession] = useState<Session | null>(null);
  const inApp = path === '/app' || path.startsWith('/app/');
  const known = inApp || ['/', '/sign-in', '/create-account'].includes(path);
  useEffect(() => { if (!known) navigate('/', true); else if (session && path !== '/' && !inApp) navigate('/app', true); }, [known, session, path, inApp]);
  async function signOut() {
    if (session) await api('/auth/logout', session.token, {}, 'POST').catch(() => {});
    setSession(null); navigate('/sign-in', true);
  }
  if (path === '/' || !known) return <Suspense fallback={null}><Landing signedIn={!!session} /></Suspense>;
  if (session) return inApp ? <Workspace token={session.token} account={{ email: session.user.email, onSignOut: () => void signOut() }} /> : null;
  return <SignIn key={String(path === '/create-account')} register={path === '/create-account'} onSession={setSession} />;
}
createRoot(document.getElementById('root')!).render(<App />);
