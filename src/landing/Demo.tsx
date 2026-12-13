import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '../icons';
import { useCalm } from './motion';

type Line = { who: 'you' | 'assistant' | 'step'; text: string };
type Stage = 'start' | 'ask' | 'busy' | 'next' | 'shop' | 'ordered';
const opening: Line[] = [{ who: 'you', text: 'Checkout fails with a gift card. Fix it.' }, { who: 'step', text: 'Edited src/cart/total.ts' }, { who: 'step', text: 'Ran npm test, 14 passed' }];

// One conversation shown on two screens, the way Remote Code works. The visitor holds the phone.
export function Demo({ children }: { children: ReactNode }) {
  const calm = useCalm();
  const [log, setLog] = useState<Line[]>([]);
  const [stage, setStage] = useState<Stage>('start');
  const [asked, setAsked] = useState(false);
  const [tested, setTested] = useState(false);
  const [pulse, setPulse] = useState<{ id: number; to: 'phone' | 'computer' } | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const phoneLog = useRef<HTMLDivElement>(null), computerLog = useRef<HTMLDivElement>(null);
  const pace = calm ? .25 : 1;
  const later = (wait: number, action: () => void) => { timers.current.push(setTimeout(action, wait * pace)); };
  const add = (...lines: Line[]) => setLog(all => [...all, ...lines]);
  const send = (to: 'phone' | 'computer') => setPulse(now => ({ id: (now?.id ?? 0) + 1, to }));
  function begin() {
    timers.current.forEach(clearTimeout); timers.current = [];
    setLog([]); setStage('start'); setAsked(false); setTested(false); setPulse(null);
    opening.forEach((line, index) => later(500 + index * 650, () => add(line)));
    later(2600, () => send('phone'));
    later(3200, () => setStage('ask'));
  }
  useEffect(() => { begin(); return () => timers.current.forEach(clearTimeout); }, []);
  useEffect(() => { for (const box of [phoneLog.current, computerLog.current]) box?.scrollTo({ top: box.scrollHeight, behavior: calm ? 'auto' : 'smooth' }); }, [log, stage]);

  function answer(yes: boolean) {
    setStage('busy'); setAsked(true); send('computer');
    later(600, () => add({ who: 'step', text: yes ? 'Approved from your phone' : 'Declined from your phone' }));
    if (yes) later(1700, () => add({ who: 'step', text: 'Ran npm run db:migrate' }));
    later(yes ? 2700 : 1600, () => { add({ who: 'assistant', text: yes ? 'Done. The checkout works on staging.' : 'Okay, staging stays as it is. The fix is on your computer.' }); send('phone'); setStage('next'); });
  }
  function test() {
    setStage('busy'); setTested(true); send('computer'); add({ who: 'you', text: 'Add a test for it' });
    later(1300, () => add({ who: 'step', text: 'Created test/gift-card.spec.ts' }));
    later(2300, () => { add({ who: 'assistant', text: 'Added. All 15 tests pass.' }); send('phone'); setStage('next'); });
  }
  function shop() { send('computer'); setStage('busy'); later(600, () => { setStage('shop'); send('phone'); }); }
  function order() { send('computer'); later(900, () => setStage('ordered')); }
  const window = stage === 'shop' || stage === 'ordered';
  const working = stage === 'busy' || stage === 'start';
  const said = { start: 'The assistant is working on the computer.', ask: 'The assistant asks to run a command. Approve or decline it on the phone.', busy: 'The computer is working on it.', next: 'The assistant finished. Ask for something else on the phone.',
    shop: 'The phone shows a window from the computer. Press Place order.', ordered: 'The click reached the computer. The order is placed.' }[stage];

  return <div className={`demo demo-${stage}`}>{children}
    <div className="computer"><div className="desk" aria-hidden="true" /><div className="screen">
      <div className="titlebar"><i /><i /><i /><span>{window ? 'Store preview' : 'storefront'}</span></div>
      {window ? <div className="shop-wrap"><Shop ordered={stage === 'ordered'} /><svg className="pointer" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l14 10-6.5 1L10 21z" fill="#14162B" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" /></svg></div>
        : <div className="editor"><div className="files" aria-hidden="true"><b>src</b><span>cart</span><span className="on">total.ts</span><span>checkout.ts</span><b>test</b><span>cart.spec.ts</span>{tested && <span className="new">gift-card.spec.ts</span>}</div>
          <div className="lines" ref={computerLog} aria-hidden="true">{log.map((line, index) => <Entry key={index} {...line} />)}
            {!asked && stage === 'ask' && <p className="ask">May I run <code>npm run db:migrate</code> on staging?</p>}
            <p className="state"><span className="cursor" />{stage === 'ask' ? 'Waiting for you' : working ? 'Working' : 'Ready'}</p></div></div>}
    </div><div className="stand" aria-hidden="true" /></div>
    <div className="wire" aria-hidden="true">{pulse && <i key={pulse.id} className={`pulse to-${pulse.to}`} />}</div>
    <div className="phone" role="group" aria-label="Try it. You hold the phone, and the computer is at home."><div className="phone-screen">
      <div className="phone-bar"><strong>{window ? 'Store preview' : 'storefront'}</strong><span><span className="cursor" />Live</span></div>
      {window ? <div className="phone-window"><div className="mini"><Shop ordered={stage === 'ordered'} onOrder={stage === 'shop' ? order : undefined} /></div>
        <p>{stage === 'ordered' ? 'Your tap pressed the button on the computer.' : 'This is the window on your computer. Press Place order.'}</p>
        {stage === 'ordered' && <button type="button" className="b" onClick={begin}><Icon name="refresh" size={18} />Start again</button>}</div>
        : <><div className="phone-log" ref={phoneLog}>{log.map((line, index) => <Entry key={index} {...line} />)}{working && <p className="state"><span className="cursor" />Working</p>}</div>
          {stage === 'ask' && <div className="phone-ask"><h3>Run this on staging?</h3><code>npm run db:migrate</code>
            <div><button type="button" className="b main nudge" onClick={() => answer(true)}>Approve</button><button type="button" className="b" onClick={() => answer(false)}>Decline</button></div></div>}
          {stage === 'next' && <div className="phone-next">{!tested && <button type="button" className="b" onClick={test}>Add a test for it</button>}<button type="button" className="b nudge" onClick={shop}>Show me the shop</button></div>}</>}
    </div></div>
    <p className="sr" role="status">{said}</p>
  </div>;
}

const Entry = ({ who, text }: Line) => who === 'step' ? <p className="entry-step"><Icon name="check" size={16} />{text}</p> : <p className={who === 'you' ? 'entry-you' : 'entry-said'}>{text}</p>;

export function Shop({ ordered, onOrder }: { ordered: boolean; onOrder?(): void }) {
  const total = <><span>Total</span><b>0.00</b></>;
  return <div className="shop"><div className="cart"><b>Your cart</b>
    <p><svg viewBox="0 0 72 72" aria-hidden="true"><rect width="72" height="72" rx="10" fill="#F3D9A4" /><path d="M24 30c0-16 24-16 24 0" fill="none" stroke="#7A4E12" strokeWidth="4" /><path d="M18 30h36l4 30H14z" fill="#B8761F" /></svg>Canvas tote<span>28.00</span></p>
    <p><svg viewBox="0 0 72 72" aria-hidden="true"><rect width="72" height="72" rx="10" fill="#C9DDE6" /><path d="M46 30h6a8 8 0 010 18h-6" fill="none" stroke="#1E5A73" strokeWidth="5" /><path d="M18 22h30v30a6 6 0 01-6 6H24a6 6 0 01-6-6z" fill="#2E7D9C" /></svg>Enamel mug<span>16.50</span></p></div>
    <div className="summary"><p>Gift card<span>-44.50</span></p><p>{total}</p>{onOrder ? <button type="button" onClick={onOrder}>Place order</button> : <span className="place">{ordered ? 'Order placed' : 'Place order'}</span>}</div></div>;
}
