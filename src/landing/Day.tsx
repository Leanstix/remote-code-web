import { useCallback, useEffect, useRef, useState } from 'react';
import './day.css';
import { Icon } from '../icons';
import type { Film, Heads } from './day/film';
import { track } from './day/curve';
import { beats, bubbles, change, clockWay, END, message, phoneAt, type Screen } from './day/story';
import { useCalm, useProgress } from './motion';

const clockAt = track(clockWay);
const clock = (moment: number) => { const minutes = Math.round(clockAt(moment)[0]); return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`; };
// Drawing 3D without a graphics chip would slow the whole page down, so those visitors get the pictures.
const canDraw = () => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }); if (!gl) return false;
    const names = gl.getExtension('WEBGL_debug_renderer_info'), name = String(names ? gl.getParameter(names.UNMASKED_RENDERER_WEBGL) : '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
  } catch { return false; }
};

export function Day() {
  const calm = useCalm();
  const [able, setAble] = useState(canDraw);
  const fail = useCallback(() => setAble(false), []);
  return calm || !able ? <Album /> : <Story onFail={fail} />;
}

// The same day as a set of pictures, for people who prefer less motion and for browsers without 3D.
const Album = () => <section className="day-album band" id="a-day-away" aria-labelledby="day-title"><h2 id="day-title">A day away from the desk</h2>
  <ol>{beats.map((beat, index) => <li key={beat.time}><img src={`/day/${index + 1}.webp`} width="960" height="640" alt="" loading="lazy" /><time>{beat.time}</time><h3>{beat.title}</h3><p>{beat.text}</p></li>)}</ol></section>;

type View = { beat: number; screen: Screen | null; bubble: number };
const BEFORE = -2, AFTER = -3;
const viewAt = (moment: number): View => ({ beat: moment < 3.8 ? BEFORE : moment > 109.4 ? AFTER : beats.findIndex(beat => moment >= beat.from && moment < beat.to), screen: phoneAt(moment), bubble: bubbles.findIndex(bubble => moment >= bubble.from && moment < bubble.to) });

function Story({ onFail }: { onFail: () => void }) {
  const section = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null), time = useRef<HTMLParagraphElement>(null), says = useRef<HTMLDivElement>(null), line = useRef<HTMLElement>(null), film = useRef<Film>(null), aim = useRef(0);
  const [view, setView] = useState<View>(() => viewAt(0)), [ready, setReady] = useState(false);
  const last = useRef(view); last.current = view;

  const show = useCallback((moment: number, heads?: Heads) => {
    const next = viewAt(moment);
    if (JSON.stringify(next) !== JSON.stringify(last.current)) setView(next);
    const now = clock(moment); if (time.current && time.current.textContent !== now) time.current.textContent = now;
    line.current?.style.setProperty('--done', String(moment / END));
    const box = says.current, who = bubbles[next.bubble]?.who;
    if (box && heads && who) { const [x, y] = heads[who], wide = box.offsetWidth / 2 + 12, at = Math.min(innerWidth - wide, Math.max(wide, x)); box.style.transform = `translate3d(${at}px, ${Math.max(120, y)}px, 0)`; box.style.setProperty('--tail', `${x - at}px`); }
  }, []);
  useProgress(section, progress => { aim.current = progress * END; if (film.current) film.current.aim(aim.current); else show(aim.current); });

  // The 3D part is only fetched when the section is close, and only drawn while it can be seen.
  useEffect(() => {
    const element = section.current!, surface = canvas.current!;
    let gone = false, asked = false, seen = false;
    const fit = () => film.current?.resize();
    const lost = (event: Event) => { event.preventDefault(); onFail(); };
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || asked) return;
      asked = true;
      const idle = new Promise<void>(next => 'requestIdleCallback' in window ? requestIdleCallback(() => next(), { timeout: 2500 }) : setTimeout(next, 1200));
      idle.then(() => Promise.all([import('./day/film'), document.fonts?.load('600 20px "Geist Variable"').catch(() => undefined)])).then(([{ makeFilm }]) => gone ? null : makeFilm(surface, (moment, heads) => film.current && show(moment, heads))).then(made => {
        if (!made || gone) { made?.dispose(); return; }
        film.current = made; film.current.jump(aim.current); film.current.play(seen && !document.hidden); setReady(true);
      }).catch(() => { if (!gone) onFail(); });
    }, { rootMargin: '250% 0px' });
    const visible = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; film.current?.play(seen && !document.hidden); });
    const hidden = () => film.current?.play(seen && !document.hidden);
    const sized = new ResizeObserver(fit);
    near.observe(element); visible.observe(element); sized.observe(surface); document.addEventListener('visibilitychange', hidden); surface.addEventListener('webglcontextlost', lost);
    return () => { gone = true; near.disconnect(); visible.disconnect(); sized.disconnect(); document.removeEventListener('visibilitychange', hidden); surface.removeEventListener('webglcontextlost', lost); film.current?.dispose(); film.current = null; };
  }, [onFail, show]);

  const open = !!view.screen, dinner = view.screen?.kind === 'approve';
  // Makes room in the picture for the words and the phone.
  useEffect(() => {
    const place = () => { const tall = innerWidth < 700 || innerHeight > innerWidth; film.current?.shift(tall ? 0 : open ? dinner ? .05 : -.02 : -.1, tall ? open ? .04 : -.05 : .05); };
    place(); addEventListener('resize', place); return () => removeEventListener('resize', place);
  }, [open, dinner, ready]);

  const go = (moment: number) => { const box = section.current!.getBoundingClientRect(); scrollTo({ top: scrollY + box.top + moment / END * (box.height - innerHeight), behavior: 'smooth' }); };
  const passed = beats.findLastIndex(beat => aim.current >= beat.from - .5);
  return <section className="day" id="a-day-away" ref={section} aria-labelledby="day-title">
    <div className={`day-view${ready ? ' ready' : ''}${open ? ' phone-out' : ''}`}>
      <img className="day-poster" src="/day/0.webp" alt="" /><canvas ref={canvas} aria-hidden="true" /><div className="day-shade" />
      <div className="day-words">
        <p className="day-clock" ref={time} aria-hidden="true">{clock(0)}</p>
        <div className={`day-beat first${view.beat === BEFORE ? ' on' : ''}`}><h2 id="day-title">A day away from the desk</h2><p>Meet Dayo. Scroll, and follow him from breakfast to bedtime.</p></div>
        <ol>{beats.map((beat, index) => <li key={beat.time} className={`day-beat${index === view.beat ? ' on' : ''}`}><time className="sr">{beat.time}</time><h3>{beat.title}</h3><p>{beat.text}</p></li>)}</ol>
        <div className={`day-beat${view.beat === AFTER ? ' on' : ''}`} inert={view.beat !== AFTER}><h3>Your turn to go out</h3><p>Connect your computer once, and take the rest of it with you.</p><a className="b" href="#set-up">Set it up</a></div>
      </div>
      <div className={`day-says${view.bubble >= 0 ? ' on' : ''}`} ref={says} aria-hidden="true"><span key={view.bubble}>{bubbles[view.bubble]?.says}</span></div>
      <Phone screen={view.screen} />
      <a className="day-skip" href="#what-it-does">Skip the story</a>
      <nav className="day-times" aria-label="Moments of the day" ref={line}>{beats.map((beat, index) => <button key={beat.time} type="button" className={index === passed ? 'on' : index < passed ? 'past' : ''} aria-label={`${beat.time}, ${beat.place}`} onClick={() => go(beat.go)}><span>{beat.time}</span><em>{beat.place}</em></button>)}</nav>
    </div></section>;
}

function Phone({ screen }: { screen: Screen | null }) {
  // Keeps the last picture while the phone slides away.
  const kept = useRef<Screen>({ kind: 'question', step: 0, typed: 0 }); if (screen) kept.current = screen;
  const { kind, step, typed } = kept.current;
  return <div className={`day-phone${screen ? ' out' : ''}`} data-kind={kind} aria-hidden="true"><div className="day-glass" key={kind}>
    {kind === 'call' ? <div className="day-call"><p>{step ? 'On the line' : 'Incoming call'}</p><strong>The office</strong><div className={step ? 'day-voice on' : 'day-voice'}><i /><i /><i /><i /><i /></div><q>{step ? 'The sale starts today. Can the banner go up now?' : ''}</q><b className={step ? 'end' : ''}><svg width="28" height="28" viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" fill="currentColor" /></svg></b></div>
      : <><header><span className="day-dot" /><div><strong>{kind === 'window' ? 'Shop in the browser' : 'Online shop'}</strong><small>Home computer, online</small></div></header>
        {kind === 'question' && <div className="day-chat"><p className="me was">The product search is slow. Find out why and fix it.</p><p className="step was"><Icon name="check" size={18} />Read 14 files</p><p className="step was"><Icon name="check" size={18} />Edited search.ts</p><p className="it">The search is faster now. One thing is yours to decide.</p><div className="day-card"><strong>Which products should come first?</strong>{['Items in stock', 'Best sellers', 'Newest first'].map((name, index) => <span key={name} className={step && !index ? 'picked' : ''}>{name}{step > 0 && !index && <Icon name="check" size={20} />}</span>)}</div>{step > 1 && <p className="it">Got it. Items in stock come first.</p>}</div>}
        {kind === 'chat' && <><div className="day-chat"><p className="me was">Items in stock</p><p className="step was"><Icon name="check" size={18} />Edited search.ts</p><p className="step was"><Icon name="check" size={18} />Ran the tests</p><p className="it">Search lists items in stock first. All tests pass.</p>{step > 0 && <p className="me">{message}</p>}{step > 1 && <p className="it">On it. I’ll ask before it goes live.</p>}</div><div className="day-type"><span>{step ? '' : message.slice(0, typed)}<i /></span><b className={typed && !step ? 'lit' : ''}><Icon name="send" size={20} /></b></div></>}
        {kind === 'approve' && <div className="day-chat"><p className="me was">{message}</p><p className="step was"><Icon name="check" size={18} />Added the banner</p><p className="step was"><Icon name="check" size={18} />Ran the tests</p><p className="it">The spring sale banner is ready and tested. Shall I put it live?</p><div className="day-card"><strong>Run this command?</strong><code>npm run deploy</code>{step ? <span className="picked">Approved<Icon name="check" size={20} /></span> : <div><span className="yes">Approve</span><span>Decline</span></div>}</div>{step > 1 && <p className="it">It’s live.</p>}</div>}
        {kind === 'window' && <><div className={step > 1 ? 'day-shop big' : 'day-shop'}><div className="bar"><i /><i /><i /></div><div className="offer"><small>Spring sale</small><strong>20% off everything</strong></div><div className="goods"><i /><i /><i /><i /></div></div><div className="day-type"><span>{step ? step > 1 ? 'Done. The offer is bigger.' : 'Sent' : change.slice(0, typed)}{!step && <i />}</span><b className={typed && !step ? 'lit' : ''}><Icon name="send" size={20} /></b></div></>}</>}
  </div></div>;
}
