import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './icons';

export function Command({ children }: { children: string }) {
  const [copied, setCopied] = useState(false);
  const code = useRef<HTMLElement>(null);
  async function copy() {
    try { await navigator.clipboard.writeText(children); setCopied(true); setTimeout(() => setCopied(false), 1500); }
    catch { getSelection()?.selectAllChildren(code.current!); /* Without clipboard access the text is selected to copy by hand. */ }
  }
  return <div className="command"><pre><code ref={code}>{children}</code></pre>
    <button type="button" aria-label="Copy command" onClick={() => void copy()}>{copied ? 'Copied' : 'Copy'}</button></div>;
}

// A window in the middle on larger screens and a sheet from the bottom on phones.
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog ref={dialog} className="dialog" aria-label={title} onClose={onClose}
    onClick={event => { if (event.target === dialog.current) dialog.current?.close(); }}>
    <div className="dialog-body">
      <header><h2>{title}</h2><button type="button" className="b icon-only plain" aria-label="Close" onClick={() => dialog.current?.close()}><Icon name="close" /></button></header>
      {children}
    </div></dialog>;
}

export const Choice = <T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [NoInfer<T>, string, string?])[]; onChange(value: NoInfer<T>): void }) =>
  <div className="seg" role="group" aria-label={label}>{options.map(([option, text, only]) =>
    <button type="button" key={option} className={only} aria-pressed={value === option} onClick={() => onChange(option)}>{text}</button>)}</div>;

export const touchScreen = () => matchMedia('(pointer: coarse)').matches;
