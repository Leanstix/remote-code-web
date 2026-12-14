import { useState } from 'react';
import { Icon } from './icons';
import { Dialog } from './ui';
import type { Setting, SharedSource, useRelay } from './useRelay';

const about = {
  permissions: { icon: 'shield', name: 'Permissions', title: 'What it may do without asking' },
  model: { icon: 'chip', name: 'Model', title: 'Model' },
  effort: { icon: 'depth', name: 'Reasoning', title: 'How deeply it thinks' },
} as const;
const chosen = (setting: Setting) => setting.options.find(option => option.value === setting.value)?.label;

// What the assistant may do, which model it uses and how deeply it thinks. Computers that cannot change these do not list them.
export function Settings({ relay, source }: { relay: ReturnType<typeof useRelay>; source: SharedSource }) {
  const [open, setOpen] = useState<Setting['id'] | null>(null);
  if (!relay.interactive || !source.settings?.length) return null;
  const shown = source.settings.find(setting => setting.id === open), later = source.provider === 'codex';
  const pick = (setting: Setting, option: Setting['options'][number]) => {
    if (option.value !== setting.value && !relay.command(`/set ${setting.id} ${option.value}`, `${about[setting.id].name}: ${option.label}${later ? ', from its next response' : ''}.`)) return;
    setOpen(null);
  };
  const note = `${later ? 'Used from its next response. ' : ''}${source.deviceName} remembers this for the project.`;
  return <div className="settings" role="group" aria-label="Assistant settings">
    {source.settings.map(setting => { const { icon, name } = about[setting.id], label = chosen(setting);
      return <button type="button" key={setting.id} className="b plain" aria-haspopup="dialog" aria-label={`${name}: ${label ?? 'set on the computer'}`} title={name} onClick={() => setOpen(setting.id)}>
        <Icon name={icon} size={18} /><span>{label ?? name}</span></button>; })}
    {shown && <Dialog title={about[shown.id].title} onClose={() => setOpen(null)}>
      <div className="picks">{shown.options.map(option => <button type="button" key={option.value} className="pick" aria-pressed={option.value === shown.value} disabled={relay.pending} onClick={() => pick(shown, option)}>
        <span><strong>{option.label}</strong>{option.about && <small>{option.about}</small>}</span>{option.value === shown.value && <Icon name="check" />}</button>)}</div>
      <p className="hint">{note}</p></Dialog>}
  </div>;
}
