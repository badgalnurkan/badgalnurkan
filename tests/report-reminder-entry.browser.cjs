'use strict';
const assert=require('node:assert/strict');

module.exports=async function verifyReportsAndReminders(browser){
 const errors=[];
 const freshPage=async(hasTouch=false)=>{const p=await browser.newPage({hasTouch,viewport:{width:375,height:812},reducedMotion:'reduce',serviceWorkers:'block'});p.on('pageerror',error=>errors.push(error.message));return p};
 let page=await freshPage();
 const root='http://127.0.0.1:4173';
 try{
  await page.goto(root+'/');
  await page.locator('#welcome-continue').waitFor();
  assert.match(await page.locator('.welcome-version').innerText(),/^v\.\d+\.\d+\.\d+$/);
  assert.equal(await page.locator('.welcome-account-prompt').count(),0);
  await page.evaluate(()=>{
   DB.accounts={};
   for(let i=0;i<4;i++){
    const u='saved'+i;DB.accounts[u]={u,nick:'Saved '+i,authUid:'fixture-'+i,loginMethod:'password'};
   }
   DB.lastUser='saved3';DB.lang='en';save();renderAppOrAuth();
  });
  await page.reload();
  assert.match(await page.locator('.welcome-account-prompt').innerText(),/Saved 3/);
  await page.getByRole('button',{name:'Use another account'}).click();
  assert.equal(await page.locator('#u').inputValue(),'');
  assert.equal(await page.locator('.saved-list button').count(),4);
  await page.getByRole('button',{name:'New account',exact:true}).click();
  assert.equal(await page.locator('#signup-form #u').inputValue(),'');
  assert.equal(await page.locator('.welcome-account-prompt').count(),0);
  assert.equal(await page.evaluate(()=>Object.keys(DB.accounts).length),4);

  // A rejected settings session is not an instruction to forget a profile.
  await page.route('**/rest/v1/rpc/iydu_account_status',route=>route.fulfill({
   status:401,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify({code:'PGRST301',message:'JWT expired'})
  }));
  await page.evaluate(async()=>{
   const uid='fixture-3';
   A=norm(DB.accounts.saved3);DB.accounts.saved3=A;DB.lastUser=A.u;
   setItem(SESS_KEY,JSON.stringify({access_token:'fixture-expired',user:{id:uid}}));
   const base={authUid:uid,u:A.u},profile={...base,bio:'unsynced fixture'};
   localStorage.setItem(cloudDraftPrefix(uid)+'retention-fixture',JSON.stringify({uid,base,profile,at:Date.now()}));
   setItem(LSK,JSON.stringify(DB));view='app';pg='set';
   await IYAccount.refresh();
  });
  await page.waitForFunction(()=>A===null&&view==='login');
  assert.deepEqual(await page.evaluate(()=>({
   remembered:Object.keys(DB.accounts).length,
   persisted:!!JSON.parse(localStorage.getItem(LSK)).accounts.saved3,
   draft:cloudDraftEntries('fixture-3').some(d=>d.profile.bio==='unsynced fixture'),
   auth:sbSession()
  })),{remembered:4,persisted:true,draft:true,auth:null});
  await page.reload();
  assert.match(await page.locator('.welcome-account-prompt').innerText(),/Saved 3/);
  assert.equal(await page.evaluate(()=>cloudDraftEntries('fixture-3').some(d=>d.profile.bio==='unsynced fixture')),true);
  await page.unroute('**/rest/v1/rpc/iydu_account_status');
  // Account retention was verified across real reloads above. The review app
  // is a separate fixture; use a fresh context rather than navigating the
  // reloaded pushState history entry (WebKit 1.56.1 can crash on that sequence).
  await page.close();page=await freshPage();
  await page.goto(root+'/review-app.html?lang=tr&page=home&date=2027-01-31');
  await page.locator('#journal-input').fill('Arşiv bağlantısı kontrolü');
  await page.locator('button[onclick="saveJournal()"]').click();
  await page.getByRole('button',{name:'Raporlarda görüntüle'}).click();
  await page.getByRole('heading',{name:'Günlük arşivi'}).waitFor();
  const archive=page.locator('.iy-archive-book');
  await archive.getByRole('button',{name:'Günlük kitabını aç',exact:true}).click();
  assert.match(await page.locator('.journal-grid').innerText(),/Arşiv bağlantısı kontrolü/);
  const archiveDate=archive.locator('.iy-archive-page:visible time');
  assert.equal(await archiveDate.innerText(),'31.01.27');
  assert.equal(await archiveDate.getAttribute('datetime'),'2027-01-31');
  const archiveBefore=await page.evaluate(()=>JSON.stringify(A));
  const nextPage=archive.getByRole('button',{name:'Sonraki sayfa',exact:true});
  await archive.getByRole('button',{name:'Ön kapağa dön'}).click();
  await archive.getByRole('button',{name:'Günlük kitabını aç',exact:true}).click();
  const pageCount=await archive.locator('.iy-archive-page').count();
  for(let i=1;i<pageCount;i++)await nextPage.click();
  assert.equal(await archive.locator('.iy-archive-page:visible').count(),1);
  await archive.getByRole('button',{name:'Arka kapağa geç',exact:true}).click();
  const backCover=archive.getByRole('button',{name:'Başa dön',exact:true});
  assert.equal(await backCover.getAttribute('data-back-cover'),'');
  assert.equal(await backCover.locator('.iy-archive-leaves i').count(),5);
  await backCover.click();
  assert.equal(await archive.locator('.iy-archive-page:visible').count(),1);
  assert.equal(await page.evaluate(()=>JSON.stringify(A)),archiveBefore);
  await page.evaluate(()=>{reportDetail='';P.rep()});
  for(const key of ['2027-01-25','2027-01']){
   const form=page.locator('.period-questionnaire[data-period="'+key+'"]');
   const fields=form.locator('textarea');const count=await fields.count();assert.ok(count>=3);
   await fields.nth(0).fill('   ');
   await form.locator('.report-send').click();
   assert.equal(await form.locator('textarea[aria-invalid="true"]').count(),count);
   assert.equal(await form.locator('.report-field-error:not(:empty)').count(),count);
   assert.equal(await fields.first().evaluate(el=>document.activeElement===el),true);
   await fields.first().fill('Yanıtım');
   assert.equal(await form.locator('textarea[aria-invalid="true"]').count(),count-1);
  }
  await page.goto(root+'/review-app.html?lang=tr&page=rep&date=2026-12-31');
  const annual=page.locator('.annual-questionnaire');
  await annual.locator('button[type=submit]').click();
  assert.equal(await annual.locator('[aria-invalid="true"]').count(),3);
  await annual.locator('textarea').first().fill('Yıllık taslağım');
  assert.equal(await annual.locator('[aria-invalid="true"]').count(),2);
  await page.evaluate(()=>P.rep());
  assert.equal(await annual.locator('textarea').first().inputValue(),'Yıllık taslağım');
  await annual.locator('textarea').nth(1).fill('İkinci yanıt');
  await annual.locator('textarea').nth(2).fill('Üçüncü yanıt');
  await annual.locator('button[type=submit]').click();
  assert.deepEqual(await page.evaluate(()=>A.annualReports['2026'].answers),['Yıllık taslağım','İkinci yanıt','Üçüncü yanıt']);

  await page.goto(root+'/review-app.html?lang=tr&page=home');
  await page.evaluate(()=>{
   A.projects=[{id:'restore-check',n:'Tarihi koru',d:addD(istanbulDayKey(),-4)}];P.home();P.home();checkAppReminders();
  });
  assert.equal(await page.evaluate(()=>A.notifications.filter(n=>n.type==='project'&&n.data.name==='Tarihi koru').length),1);
  assert.equal(await page.evaluate(()=>timedArchiveCount('projects')),0);
  await page.locator('.project-task button[onclick^="confirmArchiveProject"]').click();
  await page.locator('#archive-confirm input[type=checkbox]').last().click();
  assert.equal(await page.evaluate(()=>A.projects[0].completedReminder),false);
  await page.locator('#timed-archive-projects-trigger').click();
  await page.locator('#timed-archive-modal button[onclick^="restoreTimedArchiveProject"]').click();
  await page.locator('#timed-project-date').fill(await page.evaluate(()=>addD(istanbulDayKey(),3)));
  await page.locator('#timed-project-restore button[onclick^="saveRestored"]').click();
  assert.match(await page.locator('.project-task').innerText(),/3 gün kaldı/);
  assert.equal(await page.evaluate(()=>A.projects[0].d===addD(istanbulDayKey(),-4)),true);
  await page.close();page=await freshPage();
  await page.goto(root+'/review-app.html?lang=tr&page=todo&date=2027-01-03');
  await page.locator('#nt').fill('   ');
  await page.locator('button[onclick="addT()"]').click();
  assert.equal(await page.locator('#nt').getAttribute('aria-invalid'),'true');
  assert.match(await page.locator('#nt-error').innerText(),/görev yaz/);
  await page.locator('#nt').fill('Yeni görev');
  assert.equal(await page.locator('#nt-error').innerText(),'');
  assert.equal(await page.locator('#plan-input').isDisabled(),true);
  await page.goto(root+'/review-app.html?lang=tr&page=home&date=2027-01-03');
  await page.locator('#pn').fill('');
  await page.locator('#pd').fill('');
  await page.locator('.project-add button[type=submit]').click();
  assert.equal(await page.locator('#pn').getAttribute('aria-invalid'),'true');
  assert.equal(await page.locator('#pd').getAttribute('aria-invalid'),'true');
  assert.equal(await page.locator('#project-add-error').innerText(),'Proje adını yaz.');
  assert.equal(await page.locator('#project-date-error').innerText(),'Lütfen bir tarih seçin.');
  const datePosition=await page.locator('#pd').boundingBox(),dateErrorPosition=await page.locator('#project-date-error').boundingBox();
  assert.ok(dateErrorPosition.y>=datePosition.y+datePosition.height-1);
  assert.ok(Math.abs(dateErrorPosition.x-datePosition.x)<2);
  const journalBefore=await page.evaluate(()=>JSON.stringify(A.journal));
  await page.locator('#journal-input').fill('   ');
  await page.locator('button[onclick="saveJournal()"]').click();
  assert.equal(await page.locator('#journal-input').getAttribute('aria-invalid'),'true');
  assert.equal(await page.locator('#journal-input-error').innerText(),'Günlük boş bırakılamaz.');
  assert.equal(await page.evaluate(()=>JSON.stringify(A.journal)),journalBefore);
  await page.locator('#journal-input').fill('Düzeltilen günlük');
  assert.equal(await page.locator('#journal-input-error').innerText(),'');
  await page.goto(root+'/review-app.html?lang=tr&page=pc&date=2027-01-03');
  if(await page.locator('#storage-notice').count()){await page.locator('#storage-notice button').click();await page.locator('#storage-notice').waitFor({state:'detached'})}
  const notesBefore=await page.evaluate(()=>JSON.stringify(A.future));
  await page.locator('#fnd').fill('');
  await page.locator('#fn-text').fill('   ');
  await page.locator('button[onclick="newNote()"]').click();
  assert.equal(await page.locator('#future-date-error').innerText(),'Lütfen bir tarih seçin.');
  assert.equal(await page.locator('#future-note-error').innerText(),'Not boş bırakılamaz.');
  assert.equal(await page.locator('#day-modal').count(),0);
  assert.equal(await page.evaluate(()=>JSON.stringify(A.future)),notesBefore);
  await page.locator('#fnd').fill('2027-01-04');
  assert.equal(await page.locator('#future-date-error').innerText(),'');
  assert.equal(await page.locator('#future-note-error').innerText(),'Not boş bırakılamaz.');
  await page.locator('#fn-text').fill('Yeni not');
  assert.equal(await page.locator('#future-note-error').innerText(),'');
  await page.goto(root+'/review-app.html?lang=tr&page=set&date=2027-01-03');
  const profileBefore=await page.evaluate(()=>[A.u,A.nick]);
  await page.locator('#su').fill('');await page.locator("button[onclick=\"chg('u')\"]").click();
  assert.equal(await page.locator('#su-error').innerText(),'Kullanıcı adı boş bırakılamaz.');
  await page.locator('#sn').fill('  ');await page.locator("button[onclick=\"chg('n')\"]").click();
  assert.equal(await page.locator('#sn-error').innerText(),'Bir görünür ad yazın.');
  assert.deepEqual(await page.evaluate(()=>[A.u,A.nick]),profileBefore);
  await page.evaluate(()=>openProfile());
  await page.locator('#prof-u').fill('');await page.locator('#prof-n').fill('');
  await page.locator('#profile-modal button[onclick="saveProfile()"]').click();
  assert.equal(await page.locator('#prof-u-error').innerText(),'Kullanıcı adı boş bırakılamaz.');
  assert.equal(await page.locator('#prof-n-error').innerText(),'Bir görünür ad yazın.');
  assert.deepEqual(await page.evaluate(()=>[A.u,A.nick]),profileBefore);
  await page.goto(root+'/review-app.html?lang=tr&page=pomo&date=2027-01-03');
  await page.clock.setFixedTime(new Date('2027-01-03T10:00:00Z'));
  await page.locator('form:has(#cw) button[type=submit]').click();
  assert.equal(await page.locator('#cw').getAttribute('aria-invalid'),'true');
  assert.equal(await page.locator('#cb').getAttribute('aria-invalid'),'true');
  assert.match(await page.locator('#pomo-input-error').innerText(),/alanları doldur/);
  await page.evaluate(()=>{
   const at=Date.parse('2027-01-02T12:00Z');
   A.focusHistory=[{at,seconds:1500,completed:true}];
   A.pomoInsightEvents={b:{kind:'break',at:at+300000,seconds:300}};
   P.pomo();
  });
  if(await page.locator('#storage-notice').count()){
   await page.locator('#storage-notice button').click();
   await page.locator('#storage-notice').waitFor({state:'detached'});
  }
  await page.locator('.focus-history .iy-glass-details > summary').click();
  await page.locator('.insight-link button').click();
  assert.equal(await page.locator('.insight-bar-item').count(),7);
  assert.match(await page.locator('.insight-grid').innerText(),/25 dk/);
  await page.locator('.insight-heading button').click();
  await page.locator('.insight-total').first().click();
  await page.locator('.insight-period').first().click();
  assert.match(await page.locator('.insight-grid').innerText(),/Kaydedilen mola[\s\S]*5 dk/);
  await page.locator('.insight-heading button').click();
  await page.locator('.insight-total').nth(1).click();
  await page.locator('.insight-period').first().click();
  assert.match(await page.locator('.insight-grid').innerText(),/25 dk/);
  await page.goBack();
  await page.locator('.focus-history').waitFor();
  const week=page.locator('.insight-total').first();
  await week.scrollIntoViewIfNeeded();
  const cardTop=()=>page.locator('.focus-history').evaluate(el=>el.getBoundingClientRect().top);
  const before=await cardTop();
  await week.click();
  await page.locator('.insight-heading').waitFor();
  await page.goBack();await week.waitFor();
  assert.ok(Math.abs(await cardTop()-before)<4,'browser Back restores the analysis position');
  await page.getByRole('button',{name:'Analizi sıfırla'}).click();
  await page.getByRole('button',{name:'Hayır',exact:true}).click();
  await page.locator('#analysis-reset').waitFor({state:'detached'});
  assert.match(await page.locator('.focus-history-totals').innerText(),/25 dk/);
  await page.getByRole('button',{name:'Analizi sıfırla'}).click();
  await page.locator('#analysis-reset [data-full]').click();
  await page.getByRole('button',{name:'Evet',exact:true}).click();
  await page.getByText('Henüz bir veri görünmüyor. Görünmesi için başlayabilirsin.').waitFor();
  assert.equal(await page.locator('.insight-total,.focus-day').count(),0);
  assert.equal(await page.evaluate(()=>A.focusHistory.length),1);
  await page.evaluate(()=>{A.focusHistory.push({at:A.pomoAnalysisResetAt+1,seconds:60,completed:true});P.pomo()});
  assert.equal(await page.locator('.focus-day').count(),1);
  await page.close();page=await freshPage(true);
  await page.goto(root+'/review-app.html?lang=tr&page=pomo&date=2027-01-03');
  if(await page.locator('#storage-notice').count()){await page.locator('#storage-notice button').click();await page.locator('#storage-notice').waitFor({state:'detached'})}
  await page.locator('#cw').focus();
  await page.locator('form:has(#cw) button[type=submit]').click();
  assert.equal(await page.evaluate(()=>document.activeElement.id),'pomo-input-error');
  assert.equal(await page.locator('#nav-aside').isVisible(),true);
  for(const width of [320,375,430]){
   await page.setViewportSize({width,height:812});
   const center=await page.locator('.header-title-group').evaluate(el=>{const r=el.getBoundingClientRect();return Math.abs(r.left+r.width/2-innerWidth/2)});
   assert.ok(center<2,'header centered at '+width+'px: '+center);
  }
  await page.evaluate(()=>goTo('app','pc'));
  await page.locator('.progress-month-trigger').click();
  assert.equal(await page.locator('#progress-month-picker').getByRole('button',{name:'Bugün'}).count(),0);
  assert.equal(await page.locator('.progress-today button').count(),1);
  // Check actual desktop navigation motion, including entry into Pomodoro
  // from a long scrolled page, without modifying timer state.
  await page.close();page=await freshPage();
  await page.setViewportSize({width:1440,height:800});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto(root+'/review-app.html?lang=tr&page=home&date=2027-01-03');
  if(await page.locator('#storage-notice').count()){await page.locator('#storage-notice button').click();await page.locator('#storage-notice').waitFor({state:'detached'})}
  await page.evaluate(()=>{window.__motion=[];document.getElementById('mn').addEventListener('animationstart',event=>{if(event.target.id==='mn')window.__motion.push({page:pg,name:event.animationName})});});
  await page.evaluate(()=>goTo('app','rep'));
  await page.waitForFunction(()=>window.__motion.some(x=>x.page==='rep'&&x.name==='menuFadeIn'));
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
  const timerBefore=await page.evaluate(()=>[pm.run,pm.end,pm.left]);
  await page.evaluate(()=>goTo('app','pomo'));
  await page.waitForFunction(()=>window.__motion.some(x=>x.page==='pomo'&&x.name==='menuFadeIn'));
  await page.waitForFunction(()=>window.scrollY===0);
  assert.deepEqual(await page.evaluate(()=>[pm.run,pm.end,pm.left]),timerBefore);
  await page.locator('form:has(#cw) button[type=submit]').click();
  const compact=await page.locator('#pomo-input-error').evaluate(el=>({background:getComputedStyle(el).backgroundColor,width:el.getBoundingClientRect().width,parent:el.parentElement.getBoundingClientRect().width}));
  assert.equal(compact.background,'rgba(0, 0, 0, 0)');assert.ok(compact.width<compact.parent*.8);

  // Motion-only checks in the isolated review app; no production account access.
  await page.close();page=await freshPage();
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto(root+'/review-app.html?lang=tr&page=home&date=2027-01-03');
  if(await page.locator('#storage-notice').count()){await page.locator('#storage-notice button').click();await page.locator('#storage-notice').waitFor({state:'detached'})}
  assert.equal(await page.locator('.iy-quote').count(),1);
  assert.equal(await page.locator('.iy-journal #journal-input').count(),1);
  await page.locator('.iyv-quote-tab').first().waitFor();
  // Content-only rollover must preserve an unsaved journal and all account data.
  const dailyBefore=await page.locator('#daily-fact p').first().innerText();
  const quoteBefore=await page.locator('.iyv-quote-copy').first().textContent();
  await page.locator('#journal-input').fill('Midnight draft');
  const midnightProfile=await page.evaluate(()=>JSON.stringify(A));
  await page.evaluate(()=>{window.__dailyOriginalDay=istanbulDayKey;istanbulDayKey=(...args)=>args.length?window.__dailyOriginalDay(...args):'2027-01-04';refreshDailyContent()});
  assert.equal(await page.locator('#daily-fact').getAttribute('data-day'),'2027-01-04');
  assert.notEqual(await page.locator('#daily-fact p').first().innerText(),dailyBefore);
  assert.notEqual(await page.locator('.iyv-quote-copy').first().textContent(),quoteBefore);
  assert.equal(await page.locator('#journal-input').inputValue(),'Midnight draft');
  assert.equal(await page.evaluate(()=>JSON.stringify(A)),midnightProfile);
  await page.locator('#journal-input').fill('');
  await page.evaluate(()=>{istanbulDayKey=window.__dailyOriginalDay;delete window.__dailyOriginalDay;refreshDailyContent()});
  for(const width of [320,375,430]){
   await page.setViewportSize({width,height:812});
   for(const tab of await page.locator('.iyv-quote-tab').all()){
    await tab.click();
    const geometry=await page.evaluate(()=>{const els=[...document.querySelectorAll('#daily-fact,.iy-quote,.iyv-quote-tab,#daily-fact a')];return {page:document.documentElement.scrollWidth,w:innerWidth,items:els.map(el=>{const r=el.getBoundingClientRect();return [r.left,r.right]})}});
    assert.ok(geometry.page<=geometry.w+1&&geometry.items.every(([left,right])=>left>=-1&&right<=geometry.w+1),'daily content fits '+width+'px');
   }
  }
  await page.setViewportSize({width:375,height:812});
  console.log('PASS: daily facts and quotes change on Istanbul rollover, unsaved draft retained, mobile content fits 320/375/430px');
  await page.locator('.iyv-draft-pill').waitFor({state:'attached'});
  assert.equal(await page.locator('.iy-journal .iyv-book-page').count(),0);
  const beforeReadOnly=await page.evaluate(()=>JSON.stringify(A));
  await page.locator('.iyv-quote-tab').nth(1).click();
  assert.equal(await page.locator('.iyv-quote-tab[aria-expanded=true]').count(),1);
  assert.equal(await page.locator('.iyv-quote-tab').nth(1).getAttribute('aria-expanded'),'true');
  assert.ok(await page.locator('.iyv-quote-tab').nth(1).evaluate(el=>el.getAttribute('aria-label').includes(el.querySelector('.iyv-quote-copy').textContent.replace(/^“|”$/g,''))));
  await page.evaluate(()=>{toast('Journal saved',{label:'View in Reports',open(){}});toast('Routine confirmation',null,true)});
  assert.equal(await page.locator('.toast.on button').innerText(),'View in Reports');
  await page.evaluate(()=>document.querySelector('.toast')?.remove());
  assert.equal(await page.locator('.iy-journal button[onclick="saveJournal()"]').count(),1);
  assert.equal(await page.evaluate(()=>JSON.stringify(A)),beforeReadOnly);
  await page.locator('#journal-input').fill('Isolated visual draft');
  assert.equal(await page.locator('.iyv-draft-pill').isVisible(),true);
  await page.locator('.iyv-draft-pill button').click();
  assert.equal(await page.locator('#journal-input').inputValue(),'Isolated visual draft');
  await page.getByRole('button',{name:'Koru',exact:true}).click();
  assert.equal(await page.locator('#journal-input').inputValue(),'Isolated visual draft');
  await page.locator('.iyv-draft-pill button').click();
  await page.getByRole('button',{name:'Evet, temizle',exact:true}).click();
  assert.equal(await page.locator('#journal-input').inputValue(),'');
  assert.equal(await page.evaluate(()=>JSON.stringify(A)),beforeReadOnly);
  await page.locator('.iyv-subnav summary').click();
  assert.equal(await page.locator('.iyv-subnav[open]').count(),1);
  await page.locator('.iyv-subnav summary').click();
  // Static palette measurements must not sample the intermediate transition colors.
  await page.emulateMedia({reducedMotion:'reduce'});
  const visual=await page.evaluate(()=>{
   const before=JSON.stringify(A),root=document.documentElement,original=root.dataset.t;
   const result=[];
   for(const theme of THEMES){
    root.dataset.t=theme;
   const tabs=document.querySelectorAll('.iyv-quote-tab'),editor=document.querySelector('#journal-input');
   if(tabs.length<2||!editor||getComputedStyle(editor).display==='none')throw Error('Missing reference layout: '+theme);
    const quote=document.querySelector('.iy-quote'),journal=document.querySelector('.iy-journal');
    const fact=document.querySelector('#daily-fact'),link=fact?.querySelector('a'),chip=document.querySelector('.account-chip'),avatar=chip?.querySelector('.avatar');
    if(!fact||!link||!chip||!avatar)throw Error('Missing fact link or account chip/avatar: '+theme);
    const style=getComputedStyle(chip),rootStyle=getComputedStyle(root);
    const expectedInk=rootStyle.getPropertyValue('--ink').trim(),expectedOnAcc=rootStyle.getPropertyValue('--on-acc').trim();
    const probe=document.createElement('span');document.body.append(probe);probe.style.color=expectedInk;const ink=getComputedStyle(probe).color;probe.style.color=expectedOnAcc;const onAcc=getComputedStyle(probe).color;probe.remove();
    const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d');
    const lum=color=>{ctx.clearRect(0,0,1,1);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);const rgba=ctx.getImageData(0,0,1,1).data;if(rgba[3]!==255)throw Error('Non-opaque palette color '+theme+': '+color);const rgb=Array.from(rgba).slice(0,3).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]};
    const contrast=(fg,bg)=>{const a=lum(fg),b=lum(bg);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
    const linkRatio=contrast(getComputedStyle(link).color,getComputedStyle(fact).backgroundColor),chipRatio=contrast(style.color,style.backgroundColor),avatarStyle=getComputedStyle(avatar),avatarRatio=contrast(avatarStyle.color,avatarStyle.backgroundColor);
    result.push({theme,quote:getComputedStyle(quote).borderInlineStartWidth,journal:getComputedStyle(journal).borderInlineStartWidth,background:getComputedStyle(quote).backgroundColor,linkThemed:getComputedStyle(link).color===ink,chipThemed:style.color===onAcc&&avatarStyle.color===onAcc,linkRatio,chipRatio,avatarRatio});
   }
   root.dataset.t=original;
   return {result,unchanged:JSON.stringify(A)===before};
  });
  assert.equal(visual.unchanged,true);
  assert.equal(visual.result.length,17);
  for(const item of visual.result){assert.equal(item.quote,'3px',item.theme);assert.equal(item.journal,'5px',item.theme);assert.equal(item.linkThemed,true,item.theme+' fact link');assert.equal(item.chipThemed,true,item.theme+' account chip');for(const key of ['linkRatio','chipRatio','avatarRatio'])assert.ok(item[key]>=4.5,item.theme+' '+key+' '+item[key])}
  console.log('PASS: all 17 theme palettes match tokens and fact link/account chip/avatar contrast >= 4.5:1');
  await page.emulateMedia({reducedMotion:'no-preference'});
  for(const width of [320,375,430,1440]){
   await page.setViewportSize({width,height:812});
   const geometry=await page.evaluate(()=>{const q=document.querySelector('.iy-quote').getBoundingClientRect(),j=document.querySelector('.iy-journal').getBoundingClientRect();return [q.left,q.right,j.left,j.right,innerWidth]});
   assert.ok(geometry[0]>=-1&&geometry[2]>=-1&&geometry[1]<=geometry[4]+1&&geometry[3]<=geometry[4]+1,'motion cards fit '+width);
  }
  await page.locator('#top-date-trigger').click();
  const calendar=page.locator('#mini-cal');
  await calendar.locator('.iy-mini-header button').last().click();
  assert.equal(await calendar.locator('.mini-cal-grid > *').count(),49);
  assert.equal(await calendar.locator('.mini-cal-grid').evaluate(el=>getComputedStyle(el).animationName),'iy-grid');
  await calendar.locator('.iy-mini-header button').first().click();
  assert.equal(await calendar.locator('.mini-cal-grid > *').count(),49);
  await page.evaluate(()=>closeMiniCal());
  // The native OTP input remains the same node, with its original id and semantics.
  const otp=await page.evaluate(()=>{
   const form=document.createElement('div'),input=document.createElement('input');
   input.id='browser-verify-code';input.type='text';input.autocomplete='one-time-code';
   form.append(input);document.body.append(form);iyDecorateOtp(input);input.focus();
   input.value='123456';input.dispatchEvent(new Event('input',{bubbles:true}));
   const cells=[...form.querySelectorAll('.iy-otp-cell')];
   const result={same:form.querySelector('#browser-verify-code')===input,value:input.value,code:cells.map(c=>c.textContent).join(''),count:cells.length,active:cells.filter(c=>c.classList.contains('iy-otp-active')).length};
   input.value='12345';input.dispatchEvent(new Event('input',{bubbles:true}));result.deleted=cells[5].textContent;
   form.remove();return result;
  });
  assert.deepEqual(otp,{same:true,value:'123456',code:'123456',count:6,active:1,deleted:''});
  const motion=await page.evaluate(()=>{
   const e=document.getElementById('top-date-trigger'),clock=istanbulTime,states=[];
   try{for(const t of ['23:59:59','00:00:01','00:00:02']){istanbulTime=()=>t;iyDateWindow();states.push(e.classList.contains('iy-date-roll'))}}finally{istanbulTime=clock}
   const sample=document.createElement('span');document.body.append(sample);sample.textContent='00:10';iyCounter(sample,'00:09');const counter={value:sample.textContent,animated:!!sample._iyCounterAnimation};sample.remove();
   return {states,counter,ring:iyPipCSS.includes('conic-gradient')};
  });
  assert.deepEqual(motion.states,[true,true,false]);
  assert.equal(motion.counter.value,'00:09');assert.equal(motion.counter.animated,true);assert.equal(motion.ring,true);
  await page.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await page.evaluate(()=>{const el=document.createElement('span');document.body.append(el);iyReplay(el,'iy-shake');const active=el.classList.contains('iy-shake');el.remove();return active}),false);
  await page.evaluate(()=>goTo('app','pomo'));
  await page.locator('.focus-history').waitFor();
  await page.locator('.iyv-subnav summary').click();
  assert.equal(await page.locator('.iyv-subnav').getByRole('button',{name:'Analiz',exact:true}).count(),1);
  await page.locator('.iyv-subnav summary').click();
  await page.setViewportSize({width:1440,height:812});
  assert.equal(await page.locator('#nav-aside').evaluate(el=>getComputedStyle(el).position),'sticky');
  await page.getByRole('button',{name:'Odak hedefleri',exact:true}).filter({visible:true}).click();
  const goals=page.locator('#pomo-goal-drawer');
  assert.equal(await goals.locator('input[type=number]').count(),3);
  const saved=await page.evaluate(()=>JSON.stringify(A));
  await goals.locator('.iyv-goal-steps').first().waitFor();
  await goals.locator('input').first().fill('30');
  await goals.locator('.iyv-goal-steps button').nth(1).click();
  assert.equal(await goals.locator('input').first().inputValue(),'35');
  await goals.locator('.iyv-goal-steps button').first().click();
  assert.equal(await goals.locator('input').first().inputValue(),'30');
  assert.equal(await goals.locator('.iyv-goal-chart').count(),3);
  const bars=goals.locator('.iy-goal-bar');if(await bars.count()){const first=bars.first(),label=await first.getAttribute('aria-label');assert.match(label,/^\d{2}\.\d{2} · /);await first.hover();assert.equal(await first.locator('xpath=../following-sibling::output[1]').textContent(),label);await first.click();assert.equal(await first.locator('xpath=../following-sibling::output[1]').textContent(),label)}
  assert.equal(await page.evaluate(()=>JSON.stringify(A)),saved);
  await goals.getByRole('button',{name:'Kapat'}).click();
  await goals.waitFor({state:'detached'});
  await page.getByRole('button',{name:'Odak hedefleri',exact:true}).filter({visible:true}).click();
  assert.equal(await goals.locator('input').first().inputValue(),'','dismissed draft did not persist');
  await goals.locator('button[type=submit]').click();
  assert.equal(await goals.locator('input[aria-invalid=true]').count(),3);
  assert.equal(await goals.locator('#iy-goal-day').evaluate(el=>getComputedStyle(el).outlineColor),'rgb(212, 70, 80)');
  await goals.locator('#iy-goal-day').fill('1441');
  await goals.locator('button[type=submit]').click();
  assert.equal(await goals.locator('#iy-goal-day').getAttribute('aria-invalid'),'true');
  assert.equal(await page.evaluate(()=>A.focusGoals),undefined);
  await goals.locator('#iy-goal-day').fill('30');
  await goals.locator('#iy-goal-week').fill('150');
  await goals.locator('#iy-goal-month').fill('600');
  await goals.locator('button[type=submit]').click();
  await goals.waitFor({state:'detached'});
  assert.equal(await page.locator('.toast .iyv-save-confirm').count(),1);
  assert.deepEqual(await page.evaluate(()=>A.focusGoals),{day:30,week:150,month:600});
  const persisted=await page.evaluate(()=>{const local=JSON.parse(localStorage.getItem(LSK));return local.accounts[A.u].focusGoals});
  assert.deepEqual(persisted,{day:30,week:150,month:600});
  const after=await page.evaluate(()=>{const copy=JSON.parse(JSON.stringify(A));delete copy.focusGoals;delete copy.updatedAt;return copy});
  const goalBaseline=JSON.parse(saved);delete goalBaseline.updatedAt;assert.deepEqual(after,goalBaseline);
  assert.equal(await page.evaluate(()=>{
   iyOpenGoals();
   return document.querySelectorAll('#pomo-goal-drawer .iyv-goal-steps input').length;
  }),3,'focus goal controls must already exist before the next paint');
  assert.equal(await goals.locator('#iy-goal-day').inputValue(),'30');
  assert.equal(await goals.locator('#iy-goal-week').inputValue(),'150');
  await goals.locator('#iy-goal-day').fill('');
  assert.equal(await goals.locator('#iy-goal-day').inputValue(),'');
  await goals.locator('button[type=submit]').click();assert.equal(await goals.locator('#iy-goal-day').getAttribute('aria-invalid'),'true');
  assert.equal(await page.evaluate(()=>A.focusGoals.day),30);
  await goals.locator('.iy-goal-clear').first().click();
  await goals.locator('button[type=submit]').click();await goals.waitFor({state:'detached'});
  assert.deepEqual(await page.evaluate(()=>A.focusGoals),{day:null,week:150,month:600});
  await page.evaluate(()=>{A=norm(JSON.parse(localStorage.getItem(LSK)).accounts[A.u]);DB.accounts[A.u]=A;P.pomo()});
  await page.getByRole('button',{name:'Odak hedefleri',exact:true}).filter({visible:true}).click();
  assert.equal(await goals.locator('#iy-goal-day').inputValue(),'');
  assert.equal(await goals.locator('#iy-goal-month').inputValue(),'600');
  await goals.getByRole('button',{name:'Kapat'}).click();await goals.waitFor({state:'detached'});
  console.log('PASS: focus goals save, edit, clear, validation, persisted account reload and existing data invariance');

  // Exercise the same ring renderer in a separate document, without opening a real account or native OS window.
  const pipVisual=await page.evaluate(()=>{
   const original=pm,account=JSON.stringify(A);
   const frame=document.createElement('iframe');document.body.append(frame);
   const doc=frame.contentDocument,ring=doc.createElement('div');ring.className='ring';doc.body.append(ring);
   const style=doc.createElement('style');style.textContent=iyvPipStyle;doc.head.append(style);
   const values=[];
   try{
    const read=()=>{iyvPipRing(doc,ring);const arc=ring.querySelector('.iyv-pip-remaining');values.push({remaining:Number(ring.dataset.iyvValue),offset:parseFloat(arc.style.strokeDashoffset),opacity:arc.style.opacity,transition:arc.style.transition,arcs:ring.querySelectorAll('.iyv-pip-svg').length})};
    pm={...original,w:25,b:5,ph:'w',lg:0,left:1500,run:1};read();pm.left=1499;read();pm.left=750;read();pm.left=0;read();
    pm.ph='b';pm.left=300;read();pm.left=150;pm.run=0;read();
    pm.ph='w';pm.left=1500;read();
    pm={...original,w:90,ph:'w',lg:0,left:2700,run:0};read();
    pm.left=NaN;read();
    return {values,unchanged:JSON.stringify(A)===account,rounded:doc.defaultView.getComputedStyle(ring.querySelector('.iyv-pip-remaining')).strokeLinecap};
   }finally{pm=original;frame.remove()}
  });
  assert.deepEqual(pipVisual.values.map(v=>Math.round(v.remaining)),[100,100,50,0,100,50,100,50,0]);
  assert.deepEqual(pipVisual.values.map(v=>Math.round(v.offset)),[0,0,46,92,0,46,0,46,92]);
  assert.equal(pipVisual.values[3].opacity,'0');
  assert.equal(pipVisual.values[4].transition,'none');
  assert.equal(pipVisual.values[6].transition,'none');
  assert.ok(pipVisual.values.every(v=>v.arcs===1));
  assert.equal(pipVisual.rounded,'round');assert.equal(pipVisual.unchanged,true);
  assert.deepEqual(await page.evaluate(()=>[0,9,59,60,61,1500,5400,6000,36000].map(n=>iyPipCompact(n).value)),['00','09','59','01','02','25','90','01:40','10:00']);
  assert.deepEqual(await page.evaluate(()=>[0,9,59,60,3599,3600,36000].map(iyPipClock)),['00:00','00:09','00:59','01:00','59:59','01:00:00','10:00:00']);
  // Fallback has the same circular rendering on browsers without native Document PiP.
  await page.evaluate(()=>{openPomoOverlay();updatePomoOverlay()});
  assert.equal(await page.locator('#pomo-ring .iyv-pip-remaining').count(),1);
  await page.evaluate(()=>closePomoOverlay());
  await page.locator('#pomo-overlay').waitFor({state:'detached'});

  // Reproduce the mobile recording: return without a horizontal swipe.
  await page.close();page=await freshPage(true);
  await page.goto(root+'/review-app.html?lang=tr&page=rep&date=2027-01-03');
  if(await page.locator('#storage-notice').count()){await page.locator('#storage-notice button').click();await page.locator('#storage-notice').waitFor({state:'detached'})}
  await page.evaluate(()=>{showReportDetail('journals');setMobileDockCollapsed(true)});
  const menu=page.locator('#mobile-menu-toggle');
  assert.equal(await menu.isVisible(),true);
  await menu.click();
  await page.locator('#mobile-menu[open]').waitFor();
  await page.locator('#mobile-menu .mobile-menu-item.is-current').click();
  await page.waitForFunction(()=>pg==='rep'&&!reportDetail);
  await page.locator('#mobile-menu').waitFor({state:'detached'});
  for(const [width,height] of [[320,568],[375,812],[430,932],[844,390],[768,1024],[1440,900],[1920,1080],[3840,2160]]){
    await page.setViewportSize({width,height});
    for(const key of ['home','pomo','todo','pc','rep','set']){
      await page.evaluate(key=>{reportDetail='';goTo('app',key)},key);
      await page.waitForFunction(key=>document.querySelector('#nav-aside a.on')?.dataset.k===key,key);
      const bounds=await page.locator('#nav-aside').evaluate(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,w:innerWidth}});
      assert.ok(bounds.left>=-1&&bounds.right<=bounds.w+1,'navigation stays within '+width+'×'+height+' '+key);
      if(key==='pomo'){
       await page.evaluate(()=>iyOpenGoals());const drawer=page.locator('#pomo-goal-drawer');await drawer.locator('.iyv-goal-steps').first().waitFor();
       const fit=await drawer.evaluate(el=>{const card=el.querySelector('.card'),r=card.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&card.scrollWidth<=card.clientWidth+1});assert.ok(fit,'goal drawer fits '+width+'×'+height);
       await drawer.getByRole('button',{name:'Kapat'}).click();await drawer.waitFor({state:'detached'});
      }
    }
  }
  await page.close();page=await freshPage();
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto(root+'/');
  await page.locator('#welcome-continue').waitFor();
  const greeting=await page.locator('.welcome-eyebrow').elementHandle();
  await page.evaluate(()=>setTheme(curTheme()==='black'?'white':'black'));
  assert.equal(await greeting.evaluate(el=>el.isConnected),true,'theme change does not rebuild the greeting');
  assert.equal(await page.locator('.welcome-art .iy-theme-blinds').count(),1);
  assert.equal(await page.locator('body > .iy-theme-blinds').count(),0);
  // Exercise each actual palette, without claiming physical-device or pixel-reference equivalence.
  await page.emulateMedia({reducedMotion:'reduce'});
  const themes=await page.evaluate(()=>[...THEMES]);assert.equal(themes.length,17);
  await page.evaluate(()=>IYAccount.cookieInfo(true));
  await page.locator('#storage-notice').waitFor({state:'visible'});
  for(const theme of themes){
    await page.evaluate(theme=>setTheme(theme),theme);
    assert.equal(await page.evaluate(()=>curTheme()),theme);
    const result=await page.evaluate(()=>{const style=getComputedStyle(document.body),button=document.getElementById('welcome-continue'),r=button.getBoundingClientRect();return {ink:style.getPropertyValue('--ink').trim(),accent:style.getPropertyValue('--acc').trim(),card:style.getPropertyValue('--card').trim(),fits:r.left>=-1&&r.right<=innerWidth+1}});
    assert.ok(result.ink&&result.accent&&result.card&&result.fits,'welcome palette and layout '+theme);
    const ratios=await page.evaluate(()=>{
      const notice=document.getElementById('storage-notice');
      const luminance=color=>{const rgb=color.match(/[\d.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]};
      const bg=luminance(getComputedStyle(notice).backgroundColor);
      return [...notice.querySelectorAll('p,a')].map(el=>{const fg=luminance(getComputedStyle(el).color);return (Math.max(bg,fg)+.05)/(Math.min(bg,fg)+.05)});
    });
    assert.equal(ratios.length,2);assert.ok(ratios.every(r=>r>=4.5),'storage notice text and link contrast '+theme+': '+ratios.join(','));
  }
  console.log('PASS: all 17 actual welcome theme palettes, mobile control bounds and storage notice text/link contrast >= 4.5:1');
  await page.locator('#storage-notice button').click();
  await page.locator('#storage-notice').waitFor({state:'detached'});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.setViewportSize({width:1440,height:900});
  const btn=page.locator('#welcome-continue');await btn.hover();
  await page.waitForFunction(()=>document.getElementById('welcome-continue').classList.contains('iy-pointer-hover'));
  await page.waitForFunction(()=>parseFloat(getComputedStyle(document.getElementById('welcome-continue')).scale)>1);
  await page.mouse.move(0,0);
  await page.waitForFunction(()=>!document.getElementById('welcome-continue').classList.contains('iy-pointer-hover')&&(getComputedStyle(document.getElementById('welcome-continue')).scale==='none'||parseFloat(getComputedStyle(document.getElementById('welcome-continue')).scale)===1));
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
};
