'use strict';
const assert=require('node:assert/strict');
module.exports=async function verifyGlassUI(browser,engine){
 const root='http://127.0.0.1:4173';
 const sizes=[[320,568],[375,812],[430,932],[844,390],[768,1024],[1440,900],[1920,1080],[3840,2160]];
 for(const [i,[width,height]] of sizes.entries()){
  const page=await browser.newPage({viewport:{width,height},hasTouch:i<5,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const fits=locator=>locator.evaluate(el=>{const r=el.getBoundingClientRect();return r.width>0&&r.left>=-1&&r.right<=innerWidth+1&&document.documentElement.scrollWidth<=innerWidth+1});
  try{
   await page.goto(root+'/review-app.html?lang='+ (i%2?'en':'tr')+'&date=2026-12-10');
   await page.locator('#iy-search-trigger').waitFor();
   assert.ok(await fits(page.locator('#iy-search-trigger')),engine+' search fits '+width);
   if(await page.locator('#storage-notice').count()){await page.locator('#storage-notice button').click();await page.locator('#storage-notice').waitFor({state:'detached'})}
   await page.evaluate(()=>{A.journal['2026-12-09']={text:'unique-test-sözcük <script>not html</script>',updatedAt:1};A.future['2026-12-25']='unique-note';A.qs['2026-12-01']=[{q:'Locked',a:'locked-unique-phrase'}];A.ql['2026-12-01']=1;DB.accounts.other={journal:{'2026-12-09':{text:'other-account-unique'}}};});
   const before=await page.evaluate(()=>JSON.stringify(A));
   await page.locator('#iy-search-trigger').click();
   const search=page.locator('#iy-search-modal'),input=search.locator('input');
   assert.ok(await fits(search.locator('.card')),engine+' search dialog fits '+width);
   await input.fill('unique-test-sozcuk');
   assert.equal(await search.locator('.iy-search-result').count(),1);
   assert.equal(await search.locator('script').count(),0,'search renders text, not HTML');
   await input.fill('other-account-unique');assert.equal(await search.locator('.iy-search-result').count(),0);
   await input.fill('locked-unique-phrase');assert.equal(await search.locator('.iy-search-result').count(),0);
   await input.fill('unique-note');assert.equal(await search.locator('.iy-search-result').count(),1);
   await input.press('Escape');await search.waitFor({state:'detached'});
   assert.equal(await page.evaluate(()=>JSON.stringify(A)),before,'search does not change account');
   const date=page.locator('#pd');
   await date.click();const reel=page.locator('#iy-date-reel');await reel.waitFor();
   assert.ok(await fits(reel.locator('.card')),engine+' date picker fits '+width);
   await reel.locator('.iy-reel-quick button').nth(1).click();
   await reel.locator('.iy-reel-actions button').last().click();await reel.waitFor({state:'detached'});
   assert.equal(await date.inputValue(),'2026-12-11');
   assert.equal(await page.evaluate(()=>JSON.stringify(A)),before,'reel chooses a form value only');
   await date.click();await reel.locator('.iy-reel-col').first().press('ArrowUp');await reel.locator('[data-reel-cancel]').click();await reel.waitFor({state:'detached'});assert.equal(await date.inputValue(),'2026-12-11','cancel keeps original form value');
   await page.evaluate(()=>goTo('app','pomo'));
   await page.locator('.focus-history .iy-glass-tabs').waitFor();
   await page.evaluate(()=>{A.focusHistory=[{at:Date.parse('2026-12-10T09:00:00Z'),seconds:600,completed:true},{at:Date.parse('2026-12-01T09:00:00Z'),seconds:1200,completed:true},{at:Date.parse('2026-11-20T09:00:00Z'),seconds:1800,completed:true}];P.pomo()});
   const focus=page.locator('.focus-history'),tabs=focus.locator('.iy-glass-tabs button'),metric=focus.locator('.iy-glass-metric');
   assert.match(await metric.innerText(),/^10\s/);
   await tabs.nth(1).click();assert.match(await metric.innerText(),/^30\s/);
   await tabs.nth(2).click();assert.match(await metric.innerText(),/^60\s/);
   assert.equal(await focus.locator('.focus-day:visible').count(),0);
   await focus.locator('.iy-glass-details > summary').click();assert.equal(await focus.locator('.focus-day:visible').count(),3);
   assert.ok(await fits(focus),engine+' focus fits '+width);
   await page.evaluate(()=>goTo('app','rep'));const summary=page.locator('.iy-report-overview');await summary.waitFor();await summary.locator('.iy-glass-tabs button').last().click();assert.ok(await fits(summary),engine+' report summary fits '+width);
   await page.evaluate(()=>goTo('app','pc'));await page.locator('#fnd').waitFor();await page.locator('#fnd').click();await reel.waitFor();assert.ok(await fits(reel.locator('.card')));await reel.locator('[data-reel-cancel]').click();await reel.waitFor({state:'detached'});
   assert.deepEqual(errors,[],engine+' page errors '+width);
   console.log('PASS '+engine+' glass UI '+width+'×'+height+' search isolation, date cancel/select, focus totals, report and layout');
  }finally{await page.close()}
 }
 const page=await browser.newPage({viewport:{width:375,height:812},hasTouch:true,reducedMotion:'reduce'});
 try{
  await page.goto(root+'/review-app.html?lang=en&date=2026-12-10');
  if(await page.locator('#storage-notice').count()){await page.locator('#storage-notice button').click();await page.locator('#storage-notice').waitFor({state:'detached'})}
  await page.locator('#pn').fill('Test project');
  await page.locator('#pd').fill('2026-12-11');
  await page.locator('.project-add button[type=submit]').click();
  await page.locator('.iy-confirm-card').filter({hasText:'Project added.'}).waitFor();
  const count=await page.evaluate(()=>A.projects.filter(p=>p.n==='Test project').length);assert.equal(count,1);
  await page.evaluate(()=>goTo('app','pc'));await page.locator('#fnd').fill('2026-12-22');await page.locator('#fn-text').fill('Test future note');
  await page.locator('.future-note-compose button').click();await page.locator('#day-modal').waitFor();
  await page.locator('#day-modal button[onclick^="saveNote"]').waitFor();await page.locator('#day-modal .iy-action').waitFor();await page.locator('#day-modal').getByRole('button',{name:'Save',exact:true}).click();
  await page.locator('.iy-confirm-card').filter({hasText:/note.*saved/i}).waitFor();
  assert.equal(await page.evaluate(()=>A.future['2026-12-22']),'Test future note');

  await page.evaluate(()=>{addNotification('glass-swipe-fixture','tasks',{},false);openNotifications()});
  const target=page.locator('#notification-list .notification-item').filter({has:page.locator('button[onclick="openNotification(\'glass-swipe-fixture\')"]')});
  await target.waitFor();await target.locator('.iy-notice-delete').waitFor();
  await target.evaluate(el=>{el.setPointerCapture=()=>{};for(const [type,x] of [['pointerdown',20],['pointermove',110],['pointerup',160]])el.dispatchEvent(new PointerEvent(type,{pointerId:21,pointerType:'touch',isPrimary:true,bubbles:true,button:0,clientX:x,clientY:20}))});
  assert.equal(await page.evaluate(()=>A.notifications.some(n=>n.id==='glass-swipe-fixture')),false);
  console.log('PASS '+engine+' project confirmation and mobile inbox swipe');
 }finally{await page.close()}
};
