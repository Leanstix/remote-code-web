import { createRoot } from 'react-dom/client';
import './style.css';

createRoot(document.getElementById('root')!).render(<main className="welcome">
  <p className="brand">Remote Code</p>
  <h1>Your workstation.<br/>Within reach.</h1>
  <p>Keep up with the work running on your computer, wherever you are.</p>
  <a href="https://github.com/Leanstix/remote-code-agent">Workstation agent on GitHub ↗</a>
</main>);
