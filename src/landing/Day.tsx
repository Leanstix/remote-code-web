import { useEffect, useRef, useState } from 'react';
import { useCalm, useProgress } from './motion';

const scenes = [
  { x: 600, time: '09:10', title: 'Start something and go', text: 'You ask Claude Code to speed up the product search, then leave to catch the bus. Your computer stays at home and keeps going.' },
  { x: 1800, time: '09:40', title: 'It asks, you answer on the bus', text: 'It needs to know which products come first. The question reaches your phone, you press one answer and it carries on.' },
  { x: 3000, time: '10:15', title: 'It is finished when you are back', text: 'The tests pass and the change waits on your screen. Nothing sat idle for an hour because of one question.' }] as const;
const LEFT = -900, WIDTH = 5400, HEIGHT = 640;
const ease = (value: number) => value < .5 ? 2 * value * value : 1 - 2 * (1 - value) ** 2;
// Stays a while at each scene and moves between them.
function place(progress: number) {
  const part = (from: number, to: number) => ease(Math.min(1, Math.max(0, (progress - from) / (to - from))));
  return 600 + 1200 * part(.16, .42) + 1200 * part(.6, .86);
}
const clock = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(Math.round(minutes) % 60).padStart(2, '0')}`;

export function Day() {
  const calm = useCalm();
  const section = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), sky = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const [time, setTime] = useState('09:10');
  useProgress(section, progress => {
    const box = stage.current; if (!box) return;
    const x = place(progress), scale = box.clientHeight / HEIGHT, middle = box.clientWidth / 2;
    const move = (selector: string, at: number) => { box.querySelector<SVGElement>(selector)!.style.transform = `translate3d(${middle - (at - LEFT) * scale}px, 0, 0)`; };
    move('.near', x); move('.far', 600 + (x - 600) * .35);
    // The bus picks you up, rides along with the view and lets you off again.
    const bus = Math.min(2420, Math.max(1400, x));
    box.querySelector<SVGGElement>('.bus')!.style.transform = `translateX(${bus}px)`;
    for (const wheel of box.querySelectorAll<SVGGElement>('.wheel')) wheel.style.transform = `rotate(${bus * 1.4}deg)`;
    box.dataset.at = x < 1400 ? 'stop' : x < 2420 ? 'bus' : 'desk';
    box.dataset.asked = String(x > 1620 && x < 2180);
    const day = (x - 600) / 2400;
    sky.current!.style.opacity = String(day);
    box.style.setProperty('--sun', String(day));
    setCurrent(x < 1200 ? 0 : x < 2400 ? 1 : 2);
    setTime(clock(x < 1800 ? 550 + (x - 600) / 1200 * 30 : 580 + (x - 1800) / 1200 * 35));
  }, !calm);
  useEffect(() => { if (calm) setCurrent(0); }, [calm]);

  if (calm) return <section className="day-still" id="a-day-away" aria-labelledby="day-title"><h2 id="day-title">A day away from the desk</h2>
    <ol>{scenes.map((scene, index) => <li key={scene.time}><div className="still" data-at={['stop', 'bus', 'desk'][index]} data-asked={index === 1}><svg viewBox={`${scene.x - 480} 60 960 580`} aria-hidden="true"><World bus={index === 1 ? 1800 : index ? 2420 : 1400} /></svg></div>
      <time>{scene.time}</time><h3>{scene.title}</h3><p>{scene.text}</p></li>)}</ol></section>;
  return <section className="day" id="a-day-away" ref={section} aria-labelledby="day-title">
    <div className="day-view"><div className="sky" /><div className="sky later" ref={sky} />
      <div className="day-text"><h2 id="day-title">A day away from the desk</h2><p className="day-clock" aria-hidden="true">{time}</p>
        <ol>{scenes.map((scene, index) => <li key={scene.time} className={index === current ? 'on' : index < current ? 'past' : ''}><time className="sr">{scene.time}</time><h3>{scene.title}</h3><p>{scene.text}</p></li>)}</ol></div>
      <div className="day-stage" ref={stage} aria-hidden="true"><div className="sun" />
        <svg className="far" viewBox={`${LEFT} 0 ${WIDTH} ${HEIGHT}`}><Skyline /></svg>
        <svg className="near" viewBox={`${LEFT} 0 ${WIDTH} ${HEIGHT}`}><World /></svg></div>
    </div></section>;
}

const towers = [[-820, 190, 150], [-640, 260, 110], [-500, 150, 170], [-300, 300, 120], [-150, 210, 160], [40, 280, 130], [200, 170, 180], [420, 320, 110], [560, 220, 150], [740, 270, 130], [900, 160, 190], [1120, 310, 120], [1270, 230, 150], [1450, 180, 170], [1650, 290, 120], [1800, 200, 160], [1990, 260, 130], [2150, 170, 190], [2370, 300, 120], [2520, 220, 160], [2710, 280, 130], [2870, 190, 170], [3070, 250, 140], [3240, 320, 110], [3380, 200, 170]];
const Skyline = () => <g fill="var(--far)">{towers.map(([x, height, width], index) => <g key={x}><rect x={x} y={500 - height} width={width} height={height + 60} rx="6" />
  {index % 3 === 0 && <path d={`M${x + width / 2} ${500 - height}v-38`} stroke="var(--far)" strokeWidth="6" />}
  <g fill="var(--pane)">{[0, 1, 2].flatMap(row => [0, 1].map(column => (index + row + column) % 2 === 0 && <rect key={`${row}${column}`} x={x + 24 + column * (width - 76)} y={530 - height + row * 46} width="28" height="20" rx="3" />))}</g></g>)}</g>;

function World({ bus }: { bus?: number }) {
  return <>
    <path d="M-900 520 C-400 450 200 500 700 490 S1500 430 1900 480 S2900 500 3400 460 S4200 480 4500 500 V640 H-900z" fill="var(--hill)" />
    <rect x="-900" y="546" width="5400" height="94" fill="var(--road)" />
    <path d="M-900 594H4500" stroke="var(--dash)" strokeWidth="5" strokeDasharray="46 34" />
    {[1010, 1420, 2060, 2560].map(x => <g key={x}><path d={`M${x} 546V318h44`} fill="none" stroke="var(--post)" strokeWidth="8" strokeLinejoin="round" /><rect x={x + 30} y="314" width="40" height="13" rx="6" fill="#FFD27A" /></g>)}
    {[1130, 1560, 1690, 2210, 2330, 2680, -120, 60, 3520, 3680].map((x, index) => <g key={x}><rect x={x - 6} y="470" width="12" height="78" fill="var(--trunk)" /><ellipse cx={x} cy={430 - index % 3 * 14} rx={44 + index % 2 * 12} ry={58 + index % 3 * 12} fill="var(--leaf)" /><path d={`M${x} ${490 - index % 3 * 14}a${44 + index % 2 * 12} ${58 + index % 3 * 12} 0 0 0 0 -${116 + index % 3 * 24}`} fill="var(--leaf-lit)" /></g>)}
    <Office x={300} /><Office x={2700} done />
    <g className="stop" transform="translate(-128 0)"><rect x="1208" y="392" width="10" height="156" fill="var(--post)" /><rect x="1188" y="372" width="50" height="50" rx="10" fill="#2B3FE0" /><path d="M1201 386h24v18h-24zM1205 409v3M1221 409v3" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></g>
    <g className="waiting-there"><path d="M1124 546l6-74h34l6 74h-16l-7-52-7 52z" fill="#14162B" /><path d="M1122 484v-46c0-22 10-32 25-32s25 10 25 32v46z" fill="#2B3FE0" /><circle cx="1147" cy="382" r="20" fill="#8A4B2F" /><path d="M1127 380a20 20 0 0140-4c-14 3-26 0-31-5-2 5-5 8-9 9z" fill="#2A1A14" /><path d="M1168 426l8 34" stroke="#2B3FE0" strokeWidth="11" strokeLinecap="round" /><rect x="1162" y="460" width="36" height="28" rx="5" fill="#FF7352" /></g>
    <g className="bus" style={bus ? { transform: `translateX(${bus}px)` } : undefined}><Bus /></g>
  </>;
}

// A cut-open office: the same desk before and after.
const Office = ({ x, done }: { x: number; done?: boolean }) => <g transform={`translate(${x} 0)`}>
  <rect x="0" y="150" width="600" height="398" rx="10" fill="var(--wall)" /><rect x="18" y="168" width="564" height="362" rx="4" fill="var(--room)" /><rect x="18" y="500" width="564" height="30" fill="var(--floor)" />
  <rect x="62" y="206" width="150" height="130" rx="6" fill="var(--pane-in)" /><path d="M137 206v130M62 271h150" stroke="var(--wall)" strokeWidth="8" />
  <g transform="translate(88 426)"><path d="M0 74l-7-46h46l-7 46z" fill="#FF7352" /><path d="M16 30C10 0-8-18-22-22c2 26 16 44 38 52zM16 30c4-34 20-54 38-60 0 30-14 50-38 60zM16 30c-2-30 2-52 4-70 14 24 10 48-4 70z" fill="var(--leaf)" /></g>
  <rect x="244" y="404" width="300" height="14" rx="4" fill="var(--desk)" /><path d="M262 418v84M526 418v84" stroke="var(--desk)" strokeWidth="11" />
  <path d="M396 404v-28M362 404h68" stroke="#3A3F66" strokeWidth="12" strokeLinecap="round" />
  <rect x="276" y="222" width="240" height="156" rx="12" fill="#3A3F66" /><rect x="286" y="232" width="220" height="136" rx="5" fill="#10122A" />
  <g className={done ? 'code done' : 'code'}>{[[0, 120], [1, 84], [1, 142], [2, 96], [1, 60], [0, 108]].map(([indent, width], row) => <rect key={row} style={{ animationDelay: `${row * .35}s` }} x={302 + indent * 16} y={250 + row * 17} width={width} height="7" rx="3.5" fill={['#9FB0FF', '#8FE3C0', '#D5D8F0'][row % 3]} />)}
    {done ? <g><circle cx="456" cy="300" r="34" fill="#8FE3C0" /><path d="M441 300l11 11 20-22" fill="none" stroke="#10122A" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" /></g> : <rect className="block" x="302" y="350" width="9" height="13" rx="2" fill="#FF7352" />}</g>
  <g transform="translate(492 378)"><path d="M18 4h6a7 7 0 010 14h-6" fill="none" stroke="#2B3FE0" strokeWidth="5" /><path d="M-6 0h26v20a6 6 0 01-6 6H0a6 6 0 01-6-6z" fill="#2B3FE0" /><path className="steam" d="M3-8c-5-8 5-10 0-20M12-8c-5-8 5-10 0-20" fill="none" stroke="var(--steam)" strokeWidth="3" strokeLinecap="round" /></g>
  {done ? <g className="returned"><circle cx="196" cy="330" r="27" fill="#8A4B2F" /><path d="M170 326a26 26 0 0152-5c-18 4-34 0-40-7-2 6-6 10-12 12z" fill="#2A1A14" /><path d="M158 500v-92c0-28 16-44 40-44s42 16 42 44v30h44v22h-66v40z" fill="#2B3FE0" /><path d="M158 500v-40h60v40z" fill="#14162B" /></g>
    : <g><path d="M172 462h78v12h-78zM210 474v26M186 502h50M172 466v-66" stroke="#3A3F66" strokeWidth="9" strokeLinecap="round" fill="none" /></g>}
</g>;

const Bus = () => <g transform="translate(-230 0)">
  <ellipse cx="230" cy="574" rx="236" ry="9" fill="#000" opacity=".16" />
  <path d="M0 360a34 34 0 0134-34h372c34 0 50 26 54 66l6 88v64a10 10 0 01-10 10H12a12 12 0 01-12-12z" fill="#FF7352" /><path d="M0 486h466v56a12 12 0 01-12 12H12a12 12 0 01-12-12z" fill="#E45A39" />
  <g fill="var(--bus-pane)"><rect x="26" y="352" width="104" height="92" rx="10" /><rect x="144" y="352" width="150" height="92" rx="10" /><path d="M392 352h14c18 0 28 14 32 46l5 46h-51z" /></g>
  <rect x="310" y="350" width="66" height="184" rx="8" fill="#FFE0D6" /><path d="M343 350v184" stroke="#E45A39" strokeWidth="5" /><g fill="var(--bus-pane)"><rect x="317" y="360" width="20" height="112" rx="5" /><rect x="349" y="360" width="20" height="112" rx="5" /></g>
  <g className="rider"><path d="M176 444c0-30 12-44 34-44s36 14 36 44z" fill="#2B3FE0" /><circle cx="210" cy="382" r="20" fill="#8A4B2F" /><path d="M190 380a20 20 0 0140-4c-14 3-26 0-31-5-2 5-5 8-9 9z" fill="#2A1A14" /><rect x="248" y="396" width="19" height="33" rx="4" fill="#fff" stroke="#14162B" strokeWidth="3" /><path d="M236 426l16-6" stroke="#8A4B2F" strokeWidth="9" strokeLinecap="round" /></g>
  <g opacity=".75"><path d="M52 444c0-24 10-36 27-36s28 12 28 36z" fill="#5B6088" /><circle cx="79" cy="392" r="16" fill="#D9A07C" /></g>
  <rect x="448" y="500" width="16" height="18" rx="5" fill="#FFE9A8" />
  {[96, 388].map(x => <g key={x} transform={`translate(${x} 548)`}><circle r="31" fill="#14162B" /><g className="wheel"><circle r="14" fill="#C9CCE4" /><path d="M0-14V14M-14 0H14" stroke="#14162B" strokeWidth="4" /></g></g>)}
  <g className="bubble" transform="translate(122 148)"><path d="M0 20A20 20 0 0120 0h236a20 20 0 0120 20v118a20 20 0 01-20 20H136l-38 40 4-40H20A20 20 0 010 138z" fill="var(--bubble)" /><text x="22" y="38" fontSize="18" fontWeight="600" fill="var(--ink)">Which products first?</text>
    <rect x="20" y="54" width="236" height="38" rx="9" fill="#2B3FE0" /><text x="38" y="79" fontSize="16" fontWeight="500" fill="#fff">Items in stock</text><path d="M220 73l7 7 12-13" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="20" y="101" width="236" height="38" rx="9" fill="none" stroke="var(--line)" strokeWidth="2" /><text x="38" y="126" fontSize="16" fontWeight="500" fill="var(--ink)">Best sellers</text></g>
</g>;
