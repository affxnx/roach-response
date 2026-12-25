'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../docs/protocol');
const X = require('../docs/patterns');
const S = require('../docs/study');
const Align = require('../docs/align');
const sequence = X.plan('P1KAO00-GEZC');

test('all 120 five-condition blocks are unique and balanced',()=>{
  const unique = new Set();
  for(let i=0; i<120; i++) {
    const b=X.block(i);
    unique.add(b.join(''));
    assert.deepEqual(b.sort(),[0,1,2,3,4]);
  }
  assert.equal(unique.size,120);
  assert.throws(()=>X.block(-1));
  assert.throws(()=>X.block(120));
});

test('V2.1 codes reconstruct four complete blocks and reject typing errors',()=>{
  assert.equal(X.codeFor(()=>.456),'P1KAO00-GEZC');
  assert.deepEqual(sequence,[0,1,2,3,4,3,1,4,0,2,1,2,3,4,0,4,2,3,0,1]);
  for(const v of [0,.001,.456,.7,.9999999999]) {
    const code=X.codeFor(()=>v);
    const plan=X.plan(code);
    assert.equal(plan.length,20);
    for(let i=0;i<20;i+=5)assert.deepEqual(plan.slice(i,i+5).sort(),[0,1,2,3,4]);
    for (let i=1;i<code.length;i++) {
      const changed=code.slice(0,i)+(code[i]==='0'?'1':'0')+code.slice(i+1);
      assert.throws(()=>X.plan(changed));
    }
  }
  assert.throws(()=>X.plan('1452-5YKMP'));
  assert.throws(()=>S.plan('P1KAO00-GEZC'));
});

test('steady controls match V2 exactly and the two steps differ only in pitch order',()=>{
  assert.deepEqual(X.packet(1),P.makePacket(1800));
  assert.deepEqual(X.packet(2),P.makePacket(3000));
  assert.throws(()=>X.packet(0));
  assert.throws(()=>X.packet(5));
  const up=X.packet(3), down=X.packet(4);
  for (let i=0; i<5; i++) {
    const a=up.slice(14400*i,14400*i+6720);
    const j=4-i;
    assert.deepEqual(a,down.slice(14400*j,14400*j+6720));
    let crossings=0;
    for(let k=960;k<5760;k++) if(a[k]<=0 && a[k+1]>0)crossings++;
    assert.equal(crossings*10,1800+i*300);
  }
  for(const data of [up,down]) {
    assert.equal(data.length,67200);
    const peak=data.reduce((pk,v)=>Math.max(pk,Math.abs(v)),0);
    assert.ok(Math.abs(20*Math.log10(peak)+23)<.02);
    for(let i=0;i<5;i++) assert.ok(data.slice(14400*i+6720,14400*(i+1)).every(x=>x===0));
  }
  assert.throws(()=>P.makeTrain([1800,2100,2400,2700,3400]));
});

test('the 300 second extension has identical phase lengths and 16 scheduled packets',()=>{
  assert.equal(P.phaseAt(180),null);
  assert.deepEqual(P.phaseAt(180,20),{round:12,phase:'find',remaining:3,left:120});
  assert.equal(P.phaseAt(288,20).phase,'watch');
  assert.equal(P.phaseAt(299.9,20).round,19);
  assert.equal(P.phaseAt(300,20),null);
  const played=[];
  const audio={
    createBuffer:()=>({copyToChannel(data){this.values=data;}}),
    createBufferSource:()=>({connect(){},start(t){played.push({t,data:this.buffer.values});}})
  };
  S.schedule(audio,.25,sequence);
  assert.equal(played.length,16);
  let j=0;
  sequence.forEach((c,i)=>{
    if(!c) return;
    assert.equal(played[j].t,i*15+3.25);
    assert.deepEqual(played[j++].data,X.packet(c));
  });
});

test('direction belongs only to walking starts and is kept separate from missing information',()=>{
  const sample={id:'one',date:12345,notes:'private',outcome:'Test complete',protocol:'v2.1',
    code:'P1KAO00-GEZC',sequence,complete:true,answers:sequence.map(c=>c===3?'W':'S'),
    directions:sequence.map(c=>c===3?'away':'toward')};
  sample.directions[sequence.indexOf(3)]='';
  assert.ok(S.isValid(sample));
  assert.equal(S.isValid({...sample,sequence:sequence.slice(0,12)}),false);
  assert.equal(X.direction(sample,sequence.indexOf(0)),'');
  assert.deepEqual(X.counts(sample,3),{away:3,across:0,toward:0,unknown:1});
  const csv=S.csv([sample]);
  const rows=csv.trim().split('\r\n').map(line=>line.split(','));
  assert.equal(rows.length,21);
  assert.ok(rows.every(row=>row.length===rows[0].length));
  assert.equal(rows.filter(row=>row.at(-1)==='away').length,3);
  const rising=rows.find(row=>row[18]==='rising');
  assert.equal(rising[9],'');
  assert.equal(rising[19],'1800 2100 2400 2700 3000');
  assert.ok(!csv.includes('private'));
  assert.match(S.report(sample),/20\/20 rounds/);
  assert.match(S.report(sample),/3 away/);
});

test('automatic review identifies pitch order and interpolates a missing packet',()=>{
  const rate=12000;
  const samples=new Float32Array(rate*305);
  const skip=sequence.indexOf(3);
  sequence.forEach((c,i)=>{
    if(!c||i===skip)return;
    const packet=X.packet(c);
    const start=Math.round(rate*(6.22+15.01*i));
    for(let j=0;j<packet.length;j+=4)samples[start+j/4]=packet[j];
  });
  const match=Align.match(samples,rate,sequence);
  assert.equal(match.found,15);
  assert.equal(match.total,16);
  match.windows.forEach((t,i)=>{
    assert.ok(Math.abs(t-(6.22+15.01*i))<0.05);
    assert.equal(match.measured[i],!!sequence[i] && i!==skip);
  });
  const wrong=sequence.map(c=>c===3?4:c===4?3:c);
  assert.equal(Align.match(samples,rate,wrong),null);
});
