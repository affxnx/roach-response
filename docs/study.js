// A block contains one of each condition. The code records the block order,
// so another browser can reconstruct it without downloading a session.
const Study = (() => {
  'use strict';
  const P = typeof module === 'undefined' ? Protocol : require('./protocol');
  const X = typeof module === 'undefined' ? Patterns : require('./patterns');
  const blocks = ['012','021','102','120','201','210'];
  const labels = ['Quiet', '1,800 Hz', '3,000 Hz', 'Rising', 'Falling'];
  const frequencies = [0, 1800, 3000];
  const choices = {
    S:'Still', A:'Antennae', T:'Turn only', W:'Walk', R:'Run',
    B:'Moving before', H:'Lost view', D:'Disturbed', U:'Unsure'
  };
  const all = {...choices, M:'Moved', '-':'Missed'};
  const timing = { early:'0–1 s', middle:'1–2 s', late:'2–3 s' };
  const groups = item => item.protocol === X.version ? [1,2,3,4,0] : item.protocol === 'v2' ? [1,2,0] : [1,0];
  function codeFor(random = Math.random) {
    const pattern = Array.from({length:4}, () => 1 + Math.floor(random()*6)).join('');
    const tag = Math.floor(random() * 36**5).toString(36).toUpperCase().padStart(5,'0');
    return pattern + '-' + tag;
  }
  function plan(code) {
    if (!/^[1-6]{4}-[0-9A-Z]{5}$/.test(code)) throw new Error('Use the full code from the live session.');
    return [...code.slice(0,4)].flatMap(d => [...blocks[Number(d)-1]].map(Number));
  }
  function schedule(audio, start, sequence) {
    const buffers = new Map();
    sequence.forEach((condition,i) => {
      if (!condition) return;
      if (!buffers.has(condition)) {
        const data = X.packet(condition);
        const buffer = audio.createBuffer(1,data.length,P.sampleRate);
        buffer.copyToChannel(data,0);
        buffers.set(condition,buffer);
      }
      const node = audio.createBufferSource();
      node.buffer = buffers.get(condition);
      node.connect(audio.destination);
      node.start(start + P.windowFor(i)[0]);
    });
  }
  function eligible(answer) {return ['W','R','M','T','A','S'].includes(answer);}
  function walking(answer) {return ['W','R','M'].includes(answer);}
  function summary(item,condition) {
    const values = item.answers.filter((_,i) => item.sequence[i] === condition);
    const count = values.filter(eligible).length;
    const moves = values.filter(walking).length;
    const skipped = values.length - count;
    const tally = code => values.filter(a => a===code).length;
    return { moves, count, skipped, tally, percent:count ? Math.round(100*moves/count) : null };
  }
  function isValid(s) {
    if (!s || typeof s.id!=='string' || typeof s.date!=='number' ||
      !Number.isFinite(new Date(s.date).getTime()) || typeof s.outcome!=='string' ||
      typeof s.notes!=='string' || !Array.isArray(s.answers) || s.answers.length>(s.protocol===X.version ? X.rounds : 12) ||
      !Array.isArray(s.sequence) || s.sequence.length!==(s.protocol===X.version ? X.rounds : 12) || (s.rate && !Number.isFinite(s.rate))) return false;
    if (s.protocol==='v1') return s.sequence.every(x=>x===0||x===1) &&
      s.answers.every(a=>['M','S','-'].includes(a));
    if (s.protocol!=='v2' && s.protocol!==X.version) return false;
    try {
      const expected=s.protocol===X.version ? X.plan(s.code) : plan(s.code);
      return s.sequence.every((x,i)=>x===expected[i]) && s.answers.every(
        a=>a==='-' || Object.hasOwn(choices,a));
    } catch {return false;}
  }
  function latency(item,i) {
    const lag=item.lags?.[i];
    if (Number.isFinite(lag) && lag>=0 && lag<3) return lag.toFixed(2)+' s';
    return Object.hasOwn(timing, lag) ? timing[lag] : '';
  }
  function timingSource(item,i) {
    if (!item.video) return 'timer';
    if (item.sync!=='automatic') return 'manual';
    return item.measured?.[i] ? 'pulse' : 'estimated';
  }
  function report(item) {
    if (item.protocol==='v1') return P.report(item);
    const expanded=item.protocol===X.version;
    const lines = ['Roach Response · protocol '+item.protocol+' · ' + (item.video?'muted review':'live'),
      'Session '+item.code+' · '+item.outcome+' · '+item.answers.length+'/'+item.sequence.length+' rounds'];
    for(const c of groups(item)) {
      const s=summary(item,c);
      lines.push(labels[c]+'  '+s.moves+'/'+s.count+' started walking or running, '+s.skipped+' skipped');
      if (expanded && s.moves) lines.push('Travel  '+X.breakdown(item,c));
    }
    const offsets=item.answers.map((a,i)=>latency(item,i) ? (i+1)+'='+latency(item,i) : '').filter(Boolean);
    return lines.concat([
      'Order  '+item.sequence.map(c=>'Q13RF'[c]).join('')+
        '  (1 = 1800 Hz, 3 = 3000 Hz, '+(expanded?'R rising, F falling, ':'')+'Q quiet)',
      expanded ? 'Direction  '+item.answers.map((_,i)=>X.direction(item,i).slice(0,2)||'--').join(' ')+
        '  (aw away, to toward, ac across, -- no direction)' : '',
      'Scores  '+item.answers.join(''),
      'S still, A antennae, T turn, W walk, R run, B moving before, H lost view, D disturbed, U unsure, - missed',
      offsets.length ? 'Approx. onset from Watch start  '+offsets.join(', ') : '',
      item.rate ? 'Browser sample rate  '+item.rate+' Hz' : '',
      item.video ? 'Timing  '+item.sync+(item.sync==='automatic' ?
        ' · pulse groups matched '+(item.measured || []).filter(Boolean).length+'/'+item.sequence.filter(Boolean).length : '') : '', item.notes.trim()
    ]).filter(Boolean).join('\n');
  }
  function csv(entries) {
    const rows=['session_utc,protocol,mode,completed,sample_rate_hz,round,condition,observation,session_code,frequency_hz,eligible,walk_or_run,detail,onset_seconds,onset_band,window_start_s,sync,timing_source,pattern,pulse_frequencies_hz,direction_relative_to_phone'];
    for(const item of entries) {
      const v2=item.protocol!=='v1';
      item.answers.forEach((a,i)=>{
        const c=item.sequence[i], lag=item.lags?.[i];
        const scored=eligible(a), moves=walking(a);
        const obs=!scored?'skipped':moves?'moved':a==='S'?'still':'no_start';
        const start=item.windows?.[i] ?? P.windowFor(i)[0];
        rows.push([new Date(item.date).toISOString(),item.protocol,item.video?'video':'live',
          item.complete?'yes':'no',item.rate||'',i+1,c?'tone':'quiet',obs,
          v2?item.code:'',frequencies[c]??'',scored?'yes':'no',scored?Number(moves):'',
          all[a], Number.isFinite(lag)?lag.toFixed(2):'',Object.hasOwn(timing,lag)?lag:'',
          Number.isFinite(start)?start.toFixed(3):'',
          ['automatic','manual','timer'].includes(item.sync)?item.sync:'timer',timingSource(item,i),
          X.names[c],X.trains[c].join(' '),X.direction(item,i)].join(','));
      });
    }
    return rows.join('\r\n')+'\r\n';
  }
  return { labels,choices,all,timing,groups,codeFor,plan,schedule,eligible,walking,
    summary,isValid,latency,timingSource,report,csv };
})();
if (typeof module !== 'undefined') module.exports = Study;
