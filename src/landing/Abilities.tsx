import { useState } from 'react';
import { Icon, type IconName } from '../icons';
import { Shop } from './Demo';

const abilities: { title: string; text: string; place: string; icon: IconName; more: string[] }[] = [
  { title: 'Talk to your coding assistants', place: 'bus', icon: 'chat', text: 'Every Claude Code and Codex conversation in a project, side by side. Start one, continue one, answer its questions or stop it.', more: ['Approve or decline a command before it runs', 'Open any step to see the change it made', 'Answer from the first screen, without opening anything'] },
  { title: 'Use a terminal that is already running', place: 'cafe', icon: 'terminal', text: 'Join a terminal exactly as you left it. Write a whole command and send it, or type live, one key at a time.', more: ['Arrow keys, Tab, Esc, Ctrl+C and any combination', 'Paste several lines at once', 'Works while the computer is locked'] },
  { title: 'Reach any app window', place: 'sea', icon: 'window', text: 'See one window as a live picture and use it with your fingers: tap, hold to right-click, swipe to scroll, pinch to zoom.', more: ['A drag mode for selecting and moving things', 'Look around without touching anything', 'Keep the computer from locking itself while you use it'] }];

export function Abilities() {
  const [current, setCurrent] = useState(0);
  return <section className="abilities" id="what-it-does" aria-labelledby="abilities-title"><div className="band abilities-grid">
    <div><h2 id="abilities-title">What you can do from your phone</h2>
      <div className="ability-list">{abilities.map((ability, index) => <div key={ability.title} className={index === current ? 'ability on' : 'ability'}>
        <h3><button type="button" aria-expanded={index === current} onClick={() => setCurrent(index)}><Icon name={ability.icon} size={26} />{ability.title}</button></h3>
        <div className="ability-body"><div><p>{ability.text}</p><ul>{ability.more.map(item => <li key={item}><Icon name="check" size={18} />{item}</li>)}</ul></div></div></div>)}</div></div>
    <div className="ability-phone" aria-hidden="true">{abilities.map((ability, index) => <img key={ability.place} src={`/scene/${ability.place}.webp`} className={index === current ? 'on' : ''} width="1280" height="1400" alt="" loading="lazy" />)}<div className="phone"><div className="phone-screen"><div className="reel" style={{ transform: `translateX(${-current * 100 / 3}%)` }}>
      <div className="frame"><div className="phone-bar"><strong>Faster product search</strong><span><span className="cursor" />Live</span></div>
        <div className="phone-log"><p className="entry-you">Product search feels slow. Speed it up.</p><p className="entry-step"><Icon name="check" size={16} />Read 6 files</p><p className="entry-said">Each search sorts every product before it filters. I can filter first, but the order depends on you.</p></div>
        <div className="phone-ask"><h3>Which products first?</h3><span className="b">Items in stock</span><span className="b">Best sellers</span><span className="b">Newest items</span></div></div>
      <div className="frame"><div className="phone-bar"><strong>api server</strong><span><span className="cursor" />Live</span></div>
        <pre className="phone-terminal">{'$ npm run dev\nListening on port 4000\n'}{'GET  /products  200\nPOST /cart      201\n'}<b className="bad">{'POST /checkout  422\n  total is negative\n'}</b><i>{'Changed total.ts,\nrestarting\n'}</i><b className="good">{'POST /checkout  200\n'}</b>$ <span className="cursor" /></pre>
        <div className="phone-keys">{['Enter', 'Esc', '↑', '↓', 'Tab', 'Ctrl+C'].map(key => <span className="b" key={key}>{key}</span>)}</div><div className="phone-field">Type a command or reply</div></div>
      <div className="frame"><div className="phone-bar"><strong>Store preview</strong><span><span className="cursor" />Live</span></div>
        <div className="phone-window"><div className="mini"><Shop ordered={false} /></div></div><div className="phone-modes"><span className="on">Tap</span><span>Drag</span><span>Look around</span></div><div className="phone-field">Type in the window</div></div>
    </div></div></div></div></div></section>;
}
