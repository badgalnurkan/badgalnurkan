'use strict';
const assert=require('node:assert/strict');
module.exports=async(browser,engine)=>{
 const page=await browser.newPage({reducedMotion:'reduce'});
 const posts=[];
 await page.addInitScript(()=>localStorage.setItem('iydu.storage-notice.v1','test'));
 await page.route('**/rest/v1/rpc/iydu_username_available',route=>route.fulfill({json:true,headers:{'access-control-allow-origin':'*'}}));
 await page.route('**/auth/v1/signup**',route=>{
  posts.push(route.request().postDataJSON());
  return route.fulfill({status:422,json:{code:'user_already_exists',message:'User already registered'},headers:{'access-control-allow-origin':'*'}});
 });
 try{
  for(const [width,height] of [[320,568],[375,812],[430,932],[844,390],[768,1024],[1440,900],[1920,1080],[3840,2160],[1482,734]]){
   await page.setViewportSize({width,height});await page.goto('http://127.0.0.1:4173/');
   assert.equal(await page.locator('.welcome-screen [data-iydu-turnstile]').count(),0);
   await page.evaluate(()=>{DB.lang='tr';view='forgot';renderAppOrAuth()});
   const bounds=await page.locator('.auth-recovery .box').boundingBox();
   assert.ok(bounds&&bounds.width<=480&&bounds.x>=0&&bounds.x+bounds.width<=width+1);
   assert.ok(Math.abs(bounds.x+bounds.width/2-width/2)<4,engine+' reset form centered at '+width);
   await page.evaluate(()=>{view='login';renderAppOrAuth()});
   await page.waitForFunction(()=>IYTurnstile.ready());
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),engine+' login overflow '+width+'×'+height);
   const widget=await page.locator('.auth-turnstile').boundingBox();
   assert.ok(widget&&widget.x>=0&&widget.x+widget.width<=width+1,engine+' verification overflow '+width+'×'+height);
  }
  await page.evaluate(()=>{view='welcome';renderAppOrAuth()});
  // Pause only the CI test double to inspect the screen before the callback.
  await page.evaluate(()=>{
   const render=window.turnstile.render;
   window.turnstile.render=(el,options)=>{
    window.turnstile.render=render;
    return render(el,{...options,callback:proof=>{
     window.finishCheck=()=>options.callback(proof);
    }});
   };
   view='login';renderAppOrAuth();
  });
  const splash=page.locator('dialog.login-verification');
  await splash.waitFor({state:'visible'});
  assert.match(await splash.innerText(),/Güvenlik doğrulaması yapılıyor/);
  await page.waitForFunction(()=>!!window.finishCheck);
  for(const [width,height] of [[240,280],[280,320],[320,568],[375,812],[430,932],[844,390],[768,1024],[1024,768],[1440,900],[1920,1080],[3840,2160]]){
   await page.setViewportSize({width,height});
   assert.ok(await splash.evaluate(d=>d.open&&d.scrollWidth<=d.clientWidth+1&&d.offsetWidth>=innerWidth-25),engine+' verification screen '+width);
  }
  await page.evaluate(()=>window.finishCheck());
  assert.equal(await splash.isVisible(),false);
  assert.ok(await page.evaluate(()=>IYTurnstile.ready()));
  await page.evaluate(()=>{
   view='welcome';renderAppOrAuth();
   const render=window.turnstile.render;
   window.turnstile.render=(el,options)=>{
    window.turnstile.render=render;
    return render(el,{...options,callback:()=>options['before-interactive-callback']()});
   };
   view='login';renderAppOrAuth();
  });
  await splash.waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>IYTurnstile.ready()),false);
  assert.match(await page.locator('[data-turnstile-status]').innerText(),/Cloudflare/);
  await page.evaluate(()=>{view='welcome';renderAppOrAuth()});
  const retry=page.getByRole('button',{name:'Tekrar dene',exact:true});
  await page.evaluate(()=>{
   let failures=2;
   const render=window.turnstile.render;
   window.turnstile.render=(el,options)=>{
    if(--failures===0)window.turnstile.render=render;
    return render(el,{...options,callback:()=>options['timeout-callback']()});
   };
   view='login';renderAppOrAuth();
  });
  const loginRules=page.locator('.login-wrap .password-guide');
  await loginRules.locator('summary').click();
  assert.equal(await loginRules.locator('p').innerText(),'En az 8 karakter. Tekrar, basit diziler ve kişisel bilgilerden kaçın.');
  await page.locator('#u').fill('person@example.invalid');
  await page.locator('#p').fill('Example-p8');
  await retry.waitFor();
  assert.match(await page.locator('[data-turnstile-status]').innerText(),/zaman aşımına uğradı/);
  assert.equal(await page.evaluate(()=>IYTurnstile.ready()),false);
  for(const [width,height] of [[320,568],[375,812],[430,932],[844,390],[768,1024],[1440,900],[1920,1080],[3840,2160],[1482,734]]){
   await page.setViewportSize({width,height});
   const alternate=await page.getByRole('button',{name:'Ayrı pencerede doğrula'}).boundingBox();
   assert.ok(alternate&&alternate.x>=0&&alternate.x+alternate.width<=width+1,engine+' alternate verification overflow '+width);
  }
  await retry.click();
  await page.waitForFunction(()=>IYTurnstile.ready());
  assert.equal(await page.locator('#u').inputValue(),'person@example.invalid');
  assert.equal(await page.locator('#p').inputValue(),'Example-p8');
  const mounted=await page.locator('[data-iydu-turnstile]').elementHandle();
  const canMove=await page.evaluate(()=>typeof Element.prototype.moveBefore==='function');
  await page.evaluate(()=>pickLang('en'));
  await page.waitForFunction(()=>IYTurnstile.ready());
  if(canMove)assert.equal(await mounted.evaluate(el=>el.isConnected),true,'preserve verified login on language redraw');
  await page.evaluate(()=>pickLang('tr'));
  await page.evaluate(()=>goTo('setup','home'));
  await page.locator('#register-submit').click();
  assert.equal(await mounted.evaluate(el=>el.isConnected),false,'a separate signup requires its own proof');
  assert.equal(await page.locator('#signup-form [aria-invalid="true"]').count(),6);
  assert.ok(await page.locator('#u').evaluate(el=>document.activeElement===el));
  assert.equal(await page.locator('#b').getAttribute('aria-invalid'),null);
  await page.locator('#u').fill('demo_user');await page.locator('#n').fill('Deniz');
  await page.locator('#e').fill('person@example.invalid');
  await page.locator('#p').fill('Mint-blue-7!');await page.locator('#p2').fill('Mint-blue-7!');
  await page.locator('#register-submit').click();assert.equal(posts.length,0);
  assert.ok(await page.locator('#signup-terms').evaluate(el=>document.activeElement===el));
  await page.locator('#signup-terms').check();
  await page.locator('#register-submit').click();
  await page.locator('#error-e').filter({hasText:'zaten kayıtlı'}).waitFor();
  assert.equal(posts.length,1);assert.equal(posts[0].data.terms_version,'2026-11-23');assert.ok(Date.parse(posts[0].data.terms_acknowledged_at));
  assert.equal(await page.locator('#p').inputValue(),'Mint-blue-7!');
  assert.equal(await page.locator('#login-portal').count(),0);
 }finally{await page.close()}
 console.log('PASS '+engine+': balanced password recovery, inline signup feedback, document acknowledgement and existing-email handling');
};
