// Changes speed without changing pitch (WSOLA): overlaps short windows of the original,
// each shifted slightly to line up with the sound already written.
export function stretch(channels, speed, rate) {
  const hop = Math.round(rate * 0.015);
  const size = hop * 2;
  const reach = Math.round(rate * 0.008);
  const length = channels[0].length;
  const outLength = Math.round(length / speed);
  const out = channels.map(() => new Float32Array(outLength));
  const lead = channels[0];
  const window = Float32Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size));
  let previous = 0;
  for (let k = 0; k * hop < outLength; k++) {
    const target = Math.round(k * hop * speed);
    let from = target;
    if (k > 0) {
      const natural = previous + hop;
      let best = -Infinity;
      for (let shift = -reach; shift <= reach; shift += 4) {
        const at = target + shift;
        if (at < 0) continue;
        let score = 0;
        for (let i = 0; i < hop; i += 4) score += (lead[at + i] || 0) * (lead[natural + i] || 0);
        if (score > best) { best = score; from = at; }
      }
    }
    for (let c = 0; c < channels.length; c++) {
      for (let i = 0; i < size; i++) {
        const at = k * hop + i;
        if (at >= outLength) break;
        out[c][at] += (channels[c][from + i] || 0) * (k === 0 && i < hop ? 1 : window[i]);
      }
    }
    previous = from;
  }
  return out;
}
