'use strict';
(function(global,source){
const exam=typeof module!=='undefined'?require('./english-exams.js'):global.IYEExams;
const {topics,bank,scenes}=source,byId=new Map([...bank,...exam.bank].map(q=>[q.id,q]));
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
  studyDays:{},completed:{},attempts:{},reminders:{},reflections:{},daily:{},dialogues:{},turns:{},focusHistory:[],focusGoals:{},pomoInsightNotes:{}};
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
 const {stats}=metrics(w),levels=['A1','A2','B1','B2'];
 const priority=i=>totals[i]*100+Math.abs(levels.indexOf(topics[i][1])-levels.indexOf(w.level))*3-4*stats[i].errors/Math.max(1,stats[i].total)+i/20;
 return topics.map((_,i)=>i).sort((a,b)=>priority(a)-priority(b))[0];
}
const placement=['g0','g1','t0-6','t1-6','g4','t2-6','t3-6','t5-6','t4-6','g8','t6-6','g12','t7-6','g14','t8-6','t9-6','t10-6','t11-6','g18','g20'];
function choose(w,kind,topic,n){
 if(kind==='level')return placement;
 if(kind==='lesson'||kind==='sheet'){
  const base=bank.filter(q=>q.topic===topic),round=Object.values(w.attempts).filter(a=>a.topic===topic).length;
  return shuffle([base[round%6],...base.slice(6)]).map(q=>q.id);
 }
 const {missed}=metrics(w),memory=Object.values(w.dialogues).filter(x=>x.id).sort((a,b)=>b.at-a.at);
 const recent=Object.values(w.attempts).filter(a=>a.code).sort((a,b)=>b.at-a.at)[0]?.ids||[];
 const ranked=shuffle(exam.bank.filter(q=>!q.id.startsWith('xc')));
 const weak=new Set(missed.map(id=>byId.get(id)?.topic).filter(Number.isInteger));
 const weight=q=>(recent.includes(q.id)?10:0)-(weak.has(q.topic)?4:0)-(w.target==='YÖKDİL'&&q.name==='Reading'||w.target==='YDS'&&q.name==='Vocabulary'||w.target==='YDT'&&q.name==='Meaning'?1:0);
 ranked.sort((a,b)=>weight(a)-weight(b));
 const recall=[...new Set(memory.map(m=>'x'+m.id).filter(id=>byId.has(id)))].slice(0,n>=20?3:1);
 const varied=['Reading','Vocabulary','Cohesion','Grammar','Meaning'].map(name=>ranked.find(q=>q.name===name).id);
 return shuffle([...new Set([...recall,...varied,...ranked.map(q=>q.id)])].slice(0,n));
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
const pure={streak,initial,metrics,plan,choose,checkReply};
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
function sessions(value){
 try{if(value===false)sessionStorage.removeItem('iye.open');else if(value)sessionStorage.setItem('iye.open',value);else return sessionStorage.getItem('iye.open')}catch{}
}
function request(){entry=true;sessions('requested');continueFromWelcome()}
function pause(){
 cancelRowReorder();closePomoPip();if(pm.run)pS();closePomoOverlay();
 if(scope(A)?.stopwatch?.running)swStop();
 clearInterval(pm.swI);clearInterval(pm.iv);
}
function setMode(english){
 if(!A||view!=='app'||english===active())return;
 pause();clearInterval(deadlineTimer);document.getElementById('notification-banners')?.remove();pomoInsightOwner=null;pomoInsightView=null;insightOrigin=null;
 reportDetail='';stage='home';scene=0;pg='home';owner=english?A:null;
 if(english){
  if(!A.english||typeof A.english!=='object'||Array.isArray(A.english))A.english=initial(today());
  sessions('user:'+(A.authUid||A.u));
 }else sessions(false);
 entry=false;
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
 if(!data().level)pg='home';
 if(pg!=='home')stage='home';
}
function clear(){owner=null;stage='home';scene=0;sessions(false);entry=false;clearInterval(deadlineTimer)}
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
 return `<div class="iye-bar"><button class="g s" type="button" onclick="IYE.switchTo(false)">↖ Improvin’ your day.</button><div class="iye-streak" title="${lang('Çalışma serisi','Study streak')}"><small>${lang('Seri','Streak')}</small><strong>${count}</strong></div></div>
 ${w.level?`<nav class="iye-tabs" aria-label="English">${tabs.map(([key,a,b])=>`<button class="s ${pg==='home'&&stage===key?'':'g'}" data-en="screen" data-value="${key}">${lang(a,b)}</button>`).join('')}</nav>`:''}`;
}
function mount(html){
 const root=document.querySelector('#mn');if(!root||!active())return;
 root.innerHTML=`<div class="iye">${nav()}${html}</div>`;fitTextFields(root);header();
}
function go(key,value=0){
 if(!active())return;
 stage=key;detail=value;
 if(pg!=='home')goTo('app','home');else {home();window.scrollTo(0,0)}
}
const number=n=>String(n).padStart(2,'0');
function levelCard(){
 return `<section class="card iye-hero"><small>MAIN APPROACH · 01</small><h1>${lang('Nereden başlayalım?','Where shall we start?')}</h1>
 <p>${lang('20 soruyla güçlü olduğun konuları ve ilk dersini belirleyelim. Sınav süresi yok.','Find your strengths and first lesson in 20 untimed questions.')}</p>
 <p class="mut">${lang('Bu çalışma A1–B2 aralığında bir başlangıç önerisi sunar.','This practice suggests a starting point from A1 to B2.')}</p>
 ${button('start',lang('Seviyemi belirle','Start placement'),'level','')}</section>`;
}
function hero(w){
 const now=day(),i=plan(w,now),topic=topics[i],done=Number.isInteger(w.completed[now]);
 if(!done&&!w.lesson){w.lesson={day:now,topic:i};save()}
 const q=byId.get('t'+i+'-'+(Math.abs(gap('2026-01-01',now))%6)),answer=w.daily[now];
 return `<section class="card iye-hero"><small>${esc(w.level)} · ${lang('GÜNÜN KONUSU','TODAY’S TENSE')} · ${number(Object.keys(w.completed).length+(done?0:1))}</small>
 <h1>${topic[0]}</h1><p>${topic[tr()?3:4]}</p><p class="iye-form">${topic[2]}</p>
 ${done?`<p class="iye-ok">✓ ${lang('Bugünkü ders tamamlandı. Yarın yeni bir konu açılacak.','Daily lesson complete. A new topic opens tomorrow.')}</p>`:button('start',w.lesson?.started?lang('Kaldığın yerden devam et','Resume lesson'):lang('Günlük çalışmaya başla','Start daily practice'),'lesson','')}
 </section>
 <section class="card"><h2>${lang('Günün tense sorusu','Daily tense question')}</h2><p class="mut">${lang('İpucu','Clue')} · ${topic[5]}</p>
 <p class="iye-stem">${q.prompt}</p><div class="iye-choices">${[2,0,3,1,4].map((j,k)=>{const ix=(j+Number(now.slice(-2)))%5;return answer?`<span class="${ix===0?'iye-ok':ix===answer.choice?'iye-bad':''}">${ix===0?'✓ ':ix===answer.choice?'✕ ':''}${q.options[ix]}</span>`:button('daily',q.options[ix],ix)}).join('')}</div></section>`;
}
function dashboard(w){
 const list=Object.entries(w.reminders).sort((a,b)=>a[1].date.localeCompare(b[1].date));
 const {missed}=metrics(w);
 const weak=[...new Set(missed.map(id=>byId.get(id)?.name).filter(Boolean))].slice(0,3);
 const review=weak.length?`<section class="card"><h2>${lang('Sana özel tekrar','Your review')}</h2><p>${weak.join(' · ')}</p>${button('review',lang('Yanlışlarımı çalış','Practise mistakes'))}</section>`:'';
 return hero(w)+review+`<section class="card"><h2>${lang('Deneme hatırlatmaları','Exam reminders')}</h2>
 <form data-english="reminder" class="iye-form-grid"><input name="label" maxlength="100" required placeholder="${lang('Deneme adı','Exam name')}" aria-label="${lang('Deneme adı','Exam name')}"><input name="date" type="date" required min="${day()}" value="${day()}" aria-label="${lang('Tarih','Date')}"><button>${t('add')}</button></form>
 ${list.map(([id,r])=>`<div class="task ${esc(r.status||'')}"><span>${esc(r.text)}<small class="mut"> · ${esc(r.date.split('-').reverse().join('.'))}${!r.status&&r.date<=day()?' · '+lang('Vakti geldi','Due now'):''}</small></span><button type="button" class="ck ${r.status==='done'?'on':''}" data-en="done" data-value="${esc(id)}" aria-label="${t('done')}">✓</button><button type="button" class="xx ${r.status==='miss'?'on':''}" data-en="miss" data-value="${esc(id)}" aria-label="${t('notDone')}">✕</button>${button('remove',t('delete'),id)}</div>`).join('')}</section>
 <section class="card"><h2>${lang('Dersin nasıl geçti?','How was your lesson?')}</h2><form data-english="reflection"><textarea name="text" required maxlength="1200" rows="3" aria-label="${lang('Ders notu','Reflection')}" placeholder="${lang('Neyi öğrendin, neyi tekrar etmek istersin?','What did you learn? What needs another try?')}">${esc(w.reflections[day()]?.text||'')}</textarea><button>${t('save')}</button></form></section>`;
}
function library(){
 return `<section class="card"><h2>${lang('Zamanlar ve çalışma kâğıtları','Tenses and worksheets')}</h2><p class="mut">${lang('İstediğin konuyu tekrar edebilirsin. Günlük sıra yalnızca günün dersiyle ilerler.','Practise freely here. Only the daily lesson advances your course.')}</p>
 <div class="iye-grid">${topics.map(([name,level],i)=>button('topic',level+' · '+name,i)).join('')}</div></section>
 <section class="card"><h2>${lang('Dilbilgisi atölyesi','Grammar workshop')}</h2>
 <div class="iye-grid">${['Foundations','Used to · Since / for','Conditionals · Voice','Clauses · Inversion'].map((s,i)=>button('grammar',s,i)).join('')}</div></section>`;
}
function lesson(i){
 const topic=topics[i],example=byId.get('t'+i+'-0');
 return `<section class="card"><small>${topic[1]} · MAIN APPROACH</small><h2>${topic[0]}</h2><p class="iye-form">${topic[2]}</p><p>${topic[tr()?3:4]}</p><p>${example.prompt.replace('___','<b>'+example.options[0]+'</b>')}</p>
 <div class="row">${button('sheet',lang('Çalışma kâğıdı','Worksheet'),i,'')}${button('focus',lang('Odaklan','Focus'),i)}</div></section>`;
}
function targetPanel(w=data()){
 const target=w.target||'';
 const description=[
 ['Main Approach · Genel İngilizce. Zamanlar, dilbilgisi ve günlük konuşma.','Main Approach · General English, grammar and conversation.'],
 ['Üniversiteye giriş · 80 soru, 120 dakika. Dört yanlış bir doğruyu götürür. YKS DİL puanı için TYT ve standart puanlar da gerekir.','University entrance · 80 questions, 120 minutes. Net = correct − wrong / 4. TYT and standard scores are also required for a DİL score.'],
 ['Yabancı dil yeterliği · 80 soru, 180 dakika. Yalnız doğrular puan getirir.','Language proficiency · 80 questions, 180 minutes. Only correct answers count.'],
 ['Akademik dil yeterliği · 80 soru, 180 dakika. Yalnız doğrular sayılır. Bu çalışma karma alanlıdır.','Academic proficiency · 80 questions, 180 minutes. Correct answers only. Mixed subjects.']
 ][exam.targets.indexOf(target)+1];
 return `<section class="card"><h2>${lang('Çalışma hedefi','Study goal')}</h2><div class="row">${['',...exam.targets].map(t=>button('target',t||'Main Approach',t,t===target?'s':'g s')).join('')}</div><p>${lang(...description)}</p>
 <details><summary>${lang('Ücretsiz kaynaklar','Free resources')}</summary><div class="iye-links">${[
 ['ÖSYM · YDT','https://www.osym.gov.tr/2026yuksekogretim-kurumlari-sinavi-yks-kilavuzu'],
 ['ÖSYM · YDS','https://www.osym.gov.tr/2026-yds2-kilavuz-ve-basvuru-bilgileri'],
 ['ÖSYM · YÖKDİL','https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-k4uy69-30101755.pdf'],
 ['YDS · English With Kerim','https://englishwithkerim.com/tr/yds/denemeler/'],
 ['YÖKDİL · English With Kerim','https://englishwithkerim.com/tr/yokdil/deneme-social/'],
 ['YDT · English With Kerim','https://englishwithkerim.com/tr/ydt/deneme-1/'],
 ['YDS / YÖKDİL · PDF','https://www.zaferhoca.com.tr/ucretsiz-kaynaklar/deneme-sinavlari'],
 ...['dabefb6a-12c3-f111-b31a-be655a4e2c97/page/1','f4bd8305-13c3-f111-b31a-be655a4e2c97/page/10','4eb54516-22c7-f111-b31a-be655a4e2c97/page/1'].map((id,i)=>['OGM · '+(i+1),'https://ogmmateryal.eba.gov.tr/etki/kitap/'+id]),
 ['OGM · Test','https://ogmmateryal.eba.gov.tr/ogm-test/book/66c64188ee84e884dba34cc6']
 ].map(([name,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${name} ↗</a>`).join('')}</div></details></section>`;
}
function examCard(w){
 return targetPanel(w)+`<section class="card iye-hero"><h1>${lang('Deneme salonu','Exam room')}</h1>
 <p>${lang('Özgün karma pratik. PDF seçersen süre işlemez. Kitapçığını indirdikten sonra cevaplarını buraya gir. Süreli sınavlarda sayfadan ayrılınca da süre işler.','Original mixed practice. PDF mode is untimed. Return here to enter answers. Timed exams keep running when you leave.')}</p>
 ${[20,80].map(n=>`<div class="row">${button('exam',n+lang(' soru',' questions')+' · '+exam.minutes(w.target,n)+' min',n,'')}${button('paper',n+' · PDF ↓',n)}</div>`).join('')}
 ${button('exam',lang('Sürpriz mini deneme','Surprise quiz'),6)}</section>`;
}
function download(r){
 const a=document.createElement('a');
 const url=URL.createObjectURL(new Blob([exam.pdf(r)],{type:'application/pdf'}));
 a.href=url;a.download='English-'+r.code+'.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function answerGrid(r){
 return `<details class="iye-gridbox" ${r.kind==='paper'?'open':''}><summary>${lang('Cevap kâğıdı','Answer sheet')} · ${r.code}</summary>
 ${r.ids.map((id,i)=>`<div class="iye-bubbles"><b>${i+1}</b>${[...r.order[i],null].map((x,k)=>`<button aria-pressed="${x===r.answers[i]}" class="s ${x===r.answers[i]?'':'g'}" data-en="bubble" data-value="${i}-${k}">${'ABCDE×'[k]}</button>`).join('')}</div>`).join('')}</details>`;
}
function assessment(r){
 const s=exam.score(r),errors={},mistakes=[];
 r.ids.forEach((id,i)=>{const q=byId.get(id);if(q&&r.answers[i]!==0){const label=q.topic==null?q.name:topics[q.topic][0];errors[label]=(errors[label]||0)+1;mistakes.push({label,i,q})}});
 const weakest=Object.keys(errors).sort((a,b)=>errors[b]-errors[a])[0],first=mistakes.find(m=>m.label===weakest);
 const tips={
 Reading:['Paragrafta cevabı kanıtlayan cümleyi işaretle. Her yanlış şık için metinle çelişen bir kelime bul.','Underline the evidence and find one contradiction per distractor.'],
 Cohesion:['Boşluğun iki yanına neden, sonuç veya zıtlık yaz. Sonra bağlacı seç.','Label the two clauses as cause, effect or contrast before choosing a link.'],
 Vocabulary:['Doğru kelimeyi birlikte kullanıldığı sözcükle yaz. Yarın bakmadan iki cümlede kullan.','Write down the collocation and use it in two sentences tomorrow from memory.'],
 Meaning:['Zamanı, olumsuzluğu ve miktarı işaretle. Bunlardan birini değiştiren seçenekleri ele.','Mark tense, negation and quantity. Eliminate choices that change them.'],
 Dialogue:['İsteği ve cevabı sesli oku. Aynı isteği farklı bir ortamda tekrar kur.','Read both lines aloud and use the same request in a new setting.']
 };
 const advice=first?`${weakest} · ${errors[weakest]} ${lang('eksik. Önce şu soruyu yeniden çöz','to review. Retry question')} #${first.i+1}. ${esc(first.q.why)} ${lang(...(tips[weakest]||['Cümleyi olumlu, olumsuz ve soru biçiminde yeniden yaz.','Rewrite the sentence as a statement, a negative and a question.']))}`:lang('Tüm yanıtlar doğru. Yarın aynı yapıları ipuçlarına bakmadan bir paragrafta kullan.','All correct. Use the same structures in a paragraph tomorrow without prompts.');
 return `<p>${esc(r.target||'Main Approach')} · ${s.right} ${lang('doğru','correct')} · ${s.wrong} ${lang('yanlış','wrong')} · ${s.blank} ${lang('boş','blank')} · ${s.net} net ${s.points===null?lang(' · YKS puanı hesaplanmaz',' · No YKS score'):' · '+lang('Deneme puanı','Practice score')+' '+s.points.toFixed(2)+'/100'}</p>
 <div class="iye-form">${advice} ${s.blank?lang('Boşlar için ikinci turda '+s.blank+' soruya dön.','Reserve a second pass for '+s.blank+' blanks.'):''}</div>${button('pdf',r.code+' · PDF ↓')}`;
}
function countdown(){
 const rows=exam.dates.filter(([d])=>d>=day());
 return `<section class="card"><h2>${lang('İngilizce sınavları','English exams')}</h2>${rows.map(([d,label],i)=>`${i===3?'<details><summary>'+lang('Tüm tarihler','All dates')+'</summary>':''}<p class="iye-between"><span>${label} · ${d.split('-').reverse().join('.')}</span><b>${gap(day(),d)||lang('Bugün','Today')} ${d===day()?'':lang('gün','days')}</b></p>`).join('')}${rows.length>3?'</details>':''}<a href="https://www.osym.gov.tr/Sayfa/SinavTakvimi/tr-TR" target="_blank" rel="noopener">ÖSYM · 16.12.2026 ↗</a></section>`;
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
 pause();clearInterval(deadlineTimer);owner.english=initial(today());stage='home';scene=0;pg='home';restorePomodoroState();closeModal('reset-modal');save();shell();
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
function period(kind){
 const now=day(),year=now.slice(0,4);
 return kind==='year'?{a:year+'-01-01',b:year+'-12-31',key:year}:calendarReportPeriod(kind,now);
}
function questions(w,kind){
 const p=period(kind),key=p.key;
 const last=Object.values(w.reviews||{}).filter(x=>x.kind===kind&&x.key<key).sort((a,b)=>b.key.localeCompare(a.key))[0];
 const ids=prompts[kind].map((_,i)=>i);
 const open=p.b===day()&&Object.keys(w.studyDays).some(d=>d>=p.a&&d<=p.b);
 const pool=ids.filter(i=>!last?.ids.includes(i));
 if(!open||w.reviews?.[key])return {p,open:false};
 const drafts=w.reviewDrafts||={};
 if(!drafts[key]){drafts[key]={kind,key,ids:shuffle(pool).slice(0,3),answers:[]};save()}
 return {p,open:true,d:drafts[key],pool};
}
const periodName=k=>({week:lang('Haftalık','Weekly'),month:lang('Aylık','Monthly'),year:lang('Yıllık','Annual')})[k];
function reflectionCard(w,kind){
 const {p,open,d,pool}=questions(w,kind);
 return `<section class="card"><h2>${periodName(kind)}</h2><p>${fmt(p.a)} – ${fmt(p.b)}</p>${open?`<form data-english="review" data-kind="${kind}" data-key="${p.key}">${d.ids.map((id,i)=>`<label>${lang(...prompts[kind][id])}<textarea name="a${i}" required maxlength="1500">${esc(d.answers[i]||'')}</textarea></label>`).join('')}<div class="row">${d.ids.length<pool.length?button('random',lang('Rastgele soru','Random question'),kind):''}<button>${lang('Gönder','Submit')}</button></div></form>`:w.reviews?.[p.key]?'✓ '+lang('Gönderildi','Submitted'):lang('Bu dönemde çalışanlara açılış günü','Opens for active learners on')+' · '+fmt(p.b)}</section>`;
}
function archive(w){
 const days=[...new Set([...Object.keys(w.studyDays),...Object.keys(w.reflections),...Object.keys(w.hist)])].sort().reverse();
 return Object.keys(prompts).map(k=>reflectionCard(w,k)).join('')+`<section class="card"><details><summary>${lang('Geçmiş özetler','Past summaries')}</summary>${days.map(d=>button('history',fmt(d)+' · '+(topics[w.completed[d]]?.[0]||lang('Gün özeti','Daily summary')),d)).join('')||t('noRecords')}</details>
 <details><summary>${lang('Yanıt arşivi','Answer archive')}</summary>${Object.values(w.reviews||{}).sort((a,b)=>b.at-a.at).map(x=>`<details><summary>${periodName(x.kind)} · ${stamp(x.at)}</summary>${x.ids.map((id,i)=>`<p>${lang(...prompts[x.kind][id])}</p><b>${esc(x.answers[i])}</b>`).join('')}</details>`).join('')||t('noRecords')}</details></section>`;
}
let cardIndex=0;
function notebook(w){
 const cards=Object.values(w.attempts).sort((a,b)=>b.at-a.at).flatMap(r=>r.ids.map((id,i)=>({q:byId.get(id),a:r.answers[i],at:r.at}))).filter(c=>c.q&&c.a!==0);
 if(!cards.length)return '';
 cardIndex=(cardIndex+cards.length)%cards.length;
 const {q,a,at}=cards[cardIndex];
 return `<section class="card" id="iye-errors"><h2>${lang('Yanlış defteri','Mistake notebook')}</h2><small>${stamp(at)}</small><p>${esc(q.prompt)}</p><p class="iye-bad">${esc(q.options[a]||'—')}</p><details><summary>${lang('Çözümü göster','Show solution')}</summary><p>${esc(q.options[0])} · ${esc(q.why)}</p></details><div class="iye-between">${button('flip','←',-1)} ${cardIndex+1}/${cards.length} ${button('flip','→',1)}</div></section>`;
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
 if(!w.level&&kind!=='level')return;
 if(kind==='lesson'){
  if(Number.isInteger(w.completed[day()]))return;
  topic=plan(w,day());w.lesson={day:day(),topic,started:true};
 }
 const ids=kind==='review'?metrics(w).missed.slice(0,20):kind==='grammar'?Array.from({length:6},(_,i)=>'g'+(Number(topic)*6+i)):choose(w,kind,topic,n);
 w.run={kind,topic:topic??null,ids,order:ids.map(id=>shuffle(byId.get(id).options.map((_,i)=>i))),answers:{},index:0,at:Date.now(),end:kind==='exam'?Date.now()+exam.minutes(w.target,n)*60000:0,...(n?{target:w.target||'',code:uid().slice(0,8)}:{})};
 save();go('run');if(kind==='paper')download(w.run);
}
function quiz(w){
 const r=w.run,i=r.index,q=byId.get(r.ids[i]),sheet=['sheet','lesson'].includes(r.kind);
 return `<section class="card iye-paper">
 <div class="iye-between"><b>${names(r.kind)} · ${i+1}/${r.ids.length}</b>${r.end?'<time id="iye-clock"></time>':''}</div>
 ${r.code?button("pdf","PDF ↓ · "+(r.target||"Main Approach"))+answerGrid(r):""}<progress max="${r.ids.length}" value="${Object.keys(r.answers).length}"></progress>
 ${sheet?`<p class="iye-form">${topics[r.topic][0]} · ${topics[r.topic][2]}</p>`:''}
 ${r.kind==='lesson'?`<small>${lang('Dersi tamamlamak için en az 4 doğru yap.','Get at least 4 right to finish the lesson.')}</small>`:''}
 <p class="iye-stem">${esc(q.prompt)}</p>
 <div class="iye-choices">${r.order[i].map((x,k)=>`<button data-en="answer" data-value="${x}" aria-pressed="${r.answers[i]===x}" class="${r.answers[i]===x?'':'g'}">${String.fromCharCode(65+k)}. ${esc(q.options[x])}</button>`).join('')}</div>
 <div class="row">${i?button('jump','←',i-1):''}${i<r.ids.length-1?button('jump',lang('İleri','Next')+' →',i+1,''):''}${button('submit',lang('Bitir','Finish'),'','')}</div>
 <details><summary>${lang('Soru listesi','Questions')} · ${Object.keys(r.answers).length}/${r.ids.length}</summary><div class="iye-jump">${r.ids.map((_,k)=>button('jump',String(k+1),k,k in r.answers?'s':'g s')).join('')}</div></details>
 <div class="row">${sheet?button('print',lang('Yazdır','Print')):''}${w.level?button('pause',lang('Kaydet ve çık','Save and exit')):''}</div></section>`;
}
function finish(expired=false){
 if(!active()||!data().run)return;
 const w=data(),r=w.run,missing=r.ids.findIndex((id,i)=>!(i in r.answers));
 if(!expired&&missing>=0&&r.code&&!confirm(lang('Boş soruların var. Denemeyi bitir?','Submit with unanswered questions?')))return;
 if(!expired&&missing>=0&&!r.code){r.index=missing;go('run');msg('Önce boş soruları yanıtla.','Answer the remaining questions first.');return}
 const right=r.ids.filter((_,i)=>r.answers[i]===0).length;
 const id=uid(),now=day();
 w.attempts[id]={kind:r.kind,topic:r.topic,day:now,at:Date.now(),ids:r.ids,answers:r.answers,right,...(r.code?{code:r.code,order:r.order,target:r.target}:{})};
 if(r.kind==='level')w.level=right>=17?'B2':right>=12?'B1':right>=7?'A2':'A1';
 if(r.kind==='lesson'&&right>=4){w.completed[now]=r.topic;delete w.lesson}
 if(r.kind==='lesson'&&right>=4&&Math.random()<.3)w.invite=now;
 delete w.run;if(expired)save();else record();go('result',id);
}
function result(w,id){
 const r=w.attempts[id];if(!r)return dashboard(w);
 return `<section class="card"><small>${names(r.kind)} · ${stamp(r.at)}</small><h1>${r.right} / ${r.ids.length}${r.kind==='level'?' · '+esc(w.level):''}</h1>
 ${r.kind==='lesson'?`<p>${r.right>=4?lang('Ders tamamlandı. Bir sonraki çalışma yarın.','Lesson complete. Your next lesson opens tomorrow.'):lang('Konuyu geçmek için 5 sorudan en az 4 tanesini doğru yanıtla.','Get at least 4 of 5 right to advance.')}</p>`:''}
 ${r.code?assessment(r):''}${w.invite===day()?button('exam',lang('Sürpriz! 6 soru çözmeye hazır mısın?','Surprise! Ready for six questions?'),6,''):''}
 ${button('screen',lang('Bugüne dön','Back to today'),'home')}
 ${r.ids.map((qid,i)=>{const q=byId.get(qid);if(!q)return '';const x=r.answers[i];return `<article class="iye-review"><strong class="${x===0?'iye-ok':'iye-bad'}">${x===0?'✓':'✕'} ${i+1}. ${q.name}</strong><p>${esc(q.prompt)}</p><p>${x===0?'':esc(q.options[x]||'—')+' → '}<b>${esc(q.options[0])}</b></p><small class="mut">${esc(q.why)} ${esc((tr()?q.tr:q.en)||'')}</small></article>`}).join('')}</section>`;
}


function coach(w){
 const [trName,enName,turns]=scenes[scene],n=(w.turns[scene]||0)%turns.length,turn=turns[n];
 const log=Object.values(w.dialogues).filter(v=>v.scene===scene).sort((a,b)=>a.at-b.at).slice(-6);
 return `<section class="card"><h2>${lang('Konuşma koçu','Speaking coach')}</h2>
 <div class="row">${scenes.map((s,i)=>button('scene',s[tr()?0:1],i,i===scene?'s':'g s')).join('')}</div>
 <p class="mut">${lang('Yazılı rol oyunu · Örnek kalıplarla karşılaştırılır. Kişisel bilgi yazma.','Guided role-play · Compared with model phrases. Avoid personal information.')}</p>
 ${log.map(e=>`<div class="iye-chat"><p>${esc(turns[e.n][0])}</p><p class="iye-me">${esc(e.value)}</p><p>${esc(feedback(e.status))} ${e.status==='correct'?'':esc(turns[e.n][4])+' → <b>'+esc(turns[e.n][2])+'</b>'}</p></div>`).join('')}
 <div class="iye-form"><b>${tr()?trName:enName} · ${n+1}/${turns.length}</b><p lang="en">${turn[0]}</p>
 ${tr()?turn[1]:turn[2].split(' ').slice(0,2).join(' ')+' …'} ${global.speechSynthesis?button('listen',lang('Dinle','Listen')):''}</div>
 <form data-english="reply"><textarea name="text" rows="2" lang="en" required maxlength="200" placeholder="${lang('İngilizce yanıtla','Reply in English')}" aria-label="${lang('Yanıtın','Your reply')}"></textarea>
 <div class="row"><button>${lang('Gönder','Send')}</button>${button('next-turn',lang('Sonraki replik','Next turn'))}</div></form>
 <details><summary>${lang('İpucu','Hint')}</summary><p>${turn[4]}</p></details></section>`;
}
function feedback(status){
 return {correct:lang('✓ Doğru.','✓ Correct.'),capital:lang('Büyük ve küçük harfleri kontrol et.','Check capitalization.'),punctuation:lang('Noktalama işaretlerini kontrol et.','Check punctuation.'),grammar:lang('Cümle yapısını düzeltelim.','Check the sentence structure.'),alternative:lang('Bu ifadeyi kesin değerlendiremiyorum. Örnek yanıtı karşılaştır.','I cannot grade this wording reliably. Compare the model answer.')}[status];
}
function home(){
 if(!active())return;
 const w=data();
 if(!w.level)stage=w.run?'run':'level';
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
function progress(calendar){
 const w=data(),{stats,missed}=metrics(w);
 mount(`<section class="card"><h2>${lang('İngilizce ilerlemen','English progress')} · ${esc(w.level)}</h2>
 <p>${Object.keys(w.completed).length} ${lang('günlük ders','daily lessons')} · ${missed.length} ${lang('tekrar sorusu','questions to review')}</p>
 <p class="mut">${lang('Bir günde bir puan. İki gün üst üste çalışmazsan seri sıfırlanır. Derslerin korunur.','One point per study day. Two missed days reset your streak. Lessons stay saved.')}</p>
 </section>${calendar}${countdown()}<section class="card">${topics.map(([name],i)=>{const {total,errors}=stats[i];return `<div class="iye-review"><div class="iye-between"><b>${name}</b><span>${total?total-errors+' / '+total:'—'}</span></div><progress value="${total-errors}" max="${total||1}"></progress>${button('topic',lang('Çalış','Practise'),i)}</div>`}).join('')}</section>`);
}
function reports(){
 reportRenderedDay=day();const w=data(),runs=Object.entries(w.attempts).sort((a,b)=>b[1].at-a[1].at);
 const period=(label,start)=>{
  const list=runs.map(([,v])=>v).filter(v=>v.day>=start&&v.day<=day());
  const correct=list.reduce((n,v)=>n+v.right,0),count=list.reduce((n,v)=>n+v.ids.length,0);
  return `<article class="note-tile"><b>${label}</b><p>${correct}/${count} ${lang('doğru','correct')}</p><small>${Object.keys(w.completed).filter(d=>d>=start&&d<=day()).length} ${lang('ders','lessons')} · ${Math.floor(insightTotals(insightData(w,day()),start,day()).focus/60)} ${lang('dk odak','min focus')}</small></article>`;
 };
 mount(`<section class="card"><h2>${lang('İngilizce raporları','English reports')}</h2><div class="iye-grid">${period(lang('Bu hafta','This week'),insightWeek(day()))}${period(lang('Bu ay','This month'),day().slice(0,7)+'-01')}${period(lang('Bu yıl','This year'),day().slice(0,4)+'-01-01')}</div></section>
 ${archive(w)}${notebook(w)}<section class="card"><h2>${lang('Sonuçlar ve çözümler','Results and review')}</h2><div class="iye-choices">${runs.map(([id,r])=>button('result',stamp(r.at)+' · '+names(r.kind)+' · '+r.right+'/'+r.ids.length,id)).join('')}</div></section>
 <section class="card"><h2>${lang('Ders günlüğü','Lesson journal')}</h2>${Object.values(w.reflections).sort((a,b)=>b.at-a.at).map(r=>`<article class="iye-review"><small>${stamp(r.at)}</small><p>${esc(r.text)}</p></article>`).join('')||t('noRecords')}</section>
 <section class="card"><h2>${lang('Konuşma geçmişi','Conversation history')}</h2>${Object.values(w.dialogues).sort((a,b)=>b.at-a.at).map(r=>`<details><summary>${stamp(r.at)} · ${scenes[r.scene][tr()?0:1]}</summary><p>${esc(r.value)} → ${esc(scenes[r.scene][2][r.n][2])}</p></details>`).join('')||t('noRecords')}</section>`);
}
function printSheet(run){
 const target=document.createElement('section');target.id='iye-print';
 target.innerHTML='<h1>Improvin’ your english.</h1><h2>'+topics[run.topic][0]+'</h2>'+run.ids.map((id,i)=>`<p>${i+1}. ${esc(byId.get(id).prompt)}</p><p>${run.order[i].map((x,k)=>String.fromCharCode(65+k)+') '+esc(byId.get(id).options[x])).join(' · ')}</p>`).join('');
 document.body.append(target);try{window.print()}finally{target.remove()}
}
function chooseTopic(i){if(!active()||pomoInProgress()||!topics[i])return;data().topic=i;save();pi()}
function click(event){
 const b=event.target.closest?.('button[data-en]');
 if(!b||!b.isConnected||!active()||!b.closest('#mn'))return;
 const w=data(),v=b.dataset.value,n=Number(v),r=w.run,action=b.dataset.en;
 if(r?.end&&Date.now()>=r.end)return finish(true);
 if(!w.level&&!['start','answer','jump','submit'].includes(action))return;
 switch(action){
  case 'screen':return go(v);
  case 'history':return dateDetails(v);
  case 'flip':cardIndex+=n;document.querySelector('#iye-errors').outerHTML=notebook(w);return;
  case 'random':{
   const {d,pool}=questions(w,v);if(!d)return;
   const next=shuffle(pool.filter(i=>!d.ids.includes(i)))[0];if(next!=null)d.ids.push(next);
   save();return reports();
  }
  case 'target':if(!v||exam.targets.includes(v)){w.target=v;save();if(pg==='set')P.set();else home()}return;
  case 'paper':return start('paper',null,n);
  case 'pdf':return download(stage==='result'?w.attempts[detail]:r);
  case 'bubble':{
   const [i,k]=v.split('-').map(Number);
   if(k===5)delete r.answers[i];else r.answers[i]=r.order[i][k];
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
  case 'print':return printSheet(r);
  case 'focus':if(!pomoInProgress())chooseTopic(n);goTo('app','pomo');return;
  case 'answer':r.answers[r.index]=n;save();home();return;
  case 'jump':r.index=n;save();return go('run');
  case 'submit':return finish();
  case 'daily':w.daily[day()]={choice:n};record();return home();
  case 'done':case 'miss':{
   const item=w.reminders[v];item.status=item.status===action?'':action;save();vibrateTask();home();
   if(item.status==='miss')document.querySelector('.iye .task.miss')?.classList.add('iy-pulse');return;
  }
  case 'remove':if(confirm(lang('Hatırlatma silinsin mi?','Delete this reminder?'))){delete w.reminders[v];save();home()}return;
  case 'scene':scene=n;return home();
  case 'next-turn':w.turns[scene]=((w.turns[scene]||0)+1)%scenes[scene][2].length;save();return home();
  case 'listen':{
   const utterance=new SpeechSynthesisUtterance(scenes[scene][2][w.turns[scene]||0][0]);utterance.lang='en-GB';speechSynthesis.cancel();speechSynthesis.speak(utterance);return;
  }
 }
}
function submit(event){
 const form=event.target;if(!form.dataset.english||!active()||!form.isConnected)return;
 event.preventDefault();const fields=new FormData(form),w=data(),value=String(fields.get('text')||fields.get('label')||'').trim();
 if(form.dataset.english==='review'){
  const {d}=questions(w,form.dataset.kind);
  if(!d||d.key!==form.dataset.key)return reports();
  d.answers=d.ids.map((_,i)=>fields.get('a'+i)?.trim());
  if(d.answers.some(a=>!a))return msg('Yanıtları tamamla.','Complete your answers.');
  (w.reviews||={})[d.key]={...d,at:Date.now()};delete w.reviewDrafts[d.key];record();return reports();
 }
 if(!value){msg('Bu alan boş bırakılamaz.','Enter a value.');return}
 const at=Date.now();
 if(form.dataset.english==='reply'){
  const n=w.turns[scene]||0,turn=scenes[scene][2][n],status=checkReply(value,turn);
  w.dialogues[uid()]={at,scene,n,value,status,id:'c'+scene+'-'+n};
  if(status==='correct')w.turns[scene]=(n+1)%scenes[scene][2].length;
  record();home();document.querySelector('[data-english="reply"] textarea')?.focus();return;
 }
 if(form.dataset.english==='reflection'){w.reflections[day()]={text:value,at};record()}
 if(form.dataset.english==='reminder'){w.reminders[uid()]={text:value,date:fields.get('date'),status:''};save();reminders()}
 home();toast(t('saved'));
}
function tensePicker(){
 if(!active())return '';
 const topic=data().topic;
 return `<label class="iye-picker">${lang('Çalışacağın zaman','Study tense')}<select id="iye-tense" onchange="IYE.chooseTopic(Number(this.value))" ${pomoInProgress()?'disabled':''}><option disabled value="" ${!topics[topic]?'selected':''}>${lang('Bir zaman seç','Select a tense')}</option>${topics.map(([name],i)=>`<option value="${i}" ${i===topic?'selected':''}>${name}</option>`).join('')}</select></label>`;
}
function focusName(){return active()?topics[data().topic]?.[0]||'':''}
function focusBreakdown(start='0000-01-01',end=day()){
 if(!active())return '';
 const w=data(),list=w.focusHistory||[],groups=new Map();
 for(const item of list){
  if(!item.completed||!topics[item.topic]||item.at<=(w.pomoAnalysisResetAt||0))continue;
  const record=insightData({focusHistory:[item]},end);
  const seconds=insightTotals(record,start,end).focus;
  if(seconds)groups.set(item.topic,(groups.get(item.topic)||0)+seconds);
 }
 const weak=plan(w,day());
 return `<section class="iye-focus"><h3>${lang('Zamanlara göre odak','Focus by tense')}</h3>
 ${[...groups].sort((a,b)=>b[1]-a[1]).map(([i,s])=>`<div class="iye-between"><span>${topics[i][0]}</span><b>${insightTime(s)}</b></div>`).join('')}
 <p class="mut">${lang('Sonraki odak önerisi','Suggested practice')} · ${topics[weak][0]}. ${lang('İpucuyla iki cümle kur','Write two sentences using')} “${topics[weak][5]}”.</p></section>`;
}
function dateDetails(key){
 const w=data(),entries=(key===today()?[...(w.completedBatches[key]||[]),...w.tasks]:w.hist[key]||[]);
 openModal('english-day',`<h2>${esc(key.split('-').reverse().join('.'))}</h2><p>${Object.values(w.attempts).filter(r=>r.day===key).map(r=>names(r.kind)+' '+r.right+'/'+r.ids.length).join(' · ')}</p><p>${esc(w.reflections[key]?.text||'')}</p>${entries.map(x=>`<p>${taskStatus(x)==='done'?'✓ ':taskStatus(x)==='miss'?'✕ ':''}${esc(x.t)}</p>`).join('')}<button class="g" onclick="closeModal('english-day')">${lang('Kapat','Close')}</button>`);
}
function route(key){
 if(!active())return false;
 if(!data().level&&key!=='home'){pg='home';home();return true}
 if(key!=='home')stage='home';
 if(key==='home')home();else if(key==='rep')reports();else return false;
 return true;
}
document.addEventListener('click',click);document.addEventListener('submit',submit);
function suggestions(){return topics.map(t=>t[0]+lang(' ile üç cümle yaz',' · Write three sentences'))}
function reminders(){
 if(!active()||view!=='app'||document.visibilityState!=='visible')return;
 const w=data();
 for(const [id,r] of Object.entries(w.reminders))if(!r.status&&r.date<=day())addNotification('english:'+id,'project',{english:true,name:r.text});
}
function adopt(prev,next){
 if(prev!==owner||!prev||!next)return;
 if((prev.authUid||prev.u)!==(next.authUid||next.u)){clear();return}
 if(!next.english)next.english=initial(today());
 owner=next;
}
global.IYE={...pure,progress,reset,confirmSwitch,targetPanel,resetStage:()=>{stage='home'},go,suggestions,adopt,reminders,active,scope,request,switchTo,clear,welcome,beforeShell,header,launch,route,record,nav,chooseTopic,tensePicker,focusName,focusBreakdown,dateDetails};
})(globalThis,typeof module!=='undefined'?require('./english-bank.js'):globalThis.EnglishBank);
