import { useState, type FormEvent } from 'react';

const keys = ['Enter', 'Escape', 'Tab', 'Space', 'Backspace', 'Delete', 'Insert', 'Home', 'End', 'PageUp', 'PageDown',
  ...Array.from({ length: 12 }, (_, index) => `F${index + 1}`), ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'];
const modifierLabels = [['Primary', 'Ctrl / ⌘'], ['Control', 'Ctrl'], ['Alt', 'Alt'], ['Shift', 'Shift'], ['Meta', '⌘ / Win']];
const navigation = [['Enter', 'Enter ↵'], ['Escape', 'Esc'], ['Up', '↑'], ['Down', '↓'], ['Tab', 'Tab'], ['Left', '←'], ['Right', '→'], ['Space', 'Space']];
const quick: [string, string, string[]][] = [['Select all', 'A', ['Primary']], ['Copy', 'C', ['Primary']], ['Paste', 'V', ['Primary']],
  ['Undo', 'Z', ['Primary']], ['Save', 'S', ['Primary']], ['Find', 'F', ['Primary']], ['Command palette', 'P', ['Primary', 'Shift']]];

type Props = { enabled: boolean; terminal: boolean; onKey(key: string, modifiers?: string[]): void };
export function Shortcuts({ enabled, terminal, onKey }: Props) {
  const [custom, setCustom] = useState(false);
  const [key, setKey] = useState('A');
  const [modifiers, setModifiers] = useState(['Primary']);
  function submit(event: FormEvent) { event.preventDefault(); onKey(key, modifiers); }
  function toggle(value: string) {
    setModifiers(current => current.includes(value) ? current.filter(item => item !== value) : [...current, value]);
  }
  return <div className="keys">
    <div className="key-strip" role="group" aria-label="Keys">
      {navigation.map(([value, label]) => <button type="button" key={value} aria-label={value} disabled={!enabled} onClick={() => onKey(value)}>{label}</button>)}
      <button type="button" aria-label={terminal ? 'Interrupt' : 'Ctrl+C'} disabled={!enabled} onClick={() => onKey('C-c')}>{terminal ? 'Interrupt' : 'Ctrl+C'}</button>
      {!terminal && quick.map(([label, value, held]) => <button type="button" key={label} disabled={!enabled} onClick={() => onKey(value, held)}>{label}</button>)}
      <button type="button" aria-expanded={custom} onClick={() => setCustom(value => !value)}>Other keys…</button>
    </div>
    {custom && <form onSubmit={submit} className="shortcut-form">
      {modifierLabels.map(([value, label]) => <label key={value}>
        <input type="checkbox" checked={modifiers.includes(value)} onChange={() => toggle(value)} />{label}</label>)}
      <select aria-label="Shortcut key" value={key} onChange={event => setKey(event.target.value)}>
        {keys.map(value => <option key={value}>{value}</option>)}</select>
      <button type="submit" disabled={!enabled}>Send shortcut</button>
    </form>}
  </div>;
}
