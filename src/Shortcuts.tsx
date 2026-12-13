import { useState } from 'react';
import { Icon } from './icons';
import { Dialog } from './ui';

export const specialKeys = ['Enter', 'Escape', 'Tab', 'Space', 'Backspace', 'Delete', 'Insert', 'Home', 'End', 'PageUp', 'PageDown', 'Up', 'Down', 'Left', 'Right',
  ...Array.from({ length: 12 }, (_, index) => `F${index + 1}`)];
const names: Record<string, string> = { Escape: 'Esc', PageUp: 'Page Up', PageDown: 'Page Down', Up: '↑', Down: '↓', Left: '←', Right: '→' };
const modifierLabels = [['Primary', 'Ctrl / ⌘'], ['Control', 'Ctrl'], ['Alt', 'Alt'], ['Shift', 'Shift'], ['Meta', '⌘ / Win']];
const navigation = [['Enter', 'Enter'], ['Escape', 'Esc'], ['Up', '↑'], ['Down', '↓'], ['Left', '←'], ['Right', '→'], ['Tab', 'Tab'], ['Space', 'Space'], ['Backspace', '⌫']];
const quick: [string, string, string[]][] = [['Select all', 'A', ['Primary']], ['Copy', 'C', ['Primary']], ['Paste', 'V', ['Primary']],
  ['Undo', 'Z', ['Primary']], ['Save', 'S', ['Primary']], ['Find', 'F', ['Primary']], ['Command palette', 'P', ['Primary', 'Shift']]];

type Props = { terminal: boolean; onKey(key: string, modifiers?: string[]): void };
export function Shortcuts({ terminal, onKey }: Props) {
  const [custom, setCustom] = useState(false);
  return <div className="key-strip" role="group" aria-label="Keys">
    {navigation.map(([value, label]) => <button type="button" className="b" key={value} aria-label={value} onClick={() => onKey(value)}>{label}</button>)}
    <button type="button" className="b" aria-label={terminal ? 'Interrupt' : 'Ctrl+C'} onClick={() => onKey('C-c')}>Ctrl+C</button>
    {!terminal && quick.map(([label, value, held]) => <button type="button" className="b" key={label} onClick={() => onKey(value, held)}>{label}</button>)}
    <button type="button" className="b" onClick={() => setCustom(true)}><Icon name="keys" />More keys</button>
    {custom && <Combination onKey={onKey} onClose={() => setCustom(false)} />}
  </div>;
}

function Combination({ onKey, onClose }: { onKey: Props['onKey']; onClose(): void }) {
  const [key, setKey] = useState('P');
  const [modifiers, setModifiers] = useState(['Primary', 'Shift']);
  const toggle = (value: string) => setModifiers(current => current.includes(value) ? current.filter(item => item !== value) : [...current, value]);
  const said = [...modifierLabels.filter(([value]) => modifiers.includes(value)).map(([, label]) => label), names[key] ?? key].join(' + ');
  return <Dialog title="Send a key combination" onClose={onClose}>
    <div><h3>Hold</h3><div className="row" role="group" aria-label="Hold">{modifierLabels.map(([value, label]) =>
      <button type="button" className="b" key={value} aria-pressed={modifiers.includes(value)} onClick={() => toggle(value)}>{label}</button>)}</div></div>
    <label>Then press a letter or number<input className="field letter" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={key.length === 1 ? key : ''}
      onChange={event => { const typed = event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(-1); if (typed) setKey(typed); }} /></label>
    <div><h3>Or another key</h3><div className="row" role="group" aria-label="Or another key">{specialKeys.map(value =>
      <button type="button" className="b" key={value} aria-label={value} aria-pressed={key === value} onClick={() => setKey(value)}>{names[value] ?? value}</button>)}</div></div>
    <button type="button" className="b main" onClick={() => onKey(key, modifierLabels.map(([value]) => value).filter(value => modifiers.includes(value)))}>Send {said}</button>
  </Dialog>;
}
