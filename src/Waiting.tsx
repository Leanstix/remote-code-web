import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { Icon } from './icons';
import { keyOf, type Reply, type SharedSource, type Waiting } from './useRelay';

type Respond = (source: SharedSource, waitingId: string, reply: Reply) => Promise<string>;
const assistant = (source: SharedSource) => source.provider === 'codex' ? 'Codex' : 'Claude Code';
// "Working in VS Code", or nothing for a conversation that is only saved.
export const whereabouts = ({ status, openIn }: Pick<SharedSource, 'status' | 'openIn'>) => status === 'working' ? openIn ? `Working in ${openIn}` : 'Working' : openIn ? `Open in ${openIn}` : '';
// "Claude Code · Fix checkout" without the part that is shown next to it already.
export const conversationName = (source: SharedSource) => source.name.replace(/^(Claude Code|Codex|AI workspace) · /, '');

// Something an assistant cannot continue without: a permission to give or questions to answer.
export function WaitingCard({ source, item, respond, inside, children }: { source: SharedSource; item: Waiting; respond: Respond; inside?: boolean; children?: ReactNode }) {
  const questions = item.questions ?? [];
  const [chosen, setChosen] = useState<Record<string, string[]>>({});
  const [written, setWritten] = useState<Record<string, string>>({});
  const [own, setOwn] = useState<string[]>([]);
  const [state, setState] = useState<'' | 'sending' | 'sent'>('');
  const [error, setError] = useState('');
  const names = useId();
  // One question with one answer is settled by a single press.
  const direct = questions.length === 1 && !questions[0].many && questions[0].options.length > 0 && !own.length;
  async function reply(value: Reply) {
    setState('sending'); setError('');
    const failed = await respond(source, item.id, value);
    setState(failed ? '' : 'sent'); setError(failed);
  }
  const answers = () => Object.fromEntries(questions.map(question => {
    const text = written[question.id]?.trim();
    return [question.id, [...chosen[question.id] ?? [], ...text ? [text] : []]];
  }));
  const complete = questions.every(question => answers()[question.id].length > 0);
  function choose(id: string, option: string, many?: boolean) {
    if (direct) { void reply({ [id]: [option] }); return; }
    setChosen(all => {
      const now = all[id] ?? [];
      return { ...all, [id]: many ? now.includes(option) ? now.filter(value => value !== option) : [...now, option] : [option] };
    });
    if (!many) setWritten(all => ({ ...all, [id]: '' }));
  }
  const disabled = !source.interactive || state !== '';
  return <section className="waiting" aria-label={`${assistant(source)} needs your answer`}>
    {!inside && <p className="waiting-who">{assistant(source)} in {conversationName(source)}, on {source.deviceName}</p>}
    {item.kind === 'approval' ? <>
      <h3>{item.title}</h3>
      {item.detail && <pre className="waiting-detail">{item.detail}</pre>}
      <div className="row"><button type="button" className="b main" disabled={disabled} onClick={() => void reply('approve')}>Approve</button>
        <button type="button" className="b" disabled={disabled} onClick={() => void reply('decline')}>Decline</button>{children}</div>
    </> : <form onSubmit={(event: FormEvent) => { event.preventDefault(); if (complete) void reply(answers()); }}>
      {questions.map((question, number) => <fieldset key={question.id} disabled={disabled}><legend>{question.full ?? question.question}</legend>
        {question.many && <p className="hint">Choose as many as you like.</p>}
        {question.options.length > 0 && <div className={question.about ? question.about.some(one => one.preview) ? 'choices wide' : 'choices' : 'row'}>{question.options.map((option, index) => {
          const { text, preview } = question.about?.[index] ?? {}, note = `${names}-${number}-${index}`;
          const button = <button type="button" className="b" key={option} aria-label={text ? option : undefined} aria-describedby={text ? note : undefined}
            aria-pressed={direct ? undefined : !!chosen[question.id]?.includes(option)} onClick={() => choose(question.id, option, question.many)}>{text ? <span><strong>{option}</strong><small id={note}>{text}</small></span> : option}</button>;
          return preview ? <div className="choice" key={option}>{button}<pre tabIndex={0} aria-label={`Preview of ${option}`}>{preview}</pre></div> : button;
        })}</div>}
        {question.options.length > 0 && !own.includes(question.id) && <button type="button" className="b plain own" onClick={() => setOwn(all => [...all, question.id])}><Icon name="edit" size={18} />Write my own answer</button>}
        {(own.includes(question.id) || !question.options.length) && <input className="field" autoFocus={own.at(-1) === question.id} aria-label={`Your answer to: ${question.question}`} maxLength={2000} placeholder="Your answer" value={written[question.id] ?? ''}
          onChange={event => { const text = event.target.value; setWritten(all => ({ ...all, [question.id]: text })); if (!question.many) setChosen(all => ({ ...all, [question.id]: [] })); }} />}
      </fieldset>)}
      <div className="row">{!direct && <button className="b main" disabled={disabled || !complete}>Send answer</button>}{children}</div>
    </form>}
    <p className={error ? 'waiting-note failed' : 'waiting-note'} role="status">{error || (state === 'sending' ? 'Sending your answer…' : state === 'sent' ? 'Answered. Waiting for the assistant to go on.'
      : source.interactive ? '' : 'This was shared to watch only, so answer it on the computer.')}</p>
  </section>;
}

export const waitingIn = (sources: SharedSource[]) => sources.flatMap(source => (source.waiting ?? []).map(item => ({ source, item, key: `${keyOf(source)}/${item.id}` })));
