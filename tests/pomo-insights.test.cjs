'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),source=html.match(/<script>([\s\S]*?)<\/script>/)[1];
function section(a,b){const i=source.indexOf(a),j=source.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,a);return source.slice(i,j)}
const iso=s=>Date.parse(s);
function fixture(){
 let now='2027-01-03',output='',saves=0;
 const fields=new Map();
 const c={A:{u:'fixture',focusHistory:[]},pg:'pomo',pm:{},tr:()=>true,fmt:d=>d,t:k=>k,IYProfileMerge:require('../profile-merge.js'),
  esc:s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'),
  istanbulDayKey:d=>d?new Date(d.getTime()+10800000).toISOString().slice(0,10):now,
  M:s=>{output=s},P:{pomo(){}},$:s=>fields.get(s),save(){saves++},toast(){}};
 vm.createContext(c);vm.runInContext(section('/* Pomodoro insights:','function persistPomodoroState(){')+'\nthis.api={insightData,insightTotals,insightPeriods,insightWeek,insightMonthEnd,insightCanEdit,updatePomoInsightEditWindow,insightAdvice,recordPomoInsightEvent,recordPomoBreak,openPomoInsight,renderPomoInsight,savePomoInsightNote};',c);
 return {c,f:c.api,fields,output:()=>output,saves:()=>saves,setDay:d=>now=d};
}
test('Istanbul midnight splits actual focus and recorded break intervals across years',()=>{
 const {f}=fixture(),at=iso('2026-12-31T21:10:00Z');
 const data=f.insightData({focusHistory:[{at,seconds:1200,completed:true}],pomoInsightEvents:{b:{kind:'break',at,seconds:900}}});
 assert.equal(data['2026-12-31'].focus,600);assert.equal(data['2027-01-01'].focus,600);
 assert.equal(data['2026-12-31'].rest,300);assert.equal(data['2027-01-01'].rest,600);
 assert.equal(f.insightTotals(data).sessions,1);
});
test('legacy and invalid records never invent breaks or missed time',()=>{
 const {f}=fixture(),at=iso('2027-01-02T12:00Z');
 const data=f.insightData({focusHistory:[{at,seconds:600,completed:true},{at,seconds:600,completed:true},{at,seconds:600,completed:false},{at:NaN,seconds:60,completed:true},{at:iso('2027-01-04T12:00Z'),seconds:600,completed:true}]});
 const total=f.insightTotals(data);assert.equal(total.focus,600);assert.equal(total.sessions,1);assert.equal(total.breakCount,0);assert.equal(total.missedCount,0);
});
test('periods are actual calendar weeks and months, without invented empty periods',()=>{
 const {f}=fixture();const data={'2026-12-31':{},'2027-01-01':{},'2027-01-03':{},'2027-02-01':{}};
 assert.deepEqual(Array.from(f.insightPeriods(data,'week'),x=>x.key),['2027-02-01','2026-12-28']);
 assert.deepEqual(Array.from(f.insightPeriods(data,'month'),x=>x.key),['2027-02','2027-01','2026-12']);
 assert.equal(f.insightMonthEnd('2028-02'),'2028-02-29');assert.equal(f.insightMonthEnd('2027-02'),'2027-02-28');
});
test('paused break intervals are measured once and isolated by account',()=>{
 const {c,f}=fixture(),one=c.A,at=iso('2027-01-02T12:00Z');
 c.pm={ph:'b',run:1,segmentStart:at-60000};
 assert.equal(f.recordPomoBreak(at),true);assert.equal(f.recordPomoBreak(at),false);
 assert.equal(f.recordPomoInsightEvent('missed',at,120),true);
 c.A={u:'other'};c.pm={ph:'b',run:0,segmentStart:at-60000};assert.equal(f.recordPomoBreak(at),false);
 assert.equal(Object.keys(one.pomoInsightEvents).length,1);assert.equal(c.A.pomoInsightEvents,undefined);
 const total=f.insightTotals(f.insightData(one));assert.equal(total.rest,60);assert.equal(total.missed,120);
});
test('editing only current weekend periods; reading remains unrestricted',()=>{
 const {f}=fixture();assert.equal(f.insightCanEdit('week','2026-12-28','2027-01-02'),true);
 assert.equal(f.insightCanEdit('week','2026-12-28','2027-01-03'),true);
 assert.equal(f.insightCanEdit('week','2026-12-28','2027-01-04'),false);
 assert.equal(f.insightCanEdit('month','2027-01','2027-01-03'),false);
 assert.equal(f.insightCanEdit('month','2026-12','2027-01-03'),false);
});
test('advice uses recorded data, not fabricated causal or productivity judgments',()=>{
 const {f}=fixture();assert.equal(f.insightAdvice({sessions:0,missedCount:0},null,true).tone,'neutral');
 assert.equal(f.insightAdvice({sessions:2,missedCount:0},{sessions:1},true).tone,'positive');
 assert.equal(f.insightAdvice({sessions:1,missedCount:2},null,true).tone,'negative');
 assert.equal(f.insightAdvice({sessions:2,missedCount:0},{sessions:1},false).tone,'neutral');
});
test('overview shows only lifetime focus, sessions and seven daily bars',()=>{
 const {c,f,output}=fixture();c.A.focusHistory=[{at:iso('2027-01-02T12:00Z'),seconds:600,completed:true}];
 f.openPomoInsight('overview');f.renderPomoInsight();assert.match(output(),/Toplam odak süresi/);assert.match(output(),/Toplam seans/);
 assert.equal((output().match(/class="insight-bar-item"/g)||[]).length,7);assert.doesNotMatch(output(),/Sessions Today|Bugünkü seans/);
});
test('weekend note cannot be saved from stale account or after midnight',()=>{
 const {c,f,fields,setDay,saves}=fixture();fields.set('#pomo-insight-note',{value:'Next week note'});
 f.openPomoInsight('week','2026-12-28');assert.equal(f.savePomoInsightNote('week','2026-12-28',{isConnected:true}),true);
 const one=c.A;assert.equal(one.pomoInsightNotes['week:2026-12-28'].text,'Next week note');
 setDay('2027-01-04');assert.equal(f.savePomoInsightNote('week','2026-12-28',{isConnected:true}),false);
 setDay('2027-01-03');c.A={u:'other'};assert.equal(f.savePomoInsightNote('week','2026-12-28',{isConnected:true}),false);assert.equal(saves(),1);
});
test('empty inputs use the report palette, animation and reduced motion preference',()=>{
 const fields=[{id:'a'},{id:'b'}].map(x=>({...x,attrs:{},classList:{add(){},remove(){}},setAttribute(k,v){this.attrs[k]=v},focus(){this.focused=true}}));
 let vibrated=0;const error={textContent:''},c={window:{matchMedia:()=>({matches:false}),navigator:{vibrate:n=>{vibrated=n}}}};
 vm.createContext(c);vm.runInContext(section('function showInputErrors(','function reportErrorSlot('),c);
 c.showInputErrors(fields,error,'Required');assert.equal(error.textContent,'Required');assert.ok(fields.every(f=>f.attrs['aria-invalid']==='true'));assert.equal(fields[0].focused,true);assert.equal(vibrated,35);
 c.window.matchMedia=query=>({matches:query.includes("reduced-motion")});vibrated=0;c.showInputErrors(fields,error,'Required');assert.equal(vibrated,0);
 assert.match(html,/cursor:not-allowed;pointer-events:auto/);assert.match(html,/#a31927/);assert.match(html,/\.report-field-error\{[^}]*background:transparent/);assert.match(html,/#d44650/);
});


test('independent break records and weekly notes merge without losing either device history',()=>{
 const {merge}=require('../profile-merge.js');
 const base={pomoInsightEvents:{},pomoInsightNotes:{}};
 const left={pomoInsightEvents:{'break-1':{kind:'break',at:1,seconds:60}},pomoInsightNotes:{'week:2026-12-28':{text:'first',updatedAt:1}}};
 const right={pomoInsightEvents:{'missed-2':{kind:'missed',at:2,seconds:120}},pomoInsightNotes:{'month:2027-01':{text:'second',updatedAt:2}}};
 const result=merge(base,left,right);
 assert.deepEqual(result.conflicts,[]);assert.equal(Object.values(result.merged.pomoInsightEvents).flatMap(bucket=>bucket.ids.split(',')).length,2);assert.equal(Object.keys(result.merged.pomoInsightNotes).length,2);
});
test('a recorded next completed period gets comparative advice and daily frequency metrics',()=>{
 const {c,f,output,setDay}=fixture();setDay('2027-01-12');
 c.A.focusHistory=[{at:iso('2026-12-29T12:00Z'),seconds:600,completed:true},{at:iso('2027-01-04T12:00Z'),seconds:600,completed:true},{at:iso('2027-01-05T12:00Z'),seconds:1200,completed:true}];
 f.openPomoInsight('week','2026-12-28');f.renderPomoInsight();
 assert.match(output(),/Sonraki tamamlanmış dönemin tavsiyesi/);
 assert.match(output(),/En sık seans tamamlanan gün/);assert.match(output(),/Günlük ayrıntılar/);
});

test('monthly editing follows 28, 29, 30 and 31 day months including century leap rules',()=>{
 const {f}=fixture();
 for(const [month,last,next] of [
 ['2027-02','2027-02-28','2027-03-01'],['2028-02','2028-02-29','2028-03-01'],
 ['2027-04','2027-04-30','2027-05-01'],['2027-01','2027-01-31','2027-02-01'],
 ['2026-12','2026-12-31','2027-01-01'],['2100-02','2100-02-28','2100-03-01'],
 ['2000-02','2000-02-29','2000-03-01']]){
  assert.equal(f.insightCanEdit('month',month,last),true,last);
  assert.equal(f.insightCanEdit('month',month,month+'-01'),false);
  assert.equal(f.insightCanEdit('month',month,last.slice(0,8)+String(Number(last.slice(-2))-1).padStart(2,'0')),false);
  assert.equal(f.insightCanEdit('month',month,next),false);
 }
 assert.equal(f.insightCanEdit('month','2100-02','2100-02-29'),false);
 assert.equal(f.insightCanEdit('invalid','2027-02','2027-02-28'),false);
});
test('monthly note controls open on final day and close at midnight without reloading or mutating draft',()=>{
 const {c,f,fields,setDay,saves}=fixture();
 const field={value:'Draft kept',readOnly:true},button={hidden:true},notice={hidden:false};
 fields.set('#pomo-insight-note',field);fields.set('#pomo-insight-save',button);fields.set('#pomo-insight-edit-notice',notice);
 f.openPomoInsight('month','2028-02');
 setDay('2028-02-28');f.updatePomoInsightEditWindow();assert.equal(field.readOnly,true);
 setDay('2028-02-29');f.updatePomoInsightEditWindow();assert.equal(field.readOnly,false);assert.equal(button.hidden,false);assert.equal(notice.hidden,true);
 assert.equal(f.savePomoInsightNote('month','2028-02',{isConnected:true}),true);
 setDay('2028-03-01');f.updatePomoInsightEditWindow();assert.equal(field.readOnly,true);assert.equal(button.hidden,true);assert.equal(notice.hidden,false);
 assert.equal(f.savePomoInsightNote('month','2028-02',{isConnected:true}),false);
 assert.equal(field.value,'Draft kept');assert.equal(c.A.pomoInsightNotes['month:2028-02'].text,'Draft kept');assert.equal(saves(),1);
});

test('compact daily buckets preserve every distinct measured event past the old 2000-entry threshold',()=>{
 const {appendInsightEvent,insightEventDays}=require('../profile-merge.js');let events={};
 const at=Date.parse('2026-12-01T12:00Z');
 // 2100 one-minute intervals across 15 days, including missed records.
 let expectedRest=0,expectedMissed=0;
 for(let i=0;i<2100;i++){
  const kind=i%7===0?'missed':'break',end=at+Math.floor(i/140)*86400000+(i%140)*60000;
  events=appendInsightEvent(events,kind,end,60);assert.ok(events);
  if(kind==='break')expectedRest+=60;else expectedMissed+=60;
 }
 assert.equal(Object.keys(events).length,15);
 const totals=Object.values(insightEventDays(events,'2027-01-01')).reduce((a,b)=>({rest:a.rest+b.rest,missed:a.missed+b.missed,breakCount:a.breakCount+b.breakCount,missedCount:a.missedCount+b.missedCount}),{rest:0,missed:0,breakCount:0,missedCount:0});
 assert.equal(totals.rest,expectedRest);assert.equal(totals.missed,expectedMissed);assert.equal(totals.breakCount+totals.missedCount,2100);
 assert.equal(appendInsightEvent(events,'missed',at,60),null);
});
test('two devices adding same compact event and distinct events converge without duplication',()=>{
 const {appendInsightEvent,insightEventDays,merge}=require('../profile-merge.js');
 const at=Date.parse('2027-01-02T12:00Z'),base={pomoInsightEvents:appendInsightEvent({},'break',at,60)};
 const shared=appendInsightEvent(base.pomoInsightEvents,'break',at+60000,60);
 const local={pomoInsightEvents:appendInsightEvent(shared,'break',at+120000,60)};
 const remote={pomoInsightEvents:appendInsightEvent(shared,'missed',at+180000,120)};
 const result=merge(base,local,remote);assert.deepEqual(result.conflicts,[]);
 const day=insightEventDays(result.merged.pomoInsightEvents,'2027-01-03')['2027-01-02'];
 assert.equal(day.rest,180);assert.equal(day.breakCount,3);assert.equal(day.missed,120);
 const reset=merge(base,{pomoInsightEvents:{}},remote);assert.ok(reset.conflicts.includes('pomoInsightEvents'));
});

test('reset starts all analysis periods at the same instant and retains post-reset portions across midnight',()=>{
 const {f}=fixture(),reset=iso('2027-01-01T20:59:00Z'),end=reset+120000;
 const merge=require('../profile-merge.js');
 let events=merge.appendInsightEvent({},'missed',reset,60);
 events=merge.appendInsightEvent(events,'break',end,300);
 const history=[{at:reset,seconds:20,completed:true},{at:end,seconds:300,completed:true}];
 const data=f.insightData({focusHistory:history,pomoInsightEvents:events,pomoAnalysisResetAt:reset});
 assert.equal(f.insightTotals(data).sessions,1);assert.equal(f.insightTotals(data).missed,0);
 for(const day of ['2027-01-01','2027-01-02']){assert.equal(data[day].focus,60);assert.equal(data[day].rest,60)}
 assert.equal(history.length,2);
 const joined=merge.merge({},{pomoAnalysisResetAt:reset},{pomoAnalysisResetAt:end});
 assert.deepEqual(joined.conflicts,[]);assert.equal(joined.merged.pomoAnalysisResetAt,end);
});

test('saved focus goals preserve independent period edits, reject stale same-period changes, and isolate accounts',()=>{
 const {c}=fixture();
 vm.runInContext(section('/* BEGIN SAVED FOCUS GOALS */','/* END SAVED FOCUS GOALS */'),c);
 const one={focusGoals:{day:25,week:100},journal:{'2027-01-03':{text:'keep'}}},other={focusGoals:{day:45}};
 const initial={day:25,week:100,month:null};
 const patch=c.iyGoalPatch(one,initial,{day:30,week:100,month:500});
 assert.deepEqual(JSON.parse(JSON.stringify(patch.patch)),{day:30,month:500});
 assert.equal(one.focusGoals.day,25);assert.equal(other.focusGoals.day,45);
 assert.equal(c.iyGoalPatch(one,initial,{day:0,week:100,month:null}).error,'invalid');
 assert.equal(c.iyGoalPatch(one,initial,{day:1.5,week:100,month:null}).error,'invalid');
 assert.equal(c.iyGoalPatch(one,initial,{day:25,week:10081,month:null}).error,'invalid');
 one.focusGoals.week=200;assert.deepEqual(JSON.parse(JSON.stringify(c.iyGoalPatch(one,initial,{day:30,week:100,month:null}).patch)),{day:30});
 assert.equal(c.iyGoalPatch(one,initial,{day:25,week:300,month:null}).error,'conflict');
 assert.deepEqual(JSON.parse(JSON.stringify(c.iyGoalPatch(one,initial,{day:null,week:100,month:null}).patch)),{day:null});
 assert.equal(c.iyGoalValue({},'day'),null);assert.equal(c.iyGoalValue({focusGoals:{day:'25'}},'day'),null);
 assert.equal(one.journal['2027-01-03'].text,'keep');
});
test('goals recur with actual Istanbul calendar totals and profile merge retains unrelated data and conflicts',()=>{
 const {c}=fixture();vm.runInContext(section('/* BEGIN SAVED FOCUS GOALS */','/* END SAVED FOCUS GOALS */'),c);
 const one={focusGoals:{day:30,week:120,month:300},focusHistory:[{at:iso('2027-01-03T12:00Z'),seconds:1800,completed:true},{at:iso('2027-01-02T12:00Z'),seconds:1200,completed:true}]};
 const read=day=>JSON.parse(JSON.stringify(c.iyGoalPeriods(one,day))).map(p=>[p.key,p.seconds,p.goal]);
 assert.deepEqual(read('2027-01-03'),[['day',1800,30],['week',3000,120],['month',3000,300]]);
 assert.deepEqual(read('2027-01-04'),[['day',0,30],['week',0,120],['month',3000,300]]);
 assert.deepEqual(read('2027-02-01'),[['day',0,30],['week',0,120],['month',0,300]]);
 one.pomoAnalysisResetAt=iso('2027-01-03T13:00Z');assert.equal(c.api.insightTotals(c.api.insightData(one,'2027-01-03')).focus,0);assert.deepEqual(read('2027-01-03'),[['day',1800,30],['week',3000,120],['month',3000,300]]);
 const {merge}=require('../profile-merge.js'),base={journal:{x:'keep'},focusGoals:{day:25,week:100}},local={...base,focusGoals:{...base.focusGoals,day:30}},remote={...base,focusGoals:{...base.focusGoals,week:200}};
 const combined=merge(base,local,remote);assert.deepEqual(combined.conflicts,[]);assert.deepEqual(combined.merged.focusGoals,{day:30,week:200});assert.deepEqual(combined.merged.journal,base.journal);
 assert.ok(merge(base,local,{...base,focusGoals:{...base.focusGoals,day:null}}).conflicts.includes('focusGoals.day'));
 assert.deepEqual(merge({journal:base.journal},{journal:base.journal,focusGoals:{day:30}},{journal:base.journal,focusGoals:{week:100}}).merged.focusGoals,{day:30,week:100});
});
test('full archive date formatting is display only and includes the four-digit year',()=>{
 const c={};vm.createContext(c);vm.runInContext(section('function fmtFullDate(s){','const dd='),c);
 assert.equal(c.fmtFullDate('2026-12-07'),'07.12.2026');assert.equal(c.fmtFullDate('2028-02-29'),'29.02.2028');
});

test('daily notes append without losing old entries, language or time',()=>{
 const {f,fields,c,output}=fixture();
 c.A.focusHistory=[{at:iso('2027-01-02T12:00Z'),completed:true,seconds:300}];
 f.openPomoInsight('day','2027-01-02');
 for(const value of ['<old>','new']){fields.set('#pomo-insight-note',{value});assert.ok(f.savePomoInsightNote('day','2027-01-02',{isConnected:true}))}
 f.renderPomoInsight();
 assert.match(output(),/&lt;old&gt;/);assert.match(output(),/new/);assert.equal(output().split('iy-stamp').length,3);
 assert.doesNotMatch(output(),/Hedef skoru/);
});
test('individual recorded breaks can be removed across midnight without affecting other records',()=>{
 const m=require('../profile-merge.js'),t=iso('2026-12-31T21:01Z');
 const events=m.appendInsightEvent(m.appendInsightEvent({},'break',t,120),'missed',t+200000,10);
 const kept=m.removeEvents(events,[m.eventList(events).find(v=>v.kind==='break').id]);
 assert.equal(m.eventList(kept).length,1);assert.equal(m.eventList(events).length,2);
 assert.equal(m.insightEventDays(kept,'2027-01-01')['2027-01-01'].missed,10);
 assert.throws(()=>m.removeEvents(kept,['unknown']));
});

test('notes retain original Turkish date, edit and archive status across new saves and deletions',()=>{
 const {c,f,fields,output}=fixture();
 c.A.focusHistory=[{at:iso('2027-01-02T12:00Z'),completed:true,seconds:300}];
 const id='day:2027-01-02',at=iso('2027-01-01T21:07Z');
 c.A.pomoInsightNotes={[id]:{text:'First',updatedAt:at}};
 f.openPomoInsight('day','2027-01-02');
 assert.equal(c.noteStamp(at).date,'02 Ocak 2027');assert.equal(c.noteStamp(at).time,'00:07');
 assert.equal(c.changeInsightNote(id,0,'delete'),false);
 assert.equal(c.changeInsightNote(id,0,'edit','  '),false);
 assert.equal(c.changeInsightNote(id,0,'archive'),true);
 fields.set('#pomo-insight-note',{value:'Next'});f.savePomoInsightNote('day','2027-01-02',{isConnected:true});
 assert.ok(c.noteList(id)[1].archivedAt);
 assert.equal(c.changeInsightNote(id,1,'edit',' <edited> '),true);
 f.renderPomoInsight();assert.match(output(),/Not arşivi · 1/);assert.match(output(),/&lt;edited&gt;/);
 assert.equal(c.changeInsightNote(id,1,'restore'),true);
 assert.equal(c.noteList(id)[1].updatedAt,at);assert.equal(c.noteList(id)[1].text,'<edited>');
 c.changeInsightNote(id,1,'archive');c.changeInsightNote(id,0,'archive');
 assert.equal(c.changeInsightNote(id,0,'delete'),true);
 assert.ok(c.noteList(id)[0].archivedAt);assert.ok(c.noteList(id)[0].editedAt);
 assert.equal(c.changeInsightNote(id,0,'delete'),true);assert.equal(c.A.pomoInsightNotes[id],undefined);
});
test('past week and month allow managing existing notes while new notes stay locked',()=>{
 const {c,f,output,fields}=fixture();
 c.A.pomoInsightNotes={};
 for(const [kind,key] of [['week','2026-12-14'],['month','2026-12']]){
  const id=kind+':'+key;
  c.A.pomoInsightNotes[id]={text:'private',updatedAt:iso('2026-12-20T12:00Z')};
  f.openPomoInsight(kind,key);fields.set('#pomo-insight-note',{value:'new'});
  assert.equal(f.savePomoInsightNote(kind,key,{isConnected:true}),false);
  assert.ok(c.changeInsightNote(id,0,'edit','revised'));
  assert.ok(c.changeInsightNote(id,0,'archive'));f.renderPomoInsight();
  assert.match(output(),/Not arşivi · 1/);
  assert.ok(c.changeInsightNote(id,0,'restore'));
  assert.equal(c.noteList(id)[0].text,'revised');
 }
});
test('simultaneous changes cannot apply an archive flag to a different note',()=>{
 const {merge}=require('../profile-merge.js'),key='day:2026-12-16';
 const doc=n=>({pomoInsightNotes:{[key]:n}});
 const original={text:'first',updatedAt:1},archive={...original,archivedAt:3};
 const next={text:'new',updatedAt:4,history:[original]};
 const result=merge(doc(original),doc(archive),doc(next));
 assert.deepEqual(result.conflicts,['pomoInsightNotes.'+key]);
 assert.deepEqual(result.merged,doc(next));
 assert.deepEqual(merge(doc(original),doc(archive),doc(next),true).merged,doc(archive));
});

test('display Istanbul creation and last edit separately, with no change on restore or an unchanged save',()=>{
 const {c,f,output}=fixture(),id='day:2026-12-16';
 const at=iso('2026-12-16T06:50:00Z'),edit=iso('2026-12-17T08:50:00Z');
 c.A.pomoInsightNotes={[id]:{text:'original',updatedAt:at}};
 c.Date=class extends Date {static now(){return edit}};
 f.openPomoInsight('day','2026-12-16');f.renderPomoInsight();
 assert.doesNotMatch(output(),/Son düzenleme/);
 assert.ok(c.changeInsightNote(id,0,'edit','revised'));
 c.Date=class extends Date {static now(){return edit+86400000}};
 c.changeInsightNote(id,0,'edit','revised');
 for(const action of ['archive','restore']){
  c.changeInsightNote(id,0,action);f.renderPomoInsight();
  assert.match(output(),/16 Aralık 2026<\/span><span>09\.50/);
  assert.match(output(),/Son düzenleme · <time [^>]+>17 Aralık 2026 · 11\.50/);
  assert.equal(c.noteList(id)[0].editedAt,edit);
 }
 c.tr=()=>false;f.renderPomoInsight();
 assert.match(output(),/Last edited · <time [^>]+>17 December 2026 · 11:50/);
 c.changeInsightNote(id,0,'edit','again');f.renderPomoInsight();
 assert.match(output(),/18 December 2026 · 11:50/);
});
