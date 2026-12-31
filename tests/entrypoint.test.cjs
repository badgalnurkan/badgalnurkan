'use strict';
// Active entrypoint contracts. The retired prototype is preserved in Git history.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {webcrypto}=require('node:crypto');
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const html=read('index.html');
const inline=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const source=inline.join('\n');
function section(from,to){
 const i=source.indexOf(from),j=source.indexOf(to,i+from.length);
 assert.ok(i>=0&&j>i,'missing production code: '+from);return source.slice(i,j);
}
const localized=new Function(section('const STRS=','const NAV_KEYS=')+'\nreturn {STRS,Q_EN,Q_TR,REPORT_QUESTION_BANKS};')();
test('the real HTML entrypoint has one valid inline application script',()=>{
 assert.equal(inline.length,1);assert.ok(source.length>1000);assert.doesNotThrow(()=>new Function(source));
});
test('all referenced local JavaScript modules exist and parse',()=>{
 const scripts=[...html.matchAll(/<script[^>]*src="\/([^"]+)"/g)].map(m=>m[1]);assert.ok(scripts.length>=10);
 for(const name of scripts){assert.ok(fs.existsSync(path.join(root,name)),name);assert.doesNotThrow(()=>new Function(read(name)),name)}
});
test('AI assistants (cloud bridge + on-device worker), version and annual controls exist',()=>{
 assert.match(html,/const SITE_VERSION='1\.5\.5'/);
 assert.match(html,/const SITE_RELEASE='2026-12-31-v155-glass-refresh'/);
 // v1.5.3 cloud bridge remains intact.
 assert.match(source,/globalThis\.iyAIAssistant=callAIAssistant/);
 assert.match(source,/functions\/v1\/ai-assistant/);
 // v1.5.4 on-device assistant is wired into the entrypoint.
 assert.match(html,/<script src="\/ai-assistant\/core\.js"><\/script>/);
 assert.match(html,/<script src="\/ai-assistant\/ui\.js"><\/script>/);
 assert.match(html,/<link rel="stylesheet" href="\/ai-assistant\/ai-assistant\.css">/);
 assert.ok(fs.existsSync(path.join(root,'ai-assistant','worker.mjs')),'local AI worker');
 assert.match(source,/function addAnnualOwnQ/);
 assert.match(source,/function addAnnualRandQ/);
 assert.match(source,/function delAnnualQ/);
 assert.match(source,/annual-answer-\$\{i\}-cap/);
 const handlerSrc=read(path.join('supabase','functions','ai-assistant','handler.mjs'));
 assert.ok(handlerSrc.includes('createAIHandler'),'ai-assistant handler');
 assert.doesNotThrow(()=>new Function('exports','require','module','__dirname','__filename',handlerSrc.replace(/^export /gm,'')),'handler parses as module body');
 assert.ok(read(path.join('supabase','functions','ai-assistant','index.ts')).includes('createAIHandler'),'ai-assistant entry');
});
test('contrast-checked primary cards use an opaque theme surface',()=>{
 const rule=html.match(/\.shell main \.card,\.login-wrap \.box\s*\{([^}]+)\}/)?.[1];
 assert.ok(rule,'primary card surface rule exists');
 assert.match(rule,/background:\s*var\(--card\)/);
});
test('Turkish and English dictionaries provide identical nonempty keys',()=>{
 const {STRS}=localized;assert.deepEqual(Object.keys(STRS.en).sort(),Object.keys(STRS.tr).sort());
 assert.ok(Object.keys(STRS.en).length>80);
 for(const dict of [STRS.en,STRS.tr])for(const [key,value] of Object.entries(dict))assert.ok(typeof value==='string'&&value.trim(),key);
});
test('daily motivation translations retain matching counts',()=>{
 const {Q_EN,Q_TR}=localized;assert.equal(Q_EN.length,Q_TR.length);assert.ok(Q_EN.length>=8);
 assert.ok(Q_TR.every(q=>typeof q==='string'&&q.trim()));assert.ok(Q_EN.every(q=>typeof q==='string'&&q.trim()));
});
for(const [name,bank] of Object.entries(localized.REPORT_QUESTION_BANKS)){
 test('report question bank is bilingual: '+name,()=>{
  assert.equal(bank.en.length,bank.tr.length);assert.ok(bank.en.length>=3);
  for(const values of [bank.en,bank.tr])assert.ok(values.every(q=>typeof q==='string'&&q.trim()));
 });
}
function storageFixture({entries={},blocked=false}={}){
 const map=new Map(Object.entries(entries)),localStorage={
  getItem(k){if(blocked)throw Error('storage blocked');return map.get(k)??null},
  setItem(k,v){if(blocked)throw Error('storage blocked');map.set(k,String(v))},
  removeItem(k){if(blocked)throw Error('storage blocked');map.delete(k)}
 };
 const context=vm.createContext({localStorage,document:{documentElement:{}}});
 vm.runInContext(section('const MEM=','let pushT=null;')+'\n'+section('function backupTick()','setInterval(backupTick,')+'\nthis.api={getItem,setItem,backupTick,DB};',context);
 return {api:context.api,map};
}
test('profile storage persists values in the browser',()=>{
 const {api,map}=storageFixture();assert.equal(api.setItem('test','value'),true);
 assert.equal(api.getItem('test'),'value');assert.equal(map.get('test'),'value');
});
test('storage denial uses memory without throwing',()=>{
 const {api}=storageFixture({blocked:true});assert.equal(api.setItem('test','value'),false);assert.equal(api.getItem('test'),'value');
});
test('malformed primary snapshot recovers the last good account backup',()=>{
 const backup=JSON.stringify({accounts:{one:{u:'one',tasks:[{t:'saved'}]}},lang:'tr'});
 const {api}=storageFixture({entries:{b1:'invalid','b1.bak':backup}});
 assert.equal(api.DB.accounts.one.tasks[0].t,'saved');assert.equal(api.DB.lang,'tr');
});
test('valid current account snapshot wins over stale backup',()=>{
 const {api}=storageFixture({entries:{b1:JSON.stringify({accounts:{one:{u:'one',nick:'current'}}}),'b1.bak':JSON.stringify({accounts:{one:{u:'one',nick:'old'}}})}});
 assert.equal(api.DB.accounts.one.nick,'current');
});
test('backup captures a valid current snapshot',()=>{
 const raw=JSON.stringify({accounts:{one:{u:'one',tasks:[{t:'saved'}]}}});
 const {api,map}=storageFixture({entries:{b1:raw}});api.backupTick();assert.equal(map.get('b1.bak'),raw);
});
test('corrupt or empty primary storage cannot overwrite the last good backup',()=>{
 const raw=JSON.stringify({accounts:{one:{u:'one'}}});
 for(const current of ['invalid',JSON.stringify({accounts:{}})]){
  const {api,map}=storageFixture({entries:{b1:current,'b1.bak':raw}});api.backupTick();assert.equal(map.get('b1.bak'),raw);
 }
});
test('legacy local identity alone cannot restore an authenticated session',()=>{
 const legacy={u:'legacy',nick:'Fixture',accountOrigin:'local',pw:'legacy-verifier'};
 const raw=JSON.stringify({u:'legacy',user:'legacy',at:Date.now()});
 const {api,map}=storageFixture({entries:{b1:JSON.stringify({accounts:{legacy},lastUser:'legacy'}),b1s:raw,'b1.this':raw}});
 const c={A:null,A0:null,DB:api.DB,view:'welcome',pg:'home',OTURUM:'b1s',LOCAL_OTURUM:'b1.this',getItem:api.getItem,readJson:key=>JSON.parse(api.getItem(key)||'null'),findUser:key=>key==='legacy'?'legacy':null,norm:x=>x};
 vm.createContext(c);vm.runInContext(section('function restoreSession()','/* baska sekmede')+'\nthis.restore=restoreSession;',c);
 assert.equal(c.restore(),false);assert.equal(c.A,null);assert.equal(c.A0,null);assert.equal(c.view,'welcome');
 assert.equal(map.get('b1s'),raw);assert.equal(map.get('b1.this'),raw);assert.equal(api.DB.lastUser,'legacy');
});
test('legacy password migration validates salted PBKDF2 and rejects wrong passwords',async()=>{
 const context=vm.createContext({crypto:webcrypto,TextEncoder,Uint8Array,rndHex:()=> 'fixture-salt'});
 vm.runInContext(section('const sha=','const AY=')+'\n'+section('async function hashPw(','async function setPw(')+'\nthis.api={hashPw,pwMatch,sha};',context);
 const {hashPw,pwMatch,sha}=context.api;
 const first=await hashPw('fixture-password','salt-a'),second=await hashPw('fixture-password','salt-b');
 assert.match(first.pw,/^p2\$salt-a\$[a-f0-9]{64}$/);assert.notEqual(first.pw,second.pw);
 assert.equal(await pwMatch(first,'fixture-password'),true);assert.equal(await pwMatch(first,'wrong-password'),false);
 assert.equal(await pwMatch({pw:await sha('fixture-password')},'fixture-password'),true);
});
test('cloud payload excludes local password verifier and salt without mutating the original',()=>{
 const payload=new Function(section('function cloudProfilePayload(','// Durable snapshots')+'\nreturn cloudProfilePayload;')();
 const account={authUid:'fixture',pw:'legacy',salt:'legacy-salt',tasks:[{t:'saved'}]};
 const result=payload(account);assert.equal(result.pw,'');assert.ok(!('salt' in result));
 assert.equal(account.pw,'legacy');assert.equal(account.salt,'legacy-salt');assert.deepEqual(result.tasks,account.tasks);
});
const stopwatch=new Function(section('function stopwatchFormat(','function usernameSuggestions(')+'\nreturn stopwatchFormat;')();
for(const [ms,expected] of [[0,'00:00,00'],[1234,'00:01,23'],[59999,'00:59,99'],[60000,'01:00,00'],[3601234,'60:01,23']]){
 test('stopwatch format: '+ms+' milliseconds',()=>assert.equal(stopwatch(ms),expected));
}
test('invalid elapsed values are safely clamped',()=>{for(const v of [-100,NaN,Infinity])assert.equal(stopwatch(v),'00:00,00')});
test('the production boot does not use the isolated sample identity',()=>{
 assert.match(source,/view='welcome';pg='home';A=null;\s*applyTheme\(\);renderAppOrAuth\(\);\s*bootstrapCloudAuth\(\);/);
 assert.doesNotMatch(source,/previewParams|sample@example\.invalid/);
});
test('retired prototype URLs still point to the active root',()=>{
 const {redirects}=JSON.parse(read('vercel.json'));
 for(const name of ['deneme.html','deneme_final.html','demo.html','patch9.py']){
  const rule=redirects.find(x=>x.source==='/'+name);assert.ok(rule,name);assert.equal(rule.destination,'/');
 }
});
