'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),source=html.match(/<script>([\s\S]*?)<\/script>/)[1];
function section(a,b){const i=source.indexOf(a),j=source.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,a);return source.slice(i,j)}
const iso=s=>Date.parse(s);
function fixture(){
 let now='2027-01-03',output='',saves=0;
 const fields=new Map();
 const c={A:{u:'fixture',focusHistory:[]},pg:'pomo',pm:{},tr:()=>true,fmt:d=>d,t:k=>k,
  esc:s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'),
  istanbulDayKey:d=>d?new Date(d.getTime()+10800000).toISOString().slice(0,10):now,
  M:s=>{output=s},P:{pomo(){}},$:s=>fields.get(s),save(){saves++},toast(){}};
 vm.createContext(c);vm.runInContext(section('/* Pomodoro insights:','function persistPomodoroState(){')+'\nthis.api={insightData,insightTotals,insightPeriods,insightWeek,insightMonthEnd,insightCanEdit,insightAdvice,recordPomoInsightEvent,recordPomoBreak,openPomoInsight,renderPomoInsight,savePomoInsightNote};',c);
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
 assert.equal(Object.keys(one.pomoInsightEvents).length,2);assert.equal(c.A.pomoInsightEvents,undefined);
 const total=f.insightTotals(f.insightData(one));assert.equal(total.rest,60);assert.equal(total.missed,120);
});
test('editing only current weekend periods; reading remains unrestricted',()=>{
 const {f}=fixture();assert.equal(f.insightCanEdit('week','2026-12-28','2027-01-02'),true);
 assert.equal(f.insightCanEdit('week','2026-12-28','2027-01-03'),true);
 assert.equal(f.insightCanEdit('week','2026-12-28','2027-01-04'),false);
 assert.equal(f.insightCanEdit('month','2027-01','2027-01-03'),true);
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
 c.window.matchMedia=()=>({matches:true});vibrated=0;c.showInputErrors(fields,error,'Required');assert.equal(vibrated,0);
 assert.match(html,/cursor:not-allowed;pointer-events:auto/);assert.match(html,/#a31927/);assert.match(html,/#fff1f1/);assert.match(html,/#d44650/);
});


test('independent break records and weekly notes merge without losing either device history',()=>{
 const {merge}=require('../profile-merge.js');
 const base={pomoInsightEvents:{},pomoInsightNotes:{}};
 const left={pomoInsightEvents:{'break-1':{kind:'break',at:1,seconds:60}},pomoInsightNotes:{'week:2026-12-28':{text:'first',updatedAt:1}}};
 const right={pomoInsightEvents:{'missed-2':{kind:'missed',at:2,seconds:120}},pomoInsightNotes:{'month:2027-01':{text:'second',updatedAt:2}}};
 const result=merge(base,left,right);
 assert.deepEqual(result.conflicts,[]);assert.equal(Object.keys(result.merged.pomoInsightEvents).length,2);assert.equal(Object.keys(result.merged.pomoInsightNotes).length,2);
});
test('a recorded next completed period gets comparative advice and daily frequency metrics',()=>{
 const {c,f,output,setDay}=fixture();setDay('2027-01-12');
 c.A.focusHistory=[{at:iso('2026-12-29T12:00Z'),seconds:600,completed:true},{at:iso('2027-01-04T12:00Z'),seconds:600,completed:true},{at:iso('2027-01-05T12:00Z'),seconds:1200,completed:true}];
 f.openPomoInsight('week','2026-12-28');f.renderPomoInsight();
 assert.match(output(),/Sonraki tamamlanmış dönemin tavsiyesi/);
 assert.match(output(),/En sık seans tamamlanan gün/);assert.match(output(),/Günlük ayrıntılar/);
});
