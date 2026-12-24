(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const P = Protocol;
  const Audio = window.AudioContext || window.webkitAudioContext;
  const choices = Array.from(document.querySelectorAll('[data-code]'));
  const links = Array.from(document.querySelectorAll('nav a'));
  const panels = Array.from(document.querySelectorAll('main > section'));
  const key = 'roach-response.sessions.v1';
  const pages = ['test', 'history', 'guide'];
  const date = new Intl.DateTimeFormat(undefined, { dateStyle:'medium', timeStyle:'short' });
  let run = null, result = null, preparing = false;
  let saved = [], storageAvailable = true;
  const say = (id, text) => { $(id).textContent = text; };
  function element(tag, text, name) {
    const el = document.createElement(tag);
    if (name) el.className = name;
    if (text) el.textContent = text;
    return el;
  }

  function loadHistory() {
    try {
      const data = JSON.parse(localStorage.getItem(key) || '[]');
      if (!Array.isArray(data)) throw Error('Unreadable history');
      saved = data.filter(s => s && typeof s.id === 'string' && Number.isFinite(s.date)
        && Number.isFinite(new Date(s.date).getTime()) && typeof s.notes === 'string'
        && typeof s.outcome === 'string' && Array.isArray(s.answers)
        && /^v[0-9]+$/.test(s.protocol) && Array.isArray(s.sequence) && s.sequence.length === 12
        && s.sequence.every(x => x === 1 || x === 0) && (!s.rate || Number.isFinite(s.rate))
        && s.answers.length <= 12 && s.answers.every(a => ['M','S','-'].includes(a)));
      storageAvailable = true;
    } catch {
      storageAvailable = false;
    }
  }
  function persist() {
    try {
      if (!storageAvailable) return false;
      localStorage.setItem(key, JSON.stringify(saved));
      return true;
    } catch {
      storageAvailable = false;
      return false;
    }
  }
  function updateHistory(item) {
    if (storageAvailable) loadHistory();
    const others = saved.filter(s => s.id !== item.id);
    saved = [item, ...others].sort((a,b) => b.date - a.date).slice(0, 50);
    const stored = persist();
    say('storage', stored ? 'Saved in this browser.' : 'Storage unavailable. Copy your results before leaving.');
    $('remove').hidden = !stored;
  }
  function show(panel) {
    const live = panel === 'session';
    for (const el of panels) el.hidden = el.id !== panel;
    for (const link of links) {
      const selected = link.hash === '#' + panel;
      if (selected) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    document.querySelector('nav').hidden = live;
    document.querySelector('.brand').inert = live;
    document.querySelector('footer').hidden = live;
    $('mode').hidden = !live;
    document.body.dataset.page = panel;
    document.title = 'Roach Response · ' + (live ? 'Session' : $(panel).querySelector('h1').textContent);
    if (!live) $(panel).querySelector('h1').focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  function route() {
    if (run) {
      finish('Session interrupted');
      return;
    }
    const name = location.hash.slice(1);
    if (name === 'history') drawHistory();
    if (name.startsWith('result-')) {
      const id = name.slice(7);
      const entry = result?.id === id ? result : saved.find(s => s.id === id);
      if (entry) { drawResults(entry, true); return; }
      drawHistory();
      show('history');
      return;
    }
    show(pages.includes(name) ? name : 'test');
  }
  function navigate(name) {
    if (location.hash === '#' + name) route();
    else location.hash = name;
  }
  window.addEventListener('hashchange', route);
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (link && link.hash === location.hash && !run) {
      event.preventDefault();
      route();
    }
  });

  // Live timing comes only from the Web Audio clock. Rendering may skip frames.
  const prompts = {
    find:['Find a resting roach', 'Choose one that is still and easy to see.'],
    watch:['Watch for movement', 'Watch the same roach. Wait before tapping.'],
    score:['Did it start walking?', 'Skip if it was already moving or went out of view.']
  };
  for (const _ of P.order) $('track').append(element('i'));
  function paint(enabled) {
    for (const button of choices) {
      button.disabled = !enabled;
      button.setAttribute('aria-pressed', String(enabled && run.answers[run.index] === button.dataset.code));
    }
  }
  function meter() {
    say('round', 'Round ' + (run.index + 1) + ' of 12');
    [...$('track').children].forEach((el,i) => {
      el.className = i === run.index ? 'current' : i < run.index ? 'done' : '';
    });
  }
  function renderVideo() {
    meter();
    say('interval', P.windowFor(run.index).map(P.clock).join(' – '));
    say('phase', prompts.score[0]);
    say('hint', 'Watch this interval in your muted video, timed from the start of the test.');
    say('status', 'Select an answer to advance. No audio will play.');
    $('prev').disabled = run.index === 0;
    paint(true);
  }
  function tick() {
    if (!run || run.video) return;
    const elapsed = run.audio.currentTime - run.start;
    const now = P.phaseAt(elapsed);
    if (!now) { finish('Test complete', 12); return; }
    if (run.phase !== now.phase || run.index !== now.round) {
      run.index = now.round;
      run.phase = now.phase;
      meter();
      say('phase', prompts[now.phase][0]);
      say('hint', prompts[now.phase][1]);
      say('status', now.phase === 'score' ? 'Tap one answer before the next round.' : 'Keep the screen on and the phone still.');
      paint(now.phase === 'score');
    }
    if (run.left !== now.left) {
      run.left = now.left;
      say('left', P.clock(now.left) + ' left');
      say('countdown', now.remaining + 's');
      $('dial').style.setProperty('--sweep', (now.remaining / (now.phase === 'score' ? 9 : 3) * 360) + 'deg');
    }
    run.frame = requestAnimationFrame(tick);
  }
  function begin(audio, start) {
    run = { audio, start, video: !audio, answers: Array(12).fill(null), index:0,
      phase:'', frame:0, date:Date.now() };
    $('dial').hidden = $('left').hidden = run.video;
    $('interval').hidden = $('prev').hidden = !run.video;
    say('mode', run.video ? 'Video review' : 'Live test');
    $('end').querySelector('span').textContent = run.video ? 'End review' : 'Stop test';
    show('session');
    if (run.video) renderVideo();
    else {
      const current = run;
      audio.onstatechange = () => {
        if (run === current && audio.state !== 'running') finish('Audio interrupted');
      };
      if (navigator.wakeLock) {
        navigator.wakeLock.request('screen').then(lock => {
          if (run === current) current.lock = lock;
          else lock.release().catch(() => {});
        }).catch(() => {});
      }
      tick();
    }
  }
  function finish(outcome, count) {
    if (!run) return;
    const active = run;
    run = null;
    cancelAnimationFrame(active.frame);
    if (active.lock) active.lock.release().catch(() => {});
    const rate = active.audio?.sampleRate || null;
    if (active.audio) {
      active.audio.onstatechange = null;
      active.audio.close().catch(() => {});
    }
    // Unreached rounds never count as skipped. A missed, completed window does.
    const n = count ?? active.index + Number(active.answers[active.index] !== null || active.phase === 'score');
    const entry = {
      id: active.date.toString(36), date:active.date, video:active.video, rate, outcome,
      protocol: P.version, sequence: P.order, complete: count === P.order.length,
      answers: active.answers.slice(0,n).map(a => a || '-'), notes:''
    };
    if (n) updateHistory(entry);
    drawResults(entry, false);
  }

  $('start').onclick = async () => {
    if (preparing || run) return;
    preparing = $('manual').disabled = $('start').disabled = true;
    const label = $('start').querySelector('span');
    label.textContent = 'Preparing test…';
    say('start-error','');
    let audio, timeout;
    try {
      audio = new Audio();
      await Promise.race([audio.resume(), new Promise((_, reject) => {
        timeout = setTimeout(() => reject(Error('Audio unavailable')), 5000);
      })]);
      if (audio.state !== 'running' || document.hidden || $('test').hidden) throw Error('Inactive');
      const start = audio.currentTime + 0.15;
      P.schedule(audio, start);
      begin(audio, start);
    } catch {
      if (run) finish('Audio unavailable');
      else if (audio) audio.close().catch(() => {});
      say('start-error','Audio could not start. Open this page in Chrome or Samsung Internet, then try again.');
    } finally {
      clearTimeout(timeout);
      preparing = $('manual').disabled = $('start').disabled = false;
      label.textContent = 'Start 3-minute test';
    }
  };
  $('manual').onclick = () => { if (!run && !preparing) begin(null, 0); };
  $('prev').onclick = () => {
    if (!run?.video || !run.index) return;
    run.index--;
    renderVideo();
  };
  $('end').onclick = () => finish(run?.video ? 'Review stopped' : 'Test stopped');
  for (const button of choices) button.onclick = () => {
    if (!run) return;
    if (!run.video) {
      const state = P.phaseAt(run.audio.currentTime - run.start);
      if (state?.phase !== 'score' || state.round !== run.index) return;
    }
    run.answers[run.index] = button.dataset.code;
    if (run.video) {
      if (run.index === 11) finish('Review complete', 12);
      else { run.index++; renderVideo(); }
    } else {
      paint(true);
      say('status', button.textContent.trim() + ' recorded. Tap again to change.');
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && run && !run.video) finish('Screen hidden');
  });
  window.addEventListener('pagehide', () => { if (run) finish('Session interrupted'); });

  function drawResults(item, fromHistory) {
    result = item;
    say('outcome', item.outcome);
    const n = item.answers.length;
    const {tone, quiet} = P.summarize(item.answers, item.sequence);
    say('details', date.format(item.date) + ' · ' + n + '/12 rounds · ' + (item.video ? 'Video' : 'Live') + ' · ' + item.protocol);
    $('comparison').replaceChildren();
    for (const [name, group] of [['Tone',tone],['Quiet',quiet]]) {
      const row = element('div', '', 'line');
      const rate = group.percent === null ? 'No scores' : group.percent + '% moved';
      row.append(element('strong',name), element('strong',rate));
      const scale = element('div','','scale');
      const bar = element('div');
      bar.style.width = (group.percent || 0) + '%';
      scale.append(bar);
      const counts = group.moved + ' moved · ' + group.still + ' still · ' + group.skipped + ' skipped';
      $('comparison').append(row, scale, element('p',counts,'small'));
    }
    const comparable = tone.scored && quiet.scored;
    say('finding', comparable ?
      'Skipped rounds are excluded. A difference can happen by chance, especially with repeated observations of one roach.' :
      'You need at least one Moved or Still score in each condition to compare them.');
    $('return').href = fromHistory ? '#history' : '#test';
    $('return').lastChild.textContent = fromHistory ? 'Back to history' : 'Back to test';
    $('notes').value = item.notes;
    $('remove').hidden = !storageAvailable || !n;
    $('share').hidden = !navigator.share;
    $('confirm').hidden = $('report').hidden = true;
    $('copy').querySelector('span').textContent = 'Copy results';
    say('copy-status','');
    say('storage', !n ? 'No rounds recorded. This session was not saved.' :
      storageAvailable ? 'Saved in this browser.' : 'Storage unavailable. Copy your results before leaving.');
    show('results');
  }
  $('notes').oninput = () => {
    result.notes = $('notes').value;
    if (result.answers.length) updateHistory(result);
    $('report').hidden = true;
    say('copy-status','');
    $('copy').querySelector('span').textContent = 'Copy results';
  };
  $('copy').onclick = async () => {
    const text = P.report(result);
    try {
      await navigator.clipboard.writeText(text);
      $('copy').querySelector('span').textContent = 'Results copied';
      say('copy-status','Paste the summary and any notes into your chat.');
    } catch {
      say('copy-status','Select and copy the text below.');
      $('report').hidden = false;
      $('report').value = text;
      $('report').focus();
      $('report').select();
    }
  };
  $('share').onclick = async () => {
    try { await navigator.share({text:P.report(result)}); }
    catch (e) { if (e.name !== 'AbortError') say('copy-status','Sharing unavailable. Use Copy results.'); }
  };
  $('remove').onclick = () => {
    $('confirm').hidden = false;
    $('remove').hidden = true;
    $('keep').focus();
  };
  $('keep').onclick = () => {
    $('confirm').hidden = true;
    $('remove').hidden = false;
    $('remove').focus();
  };
  $('erase').onclick = () => {
    loadHistory();
    saved = saved.filter(item => item.id !== result.id);
    if (!persist()) {
      say('storage','Deletion failed. Allow site storage, then try again.');
      return;
    }
    result = null;
    navigate('history');
  };
  function drawHistory() {
    if (storageAvailable) loadHistory();
    $('entries').replaceChildren();
    if (!saved.length) $('entries').append(element('p','No sessions yet. Run a test or score a video to save your first session.'));
    for (const item of saved) {
      const row = element('a','','entry');
      row.href = '#result-' + item.id;
      const {tone,quiet} = P.summarize(item.answers, item.sequence);
      const percent = s => s.percent === null ? '—' : s.percent + '%';
      row.append(element('strong',date.format(item.date)),
        element('span',item.outcome + ' · ' + item.answers.length + '/12 rounds · ' + item.protocol,'small'),
        element('span','Tone ' + percent(tone) + '  /  Quiet ' + percent(quiet)));
      $('entries').append(row);
    }
    $('export').hidden = $('export-note').hidden = !saved.length;
    say('history-note',storageAvailable ? 'Up to 50 sessions are kept in this browser. Clearing site data removes them.' :
      'Storage unavailable. Copy your results before closing this page.');
  }
  $('export').onclick = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([P.csv(saved)], {type:'text/csv;charset=utf-8'}));
    link.download = 'roach-response-rounds.csv';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  };
  $('probe').onclick = async () => {
    let probe;
    try {
      probe = new Audio();
      say('rate',probe.sampleRate.toLocaleString('en-US') + ' samples per second. This checks the browser setting only. Speaker output is unmeasured.');
    } catch {
      say('rate','Could not read the sample rate. Try Chrome or Samsung Internet.');
    } finally {
      if (probe) await probe.close().catch(() => {});
    }
  };
  loadHistory();
  route();
  if (location.protocol === 'file:') {
    $('offline-tip').hidden = true;
    say('offline','Offline file. Keep using this copy in the same browser for access to saved results.');
  } else if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready)
      .then(() => say('offline','Offline copy ready.'))
      .catch(() => say('offline','Offline setup failed. Reopen the app online and try again.'));
  } else say('offline','This browser does not support offline installation.');
})();
