'use strict';
const assert=require('node:assert/strict');
module.exports=async function verifyWelcomeIdentityChoice(browser){
 for(const lang of ['en','tr']){
  const yes=lang==='tr'?'Evet':'Yes',no=lang==='tr'?'Hayır':'No';
  const page=await browser.newPage({viewport:{width:375,height:812},reducedMotion:lang==='tr'?'reduce':'no-preference',serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   // All accounts and API responses in this test are synthetic.
   await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
   await page.goto('http://127.0.0.1:4173/');
   await page.locator('#welcome-continue').waitFor();
   const setup=async()=>page.evaluate(lang=>{
    A=null;view='welcome';pg='home';DB.lang=lang;
    DB.accounts={fixture:{u:'fixture',nick:'Long remembered account name',authUid:'fixture-id',loginMethod:'google',email:'fixture@example.invalid'}};
    DB.lastUser='fixture';welcomeDismissedAccount='';skipRem=false;loginDat={u:'',p:''};renderAppOrAuth();
   },lang);
   await setup();
   const prompt=page.locator('.welcome-account-prompt');
   const before=await page.evaluate(()=>JSON.stringify(DB.accounts));
   for(const width of [205,320,375,768,1440]){
    await page.setViewportSize({width,height:812});
    const fits=await page.evaluate(()=>['.welcome-identity-choices','.welcome-identity-yes','.welcome-identity-no'].every(sel=>{const r=document.querySelector(sel).getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.height>=44}));
    assert.ok(fits,'Choice fits '+width);
   }
   await page.setViewportSize({width:375,height:812});
   await prompt.getByRole('button',{name:yes,exact:true}).click();
   await page.locator('#u').waitFor();
   assert.equal(await page.locator('#u').inputValue(),'fixture');assert.equal(await page.locator('#p').inputValue(),'');
   assert.equal(await page.evaluate(()=>A),null);assert.equal(await page.evaluate(()=>JSON.stringify(DB.accounts)),before);
   await page.locator('#p').fill('synthetic-unsubmitted-password');
   const field=await page.locator('#p').elementHandle();
   const theme=await page.evaluate(()=>curTheme()==='black'?'white':'black');
   await page.locator('.login-top [data-theme="'+theme+'"]').click();
   assert.equal(await page.locator('.login-top [data-theme="'+theme+'"]').getAttribute('aria-pressed'),'true');
   assert.ok(await field.evaluate(el=>el.isConnected),'theme preserves the original form');
   assert.equal(await page.locator('#p').inputValue(),'synthetic-unsubmitted-password');
   if(lang==='en')assert.equal(await page.locator('.login-wrap .iy-theme-blinds').count(),1);
   await page.locator('.login-top .iy-language-switch button').nth(lang==='tr'?0:1).click();
   assert.equal(await page.locator('.login-top .iy-language-switch').getAttribute('data-language'),lang==='tr'?'en':'tr');
   assert.equal(await page.locator('#p').inputValue(),'synthetic-unsubmitted-password');
   await setup();
   await prompt.getByRole('button',{name:no,exact:true}).click();
   await prompt.waitFor({state:'detached'});
   assert.equal(await page.evaluate(()=>view),'welcome');
   assert.equal(await page.locator('#welcome-continue').getAttribute('data-user'),'');
   assert.equal(await page.locator('.welcome-manual-signin').count(),0);
   assert.doesNotMatch(await page.locator('.welcome-copy').innerText(),/fixture@example|@fixture|Long remembered account name/);
   assert.equal(await page.evaluate(()=>JSON.stringify(DB.accounts)),before);
   await page.evaluate(()=>renderAppOrAuth());
   assert.equal(await prompt.count(),0,'dismissal survives UI rerender');
   assert.doesNotMatch(await page.locator('.welcome-copy').innerText(),/fixture@example|@fixture|Long remembered account name/);
   await page.locator('#welcome-continue').click();
   await page.locator('#u').waitFor();assert.equal(await page.locator('#u').inputValue(),'');
   assert.equal(await page.evaluate(()=>A),null);assert.equal(await page.evaluate(()=>JSON.stringify(DB.accounts)),before);
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 }
 console.log('PASS: welcome Yes/No, five widths, Turkish/English, reduced motion, neutral login and account retention');
 const desktop=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference',serviceWorkers:'block'});
 try{
  await desktop.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await desktop.goto('http://127.0.0.1:4173/review-app.html?lang=tr&page=home');
  const nav=desktop.locator('#nav-aside'),lens=nav.locator('.iyv-nav-lens');
  await lens.waitFor();
  await desktop.waitForFunction(()=>!document.querySelector('#nav-aside').classList.contains('intro'));
  await desktop.evaluate(()=>document.fonts.ready);
  const row=key=>nav.locator('a[data-k="'+key+'"]');
  const point=async key=>{const r=await row(key).boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2}};
  // An active timer/draft is not changed while the lens is being previewed.
  const before=await desktop.evaluate(()=>JSON.stringify(A));
  const from=await point('home'),to=await point('rep');
  const y0=await lens.evaluate(el=>parseFloat(el.style.getPropertyValue('--iyv-y')));
  await desktop.mouse.move(from.x,from.y);await desktop.mouse.down();
  await desktop.mouse.move(to.x,to.y,{steps:12});
  await nav.locator('.iyv-lens-preview[data-k="rep"]').waitFor();
  assert.equal(await desktop.evaluate(()=>pg),'home','drag preview does not navigate');
  assert.equal(await row('home').getAttribute('aria-current'),'page');
  assert.equal(await desktop.evaluate(()=>JSON.stringify(A)),before,'drag preview does not edit profile');
  assert.ok(await lens.evaluate(el=>parseFloat(el.style.getPropertyValue('--iyv-y')))>y0);
  await desktop.mouse.up();
  await row('rep').waitFor();await desktop.waitForFunction(()=>pg==='rep'&&document.querySelector('a[data-k="rep"]').classList.contains('on'));
  assert.equal(await row('rep').getAttribute('aria-current'),'page');
  // Drag off the rail and release: no navigation and lens restores selected item.
  const end=await point('rep'),next=await point('pc');
  await desktop.mouse.move(end.x,end.y);await desktop.mouse.down();await desktop.mouse.move(next.x,next.y,{steps:9});
  await desktop.mouse.move(next.x+300,next.y,{steps:4});await desktop.mouse.up();
  assert.equal(await desktop.evaluate(()=>pg),'rep');
  assert.equal(await nav.evaluate(el=>el.classList.contains('is-lens-dragging')),false);
  // A mouse release away from an unstarted gesture must not create a later ghost drag.
  const current=await point('rep');
  await desktop.mouse.move(current.x,current.y);await desktop.mouse.down();
  await desktop.mouse.move(current.x+300,current.y);await desktop.mouse.up();
  await desktop.mouse.move(next.x,next.y,{steps:4});
  assert.equal(await nav.evaluate(el=>el.classList.contains('is-lens-dragging')),false);
  assert.equal(await desktop.evaluate(()=>pg),'rep');
  // Keyboard is a non-drag alternative; mobile dock is unaffected.
  await row('rep').focus();await desktop.keyboard.press('ArrowUp');
  await desktop.waitForFunction(()=>pg==='pc');assert.equal(await row('pc').getAttribute('aria-current'),'page');
  await desktop.setViewportSize({width:375,height:812});
  assert.equal(await lens.isVisible(),false);
 }finally{await desktop.close()}
 console.log('PASS: desktop glass lens drag preview, release, cancel, keyboard and mobile separation');

};
