(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const P = Protocol;
  const X = Patterns;
  const versions = ['v1','v2',X.version];
  const Audio = window.AudioContext || window.webkitAudioContext;
  const v1buttons = [...$('answers').children];
  let choices = v1buttons;
  const movie = $('movie');
  let objectUrl = null, alignment = null, setupId = 0;
  let reviewProtocol = 'v2';
  const links = Array.from(document.querySelectorAll('nav a'));
  const panels = Array.from(document.querySelectorAll('main > section'));
  const key = 'roach-response.sessions.';
  const pages = ['test', 'history', 'guide', 'sounds'];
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
      const history = versions.flatMap(version => {
        const data = JSON.parse(localStorage.getItem(key + version) || '[]');
        if (!Array.isArray(data)) throw Error('Unreadable history');
        return data.filter(s => Study.isValid(s) && s.protocol === version);
      });
      saved = history.sort((a,b) => b.date - a.date);
      storageAvailable = true;
    } catch {
      storageAvailable = false;
    }
  }
  function persist(version) {
    try {
      if (!storageAvailable) return false;
      localStorage.setItem(key + version, JSON.stringify(saved.filter(s => s.protocol === version).slice(0,50)));
      return true;
    } catch {
      storageAvailable = false;
      return false;
    }
  }
  function updateHistory(item) {
    if (storageAvailable) loadHistory();
    const others = saved.filter(s => s.id !== item.id);
    saved = [item, ...others].sort((a,b) => b.date - a.date);
    const stored = persist(item.protocol);
    say('storage', stored ? 'Saved in this browser.' : 'Storage unavailable. Copy your results before leaving.');
    $('remove').hidden = !stored;
  }
  function show(panel) {
    if (panel!=='sounds') stopPreview();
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
    releaseVideo();
    const name = location.hash.slice(1);
    if (name === 'history') drawHistory();
    if (name === 'review') {
      setup($('protocol').value);
      return;
    }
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

  const initialVersion = new URLSearchParams(location.search).get('study');
  if (versions.includes(initialVersion)) $('protocol').value = initialVersion;
  $('protocol').onchange = () => {
    const extended = $('protocol').value === X.version;
    const modern = $('protocol').value !== 'v1';
    say('length',extended ? '5 minutes' : '3 minutes');
    say('rounds',extended ? '20 rounds' : '12 rounds');
    say('signals',extended ? '4 patterns' : modern ? '1.8 & 3 kHz' : '1,800 Hz');
    $('start').querySelector('span').textContent = extended ? 'Start 5-minute test' : 'Start 3-minute test';
    $('listen').hidden = !extended;
    document.querySelector('.intro .lead').textContent = extended ?
      'Does a resting cockroach start walking more often during rising, falling or steady tones than in silence?' : modern ?
      'Does a resting cockroach start walking more often at either frequency than in silence?' :
      'Does a resting cockroach start walking more often during a sound than during silence?';
  };
  $('protocol').onchange();

  // Live timing comes only from the Web Audio clock. Rendering may skip frames.
  const prompts = {
    find:['Find a resting roach', 'Choose one that is still and easy to see.'],
    watch:['Watch for movement', 'Watch the same roach. Wait before tapping.'],
    score:['Did it start walking?', 'Skip if it was already moving or went out of view.']
  };
  function phaseNow() {return P.phaseAt(run.audio.currentTime-run.start,run.sequence.length);}
  function paint(enabled) {
    for (const button of choices) {
      button.disabled = !enabled;
      button.setAttribute('aria-pressed', String(enabled && run.answers[run.index] === button.dataset.code));
    }
  }
  function prepareButtons() {
    $('track').replaceChildren(...run.sequence.map(()=>element('i')));
    $('session').classList.toggle('expanded',run.protocol===X.version);
    choices = v1buttons;
    if (run.modern) {
      choices = ['W','R','T','S','A','B','H','D','U'].map(code => {
        const btn = element('button',Study.choices[code]);
        btn.dataset.code = code;
        return btn;
      });
    }
    $('answers').replaceChildren(...choices);
    for (const btn of choices) btn.onclick = () => score(btn);
    $('session').classList.toggle('modern',run.modern);
    $('session').classList.toggle('reviewing',run.video);
    $('session').classList.toggle('with-movie',!!objectUrl);
    $('player').hidden = !objectUrl;
    for (const [value,label] of Object.entries(Study.timing)) {
      const btn = element('button',label);
      btn.dataset.lag = value;
      btn.onclick = () => setLag(value);
      $('lags').append(btn);
    }
    $('motion').replaceChildren();
    for (const [value,label] of Object.entries(X.directions)) {
      const btn = element('button',label);
      btn.dataset.direction = value;
      btn.onclick = () => {
        if (!run || run.protocol!==X.version || !Study.walking(run.answers[run.index])) return;
        if (!run.video && phaseNow()?.round!==run.index) return;
        run.directions[run.index] = run.directions[run.index]===value ? '' : value;
        showTiming();
      };
      $('motion').append(btn);
    }
    $('timing').hidden = true;
  }
  function canTime() {
    return run?.modern && ['W','R','T','A'].includes(run.answers[run.index]);
  }
  function setLag(value) {
    if (!canTime()) return;
    if (!run.video && phaseNow()?.round !== run.index) return;
    run.lags[run.index] = run.lags[run.index] === value ? null : value;
    showTiming();
  }
  function showTiming() {
    $('timing').hidden = !canTime();
    if ($('timing').hidden) return;
    $('direction').hidden = run.protocol!==X.version || !Study.walking(run.answers[run.index]);
    for (const btn of $('motion').children) {
      btn.setAttribute('aria-pressed',String(btn.dataset.direction===run.directions[run.index]));
    }
    const t = Study.latency(run,run.index);
    say('lag-label', t ? 'Onset · '+t : 'When did it start? · optional');
    for (const btn of $('lags').children) {
      btn.setAttribute('aria-pressed', String(btn.dataset.lag === run.lags[run.index]));
    }
    $('mark-time').hidden = !objectUrl || !!movie.error;
    if (objectUrl) updatePlayer();
  }
  function meter() {
    say('round', 'Round ' + (run.index + 1) + ' of ' + run.sequence.length);
    [...$('track').children].forEach((el,i) => {
      el.className = i === run.index ? 'current' : i < run.index ? 'done' : '';
    });
  }
  function releaseVideo() {
    setupId++;
    if (objectUrl) {
      movie.pause();
      movie.removeAttribute('src');
      movie.load();
      URL.revokeObjectURL(objectUrl);
      objectUrl = null;
    }
    alignment = null;
    $('recording').value = '';
  }
  function setup(version, code='') {
    releaseVideo();
    reviewProtocol = version;
    const modern = version !== 'v1';
    $('link-session').hidden = !modern;
    $('session-code').value = code;
    $('session-code').placeholder = version===X.version ? 'e.g. P1KAO00-GEZC' : 'e.g. 2314-5YKMP';
    $('recent').replaceChildren(new Option('Choose a saved live test…',''));
    if (storageAvailable) loadHistory();
    for (const s of saved.filter(s => s.protocol === version && !s.video && s.complete)) {
      $('recent').append(new Option(date.format(s.date) + ' · ' + s.code, s.code));
    }
    $('recent').hidden = $('recent').length < 2;
    $('offset').value = 3;
    $('sync').hidden = true;
    $('review').disabled = $('sync').disabled = false;
    say('setup-info',modern ? version.toUpperCase()+' · Match the recording to its randomized test.' :
      'V1 · Use the original fixed schedule. Each score advances to the next window.');
    clearTiming();
    show('setup');
  }
  function clearTiming() {
    alignment = null;
    setupId++;
    $('review').disabled = $('sync').disabled = false;
    say('sync-note','Add 3 seconds to the point where the test timer starts.');
    say('review-error','');
  }
  $('offset').oninput = clearTiming;
  $('session-code').oninput = () => {
    $('recent').selectedIndex = 0;
    clearTiming();
  };
  $('recent').onchange = () => {
    $('session-code').value = $('recent').value;
    clearTiming();
  };
  $('recording').onchange = () => {
    clearTiming();
    $('sync').hidden = !$('recording').files.length;
  };
  function reviewPlan() {
    const code = reviewProtocol==='v1' ? '' :
      $('session-code').value.trim().toUpperCase()
        .replace(/^([1-6]{4})-?([A-Z0-9]{5})$/,'$1-$2')
        .replace(/^(P[A-Z0-9]{6})-?([A-Z0-9]{4})$/,'$1-$2');
    const sequence = reviewProtocol===X.version ? X.plan(code) : reviewProtocol==='v2' ? Study.plan(code) : P.order;
    return {code, sequence};
  }
  $('sync').onclick = async () => {
    const file = $('recording').files[0];
    if (!file) return;
    const id = ++setupId;
    alignment = null;
    $('review').disabled = $('sync').disabled = true;
    say('review-error','');
    try {
      const {sequence} = reviewPlan();
      if (file.size > 150 * 1024 * 1024) throw Error('For large videos use manual timing.');
      say('sync-note','Checking the pulse pattern on this device…');
      const ctx = new OfflineAudioContext(1,1,12000);
      const decoded = await ctx.decodeAudioData(await file.arrayBuffer());
      if (setupId!==id) return;
      const match = Align.match(decoded.getChannelData(0),decoded.sampleRate,sequence);
      if (!match) throw Error('No clear match. Check the code or set the first Watch time manually.');
      alignment = match;
      $('offset').value = match.windows[0].toFixed(3);
      say('sync-note','Matched ' + match.found + ' of ' + match.total +
        ' pulse groups. Other times are estimated. Edit the time to switch to manual.');
    } catch (e) {
      if (setupId!==id) return;
      say('sync-note','Add 3 seconds to the point where the test timer starts.');
      say('review-error',e.name==='Error' ? e.message : 'Could not read this audio track. Use manual timing.');
    } finally {
      if (setupId===id) $('review').disabled = $('sync').disabled = false;
    }
  };
  $('review').onclick = () => {
    if (run) return;
    say('review-error','');
    try {
      const {code,sequence} = reviewPlan();
      const offset = $('offset').valueAsNumber;
      if (!Number.isFinite(offset) || offset < 0 || offset > 86400) throw Error('Enter a valid start time in seconds.');
      const windows = alignment?.windows || sequence.map((_,i) => offset + 15*i);
      const file = $('recording').files[0];
      if (file) {
        objectUrl = URL.createObjectURL(file);
        movie.muted = true;
        movie.src = objectUrl;
        movie.playbackRate = 1;
        $('slow').setAttribute('aria-pressed','false');
      }
      begin(null,0,reviewProtocol,code,sequence,windows,alignment?'automatic':'manual');
    } catch (e) { say('review-error',e.message); }
  };
  function stamp(t) {
    const ticks = Math.round(t * 100);
    return P.clock(Math.floor(ticks/100)) + (ticks%100 ? '.'+String(ticks%100).padStart(2,'0') : '');
  }
  function renderVideo() {
    meter();
    const t = run.windows[run.index];
    say('interval','Watch  '+stamp(t)+' – '+stamp(t+3));
    say('phase', run.modern ? 'What did you see?' : prompts.score[0]);
    say('hint', 'Score only this interval. Check the preceding 3 seconds for movement.');
    say('status',run.modern ? 'Select an answer, then advance.' : 'Select an answer to advance.');
    $('prev').disabled = run.index === 0;
    $('next').disabled = !run.answers[run.index];
    say('next',run.index===run.sequence.length-1 ? 'Finish' : 'Next round');
    paint(true);
    showTiming();
    if (objectUrl && $('movie').getBoundingClientRect().top<0) window.scrollTo(0,0);
    if (objectUrl && !movie.error) {
      movie.pause();
      say('play','Play');
      $('scrub').min = -Math.min(3,t);
      $('scrub').value = $('scrub').min;
      if (movie.readyState>=1) cueVideo();
    }
  }
  function cueVideo() {
    if (!run?.video || !objectUrl) return;
    const t = run.windows[run.index];
    const missing = movie.duration < t;
    $('play').disabled = $('scrub').disabled = missing;
    movie.currentTime = Math.max(0,t-3);
    if (missing) say('status','This window is past the recording. Skip it.');
    else if (t<3 || movie.duration<t+3) say('status','Part of this window is missing. Skip if uncertain.');
    updatePlayer();
  }
  movie.onloadedmetadata = cueVideo;
  movie.onerror = () => {
    if (!objectUrl || !run?.video) return;
    $('player').hidden = true;
    $('session').classList.remove('with-movie');
    say('status','Unsupported video. Use a separate muted player with these times.');
  };
  function updatePlayer() {
    if (!run?.video || !objectUrl) return;
    const time = movie.currentTime - run.windows[run.index];
    $('scrub').value = time;
    $('mark-time').disabled = time < 0 || time>=3 || !!movie.error;
    say('moment',time < 0 ? 'Before '+(-time).toFixed(2)+' s' : 'Watch +'+Math.min(time,3).toFixed(2)+' s');
    if (movie.paused && !movie.error) {
      say('play',time>=2.97 ? 'Replay' : time<=Number($('scrub').min)+0.02 ? 'Play' : 'Resume');
    }
    if (time >= 3 && !movie.paused) {
      movie.pause();
      movie.currentTime = run.windows[run.index]+3;
    }
  }
  function followPlayer() {
    if (movie.paused || !run?.video) return;
    updatePlayer();
    if (!movie.paused) run.frame = requestAnimationFrame(followPlayer);
  }
  movie.onplay = () => {say('play','Pause'); followPlayer();};
  movie.onpause = () => {
    if (run?.video) cancelAnimationFrame(run.frame);
    say('play',run?.video && movie.currentTime < run.windows[run.index]+2.97 ? 'Resume' : 'Replay');
  };
  movie.ontimeupdate = movie.onseeked = updatePlayer;
  $('scrub').oninput = () => {
    movie.pause();
    movie.currentTime = run.windows[run.index] + Number($('scrub').value);
    updatePlayer();
  };
  $('play').onclick = () => {
    if (!movie.paused) {movie.pause(); return;}
    if (movie.currentTime >= run.windows[run.index]+2.97 || movie.ended) cueVideo();
    movie.muted = true;
    movie.play().catch(() => say('status','Playback unavailable. Use a separate muted player.'));
  };
  $('slow').onclick = () => {
    movie.playbackRate = movie.playbackRate===1 ? 0.5 : 1;
    $('slow').setAttribute('aria-pressed',String(movie.playbackRate===0.5));
  };
  $('mark-time').onclick = () => {
    movie.pause();
    const value = movie.currentTime-run.windows[run.index];
    if (value>=0 && value<3) setLag(Math.floor(value*100)/100);
  };

  function tick() {
    if (!run || run.video) return;
    const elapsed = run.audio.currentTime - run.start;
    const now = P.phaseAt(elapsed,run.sequence.length);
    if (!now) { finish('Test complete', run.sequence.length); return; }
    if (run.phase !== now.phase || run.index !== now.round) {
      run.index = now.round;
      run.phase = now.phase;
      meter();
      say('phase', prompts[now.phase][0]);
      say('hint', prompts[now.phase][1]);
      if (run.modern && now.phase === 'score') {
        say('phase','What did you see?');
        say('hint','Choose the clearest action during Watch.');
      }
      showTiming();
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
  function begin(audio, start, protocol, code, sequence, windows, sync = 'timer') {
    run = { audio, start, video: !audio, protocol, modern:protocol!=='v1', code, sequence, sync,
      windows, measured:alignment?.measured, lags:Array(sequence.length).fill(null),
      directions:Array(sequence.length).fill(''), answers:Array(sequence.length).fill(null), index:0,
      phase:'', frame:0, date:Date.now() };
    $('lags').replaceChildren();
    prepareButtons();
    $('dial').hidden = $('left').hidden = run.video;
    $('interval').hidden = $('prev').hidden = !run.video;
    $('next').hidden = !run.video || !run.modern;
    say('mode', protocol.toUpperCase() + (run.video ? ' · Muted' : ' · Live'));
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
    releaseVideo();
    if (active.lock) active.lock.release().catch(() => {});
    const rate = active.audio?.sampleRate || null;
    if (active.audio) {
      active.audio.onstatechange = null;
      active.audio.close().catch(() => {});
    }
    // Unreached rounds never count as skipped. A missed, completed window does.
    const n = count ?? (active.video ? active.answers.findLastIndex(a => a !== null)+1 :
      active.index + Number(active.answers[active.index] !== null || active.phase === 'score'));
    const entry = {
      id: active.date.toString(36), date:active.date, video:active.video, rate, outcome,
      protocol:active.protocol, sequence:active.sequence, complete:count===active.sequence.length,
      directions:active.protocol===X.version ? active.directions.slice(0,n) : undefined,
      code:active.code, windows:active.windows, measured:active.measured, lags:active.lags.slice(0,n), sync:active.sync,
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
      const version = $('protocol').value;
      const planner = version===X.version ? X : Study;
      const code = version==='v1' ? '' : planner.codeFor();
      const sequence = code ? planner.plan(code) : P.order;
      if (code) Study.schedule(audio,start,sequence);
      else P.schedule(audio,start);
      begin(audio, start, version, code, sequence);
    } catch {
      if (run) finish('Audio unavailable');
      else if (audio) audio.close().catch(() => {});
      say('start-error','Audio could not start. Open this page in Chrome or Samsung Internet, then try again.');
    } finally {
      clearTimeout(timeout);
      preparing = $('manual').disabled = $('start').disabled = false;
      $('protocol').onchange();
    }
  };
  $('manual').onclick = () => { if (!run && !preparing) navigate('review'); };
  $('next').onclick = () => {
    if (!run?.video || !run.answers[run.index]) return;
    if (run.index === run.sequence.length-1) finish('Review complete', run.sequence.length);
    else { run.index++; renderVideo(); }
  };
  $('prev').onclick = () => {
    if (!run?.video || !run.index) return;
    run.index--;
    renderVideo();
  };
  $('end').onclick = () => finish(run?.video ? 'Review stopped' : 'Test stopped');
  function score(button) {
    if (!run) return;
    if (!run.video) {
      const state = phaseNow();
      if (state?.phase !== 'score' || state.round !== run.index) return;
    }
    if (run.answers[run.index] !== button.dataset.code) {
      run.lags[run.index] = null;
      run.directions[run.index] = '';
    }
    run.answers[run.index] = button.dataset.code;
    if (run.video && !run.modern) {
      if (run.index === run.sequence.length-1) finish('Review complete', run.sequence.length);
      else { run.index++; renderVideo(); }
    } else {
      paint(true);
      showTiming();
      $('next').disabled = false;
      say('status', button.textContent.trim() + ' recorded. Tap another to change.');
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && run && !run.video) finish('Screen hidden');
  });
  window.addEventListener('pagehide', () => { if (run) finish('Session interrupted'); });

  function drawResults(item, fromHistory) {
    result = item;
    say('outcome', item.outcome);
    const n = item.answers.length;
    const modern = item.protocol !== 'v1';
    const conditions = Study.groups(item);
    const name = c => modern ? Study.labels[c] : c ? 'Tone' : 'Quiet';
    say('details', date.format(item.date) + ' · ' + n + '/' + item.sequence.length + ' rounds · ' + (item.video ? 'Video' : 'Live') + ' · ' + item.protocol);
    $('pairing').hidden = !modern || !n;
    say('code',item.code || '');
    say('copy-code','Copy code');
    $('again').hidden = item.video || !item.complete;
    $('comparison').replaceChildren();
    for (const c of conditions) {
      const group = Study.summary(item,c);
      const row = element('div', '', 'line');
      const rate = group.percent===null ? 'No scores' : group.moves+'/'+group.count +
        (modern?' started':' moved')+' · '+group.percent+'%';
      row.append(element('strong',name(c)),element('strong',rate));
      const scale = element('div','','scale');
      if (!c) scale.classList.add('quiet');
      const bar = element('div');
      bar.style.width = (group.percent || 0) + '%';
      scale.append(bar);
      const categories = modern ? ['W','R','T','A','S'] : ['M','S'];
      const counts = categories.map(k => Study.all[k]+' '+group.tally(k)).join(' · ') + ' · Skipped '+group.skipped;
      $('comparison').append(row,scale,element('p',counts,'small'));
      if (item.protocol===X.version && group.moves) {
        $('comparison').append(element('p',X.breakdown(item,c),'travel small'));
      }
    }
    const comparable = conditions.every(c => Study.summary(item,c).count > 0);
    say('finding',comparable ?
      (modern ? 'Starts include walking and running. ' : '') +
      'Skipped rounds are excluded. A difference in a few rounds can happen by chance.' :
      'At least one clear observation per condition is needed to compare them.');
    const other = modern && saved.find(s => s.protocol===item.protocol && s.code === item.code && s.video !== item.video && s.complete);
    $('agreement').hidden = !other;
    $('by-round').hidden = !n;
    $('by-round').open = false;
    $('round-list').replaceChildren();
    let agreed = 0, shared = 0;
    item.answers.forEach((a,i) => {
      const row = element('div','','line');
      const lag = Study.latency(item,i);
      const label = [Study.all[a],X.directions[X.direction(item,i)],lag].filter(Boolean).join(' · ');
      row.append(element('span',(i+1)+' · '+name(item.sequence[i])),element('strong',label));
      if (item.video && item.windows?.[i] != null) {
        const source = {pulse:'Pulse match',estimated:'Estimated',manual:'Manual'};
        row.append(element('span',source[Study.timingSource(item,i)]+' · Watch at '+stamp(item.windows[i]),'small'));
      }
      if (other) {
        const b=other.answers[i];
        if (Study.eligible(a) && Study.eligible(b)) {
          shared++;
          if (Study.walking(a) === Study.walking(b)) agreed++;
        }
        row.append(element('span',[other.video?'Video':'Live',Study.all[b],X.directions[X.direction(other,i)]].filter(Boolean).join(' · '),'small'));
      }
      $('round-list').append(row);
    });
    if (other) say('agreement',(shared ? 'Live and video agreed on walking in '+agreed+' of '+shared+' jointly scored rounds.' :
      'No rounds were clear in both scores.') + ' Both records describe the same test. See round details for the latest paired scores.');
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
  $('again').onclick = () => {
    $('protocol').value = result.protocol;
    $('protocol').onchange();
    setup(result.protocol,result.code);
  };
  $('copy-code').onclick = async () => {
    try {
      await navigator.clipboard.writeText(result.code);
      say('copy-code','Copied');
    } catch {
      const range = document.createRange();
      range.selectNodeContents($('code'));
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      say('copy-code','Select & copy');
    }
  };
  $('notes').oninput = () => {
    result.notes = $('notes').value;
    if (result.answers.length) updateHistory(result);
    $('report').hidden = true;
    say('copy-status','');
    $('copy').querySelector('span').textContent = 'Copy results';
  };
  $('copy').onclick = async () => {
    const text = Study.report(result);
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
    try { await navigator.share({text:Study.report(result)}); }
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
    if (!persist(result.protocol)) {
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
      if (item.protocol===X.version) row.classList.add('wide-entry');
      const detail = Study.groups(item).map(c => {
        const s = Study.summary(item,c);
        return (item.protocol!=='v1' ? ['Quiet','1.8 kHz','3 kHz','Rising','Falling'][c] : c ? 'Tone' : 'Quiet') +
          ' ' + (s.count ? s.moves+'/'+s.count : '—');
      }).join(' · ');
      row.append(element('strong',date.format(item.date)),
        element('span',item.outcome + ' · ' + item.answers.length + '/' + item.sequence.length + ' · ' + item.protocol + (item.code?' · '+item.code:''),'small'),
        element('span',detail,'small'));
      $('entries').append(row);
    }
    $('export').hidden = $('export-note').hidden = !saved.length;
    say('history-note',storageAvailable ? 'Up to 50 sessions per protocol are kept in this browser. Clearing site data removes them.' :
      'Storage unavailable. Copy your results before closing this page.');
  }
  $('export').onclick = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([Study.csv(saved)], {type:'text/csv;charset=utf-8'}));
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
  const stopPreview = SoundPreview.init($('sound-samples'),$('play-note'));
  loadHistory();
  route();
  if (location.protocol === 'file:') {
    $('offline-tip').hidden = true;
    say('offline','Offline file. Keep using this copy in the same browser for access to saved results.');
  } else if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(() => navigator.serviceWorker.ready)
      .then(() => say('offline','Offline copy ready.'))
      .catch(() => say('offline','Offline setup failed. Reopen the app online and try again.'));
  } else say('offline','This browser does not support offline installation.');
})();
