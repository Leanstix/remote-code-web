import { useState, type FormEvent } from 'react';

const keys = ['Enter', 'Escape', 'Tab', 'Space', 'Backspace', 'Delete', 'Insert', 'Home', 'End', 'PageUp', 'PageDown',
  ...Array.from({ length: 12 }, (_, index) => `F${index + 1}`), ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'];
const modifierLabels = [['Primary', 'Ctrl / ⌘'], ['Control', 'Ctrl'], ['Alt', 'Alt'], ['Shift', 'Shift'], ['Meta', '⌘ / Win']];
const quick = [
  { label: 'Select all', key: 'A' }, { label: 'Copy', key: 'C' }, { label: 'Paste', key: 'V' },
  { label: 'Undo', key: 'Z' }, { label: 'Save', key: 'S' }, { label: 'Find', key: 'F' },
];

export function Shortcuts({ enabled, onKey }: { enabled: boolean; onKey(key: string, modifiers?: string[]): void }) {
  const [key, setKey] = useState('A');
  const [modifiers, setModifiers] = useState(['Primary']);
  function submit(event: FormEvent) { event.preventDefault(); onKey(key, modifiers); }
  function toggle(value: string) {
    setModifiers(current => current.includes(value) ? current.filter(item => item !== value) : [...current, value]);
  }
  return <details className="shortcut-controls"><summary>Keyboard shortcuts</summary>
    <div className="terminal-keys">{quick.map(value => <button type="button" key={value.label} disabled={!enabled}
      onClick={() => onKey(value.key, ['Primary'])}>{value.label}</button>)}
      <button type="button" disabled={!enabled} onClick={() => onKey('P', ['Primary', 'Shift'])}>Command palette</button>
    </div>
    <form onSubmit={submit} className="shortcut-form">
      <label>Key<select aria-label="Shortcut key" value={key} onChange={event => setKey(event.target.value)}>
        {keys.map(value => <option key={value}>{value}</option>)}</select></label>
      <div className="shortcut-modifiers">{modifierLabels.map(([value, label]) => <label key={value}>
        <input type="checkbox" checked={modifiers.includes(value)} onChange={() => toggle(value)} />{label}</label>)}</div>
      <button type="submit" disabled={!enabled}>Send shortcut</button>
    </form>
  </details>;
}
