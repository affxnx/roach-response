// Previews play exactly one packet, outside the experiment and its history.
const SoundPreview = (() => {
  'use strict';
  function init(list,note) {
    let current=null;
    function stop() {
      if (!current) return;
      const {ctx,node,btn} = current;
      current=null;
      if (node) { node.onended=null; node.disconnect(); }
      ctx.close().catch(()=>{});
      btn.setAttribute('aria-pressed','false');
      btn.lastChild.textContent='Play';
      note.textContent='';
    }
    async function play(condition,btn) {
      const same=current?.btn===btn;
      stop();
      if (same) return;
      let entry;
      try {
        const Audio=window.AudioContext||window.webkitAudioContext;
        const ctx=new Audio();
        entry=current={ctx,btn};
        btn.setAttribute('aria-pressed','true');
        btn.lastChild.textContent='Stop';
        note.textContent='Preparing preview…';
        await ctx.resume();
        if(current!==entry) return;
        const data=Patterns.packet(condition);
        const buffer=ctx.createBuffer(1,data.length,Protocol.sampleRate);
        buffer.copyToChannel(data,0);
        const node=entry.node=ctx.createBufferSource();
        node.buffer=buffer;
        node.connect(ctx.destination);
        node.onended=()=>{if(current===entry) stop();};
        note.textContent='Playing '+Study.labels[condition]+' · one sample';
        node.start();
      } catch {
        if(entry && current!==entry) return;
        stop();
        note.textContent='Audio unavailable. Try opening the app in Chrome.';
      }
    }
    for (const c of [1,2,3,4]) {
      const btn=document.createElement('button');
      const train=Patterns.trains[c];
      const graph=document.createElement('span');
      graph.setAttribute('aria-hidden','true');
      graph.className='pitches';
      for (const hz of train) {
        const tick=document.createElement('i');
        tick.style.bottom=(hz-1800)/50+'px';
        graph.append(tick);
      }
      const title=document.createElement('strong');
      title.textContent=Study.labels[c];
      const subtitle=document.createElement('small');
      subtitle.textContent=c<=2 ? 'Steady pitch' : (train[0]/1000)+' → '+(train[4]/1000)+' kHz';
      const name=document.createElement('span');
      name.append(title,subtitle);
      const action=document.createElement('span');
      action.textContent='Play';
      btn.setAttribute('aria-pressed','false');
      btn.append(graph,name,action);
      btn.onclick=()=>play(c,btn);
      list.append(btn);
    }
    document.addEventListener('visibilitychange',()=>{if(document.hidden) stop();});
    window.addEventListener('pagehide',stop);
    return stop;
  }
  return {init};
})();
