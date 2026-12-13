// A smooth curve through [moment, value, value…] keys that never overshoots, so nobody slides past where they stop.
export function track(keys: readonly (readonly number[])[]) {
  const size = keys[0].length - 1, last = keys.length - 1;
  const slopes = keys.map((_key, at) => Array.from({ length: size }, (_unused, part) => {
    if (at === 0 || at === last) return 0;
    const gap = (from: number) => (keys[from + 1][part + 1] - keys[from][part + 1]) / (keys[from + 1][0] - keys[from][0]);
    const before = gap(at - 1), after = gap(at);
    return before * after <= 0 ? 0 : 2 * before * after / (before + after);
  }));
  return (moment: number, out: number[] = []) => {
    let at = 0; while (at < last - 1 && moment >= keys[at + 1][0]) at++;
    const from = keys[at], to = keys[Math.min(last, at + 1)], span = to[0] - from[0] || 1, t = Math.min(1, Math.max(0, (moment - from[0]) / span));
    for (let part = 0; part < size; part++) {
      const a = from[part + 1], b = to[part + 1], c = slopes[at][part] * span, d = slopes[Math.min(last, at + 1)][part] * span;
      out[part] = a + t * (c + t * (3 * (b - a) - 2 * c - d + t * (2 * (a - b) + c + d)));
    }
    return out;
  };
}
