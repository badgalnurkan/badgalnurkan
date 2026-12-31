'use strict';
(function(global,source){
const papers=typeof module!=='undefined'?require('./english-papers.js'):global.IYEPapers;
const exam=typeof module!=='undefined'?require('./english-exams.js'):global.IYEExams;
const study=typeof module!=='undefined'?require('./english-study.js'):global.IYEStudy;
const levels=typeof module!=='undefined'?require('./english-levels.js'):global.IYELevels;
const {topics,bank,scenes}=source,baseQuestions=new Map([...bank,...study.followUpBank,...exam.bank,...(levels?[...levels.advancedBank,...levels.grammarBank]:[])].map(q=>[q.id,q]));
const byId={get:id=>baseQuestions.get(id)||source.practiceQuestion(id)||papers.question(id),has:id=>baseQuestions.has(id)||!!source.practiceQuestion(id)||!!papers.question(id)};
const shuffle=items=>{const a=items.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const gap=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000);
function streak(log,day){
 const days=Object.keys(log||{}).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&d<=day&&log[d]).sort().reverse();
 if(!days.length||gap(days[0],day)>2)return 0;
 let n=1;while(n<days.length&&gap(days[n],days[n-1])<=2)n++;
 return n;
}
function initial(day){
 return {day,tasks:[],backlog:[],backlogArchive:[],hist:{},completedBatches:{},plans:{},presets:[{w:25,b:5},{w:50,b:10}],laps:[],
  future:{},futureMeta:{},timedArchive:{notes:[]},fog:true,beige:false,lessonArchive:{},studyDays:{},completed:{},attempts:{},reminders:{},reflections:{},daily:{},dialogues:{},turns:{},focusHistory:[],focusGoals:{},pomoInsightNotes:{}};
}
function metrics(w){
 const stats=topics.map(()=>({total:0,errors:0})),missed=new Map();
 for(const run of Object.values(w.attempts).sort((a,b)=>a.at-b.at)){
  run.ids.forEach((id,i)=>{
   const q=byId.get(id);if(!q)return;
   const ok=run.answers[i]===0;
   if(!ok)missed.set(id,true);else missed.delete(id);
   const stat=stats[q.topic];if(stat){stat.total++;if(!ok)stat.errors++}
  });
 }
 return {stats,missed:[...missed.keys()]};
}
function plan(w,day){
 if(Number.isInteger(w.completed[day]))return w.completed[day];
 if(w.lesson&&w.lesson.day<=day)return w.lesson.topic;

 const totals=topics.map(()=>0);
 Object.values(w.completed).forEach(i=>{if(totals[i]!=null)totals[i]++});
 const {stats}=metrics(w),bands=['A1','A2','B1','B2','C1','C2'];
 const priority=i=>totals[i]*100+Math.abs(bands.indexOf(topics[i][1])-bands.indexOf(w.level))*3-4*stats[i].errors/Math.max(1,stats[i].total)+i/20;
 return topics.map((_,i)=>i).sort((a,b)=>priority(a)-priority(b))[0];
}

function nextForm(w,kind,topic,n){
 const history=Object.values(w.attempts).filter(r=>r.form&&(kind==='sheet'?r.kind==='sheet'&&r.topic===topic:r.code&&r.ids.length===n&&r.target===(w.target||'')&&(w.target!=='YÖKDİL'||r.field===w.field))).sort((a,b)=>a.at-b.at);
 const used=new Set();
 for(const r of history){if(used.size===50)used.clear();used.add(r.form)}
 const last=history.at(-1)?.form||0;
 for(let i=0;i<50;i++){const number=(last+i)%50+1;if(!used.has(number))return number}
 return last%50+1;
}
function choose(w,kind,topic,n,form=nextForm(w,kind,topic,n)){
 if(kind==='level')return study.placement.slice();
 const levelNumber=levels&&Number.isInteger(levels.levelIndex[w.level])?levels.levelIndex[w.level]:null;
 if(kind==='sheet')return Array.from({length:source.sheetSize},(_,slot)=>(levelNumber!=null?'w3-'+levelNumber+'-'+topic+'-'+(form-1)+'-'+slot:'w2-'+topic+'-'+(form-1)+'-'+slot));
 if(kind==='lesson'){
  const base=bank.filter(q=>q.topic===topic),round=Object.values(w.attempts).filter(a=>a.topic===topic).length;
  return shuffle([base[round%6],...base.slice(6)]).map(q=>q.id);
 }
 if(exam.targets.includes(w.target))return papers.select(w.target,w.field,form,n);
 const {missed}=metrics(w),memory=Object.values(w.dialogues).filter(x=>x.id).sort((a,b)=>b.at-a.at);
 const seen=new Set(Object.values(w.attempts).flatMap(r=>r.ids||[]));
 const recall=[...new Set(memory.map(m=>'x'+m.id).filter(id=>byId.has(id)&&!seen.has(id)))];
 const weak=new Set(missed.map(id=>byId.get(id)?.topic).filter(Number.isInteger));
 const priority=topics.map((_,i)=>(form-1+i)%12).sort((a,b)=>Number(weak.has(b))-Number(weak.has(a)));
 if(n===6||n===20){
  const ids=papers.select('general',null,form,n);
  if(recall.length)ids[ids.length-1]=recall[0];
  for(let i=0;i<(n===20?2:1);i++){
   ids[(n===20?2:1)+i]=levelNumber==null
    ?(n===20?'xfm':'xfs')+priority[i]+'-'+(form-1)+'-0'
    :`xw-${levelNumber}-${priority[i]}-${form-1}-${n===20?6:11}`;
  }
  return ids;
 }
 const recent=Object.values(w.attempts).filter(a=>a.code).sort((a,b)=>b.at-a.at)[0]?.ids||[];
 const ranked=shuffle(exam.bank.filter(q=>!q.id.startsWith('xc')));
 const weight=q=>(recent.includes(q.id)?10:0)-(weak.has(q.topic)?4:0);
 ranked.sort((a,b)=>weight(a)-weight(b));
 const varied=['Reading','Vocabulary','Cohesion','Meaning'].map(name=>ranked.find(q=>q.name===name).id);
 const grammarCount=n>=80?24:n>=20?6:1;
 const transfer=Array.from({length:grammarCount},(_,i)=>levelNumber!=null?'xw-'+levelNumber+'-'+priority[i%12]+'-'+(form-1)+'-'+Math.floor(i/12):'xf'+priority[i%12]+'-'+(form-1)+'-'+Math.floor(i/12));
 return shuffle([...new Set([...recall.slice(0,3),...transfer,...varied,...ranked.map(q=>q.id)])].slice(0,n));
}
const normalize=t=>String(t).trim().replace(/[‘’]/g,"'").replace(/\s+/g,' ');
function checkReply(value,turn){
 const answer=normalize(value),forms=[turn[2],...turn[5].split('|')].map(normalize);
 const plain=t=>t.toLowerCase().replace(/[,.?!]/g,'').trim();
 const target=forms.find(s=>plain(s)===plain(answer));
 if(forms.includes(answer))return 'correct';
 if(/^(i|we|they|you) (has|is)\b|^(she|he|it) (have|are)\b|\bdoes (it|she|he) (opens|costs)\b|\bi am look for\b/i.test(answer))return 'grammar';
 if(target)return target.toLowerCase()===answer.toLowerCase()?'capital':'punctuation';
 if(turn[3].split('|').some(s=>plain(s)===plain(answer)))return 'grammar';
 return 'alternative';
}
function dailyQuestion(day){
 const offset=gap('2026-01-01',day);
 const topic=((offset%topics.length)+topics.length)%topics.length;
 const round=Math.abs(Math.floor(offset/topics.length))%6;
 return byId.get('t'+topic+'-'+round);
}
const pure={dailyQuestion,nextForm,streak,initial,metrics,plan,choose,checkReply};
if(typeof module!=='undefined'){module.exports=pure;return}
let owner=null,stage='home',detail=0,scene=0,entry=false,deadlineTimer=0;
const active=()=>!!A&&A===owner;
const scope=account=>account&&account===owner?account.english:account;
const data=()=>owner.english,day=()=>istanbulDayKey(),lang=(a,b)=>tr()?a:b;
const uid=()=>rndHex(20);
const title="Improvin' your english.";
const stamp=at=>{const p=noteStamp(at);return p.date+' · '+p.time};
const button=(action,text,value='',cls='g s')=>`<button type="button" class="${cls}" data-en="${action}" data-value="${esc(value)}">${esc(text)}</button>`;
const msg=(a,b)=>toast(lang(a,b));
const record=()=>{if(!active())return false;data().studyDays[day()]=true;return save()};
let speechUtterance=null,speechTimer=0,speechWatch=0,speechToken=0,speechVoiceHandler=null;
function speechApi(){
 const synth=global.speechSynthesis,Ctor=global.SpeechSynthesisUtterance;
 return synth&&typeof synth.speak==='function'&&typeof Ctor==='function'?{synth,Ctor}:null;
}
function speechVoice(synth){
 let voices=[];try{voices=Array.from(synth.getVoices?.()||[])}catch{}
 const english=voices.filter(v=>/^en(?:[-_]|$)/i.test(String(v?.lang||'')));
 return english.find(v=>/^en[-_]GB$/i.test(v.lang)&&v.localService)||english.find(v=>/^en[-_]GB$/i.test(v.lang))||english.find(v=>v.localService)||english[0]||null;
}
function setSpeechButton(playing){
 const btn=document.querySelector('#iye-coach [data-en="listen"]');if(!btn)return;
 btn.classList.toggle('is-speaking',!!playing);
 if(playing){btn.setAttribute('aria-busy','true');btn.textContent=lang('Dinleniyor…','Playing…')}
 else{btn.removeAttribute('aria-busy');btn.textContent=lang('Dinle','Listen')}
}
function primeSpeechVoices(){
 const api=speechApi();if(!api)return;
 try{api.synth.getVoices()}catch{}
}
function stopSpeech(){
 speechToken++;clearTimeout(speechTimer);speechTimer=0;clearTimeout(speechWatch);speechWatch=0;
 const current=speechUtterance;speechUtterance=null;setSpeechButton(false);
 const api=speechApi();
 if(api&&speechVoiceHandler){try{api.synth.removeEventListener?.('voiceschanged',speechVoiceHandler)}catch{} speechVoiceHandler=null}
 if(api&&(current||api.synth.speaking||api.synth.pending)){try{api.synth.cancel()}catch{}}
}
function speakCoach(){
 if(!active())return;
 const api=speechApi();
 if(!api){msg('Bu tarayıcı seslendirmeyi desteklemiyor.','This browser does not support audio playback.');return}
 const {turns,n}=sceneState(data()),text=String(turns[n]?.[0]||'');if(!text)return;
 const {synth,Ctor}=api,token=++speechToken;
 const busy=!!(speechTimer||speechUtterance||synth.speaking||synth.pending);
 clearTimeout(speechTimer);speechTimer=0;clearTimeout(speechWatch);speechWatch=0;speechUtterance=null;
 const begin=()=>{
  if(token!==speechToken||!active())return;
  speechTimer=0;
  const utterance=new Ctor(text);
  const voice=speechVoice(synth);
  if(voice){utterance.voice=voice;utterance.lang=String(voice.lang||'en-GB').replace('_','-')}
  else utterance.lang='en-GB';
  utterance.rate=1;utterance.pitch=1;
  speechUtterance=utterance;
  let started=false;
  const finish=announce=>{
   if(speechUtterance!==utterance)return;
   speechUtterance=null;clearTimeout(speechWatch);speechWatch=0;
   if(token===speechToken)setSpeechButton(false);
   if(announce)msg('Seslendirme bu cihazda başlatılamadı.','Audio playback could not start on this device.');
  };
  utterance.onstart=()=>{
   if(speechUtterance!==utterance||token!==speechToken)return;
   started=true;setSpeechButton(true);clearTimeout(speechWatch);
   speechWatch=setTimeout(()=>{if(speechUtterance===utterance)finish(false)},Math.min(30000,Math.max(5000,text.length*150)));
  };
  utterance.onend=()=>finish(false);
  utterance.onerror=event=>{
   if(speechUtterance!==utterance)return;
   const reason=String(event?.error||'');
   finish(!['interrupted','canceled','cancelled'].includes(reason));
  };
  setSpeechButton(true);
  speechWatch=setTimeout(()=>{
   if(speechUtterance!==utterance)return;
   const failed=!started;finish(failed);
   if(failed){try{synth.cancel()}catch{}}
  },3000);
  try{
   if(synth.paused){try{synth.resume()}catch{}}
   synth.speak(utterance);
  }catch{finish(true)}
 };
 const start=()=>{
  if(token!==speechToken||!active())return;
  let voices=[];try{voices=Array.from(synth.getVoices?.()||[])}catch{}
  if(voices.length||typeof synth.addEventListener!=='function'){begin();return}
  setSpeechButton(true);
  const proceed=()=>{
   try{synth.removeEventListener?.('voiceschanged',proceed)}catch{}
   if(speechVoiceHandler===proceed)speechVoiceHandler=null;
   clearTimeout(speechTimer);speechTimer=0;
   if(token===speechToken)begin();
  };
  speechVoiceHandler=proceed;
  synth.addEventListener('voiceschanged',proceed);
  speechTimer=setTimeout(proceed,1000);
 };
 if(busy){
  try{synth.cancel()}catch{}
  speechTimer=setTimeout(start,150);
 }else start();
}
function sessions(value){
 try{if(value===false)sessionStorage.removeItem('iye.open');else if(value)sessionStorage.setItem('iye.open',value);else return sessionStorage.getItem('iye.open')}catch{}
}
function request(){entry=true;sessions('requested');continueFromWelcome()}
function pause(){
 stopSpeech();cancelRowReorder();closePomoPip();if(pm.run)pS();closePomoOverlay();
 if(scope(A)?.stopwatch?.running)swStop();
 clearInterval(pm.swI);clearInterval(pm.iv);
}
let journalLink=null;
function setMode(english){
 if(!A||view!=='app'||english===active())return;
 journalLink=null;draft=null;pause();clearInterval(deadlineTimer);document.getElementById('notification-banners')?.remove();pomoInsightOwner=null;pomoInsightView=null;insightOrigin=null;
 reportDetail='';stage='home';scene=0;pg='home';owner=english?A:null;
 if(english){
  if(!A.english||typeof A.english!=='object'||Array.isArray(A.english))A.english=initial(today());
  A.english.fog??=true;
  sessions('user:'+(A.authUid||A.u));
 }else sessions(false);
 entry=false;applyTheme();
 restorePomodoroState();
 save();
}
function switchTo(english){
 if(!A||view!=='app')return;
 setMode(english);history.replaceState({v:'app',p:'home'},'','');shell();window.scrollTo(0,0);
}
function beforeShell(){
 if(!A)return;
 if(!active()&&(entry||sessions()==='requested'||sessions()==='user:'+(A.authUid||A.u)))setMode(true);
 if(!active())return;

 if(pg!=='home')stage='home';
}
function clear(){stopSpeech();journalLink=null;draft=null;owner=null;stage='home';scene=0;sessions(false);entry=false;clearInterval(deadlineTimer)}
// Auth redirects load the welcome shell before the verified session is available.
function welcome(){
 if(sessions()==='requested'&&new URLSearchParams(location.hash.slice(1)).has('access_token'))return;
 clear();
}
function header(){
 if(!active())return;
 document.title=title;
 const brand=document.querySelector('.top-brand');if(brand)brand.textContent=title;
 const credit=document.querySelector('.brand-credit');if(credit)credit.textContent='made by bad gal nurkan.';
}
function launch(){
 return `<div class="card iye-launch"><div><small>${lang('İngilizce çalış','English practice')}</small><h2>Improvin’ your english.</h2></div><button type="button" onclick="IYE.switchTo(true)">${lang('Başla','Open')} ↗</button></div>`;
}
function nav(){
 const w=data(),count=streak(w.studyDays,day());
 const tabs=[['home','Bugün','Today'],['library','Dersler','Lessons'],['exam','Denemeler','Exams'],['coach','Konuşma koçu','Speaking coach']];
 return `<div class="iye-bar"><small class="mut">${w.level?esc(w.level)+' · '+esc(w.target||'Main Approach'):lang('Etkileşime girmeden rahatlıkla gezebilirsin. İlk alıştırmadan önce seviyeni belirle.','Browse freely. Take the placement test before your first exercise.')}</small>
 <button class="iye-streak g" data-en="insights" aria-haspopup="dialog" title="${lang('Seri içgörüleri','Streak insights')}"><small>${lang('Seri','Streak')}</small><strong>${count}</strong> ↗</button></div>
 <nav class="iye-tabs" aria-label="English">${tabs.map(([key,a,b])=>`<button class="s ${pg==='home'&&stage===key?'':'g'}" data-en="screen" data-value="${key}">${lang(a,b)}</button>`).join('')}</nav>`;
}
function mount(html){
 const root=document.querySelector('#mn');if(!root||!active())return;
 root.innerHTML=`<div class="iye">${nav()}${html}</div>`;root.querySelectorAll('form[data-english]').forEach(formReady);fitTextFields(root);header();iyvSubnav();iyGlassDecorate(root);
}
function go(key,value=0){
 if(!active())return;
 stopSpeech();stage=key;detail=value;
 if(pg!=='home')goTo('app','home');else {home();iyReplay(document.querySelector('#mn'),'an');window.scrollTo(0,0)}
}
const number=n=>String(n).padStart(2,'0');
function levelCard(){
 return `<section class="card iye-hero"><small>MAIN APPROACH · 01</small><h1>${lang('Nereden başlayalım?','Where shall we start?')}</h1>
 <p>${lang('20 soruyla kolaydan zora ilerle. Zorlandığın son bölümde en fazla 5 ek soru çıkabilir. Boş bırakabilirsin.','20 untimed questions from easy to hard, then up to 5 easier follow-ups. You can leave blanks.')}</p>
 <p class="mut">${lang('Bu çalışma A1–C2 aralığında bir başlangıç önerisi sunar. Temel 20 soruda en az 17 doğru yaparsan isteğe bağlı ileri C1–C2 aşaması eklenir.','This practice suggests a starting point from A1 to C2. If you get at least 17 of the first 20 right, an optional advanced C1–C2 stage is added.')}</p>
 ${data().run?'':button('start',lang('Seviyemi belirle','Start placement'),'level','')}</section>`;
}
function hero(w){
 const now=day(),i=plan(w,now),topic=topics[i],done=Number.isInteger(w.completed[now]);
 
 return `<section class="card iye-hero"><small>${esc(w.level)} · ${lang('GÜNÜN KONUSU','TODAY’S TENSE')} · ${number(Object.keys(w.completed).length+(done?0:1))}</small>
 <h1>${topic[0]}</h1><p>${topic[tr()?3:4]}</p><p class="iye-form">${topic[2]}</p>
 ${done?`<p class="iye-ok">✓ ${lang('Bugünkü ders tamamlandı. Yarın yeni bir konu açılacak.','Daily lesson complete. A new topic opens tomorrow.')}</p>`:button('start',w.lesson?.started?lang('Kaldığın yerden devam et','Resume lesson'):lang('Günlük çalışmaya başla','Start daily practice'),'lesson','')}
 </section>${dailyCard(w,now)}`;
}
function refreshDaily(){
 if(!active()||view!=='app'||pg!=='home'||stage!=='home')return;
 const card=document.querySelector('#iye-daily'),now=day();
 if(!card||card.dataset.day===now)return;
 card.outerHTML=dailyCard(data(),now);
 iyGlassDecorate(document.querySelector('#iye-daily'));
 const heroCard=document.querySelector('#mn .iye-hero');
 if(heroCard&&data().level){const wrap=document.createElement('template');wrap.innerHTML=hero(data());heroCard.replaceWith(wrap.content.firstElementChild);iyGlassDecorate(document.querySelector('#mn .iye-hero'))}
 const field=document.querySelector('#iye-reminders [name=date]');
 if(field)field.min=now;
}
function dailyCard(w,now){
 const answer=w.daily[now],q=byId.get(answer?.id)||dailyQuestion(now),topic=topics[q.topic];
 return `<section class="card" id="iye-daily" data-day="${now}"><h2>${lang('Günün tense sorusu','Daily tense question')}</h2><p class="mut">${lang('İpucu','Clue')} · ${topic[5]}</p>
 <p class="iye-stem">${q.prompt}</p><div class="iye-choices">${[2,0,3,1,4].map((j,k)=>{const ix=(j+Number(now.slice(-2)))%5;return answer?`<span class="${ix===0?'iye-ok':ix===answer.choice?'iye-bad':''}">${ix===0?'✓ ':ix===answer.choice?'✕ ':''}${q.options[ix]}</span>`:button('daily',q.options[ix],ix)}).join('')}${answer?'':button('daily',skip(),-1)}</div></section>`;
}
const skip=()=>lang('Bilmiyorum',"I don’t know");
function needLevel(){
 msg('Çalışmaya başlamadan önce seviyeni belirle.','Take the placement test before practising.');
 return go(data().run?'run':'level');
}
function formReady(form){
 form.noValidate=true;
 for(const field of form.querySelectorAll('input[required],textarea[required]')){
  if(field.dataset.englishReady)continue;
  field.dataset.englishReady='1';
  if(!field.id)field.id='iye-'+uid();
  const slot=document.createElement('p');slot.className='report-field-error';slot.id=field.id+'-error';slot.setAttribute('role','alert');
  field.setAttribute('aria-describedby',slot.id);
  field.after(slot);
  field.addEventListener('input',()=>{
   if(field.value.trim()&&field.validity.valid&&(!field.maxLength||field.value.length<=field.maxLength||field.maxLength<0))clearFieldFeedback(field,slot);
  });
 }
}
function validate(form){
 const errors=[];
 const date=form.querySelector('.iye-reminder-field input[type=date]');
 if(date)date.min=day();
 for(const field of form.querySelectorAll('[required]')){
  const slot=document.getElementById(field.id+'-error');
  let error='';
  if(!field.value.trim()&&field.type==='date')error=lang('Lütfen bir tarih seç.','Please select a date.');
  else if(!field.value.trim())error=lang('Bu alan boş bırakılamaz.','This field cannot be empty.');
  else if(field.maxLength>0&&field.value.length>field.maxLength)error=lang('Karakter sınırını aştın.','Character limit exceeded.');
  else if(!field.validity.valid)error=field.type==='date'?lang('Bugünü veya ilerideki bir tarihi seç.','Select today or a future date.'):lang('Geçerli bir değer gir.','Enter a valid value.');
  if(error)errors.push([field,slot,error]);else clearFieldFeedback(field,slot);
 }
 if(errors.length)showFieldErrors(errors);
 return !errors.length;
}
function showDialog(title,body,accept,onConfirm){
 const w=data(),id='iye-dialog';
 openModal(id,`<form id="iye-confirm" novalidate><h2>${esc(title)}</h2>${body}<div class="row"><button type="submit">${esc(accept)}</button><button type="button" class="iy-no" data-cancel>${t('no')}</button></div></form>`);
 const form=document.querySelector('#iye-confirm');
 formReady(form);
 const date=form.querySelector('.iye-reminder-field input[type=date]');
 if(date)iyReminderDateControl(date);
 form.querySelector('[data-cancel]').onclick=()=>closeModal(id);
 form.onsubmit=e=>{
  e.preventDefault();
  if(!active()||data()!==w||!form.isConnected||form.closest('.is-closing'))return;
  if(!validate(form))return;
  if(onConfirm(new FormData(form))!==false){closeModal(id);save();toast(t('saved'))}
 };
}
function examTime(r){
 return /^([01]\d|2[0-3]):[0-5]\d$/.test(r.time)?r.time:'09:00';
}
function examDue(r){
 return projectReminderTime({d:r.date,reminderAt:r.date+'T'+examTime(r)+':00+03:00'});
}
function reminderFields(r={}){
 const dateId='iye-date-'+uid();
 return `<div class="iye-reminder-field"><label><input name="label" aria-label="${lang('Deneme adı','Exam name')}" placeholder="${lang('Deneme adı','Exam name')}" maxlength="100" required value="${esc(r.text||'')}"></label></div>
 <div class="iye-reminder-field"><label for="${dateId}">${lang('Deneme tarihi','Exam date')}</label><input id="${dateId}" name="date" type="date" required min="${day()}" value="${r.date>=day()?esc(r.date):''}"></div>
 ${r.text?`<div class="iye-reminder-field"><label>${lang('Hatırlatma saati · Türkiye','Reminder time · Türkiye')}<input name="time" type="time" required value="${examTime(r)}"></label></div>`:''}`;
}
function reminderRow([id,r]){
 if(r.archivedAt){
  const state=r.status==='done'?lang(' · Tamamlandı',' · Completed'):r.status==='miss'?lang(' · Tamamlanmadı',' · Not completed'):'';
  const choices=['done','miss'].map(action=>`<button type="button" class="g s ${action==='miss'&&r.status===action?'iy-miss':''}" data-en="${action}" data-value="${esc(id)}" data-archived="${esc(String(r.archivedAt))}" aria-pressed="${r.status===action}">${action==='done'?lang('Yapıldı','Done'):lang('Yapılmadı','Not done')}</button>`).join('');
  return `<article class="note-tile"><b>${esc(r.text)}</b><p>${esc(r.date)}${state}</p><div class="row">${choices}${button('restore',lang('Düzenle / geri yükle','Edit / restore'),id)}${button('erase',t('delete'),id)}</div></article>`;
 }
 const when=lang('Hatırlatma','Reminder')+' · '+reportDateLabel(r.date)+' '+examTime(r);
 return `<div class="task project-task" data-reminder="${esc(id)}"><span>${esc(r.text)} · <time datetime="${esc(r.date)}">${iyArchiveDate(r.date)}</time> · ${futureNoteCountdown(r.date)}<small class="mut">${when}</small></span>
 ${button('edit',lang('Düzenle','Edit'),id)}${button('archive',lang('Arşivle','Archive'),id)}</div>`;
}
function reminderArchive(){
 const w=data(),id='iye-reminder-archive';
 const past=Object.entries(w.reminders).filter(([,r])=>r.archivedAt).sort((a,b)=>b[1].archivedAt-a[1].archivedAt);
 openModal(id,`<h2>${lang('Deneme hatırlatmaları arşivi','Exam reminders archive')}</h2>
 <p class="mut">${lang('Kayıtlar otomatik silinmez. Geri yüklerken yeni bir tarih seç.','Records are not automatically deleted. Choose a new date when restoring.')}</p>
 <div class="note-grid">${past.map(reminderRow).join('')||t('noRecords')}</div>
 <button class="g" type="button" data-close>${lang('Kapat','Close')}</button>`);
 const modal=document.getElementById(id);
 iyGlassDecorate(modal);
 modal.onclick=e=>{
  if(e.target.closest('[data-close]'))return closeModal(id);
  const b=e.target.closest('button[data-en]');
  if(!b||!active()||data()!==w||modal.classList.contains('is-closing'))return;
  if(['done','miss'].includes(b.dataset.en)){
   const key=b.dataset.value,r=w.reminders[key];
   if(!r?.archivedAt||String(r.archivedAt)!==b.dataset.archived)return;
   r.status=b.dataset.en;r.updatedAt=Date.now();save();
   const tile=b.closest('article'),next=document.createElement('template');
   next.innerHTML=reminderRow([key,r]);
   const row=next.content.firstElementChild;tile.replaceWith(row);iyGlassDecorate(row);
   const choice=row.querySelector('[aria-pressed=true]');choice.focus({preventScroll:true});
   if(r.status==='miss'){vibrateTask();choice.classList.add('iy-pulse')}
   return;
  }
  if(['restore','erase'].includes(b.dataset.en))reminderAction(b.dataset.en,b.dataset.value);
 };
}
function reminderAction(action,id){
 const w=data(),item=w.reminders[id];if(!item)return;
 const restore=action==='restore',erase=action==='erase',edit=action==='edit';
 if(!!item.archivedAt!==(restore||erase))return;
 if(action==='archive'){
  openModal('archive-confirm',`<h2>${lang('Denemeyi tamamladın mı?','Did you complete the exam?')}</h2><p>${esc(item.text)}</p><p class="mut">${lang('Her iki yanıt da hatırlatmayı arşivler.','Either answer archives this reminder.')}</p><div class="row">
  <label class="review-choice"><input type="checkbox" value="done">${t('yes')}</label>
  <label class="review-choice iy-no"><input type="checkbox" value="miss">${t('no')}</label>
  <button class="g" type="button" data-cancel>${t('cancel')}</button></div>`);
  const dialog=document.getElementById('archive-confirm');
  dialog.querySelector('[data-cancel]').onclick=()=>closeModal('archive-confirm');
  dialog.onchange=e=>{
   if(!e.target.checked||!active()||data()!==w||w.reminders[id]!==item||item.archivedAt||dialog.classList.contains('is-closing'))return;
   item.archivedAt=Date.now();item.status=e.target.value;
   if(item.status==='miss'){vibrateTask();e.target.closest('label').classList.add('iy-pulse')}
   closeModal('archive-confirm');save();home();toast(lang('Arşive taşındı.','Moved to archive.'));
  };
  return;
 }
 const title=edit?lang('Denemeyi düzenle','Edit exam'):restore?lang('Hatırlatmayı geri getir','Restore reminder'):erase?lang('Kalıcı olarak silinsin mi?','Delete permanently?'):lang('Arşive taşınsın mı?','Move to archive?');
 showDialog(title,edit||restore?reminderFields(restore?{...item,date:''}:item):`<p>${esc(item.text)} · ${fmt(item.date)}</p>`,edit||restore?t('save'):t('yes'),fields=>{
  if(w.reminders[id]!==item)return;
  if(edit||restore){
   Object.assign(item,{text:fields.get('label').trim(),date:fields.get('date'),time:fields.get('time'),updatedAt:Date.now()});
   if(restore){delete item.archivedAt;item.status=''}
  }else if(erase)delete w.reminders[id];
  const key='english:'+id;
  if(w.noticeDelivered)delete w.noticeDelivered[key];
  if(w.notifications)w.notifications=w.notifications.filter(x=>x.id!==key);
  if(erase||restore)closeModal('iye-reminder-archive');
  home();reminders();
  if(erase&&Object.values(w.reminders).some(r=>r.archivedAt))reminderArchive();
 });
}
let draft=null;
function journal(w){
 const text=draft?.w===w?draft.value:'';
 return `<section class="card iy-journal" id="iye-journal"><h2>${lang('Dersin nasıl geçti?','How was your lesson?')}</h2>
 <form data-english="reflection" data-day="${day()}"><textarea name="text" required maxlength="1000" rows="3" aria-label="${lang('Ders notu','Reflection')}" placeholder="${lang('Neyi öğrendin, neyi tekrar etmek istersin?','What did you learn? What needs another try?')}">${esc(text)}</textarea><div class="iye-between iye-journal-actions"><button type="submit" class="iy-glass-control iy-action">${t('save')}</button><output>${text.length}/1000</output></div></form></section>`;
}
document.addEventListener('input',e=>{
 const form=e.target.form;
 if(active()&&form?.dataset.english==='reflection'){
  draft={w:data(),date:form.dataset.day,value:e.target.value};
  form.querySelector('output').textContent=e.target.value.length+'/1000';
 }
});
function recallBook(w){
 const entries=study.unknowns(w).filter(x=>byId.has(x.id));
 if(!entries.length)return '';
 return `<details class="card iye-archive" id="iye-recall"><summary>${lang('Hatırlatmalar · Bilmiyorum ve boşlar','Recall · Unknown and skipped')} (${entries.length})</summary>
 ${entries.map(({id,count})=>{const q=byId.get(id);return `<article class="iye-review"><small>${esc(q.name)} · ×${count}</small><p>${esc(q.prompt)}</p><b>${esc(q.options[0])}</b><p>${esc(q.why)}</p></article>`}).join('')}</details>`;
}
function dashboard(w){
 const list=Object.entries(w.reminders).sort((a,b)=>a[1].date.localeCompare(b[1].date)),past=list.filter(([,r])=>r.archivedAt);
 const {missed}=metrics(w),weak=[...new Set(missed.map(id=>byId.get(id)?.name).filter(Boolean))].slice(0,3);
 const review=weak.length?`<section class="card"><h2>${lang('Sana özel tekrar','Your review')}</h2><p>${weak.join(' · ')}</p>${button('review',lang('Yanlışlarımı çalış','Practise mistakes'))}</section>`:'';
 return (w.level?hero(w):levelCard()+dailyCard(w,day()))+recallBook(w)+review+journal(w)+badgalCard(w)+`<section class="card" id="iye-reminders"><div class="row iye-reminder-heading"><h2>${lang('Deneme hatırlatmaları','Exam reminders')}</h2><button type="button" class="g s iy-glass-control" data-en="reminder-archive" aria-haspopup="dialog">${lang('Arşiv','Archive')} (${past.length})</button></div>
 ${list.filter(([,r])=>!r.archivedAt).map(reminderRow).join('')}
 <form data-english="reminder" class="project-add iye-form-grid">${reminderFields()}<button type="submit" class="iy-glass-control iy-action">${t('add')}</button></form>
 <p class="mut">${lang('Varsayılan hatırlatma deneme günü Türkiye saatiyle 09.00’da gelir. Saati Düzenle ile değiştirebilirsin.','The default reminder is at 09:00 Türkiye time on the exam date. Choose Edit to change it.')}</p></section>`;
}
function insights(){
 const w=data(),s=study.insights(w.studyDays,day(),w.streakGoal||7);
 const cards=[[lang('Şu an','Current'),s.current],[lang('En uzun seri','Longest'),s.best],[lang('Çalışılan gün','Active days'),s.active+'/'+s.window],[lang('Boş geçen gün','Missed days'),s.absent],[lang('Sona eren seri','Lost streaks'),s.lost],[lang('Bu hedefe ulaşan seri','Streaks reaching this goal'),s.reached]];
 const value=s.current>=s.goal?lang('Hedefe ulaştın','Goal reached')+' · +'+(s.current-s.goal):lang('Hedefe kalan gün','Days to goal')+' · '+(s.goal-s.current);
 showDialog(lang('Seri içgörüleri','Streak insights'),`<div class="iye-grid">${cards.map(([name,v])=>`<article class="note-tile"><small>${name}</small><h2>${v}</h2></article>`).join('')}</div>
 <p class="mut">${lang('Sıklık ilk çalışmandan itibaren son 30 günü kapsar. Bugün bitmeden devamsızlık sayılmaz. İki tam gün ara verirsen seri sıfırlanır.','Attendance covers up to 30 days since your first session. Today is not counted as missed. Two full days away reset a streak.')}</p>
 <p>${value}</p><progress max="${s.goal}" value="${Math.min(s.current,s.goal)}"></progress><label>${lang('Seri hedefin (gün)','Streak goal (days)')}<input type="number" name="goal" required min="1" max="9007199254740991" step="1" value="${s.goal}"></label>`,t('save'),fields=>{w.streakGoal=Number(fields.get('goal'))});
}
const BADGAL_LIMIT=25;
const BADGAL_SOURCES={
 'YDT':['ÖSYM · YDT kılavuzu','https://www.osym.gov.tr/2026yuksekogretim-kurumlari-sinavi-yks-kilavuzu'],
 'YDS':['ÖSYM · YDS kılavuzu','https://www.osym.gov.tr/2026-yds2-kilavuz-ve-basvuru-bilgileri'],
 'YÖKDİL':['ÖSYM · YÖKDİL kılavuzu','https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-k4uy69-30101755.pdf']
};
function badgalUsage(w){
 const todayKey=day();
 if(!w.aiUsage||typeof w.aiUsage!=='object'||w.aiUsage.day!==todayKey)w.aiUsage={day:todayKey,count:0};
 if(!Number.isInteger(w.aiUsage.count)||w.aiUsage.count<0)w.aiUsage.count=0;
 return w.aiUsage;
}
function badgalLeft(w){return Math.max(0,BADGAL_LIMIT-badgalUsage(w).count)}
let badgalHardwarePromise=null;
function badgalHardware(){
  if(!badgalHardwarePromise){
    badgalHardwarePromise=(async()=>{
      let gpu='none',vramMB=0;
      try{
        const gl=document.createElement('canvas').getContext('webgl')||document.createElement('canvas').getContext('experimental-webgl');
        if(gl){const debug=gl.getExtension('WEBGL_debug_renderer_info');const renderer=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);const r=String(renderer||'').toLowerCase();if(/nvidia|amd|radeon|intel.*arc|apple.*m[123]/.test(r))gpu='dedicated';else if(/intel|apple|mali|adreno|vivante/.test(r))gpu='integrated';}
      }catch(_){}
      try{if(navigator.gpu){const adapter=await navigator.gpu.requestAdapter();if(adapter){const info=adapter.adapterInfo||{};gpu=info.deviceType==='discrete-gpu'?'dedicated':'integrated';}}}
      catch(_){}
      try{if(navigator.storage&&navigator.storage.estimate){const est=await navigator.storage.estimate();vramMB=Math.floor((est.quota||0)/(1024*1024));}}
      catch(_){}
      return {gpu,vramMB};
    })();
  }
  return badgalHardwarePromise;
}
async function badgalCallAI(w,query){
  const session=globalThis.sbSession?.();
  if(!session?.access_token||session?.user?.id!==(globalThis.A?.authUid||globalThis.A?.u))return {ok:false,code:'UNAUTHORIZED',provider:'none'};
  const hardware=await badgalHardware();
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
  try{
    const response=await fetch(globalThis.SUPABASE_URL+'/functions/v1/ai-assistant',{
      method:'POST',headers:{'apikey':globalThis.SUPABASE_KEY,'Authorization':'Bearer '+session.access_token,'Content-Type':'application/json'},
      body:JSON.stringify({assistant:'badgal',question:query,context:{level:w.level,target:w.target,field:w.field,completed:Object.keys(w.completed||{}),attempts:Object.values(w.attempts||{}).length,reminders:Object.values(w.reminders||{}).filter(r=>!r.archivedAt).slice(0,5)},hardware}),signal:controller.signal,cache:'no-store'
    });
    let result=null;try{result=await response.json()}catch(_){}
    if(!response.ok){
      if(response.status===401&&globalThis.sbRefresh?.())return badgalCallAI(w,query);
      return {ok:false,code:result?.code||'HTTP_'+response.status,provider:'none',model:result?.model};
    }
    return {ok:true,answer:result.answer||'',model:result.model,provider:result.provider||'model_server',tier:result.tier};
  }catch(e){
    if(e.name==='AbortError')return {ok:false,code:'TIMEOUT',provider:'none'};
    return {ok:false,code:'NETWORK',provider:'none'};
  }finally{clearTimeout(timer)}
}
function badgalChecks(w){
 const issues=[],attempts=Object.values(w.attempts||{}).sort((a,b)=>a.at-b.at);
 const seenCorrect=new Set(),flips=new Set();
 for(const r of attempts)(r.ids||[]).forEach((id,i)=>{
  if(r.answers?.[i]===0)seenCorrect.add(id);
  else if(seenCorrect.has(id))flips.add(id);
 });
 if(flips.size)issues.push(lang(flips.size+' soruya önce doğru, sonra yanlış vermişsin. Kararsız bildiğin bu konuları tekrar et.','You answered '+flips.size+' question(s) correctly earlier and wrongly later. Review these inconsistent topics.'));
 const missingField=attempts.filter(r=>r.code&&r.target==='YÖKDİL'&&!fieldName(r.field)).length;
 if(missingField)issues.push(lang(missingField+' YÖKDİL kaydında alan bilgisi eksik.',missingField+' YÖKDİL attempt record(s) are missing field information.'));
 const leakedField=attempts.filter(r=>r.code&&r.target!=='YÖKDİL'&&r.field).length;
 if(leakedField)issues.push(lang(leakedField+' kayıtta YÖKDİL dışı hedefe alan bilgisi karışmış görünüyor.',leakedField+' record(s) carry a YÖKDİL field on a non-YÖKDİL target.'));
 const uncertain=Object.values(w.dialogues||{}).filter(x=>x.status==='alternative').length;
 if(uncertain)issues.push(lang(uncertain+' konuşma yanıtın kesin değerlendirilemedi; örnek yanıtla karşılaştır.',uncertain+' coach repl(ies) could not be graded reliably; compare the model answer.'));
 const unknown=attempts.reduce((n,r)=>n+(r.ids||[]).filter(id=>!byId.has(id)).length,0);
 if(unknown)issues.push(lang(unknown+' kayıtlı soru artık soru bankasında bulunamıyor.',unknown+' recorded question(s) are no longer in the question bank.'));
 return issues.length?issues:[lang('Kayıtlarında çakışan yanıt, eksik sınav alanı veya belirsiz değerlendirme bulamadım.','I found no conflicting answers, missing exam fields or uncertain grading in your records.')];
}
function badgalWeakTopic(w){
 const {stats}=metrics(w);
 let best=null;
 stats.forEach((s,i)=>{if(s.total&&(best===null||s.errors/Math.max(1,s.total)>best.rate))best={i,rate:s.errors/Math.max(1,s.total),errors:s.errors,total:s.total}});
 return best;
}
function badgalAnswer(w,query){
 const q=String(query||'').toLocaleLowerCase('tr');
 const target=w.target||'Main Approach';
 if(/kaynak|source|ösym|osym|kılavuz|kilavuz|guide/.test(q)){
  const rows=BADGAL_SOURCES[w.target]?[BADGAL_SOURCES[w.target]]:Object.values(BADGAL_SOURCES);
  return lang('Güvenilir kaynaklar: ','Reliable sources: ')+rows.map(([name,url])=>name+' — '+url).join(' · ');
 }
 if(/hedef|target|sınav|sinav|exam|yds|ydt|yök|yokdil|yok/.test(q))return lang('Çalışma hedefin ','Your study target is ')+target+(w.target==='YÖKDİL'?lang(' · Alan: ',' · Field: ')+fieldName(w.field):lang('. YÖKDİL dışı hedeflerde alan gösterilmez.','. No field is shown for non-YÖKDİL targets.'));
 if(/zayıf|zayif|weak|hata|yanlış|yanlis|mistake/.test(q)){
  const weak=badgalWeakTopic(w);
  return weak?lang('En çok hata yaptığın konu: ','Your weakest topic: ')+topics[weak.i][0]+' ('+weak.errors+'/'+weak.total+').':lang('Henüz değerlendirebileceğim deneme kaydın yok. Önce seviyeni belirle.','You have no scored attempts yet. Take the placement test first.');
 }
 if(/kontrol|check|sorun|problem|çakış|cakış|conflict|doğru mu|dogru mu|güvenilir|guvenilir/.test(q))return badgalChecks(w).join(' ');
 if(/hatırlat|hatirlat|reminder|deneme tarihi/.test(q)){
  const next=Object.values(w.reminders||{}).filter(r=>!r.archivedAt).sort((a,b)=>String(a.date).localeCompare(String(b.date)))[0];
  return next?lang('En yakın deneme hatırlatman: ','Your next exam reminder: ')+next.text+' · '+next.date+'.':lang('Aktif deneme hatırlatman yok.','You have no active exam reminder.');
 }
 if(/konuşma|konusma|coach|speak|dinle/.test(q)){
  const todayCount=Object.values(w.dialogues||{}).filter(x=>x.date===day()).length;
  return lang('Bugünkü konuşma koçu ilerlemen: '+todayCount+' yanıt. Dinle, örnek cümleyi İngilizce sesle oynatır.','Today’s speaking coach progress: '+todayCount+' replies. Listen plays the model phrase with an English voice.');
 }
 if(/bugün|bugun|today|ders|lesson|worksheet|çalışma|calisma|kağıt|kagit|plan/.test(q)){
  const done=Number.isInteger(w.completed[day()]),topic=topics[plan(w,day())]?.[0]||'—';
  return done?lang('Bugünkü dersin tamamlandı: ','Today’s lesson is complete: ')+topic+'.':lang('Bugünkü konun: ','Today’s topic: ')+topic+lang('. Çalışma kâğıdını aşağıdan başlatabilirsin.','. You can start today’s worksheet below.');
 }
 const weak=badgalWeakTopic(w);
 return lang('Kayıtlarına göre özet: seviye '+(w.level||'—')+', hedef '+target+(weak?', zayıf konu '+topics[weak.i][0]:'')+'. Bilmediğim konuda uydurmam; hedef, zayıf konu, kayıt kontrolü, hatırlatma, konuşma koçu veya kaynaklar diye sorabilirsin.','Based on your records: level '+(w.level||'—')+', target '+target+(weak?', weakest topic '+topics[weak.i][0]:'')+'. I will not invent things I do not know; ask about target, weakest topic, record check, reminders, the speaking coach or sources.');
}
function badgalCard(w){
 const weak=badgalWeakTopic(w),done=Number.isInteger(w.completed[day()]),topic=topics[plan(w,day())]?.[0]||'—';
 const summary=lang('Seviye ','Level ')+(w.level||'—')+' · '+lang('Hedef ','Target ')+(w.target||'Main Approach')+(w.target==='YÖKDİL'?' · '+fieldName(w.field):'')+' · '+(done?lang('Bugünkü ders tamamlandı','Today’s lesson complete'):lang('Bugünkü konu: '+topic,'Today’s topic: '+topic))+(weak?lang(' · Zayıf konu: ',' · Weakest topic: ')+topics[weak.i][0]:'');
 return `<section class="card" id="badgal"><div class="iye-between"><h2>Badgal <small>v1.0.0</small></h2><span class="mut" id="badgal-left">${badgalLeft(w)}/${BADGAL_LIMIT} · ${lang('bugünkü hak','left today')}</span></div>
 <p class="mut">${lang('Yalnızca bu hesabın İngilizce kayıtlarına bakar; verini dışarı göndermez. Bilmediği konuda uydurmaz, emin değilse bunu söyler.','Uses only this account’s English records; your data never leaves your device. It will not invent answers and says so when unsure.')}</p>
 <p id="badgal-summary">${esc(summary)}</p>
 <details class="iye-archive"><summary>${lang('Kayıt kontrolü','Record check')}</summary><ul>${badgalChecks(w).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details>
 <div class="row"><input id="badgal-q" type="text" maxlength="300" aria-label="${lang('Badgal’a soru','Ask Badgal')}" placeholder="${lang('Örn. zayıf konum ne?','E.g. What is my weakest topic?')}" onkeydown="if(event.key==='Enter'){event.preventDefault();this.nextElementSibling.click()}"><button type="button" class="g s" data-en="badgal-ask">${lang('Badgal’a sor','Ask Badgal')}</button></div>
 <p id="badgal-answer" role="status"></p>
 ${w.level?button('sheet',lang('Bugünkü çalışma kâğıdı','Today’s worksheet'),plan(w,day())):''}</section>`;
}
function submenus(){
 const label=lang,open=selector=>()=>{if(pg==='rep'&&!document.querySelector(selector))reports();const el=document.querySelector(selector);if(el){el.open=true;el.scrollIntoView({block:'start',behavior:iyReduced()?'instant':'smooth'})}};
 return {home:[[label('Günün konusu','Daily topic'),'.iye-hero'],[label('Ders günlüğü','Lesson journal'),'#iye-journal'],[label('Denemeler','Reminders'),'#iye-reminders'],[label('Dersler','Lessons'),()=>go('library')],[label('Deneme salonu','Exam room'),()=>go('exam')],[label('Konuşma koçu','Speaking coach'),()=>go('coach')]],
 pc:[[label('Takvim','Calendar'),'.calendar-panel'],[t('futureNotes'),'#timed-archive-notes-trigger'],[label('Sınavlar','Exams'),'#iye-countdown'],[label('Tüm zamanlar','All tenses'),open('#iye-tenses')],[label('Tamamlananlar','Completed'),()=>{document.querySelector('#iye-tenses').open=true;open('#iye-completed')()}]],
 rep:[[label('Geçmiş özetler','Past summaries'),()=>reportArchive('summary')],[label('Yanıt arşivi','Answer archive'),()=>reportArchive('answers')],[archiveTitle('journals'),()=>reportArchive('journals')],[label('Konuşmalar','Conversations'),open('#iye-conversations')]],
 set:[[label('Hesap','Account'),()=>openProfile()],[label('Tema','Theme'),'.settings-theme'],[label('Çalışma hedefi','Study goal'),'#iye-target']]}[pg];
}

function library(){
 const modules=levels?levels.workshop:[];
 return `<section class="card"><h2>${lang('Zamanlar ve çalışma kâğıtları','Tenses and worksheets')}</h2><p class="mut">${lang('İstediğin konuyu tekrar edebilirsin. Günlük sıra yalnızca günün dersiyle ilerler.','Practise freely here. Only the daily lesson advances your course.')}</p>
 <div class="iye-grid">${topics.map(([name,level],i)=>button('topic',level+' · '+name,i)).join('')}</div></section>
 <section class="card"><h2>${lang('Dilbilgisi atölyesi','Grammar workshop')}</h2><p class="mut">${lang('Seviyene göre seçilmiş 8 modül ve 48 soru. Modül notları Main Approach ve güncel referanslarla hazırlandı.','Eight modules and 48 items matched to your level. Module notes draw on Main Approach and current references.')}</p>
 <div class="iye-grid">${modules.map((m,i)=>button('grammar',lang(...m.title),i)).join('')}</div>
 <details class="iye-archive"><summary>${lang('Modül notları ve kaynaklar','Module notes and sources')}</summary>
 <div class="iye-grid">${modules.map(m=>`<article class="note-tile"><small>${esc(m.level)} · ${esc(lang(...m.area))}</small><h3>${esc(lang(...m.title))}</h3><p>${esc(lang(...m.summary))}</p><ul>${m.points.map(p=>`<li>${esc(lang(...p))}</li>`).join('')}</ul>${m.examples.map(e=>`<p><b>${esc(e.text)}</b> <small class="mut">${esc(lang(...e.note))}</small></p>`).join('')}<p class="iye-links">${m.sources.map(s=>`<a href="${esc(s[1])}" target="_blank" rel="noopener noreferrer">${esc(s[0])}</a>`).join(' ')}</p></article>`).join('')}</div></details></section>`;
}
function lesson(i){
 const topic=topics[i],example=byId.get('t'+i+'-0');
 return `<section class="card"><small>${topic[1]} · MAIN APPROACH</small><h2>${topic[0]}</h2><p class="iye-form">${topic[2]}</p><p>${topic[tr()?3:4]}</p><p>${example.prompt.replace('___','<b>'+example.options[0]+'</b>')}</p>
 <p class="mut">${lang('12 soru · Kâğıdı bitirince bir sonraki çalışma açılır.','12 questions · Finish this worksheet to unlock the next one.')}</p><div class="row">${button('sheet',lang('Çalışma kâğıdı','Worksheet'),i,'')}${button('focus',lang('Odaklan','Focus'),i)}</div></section>`;
}
function fieldName(field){return Object.hasOwn(papers.fields,field)?lang(...papers.fields[field]):''}
function typeName(name){const row=papers.types?.[name];return row?lang(...row):name}
function sectionForRun(r,index){if(!r?.target)return null;return papers.sectionsFor(r.target,r.field,r.ids).find(s=>index+1>=s.start&&index+1<=s.end)||null}
function paperName(r){return [r.target||'Main Approach',r.target==='YÖKDİL'?fieldName(r.field):''].filter(Boolean).join(' · ')}
function targetPanel(w=data()){
 const target=w.target||'';
 const description=[
 ['Main Approach · Genel İngilizce. Zamanlar, dilbilgisi ve günlük konuşma.','Main Approach · General English, grammar and conversation.'],
 ['Üniversiteye giriş · 80 soru, 120 dakika. Dört yanlış bir doğruyu götürür. YKS DİL puanı için TYT ve standart puanlar da gerekir.','University entrance · 80 questions, 120 minutes. Net = correct − wrong / 4. TYT and standard scores are also required for a DİL score.'],
 ['Yabancı dil yeterliği · 80 soru, 180 dakika. Yalnız doğrular puan getirir.','Language proficiency · 80 questions, 180 minutes. Only correct answers count.'],
 ['Akademik dil yeterliği · 80 soru, 180 dakika. Yalnız doğrular sayılır. Denemeye başlamak için alanını seç.','Academic proficiency · 80 questions, 180 minutes. Correct answers only. Select a field to start.']
 ][exam.targets.indexOf(target)+1];
 return `<section class="card" id="iye-target"><h2>${lang('Çalışma hedefi','Study goal')}</h2><div class="row">${['',...exam.targets].map(t=>button('target',t||'Main Approach',t,t===target?'s':'g s')).join('')}</div><p>${lang(...description)}</p>
 ${target==='YÖKDİL'?`<div class="row iye-fields" role="group" aria-label="${lang('YÖKDİL alanı','YÖKDİL field')}">${Object.keys(papers.fields).map(f=>button('field',fieldName(f),f,w.field===f?'s':'g s')).join('')}</div>`:''}
 <details><summary>${lang('Ücretsiz kaynaklar','Free resources')}</summary><div class="iye-links">${[
 ['ÖSYM · YDT','https://www.osym.gov.tr/2026yuksekogretim-kurumlari-sinavi-yks-kilavuzu'],
 ['ÖSYM · YDS','https://www.osym.gov.tr/2026-yds2-kilavuz-ve-basvuru-bilgileri'],
 ['ÖSYM · YÖKDİL','https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-k4uy69-30101755.pdf'],
 ['ÖSYM · YDS İngilizce 2019/1 · PDF','https://dokuman.osym.gov.tr/pdfdokuman/2019/YDS-1/CS/YDS1_ingilizce.pdf'],
 ['ÖSYM · YÖKDİL Sağlık · PDF','https://dokuman.osym.gov.tr/pdfdokuman/2021/YOKDIL-2/CS/YOKDIL2_Ingilizce_saglikbilim.pdf'],
 ['YDS · English With Kerim','https://englishwithkerim.com/tr/yds/denemeler/'],
 ['YÖKDİL · English With Kerim','https://englishwithkerim.com/tr/yokdil/deneme-social/'],
 ['YDT · English With Kerim','https://englishwithkerim.com/tr/ydt/deneme-1/'],
 ['YDS / YÖKDİL · PDF','https://www.zaferhoca.com.tr/ucretsiz-kaynaklar/deneme-sinavlari'],
 ...['dabefb6a-12c3-f111-b31a-be655a4e2c97/page/1','f4bd8305-13c3-f111-b31a-be655a4e2c97/page/10','4eb54516-22c7-f111-b31a-be655a4e2c97/page/1'].map((id,i)=>['OGM · '+(i+1),'https://ogmmateryal.eba.gov.tr/etki/kitap/'+id]),
 ['OGM · Test','https://ogmmateryal.eba.gov.tr/ogm-test/book/66c64188ee84e884dba34cc6']
 ].map(([name,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${name} ↗</a>`).join('')}</div></details></section>`;
}
function examCard(w){
 if(w.target==='YÖKDİL'&&!fieldName(w.field))return targetPanel(w);
 const sections=papers.sectionsFor(w.target,w.target==='YÖKDİL'?w.field:null);
 const breakdown=sections.length?`<div class="iye-sections"><h3>${lang('Tam deneme · ÖSYM soru tipleri','Full exam · ÖSYM question types')}${w.target==='YÖKDİL'?' · '+esc(fieldName(w.field)):''}</h3>
 <ol class="iye-section-list">${sections.map(s=>`<li><span>${s.start}–${s.end}</span><b>${esc(lang(...s.label))}</b><small>${s.count} ${lang('soru','questions')}</small></li>`).join('')}</ol></div>`:'';
 return targetPanel(w)+`<section class="card iye-hero"><h1>${esc(paperName(w))}</h1>
 <p>${lang('Süreli denemede sayfadan ayrılsan da süre işler. PDF ile çalışırken süre sınırı yok. Cevaplarını aynı kitapçığa gir.','Timed exams continue when you leave. PDF practice is untimed. Enter your answers in the same booklet.')}</p>
 ${w.target==='YÖKDİL'?`<p class="iye-form">${lang('YÖKDİL’de tüm sorular seçtiğin alana (Fen, Sağlık veya Sosyal Bilimler) özel metinlerle gelir; soru tipleri ÖSYM kitapçık sırasına göredir.','In YÖKDİL every question uses material from your selected field (Science, Health or Social Sciences); question types follow the ÖSYM booklet order.')}</p>`:''}
 ${breakdown}
 ${[80,20].map(n=>`<div class="iye-exam-type"><h3>${n===80?lang('Tam deneme','Full exam'):lang('Mini deneme','Mini exam')} · ${n} ${lang('soru','questions')}</h3>
 <div class="row">${button('exam',lang('Başlat','Start')+' · '+exam.minutes(w.target,n)+lang(' dk',' min'),n,'')}${button('paper',lang('PDF ile çöz','Practise with PDF')+' ↓',n)}</div></div>`).join('')}
 ${button('exam',lang('Sürpriz mini deneme · 6 soru','Surprise quiz · 6 questions'),6)}</section>`;
}

function answerGrid(r){
 return `<details class="iye-gridbox" ${r.kind==='paper'?'open':''}><summary>${lang('Cevap kâğıdı','Answer sheet')} · ${esc(r.code)}</summary><small>× ${lang('Boş','Blank')} · ? ${skip()}</small>
 ${r.ids.map((id,i)=>`<div class="iye-bubbles"><b>${i+1}</b>${[...r.order[i],null,-1].map((x,k)=>`<button aria-pressed="${x===r.answers[i]}" class="s ${x===r.answers[i]?'':'g'}" data-en="bubble" data-value="${i}-${k}">${'ABCDE×?'[k]}</button>`).join('')}</div>`).join('')}</details>`;
}
function assessment(r){
 const s=exam.score(r),errors={},labels={},mistakes=[];
 r.ids.forEach((id,i)=>{const q=byId.get(id);if(q&&r.answers[i]!==0){const key=q.topic==null?q.name:topics[q.topic][0],label=q.topic==null?typeName(q.name):key;labels[key]??=label;errors[key]=(errors[key]||0)+1;mistakes.push({key,label,i,q})}});
 const weakest=Object.keys(errors).sort((a,b)=>errors[b]-errors[a])[0],first=mistakes.find(m=>m.key===weakest);
 const tips={
 Reading:['Paragrafta cevabı kanıtlayan cümleyi işaretle. Her yanlış şık için metinle çelişen bir kelime bul.','Underline the evidence and find one contradiction per distractor.'],
 Cohesion:['Boşluğun iki yanına neden, sonuç veya zıtlık yaz. Sonra bağlacı seç.','Label the two clauses as cause, effect or contrast before choosing a link.'],
 Vocabulary:['Doğru kelimeyi birlikte kullanıldığı sözcükle yaz. Yarın bakmadan iki cümlede kullan.','Write down the collocation and use it in two sentences tomorrow from memory.'],
 Meaning:['Zamanı, olumsuzluğu ve miktarı işaretle. Bunlardan birini değiştiren seçenekleri ele.','Mark tense, negation and quantity. Eliminate choices that change them.'],
 Dialogue:['İsteği ve cevabı sesli oku. Aynı isteği farklı bir ortamda tekrar kur.','Read both lines aloud and use the same request in a new setting.']
 };
 const advice=first?`${esc(labels[weakest])} · ${errors[weakest]} ${lang('eksik. Önce şu soruyu yeniden çöz','to review. Retry question')} #${first.i+1}. ${esc(first.q.why)} ${lang(...(tips[weakest]||['Cümleyi olumlu, olumsuz ve soru biçiminde yeniden yaz.','Rewrite the sentence as a statement, a negative and a question.']))}`:lang('Tüm yanıtlar doğru. Yarın aynı yapıları ipuçlarına bakmadan bir paragrafta kullan.','All correct. Use the same structures in a paragraph tomorrow without prompts.');
 return `<p>${esc(paperName(r))} · ${s.right} ${lang('doğru','correct')} · ${s.wrong} ${lang('yanlış','wrong')} · ${s.blank} ${lang('boş','blank')} · ${s.net} net ${s.points===null?lang(' · YKS puanı hesaplanmaz',' · No YKS score'):' · '+lang('Deneme puanı','Practice score')+' '+s.points.toFixed(2)+'/100'}</p>
 <div class="iye-form">${advice} ${s.blank?lang('Boşlar için ikinci turda '+s.blank+' soruya dön.','Reserve a second pass for '+s.blank+' blanks.'):''}</div>${button('pdf',r.code+' · PDF ↓')}`;
}
function countdown(){
 const dates=exam.dates.map(([date,name],i)=>({date,name,i})).filter(x=>x.date>=day());
 const title=lang('Sınavlara kalan süreyi gör','View exam countdowns');
 const groups=[];
 for(let i=0;i<dates.length;i+=7){
  const items=dates.slice(i,i+7);
  groups.push(`<p class="mut">${fmt(items[0].date)} – ${fmt(items.at(-1).date)}</p><div class="iye-dates">${items.map(x=>`<button class="g s" data-en="clock" data-value="${x.i}"><b>${esc(x.name)}</b><small>${fmt(x.date)}</small></button>`).join('')}</div>`);
 }
 return `<div id="iye-countdown">${groups.length?iyArchiveMarkup([],title+' · '+dates.length,groups):lang('Yeni tarihler bekleniyor.','Awaiting new dates.')}</div>`;
}
let clockTimer=0;
function examClock(i){
 const w=data(),row=exam.dates[i],[d,name]=row,id='iye-clock-modal';
 const label=lang('Başlangıç saati','Start time');
 const key=d+' '+name;
 const confirmed=d==='2026-12-19';
 const time=w.examTimes?.[key];
 const at=study.instant(row,time);
 const clock=new Date(at+10800000).toISOString().slice(11,16);
 openModal(id,`<h2>${esc(name)}</h2><p>${fmt(d)} · ${clock} · Türkiye</p>
 <div class="iye-time" role="timer">${[lang('Gün','Days'),lang('Saat','Hours'),lang('Dakika','Minutes'),lang('Saniye','Seconds')].map(x=>`<div><strong>00</strong><small>${x}</small></div>`).join('')}</div>
 <p class="mut" data-ended></p><p>${time?lang('Kendi belirlediğin saat.','Your custom start time.'):confirmed?'ÖSYM':lang('Saat tahminidir. Giriş belgendeki saatle güncelleyebilirsin.','Estimated time. Update it from your exam admission document.')}</p>
 <a href="https://www.osym.gov.tr/Sayfa/SinavTakvimi/tr-TR" target="_blank" rel="noopener">ÖSYM ↗</a>
 <form novalidate><label>${label}<input type="time" name="clock" required value="${clock}"></label><div class="row"><button>${t('save')}</button><button type="button" class="g" onclick="closeModal('iye-clock-modal')">${lang('Kapat','Close')}</button></div></form>`);
 const box=document.getElementById(id),form=box.querySelector('form'),cells=box.querySelectorAll('strong');
 formReady(form);
 form.onsubmit=e=>{
  e.preventDefault();
  if(!active()||data()!==w||!validate(form))return;
  (w.examTimes||={})[key]=form.elements.clock.value;
  save();closeModal(id);examClock(i);
 };
 clearTimeout(clockTimer);
 const tick=()=>{
  if(!box.isConnected||box.classList.contains('is-closing')||!active()||data()!==w)return;
  const now=Date.now();
  study.remaining(at,now).forEach((value,k)=>iyCounter(cells[k],number(value)));
  if(at>now)clockTimer=setTimeout(tick,1010-now%1000);
  else box.querySelector('[data-ended]').textContent=lang('Başlangıç saati geçti.','Start time reached.');
 };
 tick();
}
function progress(calendar,notePanel,viewControls){
 const w=data(),{stats,missed}=metrics(w);
 const finished=new Set(Object.values(w.completed)),pending=[],archived=[];
 topics.forEach(([name],i)=>{
  const {total,errors}=stats[i];
  const done=finished.has(i);
  const partial=w.lesson?.topic===i&&w.lesson.started||w.run?.topic===i||Object.values(w.attempts).some(r=>r.kind==='lesson'&&r.topic===i);
  const dates=Object.keys(w.completed).filter(d=>w.completed[d]===i).sort().reverse();
  const title=done?w.topicNames?.[i]||name:name;
  const status=done?'✓ '+fmt(dates[0]):partial?lang('Yarım kaldı','In progress'):lang('Tamamlanmadı','Not completed');
  const detail=`<article class="iye-review"><div class="iye-between"><strong>${esc(title)}</strong><small>${status}</small></div>
  ${title!==name?`<small>${name}</small>`:''}
  ${total?`<p>${total-errors}/${total} ${lang('doğru','correct')}</p><progress value="${total-errors}" max="${total}"></progress>`:''}
  <div class="row">${button('topic',lang('Çalış','Practise'),i)}${done?button('rename',lang('Adı düzenle','Rename'),i):''}</div></article>`;
  (done?archived:pending).push(detail);
 });
 mount(`<section class="card"><h2>${lang('İngilizce ilerlemen','English progress')} · ${esc(w.level||'—')}</h2>
 <p>${Object.keys(w.completed).length} ${lang('günlük ders','daily lessons')} · ${missed.length} ${lang('tekrar sorusu','questions to review')}</p>
 <p class="mut">${lang('Günde bir puan. Üst üste iki tam gün çalışmazsan seri sıfırlanır. Derslerin korunur.','One point per day. Two missed days reset your streak. Lessons stay saved.')}</p>${viewControls}</section>
 ${calendar}${notePanel}${countdown()}<details class="card iye-archive" id="iye-tenses"><summary>${lang('Tüm zamanlar','All tenses')} · ${topics.length}</summary><h2>${lang('Devam eden konular','Open topics')}</h2>${pending.join('')||lang('Tüm zamanları tamamladın.','All tenses complete.')}</section>
 <details class="card" id="iye-completed"><summary>${lang('Tamamlanan zamanlar arşivi','Completed tense archive')} · ${archived.length}</summary>${archived.join('')||t('noRecords')}</details></details>`);
}
function renameTopic(i){
 const w=data(),value=w.topicNames?.[i]||topics[i][0];
 showDialog(lang('Konu klasörü','Topic folder'),`<label>${topics[i][0]}<input name="title" value="${esc(value)}" maxlength="60" required></label>`,t('save'),fields=>{
  const name=fields.get('title').trim();
  if(topics.some(([t],j)=>j!==i&&(w.topicNames?.[j]||t).toLowerCase()===name.toLowerCase())){
   const el=document.querySelector('#iye-confirm input');
   showInputErrors([el],document.getElementById(el.id+'-error'),lang('Bu ad zaten kullanılıyor.','This name is in use.'));
   return false;
  }
  (w.topicNames||={})[i]=name;P.pc();document.querySelector('#iye-completed').open=true;
 });
}

function confirmSwitch(){
 const next=!active(),name=next?'English':'Day';
 openModal('iye-switch',`<h2>${lang('Improvin’ your '+name+' bölümüne geçmek üzeresin.','Switch to Improvin’ your '+name+'?')}</h2><p>${lang('Çalışan sayaç duraklatılır. Süreli deneme devam eder.','Your timer will pause. Timed exams continue.')}</p><div class="row"><button data-yes>${lang('Geç','Switch')}</button><button class="iy-no" data-no>${lang('Geçme','Stay')}</button></div>`);
 const box=document.querySelector('#iye-switch');
 box.querySelector('[data-no]').onclick=()=>closeModal('iye-switch');
 box.querySelector('[data-yes]').onclick=()=>{closeModal('iye-switch');switchTo(next)};
}
function reset(){
 if(!active())return;
 draft=null;pause();clearInterval(deadlineTimer);owner.english=initial(today());draft=null;stage='home';scene=0;pg='home';restorePomodoroState();closeModal('reset-modal');save();shell();
}
const prompts={
 week:[
 ['Bu hafta hangi denemede en çok zaman kaybettin?','Which mock took the most time this week?'],
 ['Bu hafta hangi tense’i konuşurken kullandın?','Which tense did you use in conversation this week?'],
 ['Haftanın en zor paragrafını hangi ipucu çözdü?','What unlocked this week’s hardest passage?'],
 ['Bu haftaki yanlışlarından hangi kuralı çıkardın?','What rule did you learn from this week’s mistakes?'],
 ['Bu hafta kaç soruyu süre yüzünden boş bıraktın?','How many questions did you leave blank due to time this week?'],
 ['Bu hafta hangi kelimeyi doğal bir cümlede kullandın?','Which word did you use naturally this week?'],
 ['Haftanın en verimli odak seansında ne yaptın?','What made your best session this week productive?'],
 ['Bu haftaki netini en çok hangi soru türü etkiledi?','Which question type affected your net most this week?']],
 month:[
 ['Bu ayki denemelerde netin nasıl değişti?','How did your mock results change this month?'],
 ['Bu ay hangi zamanları birbirine karıştırdın?','Which tenses did you confuse this month?'],
 ['Ay boyunca hangi çalışma düzenini sürdürebildin?','What routine did you sustain this month?'],
 ['Bu ay tekrar eden hataların ortak noktası neydi?','What did this month’s recurring errors have in common?'],
 ['Bu ay hangi metin türünde hızlandın?','What texts did you read faster this month?'],
 ['Bu ay kelimeleri hatırlamana ne yardım etti?','What helped you recall vocabulary this month?'],
 ['Bu ay hangi konuşma senaryosunda rahatladın?','Which dialogue became easier this month?'],
 ['Bu ay hangi hedefini ölçebildin?','Which goal could you measure this month?']],
 year:[
 ['Bu yıl İngilizceyi hangi ortamda daha rahat kullandın?','Where did you gain confidence using English this year?'],
 ['Yılın ilk ve son denemesi arasında ne değişti?','What changed between your first and last mocks this year?'],
 ['Bu yıl hangi kalıcı alışkanlığı edindin?','Which lasting habit did you build this year?'],
 ['Bu yıl hangi dilbilgisi konusunu aştın?','Which grammar obstacle did you overcome this year?'],
 ['Yıl boyunca hangi kaynak en yararlıydı ve neden?','Which resource helped most this year and why?'],
 ['Bu yıl okuma hızını ne etkiledi?','What affected reading speed this year?'],
 ['Bu yıl hangi sınav stratejisi sana net kazandırdı?','What exam strategy improved your net this year?'],
 ['Bu yılki hatalarından hangisini artık yapmıyorsun?','Which mistake have you stopped making this year?']]
};
const periodName=k=>({week:lang('Haftalık','Weekly'),month:lang('Aylık','Monthly'),year:lang('Yıllık','Annual')})[k];
function reviewPeriod(w,kind){
 const now=day(),annual=annualReportPeriod(now);
 const p=kind==='year'?{a:annual.start,b:annual.end,key:String(annual.year)}:calendarReportPeriod(kind,now);
 const start=kind==='year'?p.a:reportActivityStart(p,now);
 const eligible=!!start&&Object.keys(w.studyDays).some(d=>d>=start&&d<=p.b&&w.studyDays[d]);
 const existing=w.reviews?.[p.key];
 const open=eligible&&now===p.b&&!(kind==='year'&&existing);
 const next=kind==='year'?(annual.year+1)+'-12-31':reportWindow(kind,now).next;
 const unlock=kind==='year'?p.b:reportAvailability(kind,now).unlock;
 const available=unlock>p.b?unlock:now===p.b&&!open?next:p.b;
 return {p,open,available,existing,eligible};
}
function questions(w,kind){
 const {p,open,existing}=reviewPeriod(w,kind),key=p.key;
 if(!open)return {p,open:false};
 const last=Object.values(w.reviews||{}).filter(x=>x.kind===kind&&x.key<key).sort((a,b)=>b.key.localeCompare(a.key))[0];
 const ids=prompts[kind].map((_,i)=>i);
 const pool=ids.filter(i=>!last?.ids.includes(i));
 const drafts=w.reviewDrafts||={};
 if(!drafts[key]){
  drafts[key]=existing?{kind,key,ids:[...existing.ids],answers:[...existing.answers],editing:existing.at}:{kind,key,ids:shuffle(pool.length>=3?pool:ids).slice(0,3),answers:[]};
  save();
 }
 return {p,open:true,d:drafts[key],pool};
}
function reportTitle(kind,p){return kind==='week'?lang('Haftalık rapor','Weekly report'):kind==='month'?lang('Aylık rapor','Monthly report')+' · '+reportDateLabel(p.b,true):lang('Yıllık özet','Annual summary')+' · '+p.key;}
function reflectionCard(w,kind){
 const {p,open,available,existing,eligible}=reviewPeriod(w,kind);
 const title=reportTitle(kind,p);
 if(!open&&kind==='year')return `<section class="card annual-report"><h2>🔒 ${title}</h2><p class="mut">${lang('Yanıtlama günü','Answer day')} · <time datetime="${available}">${reportDateLabel(available)}</time> · ${lang('Türkiye saatiyle','Türkiye time')}</p>${existing?`<p class="mut">✓ ${lang('Gönderildi','Submitted')}</p>`:!eligible?`<p class="mut">${lang('Bu yıl en az bir İngilizce çalışma kaydı gerekir.','This year needs at least one English study activity.')}</p>`:''}</section>`;
 if(!open)return pendingReportCard(title,p.a,available)+(existing?'✓ '+lang('Gönderildi','Submitted'):'');
 return `<section class="card report-summary"><h2>${title}</h2><p>${fmt(p.a)} – ${fmt(p.b)}</p>${button('review-form',existing?lang('Yanıtları düzenle','Edit answers'):lang('Soruları aç','Open questions'),kind,'g report-more')}</section>`;
}
function reviewForm(w,kind){
 const {p,open,d,pool}=questions(w,kind);
 if(!open)return reports();
 mount(`<section class="card report-summary"><div class="row report-heading"><h2>${reportTitle(kind,p)}</h2>${button('reports',t('back'))}</div>
 <form data-english="review" data-kind="${kind}" data-key="${p.key}">${d.ids.map((id,i)=>`<label for="review-a-${i}">${lang(...prompts[kind][id])}</label><div class="qa"><textarea id="review-a-${i}" name="a${i}" required maxlength="1500" oninput="this.closest('.qa').nextElementSibling.textContent=this.value.length+'/1500'">${esc(d.answers[i]||'')}</textarea>${d.ids.length>1?`<button type="button" class="g s d" data-en="review-delete" data-value="${i}" aria-label="${esc(t('delete'))} · ${i+1}">🗑</button>`:''}</div><div class="qcap mut">${String(d.answers[i]||'').length}/1500</div>`).join('')}<div class="row">${!d.editing&&d.ids.length<pool.length?button('random',lang('Rastgele soru','Random question'),kind):''}<button>${d.editing?t('save'):lang('Gönder','Submit')}</button></div></form></section>`);
 iyReplay(document.querySelector('#mn'),'an');window.scrollTo(0,0);
}
function englishAnswersOpen(now){return now.endsWith('-12-31')||now.endsWith('-01-01')}
function archiveTitle(kind){
 return kind==='summary'?lang('Geçmiş özetler','Past summaries'):kind==='journals'?lang('Ders günlükleri','Lesson journals'):lang('Yanıt arşivi','Answer archive');
}
function archive(w){
 const links=['summary','journals','answers'].map(k=>`<button type="button" class="g" id="iye-${k}" data-en="${k}">${archiveTitle(k)}${k==='answers'&&!englishAnswersOpen(day())?' 🔒':''}</button>`).join('');
 return Object.keys(prompts).map(k=>reflectionCard(w,k)).join('')+`<section class="card report-archives"><h2>${lang('Arşivlerin','Your archives')}</h2><div class="row">${links}</div></section>`;
}
function archivedAnswers(w){
 const now=day();
 if(!englishAnswersOpen(now))return lang('31 Aralık ve 1 Ocak’ta açılır.','Opens on 31 December and 1 January.');
 const cutoff=Number(now.slice(0,4))-(now.endsWith('01-01')?1:0);
 const visible=Object.values(w.reviews||{}).filter(x=>answerArchiveUnlocked(now,x.key)||Number(x.key.slice(0,4))<cutoff);
 return visible.sort((a,b)=>b.at-a.at).map(x=>`<article class="note-tile"><div class="iye-between"><b>${periodName(x.kind)} · ${stamp(x.at)}</b><button type="button" class="g s d" data-en="review-entry-delete" data-value="${esc(x.key)}" aria-label="${esc(t('delete'))} · ${esc(x.key)}">🗑 ${esc(t('delete'))}</button></div>${x.ids.map((id,i)=>`<div><b>${lang(...prompts[x.kind][id])}</b><p>${esc(x.answers[i])}</p></div>`).join('')}</article>`).join('')||t('noRecords');
}
function reportArchive(kind,archived=false){
 if(!active()||pg!=='rep')return;
 const w=data();
 let body;
 if(kind==='journals')body=lessonBook(w,archived);
 else if(kind==='answers')body=archivedAnswers(w);
 else{
  const days=[...new Set([...Object.keys(w.studyDays),...Object.keys(w.reflections).map(key=>key.slice(0,10)),...Object.keys(w.hist)])].sort().reverse();
  body=days.map(d=>button('history',fmt(d)+' · '+(topics[w.completed[d]]?.[0]||lang('Gün özeti','Daily summary')),d)).join('')||t('noRecords');
 }
 mount(`<section class="card"><div class="row report-heading"><h2>${archiveTitle(kind)}</h2>${button('archive-back','← '+t('back'),kind)}</div></section>
 <section class="card iye-archive" id="iye-archive-page">${body}</section>`);
 iyReplay(document.querySelector('#mn'),'an');
 window.scrollTo({top:0,behavior:iyReduced()?'instant':'smooth'});
}
let cardIndex=0;
function notebook(w){
 const cards=Object.values(w.attempts).sort((a,b)=>b.at-a.at).flatMap(r=>r.ids.map((id,i)=>({q:byId.get(id),a:r.answers[i],at:r.at}))).filter(c=>c.q&&c.a!==0);
 if(!cards.length)return '';
 cardIndex=(cardIndex+cards.length)%cards.length;
 const {q,a,at}=cards[cardIndex];
 return `<section class="card" id="iye-errors"><h2>${lang('Yanlış defteri','Mistake notebook')}</h2><small>${stamp(at)}</small><p>${esc(q.prompt)}</p><p class="iye-bad">${esc(a===-1?skip():q.options[a]||'—')}</p><details class="iye-archive"><summary>${lang('Çözümü göster','Show solution')}</summary><p>${esc(q.options[0])} · ${esc(q.why)}</p></details><div class="iye-between">${button('flip','←',-1)} ${cardIndex+1}/${cards.length} ${button('flip','→',1)}</div></section>`;
}
function reviewInput(e){
 const f=e.target.form;
 if(!active()||f?.dataset.english!=='review'||!f.isConnected)return;
 const {d}=questions(data(),f.dataset.kind);
 if(d&&d.key===f.dataset.key){d.answers=d.ids.map((_,i)=>f.elements['a'+i].value);save()}
}
document.addEventListener('input',reviewInput);
const names=kind=>({level:lang('Seviye tespiti','Placement'),lesson:lang('Günün çalışması','Daily lesson'),paper:'PDF',sheet:'Worksheet',review:lang('Tekrar','Review'),grammar:lang('Dilbilgisi','Grammar'),exam:lang('Deneme','Practice exam'),surprise:lang('Sürpriz deneme','Surprise quiz')})[kind];
function start(kind,topic,n){
 const w=data();if(w.run){msg('Önce devam eden çalışmayı tamamla.','Finish the current activity first.');return go('run')}
 if(!w.level&&kind!=='level')return needLevel();
 if(kind==='lesson'){
  if(Number.isInteger(w.completed[day()]))return;
  topic=plan(w,day());w.lesson={day:day(),topic,started:true};
 }
 if(n&&w.target==='YÖKDİL'&&!fieldName(w.field)){msg('Önce sınav alanını seç.','Select a field first.');return go('exam')}
 const form=kind==='sheet'||n?nextForm(w,kind,topic,n):null;
 const ids=kind==='review'?metrics(w).missed.slice(0,20):kind==='grammar'?Array.from({length:6},(_,i)=>'g'+(Number(topic)*6+i)):choose(w,kind,topic,n,form);
 w.run={kind,form,...(kind==='sheet'?{sheetRef:uid().slice(0,8)}:{}),topic:topic??null,ids,order:ids.map(id=>shuffle(byId.get(id).options.map((_,i)=>i))),answers:{},index:0,at:Date.now(),end:kind==='exam'?Date.now()+exam.minutes(w.target,n)*60000:0,...(n?{target:w.target||'',field:w.target==='YÖKDİL'?w.field:null,code:uid().slice(0,10)}:{})};
 save();go('run');if(kind==='paper')download(w.run);
}
function quiz(w){
 const r=w.run,i=r.index,q=byId.get(r.ids[i]),sheet=['sheet','lesson'].includes(r.kind);
 return `<section class="card iye-paper">
 <div class="iye-between"><b>${names(r.kind)}${r.code?' · '+esc(paperName(r)):''} · ${i+1}/${r.ids.length}</b>${r.end?'<time id="iye-clock"></time>':''}</div>
 ${r.code?button("pdf","PDF ↓ · "+paperName(r))+answerGrid(r):""}<progress max="${r.ids.length}" value="${Object.keys(r.answers).length}"></progress>
 ${sheet?`<p class="iye-form">${topics[r.topic][0]} · ${topics[r.topic][2]}</p>`:''}
 ${(()=>{const s=sectionForRun(r,i);return s?`<p class="iye-section-tag"><b>${s.start}–${s.end}</b> ${esc(lang(...s.label))}</p>`:''})()}
 ${r.kind==='lesson'?`<small>${lang('Dersi tamamlamak için en az 4 doğru yap.','Get at least 4 right to finish the lesson.')}</small>`:''}
 ${r.kind==='level'?`<small>${r.advancedStart!=null&&i>=r.advancedStart?lang('İleri düzey · C1/C2','Advanced · C1/C2'):i>=(r.baseCount||20)?lang('Orta düzey · Ek soru','Intermediate · Follow-up'):['A1','A2','B1','B2'][Math.floor(i/5)]}</small>`:''}
 <p class="iye-stem">${esc(q.prompt)}</p>
 <div class="iye-choices">${r.order[i].map((x,k)=>`<button data-en="answer" data-value="${x}" aria-pressed="${r.answers[i]===x}" class="${r.answers[i]===x?'':'g'}">${String.fromCharCode(65+k)}. ${esc(q.options[x])}</button>`).join('')}<button data-en="answer" data-value="-1" aria-pressed="${r.answers[i]===-1}" class="${r.answers[i]===-1?'':'g'}">${skip()}</button></div>
 <p id="iye-answer-alert" class="report-field-error" role="alert"></p><div class="row">${i?button('jump','←',i-1):''}${i<r.ids.length-1?button('jump',lang('İleri','Next')+' →',i+1,''):''}${button('submit',lang('Bitir','Finish'),'','')}</div>
 <details><summary>${lang('Soru listesi','Questions')} · ${Object.keys(r.answers).length}/${r.ids.length}</summary><div class="iye-jump">${r.ids.map((_,k)=>button('jump',String(k+1),k,k in r.answers?'s':'g s')).join('')}</div></details>
 <div class="row">${sheet?files(r):''}${button('pause',lang('Kaydet ve çık','Save and exit'))}</div></section>`;
}
function finish(expired=false){
 if(!active()||!data().run)return;
 const w=data(),r=w.run,missing=r.ids.findIndex((id,i)=>!(i in r.answers));
 if(!expired&&missing>=0&&r.code&&!confirm(lang('Boş soruların var. Denemeyi bitir?','Submit with unanswered questions?')))return;
 if(r.kind==='level'){
  const extra=study.followUp(r);
  if(extra.length){
   r.baseCount=r.ids.length;r.index=r.baseCount;
   r.ids.push(...extra);r.order.push(...extra.map(id=>shuffle(byId.get(id).options.map((_,i)=>i))));
   save();go('run');return;
  }
  const adv=study.advanced(r);
  if(adv.length&&confirm(lang('C1–C2 için 10 ek soru çözmek ister misin? İptal edersen temel sonuç kaydedilir.','Try 10 more questions for C1–C2? Cancel to save your base result.'))){
   if(!r.baseCount)r.baseCount=r.ids.length;
   r.advancedStart=r.ids.length;r.advancedCount=adv.length;r.index=r.ids.length;
   r.ids.push(...adv);r.order.push(...adv.map(id=>shuffle(byId.get(id).options.map((_,i)=>i))));
   save();go('run');return;
  }
 }
 if(!expired&&missing>=0&&!r.code&&r.kind!=='level'){r.index=missing;go('run');const first=document.querySelector('.iye-choices button');showInputErrors([first],document.querySelector('#iye-answer-alert'),lang('Bir yanıt veya “Bilmiyorum” seç.','Select an answer or “I don’t know”.'));return}
 const right=r.ids.filter((_,i)=>r.answers[i]===0).length;
 const id=uid(),now=day();
 w.attempts[id]={kind:r.kind,form:r.form||null,...(r.sheetRef?{sheetRef:r.sheetRef}:{}),topic:r.topic,day:now,at:Date.now(),ids:r.ids,answers:r.answers,right,...(r.baseCount?{baseCount:r.baseCount}:{}),...(r.advancedCount?{advancedStart:r.advancedStart,advancedCount:r.advancedCount}:{}),...(['sheet','lesson'].includes(r.kind)?{order:r.order}:{}),...(r.code?{code:r.code,order:r.order,target:r.target,field:r.field||null}:{})};
 if(r.kind==='level')w.level=study.level(r);
 if(r.kind==='lesson'&&right>=4){w.completed[now]=r.topic;delete w.lesson}
 if(r.kind==='lesson'&&right>=4&&Math.random()<.3)w.invite=now;
 delete w.run;if(expired)save();else record();go('result',id);
}
function result(w,id){
 const r=w.attempts[id];if(!r)return dashboard(w);
 return `<section class="card"><small>${names(r.kind)}${r.code?' · '+esc(paperName(r)):''} · ${stamp(r.at)}</small><h1>${r.right} / ${r.ids.length}${r.kind==='level'?' · '+esc(w.level):''}</h1>
 ${r.kind==='lesson'?`<p>${r.right>=4?lang('Ders tamamlandı. Bir sonraki çalışma yarın.','Lesson complete. Your next lesson opens tomorrow.'):lang('Konuyu geçmek için 5 sorudan en az 4 tanesini doğru yanıtla.','Get at least 4 of 5 right to advance.')}</p>`:''}
 ${r.code?assessment(r):r.order?files(r):''}${w.invite===day()?button('exam',lang('Sürpriz! 6 soru çözmeye hazır mısın?','Surprise! Ready for six questions?'),6,''):''}
 ${button('screen',lang('Bugüne dön','Back to today'),'home')}
 ${r.ids.map((qid,i)=>{const q=byId.get(qid);if(!q)return '';const x=r.answers[i];return `<article class="iye-review"><strong class="${x===0?'iye-ok':'iye-bad'}">${x===0?'✓':'✕'} ${i+1}. ${esc(q.topic==null?typeName(q.name):q.name)}</strong><p>${esc(q.prompt)}</p><p>${x===0?'':esc(x===-1?skip():q.options[x]||'—')+' → '}<b>${esc(q.options[0])}</b></p><small class="mut">${esc(q.why)} ${esc((tr()?q.tr:q.en)||'')}</small></article>`}).join('')}</section>`;
}


function sceneState(w){
 const date=day(),index=study.sceneFor(date),turns=scenes[index][2],history=Object.values(w.dialogues).filter(x=>x.scene===index&&x.date===date).sort((a,b)=>a.at-b.at);
 const last=history.at(-1);
 const n=last?last.n+Number(['correct','unknown'].includes(last.status)):0;
 return {date,index,turns,n,history,last};
}
function coach(w){
 primeSpeechVoices();
 const {date,index,turns,n,history,last}=sceneState(w),turn=turns[n];
 const review=last?turns[last.n]:null;
 return `<section class="card" id="iye-coach"><div class="iye-between"><h2>${lang('Konuşma koçu','Speaking coach')}</h2><b>${scenes[index][tr()?0:1]} · ${n}/${turns.length}</b></div>
 <small>${lang('Her gün bir ortam. Örnek kalıplarla çalış. Kişisel bilgi yazma.','One setting per day. Practise model phrases. Avoid personal details.')}</small>
 ${last?`<div class="iye-chat" role="status"><p class="iye-me">${esc(last.value||skip())}</p><p>${esc(feedback(last.status))} ${last.status==='correct'?'':esc(review[4])}</p><b lang="en">${esc(review[2])}</b></div>`:''}
 ${turn?`<div class="iye-form"><p lang="en">${turn[0]}</p>${tr()?turn[1]:turn[2].split(' ').slice(0,2).join(' ')+' …'} ${button('listen',lang('Dinle','Listen'))}</div>
 <form data-english="reply" data-date="${date}" data-turn="${n}"><textarea name="text" rows="2" required lang="en" maxlength="200" placeholder="${lang('İngilizce yanıtla','Reply in English')}" aria-label="${lang('Yanıtın','Your reply')}"></textarea>
 <div class="row"><button>${lang('Gönder','Send')}</button>${button('unknown-reply',skip())}</div></form>
 <details><summary>${lang('İpucu','Hint')}</summary><p>${turn[4]}</p></details>`:`<p class="iye-ok">${lang('Bugünkü konuşma bitti. Yarın yeni bir ortam seni bekliyor.','Daily dialogue complete. Come back tomorrow for another setting.')}</p>`}
 ${history.length?`<details><summary>${lang('Bugünün yanıtları','Today’s replies')} · ${history.length}</summary><div class="iye-log">${history.slice().reverse().map(dialogueEntry).join('')}</div></details>`:''}</section>`;
}
function dialogueEntry(r){
 const turn=scenes[r.scene][2][r.n];
 return `<article class="iye-review"><small>${stamp(r.at)} · ${scenes[r.scene][tr()?0:1]}</small><p>${esc(turn[0])}</p><p>${esc(r.value||skip())} · ${esc(feedback(r.status))}</p><b>${esc(turn[2])}</b></article>`;
}
function reply(form,value){
 const w=data(),{date,index,n,turns}=sceneState(w);
 if(!w.level)return needLevel();
 if(date!==form.dataset.date||n!==Number(form.dataset.turn)||!turns[n])return home();
 const status=value?checkReply(value,turns[n]):'unknown';
 const id='c'+index+'-'+n;
 const at=Date.now();
 w.dialogues[uid()]={at,date,scene:index,n,value,status,id};
 stopSpeech();record();home();
 document.querySelector('[data-english="reply"] textarea')?.focus({preventScroll:true});
}
function files(r){
 return `<div class="row">${button('sheet-pdf','PDF ↓')}${button('doc','Word (.doc) ↓')}${button('key',lang('Cevap anahtarı','Answer key')+' · PDF ↓')}${button('print',lang('Yazdır','Print'))}</div>`;
}
function download(r,format='pdf'){
 const word=format==='doc',key=format==='key',sheet=['sheet','lesson'].includes(r.kind);
 const ref=sheet?[topics[r.topic][0],r.sheetRef].filter(Boolean).join(' - '):r.code;
 const file=word?global.IYEWord(study.worksheetFields(r)):exam.pdf(r,r.ids.map(id=>byId.get(id)),sheet?ref:null,key);
 const url=URL.createObjectURL(new Blob([file],{type:word?'application/msword':'application/pdf'}));
 const a=document.createElement('a');
 a.href=url;a.download='English-'+ref.replaceAll(' - ','-').replaceAll(' ','-')+(key?'-answer-key':'')+(word?'.doc':'.pdf');
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}

function feedback(status){
 return {unknown:lang('Örnek yanıt','Model answer'),correct:lang('✓ Doğru.','✓ Correct.'),capital:lang('Büyük ve küçük harfleri kontrol et.','Check capitalization.'),punctuation:lang('Noktalama işaretlerini kontrol et.','Check punctuation.'),grammar:lang('Cümle yapısını düzeltelim.','Check the sentence structure.'),alternative:lang('Bu ifadeyi kesin değerlendiremiyorum. Örnek yanıtı karşılaştır.','I cannot grade this wording reliably. Compare the model answer.')}[status];
}
function home(){
 if(!active())return;
 const w=data();

 if(stage==='run'&&!w.run)stage='home';
 if(w.run?.end&&Date.now()>=w.run.end)return finish(true);
 const resume=w.run&&stage!=='run'?`<div class="card iye-between"><b>${names(w.run.kind)} · ${w.run.index+1}/${w.run.ids.length}</b>${button('resume',lang('Devam et','Resume'),'','')}</div>`:'';
 const render={home:()=>dashboard(w),level:levelCard,topic:()=>lesson(detail),library,coach:()=>coach(w),exam:()=>examCard(w),run:()=>quiz(w),result:()=>result(w,detail)};
 mount(resume+(render[stage]||render.home)());
 clearInterval(deadlineTimer);
 if(w.run?.end){
  const tick=()=>{if(!active()||!data().run?.end){clearInterval(deadlineTimer);return}
   const remaining=Math.ceil((data().run.end-Date.now())/1000);
   if(remaining<=0){if(pg==='home')finish(true);return}
   const el=document.querySelector('#iye-clock');if(el)el.textContent=Math.floor(remaining/60)+':'+number(remaining%60);
  };
  deadlineTimer=setInterval(tick,1000);tick();
 }
}

function reportMetrics(w,start,now,total){
 const list=Object.values(w.attempts).filter(r=>r.day>=start&&r.day<=now);
 const right=list.reduce((n,v)=>n+v.right,0),count=list.reduce((n,v)=>n+v.ids.length,0);
 const days=collection=>Object.keys(collection).filter(d=>d>=start&&d<=now).length;
 const lessons=days(w.completed),minutes=Math.floor(total.focus/60);
 const caption=lang('Doğru yanıt','Correct answers')+' · '+lessons+' '+lang('ders','lessons')+' · '+minutes+' '+lang('dk odak','min focus');
 const rows=[[lang('Çalışılan gün','Study days'),days(w.studyDays)],[lang('Tamamlanan ders','Lessons'),lessons],[lang('Deneme','Exams'),list.filter(r=>r.code).length],[lang('Ders günlüğü','Lesson entries'),Object.keys(w.reflections).filter(k=>k.slice(0,10)>=start&&k.slice(0,10)<=now&&lessonAlive(w,k,w.reflections[k])).length],[lang('Odak seansı','Focus sessions'),total.sessions],[lang('Odak (dk)','Focus (min)'),minutes]];
 return {right,count,caption,rows};
}
function reports(){
 reportRenderedDay=day();const w=data(),runs=Object.entries(w.attempts).sort((a,b)=>b[1].at-a[1].at);
 mount(`<section class="card" id="iye-overview"><h2>${lang('İngilizce raporları','English reports')}</h2></section>
 ${archive(w)}${recallBook(w)}${notebook(w)}<section class="card"><h2>${lang('Sonuçlar ve çözümler','Results and review')}</h2><div class="iye-choices">${runs.map(([id,r])=>button('result',stamp(r.at)+' · '+names(r.kind)+(r.code?' · '+paperName(r):'')+' · '+r.right+'/'+r.ids.length,id)).join('')}</div></section>
 <details class="card iye-archive" id="iye-conversations"><summary>${lang('Konuşma geçmişi','Conversation history')}</summary><div class="iye-log">${Object.values(w.dialogues).sort((a,b)=>b.at-a.at).map(dialogueEntry).join('')||t('noRecords')}</div></details>`);
 const overview=document.querySelector('#iye-overview');
 overview.append(iyGlassPeriodSummary(overview,'english'));
}
function lessonTombstoneAt(w,key){const at=Number(w.deletedLessons?.[key]);return Number.isFinite(at)&&at>0?at:0}
function lessonAlive(w,key,r){const at=lessonTombstoneAt(w,key);return !at||!r||Number(r.at||0)>at}
function pruneDeletedLessons(w){
 let changed=false;
 for(const store of [w.reflections,w.lessonArchive]){
  if(!store||typeof store!=='object')continue;
  for(const [key,r] of Object.entries(store))if(!lessonAlive(w,key,r)){delete store[key];changed=true}
 }
 return changed;
}
function lessonBook(w,archived){
 if(pruneDeletedLessons(w))save();
 const entries=Object.entries(archived?w.lessonArchive||{}:w.reflections).sort((a,b)=>b[1].at-a[1].at);
 const pages=entries.map(([key,r])=>{
  const d=key.slice(0,10);
  const controls=archived?button('journal-restore',lang('Geri yükle','Restore'),key)+button('journal-delete',lang('Kalıcı sil','Delete permanently'),key):button('journal-edit',lang('Düzenle','Edit'),key)+button('journal-archive',lang('Arşivle','Archive'),key)+button('journal-delete',lang('Kalıcı sil','Delete permanently'),key,'g s d');
  return `<h3><time datetime="${esc(d)}">${fmt(d)}</time></h3><small>${esc(noteStamp(r.at).time)}</small><p class="iye-entry">${esc(r.text)}</p><div class="row">${controls}</div>`;
 });
 const toggle=archived?button('journals','← '+archiveTitle('journals')):button('journal-folder',lang('Arşiv','Archive')+' ('+Object.keys(w.lessonArchive||{}).length+')');
 return `<div class="row">${toggle}</div>`+(pages.length?iyArchiveMarkup([],archived?lang('Arşivi aç','Open archive'):lang('Ders günlüğünü aç','Open lesson journal'),pages):`<p class="mut">${t('noRecords')}</p>`);
}
function journalAction(action,key){
 const w=data();
 const inArchive=!!w.lessonArchive?.[key]&&lessonAlive(w,key,w.lessonArchive[key]);
 const archived=inArchive,records=archived?w.lessonArchive:w.reflections,r=records?.[key];
 if(!r||!lessonAlive(w,key,r))return;
 const edit=action==='journal-edit',remove=action==='journal-delete',restore=action==='journal-restore';
 if(restore&&!archived)return;
 if(edit&&archived)return;
 const title=edit?lang('Ders günlüğünü düzenle','Edit lesson journal'):remove?lang('Günlük kalıcı olarak silinsin mi?','Permanently delete this entry?'):archived?lang('Günlük geri yüklensin mi?','Restore this entry?'):lang('Günlük arşivlensin mi?','Archive this entry?');
 showDialog(title,edit?`<textarea name="text" rows="5" required maxlength="1000">${esc(r.text)}</textarea>`:`<p class="iye-entry">${esc(r.text)}</p>`,edit?t('save'):t('yes'),fields=>{
  if(records[key]!==r||pg!=='rep')return;
  if(edit){r.text=fields.get('text').trim();r.editedAt=Date.now()}
  else if(remove){
   (w.deletedLessons||={})[key]=Math.max(Date.now(),Number(r.at||0));
   if(w.reflections)delete w.reflections[key];
   if(w.lessonArchive)delete w.lessonArchive[key];
  }else{
   const dest=archived?w.reflections:(w.lessonArchive||={});
   const newKey=dest[key]?key.slice(0,10)+'_'+uid():key;
   dest[newKey]={...r};if(archived)delete dest[newKey].archivedAt;else dest[newKey].archivedAt=Date.now();
   delete records[key];
  }
  reportArchive('journals',remove?archived:false);
  if(edit||archived&&!remove)document.querySelector('#iye-archive-page .iy-archive-cover')?.click();
 });
}
let printCleanup=null;
function printSheet(run){
 if(!run||!Array.isArray(run.ids))return;
 if(printCleanup)printCleanup();
 const heading=run.kind==='sheet'||run.kind==='lesson'?[topics[run.topic]?.[0],run.sheetRef].filter(Boolean).join(' · '):paperName(run);
 const target=document.createElement('section');target.id='iye-print';target.setAttribute('aria-hidden','true');
 target.innerHTML='<h1>Improvin’ your english.</h1><h2>'+esc([heading,lang(run.ids.length+' soru',run.ids.length+' questions')].filter(Boolean).join(' · '))+'</h2>'+run.ids.map((id,i)=>{
  const q=byId.get(id);if(!q)return '';
  const order=run.order?.[i]||q.options.map((_,j)=>j);
  return `<article><p><b>${i+1}.</b> ${esc(q.prompt)}</p><p class="iye-print-options">${order.map((x,k)=>`<span>${String.fromCharCode(65+k)}) ${esc(q.options[x])}</span>`).join('')}</p></article>`;
 }).join('');
 document.body.querySelectorAll('#iye-print').forEach(old=>old.remove());
 document.body.append(target);
 document.body.classList.add('iye-printing');
 let fallback=0,cleaned=false;
 const cleanup=()=>{
  if(cleaned)return;cleaned=true;
  window.removeEventListener('afterprint',cleanup);
  document.removeEventListener('keydown',onKey);
  clearTimeout(fallback);
  target.remove();
  document.body.classList.remove('iye-printing');
  if(printCleanup===cleanup)printCleanup=null;
 };
 const onKey=event=>{if(event.key==='Escape')cleanup()};
 printCleanup=cleanup;
 window.addEventListener('afterprint',cleanup);
 document.addEventListener('keydown',onKey);
 // Mobile print preview is asynchronous: keep the print node alive until the
 // dialog closes (afterprint) or the long fallback timer expires.
 fallback=setTimeout(cleanup,600000);
 try{window.print()}catch(error){cleanup();throw error}
}
function chooseTopic(i){if(!active()||pomoInProgress())return;if(i===''||i==null)delete data().topic;else if(Number.isInteger(i)&&topics[i])data().topic=i;else return;save();pi()}
function click(event){
 const b=event.target.closest?.('button[data-en]');
 if(!b||!b.isConnected||!active()||!b.closest('#mn'))return;
 const w=data(),v=b.dataset.value,n=Number(v),r=w.run,action=b.dataset.en;
 if(r?.end&&Date.now()>=r.end)return finish(true);
 if(!w.level&&['sheet','exam','paper','grammar','review','daily','unknown-reply'].includes(action))return needLevel();
 switch(action){
  case 'screen':return go(v);
  case 'clock':return examClock(n);
  case 'insights':return insights();
  case 'rename':return renameTopic(n);
  case 'journal-folder':return reportArchive('journals',true);
  case 'journal-edit':case 'journal-archive':case 'journal-restore':case 'journal-delete':return journalAction(action,v);
  case 'reminder-archive':return reminderArchive();
  case 'journals':case 'summary':case 'answers':return reportArchive(action);
  case 'archive-back':{
   reports();
   const trigger=document.querySelector('.report-archives [data-en="'+v+'"]');
   trigger?.focus({preventScroll:true});
   trigger?.scrollIntoView({block:'center',behavior:iyReduced()?'instant':'smooth'});
   return;
  }
  case 'archive':case 'restore':case 'erase':case 'edit':return reminderAction(action,v);
  case 'unknown-reply':return reply(b.form,'');
  case 'history':return dateDetails(v);
  case 'flip':cardIndex+=n;document.querySelector('#iye-errors').outerHTML=notebook(w);return;
  case 'review-form':return reviewForm(w,v);
  case 'review-delete':{
   const form=document.querySelector('[data-english="review"]'),kind=form?.dataset.kind;
   if(!form||!prompts[kind])return;
   const {d}=questions(w,kind);if(!d||d.ids.length<2)return msg('En az bir soru kalmalı.','Keep at least one question.');
   d.answers=d.ids.map((_,i)=>String(form.elements['a'+i]?.value??d.answers[i]??''));
   d.ids.splice(n,1);d.answers.splice(n,1);save();return reviewForm(w,kind);
  }
  case 'review-entry-delete':{
   const entry=w.reviews?.[v];if(!entry)return;
   return showDialog(lang('Bu rapor yanıtı kalıcı silinsin mi?','Permanently delete this report answer?'),`<p>${periodName(entry.kind)} · ${stamp(entry.at)}</p>`,t('yes'),()=>{
    if(w.reviews?.[v]!==entry||pg!=='rep')return false;
    delete w.reviews[v];if(w.reviewDrafts)delete w.reviewDrafts[v];
    reportArchive('answers');
   });
  }
  case 'reports':return reports();
  case 'random':{
   const {d,pool}=questions(w,v);if(!d)return;
   const next=shuffle(pool.filter(i=>!d.ids.includes(i)))[0];if(next!=null)d.ids.push(next);
   save();return reviewForm(w,v);
  }
  case 'field':if(w.target==='YÖKDİL'&&fieldName(v)){w.field=v;save();if(pg==='set')P.set();else home()}return;
  case 'target':if(!v||exam.targets.includes(v)){w.target=v;save();if(pg==='set')P.set();else home()}return;
  case 'paper':return start('paper',null,n);
  case 'pdf':return download(stage==='result'?w.attempts[detail]:r);
  case 'bubble':{
   const [i,k]=v.split('-').map(Number);
   if(k===5)delete r.answers[i];else r.answers[i]=k===6?-1:r.order[i][k];
   const old=b.closest('details'),expanded=old.open,offset=old.scrollTop;
   save();home();Object.assign(document.querySelector('.iye-gridbox'),{open:expanded,scrollTop:offset});return;
  }
  case 'topic':return go('topic',n);
  case 'result':return go('result',v);
  case 'resume':return go('run');
  case 'pause':save();return go('home');
  case 'start':return start(v);
  case 'review':return start('review');
  case 'exam':if(!r)delete w.invite;return start(n===6?'surprise':'exam',null,n);
  case 'sheet':case 'grammar':return start(action,n);
  case 'print':return printSheet(stage==='result'?w.attempts[detail]:r);
  case 'key':case 'doc':case 'sheet-pdf':return download(stage==='result'?w.attempts[detail]:r,action);
  case 'focus':if(!pomoInProgress())chooseTopic(n);goTo('app','pomo');return;
  case 'answer':r.answers[r.index]=n;save();home();return;
  case 'jump':r.index=n;save();return go('run');
  case 'submit':return finish();
  case 'daily':{
   const now=day();
   if(b.closest('#iye-daily')?.dataset.day!==now)return refreshDaily();
   if(w.daily[now])return;
   const {id,topic}=dailyQuestion(now);
   w.daily[now]={choice:n,id,topic};record();return home();
  }
  case 'badgal-ask':{
   const input=document.querySelector('#badgal-q'),answerEl=document.querySelector('#badgal-answer'),leftEl=document.querySelector('#badgal-left');
   if(!input||!answerEl)return;
   const query=String(input.value||'').trim();
   if(!query){answerEl.textContent=lang('Bir soru yaz.','Write a question.');return}
   const usage=badgalUsage(w);
   if(usage.count>=BADGAL_LIMIT){answerEl.textContent=lang('Bugünkü Badgal hakkın doldu. Hak Türkiye saatiyle yarın yenilenir.','Today’s Badgal limit is reached. It resets tomorrow (Türkiye time).');return}
   answerEl.textContent=lang('Badgal düşünüyor...','Badgal is thinking...');
   usage.count++;save();
   (async()=>{
    const result=await badgalCallAI(w,query);
    if(result.ok){answerEl.textContent=result.answer;}
    else{
     answerEl.textContent=badgalAnswer(w,query);
     if(result.code==='MODEL_NOT_CONFIGURED')answerEl.textContent+=' '+(tr()?'(Yerel yanıt; model sunucusu yapılandırılmadı. AI_MODEL_SERVER_URL ayarla.)':'(Local answer; model server not configured. Set AI_MODEL_SERVER_URL.)');
    }
    if(leftEl)leftEl.textContent=badgalLeft(w)+'/'+BADGAL_LIMIT+' · '+lang('bugünkü hak','left today');
    input.focus({preventScroll:true});
   })();
   return;
  }
  case 'listen':return speakCoach();
 }
}
function submit(event){
 const form=event.target;if(!form.dataset.english||!active()||!form.isConnected)return;
 event.preventDefault();if(!validate(form))return;const fields=new FormData(form),w=data(),value=String(fields.get('text')||fields.get('label')||'').trim();
 if(form.dataset.english==='review'){
  const {d}=questions(w,form.dataset.kind);
  if(!d||d.key!==form.dataset.key||d.editing!==w.reviews?.[d.key]?.at)return reports();
  d.answers=d.ids.map((_,i)=>fields.get('a'+i)?.trim());
  if(d.answers.some(a=>!a))return msg('Yanıtları tamamla.','Complete your answers.');
  (w.reviews||={})[d.key]={kind:d.kind,key:d.key,answers:d.answers,ids:d.ids,at:Date.now()};delete w.reviewDrafts[d.key];record();return reports();
 }
 if(!value){msg('Bu alan boş bırakılamaz.','Enter a value.');return}
 const at=Date.now();
 if(form.dataset.english==='reply')return reply(form,value);
 if(form.dataset.english==='reflection'){
  const d=day(),key=w.reflections[d]?d+'_'+uid():d;
  w.reflections[key]={text:value,at};
  if(!record())return;
  draft=null;home();
  toast(lang('Ders günlüğün kaydedildi.','Lesson journal saved.'),{
   label:lang('Raporlarda görüntüle','View in Reports'),
   open(){if(active()&&data()===w&&view==='app'){journalLink=w;goTo('app','rep')}}
  },false,'saved');
  return;
 }
 if(form.dataset.english==='reminder'){w.reminders[uid()]={text:value,date:fields.get('date'),status:''};save();reminders()}
 home();toast(t('saved'));
}
function tensePicker(){
 if(!active())return '';
 const topic=data().topic;
 return `<label class="iye-picker">${lang('Çalışacağın zaman','Study tense')}<select id="iye-tense" onchange="IYE.chooseTopic(this.value===''?null:Number(this.value))" ${pomoInProgress()?'disabled':''}><option value="" ${!topics[topic]?'selected':''}>${lang('Bir zaman seç','Select a tense')}</option>${topics.map(([name],i)=>`<option value="${i}" ${i===topic?'selected':''}>${name}</option>`).join('')}</select></label>`;
}
function focusName(){return active()?topics[data().topic]?.[0]||'':''}
function focusBreakdown(start='0000-01-01',end=day()){
 if(!active())return '';
 const w=data(),list=w.focusHistory||[],groups=new Map();
 for(const item of list){
  if(!item.completed||item.at<=(w.pomoAnalysisResetAt||0))continue;
  const record=insightData({focusHistory:[item]},end);
  const seconds=insightTotals(record,start,end).focus;
  if(seconds)groups.set(item.topic,(groups.get(item.topic)||0)+seconds);
 }
 const weak=plan(w,day());
 return `<section class="iye-focus"><h3>${lang('Zamanlara göre odak','Focus by tense')}</h3>
 ${[...groups].sort((a,b)=>b[1]-a[1]).map(([i,s])=>`<div class="iye-between"><span>${topics[i]?.[0]||lang("Genel odak","General focus")}</span><b>${insightTime(s)}</b></div>`).join('')}
 <p class="mut">${lang('Sonraki odak önerisi','Suggested practice')} · ${topics[weak][0]}. ${lang('İpucuyla iki cümle kur','Write two sentences using')} “${topics[weak][5]}”.</p></section>`;
}
function dateDetails(key){
 const w=data(),entries=(key===today()?[...(w.completedBatches[key]||[]),...w.tasks]:w.hist[key]||[]);
 openModal('english-day',`<h2>${esc(key.split('-').reverse().join('.'))}</h2><p>${Object.values(w.attempts).filter(r=>r.day===key).map(r=>names(r.kind)+' '+r.right+'/'+r.ids.length).join(' · ')}</p>${Object.entries(w.reflections).filter(([k,r])=>k.slice(0,10)===key&&lessonAlive(w,k,r)).map(([,r])=>`<p class="iye-entry">${esc(r.text)}</p>`).join('')}${entries.map(x=>`<p>${taskStatus(x)==='done'?'✓ ':taskStatus(x)==='miss'?'✕ ':''}${esc(x.t)}</p>`).join('')}<p class="iye-entry">${esc(w.future?.[key]||'')}</p>${button('calendar-note',w.future?.[key]?t('editNote'):t('addFutureNote'),key)}<button class="g" onclick="closeModal('english-day')">${lang('Kapat','Close')}</button>`);
 document.querySelector('#english-day [data-en="calendar-note"]').onclick=()=>{
  closeModal('english-day');if(active()&&data()===w)openDay(key,false,true);
 };
}
function route(key){
 if(!active())return false;

 if(key!=='home')stage='home';
 if(journalLink){
  const jump=key==='rep'&&journalLink===data();journalLink=null;
  if(jump){reportRenderedDay=day();reportArchive('journals');return true}
 }
 if(key==='home')home();else if(key==='rep')reports();else return false;
 return true;
}
document.addEventListener('click',click);document.addEventListener('submit',submit);
function suggestions(){return topics.map(t=>t[0]+lang(' ile üç cümle yaz',' · Write three sentences'))}
function reminders(){
 if(!active()||view!=='app'||document.visibilityState!=='visible')return;
 const w=data();
 for(const [id,r] of Object.entries(w.reminders))if(!r.archivedAt&&!r.status&&examDue(r)<=Date.now())addNotification('english:'+id,'project',{english:true,name:r.text});
}
function adopt(prev,next){
 if(prev!==owner||!prev||!next)return;
 if((prev.authUid||prev.u)!==(next.authUid||next.u)){clear();return}
 if(!next.english)next.english=initial(today());
 owner=next;
}
global.IYE={...pure,refreshDaily,reportMetrics,submenus,progress,reset,confirmSwitch,targetPanel,resetStage:()=>{stage='home'},go,suggestions,adopt,reminders,active,scope,request,switchTo,clear,welcome,beforeShell,header,launch,route,record,nav,chooseTopic,tensePicker,focusName,focusBreakdown,dateDetails};
})(globalThis,typeof module!=='undefined'?require('./english-bank.js'):globalThis.EnglishBank);
