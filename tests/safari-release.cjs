'use strict';
const {exercise,sizes,englishExercise}=require('./release.browser.cjs');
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
  await request('/url',{url:'http://127.0.0.1:4173/review-app.html?lang=en&page=pomo&date=2026-12-20'});
  const js=script=>request('/execute/sync',{script,args:[]});
  assert.equal(await js('return ('+exercise.toString()+')()'),true);
  console.log('PASS Safari release interactions including Pomodoro note management');
  await request('/url',{url:'http://127.0.0.1:4173/review-app.html?lang=tr&page=todo&date=2026-12-20'});
  assert.equal(await js(`
   A.tasks=[];A.completedBatches={};A.plans={};A.backlog=['A','B','C','D','E','F','G','H'];A.backlogArchive=['Keep'];P.todo();
   document.querySelector('.backlog-active button.move-all-today').click();
   if(A.backlog.length||A.backlogArchive[0]!=='Keep'||A.tasks.length!==8)return false;
   for(let n=1;n<=8;n++){
    document.querySelector('#tl .ck:not(.on)').click();
    if(document.querySelector('#plan-input').disabled!==(n<8))return false;
   }
   return true;`),true);
  console.log('PASS Safari backlog and all eight tasks');
  await request('/url',{url:'http://127.0.0.1:4173/review-app.html?lang=tr&page=home&date=2026-12-20'});
  assert.ok(await request('/execute/async',{script:`
   const done=arguments[arguments.length-1],until=Date.now()+6000;
   const check=()=>{if(location.search.includes('page=home')&&document.body.dataset.previewReady)return done(true);
    if(Date.now()>=until)return done(false);setTimeout(check,60)};
   check();`,args:[]}), 'Safari home loaded');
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
  }
 }finally{if(path)await request('').catch(()=>{});driver.kill();server.kill()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
