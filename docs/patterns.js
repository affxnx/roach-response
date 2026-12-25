// V2.1 keeps V2's low digital peak and pulse spacing. Only pitch order changes.
const Patterns = (() => {
  'use strict';
  const P = typeof module === 'undefined' ? Protocol : require('./protocol');
  const up = [1800,2100,2400,2700,3000];
  const trains = [[], Array(5).fill(1800), Array(5).fill(3000), up, up.slice().reverse()];
  const names = ['quiet','steady_low','steady_high','rising','falling'];
  const directions = {away:'Away',across:'Across',toward:'Toward'};
  const version = 'v2.1';
  const rounds = 20;
  const size = 120 ** 4; // Four independently shuffled blocks of five.
  const digits = (n,count) => n.toString(36).toUpperCase().padStart(count,'0');
  function check(text) {
    const sum = [...text].reduce((s,d)=>s+parseInt(d,36),0);
    return digits(sum%36,1);
  }
  function codeFor(random=Math.random) {
    const order = digits(Math.floor(random()*size),6);
    const tag = digits(Math.floor(random()*36**3),3);
    return 'P'+order+'-'+tag+check(order+tag);
  }
  // Decode a permutation index into five unique conditions.
  function block(index) {
    if (!Number.isInteger(index) || index<0 || index>=120) throw Error('Unknown block');
    const pool=[0,1,2,3,4], result=[];
    while (pool.length) {
      const position = index % pool.length;
      index = Math.floor(index/pool.length);
      result.push(pool.splice(position,1)[0]);
    }
    return result;
  }
  function plan(code) {
    const m=/^P([0-9A-Z]{6})-([0-9A-Z]{3})([0-9A-Z])$/.exec(code);
    if (!m || check(m[1]+m[2])!==m[3] || parseInt(m[1],36)>=size) {
      throw Error('Check the V2.1 code. For an older test, select its version on the home screen.');
    }
    let n=parseInt(m[1],36);
    const seq=[];
    for(let b=0;b<4;b++) {
      seq.push(...block(n%120));
      n=Math.floor(n/120);
    }
    return seq;
  }
  function packet(c) {
    if (!Number.isInteger(c) || c<1 || c>4) throw Error('No packet for this condition');
    return P.makeTrain(trains[c]);
  }
  // Missing direction stays missing. It never means "away" or "across".
  function direction(item,i) {
    const value=item.directions?.[i];
    return item.protocol===version && ['R','W'].includes(item.answers[i]) &&
      Object.hasOwn(directions,value) ? value : '';
  }
  function counts(item,c) {
    const totals = {away:0,across:0,toward:0,unknown:0};
    item.answers.forEach((a,i)=>{
      if (c===item.sequence[i] && (a==='W'||a==='R')) totals[direction(item,i)||'unknown']++;
    });
    return totals;
  }
  function breakdown(item,c) {
    const t=counts(item,c);
    return t.away+' away · '+t.toward+' toward · '+t.across+' across · '+t.unknown+' unmarked';
  }
  return {trains,names,directions,version,rounds,codeFor,block,plan,packet,direction,counts,breakdown};
})();
if (typeof module !== 'undefined') module.exports = Patterns;
