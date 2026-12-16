'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const test=require('node:test'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
function extract(from,to){const start=source.indexOf(from),end=source.indexOf(to,start+from.length);assert.ok(start>=0&&end>start,from);return source.slice(start,end)}
function fixture(){
 const context={DB:{lang:'en'},A:{reportStart:'2025-01-01',pctFrom:'2025-01-01',hist:{'2026-11-25':[{t:'Task'}],'2026-12-15':[{t:'Task'}],'2027-01-02':[{t:'Task'}],'2027-11-19':[{t:'Task'}]},qs:{},planningQs:{},ql:{}},current:'2026-11-29',P:{rep(){}},
  addD:(value,days)=>new Date(Date.parse(value+'T00:00:00Z')+days*86400000).toISOString().slice(0,10),recordActivity(){},esc:s=>String(s),tr:()=>context.DB.lang==='tr',t:key=>key,save(){return true},fmt:s=>s,today:()=>context.current,istanbulDayKey:()=>context.current,
  D:d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'),
  mon:d=>context.addD(d,-((new Date(d+'T12:00:00Z').getUTCDay()+6)%7)),
  st:()=>({t:2,d:1,p:50,by:{}}),reportDetail:'answers',
  Math:Object.assign(Object.create(Math),{random:()=>0}),$:()=>({value:'A custom question'}),
 };
 vm.createContext(context);
 vm.runInContext(`
 ${extract('const RQ_EN=','const NAV_KEYS=')}
 function rqFor(){return DB.lang==='tr'?RQ_TR:RQ_EN}
 ${extract("function periodDefaultQuestions(kind,key,scope='review'){",'/* ---- gecmis raporlar')}
 ${extract('function archivePeriodList(keys,day,section){','P.rep=()=>{')}
 this.f={reportQuestionText,reportQuestionForPeriod,makeReportQuestion,qa,submitPeriodReport,addQ,addRandQ,delQ,reportDetailView,
  banks:REPORT_QUESTION_BANKS,defaults:DEFQ_EN,plans:PLANQ_EN};`,context);
 const f=context.f;
 const render=(kind='week',key=kind==='week'?'2026-11-23':'2026-11',next=kind==='week'?'2026-11-30':'2026-12')=>{
  const period=context.calendarReportPeriod(kind,key.length===7?key+'-01':key);
  context.current=period.b;
  return context.periodReportForm(kind,key,next);
 };
 return {context,f,render};
}
test('every built-in question has aligned English and Turkish translations',()=>{
 const {f}=fixture();
 for(const [key,bank] of Object.entries(f.banks)){
  assert.equal(bank.en.length,bank.tr.length,key);
  for(let i=0;i<bank.en.length;i++){
   assert.equal(f.reportQuestionText({q:bank.en[i],qid:key+':'+i},'tr'),bank.tr[i]);
   assert.equal(f.reportQuestionText({q:bank.tr[i],qid:key+':'+i},'en'),bank.en[i]);
  }
 }
});
test('legacy text-only questions translate without rewriting questions, answers or locks',()=>{
 const {context,f}=fixture();
 context.A.qs.old=Object.values(f.banks).flatMap(bank=>Array.from(bank.en,text=>({q:text,a:'Keep this answer exactly.'})));
 context.A.ql.old=1;const before=JSON.stringify(context.A);
 for(const q of context.A.qs.old)assert.notEqual(f.reportQuestionText(q,'tr'),q.q);
 assert.equal(JSON.stringify(context.A),before);
});
test('custom and unknown questions stay in the language written by the user',()=>{
 const {f}=fixture();
 const custom=f.makeReportQuestion(f.defaults.week[0],true);
 assert.equal(f.reportQuestionText(custom,'tr'),f.defaults.week[0]);
 assert.equal(f.reportQuestionText({q:'A question I wrote myself',a:'My answer'},'tr'),'A question I wrote myself');
 assert.equal(f.reportQuestionText({q:'Keep unknown ID',qid:'missing:99'},'tr'),'Keep unknown ID');
});
test('week and month planning each have three questions different from period reviews',()=>{
 const {f}=fixture();
 for(const kind of ['week','month']){
  assert.equal(f.plans[kind].length,3);
  for(const lang of ['en','tr']){
   const review=new Set(f.banks['review.'+kind][lang]);
   for(const q of f.banks['plan.'+kind][lang])assert.equal(review.has(q),false,q);
  }
 }
});
test('both report UIs translate the selected period questions without rewriting answers',()=>{
 for(const kind of ['week','month']){
  const {context,f,render}=fixture(),key=kind==='week'?'2026-11-23':'2026-11',next=kind==='week'?'2026-11-30':'2026-12';
  const english=render(kind,key,next);
  const reviewQuestion=context.A.qs[key][0],planQuestion=context.A.planningQs[next][0];
  assert.ok(english.includes(f.reportQuestionText(reviewQuestion,'en')));
  assert.ok(english.includes(f.reportQuestionText(planQuestion,'en')));
  reviewQuestion.a='Review answer';planQuestion.a='Future answer';
  const before=JSON.stringify(context.A);context.DB.lang='tr';
  const turkish=render(kind,key,next);
  assert.ok(turkish.includes(f.reportQuestionText(reviewQuestion,'tr')));
  assert.ok(turkish.includes(f.reportQuestionText(planQuestion,'tr')));
  assert.equal(JSON.stringify(context.A),before);
  context.DB.lang='en';assert.ok(render(kind,key,next).includes('Future answer'));
 }
});
test('planning answer input writes to its own period and leaves review drafts intact',()=>{
 const {context,f,render}=fixture();render();
 const input={value:'My next-week plan',parentElement:{nextElementSibling:{textContent:''}}};
 f.qa('2026-11-30',0,input,'plan');
 assert.equal(context.A.planningQs['2026-11-30'][0].a,input.value);
 assert.equal(context.A.qs['2026-11-30'][0].a,'');
 assert.equal(input.parentElement.nextElementSibling.textContent,input.value.length+'/400');
});
test('random future questions keep their identity and translate without being reselected',()=>{
 for(const kind of ['week','month']){
  const {context,f,render}=fixture(),next=kind==='week'?'2026-11-30':'2026-12';render(kind);
  f.addRandQ(next,'plan');const question=context.A.planningQs[next][3];
  const id=Number(question.qid.split(':').pop());
  assert.equal(question.qid,'plan.random.'+kind+':'+id);
  assert.ok(!context.A.planningQs[next].slice(0,3).some(row=>row.qid===question.qid));
  assert.equal(f.reportQuestionText(question,'tr'),f.banks['plan.random.'+kind].tr[id]);
  assert.equal(f.reportQuestionText(question,'en'),question.q);
 }
});
test('deleting all future questions does not silently recreate them on render',()=>{
 const {context,f,render}=fixture();render();
 while(context.A.planningQs['2026-11-30'].length)f.delQ('2026-11-30',0,'plan');
 render();assert.equal(context.A.planningQs['2026-11-30'].length,0);
});
test('completed-period planning answers survive rollover alongside distinct review answers',()=>{
 const {context,render}=fixture();render();
 context.A.planningQs['2026-11-30'][0].a='Plan made a week ago';
 context.current='2026-12-06';
 const result=render('week','2026-11-30','2026-12-07');
 assert.ok(result.includes('Your earlier plans for this period'));
 assert.ok(result.includes('Plan made a week ago'));
 assert.equal(context.A.qs['2026-11-30'][0].a,'');
 context.A.ql['2026-11-30']=1;
 assert.equal(render('week','2026-11-30','2026-12-07').includes('Plan made a week ago'),false);
});
test('year-end answer archive translates both groups and respects existing locks',()=>{
 const {context,f,render}=fixture();render('month');
 context.A.qs['2026-11'][0].a='Private review';
 context.A.planningQs['2026-11']=[{q:f.plans.month[0],qid:'plan.month:0',a:'Private plan'}];
 context.A.ql['2026-11']=1;
 assert.equal(f.reportDetailView().includes('Private plan'),false);
 context.current='2027-01-01';context.DB.lang='tr';const archive=f.reportDetailView();
 assert.ok(archive.includes(f.reportQuestionText(context.A.qs['2026-11'][0],'tr')));
 assert.ok(archive.includes(f.banks['plan.month'].tr[0]));
 assert.ok(archive.includes('Private review'));assert.ok(archive.includes('Private plan'));
});

test('submit locks all answers at once, persists across renders and opens a fresh week',()=>{
 const {context,f,render}=fixture(),key='2026-11-23',next='2026-11-30';render();
 for(const rows of [context.A.qs[key],context.A.planningQs[key],context.A.planningQs[next]])rows.forEach(q=>q.a='Draft');
 const input={value:'Last edit'};f.qa(key,2,input);
 assert.equal(context.A.ql[key],undefined);
 assert.equal(f.submitPeriodReport('week',key),true);
 assert.equal(f.submitPeriodReport('week',key),false);
 assert.doesNotMatch(render(),/<textarea|report-send/);
 f.qa(key,2,{value:'Overwrite'});assert.equal(context.A.qs[key][2].a,'Last edit');
 assert.match(render('week',next,'2026-12-07'),/report-send/);
});
test('incomplete and whitespace-only answers never lock other groups',()=>{
 const {context,f,render}=fixture();render('month');const key='2026-11',next='2026-12';
 for(const rows of [context.A.qs[key],context.A.planningQs[key],context.A.planningQs[next]])rows.forEach(q=>q.a='Done');
 f.addQ(next,'plan');context.A.planningQs[next][3].a='  ';
 assert.equal(f.submitPeriodReport('month',key),false);assert.equal(context.A.ql[key],undefined);
 context.A.planningQs[next][3].a='Answer';assert.equal(f.submitPeriodReport('month',key),true);
 assert.doesNotMatch(render('month'),/<textarea|report-send/);
});
test('submitting in December archives its next-period plan without publishing next year’s review draft',()=>{
 const {context,f,render}=fixture();render('month','2026-12','2027-01');context.A.planningQs['2027-01'].forEach(q=>q.a='Private future plan');for(const rows of [context.A.qs['2026-12'],context.A.planningQs['2026-12']])rows.forEach(q=>q.a='Done');assert.equal(f.submitPeriodReport('month','2026-12'),true);context.A.qs['2027-01']=[{q:'Partial review',a:'Keep draft private'}];
 context.current='2026-12-31';assert.equal(f.reportDetailView().includes('Private future plan'),false);context.current='2027-01-01';const result=f.reportDetailView();assert.ok(result.includes('Private future plan'));assert.equal(result.includes('Keep draft private'),false);
});

test('planning wording follows the target period across rollover without modifying stored questions',()=>{
 const {context,f,render}=fixture();render();const key='2026-11-30',q=context.A.planningQs[key][0],before=JSON.stringify(q);
 assert.ok(f.reportQuestionForPeriod(q,key,'plan').includes('next week'));context.current='2026-11-30';assert.ok(f.reportQuestionForPeriod(q,key,'plan').includes('this week'));
 context.DB.lang='tr';assert.ok(f.reportQuestionForPeriod(q,key,'plan').includes('Bu hafta'));assert.equal(JSON.stringify(q),before);
 const custom={qid:'custom',q:'Gelecek hafta kendime ne söylerim?',a:''};assert.equal(f.reportQuestionForPeriod(custom,key,'plan'),custom.q);
});

test('period suggestions have distinct wording and exhaust without duplicates after a language switch',()=>{
 for(const [kind,key] of [['week','2026-11-23'],['month','2026-11']]){
  const {context,f,render}=fixture();context.toast=()=>{};render(kind);
  const bank=f.banks['review.random.'+kind];assert.ok(bank.tr.length>=12);
  assert.ok(bank.tr.every(text=>text.startsWith(kind==='week'?'Bu hafta':'Bu ay')));
  context.DB.lang='tr';
  const size=bank.tr.length+f.banks["previous."+kind].tr.length+f.banks["ahead."+kind].tr.length;
  for(let i=0;i<=size;i++)f.addRandQ(key);
  const rows=context.A.qs[key];assert.equal(rows.length,size);assert.match(rows[1].qid,/^ahead\./);assert.match(rows[2].qid,/^previous\./);
  assert.equal(new Set(rows.map(q=>q.qid)).size,rows.length);
 }
});
