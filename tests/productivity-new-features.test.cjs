'use strict';
const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
function part(a,b){const from=html.indexOf(a),to=html.indexOf(b,from+a.length);assert.ok(from>=0&&to>from,'Missing '+a);return html.slice(from,to)}
function context(extra={}){const c={DB:{lang:'en'},A:{day:'2026-11-24',tasks:[],plans:{},hist:{},focusHistory:[]},P:{todo(){}},today:()=> '2026-11-24',
 tr:()=>c.DB.lang==='tr',t:key=>key,esc:x=>String(x),recordActivity(){c.saves++},saves:0,
 allTodayTasksArchived:()=>false,ensurePlans(){c.A.plans||={}},toast(){},Math:Object.assign(Object.create(Math),{random:()=>0}),
 addD:(day,n)=>new Date(Date.parse(day+'T00:00:00Z')+n*86400000).toISOString().slice(0,10),
 istanbulDayKey:d=>d?new Date(new Date(d).getTime()+10800000).toISOString().slice(0,10):'2026-11-24',
 rndHex:()=>String(Math.random()),...extra};vm.createContext(c);return c}
test('daily fact is stable within a day and comes with a source URL',()=>{
 const c=context();vm.runInContext(part('const DAILY_FACTS=[','P.home=()=>{')+'this.fact=dailyFactFor;',c);
 const one=c.fact('2026-11-24'),two=c.fact('2026-11-24');
 assert.equal(one,two);assert.match(one.url,/^https:\/\//);assert.ok(one.en&&one.tr&&one.source);
 c.DB.lang='tr';assert.match(c.dailyFactCard(),/Günün bilgisi/);
});
test('random suggestions avoid duplicates without editing existing tasks',()=>{
 const c=context();c.A.tasks=[{t:'Keep',s:'done'}];
 vm.runInContext(part('const TASK_SUGGESTIONS=','/* sis: tamamlanmamis gecmis gunler */'),c);
 assert.equal(c.suggestRandomTask(),true);
 assert.equal(c.A.tasks[0].t,'Keep');assert.equal(c.A.tasks.length,2);
 assert.equal(c.A.tasks[1].s,'');assert.equal(c.saves,1);
 assert.equal(c.suggestRandomTask(),true);assert.notEqual(c.A.tasks[1].t,c.A.tasks[2].t);
});
test('suggestions rotate after deletion and skip recent task history',()=>{
 const c=context();
 c.A.hist['2026-11-23']=[{t:'Read for 15 minutes'}];
 vm.runInContext(part('const TASK_SUGGESTIONS=','/* sis: tamamlanmamis gecmis gunler */'),c);
 const suggested=new Set();
 for(let i=0;i<24;i++){
  assert.equal(c.suggestRandomTask(),true);
  const task=c.A.tasks.pop().t;
  assert.notEqual(task,'Read for 15 minutes');
  assert.equal(suggested.has(task),false);
  suggested.add(task);
 }
});
test('suggestions go to tomorrow only after today has been archived',()=>{
 const c=context({allTodayTasksArchived:()=>true});
 vm.runInContext(part('const TASK_SUGGESTIONS=','/* sis: tamamlanmamis gecmis gunler */'),c);
 assert.equal(c.suggestRandomTask(),true);
 assert.equal(c.A.tasks.length,0);assert.equal(c.A.plans['2026-11-25'].length,1);
});
test('focus insights count completed sessions only and stay within the last thirty days',()=>{
 const c=context();vm.runInContext(part('function focusPatternSummary(','function focusHistoryCard(){'),c);
 const current=Date.parse('2026-11-24T12:00:00+03:00'),old=Date.parse('2026-10-01T12:00:00+03:00');
 const records=[{at:current,seconds:900,completed:true},{at:current,seconds:900,completed:false},{at:old,seconds:1000,completed:true}];
 const pattern=c.focusPatternSummary(records);
 assert.equal(pattern.hour[1],1);
 c.A.hist={'2026-11-20':[{t:'one',done:false},{t:'two',done:true},{t:'three',done:false}]};
 assert.equal(c.focusPatternSummary(records).heavy.unfinished,2);
});

test('48 source-linked daily facts rotate without repeats and use Istanbul midnight',()=>{
 const facts=require('../daily-facts.js');assert.equal(facts.count,48);
 const unique=new Set();
 for(let i=0;i<48;i++){const day=new Date(Date.UTC(2026,11,1+i)).toISOString().slice(0,10),{fact}=facts.select(day);assert.ok(fact[0]&&fact[1]&&fact[2]);assert.match(fact[3],/^https:\/\//);unique.add(fact[0]);assert.match(facts.card(day,true),new RegExp('data-day="'+day+'"'))}
 assert.equal(unique.size,48);
 assert.equal(facts.dayKey(new Date('2026-12-06T20:59:59Z')),'2026-12-06');assert.equal(facts.dayKey(new Date('2026-12-06T21:00:00Z')),'2026-12-07');
 assert.notEqual(facts.select('2026-12-06').fact[0],facts.select('2026-12-07').fact[0]);
});
test('daily news rejects mismatched day before network access and disables cross-midnight caching',async()=>{
 const handler=require('../api/daily-fact.js');let cache,status,payload;
 await handler({method:'GET',query:{day:'2000-01-01',lang:'tr'}},{setHeader(k,v){if(k==='Cache-Control')cache=v},status(n){status=n;return this},json(v){payload=v}});
 assert.equal(cache,'no-store');assert.equal(status,200);assert.equal(payload.day,require('../daily-facts.js').dayKey());assert.equal(payload.title,undefined);
});
test('bilingual original quote pools contain 60 unique entries and follow the Istanbul date',()=>{
 const c=context();vm.runInContext(part('const Q_EN=','const RQ_EN=')+part('const quoteFor=','const rqFor=')+'this.pool=quoteFor;this.quote=getDailyQuoteIn;',c);
 const tr=c.pool('tr'),en=c.pool('en');assert.equal(tr.length,60);assert.equal(en.length,60);assert.equal(new Set(tr).size,60);assert.equal(new Set(en).size,60);
 const values=new Set();for(let i=0;i<60;i++)values.add(c.quote('tr',new Date(Date.UTC(2026,11,1+i)).toISOString().slice(0,10)));assert.equal(values.size,60);
});
test('welcome version is aligned with package metadata',()=>{
 const version=require('../package.json').version;assert.match(html,new RegExp("const SITE_VERSION='"+version.replace(/\./g,'\\.')+"'"));assert.ok(html.includes('v.${SITE_VERSION}'));
});

test('matching daily news requests cache only until Istanbul midnight, unlike stale day queries',async()=>{
 const vm=require('node:vm'),source=fs.readFileSync('api/daily-fact.js','utf8');
 const now=Date.parse('2026-12-07T20:59:40Z');
 const fixedDate=class extends Date{static now(){return now}};
 const c={require:path=>require('../daily-facts.js'),module:{exports:{}},Date:fixedDate,URL,AbortSignal,fetch:async()=>({ok:false})};
 vm.createContext(c);vm.runInContext(source,c);
 let cache,payload;await c.module.exports({method:'GET',query:{day:'2026-12-07',lang:'tr'}},{setHeader(k,v){if(k==='Cache-Control')cache=v},status(){return this},json(v){payload=v}});
 assert.equal(payload.day,'2026-12-07');assert.equal(cache,'public, max-age=20, s-maxage=20');
});

test('daily news filters the actual Istanbul publication date in both languages',()=>{
 const {item}=require('../api/daily-fact.js'),now=Date.parse('2026-12-07T01:00:00+03:00');
 const article=(title,host,at)=>'<item><title>'+title+'</title><link>https://'+host+'/article</link><pubDate>'+new Date(at).toUTCString()+'</pubDate></item>';
 for(const host of ['www.aa.com.tr','www.trthaber.com','www.bbc.com']){
  const yesterday=article('Yesterday',host,'2026-12-06T23:59:59+03:00'),today=article('Today',host,'2026-12-07T00:00:00+03:00'),future=article('Future',host,'2026-12-07T02:00:00+03:00');
  assert.equal(item(yesterday,[host],now),null);assert.equal(item(future,[host],now),null);assert.equal(item(yesterday+future+today,[host],now).title,'Today');
 }
});
test('daily news UI ignores stale, cross-language and future articles',async()=>{
 const code=fs.readFileSync('daily-facts.js','utf8'),now=Date.parse('2026-12-07T02:00:00+03:00');
 const Fixed=class extends Date{static now(){return now}};
 let slot,payload,requests=[];
 const c={Date:Fixed,Intl,URL,AbortSignal,document:{querySelector(){return slot},createElement(){return {}},createTextNode(s){return s}},fetch:async url=>{requests.push(url);return {ok:true,json:async()=>payload}},module:{exports:{}}};vm.createContext(c);vm.runInContext(code,c);
 const facts=c.module.exports,day='2026-12-07';
 const make=lang=>({hidden:true,isConnected:true,textContent:'',closest(){return {dataset:{day,lang}}},replaceChildren(...children){this.children=children}});
 const base={day,lang:'en',title:'Today',source:'BBC',link:'https://www.bbc.com/news/test',published:'2026-12-06T21:00:00Z'};
 payload=base;slot=make('en');facts.refresh(day,false);await new Promise(setImmediate);assert.equal(slot.children[1].textContent,'Today');
 payload={...base,lang:'tr',published:'2026-12-06T20:59:59Z'};slot=make('tr');facts.refresh(day,true);await new Promise(setImmediate);assert.match(slot.textContent,/Bugüne ait/);assert.equal(slot.children,undefined);
 assert.equal(requests.length,2);assert.ok(requests[0].includes('lang=en')&&requests[1].includes('lang=tr'));
});
