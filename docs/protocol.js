// Protocol 1. Keep these values in sync with the original A07 recording.
const Protocol = (() => {
  'use strict';
  // One tone and one quiet interval per pair, in fixed order for video review.
  const order = Object.freeze([1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1]);
  const version = 'v1';
  const duration = 15;
  const total = duration * order.length;
  const sampleRate = 48000;
  const at = i => i * duration + 3;
  const starts = Object.freeze(order.flatMap((tone, i) => tone ? [at(i)] : []));
  const windowFor = i => [at(i), at(i) + 3];
  const clock = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

  function phaseAt(elapsed, rounds = order.length) {
    const endTime = duration * rounds;
    const t = Math.max(0, elapsed);
    if (t >= endTime) return null;
    const round = Math.floor(t / duration);
    const local = t - round * duration;
    const phase = local < 3 ? 'find' : local < 6 ? 'watch' : 'score';
    const end = phase === 'find' ? 3 : phase === 'watch' ? 6 : duration;
    return { round, phase, remaining: Math.ceil(end - local), left: Math.ceil(endTime - t) };
  }

  // Rebuild the original 16-bit mono packet using a 15 ms raised-cosine ramp
  // at both edges. Web Audio resamples the buffer for the output device.
  function makePacket(hz = 1800) {
    if (hz !== 1800 && hz !== 3000) throw new RangeError('Unknown tone');
    return makeTrain(Array(5).fill(hz));
  }
  function makeTrain(tones) {
    if (tones.length !== 5 || !tones.every(hz => [1800,2100,2400,2700,3000].includes(hz))) {
      throw new RangeError('Unknown pulse pattern');
    }
    const data = new Float32Array(1.4 * sampleRate);
    const amplitude = 32767 * 10 ** (-23 / 20);
    for (let i = 0; i < 0.14 * sampleRate; i++) {
      const t = i / sampleRate;
      const edge = Math.min(1, t / 0.015, (0.14 - t) / 0.015);
      const envelope = Math.sin(Math.PI / 2 * edge) ** 2;
      for (let p = 0; p < tones.length; p++) {
        const wave = Math.sin(2 * Math.PI * tones[p] * t);
        data[14400 * p + i] = Math.round(wave * envelope * amplitude) / 32768;
      }
    }
    return data;
  }

  function schedule(audio, start) {
    const buffer = audio.createBuffer(1, Math.round(1.4 * sampleRate), sampleRate);
    buffer.copyToChannel(makePacket(), 0);
    for (const offset of starts) {
      const node = audio.createBufferSource();
      node.buffer = buffer;
      node.connect(audio.destination);
      node.start(start + offset);
    }
  }

  function summarize(answers, sequence = order) {
    function group(tone) {
      const rows = answers.filter((_, i) => sequence[i] === tone);
      const moved = rows.filter(a => a === 'M').length;
      const still = rows.filter(a => a === 'S').length;
      const scored = moved + still;
      return { moved, still, scored, skipped: rows.length - scored,
        percent: scored ? Math.round(100 * moved / scored) : null };
    }
    return { tone: group(1), quiet: group(0) };
  }

  function report(entry) {
    const { tone, quiet } = summarize(entry.answers, entry.sequence);
    const line = r => r.moved + '/' + r.scored + ' moved, ' + r.still + ' still, ' + r.skipped + ' skipped';
    return [
      'Roach Response · protocol ' + (entry.protocol || version) + ' · ' + (entry.video ? 'video review' : 'live'),
      entry.outcome + ' · ' + entry.answers.length + '/12 rounds',
      'Tone  ' + line(tone), 'Quiet  ' + line(quiet),
      'Sequence  ' + (entry.answers.join('') || 'empty') + '  (M moved, S still, - skipped)',
      entry.rate ? 'Browser sample rate  ' + entry.rate + ' Hz' : '',
      entry.notes.trim()
    ].filter(Boolean).join('\n');
  }
  function csv(entries) {
    const rows = ['session_utc,protocol,mode,completed,sample_rate_hz,round,condition,observation'];
    const observation = { M:'moved', S:'still', '-':'skipped' };
    for (const item of entries) {
      item.answers.forEach((answer, i) => {
        rows.push([new Date(item.date).toISOString(),item.protocol,item.video ? 'video' : 'live',
          item.complete ? 'yes' : 'no',item.rate || '',i+1,item.sequence[i] ? 'tone' : 'quiet',
          observation[answer]].join(','));
      });
    }
    return rows.join('\r\n') + '\r\n';
  }
  return Object.freeze({ version, order, total, sampleRate, starts, windowFor, clock,
    phaseAt, makePacket, makeTrain, schedule, summarize, report, csv });
})();

if (typeof module !== 'undefined') module.exports = Protocol;
