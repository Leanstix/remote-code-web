import { Icon } from '../icons';
import { install } from '../links';

const code = '7F3A9C04E2';
// What the computer and the phone show at each set-up step, so it is clear what success looks like.
export const Rig = ({ step }: { step: number }) => <div className="rig" data-step={step} aria-hidden="true">
  <div className="rig-computer"><div className="rig-bar"><i /><i /><i /></div><div className="rig-view" key={step}>
    {step === 0 && <div className="rig-form"><b>Create your account</b><span>you@example.com</span><span>••••••••••••••</span><em>Create an account</em></div>}
    {step === 1 && <pre>{`$ ${install}\n`}<b>✓ remote-code is ready</b>{'\n$ '}<i className="cursor" /></pre>}
    {step === 2 && <pre>{'$ remote-code pair\nType this on the website:\n'}<strong>{code}</strong></pre>}
    {step === 3 && <div className="rig-things">{(['chat', 'terminal', 'window'] as const).map((name, index) => <span key={name} className={index === 1 ? 'on' : ''}><Icon name={name} size={24} /></span>)}<em><i className="cursor" />Sharing the terminal</em></div>}
    {step === 4 && <pre>{'POST /checkout  422\nChanged total.ts\n'}<b>POST /checkout  200</b>{'\n$ '}<i className="cursor" /></pre>}
  </div></div>
  <div className="rig-phone"><div key={step}>
    {step === 0 && <p className="rig-big"><Icon name="check" size={30} />Signed in</p>}
    {step === 1 && <p className="rig-big quiet"><Icon name="computer" size={30} />No computers yet</p>}
    {step === 2 && <><b>Connect a computer</b><p className="rig-code">{[...code].map((letter, index) => <span key={index} style={{ animationDelay: `${.5 + index * .11}s` }}>{letter}</span>)}</p><p className="rig-online"><i />Office desk is online</p></>}
    {step === 3 && <><b>Office desk</b><p className="rig-row new"><Icon name="terminal" size={18} />api server</p></>}
    {step === 4 && <><b>Office desk</b><p className="rig-row"><Icon name="chat" size={18} />storefront</p><p className="rig-row"><Icon name="terminal" size={18} />api server</p><p className="rig-row"><Icon name="window" size={18} />Store preview</p></>}
  </div></div></div>;
