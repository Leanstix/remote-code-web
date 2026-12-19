import { useEffect, useRef, useState, type ReactNode } from 'react';
import { apiOrigin } from '../api';
import { Icon, type IconName } from '../icons';
import { downloads, install, repositories } from '../links';
import { follow } from '../path';
import { Rig } from './Rig';
import { Choice, Command } from '../ui';

type System = 'linux' | 'mac' | 'windows';
const guess = (): System => /Win/.test(navigator.platform) ? 'windows' : /Mac|iP/.test(navigator.platform) ? 'mac' : 'linux';
const url = (name: string) => repositories.find(repository => repository.name === `remote-code-${name}`)!.url;
const clone = (name: string) => `git clone ${url(name)}.git\ncd remote-code-${name}`;

export function Setup() {
  const [system, setSystem] = useState<System>(guess);
  const list = useRef<HTMLOListElement>(null);
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    // The step that has reached the middle of the screen, even after a jump past several.
    const steps = [...list.current!.children]; let frame = 0;
    const measure = () => { frame = 0; setCurrent(Math.max(0, steps.filter(step => step.getBoundingClientRect().top < innerHeight * .48).length - 1)); };
    const ask = () => { frame ||= requestAnimationFrame(measure); };
    measure(); addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', ask); removeEventListener('resize', ask); };
  }, []);
  const names = ['Create an account', 'Install the agent', 'Connect the computer', 'Share something', 'Open it on your phone'];
  return <section className="setup band" id="set-up" aria-labelledby="setup-title">
    <div className="setup-head"><h2 id="setup-title">Set it up</h2><p>About ten minutes the first time. After that, sharing is one command.</p></div>
    <div className="setup-grid">
      <div className="setup-side"><Rig step={current} /><nav aria-label="Set-up steps" className="setup-nav"><ol>{names.map((name, index) => <li key={name} className={index < current ? 'past' : index === current ? 'on' : ''}><a href={`#step-${index + 1}`} aria-current={index === current ? 'step' : undefined}>{name}</a></li>)}</ol></nav></div>
      <ol className="setup-steps" ref={list}>
        <Step n={1} title={names[0]}><p>You need an email address and a password of at least 12 characters. Use the same account on your phone and in the browser.</p>
          <div className="row"><a className="b main" {...follow('/create-account')}>Create an account</a><a className="b" {...follow('/sign-in')}>Sign in</a></div></Step>
        <Step n={2} title={names[1]}><p>The agent is a small command, <code>remote-code</code>, that runs on the computer you want to reach. Install <a href="https://nodejs.org">Node.js 24 or newer</a>, which includes npm, then run this in a terminal. If the agent is already installed, skip to the next step.</p>
          <Command>{install}</Command>
          <Choice label="Your computer" value={system} onChange={setSystem} options={[['linux', 'Linux'], ['mac', 'macOS'], ['windows', 'Windows']]} />
          <div className="system">{system === 'linux' && <><p>To click and type in app windows on X11, add three small tools. Viewing works without them.</p><Command>sudo apt install xdotool xclip x11-utils</Command>
            <p>On GNOME with Wayland, run <code>remote-code setup</code> once and log out and in again. It lets a shared window come to the front when you use it.</p></>}
            {system === 'mac' && <p>Nothing else to install. The first time you share a window, macOS asks for Screen Recording, and for Accessibility if you want to control it. Allow both for the terminal you use.</p>}
            {system === 'windows' && <p>Nothing else to install. App windows work right away. Terminals that run in tmux can be shared from inside WSL.</p>}</div>
          <details className="aside"><summary>Do I need tmux?</summary><p>No. Connecting a computer, AI conversations and app windows all work without it. You only need tmux to share a terminal that is already open, because that is what lets the agent join it without disturbing it. If you want that, install tmux and start your work inside it with <code>tmux new -s work</code>.</p></details></Step>
        <Step n={3} title={names[2]}><p>Ask the agent for a code. Give the computer a name you will recognise, or leave the name out.</p>
          <Command>{`remote-code pair --server ${apiOrigin || location.origin} --name "Office desk"`}</Command>
          <p>It shows ten characters, such as <code>7F3A9C04E2</code>. Sign in here, open <strong>Computers</strong>, choose <strong>Connect a computer</strong> and type them in. A code works for ten minutes, and you do this once for each computer.</p>
          <p>You can rename a computer later, and see there whether it is online or when it last was.</p></Step>
        <Step n={4} title={names[3]}><p>Nothing is visible until you share it. Choose what you want to reach and where you are sitting, and this shows you exactly what to do.</p><Chooser /></Step>
        <Step n={5} title={names[4]}><p>Open this website in any browser, on any phone, tablet or computer, and sign in. Whatever you shared is already there. On an Android phone you can also use the app.</p>
          {downloads.android.published ? <a className="b main" href={downloads.android.url}>Download for Android</a> : <><p>The Android app is not in a store yet. For now you build it yourself, with the phone connected by USB and the Android SDK installed:</p>
            <Command>{`${clone('android')}\nnpm ci\nnpx expo run:android --variant release`}</Command>
            <div className="row"><a className="b" href={downloads.android.url}>Android app on GitHub<Icon name="out" size={18} /></a></div></>}</Step>
      </ol>
    </div></section>;
}

const Step = ({ n, title, children }: { n: number; title: string; children: ReactNode }) => <li id={`step-${n}`}><span className="step-number" aria-hidden="true">{n}</span><div><h3>{title}</h3>{children}</div></li>;

type From = 'vscode' | 'terminal';
type What = 'ai' | 'terminal' | 'window';
const things: [What, string, string, IconName][] = [['ai', 'AI conversations', 'Claude Code and Codex across projects', 'chat'], ['terminal', 'A terminal', 'One that is open in tmux', 'terminal'], ['window', 'An app window', 'Your editor, a browser, anything', 'window']];

function Chooser() {
  const [from, setFrom] = useState<From>('vscode');
  const [what, setWhat] = useState<What>('ai');
  const [access, setAccess] = useState<'control' | 'watch'>('control');
  const control = access === 'control', flag = control ? ' --interactive' : '';
  const palette = { ai: 'Remote Code: Share All AI Workspaces', terminal: 'Remote Code: Share Terminal', window: 'Remote Code: Share App Window' }[what];
  const after = { ai: 'Discovered projects appear separately on your phone. Choose one to continue or start conversations.', terminal: 'The terminal keeps running exactly as it was. Sharing only adds a second pair of eyes and hands.', window: 'You get a live picture of that one window. The rest of the screen is never captured.' }[what];
  return <div className="chooser">
    <div className="chooser-pick">
      <div className="things" role="group" aria-label="What to share">{things.map(([id, name, text, icon]) => <button type="button" key={id} className="thing" aria-pressed={what === id} onClick={() => setWhat(id)}><Icon name={icon} size={26} /><strong>{name}</strong><small>{text}</small></button>)}</div>
      <div className="chooser-options"><Choice label="Where you are" value={from} onChange={setFrom} options={[['vscode', 'In VS Code'], ['terminal', 'In a terminal']]} />
        {what !== 'ai' && <Choice label="Access" value={access} onChange={setAccess} options={[['control', 'Allow control'], ['watch', 'Watch only']]} />}</div></div>
    <div className="chooser-do" key={from + what + access}>
      {from === 'vscode' ? <ol>
        <li><p><strong>Add the extension, once.</strong> {downloads.vscode.published ? <a href={downloads.vscode.url}>Install Remote Code from the Marketplace.</a> : <>It is not in the Marketplace yet, so build it from <a href={downloads.vscode.url}>its repository</a>:</>}</p>
          {!downloads.vscode.published && <Command>{`${clone('vscode')}\nnpm ci && npm run package\ncode --install-extension remote-code-vscode-*.vsix`}</Command>}</li>
        <li><p>Open the command palette with <kbd>Ctrl</kbd> <kbd>Shift</kbd> <kbd>P</kbd>, or <kbd>⌘</kbd> <kbd>Shift</kbd> <kbd>P</kbd> on a Mac, and run <strong>{palette}</strong>.</p></li>
        {what === 'ai' ? <li><p>A terminal opens and keeps the discovered workspaces shared. If you use Codex, reload the window once when VS Code offers it.</p></li>
          : <li><p>Choose {what === 'terminal' ? 'the terminal' : 'the window'} from the list, then <strong>{control ? 'Allow control' : 'Watch only'}</strong>.{what === 'window' && ' On Wayland, your desktop shows its own picker instead of the list.'}</p></li>}
        <li><p>{after} To stop, press <kbd>Ctrl</kbd> <kbd>C</kbd> in the terminal that opened.</p></li></ol>
        : <ol>{what === 'ai' ? <li><p>Run this on the workstation to share its discovered AI workspaces.</p><Command>{'remote-code share --all-ai-workspaces'}</Command></li>
          : <><li><p>List what you can share.</p><Command>{what === 'terminal' ? 'remote-code panes' : 'remote-code windows'}</Command></li>
            <li><p>Share one, using its ID from the list.{what === 'window' && ' On Wayland the ID is always portal:window.'}</p><Command>{what === 'terminal' ? `remote-code share --pane %0${flag}` : `remote-code share --window window:123:0${flag}`}</Command></li></>}
          <li><p>{after} Press <kbd>Ctrl</kbd> <kbd>C</kbd> to stop.</p></li></ol>}
      {what !== 'ai' && <p className="access"><Icon name={control ? 'keys' : 'eye'} />{control ? 'Allow control: you can type and click in it from your phone. Anyone signed in to your account can do the same.' : 'Watch only: you can look from your phone, but nothing you do there reaches the computer.'}</p>}
    </div></div>;
}
