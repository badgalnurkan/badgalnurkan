'use strict';
const {exercise,sizes,englishExercise,dayReminderExercise}=require('./release.browser.cjs');
const {spawn}=require('node:child_process');
const assert=require('node:assert/strict');
async function run(){
 const driver=spawn('/usr/bin/safaridriver',['-p','4444'],{stdio:'inherit'});
 const server=spawn('python3',['-m','http.server','4173','--bind','127.0.0.1','--directory','dist']);
 let path='';
 async function request(route,body){
  const r=await fetch('http://127.0.0.1:4444'+path+route,{method:body?'POST':route?'GET':'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const {value}=await r.json();if(!r.ok||value?.error)throw Error(value?.message||r.statusText);return value;
 }
 try{
  for(let n=0;n<60;n++){
   try{await request('/status');await fetch('http://127.0.0.1:4173/');break}catch{await new Promise(r=>setTimeout(r,500))}
  }
  const session=await request('/session',{capabilities:{alwaysMatch:{browserName:'safari'}}});
  path='/session/'+session.sessionId;
  console.log(session.capabilities.browserName,session.capabilities.browserVersion);
  const js=script=>request('/execute/sync',{script,args:[]});
  async function visit(page,lang){
   const rev='safari-'+page;
   await request('/url',{url:'http://127.0.0.1:4173/review-app.html?lang='+lang+'&page='+page+'&date=2026-12-20&rev='+rev});
   const ready=await request('/execute/async',{script:`
    const done=arguments[arguments.length-1],until=Date.now()+12000;
    const check=()=>{
     if(document.body?.dataset.previewReady===${JSON.stringify(rev)}&&typeof pg!=='undefined'&&pg===${JSON.stringify(page)}&&typeof A!=='undefined'&&A&&A.day===today())return done(true);
     if(Date.now()>=until)return done(false);setTimeout(check,60)};
    check();`,args:[]});
   assert.ok(ready,'Safari fixture not ready: '+page);
  }
  await visit('pomo','en');
  assert.equal(await js('return ('+exercise.toString()+')()'),true);
  console.log('PASS Safari release interactions including Pomodoro note management');
  await visit('todo','tr');
  const backlog=await js(`
   A.tasks=[];A.completedBatches={};A.plans={};A.backlog=['A','B','C','D','E','F','G','H'];A.backlogArchive=['Keep'];P.todo();
   const state=()=>({page:pg,day:A.day,today:today(),english:IYE.active(),backlog:A.backlog.slice(),archive:A.backlogArchive.slice(),tasks:A.tasks.map(t=>({t:t.t,s:t.s})),planning:tomorrowPlanning(),disabled:document.querySelector('#plan-input')?.disabled});
   const before=state();
   document.querySelector('.backlog-active button.move-all-today').click();
   const moved=state(),steps=[];
   if(moved.backlog.length||moved.archive.join(',')!=='Keep'||moved.tasks.map(t=>t.t).join(',')!=='A,B,C,D,E,F,G,H'||moved.disabled!==true)return {before,moved,steps};
   for(let n=1;n<=8;n++){
    const button=document.querySelector('#tl .ck:not(.on)');
    if(!button)break;
    button.click();steps.push(state());
   }
   return {before,moved,steps};`);
  assert.deepEqual(backlog.moved.backlog,[],JSON.stringify(backlog));
  assert.deepEqual(backlog.moved.archive,['Keep'],JSON.stringify(backlog));
  assert.deepEqual(backlog.moved.tasks.map(t=>t.t),['A','B','C','D','E','F','G','H'],JSON.stringify(backlog));
  assert.equal(backlog.moved.disabled,true,JSON.stringify(backlog));
  assert.equal(backlog.steps.length,8,JSON.stringify(backlog));
  for(const [i,state] of backlog.steps.entries()){
   assert.equal(state.planning.done,i+1,JSON.stringify(backlog));
   assert.equal(state.planning.total,8,JSON.stringify(backlog));
   assert.equal(state.disabled,i<7,JSON.stringify(backlog));
  }
  console.log('PASS Safari backlog and all eight tasks');
  await visit('home','tr');
  assert.equal(await js('return ('+dayReminderExercise.toString()+')()'),true);
  console.log('PASS Safari Day reminder date and dual validation');
  assert.equal(await js('return ('+englishExercise.toString()+')()'),true);
  console.log('PASS Safari English study and Day isolation');
  await js('IYE.switchTo(false);return true');
  for(const [width,height] of [...sizes,[280,320],[480,840],[834,1194],[1024,768],[1280,800]]){
   const result=await request('/execute/async',{script:`
    const done=arguments[arguments.length-1],frame=document.createElement('iframe');
    frame.style.cssText='border:0;width:${width}px;height:${height}px';
    frame.onload=()=>{const doc=frame.contentDocument;const ok=!!doc.querySelector('#mn')&&doc.documentElement.scrollWidth<=${width}+1;frame.remove();done(ok)};
    frame.src='/review-app.html?lang=en&page=pomo';document.body.append(frame);`,args:[]});
   assert.ok(result,'Safari viewport '+width);console.log('PASS Safari',width,height);
   const reminder=await request('/execute/async',{script:`
    const done=arguments[arguments.length-1],frame=document.createElement('iframe');
    frame.style.cssText='border:0;width:${width}px;height:${height}px';
    frame.onload=()=>{
     const doc=frame.contentDocument,win=frame.contentWindow,until=Date.now()+12000;
     // Same-origin frames share the tab's English-mode sessionStorage. A later
     // frame can already be in English; do not wait for a Day-only launch button.
     const check=()=>{
      const launch=doc.querySelector('.iye-launch button');
      if(!doc.querySelector('#iye-reminders')&&launch)launch.click();
      const card=doc.querySelector('#iye-reminders'),form=card?.querySelector('form'),trigger=form?.querySelector('.iy-date-trigger');
      if(!card||!form||!trigger){
       if(Date.now()<until)return setTimeout(check,60);
       const detail={problem:'missing exam reminder',ready:doc.readyState,english:win.IYE?.active(),text:doc.querySelector('#mn')?.textContent.slice(0,160)};
       frame.remove();return done(detail);
      }
      const c=card.getBoundingClientRect(),style=win.getComputedStyle(card),left=c.left+parseFloat(style.paddingLeft)+parseFloat(style.borderLeftWidth),right=c.right-parseFloat(style.paddingRight)-parseFloat(style.borderRightWidth);
      const fields=[form,trigger,...form.querySelectorAll('.iye-reminder-field,input[type=date]')];
      const outside=fields.map(e=>({name:e.className||e.name,left:e.getBoundingClientRect().left,right:e.getBoundingClientRect().right})).filter(b=>b.left<left-1||b.right>right+1);
      const output={outside,formOverflow:form.scrollWidth>form.clientWidth+1,cardOverflow:card.scrollWidth>card.clientWidth+1,documentOverflow:doc.documentElement.scrollWidth>win.innerWidth+1,dateCount:form.querySelectorAll('.iy-date-trigger').length};
      if(win.IYE?.active())win.IYE.switchTo(false);
      frame.remove();done(output);
     };check();
    };
    frame.src='/review-app.html?lang=en&page=home&date=2026-12-20&rev=safari-reminder-${width}-${height}';document.body.append(frame);`,args:[]});
   assert.deepEqual(reminder,{outside:[],formOverflow:false,cardOverflow:false,documentOverflow:false,dateCount:1},'Safari exam reminder '+width+' '+JSON.stringify(reminder));console.log('PASS Safari exam reminder bounds',width,height);
  }
 }finally{if(path)await request('').catch(()=>{});driver.kill();server.kill()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
