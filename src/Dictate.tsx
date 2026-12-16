import { useEffect, useState } from 'react';
import { Icon } from './icons';
import { canRecord } from './microphone';
import { Dialog } from './ui';
import { useDictation } from './useDictation';
import type { SharedSource, useRelay } from './useRelay';

const time = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

// Speak instead of typing. The computer itself turns it into text, which waits in the message box to be read and sent.
export function Dictate({ relay, source, onText }: { relay: ReturnType<typeof useRelay>; source: SharedSource; onText(text: string): void }) {
  const { state, seconds, problem, start, finish, cancel, dismiss } = useDictation(relay, onText);
  const [setup, setSetup] = useState(false);
  if (source.dictation === undefined || !canRecord()) return null;
  return <>
    <div className="dictating" role="group" aria-label="Dictation">
      {state === 'off' ? <button type="button" className="b icon-only plain" aria-label="Dictate" title="Speak your message" disabled={!relay.ready} onClick={() => source.dictation === 100 ? start() : setSetup(true)}><Icon name="mic" /></button>
        : state === 'writing' ? <span className="working" role="status"><span className="cursor" />{relay.ready && !source.away ? 'Writing' : 'Waiting for the connection'}</span>
        : <><span className="time" role="timer" aria-label="Recording">{time(seconds)}</span>
          <button type="button" className="b icon-only plain" aria-label="Cancel dictation" onClick={cancel}><Icon name="close" /></button>
          <button type="button" className="b icon-only on" aria-label="Finish dictation" disabled={state === 'starting'} onClick={finish}><Icon name="check" /></button></>}
    </div>
    {problem && <div className="dictation-problem" role="alert"><span>{problem}</span><button type="button" className="b icon-only plain" aria-label="Dismiss" onClick={dismiss}><Icon name="close" size={18} /></button></div>}
    {setup && <SetUp relay={relay} source={source} onClose={() => setSetup(false)} />}
  </>;
}

function SetUp({ relay, source, onClose }: { relay: ReturnType<typeof useRelay>; source: SharedSource; onClose(): void }) {
  const [running, setRunning] = useState(false);
  const [problem, setProblem] = useState('');
  const done = source.dictation === 100;
  // What was already here when it stops moving is kept, so the same button goes on from there.
  useEffect(() => {
    if (!running || done) return;
    const timer = setTimeout(() => { setRunning(false); setProblem(`The download stopped. Check the connection of ${source.deviceName}, then go on.`); }, 60_000);
    return () => clearTimeout(timer);
  }, [running, source.dictation]);
  const go = async () => { setProblem(''); setRunning(true); const { error } = await relay.ask({ type: 'prepareDictation' }); if (error) { setProblem(error); setRunning(false); } };
  return <Dialog title="Set up dictation" onClose={onClose}>
    {done ? <p>Dictation is ready. Press the microphone and speak.</p>
      : <p>{source.deviceName} turns what you say into text by itself, so no speech service gets to hear it. It needs to download about 160 MB for that, once.</p>}
    {running && !done && <p role="status">Downloading, {source.dictation}%. You can close this and go on working.</p>}
    {problem && !done && <p className="feedback failed" role="alert">{problem}</p>}
    {done ? <button type="button" className="b main" onClick={onClose}>Done</button>
      : !running && <button type="button" className="b main" onClick={() => void go()}>{source.dictation ? 'Continue the download' : 'Download'}</button>}
  </Dialog>;
}
