import { useEffect, useRef, useState, type CSSProperties } from 'react';
import './landing.css';
import { Icon, Logo } from '../icons';
import { developer, downloads, repositories } from '../links';
import { follow } from '../path';
import { Command } from '../ui';
import { Abilities } from './Abilities';
import { Day } from './Day';
import { Demo } from './Demo';
import { useSeen } from './motion';
import { Setup } from './Setup';

const sections = [['What it does', '#what-it-does'], ['Set it up', '#set-up'], ['Privacy', '#privacy'], ['Open source', '#open-source'], ['Questions', '#questions']];
const statement = 'Remote Code lets you use the terminals, app windows and AI conversations on your own computer from a phone or any browser. You choose what to share. Your computer keeps doing the work, and you stay part of it from wherever you are.';

const columns = ['Linux, X11', 'Linux, GNOME on Wayland', 'macOS', 'Windows'];
const support: [string, (string | true)[]][] = [
  ['AI conversations', [true, true, true, 'Not tested yet']],
  ['Terminals in tmux', [true, true, true, 'Inside WSL']],
  ['Watch an app window', [true, true, true, true]],
  ['Control an app window', ['With three small tools', 'After remote-code setup', 'After you allow it', true]],
];
const questions: [string, string][] = [
  ['Is it free?', 'Yes. All of it is open source under the MIT license, and you can run the whole thing yourself.'],
  ['Do I have to install tmux?', 'No. You need it only to share a terminal that is already open. AI conversations, app windows and connecting a computer work without it.'],
  ['Does my computer have to stay on?', 'Yes. It has to be awake and online, because the work happens there. If it sleeps, your phone shows it as offline with the time it was last online, and sharing carries on when it wakes.'],
  ['What happens when the screen is locked?', 'Terminals and AI conversations keep working. App windows cannot be used behind a lock screen, so you can choose to keep the computer unlocked while a window is shared. That is off until you turn it on.'],
  ['Can I use an iPhone?', 'Yes, in the browser. The website is made for phone screens, and you can add it to your home screen. The separate app is for Android only.'],
  ['Which assistants does it know?', 'Claude Code and Codex get full conversations, with approvals and questions you can answer. Anything else that runs in a terminal or a window can be shared that way.'],
  ['What if I lose my phone?', 'Sign in from any browser and disconnect your computers. Each one then needs a new code before it can be reached again.'],
  ['Can I use my own server?', 'Yes. The relay is one small program with a SQLite file. Run it on a machine of yours and pair your computers with its address.'],
];
const next = ['A signed Android app to download', 'The extension in the VS Code Marketplace', 'The agent as an npm package, installed with one command', 'End-to-end encryption, so the relay cannot read what it passes on', 'Smoother video for app windows', 'Password reset and email confirmation', 'Copilot Chat conversations'];

export default function Landing({ signedIn }: { signedIn: boolean }) {
  const [menu, setMenu] = useState(false);
  const [past, setPast] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setPast(!entry.isIntersecting)); observer.observe(top.current!);
    // A link to a section arrives before the page is drawn, so go there once it is.
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    return () => observer.disconnect();
  }, []);
  useEffect(() => { const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenu(false); }; addEventListener('keydown', close); return () => removeEventListener('keydown', close); }, []);
  const entry = signedIn ? <a className="b main" {...follow('/app')}>Open Remote Code</a> : <><a className="b plain" {...follow('/sign-in')}>Sign in</a><a className="b main" {...follow('/create-account')}>Create an account</a></>;
  const [safe, safeSeen] = useSeen<HTMLDivElement>();
  return <div className="landing">
    <div ref={top} className="top-mark" />
    <header className={`head${past ? ' past' : ''}${menu ? ' open' : ''}`}><a className="brand" {...follow('/')}><Logo size={22} />Remote Code</a>
      <nav aria-label="Sections">{sections.map(([name, href]) => <a key={href} href={href} onClick={() => setMenu(false)}>{name}</a>)}{!signedIn && <a className="menu-only" {...follow('/create-account')}>Create an account</a>}</nav>
      <div className="head-actions">{entry}</div>
      <button type="button" className="b icon-only plain head-menu" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(value => !value)}><Icon name={menu ? 'close' : 'menu'} size={24} /></button></header>
    <main>
      <section className="hero"><Demo><div className="hero-text"><h1>Your workstation, within reach</h1>
        <p>Leave the desk while your coding assistant works. When it needs you, answer from your phone.</p>
        <div className="row"><a className="b hero-main" href="#set-up">Set it up</a><a className="b hero-second" href={downloads.vscode.url}>{downloads.vscode.published ? 'Get the VS Code extension' : 'VS Code extension'}</a><a className="b hero-second" href={downloads.android.url}>{downloads.android.published ? 'Download for Android' : 'Android app'}</a></div></div></Demo><svg className="hero-prompt" viewBox="0 0 300 520" aria-hidden="true"><path d="M40 50 L250 260 L40 470" fill="none" stroke="currentColor" strokeWidth="84" strokeLinecap="round" strokeLinejoin="round" /></svg></section>

      <section className="statement band" aria-label="What Remote Code is"><p>{statement.split(' ').map((word, index) => <span key={index}>{word} </span>)}</p></section>
      <Day />
      <Abilities />
      <Setup />

      <section className="works band" aria-labelledby="works-title"><h2 id="works-title">What works where</h2>
        <div className="table"><table><thead><tr><td />{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
          <tbody>{support.map(([name, cells]) => <tr key={name}><th scope="row">{name}</th>{cells.map((cell, index) => <td key={index} data-label={columns[index]}>{cell === true ? <span className="yes"><Icon name="check" size={22} /><span className="sr">Yes</span></span> : cell}</td>)}</tr>)}</tbody></table></div>
        <p className="hint">On the phone side, any recent browser works. The Android app needs Android 7 or newer. On KDE Plasma 5.27 with Wayland you can watch a window but not control it.</p></section>

      <section className="privacy" id="privacy" aria-labelledby="privacy-title"><div className="band">
        <h2 id="privacy-title">What leaves your computer, and what does not</h2>
        <div className={safeSeen ? 'route on' : 'route'} ref={safe}><div><Icon name="computer" size={34} /><h3>Your computer</h3><p>Shares only what you picked. Files, other windows and your assistant’s sign-in stay here.</p></div>
          <i aria-hidden="true" /><div><Icon name="refresh" size={34} /><h3>The relay</h3><p>Passes messages between your devices. Holds the latest screen in memory and forgets it when you stop.</p></div>
          <i aria-hidden="true" /><div><svg className="icon" width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect x="8" y="2" width="18" height="30" rx="5" fill="#FF7352" /><rect x="14" y="26" width="6" height="2.4" rx="1.2" fill="#14162B" /></svg><h3>Your phone</h3><p>Shows what is shared to anyone signed in to your account, and to nobody else.</p></div></div>
        <dl><div><dt>You decide, every time</dt><dd>Nothing is visible until you share it. Each share can be watch only, and stops with Ctrl+C.</dd></div>
          <div><dt>The relay can read what it passes on</dt><dd>Connections are encrypted on the way, but not from end to end yet. If that matters for your work, run your own relay.</dd></div>
          <div><dt>No history on the server</dt><dd>The database holds your account, the names of your computers and when they were last online. Conversations stay on your computer, where your assistant keeps them.</dd></div>
          <div><dt>Passwords and keys are never stored as they are</dt><dd>The server keeps only hashes of them. Disconnecting a computer ends its access at once.</dd></div></dl></div></section>

      <section className="open band" id="open-source" aria-labelledby="open-title"><div className="essay">
        <h2 id="open-title">Why it exists, and why it is open</h2>
        <p className="lead">It began with a small annoyance: an assistant that worked for a minute, asked one question, and then waited an hour for someone to come back to the room.</p>
        <p>Coding assistants turned a lot of work into waiting. Not long stretches, but short ones that keep you near the desk in case something is asked. Remote desktops can show you the screen, but a whole desktop on a phone is a poor way to press one button. What was missing was the one question and somewhere to answer it.</p>
        <p>So Remote Code started with that, and grew to cover the terminal and the window next to it.</p>
        <p>It is open source because of what it asks of you. A tool that can type on your computer should not ask for blind trust. You can read every line, run the relay on your own machine, change what you do not like and send improvements back. The MIT license lets anyone use, change and sell it, as long as they keep the copyright notice.</p></div>
        <ul className="repos">{repositories.map(repository => <li key={repository.name}><a href={repository.url}><strong>{repository.name}</strong><span>{repository.about}</span><Icon name="out" size={22} /></a></li>)}</ul>
        <div className="own"><h3>Run your own relay</h3><p>It needs Node.js 24. Put it behind HTTPS, then pair your computers with its address.</p><Command>{`git clone ${repositories[4].url}.git\ncd remote-code-server\nnpm ci && npm run build && npm start`}</Command></div></section>

      <section className="maker" aria-labelledby="maker-title"><div className="band maker-grid"><svg className="portrait" viewBox="0 0 320 360" role="img" aria-label="Placeholder portrait"><rect width="320" height="360" rx="28" fill="#2B3FE0" /><path d="M40 360c0-92 48-136 120-136s120 44 120 136z" fill="#E7EAFF" /><circle cx="160" cy="138" r="66" fill="#93A0FF" /><rect x="206" y="236" width="52" height="92" rx="12" fill="#FF7352" /><rect x="222" y="314" width="20" height="5" rx="2.5" fill="#14162B" /></svg>
        <div><h2 id="maker-title">The developer</h2><p className="maker-name">{developer.name}</p><p className="hint">{developer.role}, {developer.place}</p>{developer.about.map(text => <p key={text}>{text}</p>)}
          <ul className="maker-works">{developer.works.map(work => <li key={work}>{work}</li>)}</ul>
          <div className="row">{developer.links.map(link => <a key={link.name} className="b" href={link.url} rel="me">{link.name}<Icon name="out" size={18} /></a>)}</div></div></div></section>

      <section className="after band" aria-labelledby="next-title"><div><h2 id="next-title">What is next</h2><p className="hint">In roughly this order. Tell us on GitHub if yours is missing.</p></div>
        <ol>{next.map((item, index) => <li key={item} style={{ '--i': index } as CSSProperties}>{item}</li>)}</ol></section>

      <section className="questions band" id="questions" aria-labelledby="questions-title"><h2 id="questions-title">Questions and answers</h2>
        <div>{questions.map(([question, answer]) => <details key={question} name="question"><summary>{question}<Icon name="down" /></summary><p>{answer}</p></details>)}</div></section>

      <section className="last"><div className="band"><h2>Go on, leave the desk</h2><div className="row">{signedIn ? <a className="b hero-main" {...follow('/app')}>Open Remote Code</a> : <a className="b hero-main" {...follow('/create-account')}>Create an account</a>}<a className="b hero-second" href="#set-up">Read the set-up again</a></div></div>
        <svg viewBox="0 0 80 62" aria-hidden="true"><path d="M7 7 L31 31 L7 55" fill="none" stroke="#fff" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" /><g className="last-phone"><rect x="46" width="34" height="62" rx="9" fill="#FF7352" /><rect x="57" y="51" width="12" height="4" rx="2" fill="var(--hero)" /></g></svg></section>
    </main>
    <footer className="foot"><div className="band"><a className="brand" {...follow('/')}><Logo size={22} />Remote Code</a>
      <nav aria-label="Footer"><div><h3>Remote Code</h3>{sections.map(([name, href]) => <a key={href} href={href}>{name}</a>)}</div>
        <div><h3>Get it</h3><a href={downloads.vscode.url}>VS Code extension</a><a href={downloads.android.url}>Android app</a><a href={repositories[0].url}>Agent for your computer</a><a href={repositories[4].url}>Relay server</a></div>
        <div><h3>Follow</h3>{developer.links.map(link => <a key={link.name} href={link.url}>{link.name}</a>)}</div></nav>
      <p>MIT licensed. Claude Code and Codex are products of their own makers, who are not involved in this project.</p></div></footer>
  </div>;
}
