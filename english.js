'use strict';
(function(global,source){
const {topics,bank,scenes}=source,byId=new Map(bank.map(q=>[q.id,q]));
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
 const reviewed=shuffle([...new Set(memory.map(m=>m.id))]).slice(0,n>=20?3:1);
 const weaknesses=shuffle(missed).slice(0,Math.floor(n/3));
 const reading=shuffle(bank.filter(q=>q.id.startsWith('r')).map(q=>q.id)).slice(0,n>=80?12:n>=20?4:1);
 const pool=bank.filter(q=>!q.id.startsWith('c'));
 const mix=shuffle(topics.map((_,i)=>shuffle(pool.filter(q=>q.topic===i))[0].id));
 const rest=shuffle(pool.filter(q=>q.topic==null||Number(q.id.split('-')[1])>=6).map(q=>q.id));
 return shuffle([...new Set([...reviewed,...reading,...weaknesses,...mix,...rest,...shuffle(pool.map(q=>q.id))])].slice(0,n));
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
 ${list.map(([id,r])=>`<div class="task ${r.status||''}"><span>${esc(r.text)}<small class="mut"> · ${esc(r.date.split('-').reverse().join('.'))}${!r.status&&r.date<=day()?' · '+lang('Vakti geldi','Due now'):''}</small></span><button type="button" class="ck ${r.status==='done'?'on':''}" data-en="done" data-value="${esc(id)}" aria-label="${t('done')}">✓</button><button type="button" class="xx ${r.status==='miss'?'on':''}" data-en="miss" data-value="${esc(id)}" aria-label="${t('notDone')}">✕</button>${button('remove',t('delete'),id)}</div>`).join('')}</section>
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
function examCard(w){
 return `<section class="card iye-hero"><small>YDS · YDT</small><h1>${lang('Deneme salonu','Exam room')}</h1><p>${lang('Yanlışların ve konuşma alıştırmaların sonraki testlere yön verir.','Your mistakes and conversation practice shape later tests.')}</p>
 <div class="row">${button('exam','20 '+lang('soru','questions')+' · 30 '+lang('dk','min'),20,'')}${button('exam','80 '+lang('soru','questions')+' · 120 '+lang('dk','min'),80)}${button('exam',lang('Sürpriz mini deneme','Surprise quiz'),6)}</div><p class="mut">${lang('Dilbilgisi, okuma, anlam ve bağlam soruları. Süreler pratik içindir.','Grammar, reading, meaning and context. Timings are for practice.')}</p></section>`;
}
const names=kind=>({level:lang('Seviye tespiti','Placement'),lesson:lang('Günün çalışması','Daily lesson'),sheet:'Worksheet',review:lang('Tekrar','Review'),grammar:lang('Dilbilgisi','Grammar'),exam:lang('Deneme','Practice exam'),surprise:lang('Sürpriz deneme','Surprise quiz')})[kind];
function start(kind,topic,n){
 const w=data();if(w.run){msg('Önce devam eden çalışmayı tamamla.','Finish the current activity first.');return go('run')}
 if(!w.level&&kind!=='level')return;
 if(kind==='lesson'){
  if(Number.isInteger(w.completed[day()]))return;
  topic=plan(w,day());w.lesson={day:day(),topic,started:true};
 }
 const ids=kind==='review'?metrics(w).missed.slice(0,20):kind==='grammar'?Array.from({length:6},(_,i)=>'g'+(Number(topic)*6+i)):choose(w,kind,topic,n);
 w.run={kind,topic:topic??null,ids,order:ids.map(id=>shuffle(byId.get(id).options.map((_,i)=>i))),answers:{},index:0,at:Date.now(),end:kind==='exam'?Date.now()+n*90000:0};
 save();go('run');
}
function quiz(w){
 const r=w.run,i=r.index,q=byId.get(r.ids[i]),sheet=['sheet','lesson'].includes(r.kind);
 return `<section class="card iye-paper">
 <div class="iye-between"><b>${names(r.kind)} · ${i+1}/${r.ids.length}</b>${r.end?'<time id="iye-clock"></time>':''}</div>
 <progress max="${r.ids.length}" value="${Object.keys(r.answers).length}"></progress>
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
 if(!expired&&missing>=0){r.index=missing;go('run');msg('Önce boş soruları yanıtla.','Answer the remaining questions first.');return}
 const right=r.ids.filter((_,i)=>r.answers[i]===0).length;
 const id=uid(),now=day();
 w.attempts[id]={kind:r.kind,topic:r.topic,day:now,at:Date.now(),ids:r.ids,answers:r.answers,right};
 if(r.kind==='level')w.level=right>=17?'B2':right>=12?'B1':right>=7?'A2':'A1';
 if(r.kind==='lesson'&&right>=4){w.completed[now]=r.topic;delete w.lesson}
 if(r.kind==='lesson'&&right>=4&&Math.random()<.3)w.invite=now;
 delete w.run;record();go('result',id);
}
function result(w,id){
 const r=w.attempts[id];if(!r)return dashboard(w);
 return `<section class="card"><small>${names(r.kind)} · ${stamp(r.at)}</small><h1>${r.right} / ${r.ids.length}${r.kind==='level'?' · '+esc(w.level):''}</h1>
 ${r.kind==='lesson'?`<p>${r.right>=4?lang('Ders tamamlandı. Bir sonraki çalışma yarın.','Lesson complete. Your next lesson opens tomorrow.'):lang('Konuyu geçmek için 5 sorudan en az 4 tanesini doğru yanıtla.','Get at least 4 of 5 right to advance.')}</p>`:''}
 ${w.invite===day()?button('exam',lang('Sürpriz! 6 soru çözmeye hazır mısın?','Surprise! Ready for six questions?'),6,''):''}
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
function progress(){
 const w=data(),{stats,missed}=metrics(w);
 mount(`<section class="card"><h2>${lang('İngilizce ilerlemen','English progress')} · ${esc(w.level)}</h2>
 <p>${Object.keys(w.completed).length} ${lang('günlük ders','daily lessons')} · ${missed.length} ${lang('tekrar sorusu','questions to review')}</p>
 <p class="mut">${lang('Bir günde bir puan. İki gün üst üste çalışmazsan seri sıfırlanır. Derslerin korunur.','One point per study day. Two missed days reset your streak. Lessons stay saved.')}</p>
 ${topics.map(([name],i)=>{const {total,errors}=stats[i];return `<div class="iye-review"><div class="iye-between"><b>${name}</b><span>${total?total-errors+' / '+total:'—'}</span></div><progress value="${total-errors}" max="${total||1}"></progress>${button('topic',lang('Çalış','Practise'),i)}</div>`}).join('')}</section>`);
}
function reports(){
 reportRenderedDay=day();const w=data(),runs=Object.entries(w.attempts).sort((a,b)=>b[1].at-a[1].at);
 const period=(label,start)=>{
  const list=runs.map(([,v])=>v).filter(v=>v.day>=start&&v.day<=day());
  const correct=list.reduce((n,v)=>n+v.right,0),count=list.reduce((n,v)=>n+v.ids.length,0);
  return `<article class="note-tile"><b>${label}</b><p>${correct}/${count} ${lang('doğru','correct')}</p><small>${Object.keys(w.completed).filter(d=>d>=start&&d<=day()).length} ${lang('ders','lessons')} · ${Math.floor(insightTotals(insightData(w,day()),start,day()).focus/60)} ${lang('dk odak','min focus')}</small></article>`;
 };
 mount(`<section class="card"><h2>${lang('İngilizce raporları','English reports')}</h2><div class="iye-grid">${period(lang('Bu hafta','This week'),insightWeek(day()))}${period(lang('Bu ay','This month'),day().slice(0,7)+'-01')}${period(lang('Bu yıl','This year'),day().slice(0,4)+'-01-01')}</div></section>
 <section class="card"><h2>${lang('Sonuçlar ve çözümler','Results and review')}</h2><div class="iye-choices">${runs.map(([id,r])=>button('result',stamp(r.at)+' · '+names(r.kind)+' · '+r.right+'/'+r.ids.length,id)).join('')}</div></section>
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
 openModal('english-day',`<h2>${esc(key.split('-').reverse().join('.'))}</h2><p>${esc(w.reflections[key]?.text||'')}</p>${entries.map(x=>`<p>${taskStatus(x)==='done'?'✓ ':taskStatus(x)==='miss'?'✕ ':''}${esc(x.t)}</p>`).join('')}<button class="g" onclick="closeModal('english-day')">${lang('Kapat','Close')}</button>`);
}
function settings(){
 mount(`<section class="card"><h2>${lang('Ayarlar','Settings')}</h2><p>${lang('Profil, dil ve tema iki uygulamada ortaktır.','Both apps share your profile, language and theme.')}</p><div class="row"><button onclick="openProfile()">${lang('Profil','Profile')}</button><button class="g" onclick="IYE.switchTo(false);goTo('app','set')">${lang('Hesap ve tema','Account and theme')} ↗</button></div></section>`);
}
function route(key){
 if(!active())return false;
 if(!data().level&&key!=='home'){pg='home';home();return true}
 if(key!=='home')stage='home';
 if(key==='home')home();else if(key==='pc')progress();else if(key==='rep')reports();else if(key==='set')settings();else return false;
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
global.IYE={...pure,resetStage:()=>{stage='home'},go,suggestions,adopt,reminders,active,scope,request,switchTo,clear,beforeShell,header,launch,route,record,nav,chooseTopic,tensePicker,focusName,focusBreakdown,dateDetails};
})(globalThis,typeof module!=='undefined'?require('./english-bank.js'):globalThis.EnglishBank);
