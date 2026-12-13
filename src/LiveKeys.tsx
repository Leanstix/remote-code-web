import { useRef, type KeyboardEvent } from 'react';
import { readKey } from './keyboard';

type Props = { onText(text: string): void; onKey(key: string, modifiers?: string[], repeated?: boolean): void; onLeave(): void };
// Phone keyboards report words and corrections instead of keys, so the field keeps what was typed
// and only the difference is sent: added letters as text, removed ones as Backspace.
export function LiveKeys({ onText, onKey, onLeave }: Props) {
  const sent = useRef('');
  const field = useRef<HTMLInputElement>(null);
  const clear = () => { sent.current = ''; if (field.current) field.current.value = ''; };
  function change(value: string) {
    const before = [...sent.current], after = [...value];
    let same = 0;
    while (same < before.length && same < after.length && before[same] === after[same]) same++;
    for (let index = same; index < before.length; index++) onKey('Backspace');
    if (after.length > same) onText(after.slice(same).join(''));
    sent.current = value;
  }
  function press(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape' && event.shiftKey) { onLeave(); return; }
    const typed = readKey(event.nativeEvent);
    // Letters arrive as a change of the field; removing one of them does too.
    if (!typed || 'text' in typed || (typed.key === 'Backspace' && !typed.modifiers.length && sent.current)) return;
    event.preventDefault(); clear(); onKey(typed.key, typed.modifiers, event.repeat);
  }
  return <label className="live">Each key goes straight to the terminal.<span className="mouse-only"> Press Shift+Esc to stop.</span>
    <input ref={field} className="field mono" aria-label="Type live" autoFocus autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="enter"
      onChange={event => change(event.target.value)} onKeyDown={press}
      onSelect={event => { const { value, selectionEnd } = event.currentTarget; if (selectionEnd !== value.length) event.currentTarget.setSelectionRange(value.length, value.length); }} /></label>;
}
