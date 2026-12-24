const { test } = require('node:test');
const assert = require('node:assert/strict');
const p = require('../docs/protocol');

test('all six pairs match the recorded V1 track and the muted review', () => {
  assert.equal(p.total, 180);
  assert.deepEqual(p.starts, [3, 48, 63, 108, 123, 168]);
  for (let i = 0; i < 12; i += 2) assert.equal(p.order[i] + p.order[i + 1], 1);
  for (let i = 0; i < 12; i++) {
    const t = i * 15;
    assert.deepEqual(p.windowFor(i), [t + 3, t + 6]);
    for (const [offset, phase, remaining] of [[0,'find',3], [2.99,'find',1],
      [3,'watch',3], [5.99,'watch',1], [6,'score',9], [14.99,'score',1]]) {
      const state = p.phaseAt(t + offset);
      assert.deepEqual([state.round, state.phase, state.remaining], [i, phase, remaining]);
    }
  }
  assert.equal(p.phaseAt(-0.1).left, 180);
  assert.equal(p.phaseAt(180), null);
  assert.equal(p.clock(168), '2:48');
});

test('waveform has five soft 140 ms bursts at 1,800 Hz with silence between', () => {
  const buffer = p.makePacket();
  assert.equal(buffer.length, 67200);
  for (let i = 0; i < 5; i++) {
    const base = i * 14400;
    const burst = buffer.slice(base, base + 6720);
    assert.ok(buffer.slice(base + 6720, base + 14400).every(x => x === 0));
    assert.ok(Math.max(...burst) < 0.071 && Math.max(...burst) > 0.070);
    assert.equal(burst[0], 0);
    assert.ok(Math.abs(burst.at(-1)) < 0.0001);
    const crossings = burst.filter((x, j) => j && x > 0 && burst[j - 1] <= 0);
    assert.equal(crossings.length, 252);
  }
});

test('audio clock gets exactly six buffer starts at the expected offsets', () => {
  const starts = [];
  const audio = {
    createBuffer: (channels, frames, rate) => ({copyToChannel(data, at) {
      assert.deepEqual([channels, frames, rate, data.length, at], [1, 67200, 48000, 67200, 0]);
    }}),
    createBufferSource: () => ({connect() {}, start(t) { starts.push(t); }})
  };
  p.schedule(audio, 0.25);
  assert.deepEqual(starts, [3.25, 48.25, 63.25, 108.25, 123.25, 168.25]);
});

test('skip and missing observations never enter the movement rate', () => {
  const scores = p.summarize(['M','-','S','S','-','S']);
  assert.deepEqual(scores.tone, {moved:1, still:1, scored:2, skipped:1, percent:50});
  assert.deepEqual(scores.quiet, {moved:0, still:2, scored:2, skipped:1, percent:0});
  assert.equal(p.summarize(['M']).quiet.percent, null);
  assert.equal(p.summarize(Array(12).fill('-')).tone.percent, null);
  assert.equal(p.summarize(p.order.map(v => v ? 'M' : 'S')).tone.percent, 100);
});

test('feedback keeps partial sessions, manual reviews and notes distinguishable', () => {
  const text = p.report({answers:['M','S','-'], outcome:'Review stopped', video:true, notes:'  Lamp on  '});
  assert.match(text, /video review\nReview stopped · 3\/12 rounds/);
  assert.match(text, /Quiet  0\/1 moved, 1 still, 1 skipped/);
  assert.match(text, /MS-/);
  assert.ok(text.endsWith('Lamp on'));
});

test('historical scoring and CSV use the recorded assignment and never export free text', () => {
  const example = {date:0, protocol:'v1', answers:['M','-','S'], sequence:[0,1,1],
    video:true, complete:false, notes:'private'};
  assert.equal(p.summarize(example.answers, example.sequence).quiet.moved, 1);
  const rows = p.csv([example]).trim().split('\r\n');
  assert.equal(rows.length, 4);
  assert.equal(rows[1], '1970-01-01T00:00:00.000Z,v1,video,no,,1,quiet,moved');
  assert.ok(rows[2].endsWith('2,tone,skipped'));
  assert.ok(!rows.join().includes('private'));
});
