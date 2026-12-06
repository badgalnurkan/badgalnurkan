'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),pad=require('../offline-pad.js');
const entries=new Map(),sessions=new Map();
const storage=m=>({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),key:i=>[...m.keys()][i],get length(){return m.size}});
Object.defineProperty(globalThis,'localStorage',{value:storage(entries),configurable:true});Object.defineProperty(globalThis,'sessionStorage',{value:storage(sessions),configurable:true});
test.beforeEach(()=>{entries.clear();sessions.clear()});
test('offline entry is account-scoped, survives reopening and is applied only once',()=>{
 pad.remember('owner-a');const a=pad.newEntry('owner-a','task','2026-11-24','  Write today  ');
 pad.newEntry('owner-b','note','2026-11-24','Other account');
 sessions.clear();assert.equal(pad.owner(),'owner-a');assert.deepEqual(pad.list('owner-a'),[a]);
 const profile={authUid:'owner-a',day:a.day};assert.equal(pad.apply({authUid:'owner-b'},a),'owner');
 assert.equal(pad.apply(profile,a),'added');assert.equal(pad.apply(profile,a),'already');assert.equal(profile.tasks[0].t,'Write today');
 pad.forget('owner-a');assert.equal(pad.owner(),'');assert.equal(pad.list('owner-a').length,1);
 pad.remove('owner-a',a.id);assert.equal(pad.list('owner-b').length,1);
});
test('notes competing for the same date both survive until the author selects another date',()=>{
 const profile={authUid:'u',day:'2026-11-24',future:{'2026-11-30':'Other device'}};
 const e=pad.newEntry('u','note','2026-11-30','Offline text');assert.equal(pad.apply(profile,e),'conflict');
 assert.equal(profile.future[e.day],'Other device');assert.deepEqual(pad.list('u'),[e]);assert.equal(profile.offlineDraftIds,undefined);
 const moved={...e,day:'2026-12-01'};pad.put(moved);assert.equal(pad.apply(profile,moved),'added');assert.equal(profile.future[moved.day],'Offline text');
});
test('offline dates use the civil calendar and previous and future tasks keep their dates',()=>{
 assert.throws(()=>pad.newEntry('u','note','2027-02-29','invalid'));const profile={authUid:'u',day:'2028-03-01'};
 const a=pad.newEntry('u','task','2028-02-29','leap day'),b=pad.newEntry('u','task','2028-03-02','tomorrow');
 assert.equal(pad.apply(profile,a),'added');assert.equal(profile.hist[a.day][0].id,a.id);assert.equal(pad.apply(profile,b),'added');assert.deepEqual(profile.plans[b.day],['tomorrow']);
});

const vm=require('node:vm'),fs=require('node:fs');
function reconciliationFixture(accept){
 const uid='fixture-owner',copy=v=>JSON.parse(JSON.stringify(v));
 const local={u:'fixture',authUid:uid,day:'2026-11-24',tasks:[]};
 let server={...copy(local),theme:'dark'},pending=null;
 const entry=pad.newEntry(uid,'task',local.day,'Saved while offline');
 const context={
  A:local,view:'app',tr:()=>false,sbSession:()=>({user:{id:uid}}),
  navigator:{onLine:true},window:{addEventListener(){}},
  document:{hidden:false,activeElement:{matches:()=>true},querySelector:()=>null,getElementById:()=>null,addEventListener(){}},
  IYOfflinePad:pad,cloudBlockedDrafts:new Set(),cloudRecoveredDrafts:new Map(),cloudOwnDrafts:new Map(),
  cloudPushInFlight:new Map(),cloudBaselines:new Map([[uid,JSON.stringify(local)]]),
  cloudContent:JSON.stringify,cloudProfilePayload:copy,
  cloudDraftEntries:()=>pending?[pending]:[],
  cloudStageDraft:()=>{pending={key:'fixture-draft',base:copy(local),profile:copy(local)};entries.set(pending.key,'pending');return pending.key},
  save:()=>context.cloudStageDraft(),
  cloudMergeDraft:(_base,profile,latest)=>({merged:{...profile,theme:latest.theme},conflicts:[]}),
  cloudRemoveDraft:key=>{entries.delete(key);pending=null},
  sbPull:async()=>copy(server),
  sb:async(_path,{body})=>{assert.deepEqual(body.p_expected_data,server);if(accept)server=copy(body.p_data);return accept},
  localStorage:storage(entries),setTimeout:()=>1,clearTimeout(){}
 };
 vm.createContext(context);
 vm.runInContext(fs.readFileSync('cloud-reconcile.js','utf8')+'\nthis.reconcile=IYReconcile;',context);
 return {uid,entry,local,context,remote:()=>server,pending:()=>pending};
}
test('server-confirmed offline entry is acknowledged even when a focused editor prevents profile rendering',async()=>{
 const f=reconciliationFixture(true);
 assert.equal(await f.context.reconcile.check(),false,'focused input prevents a full profile refresh');
 assert.equal(f.remote().offlineDraftIds[f.entry.id],true);
 assert.equal(f.remote().tasks[0].id,f.entry.id);
 assert.equal(pad.list(f.uid).length,0);
 assert.equal(f.pending(),null);
});
test('a rejected server write retains the offline entry and the pending snapshot',async()=>{
 const f=reconciliationFixture(false);
 assert.equal(await f.context.reconcile.check(),false);
 assert.equal(f.remote().offlineDraftIds,undefined);
 assert.equal(pad.list(f.uid).length,1);
 assert.ok(f.pending());
});

test('older pending snapshots are sent before importing a new offline entry',async()=>{
 const f=reconciliationFixture(true);
 f.local.nick='Earlier unsynced edit';
 f.context.cloudStageDraft();
 assert.equal(await f.context.reconcile.check(),false);
 assert.equal(f.remote().nick,'Earlier unsynced edit');
 assert.equal(f.remote().offlineDraftIds,undefined,'the new entry must not be combined into a stale snapshot');
 assert.equal(pad.list(f.uid).length,1);
 assert.equal(f.pending(),null);
 // After the earlier snapshot is confirmed, a later pass can send the new entry.
 assert.equal(await f.context.reconcile.check(),false);
 assert.equal(f.remote().offlineDraftIds[f.entry.id],true);
 assert.equal(f.remote().tasks.filter(t=>t.id===f.entry.id).length,1);
 assert.equal(f.remote().nick,'Earlier unsynced edit');
 assert.equal(pad.list(f.uid).length,0);
});

test('offline default uses the device civil day even when Türkiye is already on the next day',()=>{
 const child=require('node:child_process').spawnSync(process.execPath,['-e',"const pad=require('./offline-pad.js');console.log(pad.localDay(new Date('2026-12-06T22:00:00Z')));"],{cwd:require('node:path').resolve(__dirname,'..'),env:{...process.env,TZ:'UTC'},encoding:'utf8'});
 assert.equal(child.status,0,child.stderr);assert.equal(child.stdout.trim(),'2026-12-06');
 const local=new Date(2026,11,6,23,59);assert.equal(pad.localDay(local),'2026-12-06');assert.equal(pad.localDay(new Date(2026,11,7,0,0)),'2026-12-07');
});

 test('device-local default note gets an expiry even when Istanbul is already tomorrow; legacy dates stay unchanged',()=>{
 const at=Date.parse('2026-12-06T22:00:00Z'),day='2026-12-06';
 const account={authUid:'u'};const entry={uid:'u',id:'boundary',kind:'note',day,text:'Offline note',at,createdDay:day};
 assert.equal(pad.apply(account,entry),'added');assert.equal(account.futureMeta[day].expireAfterDay,day);
 const legacy={authUid:'u'};const {createdDay,...old}=entry;assert.equal(pad.apply(legacy,old),'added');assert.equal(legacy.futureMeta[day].expireAfterDay,undefined);
 const previous={authUid:'u'};assert.equal(pad.apply(previous,{...entry,day:'2026-12-05'}),'added');assert.equal(previous.futureMeta['2026-12-05'].expireAfterDay,undefined);
});

test('offline note expires at the authoring time zone midnight on both sides of Istanbul, even on another device',()=>{
 const source=fs.readFileSync('index.html','utf8'),start=source.indexOf('function expireTimedRecords('),end=source.indexOf('function checkAppReminders(',start);
 assert.ok(start>=0&&end>start);
 for(const scenario of [
  {zone:'America/New_York',at:'2026-12-07T02:00:00Z',day:'2026-12-06',before:'2026-12-07T04:59:59Z',after:'2026-12-07T05:00:00Z'},
  {zone:'Asia/Tokyo',at:'2026-12-06T16:00:00Z',day:'2026-12-07',before:'2026-12-07T14:59:59Z',after:'2026-12-07T15:00:00Z'},
  {zone:'America/New_York',at:'2027-03-14T06:30:00Z',day:'2027-03-14',before:'2027-03-15T03:59:59Z',after:'2027-03-15T04:00:00Z'}
 ]){
  const {zone,at,day,before,after}=scenario,A={authUid:'u',timedArchive:{notes:[]}},e={uid:'u',id:zone,kind:'note',day,text:'Local day note',at:Date.parse(at),createdDay:day,createdTimeZone:zone};
  assert.equal(pad.apply(A,e),'added');assert.equal(A.futureMeta[day].expiryTimeZone,zone);
  const c={A,istanbulDayKey:d=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul'}).format(d),ensureTimedArchive:()=>A.timedArchive,save(){}};
  vm.createContext(c);vm.runInContext(source.slice(start,end),c);
  assert.equal(c.expireTimedRecords(Date.parse(before)),false,zone);assert.equal(A.future[day],e.text);
  assert.equal(c.expireTimedRecords(Date.parse(after)),true,zone);assert.equal(A.future[day],undefined);
  assert.equal(A.timedArchive.notes[0].text,e.text);assert.equal(c.expireTimedRecords(Date.parse(after)+1000),false);
 }
});
