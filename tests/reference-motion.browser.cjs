'use strict';
const assert=require('node:assert/strict');
const origin='http://127.0.0.1:4173';
const sizes=[[320,568],[375,812],[430,932],[844,390],[768,1024],[1440,900],[1920,1080],[3840,2160]];

module.exports=async function verifyReferenceMotion(browser,engine){
 const errors=[];
 async function openPage(viewport,hasTouch=false){
  const page=await browser.newPage({viewport,hasTouch,reducedMotion:'no-preference',serviceWorkers:'block'});
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  await page.addInitScript(()=>localStorage.setItem('iydu.storage-notice.v1','test'));
  return page;
 }
 if(engine!=='firefox'){
  const phone=await openPage({width:320,height:568},true);
  try{
   await phone.goto(origin+'/review-app.html?page=welcome&lang=en');
   await phone.locator('.welcome-refresh h1 .iy-headline-letter').first().tap();
   await phone.waitForFunction(()=>[...document.querySelectorAll('.iy-headline-emphasis')].some(node=>node.getAnimations().length));
   await phone.waitForFunction(()=>[...document.querySelectorAll('.iy-headline-emphasis')].every(node=>!node.getAnimations().length));
  }finally{await phone.close()}
 }
 const page=await openPage({width:1440,height:900});
 try{
  await page.goto(origin+'/review-app.html?page=welcome&lang=en');
  const heading=page.locator('.welcome-refresh h1'),glyph=heading.locator('.iy-headline-letter').first();
  await page.mouse.move(0,0);
  await glyph.hover();
  await page.waitForFunction(()=>Number(document.querySelector('.iy-headline-emphasis').style.fontWeight)>625);
  await page.mouse.move(0,0);
  await page.waitForFunction(()=>document.querySelector('.iy-headline-emphasis').style.fontWeight==='');
  assert.equal(await heading.getAttribute('aria-label'),'Improvin’ your day.');
  for(const [width,height] of sizes){
   await page.setViewportSize({width,height});
   assert.ok(await heading.evaluate(el=>[...el.querySelectorAll('.iy-headline-word')].every(word=>{
    const rect=word.getBoundingClientRect();return rect.left>=-1&&rect.right<=innerWidth+1;
   })),engine+' heading fits '+width+'×'+height);
  }

  await page.goto(origin+'/review-app.html?page=home&lang=en');
  const quote=page.locator('.iyv-quote-tab').nth(1),marker=page.locator('.iy-quote-marker.is-reading');
  for(const [width,height] of sizes){
   await page.setViewportSize({width,height});
   await quote.click();
   await marker.waitFor();
   assert.ok(await quote.evaluate(el=>{
    const rect=el.getBoundingClientRect();
    return rect.left>=-1&&rect.right<=innerWidth+1&&document.documentElement.scrollWidth<=innerWidth+1;
   }),engine+' quote fits '+width+'×'+height);
  }
  const firstPosition=await marker.evaluate(el=>el.style.transform);
  await page.waitForFunction(value=>{
   const current=document.querySelector('.iy-quote-marker.is-reading');
   return current&&current.style.transform!==value;
  },firstPosition);
  const other=page.locator('.iyv-quote-tab').first();
  await other.press('Enter');
  await other.locator('.iy-quote-marker.is-reading').waitFor();
  assert.equal(await page.locator('.iy-quote-marker').count(),1);
  await page.emulateMedia({reducedMotion:'reduce'});
  await quote.click();
  assert.equal(await page.locator('.iy-quote-marker').count(),0);

  await page.setViewportSize({width:320,height:568});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto(origin+'/');
  await page.evaluate(()=>{
   const email='ui-test@example.invalid';
   pendingSignup={email,username:'ui-test',nextResendAt:0};view='signup-code';renderAppOrAuth();
   window.otpTokens=[];
   sb=(_,options)=>{
    otpTokens.push(options.body.token);
    return new Promise((resolve,reject)=>{
     window.rejectOtp=()=>reject({code:'otp_expired'});
     window.acceptOtp=()=>resolve({access_token:'mock',user:{id:'fixture',email,email_confirmed_at:new Date().toISOString()}});
    });
   };
   activateCloudUser=async()=>{window.otpActivated=true;return null};
  });
  const code=page.locator('#signup-code-input'),cells=page.locator('.iy-otp-cell'),badge=page.locator('.iy-otp-success');
  await code.fill('654321');
  assert.equal(await cells.count(),6);
  await code.press('Enter');
  await page.waitForFunction(()=>typeof rejectOtp==='function');
  assert.equal(await badge.count(),0);
  await page.evaluate(()=>rejectOtp());
  await page.waitForFunction(()=>document.getElementById('signup-code-input').getAttribute('aria-invalid')==='true');
  assert.equal(await badge.count(),0);
  await code.fill('01234567');
  assert.equal(await cells.count(),8);
  assert.equal(await code.getAttribute('aria-invalid'),null);
  for(const [width,height] of sizes){
   await page.setViewportSize({width,height});
   assert.ok(await cells.evaluateAll(elements=>elements.every(el=>{
    const rect=el.getBoundingClientRect();return rect.width>0&&rect.left>=-1&&rect.right<=innerWidth+1;
   })),engine+' OTP cells fit '+width+'×'+height);
  }
  await page.setViewportSize({width:320,height:568});
  await code.press('Enter');
  await page.waitForFunction(()=>otpTokens.length===2);
  assert.equal(await badge.count(),0);
  await page.evaluate(()=>acceptOtp());
  await badge.filter({hasText:'✓ Verified'}).waitFor();
  assert.ok(await badge.evaluate(el=>el.getBoundingClientRect().right<=innerWidth+1));
  await page.waitForFunction(()=>window.otpActivated===true);
  assert.deepEqual(await page.evaluate(()=>otpTokens),['654321','01234567']);
  assert.deepEqual(errors,[]);
  console.log('PASS '+engine+': title interaction, quote playback and OTP fit at eight sizes; confirmation requires server approval and preserves six/eight digit input');
 }finally{await page.close()}
};
