'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{topics,bank,scenes}=require('../english-bank.js'),{streak,metrics,checkReply,plan,initial,choose}=require('../english.js'),{merge}=require('../profile-merge.js');
const day='2026-12-16',date=n=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10);
test('English bank has unique keys, valid choices, twelve full topics and stable answer indices',()=>{
 assert.equal(topics.length,12);assert.equal(new Set(bank.map(q=>q.id)).size,bank.length);
 for(const q of bank){
  assert.equal(new Set(q.options).size,q.options.length,q.id);
  assert.ok(q.prompt&&q.options.every(Boolean)&&q.why);
  if(/^[tg]/.test(q.id))assert.equal(q.prompt.split('___').length,2,q.id);
 }
 for(let i=0;i<12;i++)assert.equal(bank.filter(q=>q.topic===i).length,10);
});
test('unlimited streak tolerates one missed day and resets after two full missed days',()=>{
 const log=Object.fromEntries(Array.from({length:1507},(_,i)=>[date(i),true]));
 assert.equal(streak({},day),0);assert.equal(streak(log,date(100)),101);
 assert.equal(streak(log,date(1506)),1507);
 assert.equal(streak(log,date(1508)),1507);
 assert.equal(streak(log,date(1509)),0);
 log[date(1509)]=true;assert.equal(streak(log,date(1509)),1);
 log[date(1511)]=true;assert.equal(streak(log,date(1511)),2);
});
test('course plan adapts to placement, freezes overdue units and covers all topics before repetition',()=>{
 const w=initial(day);w.level='A1';assert.equal(plan(w,day),0);
 w.level='B2';assert.equal(topics[plan(w,day)][1],'B2');
 w.lesson={day,topic:5};assert.equal(plan(w,date(120)),5);
 delete w.lesson;
 for(let i=0;i<12;i++){const next=plan(w,date(i));w.completed[date(i)]=next;assert.equal(plan(w,date(i)),next)}
 assert.equal(new Set(Object.values(w.completed)).size,12);
});
test('conversation, exam errors and placement feed later tests without duplicates',()=>{
 const w=initial(day);w.dialogues.a={id:'c1-1',at:1};w.attempts.a={at:2,ids:['g5'],answers:{0:2}};
 assert.deepEqual(metrics(w).missed,['g5']);
 for(const n of [6,20,80]){
  const items=choose(w,'exam',null,n);
  assert.equal(new Set(items).size,n);
  assert.ok(items.includes('xc1-1'));assert.ok(items.every(id=>id.startsWith('x')));assert.ok(items.some(id=>id.startsWith('xr')));
 }
 for(const id of choose(w,'level'))assert.ok(bank.find(q=>q.id===id));
 assert.equal(choose(w,'lesson',1).length,5);
});
test('coach distinguishes grammar, case, punctuation, model alternatives and unknown replies',()=>{
 const turn=scenes[0][2][0];
 assert.equal(checkReply('I have an appointment.',turn),'correct');
 assert.equal(checkReply('I have an appointment',turn),'punctuation');
 assert.equal(checkReply('i have an appointment.',turn),'capital');
 assert.equal(checkReply('I has an appointment.',turn),'grammar');
 assert.equal(checkReply('I have a booking.',turn),'alternative');
});
test('English drafts and Day changes merge independently. One account cannot mix quiz questions from two concurrent exams',()=>{
 const base={english:initial(day),tasks:[{t:'Day'}]},a=structuredClone(base),b=structuredClone(base);
 a.english.tasks.push({id:'en',t:'English'});b.tasks.push({id:'day',t:'Day 2'});
 const m=merge(base,a,b);
 assert.deepEqual(m.conflicts,[]);assert.deepEqual(m.merged.tasks,b.tasks);assert.deepEqual(m.merged.english.tasks,a.english.tasks);
 a.english.run={ids:['g0'],answers:{0:1}};b.english.run={ids:['g2'],answers:{0:3}};
 const r=merge(base,a,b);assert.ok(r.conflicts.includes('english.run'));assert.deepEqual(r.merged.english.run,b.english.run);
});
test('Dedicated exams, Turkish PDF, score and target durations',()=>{
 const e=require('../english-exams.js');
 assert.equal(new Set([...bank,...e.bank].map(q=>q.prompt)).size,new Set(bank.map(q=>q.prompt)).size+e.bank.length);
 for(const q of e.bank){assert.equal(new Set(q.options).size,5);assert.ok(q.why)}
 const r={ids:e.bank.slice(0,80).map(q=>q.id),answers:Object.fromEntries(Array.from({length:76},(_,i)=>[i,i<60?0:2])),order:e.bank.map(()=>[3,1,0,2,4]),target:'YDT',code:'TEST'};
 assert.deepEqual(e.score(r),{right:60,blank:4,wrong:16,net:56,points:null});
 assert.equal(e.minutes('YDT',80),120);
 for(const target of ['YDS','YÖKDİL']){
  r.target=target;assert.equal(e.minutes(target,80),180);assert.equal(e.score(r).points,75);
  const pdf=e.pdf(r);assert.ok(pdf.startsWith('%PDF-1.4'));assert.equal(pdf.slice(Number(pdf.split('startxref\n')[1].split('\n')[0]),Number(pdf.split('startxref\n')[1].split('\n')[0])+4),'xref');
 }
});
