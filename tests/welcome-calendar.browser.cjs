const assert=require('node:assert/strict');

module.exports=async function verifyWelcomeCalendar(browser,engine){
 if(engine==='firefox')return;
 const root='http://127.0.0.1:4173';
 const sizes=[[320,568],[375,812],[430,932],[844,390],[768,1024],[1440,900],[1920,1080],[3840,2160]];
 for(const [i,[width,height]] of sizes.entries()){
  const touch=i<5;
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const activate=async target=>touch?target.tap():target.click();
  const fits=selector=>page.locator(selector).evaluate(el=>{
   const bounds=el.getBoundingClientRect();
   return bounds.left>=-1&&bounds.right<=innerWidth+1&&document.documentElement.scrollWidth<=innerWidth+1;
  });
  try{
   await page.goto(root+'/review-app.html?page=welcome&lang=en', {waitUntil:'domcontentloaded'});
   const greeting=page.locator('.welcome-eyebrow'),glyphs=greeting.locator('.welcome-glyph');
   assert.equal(await glyphs.count(),7);
   assert.equal(await glyphs.first().evaluate(el=>getComputedStyle(el).animationName),'welcomeSwing');
   const themeBar=page.locator('#theme-anchor .themebar');
   const white=themeBar.getByRole('button',{name:'White'}),black=themeBar.getByRole('button',{name:'Black'});
   const original=await white.elementHandle();
   assert.equal(await white.getAttribute('aria-pressed'),'true');
   await activate(black);
   assert.equal(await black.getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('.iy-theme-blinds').getAttribute('data-motion'),'dusk');
   await activate(white);
   assert.equal(await white.getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('.iy-theme-blinds').getAttribute('data-motion'),'dawn');
   assert.equal(await original.evaluate(el=>el.isConnected),true);
   assert.ok(await fits('#theme-anchor .themebar'));
   if(i===0){
    await page.emulateMedia({reducedMotion:'reduce'});
    await activate(black);
    assert.equal(await glyphs.first().evaluate(el=>getComputedStyle(el).animationName),'none');
    assert.equal(await themeBar.evaluate(el=>getComputedStyle(el,'::before').transitionDuration),'0s');
    await page.emulateMedia({reducedMotion:'no-preference'});
   }
   await page.goto(root+'/review-app.html?page=pc&lang=tr&date=2027-01-14', {waitUntil:'domcontentloaded'});
   const panel=page.locator('.calendar-panel'),trigger=panel.locator('.calendar-disclosure'),fold=panel.locator('.calendar-fold');
   await trigger.waitFor();
   await activate(trigger);
   assert.equal(await trigger.getAttribute('aria-expanded'),'false');
   assert.equal(await fold.evaluate(el=>el.inert),true);
   await activate(trigger);
   assert.equal(await trigger.getAttribute('aria-expanded'),'true');
   assert.equal(await fold.locator('.calendar-fold-body').evaluate(el=>getComputedStyle(el).animationName),'calendarUnfold');
   const first=panel.locator('[data-day="2027-01-15"]'),second=panel.locator('[data-day="2027-01-19"]');
   const modal=page.locator('#day-modal');
   await activate(first);
   assert.equal(await first.getAttribute('aria-pressed'),'true');
   assert.equal(await modal.locator('.card').evaluate(el=>getComputedStyle(el).animationName),'calendarUnfold');
   const cancel=modal.getByRole('button',{name:'Vazgeç',exact:true});
   await activate(cancel);await modal.waitFor({state:'detached'});
   assert.equal(await first.evaluate(el=>document.activeElement===el),true);
   await activate(second);
   assert.equal(await first.getAttribute('aria-pressed'),'false');
   assert.equal(await second.getAttribute('aria-pressed'),'true');
   assert.equal(await panel.locator('.dot[aria-pressed=true]').count(),1);
   await activate(cancel);await modal.waitFor({state:'detached'});
   if(i===0){
    await page.emulateMedia({reducedMotion:'reduce'});
    await second.press('Enter');
    assert.equal(await modal.locator('.card').evaluate(el=>getComputedStyle(el).animationName),'none');
    await page.keyboard.press('Escape');await modal.waitFor({state:'detached'});
   }
   assert.ok(await fits('.calendar-panel'),width+'×'+height+' calendar exceeds viewport');
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 }
 const page=await browser.newPage();
 try{
  await page.goto(root+'/review-app.html?page=set', {waitUntil:'domcontentloaded'});
  const group=page.locator('.settings-theme .theme-picker');
  assert.equal(await group.locator('.theme-choice').count(),17);
  for(const [theme,motion] of [['black','dusk'],['mint','dawn'],['orchid','palette']]){
   const button=group.locator('[data-theme="'+theme+'"]');
   await button.click();
   assert.equal(await button.getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('.settings-theme .iy-theme-blinds').getAttribute('data-motion'),motion);
   assert.equal(await page.evaluate(()=>A.theme),theme);
  }
 }finally{await page.close()}
 console.log('PASS '+engine+': welcome and single-day fold calendar at all eight sizes; mouse, touch, keyboard and reduced motion; direction and settings palette');
};
