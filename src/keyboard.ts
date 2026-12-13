const named: Record<string, string> = { ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right' };
const passed = ['Enter', 'Escape', 'Tab', 'Backspace', 'Delete', 'Insert', 'Home', 'End', 'PageUp', 'PageDown',
  ...Array.from({ length: 12 }, (_, index) => `F${index + 1}`)];
type Press = Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'> & { getModifierState(name: string): boolean };
export type Typed = { text: string } | { key: string; modifiers: string[] } | null;

// Turns a key press in the browser into what the workstation should receive.
export function readKey(event: Press, mac = /Mac|iP(hone|ad)/.test(navigator.platform)): Typed {
  // AltGr is how many layouts type ordinary characters such as @ and €.
  const command = (event.ctrlKey || event.altKey || event.metaKey) && !event.getModifierState('AltGraph');
  const single = [...event.key].length === 1;
  if (single && !command) return { text: event.key };
  const modifiers = [
    ...(mac ? event.metaKey : event.ctrlKey) ? ['Primary'] : [],
    ...mac && event.ctrlKey ? ['Control'] : [],
    ...event.altKey ? ['Alt'] : [], ...event.shiftKey ? ['Shift'] : [],
    ...!mac && event.metaKey ? ['Meta'] : [],
  ];
  if (single) {
    const key = event.key === ' ' ? 'Space' : event.key.toUpperCase();
    return key === 'Space' || /^[A-Z0-9]$/.test(key) ? { key, modifiers } : null;
  }
  const key = named[event.key] ?? (passed.includes(event.key) ? event.key : undefined);
  return key ? { key, modifiers } : null;
}
