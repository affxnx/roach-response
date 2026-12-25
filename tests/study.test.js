'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Study = require('../docs/study');
const P = require('../docs/protocol');
const Align = require('../docs/align');

const code = '1452-5YKMP';
const sequence = Study.plan(code);
const sample = {
  id:'test', date:0, code, protocol:'v2', sequence, complete:true, video:false, rate:48000,
  outcome:'Test complete', answers:[...'WSRBHTDAS-UW'], notes:'not for csv',
  lags:['early',null,1.25], sync:'timer'
};

test('each of the 1,296 V2 schedules has one of each condition per block', () => {
  const unique = new Set();
  for (let n=0; n<6**4; n++) {
    const prefix = [...n.toString(6).padStart(4,'0')].map(d => Number(d)+1).join('');
    const plan = Study.plan(prefix+'-ABCDE');
    for (let i=0; i<12; i+=3) assert.deepEqual(plan.slice(i,i+3).sort(),[0,1,2]);
    unique.add(plan.join(''));
  }
  assert.equal(unique.size,1296);
  assert.deepEqual(sequence,[0,1,2,1,2,0,2,0,1,0,2,1]);
  assert.deepEqual(Study.plan('1452-XYZ78'),sequence);
  assert.equal(Study.codeFor(()=>0),'1111-00000');
  assert.equal(Study.codeFor(()=>0.9999999999),'6666-ZZZZZ');
  for (const s of ['','0000-XXXXX','1123','1123-AAA/1','7177-ABCDE']) assert.throws(()=>Study.plan(s));
});

test('both waveforms use the original pulse positions, envelope and digital peak', () => {
  const original=P.makePacket();
  assert.deepEqual(P.makePacket(1800),original);
  assert.throws(()=>P.makePacket(9000));
  for(const hz of [1800,3000]) {
    const data=P.makePacket(hz);
    let peak=0;
    for (const v of data) peak=Math.max(peak,Math.abs(v));
    assert.ok(Math.abs(20*Math.log10(peak)+23)<0.02);
    for(let p=0; p<5; p++){
      const wave=data.slice(p*14400,p*14400+6720);
      assert.deepEqual(wave,data.slice(0,6720));
      const crossings=wave.slice(960,5760).reduce((n,v,i,s)=>n+Number(v>0 && s[i-1]<=0),0);
      assert.ok(Math.abs(crossings-hz/10)<=1);
      assert.ok(data.slice(p*14400+6720,(p+1)*14400).every(v=>v===0));
    }
  }
});

test('Web Audio schedules eight starts at the assigned times and leaves quiet rounds empty',()=>{
  const starts=[];
  const audio={
    createBuffer:(n,len,rate)=>({copyToChannel(data){
      assert.deepEqual([n,len,rate],[1,67200,48000]); this.sample=data[1001];
    }}),
    createBufferSource:()=>({connect(){},start(t){starts.push([t,this.buffer.sample]);}})
  };
  Study.schedule(audio,.25,sequence);
  assert.equal(starts.length,8);
  assert.deepEqual(starts,sequence.flatMap((c,i)=> c ?
    [[3.25+i*15,P.makePacket(c===1 ? 1800 : 3000)[1001]]] : []));
});

test('only new walking or running counts, uncertain rounds stay outside the denominator',()=>{
  const check = c => {
    const g=Study.summary(sample,c);
    return [g.moves,g.count,g.skipped,g.percent];
  };
  assert.deepEqual(check(0),[1,3,1,33]);
  assert.deepEqual(check(1),[1,3,1,33]);
  assert.deepEqual(check(2),[1,1,3,100]);
  assert.equal(Study.summary({...sample,answers:['B','-']},2).percent,null);
  assert.equal(Study.summary(sample,0).tally('T'),1);
  assert.equal(Study.summary(sample,0).tally('A'),1);
});

test('saved records retain assignments and separate notes from structured data',()=>{
  assert.ok(Study.isValid(sample));
  assert.equal(Study.isValid({...sample,code:'1542-23456'}),false);
  assert.equal(Study.isValid({...sample,answers:['M']}),false);
  const old={...sample,protocol:'v1',sequence:P.order,answers:['S','M','-'],lags:[]};
  assert.ok(Study.isValid(old));
  assert.equal(Study.report(old),P.report(old));
  const text=Study.report(sample);
  assert.match(text,/1452-5YKMP/);
  assert.match(text,/1=0–1 s, 3=1.25 s/);
  assert.match(text,/not for csv/);
  const csv=Study.csv([sample,old]);
  assert.ok(!csv.includes(sample.notes));
  const rows=csv.trim().split('\r\n').map(row=>row.split(','));
  assert.equal(rows.length,16);
  assert.ok(rows.every(r=>r.length===rows[0].length));
  assert.deepEqual(rows[3].slice(8,14),[code,'3000','yes','1','Run','1.25']);
  assert.deepEqual(rows[4].slice(10,13),['no','','Moving before']);
  assert.deepEqual(rows[13].slice(6,10),['tone','still','','1800']);
});

test('video matching recovers noisy tones, a missing packet and clock drift',()=>{
  const rate=12000;
  const audio=new Float32Array(rate*183);
  for(let i=0;i<audio.length;i++) audio[i]=.006*Math.sin(2*Math.PI*487*i/rate);
  sequence.forEach((c,i)=>{
    if(!c || i===4) return;
    const packet=P.makePacket(c===1?1800:3000);
    const at=Math.round(rate*(4.36+15.02*i));
    for(let j=0; j<packet.length; j+=4) audio[at+j/4]+=packet[j];
  });
  const result=Align.match(audio,rate,sequence);
  assert.equal(result.found,7);
  assert.equal(result.total,8);
  result.windows.forEach((v,i)=>assert.ok(Math.abs(v-(4.36+i*15.02))<.05));
  assert.equal(Align.match(audio,rate,Study.plan('6666-AAAAA')),null);
  assert.equal(Align.match(new Float32Array(rate*180),rate,sequence),null);
  assert.equal(Align.match(audio.slice(0,rate*60),rate,sequence),null);
});
