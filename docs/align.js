// Offline timing aid. Match repeated five-pulse packets, never animal motion.
const Align = (() => {
  'use strict';
  // Measure energy at one frequency in 20 ms bins. Differencing reduces
  // the weight of low-frequency background noise and speech.
  const X = typeof module === 'undefined' ? Patterns : require('./patterns');
  function energy(samples, rate, hz) {
    const size = Math.round(rate / 50);
    const n = Math.floor(samples.length / size);
    const bins = new Float32Array(n);
    const cos = new Float32Array(size), sin = new Float32Array(size);
    for (let i = 0; i < size; i++) {
      const angle = 2 * Math.PI * hz * i / rate;
      cos[i] = Math.cos(angle);
      sin[i] = Math.sin(angle);
    }
    let previous = 0;
    for (let b = 0; b < n; b++) {
      let x = 0, y = 0, total = 0;
      for (let j = 0; j < size; j++) {
        const s = samples[b * size + j];
        const v = s - previous;
        previous = s;
        x += v * cos[j];
        y += v * sin[j];
        total += v * v;
      }
      bins[b] = 2 * (x*x + y*y) / (size * (total + size * 1e-9));
    }
    return bins;
  }
  function findPackets(bands, rate) {
    const n=bands[0].length;
    const size=Math.round(rate / 50);
    const candidates = [];
    for (let i = 0; i + 68 <= n; i++) {
      let strong = 0, strength = 0;
      for (let slot=0; slot<5; slot++) {
        const p = i + slot*15, bins=bands[slot];
        let on = 0, off = 0;
        for (let j = 0; j < 7; j++) {
          on += bins[p+j];
          off += bins[p+j+7] || 0;
        }
        const contrast = (on-off)/7;
        if (contrast > 0.055) strong++;
        strength += contrast;
      }
      for (let j = 0; j < 7; j++) strength -= ((bands[0][i-15+j] || 0) + (bands[4][i+75+j] || 0))/7;
      if (strong >= 4 && strength > 0.48) candidates.push({at:i*size/rate, strength});
    }
    const found = [];
    for (const hit of candidates.sort((a,b) => b.strength - a.strength)) {
      if (!found.some(other => Math.abs(other.at-hit.at) < 2)) found.push(hit);
    }
    return found;
  }
  function peaks(samples, rate, hz) {
    return findPackets(Array(5).fill(energy(samples,rate,hz)),rate);
  }
  function match(samples, rate, sequence) {
    const spectra = new Map();
    const hits = [[]];
    const groups = Array.from(new Set(sequence.filter(Boolean)));
    for (const c of groups) {
      const bands=X.trains[c].map(hz=>{
        if (!spectra.has(hz)) spectra.set(hz,energy(samples,rate,hz));
        return spectra.get(hz);
      });
      hits[c]=findPackets(bands,rate);
    }
    const expected = sequence.flatMap((c,i) => c ? [i] : []);
    let anchors = [], best = 0;
    // Allow a recording to start up to one minute before Watch 1.
    for (const i of expected) for (const hit of hits[sequence[i]]) {
      const start = hit.at - 15*i;
      if (start < -0.5 || start > 60) continue;
      const nearby = (c,j) => hits[c].find(h => Math.abs(h.at - start - 15*j) < 0.55);
      const matches = expected.flatMap(j => {
        const h = nearby(sequence[j],j);
        return h ? [{...h, index:j}] : [];
      });
      const conflict = sequence.some((c,j) => groups.some(k => k!==c && nearby(k,j)));
      const score = matches.reduce((v,h) => v + 1 + h.strength/10, 0);
      if (!conflict && score > best) {anchors = matches; best = score;}
    }
    if (anchors.length < Math.ceil(expected.length * 0.75)) return null;
    // Use measured starts when possible. Interpolate silent rounds and
    // missing packets using the nearest two offsets, then extend at 15 s.
    const windows = sequence.map((_,i) => {
      const b = anchors.find(h => h.index >= i) || anchors.at(-1);
      const a = anchors.filter(h => h.index <= i).at(-1) || b;
      if (a.index === b.index) return a.at + 15*(i-a.index);
      return a.at + (i-a.index)*(b.at-a.at)/(b.index-a.index);
    });
    if (windows[0] < -0.05) return null;
    windows[0] = Math.max(0, windows[0]);
    const measured = sequence.map((_,i) => anchors.some(h => h.index === i));
    return {windows, measured, found:anchors.length, total:expected.length};
  }
  return {match, peaks};
})();
if (typeof module !== 'undefined') module.exports = Align;
