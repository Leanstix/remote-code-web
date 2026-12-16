// Runs beside the page, so a busy page never leaves holes in a recording.
const listener = 'registerProcessor("listener",class extends AudioWorkletProcessor{process([input]){if(input[0])this.port.postMessage(input[0].slice());return true}})';

export const canRecord = () => typeof AudioWorkletNode === 'function' && !!navigator.mediaDevices?.getUserMedia;
export const language = () => navigator.language.split('-')[0].toLowerCase();

// Browsers ask when listening starts.
export const allow = async () => {};

// Listens until the function it gives back is called. `onEnd` tells that the microphone was taken away.
export async function listen(onSound: (samples: Float32Array, rate: number) => void, onEnd: () => void) {
  let stream: MediaStream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
  catch (error) {
    throw new Error((error as Error).name === 'NotAllowedError' ? 'Allow the microphone for this site in your browser, then try again.' : 'No microphone could be used. Check that one is connected.');
  }
  const context = new AudioContext(), stop = () => { for (const track of stream.getTracks()) track.stop(); void context.close().catch(() => {}); };
  try {
    const url = URL.createObjectURL(new Blob([listener], { type: 'text/javascript' }));
    try { await context.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
    const node = new AudioWorkletNode(context, 'listener', { numberOfOutputs: 0 });
    node.port.onmessage = event => onSound(event.data, context.sampleRate);
    context.createMediaStreamSource(stream).connect(node);
    await context.resume();
  } catch { stop(); throw new Error('This browser could not start recording. Try again.'); }
  stream.getAudioTracks()[0].addEventListener('ended', onEnd);
  // A phone that sleeps stops the page, so the screen stays on meanwhile where the browser can do that.
  const awake = navigator.wakeLock?.request('screen').catch(() => undefined);
  return () => { stop(); void awake?.then(lock => lock?.release()); };
}
