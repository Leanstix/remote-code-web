import { useState } from 'react';
import { Icon } from './icons';
import { Choice, Command, Dialog } from './ui';

type Kind = 'ai' | 'terminal' | 'window';
const kinds = [['ai', 'AI workspaces', 'Claude Code and Codex conversations grouped by project', 'chat'], ['terminal', 'Terminal', 'One that is already open, running in tmux', 'terminal'],
  ['window', 'App window', 'Any window on the computer, as a live picture', 'window']] as const;

export function ShareDialog({ start = 'ai', onClose }: { start?: Kind; onClose(): void }) {
  const [kind, setKind] = useState<Kind>(start);
  const [access, setAccess] = useState<'control' | 'watch'>('control');
  const flag = access === 'control' ? ' --interactive' : '';
  return <Dialog title="Share something" onClose={onClose}>
    <div className="picks" role="group" aria-label="What to share">{kinds.map(([id, label, text, icon]) => <button type="button" key={id} className="pick" aria-pressed={kind === id} onClick={() => setKind(id)}>
      <Icon name={icon} size={24} /><span><strong>{label}</strong><small>{text}</small></span></button>)}</div>
    {kind === 'ai' ? <><p>In VS Code on that computer, open the command palette and run <strong>Remote Code: Share All AI Workspaces</strong>. Or run this on the computer:</p>
      <Command>remote-code share --all-ai-workspaces</Command><p className="hint">Discovered projects appear separately here. To share only one project, run Remote Code: Share Current AI Workspace in VS Code.</p></>
      : <><Choice label="Access" value={access} onChange={setAccess} options={[['control', 'Allow control'], ['watch', 'Watch only']]} />
        <p className="hint">{access === 'control' ? 'You can type and click from here.' : 'You can look, but nothing you do here reaches the computer.'}</p>
        <p>Run these on that computer. The first lists what you can share.</p>
        <Command>{kind === 'terminal' ? 'remote-code panes' : 'remote-code windows'}</Command>
        <Command>{(kind === 'terminal' ? 'remote-code share --pane %0' : 'remote-code share --window WINDOW_ID') + flag}</Command>
        <p className="hint">{kind === 'terminal' ? 'Replace %0 with the ID from the list. Terminals outside tmux can be shared as an app window.'
          : 'Replace WINDOW_ID with the ID from the list. On Linux with Wayland it is always portal:window, and you pick the window on that computer.'}</p></>}
  </Dialog>;
}
