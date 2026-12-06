'use strict';
const assert=require('node:assert/strict');

module.exports=async function verifyProductivityPolish(browser,engine,origin='http://127.0.0.1:4173'){
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 const preview=section=>origin+'/review-app.html?lang=tr&theme=black&page='+section;
 const archive=page.locator('#timed-archive-modal');
 const archiveButton=kind=>page.locator('#timed-archive-'+kind+'-trigger');
 const remove=()=>archive.getByRole('button',{name:'Sil',exact:true}).first().click();
 async function navigate(section){
  await page.evaluate(section=>goTo('app',section),section);
  await page.waitForFunction(section=>document.querySelector('#mn')?.getAttribute('aria-label')===navLabel(section),section);
 }
 try{
  await page.goto(preview('home'));
  await page.evaluate(()=>{
   A.projects=[{id:'archived-reminder',n:'Proje kaydı',d:addD(today(),-2),tasks:[{t:'Proje görevi'}],archivedAt:Date.now(),reminderEnabled:false}];
   A.timedArchive.notes=[
    {key:addD(today(),-3),text:'İlk arşiv notu'},
    {key:addD(today(),-2),text:'İkinci arşiv notu'}
   ];
   P.home();
  });
  assert.equal(await archiveButton('projects').innerText(),'Arşiv (1)');
  await archiveButton('projects').click();
  assert.match(await archive.innerText(),/Proje kaydı/);
  assert.doesNotMatch(await archive.innerText(),/arşiv notu/);
  await remove();
  await page.locator('#timed-project-delete').getByRole('button',{name:'Evet'}).click();
  assert.equal(await archiveButton('projects').innerText(),'Arşiv (0)');
  await page.locator('#timed-project-delete').waitFor({state:'detached'});
  await archive.waitFor({state:'detached'});
  assert.deepEqual(await page.evaluate(()=>[A.projects[0].tasks[0].t,A.timedArchive.notes.length]),['Proje görevi',2]);

  await navigate('pc');
  assert.equal(await archiveButton('notes').innerText(),'Arşiv (2)');
  await archiveButton('notes').click();
  assert.doesNotMatch(await archive.innerText(),/Proje kaydı/);
  await remove();
  const confirm=page.locator('#timed-archive-delete');
  await confirm.getByRole('button',{name:'Hayır'}).click();
  await confirm.waitFor({state:'detached'});
  assert.equal(await archiveButton('notes').innerText(),'Arşiv (2)');
  await remove();
  await confirm.getByRole('button',{name:'Evet'}).click();
  assert.equal(await archiveButton('notes').innerText(),'Arşiv (1)');
  assert.doesNotMatch(await archive.innerText(),/İlk arşiv notu/);
  assert.match(await archive.innerText(),/İkinci arşiv notu/);
  await confirm.waitFor({state:'detached'});
  await remove();
  await confirm.getByRole('button',{name:'Evet'}).click();
  assert.equal(await archiveButton('notes').innerText(),'Arşiv (0)');
  await confirm.waitFor({state:'detached'});
  await archive.waitFor({state:'detached'});

  await navigate('todo');
  assert.equal(await page.locator('#tl button.d').first().evaluate(el=>getComputedStyle(el).color),await page.locator('#tl button.d').first().evaluate(el=>getComputedStyle(el).borderTopColor));
  await navigate('pomo');
  const grip=page.locator('#pomo-presets .preset-grip').first();
  const second=page.locator('#pomo-presets .preset-grip').nth(1);
  await grip.scrollIntoViewIfNeeded();
  const [from,to]=await Promise.all([grip.boundingBox(),second.boundingBox()]);
  assert.ok(from&&to);
  await page.mouse.move(from.x+from.width/2,from.y+from.height/2);
  await page.mouse.down();
  await page.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:6});
  await page.waitForFunction(()=>rowReorder?.destination===1&&document.querySelector('#pomo-presets .is-lifted'));
  assert.equal(await page.evaluate(()=>A.presets[0].w),25);
  assert.notEqual(await second.evaluate(el=>el.parentElement.style.transform),'');
  await page.mouse.up();
  await page.waitForFunction(()=>!rowReorder&&A.presets[0].w===50);
  await grip.press('ArrowDown');
  assert.deepEqual(await page.evaluate(()=>A.presets.map(item=>item.w)),[25,50]);

  for(const width of [320,1440]){
   await page.setViewportSize({width,height:900});
   const spacing=await page.locator('.stopwatch-card').evaluate(card=>{
    const box=selector=>card.querySelector(selector).getBoundingClientRect();
    const digits=box('#sw');
    return [digits.top-box('.sw-mode-controls').bottom,box('.stopwatch-actions').top-digits.bottom,card.scrollWidth<=card.clientWidth+1];
   });
   assert.ok(spacing[0]>=4&&spacing[0]<52&&spacing[1]>=4&&spacing[1]<52&&spacing[2],engine+' stopwatch spacing at '+width+': '+spacing);
  }

  if(engine==='chromium'){
   await page.getByRole('button',{name:'PiP',exact:true}).click();
   await page.waitForFunction(()=>!!window.documentPictureInPicture?.window?.document.getElementById('pip-time'));
   await page.evaluate(()=>{
    pm.left=4;
    pomoPipWindow.document.getElementById('pip-toggle').click();
    clearInterval(pm.iv);pm.iv=0; // Force the secondary window to supply ticks.
    goTo('app','todo');
   });
   await page.waitForFunction(()=>pg==='todo'&&pm.left<=3&&pomoPipWindow.document.getElementById('pip-time').textContent!=='04'&&pomoPipWindow.document.getElementById('pip-unit').textContent==='sn');
   await page.waitForFunction(()=>pm.n===1&&pm.ph==='b'&&pomoPipWindow.document.getElementById('pip-phase').textContent==='mola');
   await page.evaluate(()=>pomoPipWindow.document.getElementById('pip-toggle').click());
   assert.deepEqual(await page.evaluate(()=>[pm.run,pomoPipInterval]),[0,0]);
   await page.evaluate(()=>pomoPipWindow.document.getElementById('pip-reset').click());
   assert.deepEqual(await page.evaluate(()=>{const d=pomoPipWindow.document,time=d.getElementById('pip-time');return [time.textContent,d.getElementById('pip-unit').textContent,time.getAttribute('aria-label')] }),['25','dk','25:00']);
   const paletteCheck=await page.evaluate(()=>{const original=curTheme(),checks=[];try{for(const theme of THEMES){setTheme(theme);updatePomoPip();const doc=pomoPipWindow.document,root=getComputedStyle(document.documentElement),other=doc.defaultView.getComputedStyle(doc.documentElement);checks.push({theme,colors:['--acc','--ink','--bg','--ln'].every(p=>root.getPropertyValue(p).trim()===other.getPropertyValue(p).trim()),arc:doc.querySelectorAll('.iyv-pip-svg').length})}return checks}finally{setTheme(original);updatePomoPip()}});
   assert.equal(paletteCheck.length,17);assert.ok(paletteCheck.every(p=>p.colors&&p.arc===1),'native PiP mirrors all 17 theme palettes');
   await page.evaluate(()=>pomoPipWindow.close());
   await page.waitForFunction(()=>pomoPipWindow===null);
  }else{
   await page.getByRole('button',{name:'PiP',exact:true}).click();
   await page.locator('#pomo-overlay').waitFor();
  }
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
 console.log('PASS '+engine+': separate archive counts and close behavior, animated presets, compact stopwatch, and PiP controls');
};
