'use strict';
const assert=require('node:assert/strict');
// Playwright has no TV input mode. Simulate only the pointer feature, leaving
// viewport queries, the original CSS declarations and key handling intact.
module.exports=async function verifyTargets(browser,engine,root){
 const failures=[];
 for(const [mode,sizes] of [
  ['touch',[[240,280,38],[280,320,38],[320,568,44],[375,812,44],[393,852,44],[430,932,44],[480,840,44],[768,1024,44],[834,1194,44],[844,390,44]]],
  ['mouse',[[1024,768,36],[1280,800,36],[1440,900,24],[1920,1080,24],[3840,2160,24]]],
  ['remote',[[1280,720,60],[1920,1080,60]]]
 ]){
  const page=await browser.newPage({hasTouch:mode==='touch',reducedMotion:'reduce',serviceWorkers:'block'});
  page.on('pageerror',e=>failures.push(mode+' '+e.message));
  try{
   await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
   await page.addInitScript(()=>localStorage.setItem('iydu.storage-notice.v1','test'));
   await page.goto(root+'/review-app.html?page=home&lang=tr&date=2026-12-20',{waitUntil:'domcontentloaded'});
   const simulated=await page.evaluate(mode=>{
    const mq=window.matchMedia.bind(window);
    const feature={remote:'pointer:none',touch:'any-pointer:coarse',mouse:'any-pointer:fine'}[mode];
    if(mq('('+feature+')').matches)return false;
    const style=document.getElementById('iy-device-targets');
    const apply=q=>q.replaceAll('('+feature+')','(min-width:0px)');
    style.textContent=apply(style.textContent);
    window.matchMedia=q=>mq(apply(q));
    return true;
   },mode);
   for(const [width,height,target] of sizes){
    await page.setViewportSize({width,height});
    const result=await page.evaluate(async target=>{
     await document.fonts.ready;
     const errors=[];
     const measure=(key,selector)=>{
      const list=[...document.querySelectorAll(selector)].filter(e=>e.getClientRects().length&&!e.closest('[hidden]'));
      if(!list.length)errors.push(key+' missing');
      for(const el of list){
       const {width,height}=el.getBoundingClientRect();
       if(width+.2<target||height+.2<target){
        errors.push(key+' '+(el.id||el.dataset.en||el.className)+' '+width+'x'+height);
        break;
       }
      }
      if(document.documentElement.scrollWidth>innerWidth+1)errors.push(key+' document '+document.documentElement.scrollWidth);
     };
     if(IYE.active())IYE.switchTo(false);
     measure('Day','.iye-launch button');
     IYE.switchTo(true);
     measure('English','[data-en],#iye-reminders button,#iye-journal button');
     const field=document.querySelector('#iye-reminders input[type=date]'),card=document.querySelector('#iye-reminders'),form=card?.querySelector('form'),trigger=form?.querySelector('.iy-date-trigger');
     if(!field||!card||!form||!trigger)errors.push('missing date field');else {
      const c=card.getBoundingClientRect(),style=getComputedStyle(card),left=c.left+parseFloat(style.paddingLeft)+parseFloat(style.borderLeftWidth),right=c.right-parseFloat(style.paddingRight)-parseFloat(style.borderRightWidth);
      for(const el of [field,trigger,form,...form.querySelectorAll('.iye-reminder-field')]){const b=el.getBoundingClientRect();if(b.left<left-1||b.right>right+1)errors.push('reminder escapes content '+el.className+' '+b.left+'–'+b.right+' vs '+left+'–'+right)}
      if(form.scrollWidth>form.clientWidth+1||card.scrollWidth>card.clientWidth+1)errors.push('reminder scroll overflow');
      if(getComputedStyle(field).opacity!=='0'||form.querySelectorAll('.iy-date-trigger').length!==1)errors.push('duplicate native date UI');
     }
     pg='rep';P.rep();measure('archives','.report-archives .row > button');
     if(document.querySelectorAll('.report-archives .row > button').length!==3)errors.push('missing archive');
     document.querySelector('#iye-journals').click();measure('archive back','[data-en="archive-back"]');
     pg='home';P.home();
     measure('navigation','#nav-aside a[data-k]');
     measure('header','header.top button:not(.mini-dot)');
     pg='pc';P.pc();
     measure('progress','#iye-countdown .iy-archive-cover');
     measure('future notes','.future-add-row button,#timed-archive-notes-trigger');
     measure('tenses','#iye-tenses>summary');
     if(document.querySelector('#iye-tenses').open)errors.push('tense menu expanded by default');
     if(!document.querySelector('.progress-calendar .dot')?.getClientRects().length)document.querySelector('.calendar-panel [aria-expanded=false]')?.click();
     measure('date','.progress-calendar .dot');
     pg='pomo';P.pomo();
     measure('Pomodoro','#iye-tense');
     pg='home';P.home();
     return errors;
    },target);
    if(result.length)failures.push(mode+' '+width+' '+result.join(' / '));
    if(mode==='remote'){
     await page.locator('.iye-tabs button').first().focus();
     await page.keyboard.press('ArrowRight');
     if(!await page.evaluate(()=>document.activeElement===document.querySelectorAll('.iye-tabs button')[1]&&getComputedStyle(document.activeElement).outlineStyle!=='none'))failures.push('remote focus '+width);
    }
   }
   console.log('Target sizes',engine,mode,simulated?'simulated pointer':'native media match',sizes.length);
  }finally{await page.close()}
 }
 assert.deepEqual(failures,[],engine+' '+JSON.stringify(failures));
};
