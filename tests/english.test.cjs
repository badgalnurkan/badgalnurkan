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
test('Speaking coach listen plays directly, recovers after cancel and explains playback errors',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const src=fs.readFileSync(path.join(__dirname,'..','english.js'),'utf8');
 const css=fs.readFileSync(path.join(__dirname,'..','english.css'),'utf8');
 const body=src.match(/function speakCoach\(\)\{[\s\S]*?\n\}/)?.[0];
 assert.ok(body,'speakCoach source');
 assert.match(body,/const busy=.*synth\.speaking.*synth\.pending/);
 assert.match(body,/if\(busy\)\{[\s\S]*?synth\.cancel\(\)[\s\S]*?setTimeout\(start,150\)/);
 assert.ok(!/synth\.cancel\(\);synth\.speak/.test(body));
 assert.match(body,/utterance\.lang='en-GB'/);
 assert.match(body,/utterance\.onerror/);
 assert.ok(body.includes('Audio playback could not start on this device.'));
 assert.ok(body.includes('This browser does not support audio playback.'));
 assert.match(src,/function coach\(w\)\{[\s\S]*?button\('listen',lang\('Dinle','Listen'\)\)/);
 assert.ok(!src.includes("speechSynthesis?button('listen'"));
 assert.match(src,/function stopSpeech\(\)\{[\s\S]*?synth\.cancel\(\)/);
 assert.match(src,/function pause\(\)\{\s*stopSpeech\(\);/);
 assert.match(src,/function go\(key,value=0\)\{[\s\S]*?stopSpeech\(\);/);
 assert.match(css,/#iye-coach \[data-en="listen"\]\{inline-size:6\.75rem/);
 assert.match(css,/#iye-coach \[data-en="listen"\]\.is-speaking/);
 assert.match(body,/voiceschanged/);
 assert.match(body,/utterance\.lang=String\(voice\.lang/);
 assert.match(src,/function primeSpeechVoices\(\)/);
 assert.match(src,/function coach\(w\)\{\s*primeSpeechVoices\(\);/);
});
test('YÖKDİL field labels stay on the YÖKDİL target only',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const src=fs.readFileSync(path.join(__dirname,'..','english.js'),'utf8');
 assert.match(src,/function paperName\(r\)\{return \[r\.target\|\|'Main Approach',r\.target==='YÖKDİL'\?fieldName\(r\.field\):''\]/);
 assert.match(src,/papers\.sectionsFor\(w\.target,w\.target==='YÖKDİL'\?w\.field:null\)/);
});
test('English report questions can be deleted and lesson journals delete permanently',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const src=fs.readFileSync(path.join(__dirname,'..','english.js'),'utf8');
 assert.match(src,/data-en="review-delete"/);
 assert.match(src,/case 'review-delete':/);
 assert.match(src,/data-en="review-entry-delete"/);
 assert.match(src,/case 'review-entry-delete':/);
 assert.match(src,/function lessonAlive\(w,key,r\)/);
 assert.match(src,/w\.deletedLessons/);
 assert.match(src,/button\('journal-delete',lang\('Kalıcı sil','Delete permanently'\),key,'g s d'\)/);
 assert.match(src,/function pruneDeletedLessons\(w\)/);
});
test('Badgal assistant is local, versioned and daily-limited',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const src=fs.readFileSync(path.join(__dirname,'..','english.js'),'utf8');
 assert.match(src,/const BADGAL_LIMIT=25;/);
 assert.ok(src.includes('Badgal <small>v1.0.0</small>'));
 assert.match(src,/function badgalChecks\(w\)/);
 assert.match(src,/badgalUsage\(w\)/);
 assert.match(src,/data-en="badgal-ask"/);
 assert.match(src,/case 'badgal-ask':/);
 assert.match(src,/function badgalCallAI\(w,query\)/);
 assert.match(src,/SUPABASE_URL.*functions\/v1\/ai-assistant/);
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
 const allPrompts=new Set();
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
     assert.equal(new Set(q.options.map(x=>x.trim().toLowerCase())).size,5,id);
     assert.ok(q.options.every(x=>x&&typeof x==='string'&&x===x.trim())&&q.why);
     assert.doesNotMatch(q.prompt+' '+q.options.join(' ')+' '+q.why,/[@$%&]|\bundefined\b|\bNaN\b/,id);
     prompts.add(q.prompt);
     counts[q.name]=(counts[q.name]||0)+1;
     if(n===80){assert.ok(!allPrompts.has(q.prompt),'duplicate prompt '+id);allPrompts.add(q.prompt)}
    }
    assert.equal(prompts.size,n);
    assert.ok([...prompts].every(prompt=>!previous.has(prompt)),target+' '+n+' '+form);
    previous=prompts;
    forms.add([...prompts].sort().join('|'));
    if(n===80)assert.deepEqual(counts,papers.plans[target]);
    assert.deepEqual(papers.sectionsFor(target,field,ids).flatMap(s=>Array(s.count).fill(s.name)),ids.map(id=>papers.question(id).name));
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
 assert.equal(allPrompts.size,20000);
 assert.throws(()=>papers.select('YÖKDİL',null,1,80));
});
test('original papers follow ÖSYM section order, labels and YÖKDİL fields',()=>{
 const expected={
  YDT:{Vocabulary:5,Grammar:10,Cloze:5,Completion:8,Reading:15,Dialogue:5,Restatement:5,Situation:5,Paragraph:5,EnglishToTurkish:6,TurkishToEnglish:6,Coherence:5},
  YDS:{Vocabulary:6,Grammar:10,Cloze:10,Completion:10,EnglishToTurkish:3,TurkishToEnglish:3,Reading:20,Dialogue:5,Restatement:4,Paragraph:4,Coherence:5},
  'YÖKDİL':{Vocabulary:6,Grammar:14,Cloze:10,Completion:11,EnglishToTurkish:6,TurkishToEnglish:6,Paragraph:6,Coherence:6,Reading:15}
 };
 assert.deepEqual(papers.plans,expected);
 for(const plan of Object.values(expected))assert.equal(Object.values(plan).reduce((a,b)=>a+b,0),80);
 assert.deepEqual(Object.keys(papers.fields),['science','health','social']);
 for(const [target,field] of [['YDT'],['YDS'],...Object.keys(papers.fields).map(f=>['YÖKDİL',f])]){
  const sections=papers.sectionsFor(target,field);
  assert.deepEqual(sections.map(s=>[s.name,s.count]),Object.entries(expected[target]));
  let next=1;
  for(const s of sections){
   assert.equal(s.start,next);assert.equal(s.end,next+s.count-1);next=s.end+1;
   assert.equal(s.count,s.end-s.start+1);
   assert.equal(s.label,papers.types[s.name]);
   assert.ok(Array.isArray(s.label)&&s.label.every(Boolean));
   assert.equal(s.field,target==='YÖKDİL'?field:null);
   for(let page=s.start;page<=s.end;page++)assert.deepEqual(papers.sectionAt(target,field,page-1),[s.name,page-s.start]);
  }
  assert.equal(next,81);
 }
 assert.deepEqual(papers.sectionsFor('YÖKDİL',null),[]);
 assert.deepEqual(papers.sectionsFor('YÖKDİL','law'),[]);
 assert.deepEqual(papers.sectionsFor('XYZ',null),[]);
 assert.equal(papers.sectionAt('YÖKDİL',null,0),null);
 assert.equal(papers.sectionAt('YÖKDİL','law',0),null);
 assert.equal(papers.sectionAt('BAD',null,0),null);
 assert.equal(papers.sectionAt('YDS',null,-1),null);
 assert.equal(papers.sectionAt('YDS',null,1.5),null);
 assert.equal(papers.sectionAt('YDS',null,80),null);
 assert.deepEqual(papers.sectionAt('YDS',null,0),['Vocabulary',0]);
});
test('YÖKDİL papers use the selected field across sections and PDFs',()=>{
 const markers={
  science:/soil chemistry|water vapour|stellar imaging|telescope/,
  health:/hospital scheduling|sleep patterns|health statistics|participants described their own sleep/,
  social:/voting behaviour|council meeting|social geography|housing became less/
 };
 const pdfHex=s=>[...s.replace(/[–—]/g,'-').replace(/[“”]/g,'"').replace(/[’]/g,"'")].map(c=>{const i='ĞğİıŞş'.indexOf(c);return (i>=0?128+i:c.charCodeAt(0)).toString(16).padStart(2,'0')}).join('');
 for(const field of Object.keys(papers.fields)){
  const ids=papers.select('YÖKDİL',field,1,80);
  assert.ok(ids.every(id=>id.startsWith('xp'+['YDT','YDS',...Object.keys(papers.fields)].indexOf(field)+'-')));
  const first=papers.question(ids[0]);
  assert.equal(first.name,'Vocabulary');assert.equal(first.domain,field);
  assert.match(first.prompt,markers[field]);
  const all=ids.map(id=>papers.question(id).prompt).join('\n');
  for(const other of Object.keys(markers).filter(f=>f!==field))assert.doesNotMatch(all,markers[other]);
  const run={ids,target:'YÖKDİL',field,code:'FIELD',order:ids.map(()=>[0,1,2,3,4]),answers:{}};
  const pdf=exam.pdf(run),key=exam.pdf(run,exam.bank,undefined,true);
  const label=papers.fields[field][0]+' / '+papers.fields[field][1];
  assert.ok(pdf.includes(pdfHex(label)));
  assert.ok(key.includes(pdfHex(label)));
  assert.match(key,/startxref/);
 }
});
test('dialogue and situation items in one paper never share a response set',()=>{
 for(const [target,field] of [['YDT'],['YDS'],...Object.keys(papers.fields).map(f=>['YÖKDİL',f])]){
  for(let form=1;form<=50;form++){
   const ids=papers.select(target,field,form,80),sets=new Map();
   for(const id of ids){
    const q=papers.question(id);
    if(q.name!=='Dialogue'&&q.name!=='Situation')continue;
    const key=q.options.map(x=>x.toLowerCase().trim()).sort().join('|');
    assert.ok(!sets.has(key),target+' form '+form+' '+id+' repeats '+sets.get(key));
    sets.set(key,id);
   }
   const expected=(papers.plans[target].Dialogue||0)+(papers.plans[target].Situation||0);
   assert.equal(sets.size,expected,target+' form '+form);
  }
 }
});
test('exam and key PDFs label every ÖSYM section before its questions',()=>{
 const pdfHex=s=>[...s.replace(/[–—]/g,'-').replace(/[“”]/g,'"').replace(/[’]/g,"'")].map(c=>{const i='ĞğİıŞş'.indexOf(c);return (i>=0?128+i:c.charCodeAt(0)).toString(16).padStart(2,'0')}).join('');
 for(const [target,field] of [['YDT'],['YDS'],['YÖKDİL','health']]){
  const ids=papers.select(target,field,1,80);
  const run={ids,target,field,code:'SECT',order:ids.map(()=>[3,2,4,0,1]),answers:{}};
  const pdf=exam.pdf(run),key=exam.pdf(run,exam.bank,undefined,true);
  assert.ok(!pdf.includes(pdfHex('Fen Bilimleri')));
  for(const s of papers.sectionsFor(target,field)){
   const header=pdfHex(s.start+'-'+s.end+'  '+s.label[0]+' / '+s.label[1]);
   assert.ok(pdf.includes(header),'paper '+target+' '+s.name);
   assert.ok(key.includes(header),'key '+target+' '+s.name);
  }
  const last=papers.sectionsFor(target,field).at(-1);
  assert.ok(pdf.indexOf(pdfHex(last.start+'-'+last.end+'  '+last.label[0]+' / '+last.label[1]))>pdf.indexOf(pdfHex('1-'+papers.sectionsFor(target,field)[0].end+'  '+papers.sectionsFor(target,field)[0].label[0]+' / '+papers.sectionsFor(target,field)[0].label[1])));
 }
});
test('worksheets use base-form prompts, singular tags and agreeing plural contrasts',()=>{
 const {practiceQuestion}=require('../english-bank.js');
 const baseVerbs=new Set(['start','open','take','live','play','write','read','carry','make','go','see','meet','send','lose','break','teach','study','run','work','train','wait','sleep','travel','cook','paint','finish','build','leave']);
 const singularNeg=new Set(["doesn't","isn't","hasn't","didn't","won't","hadn't","wasn't"]);
 const pluralOnly=new Set(["don't","aren't","haven't","weren't"]);
 const pluralNeg=new Set(['do not','are not','have not','did not','will not','had not','were not']);
 const tasks=new Set(),prompts=new Set();
 for(let topic=0;topic<12;topic++)for(let form=0;form<50;form++)for(let slot=0;slot<12;slot++){
  const id='w2-'+topic+'-'+form+'-'+slot,q=practiceQuestion(id);
  assert.ok(q&&q.options.length===5,id);
  assert.equal(new Set(q.options.map(x=>x.trim().toLowerCase())).size,5,id);
  assert.ok(q.options.every(x=>typeof x==='string'&&x.trim()===x&&x&&!/[@$%&]|\bundefined\b|\bNaN\b/.test(x)),id);
  assert.doesNotMatch(q.prompt,/Just now|[@$%&]|\bundefined\b|\bNaN\b/,id);
  assert.ok(!prompts.has(q.prompt),id);prompts.add(q.prompt);
  tasks.add(q.task);
  if(q.task===3)assert.ok(q.options.every(x=>!/^(do|does|did) /.test(x)),id);
  if(q.task===4){
   const m=/Choose the correct form of the verb in brackets\. \S+ \[([a-z]+)\] /.exec(q.prompt);
   assert.ok(m,id+' '+q.prompt);
   assert.ok(baseVerbs.has(m[1]),id+' '+m[1]);
  }
  if(q.task===5){
   const m=/, ___ (he|she)\?$/.exec(q.prompt);
   assert.ok(m,id+' '+q.prompt);
   assert.ok(q.options.every(o=>o.endsWith("n't")),id);
   assert.ok(q.options.every(o=>!pluralOnly.has(o)),id);
   assert.ok(singularNeg.has(q.options[0]),id+' '+q.options[0]);
   assert.equal(q.why,'Use the negative auxiliary for '+m[1]+'.');
  }
  if(q.task===10){
   assert.ok(pluralNeg.has(q.options[0]),id+' '+q.options[0]);
   assert.ok(q.options.every(o=>o.endsWith(' not')),id);
   assert.ok(q.options.every(o=>!['does not','is not','has not','was not'].includes(o)),id);
  }
  if(q.task===12){
   assert.ok(q.options.every(o=>/^(Do|Are|Have|Did|Will|Had|Were) they$/.test(o)),id);
   assert.equal(q.options[0].split(' ')[0],({0:'Do',1:'Are',2:'Did',3:'Were',4:'Have',5:'Will',6:'Had',7:'Have',8:'Will',9:'Will',10:'Had',11:'Will'})[topic],id);
  }
 }
 assert.equal(prompts.size,7200);assert.equal(tasks.size,16);
 for(let topic=0;topic<12;topic++)for(let form=0;form<50;form++)for(let slot=0;slot<5;slot++)for(const prefix of ['ws','xf']){
  const q=practiceQuestion(prefix+topic+'-'+form+'-'+slot);
  if(prefix==='xf'&&slot>=2){assert.equal(q,undefined);continue}
  assert.ok(q);assert.doesNotMatch(q.prompt,/Just now/);
  assert.equal(new Set(q.options.map(x=>x.trim().toLowerCase())).size,5,prefix+topic+'-'+form+'-'+slot);
 }
});
test('phone printing keeps a white worksheet mounted until print closes',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const src=fs.readFileSync(path.join(__dirname,'..','english.js'),'utf8');
 const css=fs.readFileSync(path.join(__dirname,'..','english.css'),'utf8');
 const body=src.match(/function printSheet\(run\)\{[\s\S]*?\n\}/)?.[0];
 assert.ok(body&&body.includes("window.addEventListener('afterprint',cleanup)"));
 assert.ok(!/finally\{target\.remove\(\)\}/.test(body));
 const classes=new Set(),children=[],docListeners=new Map(),winListeners=new Map();
 const document={
  body:{
   classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)},
   append:node=>children.push(node),
   querySelectorAll:()=>[]
  },
  createElement:tag=>({tagName:tag,id:'',attrs:{},innerHTML:'',setAttribute(k,v){this.attrs[k]=v},remove(){const i=children.indexOf(this);if(i>=0)children.splice(i,1)}}),
  addEventListener:(type,fn)=>docListeners.set(type,fn),
  removeEventListener:(type,fn)=>{if(docListeners.get(type)===fn)docListeners.delete(type)}
 };
 let prints=0,blocked=false,timer=null,delay=0;
 const window={
  print:()=>{prints++;if(blocked)throw new Error('print blocked')},
  addEventListener:(type,fn)=>winListeners.set(type,fn),
  removeEventListener:(type,fn)=>{if(winListeners.get(type)===fn)winListeners.delete(type)}
 };
 const setTimeout=(fn,ms)=>{timer=fn;delay=ms;return 42};
 const clearTimeout=id=>{if(id===42)timer=null};
 const byId={get:id=>id==='w2-0-0-0'?{prompt:'Every Monday, Ada ___ short stories.',options:['writes','is writing','wrote','has written','will write']}:null};
 const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
 const lang=(a,b)=>b;
 const printSheet=new Function('document','window','topics','paperName','byId','esc','lang','setTimeout','clearTimeout','let printCleanup=null;\n'+body+'\nreturn printSheet;')(document,window,[['Present Simple']],()=>'',byId,esc,lang,setTimeout,clearTimeout);
 const run={kind:'sheet',topic:0,ids:['w2-0-0-0'],order:[[1,2,3,4,0]]};
 printSheet(null);assert.equal(prints,0);
 printSheet(run);
 assert.equal(prints,1);assert.ok(classes.has('iye-printing'));assert.equal(children.length,1);
 const node=children[0];
 assert.equal(node.id,'iye-print');assert.equal(node.attrs['aria-hidden'],'true');
 assert.ok(node.innerHTML.includes('Every Monday, Ada ___ short stories.'));
 assert.ok(node.innerHTML.includes('A) is writing'));
 assert.ok(node.innerHTML.includes('<h2>Present Simple · 1 questions</h2>'));
 assert.equal(delay,600000);assert.ok(timer);
 const first=node;
 printSheet(run);assert.equal(children.length,1);assert.notEqual(children[0],first);assert.equal(prints,2);
 assert.ok(winListeners.has('afterprint'));
 winListeners.get('afterprint')();
 assert.equal(children.length,0);assert.equal(classes.has('iye-printing'),false);assert.equal(winListeners.size,0);assert.equal(docListeners.size,0);assert.equal(timer,null);
 printSheet(run);docListeners.get('keydown')({key:'Enter'});assert.equal(children.length,1);
 docListeners.get('keydown')({key:'Escape'});assert.equal(children.length,0);assert.equal(classes.has('iye-printing'),false);
 blocked=true;assert.throws(()=>printSheet(run),/print blocked/);assert.equal(children.length,0);assert.equal(classes.has('iye-printing'),false);
 assert.match(css,/@media print\{/);
 assert.match(css,/body:has\(#iye-print\)>:not\(#iye-print\),body\.iye-printing>:not\(#iye-print\)\{display:none!important\}/);
 assert.match(css,/#iye-print\{display:block!important;[\s\S]*?background:#fff!important;[\s\S]*?color:#111!important/);
 assert.match(css,/#iye-print p\{[^}]*white-space:pre-line/);
 assert.match(css,/@page\{margin:16mm\}/);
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
test('level-aware worksheets cover six CEFR levels, twelve tenses and twelve non-repeating tasks',()=>{
 const levels=require('../english-levels.js'),{practiceQuestion}=require('../english-bank.js'),word=require('../english-word.js');
 assert.deepEqual(levels.levels,['A1','A2','B1','B2','C1','C2']);
 const prompts=new Set();
 for(let l=0;l<6;l++)for(let topic=0;topic<12;topic++)for(let form=0;form<50;form++){
  const tasks=new Set();
  for(let slot=0;slot<12;slot++){
   const id='w3-'+l+'-'+topic+'-'+form+'-'+slot,q=practiceQuestion(id);
   assert.ok(q&&q.id===id,id);
   assert.equal(q.level,levels.levels[l]);
   assert.equal(q.topic,topic);assert.equal(q.task,slot);
   assert.equal(q.options.length,5);
   assert.equal(new Set(q.options.map(x=>x.trim().toLowerCase())).size,5,id);
   assert.ok(q.options.every(x=>typeof x==='string'&&x&&x.trim()===x&&x.length<=40),id);
   assert.ok(q.prompt.length<=128,id);
   assert.doesNotMatch(q.prompt+' '+q.options.join(' '),/[@$%&]|\bundefined\b|\bNaN\b|[ \t]{2}/,id);
   assert.ok(q.why,id);
   assert.ok(!prompts.has(q.prompt),'duplicate prompt '+id);prompts.add(q.prompt);
   tasks.add(q.task);
   const direct=levels.practiceQuestion('xw-'+l+'-'+topic+'-'+form+'-'+slot);
   assert.notEqual(direct.prompt,q.prompt,id);
   assert.deepEqual(direct.options,q.options,id);
  }
  assert.equal(tasks.size,12,'tasks '+l+' '+topic+' '+form);
 }
 assert.equal(prompts.size,43200);
 for(let l=0;l<6;l++)for(let topic=0;topic<12;topic++){
  const ids=Array.from({length:12},(_,slot)=>'w3-'+l+'-'+topic+'-0-'+slot);
  const run={topic,ids,order:ids.map(()=>[3,1,4,0,2])};
  const fields=study.worksheetFields(run);
  assert.equal(fields.length,73,'fields '+l+' '+topic);
  assert.ok(word(fields).length>0,'word '+l+' '+topic);
  const key=exam.pdf(run,bank,topics[topic][0],true);
  assert.ok(key.includes(Buffer.from('1.   D)  '+practiceQuestion(ids[0]).options[0]).toString('hex')));
 }
});
test('placement keeps the base twenty, supports optional C1/C2 and preserves old results',()=>{
 const levels=require('../english-levels.js');
 const ids=choose(initial(day),'level');
 assert.equal(ids.length,20);
 assert.deepEqual(ids,study.placement);
 assert.deepEqual(study.advanced({kind:'level',ids,answers:Object.fromEntries(ids.map((_,i)=>[i,0]))}),['a0','a1','a2','a3','a4','a5','a6','a7','a8','a9']);
 const sixteen=Object.fromEntries(ids.map((_,i)=>[i,i<16?0:2]));
 assert.deepEqual(study.advanced({kind:'level',ids,answers:sixteen}),[]);
 const seventeen=Object.fromEntries(ids.map((_,i)=>[i,i<17?0:2]));
 assert.equal(study.advanced({kind:'level',ids,answers:seventeen}).length,10);
 assert.deepEqual(study.advanced({kind:'level',ids,answers:seventeen,advancedCount:10}),[]);
 const advancedIds=ids.concat(Array.from({length:10},(_,i)=>'a'+i));
 const make=(right)=>({kind:'level',ids:advancedIds,baseCount:20,advancedCount:10,answers:Object.fromEntries(advancedIds.map((_,i)=>[i,i<20?0:i<20+right?0:2]))});
 assert.equal(study.level(make(8)),'C2');
 assert.equal(study.level(make(5)),'C1');
 assert.equal(study.level(make(4)),'B2');
 assert.equal(study.level({kind:'level',ids,answers:Object.fromEntries(ids.map((_,i)=>[i,0]))}),'B2');
 assert.equal(study.level({kind:'level',ids,baseCount:20,advancedCount:10,answers:{}}),'B2');
 assert.equal(levels.advancedBank.length,20);
 for(const q of levels.advancedBank){assert.equal(new Set(q.options).size,5,q.id);assert.ok(q.prompt&&q.why,q.id)}
});
test('worksheets and mock exams choose level-aware IDs while legacy calls keep w2 and xf',()=>{
 const levels=require('../english-levels.js'),{practiceQuestion}=require('../english-bank.js');
 const plain=initial(day);
 assert.deepEqual(choose(plain,'sheet',3),Array.from({length:12},(_,i)=>'w2-3-0-'+i));
 assert.ok(choose(plain,'exam',null,20).some(id=>id.startsWith('xf')));
 for(let l=0;l<6;l++){
  const w={...initial(day),level:levels.levels[l]};
  const sheet=choose(w,'sheet',3);
  assert.deepEqual(sheet,Array.from({length:12},(_,i)=>'w3-'+l+'-3-0-'+i));
  assert.ok(sheet.every(id=>practiceQuestion(id).level===levels.levels[l]));
  const mock=choose(w,'exam',null,20);
  assert.ok(mock.some(id=>id.startsWith('xw-'+l+'-')));
  for(const id of mock.filter(id=>id.startsWith('xw-')))assert.equal(practiceQuestion(id).level,levels.levels[l]);
  const theorem=require('../english-study.js');
  const run={topic:3,ids:sheet,order:sheet.map(()=>[0,1,2,3,4])};
  assert.equal(theorem.worksheetFields(run).length,73);
 }
});
test('grammar workshop expands to eight modules and new g24-g47 items without changing g0 to g23',()=>{
 const levels=require('../english-levels.js'),{practiceQuestion}=require('../english-bank.js');
 assert.equal(levels.workshop.length,8);
 for(const module of levels.workshop){
  assert.equal(module.title.length,2);assert.ok(module.level&&module.summary.length===2);
  assert.ok(module.points.length>=3&&module.examples.length>=2&&module.sources.length>=2);
  assert.ok(module.sources.every(s=>/^https:\/\//.test(s[1])));
 }
 assert.deepEqual(levels.grammarBank.map(q=>q.id),Array.from({length:24},(_,i)=>'g'+(24+i)));
 assert.deepEqual(levels.advancedBank.map(q=>q.id),Array.from({length:20},(_,i)=>'a'+i));
 for(const q of levels.grammarBank){
  const found=practiceQuestion(q.id);
  assert.equal(found.prompt,q.prompt);
  assert.equal(new Set(q.options).size,5,q.id);
  assert.ok(q.prompt.split('___').length===2&&q.why&&q.name,q.id);
  assert.ok(q.options.every(o=>o.length<=40),q.id);
 }
 for(let i=0;i<24;i++)assert.ok(bank.find(q=>q.id==='g'+i));
 assert.equal(practiceQuestion('g48'),undefined);
});
test('the contrast item requires a preposition rather than a reduced clause',()=>{
 const q=papers.question('xp1-2-6');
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
