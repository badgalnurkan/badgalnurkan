const assert=require('node:assert/strict');

async function dragWelcomeTheme(page,engine,touch,source,destination,status='commit'){
 const from=await source.boundingBox(),to=await destination.boundingBox();
 const x=from.x+from.width/2,y=from.y+from.height/2,end=to.x+to.width/2;
 const start=await page.evaluate(()=>curTheme());
 let move,release;
 if(!touch){
  await page.mouse.move(x,y);
  await page.mouse.down();
  move=(position,vertical=y)=>page.mouse.move(position,vertical,{steps:4});
  release=()=>page.mouse.up();
 }else if(engine==='chromium'){
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  move=(position,vertical=y)=>cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:position,y:vertical}]});
  release=async()=>{await cdp.send('Input.dispatchTouchEvent',{type:status==='cancel'?'touchCancel':'touchEnd',touchPoints:[]});await cdp.detach()};
 }else{
  // Playwright exposes native taps in WebKit, but no touch-move API.
  const send=(type,position,vertical=y)=>source.evaluate((button,init)=>{
   if(init.type==='pointerdown')button.setPointerCapture=()=>{};
   button.dispatchEvent(new PointerEvent(init.type,{pointerType:'touch',pointerId:22,isPrimary:true,bubbles:true,clientX:init.position,clientY:init.vertical}));
   if(init.type==='pointercancel'||init.type==='pointerup')delete button.setPointerCapture;
  },{type,position,vertical});
  await send('pointerdown',x);
  move=(position,vertical)=>send('pointermove',position,vertical);
  release=()=>send(status==='cancel'?'pointercancel':'pointerup',end);
 }
 if(status==='vertical'){
  await move(x+3,y+28);await release();
  assert.equal(await page.locator('.is-theme-dragging').count(),0);
  assert.equal(await page.evaluate(()=>curTheme()),start);
  return;
 }
 await move(x+(end-x)*.48);
 await page.waitForFunction(()=>{
  const amount=Number(document.querySelector('.welcome-refresh').style.getPropertyValue('--theme-dusk'));
  return amount>.2&&amount<.8;
 });
 assert.equal(await page.evaluate(()=>curTheme()),start,'drag preview does not save a theme');
 assert.ok(await page.evaluate(()=>{
  const stage=document.querySelector('.welcome-refresh');
  const pct=parseFloat(document.body.style.getPropertyValue('--night'));
  return pct>20&&pct<80&&getComputedStyle(stage).backgroundColor===getComputedStyle(document.body).backgroundColor;
 }),'the whole welcome canvas follows the pointer');

 await move(end);
 await release();
 assert.equal(await page.locator('.is-theme-dragging').count(),0);
 if(status==='cancel')assert.equal(await page.evaluate(()=>curTheme()),start);
 else assert.equal(await destination.getAttribute('aria-pressed'),'true');
}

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
   await page.evaluate(()=>{DB.beige=true;applyTheme()});
   assert.equal(await page.locator('.welcome-refresh').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)');
   assert.match(await page.locator('html').evaluate(el=>getComputedStyle(el).colorScheme),/^(light only|only light)$/);
   assert.ok(await page.locator('.welcome-refresh h1').evaluate(el=>parseFloat(getComputedStyle(el).fontSize)<=90),'headline stays at a moderate size');
   await dragWelcomeTheme(page,engine,touch,white,black);
   assert.equal(await page.locator('.iy-theme-blinds').getAttribute('data-motion'),'dusk');
   await dragWelcomeTheme(page,engine,touch,black,white);
   assert.equal(await page.locator('.iy-theme-blinds').getAttribute('data-motion'),'dawn');
   if(i===1){
    await dragWelcomeTheme(page,engine,touch,white,black,'cancel');
    await dragWelcomeTheme(page,engine,touch,white,black,'vertical');
   }
   if(!touch){
    const button=page.locator('#welcome-continue');
    await button.hover();
    await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('#welcome-continue')).scale)>1);
    assert.equal(await button.evaluate(el=>getComputedStyle(el).outlineStyle),'none');
   }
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
   await page.emulateMedia({reducedMotion:'no-preference'});
   const storageNotice=page.locator('#storage-notice');
   if(await storageNotice.isVisible())await activate(storageNotice.getByRole('button',{name:'Anladım',exact:true}));
   await page.evaluate(()=>{
    window.scrollTo(0,0);resetMobileDockForPage();
    window.menuFrames=[];
    document.getElementById('mn').addEventListener('animationstart',event=>{
     if(event.target.id!=='mn'||event.animationName!=='menuFadeIn')return;
     const style=getComputedStyle(event.target);
     menuFrames.push({page:pg,duration:style.animationDuration,transform:style.transform,width:document.documentElement.scrollWidth});
    });
   });
   for(const key of ['pomo','todo','pc','rep','set','home']){
    await activate(page.locator('#nav-aside a[data-k="'+key+'"]'));
    await page.waitForFunction(key=>menuFrames.at(-1)?.page===key,key);
    const frame=await page.evaluate(()=>menuFrames.at(-1));
    assert.equal(frame.duration,'0.21s');
    assert.equal(frame.transform,'none');
    assert.ok(frame.width<=width+1,'menu overflow: '+key+' at '+width+'×'+height);
   }
   await page.locator('#journal-input').fill('Unsubmitted journal draft');
   await page.locator('.clock-lang').evaluate(button=>button.click());
   assert.equal(await page.locator('#journal-input').inputValue(),'Unsubmitted journal draft');
   assert.equal(await page.locator('#mn').evaluate(el=>getComputedStyle(el).animationName),'none');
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
 console.log('PASS '+engine+': welcome clicks and bidirectional drags, single-day calendar, pointer feedback and consistent menu fade at all eight sizes');
};
