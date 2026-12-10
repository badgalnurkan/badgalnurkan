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
};
