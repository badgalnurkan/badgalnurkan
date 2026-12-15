'use strict';
const assert=require('node:assert/strict');
module.exports=async function slides(browser,engine){
 const page=await browser.newPage({viewport:{width:375,height:812},serviceWorkers:'block'});
 const errors=[];page.setDefaultTimeout(8000);
 await page.addInitScript(()=>localStorage.setItem('iydu.storage-notice.v1','test'));
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 const visit=key=>page.goto('http://127.0.0.1:4173/review-app.html?lang=en&page='+key);
 const touch=engine==='chromium'?await page.context().newCDPSession(page):null;
 if(touch)await touch.send('Emulation.setTouchEmulationEnabled',{enabled:true});
 const point=(type,x,y)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 const slide=async(selector,from,to,mid)=>{
  const items=page.locator(selector);console.log("Sliding",engine,selector,from,to);
  await items.nth(from).click({trial:true,timeout:12000});await page.waitForTimeout(360);
  const a=await items.nth(from).boundingBox(),b=await items.nth(to).boundingBox();
  const x=a.x+a.width/2,y=a.y+a.height/2,end=b.x+b.width/2;
  if(touch){
   await point('touchStart',x,y);await point('touchMove',(x+end)/2,y);
   await page.waitForTimeout(80);if(mid)await mid();
   await point('touchMove',end,y);await point('touchEnd');return;
  }
  await page.mouse.move(x,y);await page.mouse.down();
  await page.mouse.move((x+end)/2,y,{steps:4});
  if(mid)await mid();
  await page.mouse.move(end,y,{steps:4});await page.mouse.up();
 };
 try{
  await visit('welcome-google');
  await page.evaluate(()=>{
   window.frameGaps=[];
   let last=performance.now();
   requestAnimationFrame(function sample(now){
    if(now>last)window.frameGaps.push(now-last);
    last=now;
    if(window.frameGaps.length<120)requestAnimationFrame(sample);
   });
  });
  await slide('.iy-language-switch button',0,1,async()=>{
   const widths=await page.locator('.language-ghost').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().width));
   assert.ok(widths.length&&widths.every(w=>w>=5));
  });
  await page.waitForFunction(()=>DB.lang==='tr');
  await slide('.iy-language-switch button',1,0);
  await page.waitForFunction(()=>DB.lang==='en');
  await slide('.welcome-identity-choices button',0,1,async()=>{
   const opacity=await page.locator('.welcome-account-copy').evaluate(el=>Number(getComputedStyle(el).opacity));
   assert.ok(opacity>0&&opacity<1);
  });
  await page.locator('.welcome-account-prompt').waitFor({state:'detached'});
  const timings=await page.evaluate(()=>{
   const frames=window.frameGaps.slice().sort((a,b)=>a-b);
   return {samples:frames.length,median:frames[Math.floor(frames.length*.5)],p95:frames[Math.floor(frames.length*.95)],over50:frames.filter(ms=>ms>50).length};
  });
  assert.ok(timings.samples>0);
  console.log('Welcome frame intervals (ms)',engine,JSON.stringify(timings));
  await visit('welcome-google');
  await slide('.welcome-identity-choices button',1,0);
  await page.locator('#login-submit').waitFor();
  await page.waitForTimeout(400);
  const preview=async()=>page.evaluate(()=>{
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
   function color(el){
    ctx.fillStyle=getComputedStyle(el).backgroundColor;
    ctx.fillRect(0,0,1,1);
    return ctx.getImageData(0,0,1,1).data[0];
   }
   return [color(document.body),color(document.querySelector('.welcome-refresh')||document.body)];
  });
  let loginMid;
  await slide('.login-top .theme-choice',0,1,async()=>{loginMid=await preview()});
  assert.ok(loginMid[0]>80&&loginMid[0]<190,'login has an intermediate canvas');
  await page.waitForFunction(()=>curTheme()==='black');
  await slide('.login-top .iy-language-switch button',0,1);
  await page.waitForFunction(()=>DB.lang==='tr');
  await slide('.login-top .iy-language-switch button',1,0);
  await page.waitForFunction(()=>DB.lang==='en');
  await page.locator('#p').fill('');await page.locator('#login-submit').click();
  await page.locator('#p[aria-invalid=true]').waitFor();
  await page.locator('#u').fill('');
  await page.locator('#login-submit').click();
  for(const id of ['u','p'])assert.match(await page.locator('#error-'+id).innerText(),/cannot be empty/);
  await page.locator('#u').fill('test@example.invalid');
  await page.locator('#p').fill('short');
  await page.locator('.password-toggle').click();
  assert.equal(await page.locator('#p').getAttribute('type'),'text');
  await page.locator('#login-submit').click();
  assert.match(await page.locator('#error-p').innerText(),/8 characters/);
  await visit('welcome');
  await page.evaluate(()=>setTheme('white'));
  for(const [from,to] of [[0,1],[1,0]]){
   await slide('#theme-anchor .theme-choice',from,to,async()=>{
    const current=await preview();
    assert.ok(current.every(v=>Math.abs(loginMid[0]-v)<20),'both welcome surfaces match login halfway '+JSON.stringify([loginMid,current]));
    assert.equal(await page.evaluate(()=>curTheme()),from?'black':'white');
   });
   assert.equal(await page.evaluate(()=>curTheme()),to?'black':'white');
   assert.equal(await page.locator('body.theme-preview').count(),0);
  }
  await visit('home');
  await page.evaluate(()=>{A.projects[0].archivedAt=Date.now();A.projects[0].reminderEnabled=false;showTimedArchive('projects')});
  for(const done of [true,false]){
   await page.locator('[data-archived]').nth(done?0:1).click();
   assert.equal(await page.evaluate(()=>A.projects[0].completedReminder),done);
  }
  await page.evaluate(()=>closeModal('timed-archive-modal'));
  await page.waitForSelector('#timed-archive-modal',{state:'detached'});
  await slide('#nav-aside a[data-k]',0,1);
  await page.locator('#focus-toggle').waitFor();
  for(const label of ['Pause','Resume','Pause']){
   await page.evaluate(()=>{pS();closePomoOverlay()});
   assert.equal(await page.locator('#focus-toggle').textContent(),label);
  }
  await page.evaluate(()=>{pR();A.focusHistory=Array.from({length:11},(_,i)=>({at:Date.now()-86400000*i,seconds:1200,completed:true}));P.pomo()});
  assert.equal(await page.locator('.focus-history .iy-folder .focus-day').count(),11);
  await page.evaluate(()=>{
   const folder=document.querySelector('.focus-history .iy-folder');
   folder.open=true;
   folder.querySelector('input').value='My <folder>';
   folder.querySelector('form').requestSubmit();
   P.pomo();
  });
  assert.equal(await page.locator('.focus-history .folder-label').first().textContent(),'My <folder>');
  await page.evaluate(()=>{pg='rep';P.rep()});
  await page.locator('.iyv-subnav + .iy-report-overview').waitFor();
  await page.evaluate(()=>{pg='todo';A.backlog=Array(11).fill('Later');P.todo()});
  assert.equal(await page.locator('.backlog-archive .iy-folder .task').count(),1);
  await page.evaluate(()=>{A.u='a'.repeat(20);A.nick='X'.repeat(40);pg='set';P.set()});
  await slide('#mn .iy-language-switch button',0,1);
  await page.waitForFunction(()=>DB.lang==='tr');
  for(const [width,height] of [[320,568],[375,812],[430,932],[844,390],[768,1024],[1440,900],[1920,1080],[3840,2160]]){
   await page.setViewportSize({width,height});
   await page.waitForTimeout(250);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),engine+' settings overflow '+width);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',engine,'v1.3.9 sliders, pause/resume, folders, reports and 8 settings viewports');
 }finally{await page.close()}
};
