// What is said and shown during the day. Moments match the film, which runs from 0 to END.
export const END = 112;

export type Beat = { from: number; to: number; go: number; time: string; place: string; title: string; text: string };
export const beats: Beat[] = [
  { from: 4.8, to: 13.4, go: 7.6, time: '08:40', place: 'Home', title: 'He hands it over and leaves', text: 'Dayo runs a small online shop. He asks Claude Code to fix the product search, closes the door and goes. The work carries on without him.' },
  { from: 14.2, to: 28.6, go: 18.6, time: '08:55', place: 'Bus stop', title: 'The computer stays. He doesn’t.', text: 'Everything runs at home on his own machine. All he takes with him is his phone.' },
  { from: 30, to: 40, go: 36.8, time: '09:20', place: 'On the bus', title: 'It asks. He taps.', text: 'Halfway to town it needs a decision. He picks an answer and it carries on.' },
  { from: 43.6, to: 55, go: 49.4, time: '12:05', place: 'The mall', title: 'The office calls', text: 'The spring sale has to go up today. He types one message into the session that is already open, then goes back to the shirts.' },
  { from: 58, to: 70, go: 64.2, time: '17:50', place: 'Dinner', title: 'Dinner goes on', text: 'The banner is built, and it asks before anything goes live. One yes, and the phone goes away again.' },
  { from: 74.4, to: 83.4, go: 80.2, time: '18:45', place: 'By the sea', title: 'He looks for himself', text: 'The shop window at home, live on his phone. The offer reads too small, so he says so and watches it change.' },
  { from: 85.4, to: 98.6, go: 92.8, time: '19:30', place: 'Last bus', title: 'Nothing left to catch up on', text: 'No laptop in his bag, and nobody waiting for an answer.' },
  { from: 100, to: 108.4, go: 106.6, time: '20:10', place: 'Home again', title: 'Home, and it is all there', text: 'The search lists items in stock first, the sale is live and easy to read, and every test passes. He was gone for eleven hours.' },
];
// The time on the clock, in minutes after midnight.
export const clockWay = [[0, 510], [7.6, 520], [18.6, 535], [28, 548], [36.8, 560], [42, 580], [47, 722], [53, 731], [58.6, 1058], [64.2, 1070], [70, 1098], [80.2, 1125], [87, 1152], [92.8, 1170], [99, 1188], [106.6, 1210], [108, 1212], [END, 1320]];

export const bubbles: { from: number; to: number; who: 'hero' | 'friend'; says: string }[] = [
  { from: 48.5, to: 50.3, who: 'hero', says: 'Give me a minute.' }, { from: 57.8, to: 59.8, who: 'friend', says: 'Over here!' }, { from: 60.6, to: 62.2, who: 'hero', says: 'Sorry. The office called.' },
  { from: 62.5, to: 64.2, who: 'friend', says: 'Do you have to go?' }, { from: 65.9, to: 67.4, who: 'hero', says: 'Already done. Where were we?' }, { from: 67.7, to: 69.4, who: 'friend', says: 'The beach. You were packing.' },
  { from: 81.7, to: 83.3, who: 'friend', says: 'Did you just fix that from a bench?' }, { from: 88.3, to: 90.6, who: 'friend', says: 'Text me when you’re home!' }];

export const message = 'Put the spring sale banner on the home page today.', change = 'Make the offer text bigger.';
export type Screen = { kind: 'question' | 'call' | 'chat' | 'approve' | 'window'; step: number; typed: number };
const part = (moment: number, from: number, to: number) => Math.min(1, Math.max(0, (moment - from) / (to - from)));
// What the phone shows, or nothing while it is in his pocket.
export function phoneAt(m: number): Screen | null {
  if (m > 34.8 && m < 39.4) return { kind: 'question', step: m > 38 ? 2 : m > 37.2 ? 1 : 0, typed: 0 };
  if (m > 46.9 && m < 50.2) return { kind: 'call', step: m > 47.7 ? 1 : 0, typed: 0 };
  if (m >= 50.2 && m < 54) return { kind: 'chat', step: m > 53.1 ? 2 : m > 52.6 ? 1 : 0, typed: Math.round(part(m, 50.6, 52.3) * message.length) };
  if (m > 62.8 && m < 66.2) return { kind: 'approve', step: m > 65.2 ? 2 : m > 64.5 ? 1 : 0, typed: 0 };
  if (m > 77.8 && m < 82.2) return { kind: 'window', step: m > 80.9 ? 2 : m > 80.4 ? 1 : 0, typed: Math.round(part(m, 79.1, 80.2) * change.length) };
  return null;
}
