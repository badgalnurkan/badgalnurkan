'use strict';
const assert=require('node:assert/strict');
const sizes=[[320,568],[375,812],[430,932],[844,390],[768,1024],[1440,900],[1920,1080],[3840,2160]];
function exercise(){
 const check=(ok,where)=>{if(!ok)throw Error(where)};
 const one=s=>document.querySelector(s);
 const at=Date.parse('2026-12-20T12:00Z');
 A.focusHistory=[{at,seconds:1500,completed:true},{at:at-3600000,seconds:1200,completed:true}];
 A.pomoInsightEvents=IYProfileMerge.appendInsightEvent({},'break',at+300000,300);
 P.pomo();
 one('.focus-day').click();
 check(one('.insight-grid').textContent.includes('45m'),'combined day');
 check(one('.insight-grid').textContent.includes('5m'),'break');
 for(const text of ['<first>','second']){
  one('#pomo-insight-note').value=text;one('#pomo-insight-save').click();
 }
 check(one('.insight-notes details').textContent.includes('<first>')&&document.querySelectorAll('.iy-stamp').length===2,'saved notes');
 const action=(name,confirm=true,edit='')=>{
  one('[data-note-action="'+name+'"]').click();
  const modal=one('#insight-note-dialog:not(.is-closing)');
  check(modal,'dialog '+name);
  if(name==='edit')modal.querySelector('textarea').value=edit;
  modal.querySelector(confirm?'[data-yes]':'[data-no]').click();
 };
 const active='[data-note-folder="active"]',archived='[data-note-folder="archived"]';
 const original=one('.iy-stamp').textContent;
 one('#pomo-insight-note').value='draft';
 action('edit',true,'updated <note>');
 check(one('.iy-stamp').textContent===original&&one('.iy-note-text').textContent==='updated <note>','edit with original date');
 const edited=one('.iy-note-edited time').textContent;
 check(edited.includes(' · ')&&one('.iy-note-edited time').dateTime,'last edit stamp');
 action('archive',false);check(!one(archived+' article'),'cancel archive');
 action('archive');check(one(archived+' .iy-note-text').textContent==='updated <note>','archive');
 action('restore');check(one(active+' .iy-note-text').textContent==='updated <note>','restore');
 check(one('.iy-note-edited time').textContent===edited,'preserved edit stamp');
 action('archive');action('delete',false);check(one(archived+' article'),'cancel permanent delete');
 action('delete');check(!one(archived+' article')&&one(active+' .iy-note-text').textContent==='<first>','delete one');
 check(one('#pomo-insight-note').value==='draft','draft preserved');
 for(const [kind,key] of [['week','2026-12-14'],['month','2026-12']]){
  A.pomoInsightNotes[kind+':'+key]={text:kind,updatedAt:at};
  openPomoInsight(kind,key);
  action('edit',true,kind+' changed');action('archive');action('restore');
  check(one(active+' .iy-note-text').textContent===kind+' changed',kind+' restore');
 }
 check(insightCanEdit('month','2028-02','2028-02-29')&&!insightCanEdit('month','2028-02','2028-02-28'),'leap month');
 check(insightCanEdit('week','2026-12-14','2026-12-19')&&!insightCanEdit('week','2026-12-14','2026-12-21'),'week boundary');
 restoreInsightOrigin();
 askAnalysisReset();
 one('#analysis-reset [data-index]').click();one('#analysis-reset [data-next]').click();one('#analysis-reset [data-yes]').click();
 check(A.focusHistory.length===1&&A.focusHistory[0].seconds===1200,'selective reset');
 check(insightData(A,'2026-12-20')['2026-12-20'].rest===300,'kept break');
 Object.assign(pm,{run:1,ph:'b',n:5,lg:1,end:Date.now()-1000,segmentStart:Date.now()-61000});
 pTick(true);
 check(!pm.run&&pm.n===0&&pm.left===pm.w*60&&pm.ph==='w'&&!A.pomo.run,'fifth break');
 return true;
}
function dayReminderExercise(){
 const check=(ok,where)=>{if(!ok)throw Error('Day reminder '+where)};
 const one=s=>document.querySelector(s),form=one('.project-add'),name=one('#pn'),date=one('#pd'),trigger=one('#pd-reel'),before=JSON.stringify(A.projects);
 check(form&&name&&date&&trigger,'controls');
 check(date.value===''&&trigger.querySelector('.iy-date-text').textContent==='dd.mm.yy','empty date display');
 form.querySelector('button[type=submit]').click();
 check(name.getAttribute('aria-invalid')==='true'&&date.getAttribute('aria-invalid')==='true'&&trigger.getAttribute('aria-invalid')==='true','both blank invalid');
 check(one('#project-add-error').textContent.trim()&&one('#project-date-error').textContent.trim(),'both error messages');
 check(JSON.stringify(A.projects)===before,'invalid submission preserves projects');
 date.value=addD(today(),1);date.dispatchEvent(new Event('input',{bubbles:true}));date.dispatchEvent(new Event('change',{bubbles:true}));
 check(trigger.querySelector('.iy-date-text').textContent===iyArchiveDate(date.value)&&!trigger.hasAttribute('aria-invalid'),'formatted date and cleared error');
 check(!one('#project-date-error').textContent&&name.getAttribute('aria-invalid')==='true','independent validation');
 name.value='Reminder verification';name.dispatchEvent(new Event('input',{bubbles:true}));
 form.querySelector('button[type=submit]').click();
 check(A.projects.some(p=>p.n==='Reminder verification'&&p.d===addD(today(),1)),'saved ISO date');
 check(one('.project-task time[datetime="'+addD(today(),1)+'"]')?.textContent===iyArchiveDate(addD(today(),1)),'saved visible date');
 return true;
}
async function englishExercise(){
 const check=(value,msg)=>{if(!value)throw Error('English '+msg)};
 const one=s=>document.querySelector(s);
 const click=s=>{const el=one(s);check(el,'missing '+s);el.click()};
 const act=(a,v)=>click('[data-en="'+a+'"]'+(v!==undefined?'[data-value="'+v+'"]':''));
 const preserved=()=>JSON.stringify([A.tasks,A.plans,A.activeDays,A.journal,A.pomo,A.presets,A.focusGoals,A.focusHistory,A.pomoInsightNotes,A.qs,A.annualReports,A.future,A.futureMeta,A.timedArchive,A.fog,DB.beige]);
 const before=preserved();
 if(!one('.iye-launch button')){
  const context=[location.href,pg,typeof IYE,document.querySelector('#mn')?.innerText?.slice(0,75)];
  try{P.home()}catch(e){throw Error(context+' '+e+' '+e.stack)}
  throw Error('Missing English launch '+context);
 }
 click('.iye-launch button');check(IYE.active(),'launch');
 check(one('.top-brand').textContent.includes('english'),'header');
 const w=A.english;
 act('screen','library');check(one('[data-en="topic"]')&&!w.run,'browse lessons');
 pg='pomo';P.pomo();check(one('#iye-tense')&&!w.run,'browse Pomodoro');
 pg='home';P.home();act('screen','home');check(!Object.keys(w.studyDays).length&&!w.level,'no passive activity');
 check(!one('#mn [onclick*="switchTo(false)"]')&&one('header .iye-switch'),'single return link');
 act('start','level');check(w.run.ids.length===20,'placement');
 const answerAll=()=>{
  const count=w.run.ids.length;
  for(let i=0;i<count;i++){act('answer',0);if(i+1<count)act('jump',i+1)}
  act('submit');
 };
 const originalConfirm=window.confirm;
 let offered=false;
 try{
  window.confirm=message=>{offered=message.includes('C1')&&message.includes('C2');return false};
  answerAll();
 }finally{window.confirm=originalConfirm}
 check(offered&&w.level==='B2','declined advanced placement');
 act('screen','home');act('daily',-1);check(one('#iye-recall'),'daily unknown');
 one('#badgal-q').value='What is my weakest topic?';act('badgal-ask');await new Promise(r=>setTimeout(r,300));
 check(one('#badgal-answer')?.textContent.length>0&&w.aiUsage?.count===1&&one('#badgal')?.textContent.includes('v1.0.0'),'badgal local answer');
 const journal=one('#iye-journal textarea');
 journal.value='Draft';journal.dispatchEvent(new Event('input',{bubbles:true}));
 check(journal.maxLength===1000&&one('#iye-journal output').textContent==='5/1000','live counter');
 const reminder=one('[data-english="reminder"]');
 reminder.querySelector('button[type=submit]').click();
 check(reminder.elements.namedItem('label').getAttribute('aria-invalid')==='true'&&reminder.elements.namedItem('date').getAttribute('aria-invalid')==='true','both exam fields required');
 check(reminder.querySelector('.iy-reel-trigger'),'shared date reel');
 const dateControl=reminder.querySelector('.iy-date-control'),dateTrigger=dateControl?.querySelector('button.iy-date-trigger');
 check(dateControl&&dateTrigger&&dateControl.querySelectorAll('button').length===1,'single exam date control');
 check(dateTrigger.getAttribute('aria-invalid')==='true'&&dateTrigger.textContent.includes('dd.mm.yy'),'empty exam date');
 dateTrigger.click();click('#iy-date-reel .iy-reel-actions button:last-child');
 check(dateTrigger.querySelector('.iy-date-text').textContent===iyArchiveDate(istanbulDayKey())&&!dateTrigger.hasAttribute('aria-invalid')&&reminder.elements.namedItem('label').getAttribute('aria-invalid')==='true','exam date format and independent validation');
 reminder.elements.namedItem('label').value='Mock';
 reminder.querySelector('button[type=submit]').click();
 const key=Object.keys(w.reminders)[0],confirm=()=>click('#iye-confirm button[type=submit]');
 check(key&&one('#iye-journal textarea').value==='Draft','preserved journal draft');
 act('edit',key);one('#iye-confirm input').value='Renamed';
 check(one('#iye-confirm .iy-date-trigger')&&one('#iye-confirm [name=time]').value==='09:00','shared edit date and time');
 one('#iye-confirm [name=time]').value='13:10';confirm();
 check(w.reminders[key].time==='13:10'&&one('#iye-reminders .project-task small').textContent.includes('13:10'),'reminder time');
 check(w.reminders[key].text==='Renamed','rename');
 check(!one('#iye-reminders [data-en=miss]')&&one('#iye-reminders .project-task').querySelectorAll('button').length===2,'active reminder controls');
 const move=()=>{act('archive',key);click('#archive-confirm input[value=done]');check(w.reminders[key].archivedAt,'archive');act('reminder-archive')};
 move();check(one('#iye-reminder-archive.modal [data-en=restore]'),'archive dialog');
 act('miss',key);check(w.reminders[key].status==='miss'&&one('#iye-reminder-archive .iy-miss.iy-pulse'),'miss');act('done',key);
 act('restore',key);check(one('#iye-confirm .iy-date-trigger')&&one('#iye-confirm [name=time]').value==='13:10','restore date and time');
 click('#iye-confirm .iy-date-trigger');click('#iy-date-reel .iy-reel-actions button:last-child');confirm();check(!w.reminders[key].archivedAt,'restore');
 move();act('erase',key);confirm();check(!w.reminders[key],'permanent delete');
 click('#iye-journal button');check(w.reflections[istanbulDayKey()].text==='Draft','lesson saved');
 check(!one('#iye-journal textarea').value&&one('#iye-journal output').textContent==='0/1000'&&one('.toast button'),'cleared journal and report action');
 one('#iye-journal textarea').value='Second';click('#iye-journal button');
 check(Object.keys(w.reflections).length===2,'same day entries preserved');
 const todayKey=istanbulDayKey(),original=location.href;
 const url=new URL(original);url.searchParams.set('date',addD(todayKey,1));
 const oldQuestion=one('#iye-daily .iye-stem').textContent;
 one('#iye-journal textarea').value='Unsaved';history.replaceState(null,'',url);refreshDailyContent();
 check(one('#iye-daily .iye-stem').textContent!==oldQuestion&&one('#iye-journal textarea').value==='Unsaved','midnight refresh preserves drafts');
 history.replaceState(null,'',original);refreshDailyContent();
 act('insights');one('#iye-confirm input').value='12';confirm();check(w.streakGoal===12,'goal');
 act('start','lesson');answerAll();
 check(Number.isInteger(w.completed[istanbulDayKey()]),'daily completion');
 act('screen','coach');
 const listenPrompt=one('#iye-coach .iye-form p[lang="en"]')?.textContent;
 const synthDescriptor=Object.getOwnPropertyDescriptor(window,'speechSynthesis'),utteranceDescriptor=Object.getOwnPropertyDescriptor(window,'SpeechSynthesisUtterance'),spoken=[];
 class FakeUtterance{constructor(text){this.text=text;this.lang='';this.rate=1;this.voice=null}}
 const fakeSpeech={speaking:false,pending:false,paused:false,cancelled:0,getVoices:()=>[{lang:'en-GB',localService:true}],resume(){},cancel(){this.cancelled++},speak(u){spoken.push(u)}};
 try{
  Object.defineProperty(window,'speechSynthesis',{value:fakeSpeech,configurable:true});
  Object.defineProperty(window,'SpeechSynthesisUtterance',{value:FakeUtterance,configurable:true});
  act('listen');
  const listen=one('#iye-coach [data-en="listen"]');
  check(listenPrompt&&spoken.length===1&&spoken[0].text===listenPrompt&&spoken[0].lang==='en-GB'&&spoken[0].voice?.lang==='en-GB','coach audio prompt');
  check(fakeSpeech.cancelled===0&&listen.getAttribute('aria-busy')==='true'&&listen.classList.contains('is-speaking'),'audio starts without cancel race');
  spoken[0].onstart();spoken[0].onend();
  check(listen.getAttribute('aria-busy')===null&&!listen.classList.contains('is-speaking')&&/^(Dinle|Listen)$/.test(listen.textContent),'audio resets after speech');
  act('listen');spoken[1].onerror({error:'synthesis-failed'});
  check(spoken.length===2&&listen.getAttribute('aria-busy')===null&&/Audio playback could not start|Seslendirme bu cihazda başlatılamadı/.test(one('.toast')?.textContent||''),'audio error feedback');
  let voiceHandler=null;
  Object.assign(fakeSpeech,{getVoices:()=>[],addEventListener:(name,fn)=>{if(name==='voiceschanged')voiceHandler=fn},removeEventListener:()=>{voiceHandler=null}});
  act('listen');
  check(spoken.length===2&&listen.getAttribute('aria-busy')==='true','waits for English voices');
  fakeSpeech.getVoices=()=>[{lang:'en-US',localService:true}];voiceHandler();
  check(spoken.length===3&&spoken[2].lang==='en-US'&&spoken[2].voice?.lang==='en-US','English voice after voices load');
  spoken[2].onend();
 }finally{
  if(synthDescriptor)Object.defineProperty(window,'speechSynthesis',synthDescriptor);else delete window.speechSynthesis;
  if(utteranceDescriptor)Object.defineProperty(window,'SpeechSynthesisUtterance',utteranceDescriptor);else delete window.SpeechSynthesisUtterance;
 }
 const form=one('form[data-english="reply"]');
 form.querySelector('textarea').value='I has an appointment.';
 form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
 check(Object.values(w.dialogues)[0]?.status==='grammar','coaching');
 act('unknown-reply');check(one('#iye-coach .iye-chat')&&Object.values(w.dialogues).length===2,'coach memory');
 act('screen','exam');act('exam',6);check(w.run.ids.includes('xc0-0'),'memory');answerAll();
 pg='todo';P.todo();one('#nt').value='Private English task';addT();
 check(w.tasks[0]?.t==='Private English task','tasks');
 pg='pomo';P.pomo();check(one('#iye-tense'),'picker');
 IYE.chooseTopic(4);one('#iye-tense').value='';one('#iye-tense').dispatchEvent(new Event('change'));
 check(!IYE.focusName()&&one('#pl').textContent.includes('1/5'),'optional topic');
 IYE.chooseTopic(4);const now=Date.parse('2026-12-20T12:00Z');
 logFocusSegment(now,now-1500000,true);persistPomodoroState();P.pomo();
 check(w.focusHistory[0]?.topic===4&&one('.iye-focus').textContent.includes('Present Perfect'),'focus history');
 click('.focus-day');click('#pomo-insight-save');check(one('#pomo-insight-note').getAttribute('aria-invalid')==='true','empty focus note');one('#pomo-insight-note').value='Only English';click('#pomo-insight-save');
 check(Object.keys(w.pomoInsightNotes).length===1,'notes');
 restoreInsightOrigin();pg='rep';
 const joined=A.reportJoinedAt;
 A.reportJoinedAt='2026-11-01T09:00:00.000Z';
 P.rep();check(one('.iye')&&!one('.iy-report-overview'),'reports');
 check(document.querySelectorAll('.report-archives .row > button.iy-glass-control').length===3,'Day-style archives');
 for(const kind of ['summary','journals','answers']){
  act(kind);check(one('#iye-archive-page')&&!one('.report-archives'),kind+' separate view');
  if(kind==='journals'){
   click('#iye-archive-page .iy-archive-cover');
   check(one('.iy-archive-page time')&&!one('.iy-archive-page small').textContent.includes('2026'),'single journal date');
   act('journal-edit');one('#iye-confirm textarea').value='Edited';confirm();
   act('journal-archive');confirm();check(Object.keys(w.lessonArchive).length===1,'journal archived');
   act('journal-folder');act('journal-restore');confirm();check(Object.keys(w.reflections).length===2,'journal restored');
   act('journal-archive');confirm();act('journal-folder');act('journal-delete');confirm();
   check(!Object.keys(w.lessonArchive).length&&Object.keys(w.reflections).length===1,'permanent delete only selected');
   const freshKey=Object.keys(w.reflections)[0];act('journals');act('journal-delete',freshKey);confirm();
   check(!w.reflections[freshKey]&&w.lessonArchive?.[freshKey]===undefined&&Number(w.deletedLessons?.[freshKey])>0,'active journal permanent delete');
  }
  act('archive-back');check(one('.report-archives'),'back to archives');
 }
 const tabs=document.querySelectorAll('#iye-overview .iy-glass-tabs button');
 check(tabs.length===3,'period tabs');tabs[2].click();
 check(tabs[2].getAttribute('aria-pressed')==='true','annual report');
 act('review-form','week');
 const review=one('[data-english="review"]');
 review.querySelector('button:not([type=button])').click();
 check(review.querySelectorAll('[aria-invalid="true"]').length===3,'report input warnings');
 for(const field of review.querySelectorAll('textarea'))field.value='English only';
 review.querySelector('button:not([type=button])').click();
 act('answers');check(Object.values(w.reviews).length===1&&!one('#iye-archive-page').textContent.includes('English only'),'year-end lock');act('archive-back');
 act('review-form','week');check(one('[data-english="review"] textarea').value==='English only','edit in open period');
 const beforeDelete=one('[data-english="review"]').querySelectorAll('textarea').length;one('[data-en="review-delete"]').click();
 check(one('[data-english="review"]').querySelectorAll('textarea').length===beforeDelete-1,'delete added report question');
 act('reports');
 A.reportJoinedAt=joined;
 pg='pc';P.pc();check(one('.progress-calendar')&&one('#fn-text')&&one('#iye-tenses:not([open])'),'study calendar and compact tenses');
 const originalFog=w.fog;toggleCalendarFog();check(w.fog!==originalFog,'fog');toggleCalendarFog();
 toggleBeige();check(w.beige&&document.documentElement.dataset.beige==='true','beige');toggleBeige();
 const noteDay=addD(istanbulDayKey(),2);
 one('#fnd').value=noteDay;one('#fn-text').value='English future';newNote();saveNote(noteDay);
 check(w.future[noteDay]==='English future','English future note');
 delNote(noteDay);applyArchiveRequest();check(w.timedArchive.notes[0]?.text==='English future'&&!w.future[noteDay],'English future archive');
 restoreTimedArchiveNote(0);one('#timed-restore-date').value=noteDay;saveRestoredTimedArchiveNote(0);
 check(w.future[noteDay]==='English future'&&!w.timedArchive.notes.length,'restore English future note');
 check(one('#iye-completed .iye-review')&&one('#iye-countdown .iy-archive-cover'),'tense archive and calendar');
 click('#iye-countdown .iy-archive-cover');act('clock');check(one('#iye-clock-modal .iye-time strong'),'clock');closeModal('iye-clock-modal');
 act('rename');one('#iye-confirm input').value='My topic';confirm();check(Object.values(w.topicNames).includes('My topic'),'folder name');
 pg='set';P.set();act('target','YDS');check(w.target==='YDS','goal');
 resetSys();check(one('#reset-modal').textContent.includes('Only English'),'reset scope');closeModal('reset-modal');
 check(before===preserved(),'Day isolation');
 IYE.switchTo(false);check(!IYE.active()&&before===preserved(),'return');
 IYE.switchTo(true);check(A.english===w&&w.tasks[0].t==='Private English task','resume');
 act('screen','exam');check(!document.querySelector('#iye-form-20'),'no edition picker');
 act('target','YÖKDİL');check(!document.querySelector('[data-en="exam"][data-value="80"]'),'select a subject first');
 act('field','health');act('exam',80);
 check(w.run.field==='health'&&w.run.ids.length===80&&w.run.ids.every(id=>IYEPapers.question(id).domain==='health'),'health paper');
 act('pause');act('screen','exam');act('target','YDS');check(one('.iye-hero h1')?.textContent==='YDS','no YÖKDİL field beside YDS');act('resume');
 check(w.run.target==='YÖKDİL'&&w.run.field==='health','resuming keeps the original field');
 answerAll();act('screen','exam');act('exam',20);check(w.run.form===1&&w.run.ids.length===20&&w.run.target==='YDS','mini exam');act('answer',1);
 const examEnd=w.run.end;
 IYE.switchTo(false);check(before===preserved(),'Day unchanged while exam is suspended');
 IYE.switchTo(true);check(w.run?.answers[0]===1&&w.run.end===examEnd,'exam continuation');
 pg='pomo';P.pomo();
 Object.assign(pm,{w:32,b:6,run:1,ph:'w',n:0,end:Date.now()+32*60000,segmentStart:Date.now(),paused:false});
 IYE.switchTo(false);
 check(!pm.run&&w.pomo.w===32&&w.pomo.paused&&before===preserved(),'separate paused timer');
 IYE.switchTo(true);check(pm.w===32&&pm.paused,'timer restored from original subject');
 return true;
}

async function verify(browser,name,root){
 await require('./device-targets.browser.cjs')(browser,name,root);
 const page=await browser.newPage({reducedMotion:'reduce',serviceWorkers:'block'});
 try{
  await page.addInitScript(()=>localStorage.setItem('iydu.storage-notice.v1','test'));
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const visit=key=>page.goto(root+'/review-app.html?lang=en&page='+key+'&date=2026-12-20',{waitUntil:'domcontentloaded'});
  await visit('pomo');
  assert.equal(await page.evaluate(exercise),true);
  await page.locator('#analysis-reset').waitFor({state:'detached'});
  await page.evaluate(()=>openPomoInsight('day','2026-12-20'));
  await page.locator('[data-note-folder="active"] summary').click();
  for(const [width,height] of sizes){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>document.fonts.ready.then(()=>true));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' day overflow '+width);
  }
  await page.setViewportSize({width:320,height:568});
  await visit('rep');
  await page.evaluate(()=>M(iyArchiveMarkup([['2026-12-20',{text:'A'}],['2026-12-19',{text:'B'}]])));
  await page.locator('.iy-archive-cover').click();
  const panel=page.locator('.iy-archive-spread');
  const width=(await panel.boundingBox()).width;
  for(const [x,expected] of [[width-12,'1'],[12,'0']]){
   await panel.click({position:{x,y:12}});
   assert.equal(await page.locator('.iy-archive-book').getAttribute('data-index'),expected);
  }
  await visit('todo');
  await page.evaluate(()=>{A.backlog=['Read','Walk','Read'];A.backlogArchive=['a','b','a'];P.todo()});
  const move=page.locator('.backlog-active').getByRole('button',{name:'Move all to today',exact:true});
  for(const [width,height] of sizes){
   await page.setViewportSize({width,height});
   const rect=await move.boundingBox();
   assert.ok(rect&&rect.width>0&&rect.x>=-1&&rect.x+rect.width<=width+1,name+' backlog button '+width);
  }
  await page.setViewportSize({width:320,height:568});
  await move.click();
  assert.deepEqual(await page.evaluate(()=>[A.backlog,A.backlogArchive,A.tasks.slice(-3).map(t=>t.t)]),[[],['a','b','a'],['Read','Walk','Read']]);
  assert.ok(await move.isDisabled());
  await page.locator('.backlog-archive summary').first().click();
  await page.locator('.backlog-archive').getByText('Move all to today',{exact:true}).click();
  assert.deepEqual(await page.evaluate(()=>[A.backlogArchive.length,...A.tasks.slice(-3).map(x=>x.t)]),[0,'a','b','a']);
  await page.evaluate(()=>{A.backlog=['Old one','Old two'];P.todo()});
  await page.locator('.backlog-active').getByRole('button',{name:'Delete all',exact:true}).click();
  await page.locator('#backlog-delete-all').getByRole('button',{name:'Yes',exact:true}).click();
  assert.deepEqual(await page.evaluate(()=>A.backlog),[]);
  await page.evaluate(()=>{A.backlog=['Archived one','Archived two'];P.todo()});
  await page.locator('.backlog-active').getByRole('button',{name:'Move all to archive',exact:true}).click();
  assert.deepEqual(await page.evaluate(()=>A.backlogArchive.map(x=>typeof x==='string'?x:x.t)),['Archived one','Archived two']);
  await page.locator('.backlog-archive summary').first().click();
  await page.locator('.backlog-folder>summary').click();
  const folderForm=page.locator('.backlog-folder form');
  await folderForm.locator('input[name=folder]').fill('My month');
  await folderForm.locator('button[type=submit]').click();
  assert.equal(await page.evaluate(()=>A.backlogFolderNames[istanbulDayKey().slice(0,7)]),'My month');
  await page.evaluate(()=>{A.tasks=[];A.completedBatches={};A.plans={};P.todo()});
  const checkLock=async locked=>{
   assert.equal(await page.locator('#plan-input').isDisabled(),locked);
   assert.equal(await page.locator('.tomorrow-plan-add button').isDisabled(),locked);
  };
  const add=async n=>{
   await page.locator('#nt').fill('Task '+n);
   await page.locator('button[onclick="addT()"]').click();
  };
  await checkLock(true);
  await add(1);
  await page.locator('#tl .ck').click();
  await checkLock(true);
  assert.match(await page.locator('#tomorrow-hint').textContent(),/at least 5.*1\/5/);
  for(let n=2;n<=8;n++)await add(n);
  for(let i=0;i<6;i++){
   await page.locator('#tl .ck:not(.on)').first().click();
   await checkLock(true);
  }
  await page.locator('#tl .task:not(.done) .xx').click();
  await checkLock(true);
  assert.match(await page.locator('#tomorrow-hint').textContent(),/7\/8/);
  for(const [width,height] of sizes){
   await page.setViewportSize({width,height});
   const rect=await page.locator('#tomorrow-hint').boundingBox();
   assert.ok(rect&&rect.x>=-1&&rect.x+rect.width<=width+1,name+' planning hint '+width);
  }
  await page.setViewportSize({width:320,height:568});
  await page.locator('#tl .ck:not(.on)').click();
  await checkLock(false);
  await page.locator('#plan-input').fill('Tomorrow');
  await page.locator('.tomorrow-plan-add button').click();
  await page.evaluate(()=>{A.backlog=['Extra'];P.todo()});
  await move.click();
  await checkLock(true);
  assert.ok(await page.locator('#tomorrow-plans button').isDisabled());
  await page.locator('#tl .ck').click();
  await checkLock(false);
  assert.equal(await page.locator('#tomorrow-plans .task span').textContent(),'Tomorrow');
  console.log('PASS',name,'minimum five, all tasks, crossed tasks, backlog relock, saved plans and eight layouts');
  await visit('home');
  await page.evaluate(async()=>{document.querySelector('#nur-q').value='What should I do today?';await askNurkan()});
  assert.ok((await page.locator('#nur-answer').textContent()).length>0);
  assert.equal(await page.evaluate(()=>A.aiUsage?.count),1);
  assert.ok((await page.locator('#nur-assistant').textContent()).includes('v1.0.0'));
  await page.locator('.iy-quiz button').first().click({timeout:10000});
  assert.equal(await page.locator('.iy-quiz .iy-right').count(),1);
  await page.evaluate(()=>{A.journal={'2026-12-18':{text:'keep'},'2026-12-17':{text:'remove'}};goTo('app','set')});
  await page.locator('#mn').waitFor();
  assert.equal(await page.evaluate(()=>{
    resetSys();
    const box=document.querySelector('#reset-modal');
    [...box.querySelectorAll('label')].find(x=>x.textContent.includes('2026-12-17')).querySelector('input').click();
    box.querySelector('[data-next]').click();box.querySelector('[data-yes]').click();
    return !A.journal['2026-12-17']&&A.journal['2026-12-18'].text==='keep';
  }),true);
  await visit('home');
  assert.equal(await page.evaluate(englishExercise),true);
  for(const [width,height] of sizes){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>document.fonts.ready.then(()=>true));
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
   assert.ok(overflow<=1,name+' English layout '+width+' extra '+overflow);
  }
  assert.ok(await page.evaluate(()=>{const user=A,before=JSON.stringify(A.pomo);goHome();return A===null&&user.english.pomo.w===32&&JSON.stringify(user.pomo)===before&&!IYE.active()&&!!document.querySelector('.iy-english-entry')}));
  await page.locator('.iy-english-entry').click();
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('iye.open')),'requested');
  // Only review-app accepts this synthetic login. No OAuth requests are sent.
  await page.goto(root+'/review-app.html?lang=tr&page=welcome&date=2026-12-20#access_token=preview',{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{history.replaceState(null,'',location.pathname+location.search);window.postMessage('preview-login',location.origin)});
  await page.locator('[data-en="start"][data-value="level"]').waitFor({timeout:5000});
  assert.equal(await page.evaluate(()=>IYE.active()),true);
  await page.locator('[data-en="start"][data-value="level"]').click();
  await page.locator('[data-en="answer"][data-value="-1"]').click();
  await page.locator('[data-en="submit"]').click();
  assert.equal(await page.evaluate(()=>A.english.run.ids.length),25);
  await page.locator('[data-en="submit"]').click();
  assert.equal(await page.evaluate(()=>A.english.level),'A1');
  await page.locator('.iye-tabs [data-en="screen"][data-value="home"]').click();
  await page.locator('#iye-journal textarea').fill('New lesson');
  await page.locator('#iye-journal button').click();
  await page.locator('.toast button').click({timeout:5000});
  await page.locator('#iye-archive-page .iy-archive-cover').click({timeout:5000});
  assert.equal(await page.locator('#iye-archive-page .iye-entry').first().textContent(),'New lesson');
  await page.locator('[data-en="screen"][data-value="library"]').click();
  await page.locator('[data-en="topic"][data-value="0"]').click();
  assert.equal(await page.locator('#iye-form-sheet').count(),0);
  await page.locator('[data-en="sheet"]').click();
  const originalSheet=await page.evaluate(()=>A.english.run);
  assert.equal(originalSheet.ids.length,12);
  await page.locator('[data-en="pause"]').click();
  await page.locator('[data-en="resume"]').click();
  assert.deepEqual(await page.evaluate(()=>A.english.run),originalSheet);
  for(const [action,ext] of [['doc','.doc'],['sheet-pdf','.pdf'],['key','-answer-key.pdf']]){
   const [file]=await Promise.all([page.waitForEvent('download',{timeout:12000}),page.locator('[data-en="'+action+'"]').click()]);
   assert.ok(file.suggestedFilename().endsWith(ext));
   assert.equal(await file.failure(),null);
  }
  // iOS can enter print media after print() has returned. Simulate that order.
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>{window.print=()=>{window.askedToPrint=true}});
  await page.locator('[data-en="print"]').click();
  assert.equal(await page.evaluate(()=>window.askedToPrint),true);
  assert.equal(await page.locator('#iye-print').isVisible(),false);
  // Chromium fires afterprint during page.pdf(), so generate it last.
  for(const width of [320,768,1440,390]){
   await page.setViewportSize({width,height:844});
   await page.emulateMedia({media:'print'});
   const sheet=page.locator('#iye-print');
   assert.equal(await sheet.isVisible(),true);
   assert.equal(await sheet.locator('article').count(),12);
   assert.equal(await sheet.locator('article span').count(),60);
   assert.ok((await sheet.innerText()).includes(originalSheet.sheetRef));
   assert.equal(await page.locator('#mn .iye').isVisible(),false);
   assert.equal(await page.locator('header.top').isVisible(),false);
   assert.equal(await page.locator('footer').first().isVisible(),false);
   assert.equal(await sheet.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)');
   assert.equal(await sheet.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   if(width===390&&browser.browserType().name()==='chromium'){
    const pdf=await page.pdf({format:'A4',printBackground:true});
    assert.ok(pdf.length>5000);
   }
   await page.emulateMedia({media:'screen'});
   assert.equal(await sheet.isVisible(),false);
  }
  assert.deepEqual(await page.evaluate(()=>A.english.run),originalSheet);
  await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  await page.locator('[data-en="pause"]').click();
  assert.equal(await page.locator('#iye-print').count(),0);
  await page.locator('[data-en="resume"]').click();
  await page.locator('[data-en="print"]').click();
  assert.equal(await page.locator('#iye-print').count(),1);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#iye-print').count(),0);
  console.log('PASS',name,'delayed worksheet print, options, preview isolation and cancellation');
  await page.evaluate(()=>{pg='pomo';P.pomo();pS()});
  assert.equal(await page.evaluate(()=>!!pm.run&&!IYE.focusName()),true);
  await page.evaluate(()=>IYE.switchTo(false));
  await page.goto(root+'/review-app.html?lang=tr&page=home&date=2026-12-20',{waitUntil:'domcontentloaded'});
  assert.equal(await page.evaluate(dayReminderExercise),true);
  assert.equal(await page.evaluate(englishExercise),true);
  await page.evaluate(()=>IYE.switchTo(false));
  console.log('PASS',name,'English placement, course, coach, exams, Pomodoro, notes, Day isolation, eight layouts');
  console.log('PASS',name,'focus days, note editing, archive, restore, deletion, resets, fifth break, backlog, quiz and eight layouts');
 }finally{await page.close()}
}
module.exports={verify,exercise,sizes,englishExercise,dayReminderExercise};
