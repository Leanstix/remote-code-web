import { useState } from 'react';
import { Icon, type IconName } from '../icons';

const open: { id: string; name: string; kind: string; icon: IconName; shows: string }[] = [
  { id: 'chat', name: 'storefront', kind: 'Claude Code', icon: 'chat', shows: 'The fix works. Run it on staging?' },
  { id: 'terminal', name: 'api server', kind: 'Terminal', icon: 'terminal', shows: 'POST /checkout  200' },
  { id: 'window', name: 'Store preview', kind: 'App window', icon: 'window', shows: 'A live picture of this window' },
  { id: 'mail', name: 'Mail', kind: 'App window', icon: 'mail', shows: 'A live picture of this window' }];

// The visitor shares things and sees what the phone gets, which says more than a promise would.
export function Share() {
  const [shared, setShared] = useState(['chat', 'terminal']);
  const flip = (id: string) => setShared(now => now.includes(id) ? now.filter(item => item !== id) : [...now, id]);
  const seen = open.filter(item => shared.includes(item.id));
  return <div className="picker">
    <div className="picker-computer"><h3><Icon name="computer" size={24} />Your computer</h3><p>Press something to share it or to stop.</p>
      <div className="picker-open" role="group" aria-label="Open on your computer">{open.map(item => <button type="button" key={item.id} aria-pressed={shared.includes(item.id)} onClick={() => flip(item.id)}>
        <Icon name={item.icon} size={24} /><span><strong>{item.name}</strong><small>{item.kind}</small></span><em>{shared.includes(item.id) ? 'Shared' : 'Private'}</em></button>)}</div></div>
    <div className="picker-relay"><i aria-hidden="true">{seen.map((item, index) => <b key={item.id} style={{ animationDelay: `${index * .55}s` }} />)}</i><h3>The relay</h3><p>Passes it on. Forgets it when you stop.</p></div>
    <div className="picker-phone"><h3>Your phone</h3><div className="picker-glass" aria-live="polite">{seen.length ? seen.map(item => <div key={item.id} className="picker-card"><Icon name={item.icon} size={22} /><span><strong>{item.name}</strong><small>{item.shows}</small></span></div>) : <p className="picker-none">Nothing is shared, so there is nothing to see.</p>}</div></div>
  </div>;
}
