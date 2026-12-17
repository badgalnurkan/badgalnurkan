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
const study=require('../english-study.js'),exam=require('../english-exams.js');
test('placement offers only one round of simpler questions for unknown, wrong and blank hard items',()=>{
 const ids=choose(initial(day),'level'),answers=Object.fromEntries(ids.map((id,i)=>[i,0]));
 const r={kind:'level',ids,answers};
 assert.deepEqual(study.followUp(r),[]);
 answers[15]=-1;delete answers[17];answers[19]=3;
 const extras=study.followUp(r);
 assert.deepEqual(extras,['bt8-6','bt10-6','bg20']);
 assert.ok(extras.every(id=>study.followUpBank.find(q=>q.id===id).options.length===3));
 const retry={...r,baseCount:20,ids:ids.concat(extras)};
 assert.deepEqual(study.followUp(retry),[]);
 assert.equal(study.level({...retry,answers:{}}),'A1');
 assert.equal(study.level(r),'B2');
 assert.equal(choose(initial(day),'level').length,20);
});
test('unknown is unpenalised, counted as a blank and retained after later success',()=>{
 const w=initial(day),ids=['xr0','xr1','xr2','xr3'];
 w.attempts.a={at:1,ids,answers:{0:-1,1:0,2:4},target:'YDT'};
 w.attempts.b={at:2,ids,answers:{0:-1,1:0,2:0,3:0}};
 w.attempts.c={at:3,ids,answers:{0:0,1:0,2:0,3:0}};
 assert.deepEqual(exam.score(w.attempts.a),{right:1,blank:2,wrong:1,net:0.75,points:null});
 assert.deepEqual(study.unknowns(w).map(x=>x.count),[2,1]);
 assert.deepEqual(metrics(w).missed,[]);
});
test('attendance ignores future and uncompleted days, counts goals and long gaps',()=>{
 const log={};for(const i of [0,1,3,6,7,8,17])log[date(i)]=true;
 assert.deepEqual(study.insights(log,date(9),3),{active:6,window:10,absent:3,current:3,best:3,lost:1,reached:2,goal:3});
 assert.equal(study.insights(log,date(11),3).lost,2);
 assert.equal(study.insights({},day).absent,0);
});
test('14 daily settings stay distinct and legacy replies keep their original topics',()=>{
 assert.equal(new Set(Array.from({length:14},(_,i)=>study.sceneFor(date(i)))).size,14);
 assert.equal(scenes[0][1],'Hospital');
 for(const scene of scenes)for(const turn of scene[2])assert.equal(checkReply(turn[2],turn),'correct');
});
test('countdowns use Istanbul wall time, wake from suspension and stop at zero',()=>{
 const target=study.instant(['2026-12-19','e-YDS']);
 assert.equal(target,Date.parse('2026-12-19T10:45:00Z'));
 assert.deepEqual(study.remaining(target,target-90061000),[1,1,1,1]);
 assert.deepEqual(study.remaining(target,target+1),[0,0,0,0]);
 assert.equal(study.instant(['2026-12-19','e-YDS'],'14:15'),target+1800000);
});
test('Word 97 worksheets are binary and PDF worksheets share the saved option order',()=>{
 const word=require('../english-word.js');
 for(let topic=0;topic<12;topic++){
  const ids=choose(initial(day),'sheet',topic),order=ids.map(()=>[1,2,3,4,0]);
  const run={topic,ids,order},fields=study.worksheetFields(run);
  const doc=Buffer.from(word(fields));
  assert.equal(doc.subarray(0,8).toString('hex'),'d0cf11e0a1b11ae1');
  for(const x of fields)assert.ok(doc.includes(Buffer.from(x,'utf16le')));
  assert.equal(fields.length,1+6*12);
  assert.equal(doc.includes(Buffer.from('ANSWER KEY','utf16le')),false);
  const key=exam.pdf(run,bank,topics[topic][0],true);
  ids.forEach((id,i)=>{
   const q=require('../english-bank.js').practiceQuestion(id);
   assert.ok(key.includes(Buffer.from((i+1)+'.   E)  '+q.options[0]).toString('hex')));
  });
  const pdf=exam.pdf(run,bank,topics[topic][0]);
  assert.ok(pdf.startsWith('%PDF-1.4'));
  assert.ok(pdf.includes(Buffer.from('E) '+require('../english-bank.js').practiceQuestion(ids[0]).options[0]).toString('hex')));
 }
});

test('every coach response has a distinct transfer question in the mock exam',()=>{
 const w=initial(day);
 scenes.forEach((scene,i)=>scene[2].forEach((turn,j)=>{
  const id='c'+i+'-'+j;
  w.dialogues={a:{id,at:1}};
  assert.ok(choose(w,'exam',null,6).includes('x'+id));
  assert.notEqual(exam.bank.find(q=>q.id==='x'+id).prompt,turn[0]);
 }));
});

test('daily question changes on every Istanbul date independently of an unfinished lesson',()=>{
 const {dailyQuestion}=require('../english.js');
 const w=initial(day);w.lesson={day,topic:7,started:true};
 const cycle=new Set();
 for(let i=0;i<800;i++){
  const q=dailyQuestion(date(i));assert.notEqual(q.topic,dailyQuestion(date(i+1)).topic);
  if(i<12)cycle.add(q.topic);
  w.daily[date(i)]={topic:q.topic,id:q.id,choice:-1};
  assert.equal(plan(w,date(i)),7);
 }
 assert.equal(cycle.size,12);
});
test('all 600 worksheet editions have distinct prompts and fit Word and PDF templates',()=>{
 const {practiceQuestion}=require('../english-bank.js'),word=require('../english-word.js');
 const {nextForm}=require('../english.js'),seen=new Set();
 for(let topic=0;topic<12;topic++){
  const w=initial(day);
  for(let form=1;form<=50;form++){
   assert.equal(nextForm(w,'sheet',topic),form);
   const ids=choose(w,'sheet',topic),order=ids.map(()=>[3,1,0,4,2]);
   for(const id of ids){
    const q=practiceQuestion(id);
    assert.equal(q.topic,topic);assert.equal(new Set(q.options).size,5);
    assert.ok(!seen.has(q.prompt));seen.add(q.prompt);
   }
   assert.equal(ids.length,12);
   assert.equal(new Set(ids.map(id=>practiceQuestion(id).task)).size,12);
   const run={ids,form,topic,order,at:form,kind:'sheet'};
   w.attempts[form]=run;
   assert.ok(word(study.worksheetFields(run)).length>0);
   assert.ok(exam.pdf(run,bank,topics[topic][0]).startsWith('%PDF'));
  }
  assert.equal(nextForm(w,'sheet',topic),1);
 }
 assert.equal(seen.size,7200);
});
test('fifty exam forms per size, target and coach recall with printable answers',()=>{
 const {practiceQuestion}=require('../english-bank.js');
 for(const target of [''])for(const n of [6,20,80]){
  const w=initial(day),forms=new Set();w.target=target;w.dialogues.a={id:'c1-1',at:1};
  for(let form=1;form<=50;form++){
   const ids=choose(w,'exam',null,n),order=ids.map(()=>[0,1,2,3,4]);
   assert.equal(new Set(ids).size,n);assert.equal(ids.includes('xc1-1'),form===1);
   const newIds=ids.filter(id=>id.startsWith('xf'));
   assert.ok(newIds.length>0);forms.add(newIds.sort().join(','));
   for(const id of newIds)assert.equal(new Set(practiceQuestion(id).options).size,5);
   const run={ids,order,answers:{},code:'TEST',at:form,form,target};w.attempts[form]=run;
   if(form===50)assert.ok(exam.pdf(run).startsWith('%PDF'));
  }
  assert.equal(forms.size,50);
 }
});

const papers=require('../english-papers.js');
test('original YDT, YDS and YÖKDİL papers respect subject, section counts and saved IDs',()=>{
 for(const [target,field] of [['YDT'],['YDS'],...Object.keys(papers.fields).map(f=>['YÖKDİL',f])]){
  for(const n of [6,20,80]){
   const w={...initial(day),target,field},forms=new Set();
   let previous=new Set(papers.select(target,field,50,n).map(id=>papers.question(id).prompt));
   for(let form=1;form<=50;form++){
    const ids=choose(w,'exam',null,n);
    assert.deepEqual(ids,choose(w,'paper',null,n));
    const prompts=new Set(),counts={};
    assert.equal(ids.length,n);
    for(const id of ids){
     const q=papers.question(id);
     assert.equal(q.domain,field||target);
     assert.equal(new Set(q.options).size,5,id);
     assert.ok(q.options.every(x=>x&&typeof x==='string')&&q.why);
     prompts.add(q.prompt);
     counts[q.name]=(counts[q.name]||0)+1;
    }
    assert.equal(prompts.size,n);
    assert.ok([...prompts].every(prompt=>!previous.has(prompt)),target+' '+n+' '+form);
    previous=prompts;
    forms.add([...prompts].sort().join('|'));
    if(n===80)assert.deepEqual(counts,papers.plans[target]);
    const run={code:'SAVED',ids,target,field,form,at:form,answers:{},order:ids.map(()=>[3,2,4,0,1])};
    w.attempts[form]=run;
    if(form===1){
     const original=exam.pdf(run);
     assert.ok(original.startsWith('%PDF'));
     assert.equal(exam.pdf(JSON.parse(JSON.stringify(run))),original);
     assert.equal(metrics(w).missed.length,n);
    }
   }
   assert.equal(forms.size,50);
  }
 }
 assert.throws(()=>papers.select('YÖKDİL',null,1,80));
});
test('legacy five-question worksheets and saved answer order survive the change',()=>{
 const word=require('../english-word.js');
 const ids=Array.from({length:5},(_,i)=>'ws7-19-'+i);
 const run={topic:7,ids,order:ids.map((_,i)=>[0,1,2,3,4].map(j=>(j+5-i)%5))};
 const fields=study.worksheetFields(run);
 assert.equal(fields.length,31);
 assert.ok(word(fields).length>0);
 const key=exam.pdf(run,bank,'Archived',true);
 for(let i=0;i<5;i++)assert.ok(key.includes(Buffer.from((i+1)+'.   '+'ABCDE'[i]+')  ').toString('hex')));
});
test('the contrast item requires a preposition rather than a reduced clause',()=>{
 const q=require('../english-papers.js').question('xp1-0-8');
 assert.match(q.prompt,/^___ the differences between their methods,/);
 assert.deepEqual(q.options,['Despite','Although','Because','Even if','Whereas']);
});
test('short papers have distinct stems across sizes and all fifty forms, with stable shuffled keys',()=>{
 const {practiceQuestion}=require('../english-bank.js');
 const lookup=id=>papers.question(id)||practiceQuestion(id)||exam.bank.find(q=>q.id===id);
 const norm=s=>s.toLowerCase().replace(/[\s.,?!’'":;]+/gu,' ').trim();
 const sheets=new Set();
 for(let t=0;t<12;t++)for(let f=1;f<=50;f++)for(const id of choose(initial(day),'sheet',t,null,f)){
  const q=practiceQuestion(id);
  assert.ok(q.prompt.startsWith(topics[t][0]+' / '));
  sheets.add(norm(q.prompt));
 }
 assert.equal(sheets.size,7200);
 const unique=new Set();
 for(const [target,field] of [[''],['YDT'],['YDS'],...Object.keys(papers.fields).map(f=>['YÖKDİL',f])]){
  const w={...initial(day),target,field};
  const full=new Set();
  for(let f=1;f<=50;f++)for(const id of choose(w,'exam',null,80,f))full.add(norm(lookup(id).prompt));
  for(const size of [6,20])for(let f=1;f<=50;f++){
   const ids=choose(w,'exam',null,size,f);
   const order=ids.map((_,i)=>Array.from({length:5},(_,k)=>(i+f+k)%5));
   const answers={};
   ids.forEach((id,i)=>{
    const q=lookup(id),s=norm(q.prompt);
    assert.equal(new Set(q.options.map(norm)).size,5,id);
    assert.ok(q.why&&!/undefined|[@$%&]/.test(q.prompt),id);
    assert.ok(!full.has(s)&&!sheets.has(s)&&!unique.has(s),id+' '+s);
    unique.add(s);
    const shown=order[i].map(j=>q.options[j]);
    answers[i]=order[i][shown.indexOf(q.options[0])];
    if(q.name==='Cloze'&&(!target||target==='YDT'))assert.equal(q.prompt.split('___').length,2);
   });
   const run={target,field,code:'PRACTICE',ids,order,answers};
   assert.equal(exam.score(run).right,size);
   assert.ok(exam.pdf(run).startsWith('%PDF'));
  }
 }
 assert.equal(unique.size,7800);
});
test('coach transfers are not reinserted into a second paper',()=>{
 const w=initial(day);
 w.dialogues.first={id:'c1-1',at:1};w.dialogues.second={id:'c2-2',at:2};
 const ids=choose(w,'exam',null,6);
 assert.ok(ids.includes('xc2-2'));
 w.attempts.a={at:4,ids,answers:{},code:'SAVED'};
 const mini=choose(w,'exam',null,20);
 assert.ok(!mini.includes('xc2-2')&&mini.includes('xc1-1'));
});
