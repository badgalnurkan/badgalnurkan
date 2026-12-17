'use strict';
// Level-aware worksheets (A1-C2), optional advanced placement items and the
// expanded Grammar Workshop. Legacy w2/ws/xf generators stay in english-bank.js.
(function(global){
const levels=['A1','A2','B1','B2','C1','C2'];
const levelIndex=Object.fromEntries(levels.map((level,i)=>[level,i]));
const topicNames=['Present Simple','Present Continuous','Past Simple','Past Continuous','Present Perfect','Future Simple','Past Perfect','Present Perfect Continuous','Future Continuous','Future Perfect','Past Perfect Continuous','Future Perfect Continuous'];
const subjects=[
 [['Ada','she',1],['Noah','he',1],['Mina','she',1],['Leo','he',1],['Ella','she',1],['Sam','he',1],['The pupils','they',0],['The children','they',0]],
 [['Lina','she',1],['Arda','he',1],['Maya','she',1],['Ali','he',1],['The students','they',0],['The volunteers','they',0],['The players','they',0]],
 [['The interns','they',0],['The teachers','they',0],['The researchers','they',0],['The editors','they',0],['The planners','they',0],['The guides','they',0]],
 [['Dr Patel','she',1],['Prof Lang','he',1],['Daniel','he',1],['Sofia','she',1],['The leads','they',0],['The reviewers','they',0],['The analysts','they',0]],
 [['Dr Okoro','she',1],['Prof Vega','he',1],['The auditors','they',0],['The trustees','they',0],['The partners','they',0],['The advisers','they',0]],
 [['Dr Novak','she',1],['Prof Adeyemi','he',1],['The assessors','they',0],['The regulators','they',0],['The committees','they',0],['The negotiators','they',0]]
];
// base|third|ing|past|past participle|object
const verbRows=[
 ['make|makes|making|made|made|a cake','read|reads|reading|read|read|a story','write|writes|writing|wrote|written|a card','clean|cleans|cleaning|cleaned|cleaned|the room','cook|cooks|cooking|cooked|cooked|dinner','play|plays|playing|played|played|a game','draw|draws|drawing|drew|drawn|a picture','open|opens|opening|opened|opened|the door','visit|visits|visiting|visited|visited|the museum','help|helps|helping|helped|helped|the teacher','carry|carries|carrying|carried|carried|the boxes','water|waters|watering|watered|watered|the plants'],
 ['plan|plans|planning|planned|planned|a trip','book|books|booking|booked|booked|the tickets','pack|packs|packing|packed|packed|the bags','send|sends|sending|sent|sent|the parcel','fix|fixes|fixing|fixed|fixed|the bicycle','organise|organises|organising|organised|organised|the picnic','check|checks|checking|checked|checked|the timetable','post|posts|posting|posted|posted|the photos','borrow|borrows|borrowing|borrowed|borrowed|the books','practise|practises|practising|practised|practised|the guitar','tidy|tidies|tidying|tidied|tidied|the desk','collect|collects|collecting|collected|collected|the rubbish'],
 ['prepare|prepares|preparing|prepared|prepared|the report','manage|manages|managing|managed|managed|the schedule','design|designs|designing|designed|designed|the poster','repair|repairs|repairing|repaired|repaired|the town hall','deliver|delivers|delivering|delivered|delivered|the workshop','research|researches|researching|researched|researched|the history','test|tests|testing|tested|tested|the method','publish|publishes|publishing|published|published|the newsletter','improve|improves|improving|improved|improved|the process','translate|translates|translating|translated|translated|the guide','record|records|recording|recorded|recorded|the interviews','survey|surveys|surveying|surveyed|surveyed|the families'],
 ['analyse|analyses|analysing|analysed|analysed|the data','evaluate|evaluates|evaluating|evaluated|evaluated|the scheme','revise|revises|revising|revised|revised|the paper','coordinate|coordinates|coordinating|coordinated|coordinated|the study','investigate|investigates|investigating|investigated|investigated|the chain','monitor|monitors|monitoring|monitored|monitored|the water','compile|compiles|compiling|compiled|compiled|the figures','draft|drafts|drafting|drafted|drafted|the brief','review|reviews|reviewing|reviewed|reviewed|the evidence','implement|implements|implementing|implemented|implemented|the procedure','assess|assesses|assessing|assessed|assessed|the impact','document|documents|documenting|documented|documented|the results'],
 ['synthesise|synthesises|synthesising|synthesised|synthesised|the evidence','scrutinise|scrutinises|scrutinising|scrutinised|scrutinised|the proposal','negotiate|negotiates|negotiating|negotiated|negotiated|the agreement','formulate|formulates|formulating|formulated|formulated|the strategy','appraise|appraises|appraising|appraised|appraised|the claims','validate|validates|validating|validated|validated|the findings','oversee|oversees|overseeing|oversaw|overseen|the programme','mitigate|mitigates|mitigating|mitigated|mitigated|the risks','consolidate|consolidates|consolidating|consolidated|consolidated|the reports','articulate|articulates|articulating|articulated|articulated|the concerns','streamline|streamlines|streamlining|streamlined|streamlined|the process','undertake|undertakes|undertaking|undertook|undertaken|the review'],
 ['adjudicate|adjudicates|adjudicating|adjudicated|adjudicated|the claim','reconcile|reconciles|reconciling|reconciled|reconciled|the accounts','dismantle|dismantles|dismantling|dismantled|dismantled|the system','orchestrate|orchestrates|orchestrating|orchestrated|orchestrated|the response','interrogate|interrogates|interrogating|interrogated|interrogated|the premises','circumvent|circumvents|circumventing|circumvented|circumvented|the rules','delineate|delineates|delineating|delineated|delineated|the limits','ratify|ratifies|ratifying|ratified|ratified|the treaty','counter|counters|countering|countered|countered|the argument','espouse|espouses|espousing|espoused|espoused|the reform','promulgate|promulgates|promulgating|promulgated|promulgated|the decree','undertake|undertakes|undertaking|undertook|undertaken|the inquiry']
];
const timeCues=[
 ['Every Monday','On weekdays','Each morning','As a rule','Usually','Every Friday','Most days','Every week'],
 ['Right now','At the moment','Look','Listen','Currently','At present','Now','This afternoon'],
 ['Yesterday','Last Friday','Two days ago','In 2023','Last summer','A week ago','Last month','Last Monday'],
 ['At noon yesterday','When I called','At eight last night','At that moment','While I was away','This time last week','During the meeting','When the lights went out'],
 ['So far','This week','Since 2021','To date','Until now','This month','Over the past month','In recent years'],
 ['Tomorrow','Next week','Soon','Tonight','Next month','In a few days','Later this week','Before long'],
 ['By last Friday','Before the meeting','By our arrival','Earlier that day','Before noon yesterday','By last month','By that evening','Before the call'],
 ['since this morning','for two hours','all morning','since Monday','for most of the day','since nine o’clock','for several weeks','all week'],
 ['At noon tomorrow','This time tomorrow','At eight next Monday','Next week at noon','Tomorrow afternoon','At six tomorrow','Next Friday at noon','At noon next Friday'],
 ['By next Friday','By the end of next month','By tomorrow evening','By then','By next June','Before the next meeting','By your arrival','By the end of the week'],
 ['for three hours','for two hours','for an hour','for six weeks','for ten minutes','for two years','for several days','for half an hour'],
 ['for a decade by next June','for five hours by noon','for a decade by next May','for months by next spring','for a year by next Friday','for years by next month','for twenty years by 2030','for weeks by next Monday']
];
// One setting per exam form; all are unique and short enough for the Word template.
const settings=['at the Arts Centre','in the main hall','at the library','in the north wing','at the sports club','in the archive','at the youth club','in the science lab','at the media room','at the box office','at the town hall','in the study room','at the tennis club','in the big hall','at the art studio','in the east room','at the day centre','in the file room','at the public park','in the studio','at the museum','in the chamber','at the tech hub','in the west room','at the old site','in the office','at the press suite','in the language lab','at the theatre','at the field site','at the observatory','at the press office','at the legal clinic','in the data centre','at the train depot','in the main office','at the trade fair','in the med library','at the sea museum','in the climate unit','at the think tank','in the pay office','at the world forum','in the east annex','at the review desk','at the embassy','at the high court','at head office','at the aid mission','in the data bureau'];
// Tenses used as distractors for each target tense, chosen to avoid likely double answers.
const vpDistractors=[
 [1,3,6,8,9,10,11],
 [0,2,5,6,9,10,11],
 [0,1,4,5,8,9,11],
 [0,1,4,5,8,9,11],
 [1,2,3,5,6,8,9,10,11],
 [2,3,4,6,7,10],
 [0,1,4,5,8,9,11],
 [0,1,2,5,6,8,9,10,11],
 [0,2,3,4,6,10],
 [0,1,2,3,4,6,10],
 [0,1,2,4,5,8,9,11],
 [0,1,2,3,4,5,6,7,8,10]
];
const timeDistractors=[
 [1,3,6,8,9,10],
 [0,2,5,6,9,10],
 [0,1,4,5,8,11],
 [0,1,4,5,8,9],
 [1,2,3,5,6,8],
 [2,3,4,6,7,10],
 [0,1,4,5,8,9],
 [0,1,2,5,6,8],
 [0,2,3,4,6,10],
 [0,1,2,3,4,6],
 [0,1,4,5,8,9],
 [0,1,2,3,4,6]
];
function verbPhrase(topic,v,sg){
 const [base,third,ing,past,pp]=v;
 switch(topic){
  case 0:return sg?third:base;
  case 1:return (sg?'is ':'are ')+ing;
  case 2:return past;
  case 3:return (sg?'was ':'were ')+ing;
  case 4:return (sg?'has ':'have ')+pp;
  case 5:return 'will '+base;
  case 6:return 'had '+pp;
  case 7:return (sg?'has ':'have ')+'been '+ing;
  case 8:return 'will be '+ing;
  case 9:return 'will have '+pp;
  case 10:return 'had been '+ing;
  default:return 'will have been '+ing;
 }
}
function verbForms(topic,v,sg){
 const [base,third,ing,past,pp,obj]=v;
 const vp=verbPhrase(topic,v,sg);
 const negs=[sg?'doesn\'t':'don\'t',sg?'isn\'t':'aren\'t','didn\'t',sg?'wasn\'t':'weren\'t',sg?'hasn\'t':'haven\'t','won\'t','hadn\'t',sg?'hasn\'t':'haven\'t','won\'t','won\'t','hadn\'t','won\'t'];
 const qauxes=[sg?'does':'do',sg?'is':'are','did',sg?'was':'were',sg?'has':'have','will','had',sg?'has':'have','will','will','had','will'];
 const qtails=[base,ing,base,ing,pp,base,pp,'been '+ing,'be '+ing,'have '+pp,'been '+ing,'have been '+ing];
 return {st:vp+' '+obj,aux:qauxes[topic],tail:qtails[topic],neg:negs[topic],qaux:qauxes[topic],qtail:qtails[topic],vp};
}
function allVerbPhrases(v,sg){
 const arr=[];
 for(let t=0;t<12;t++)arr.push(verbPhrase(t,v,sg));
 return arr;
}
function cap(s){return s[0].toUpperCase()+s.slice(1)}
function lowerFirst(s){return s[0].toLowerCase()+s.slice(1)}
function midSub(name){return /^The /.test(name)?lowerFirst(name):name}
function pick(list,n){return list[((n%list.length)+list.length)%list.length]}
function chooseOptions(correct,pool,start=0){
 if(typeof correct!=='string'||!correct||correct!==correct.trim()||correct.length>40)throw new Error('Invalid option '+JSON.stringify(correct));
 const out=[correct],seen=new Set([correct.toLowerCase()]),unique=[];
 for(const item of pool){
  if(typeof item!=='string')continue;
  const value=item.trim(),key=value.toLowerCase();
  if(!value||value.length>40||seen.has(key)||unique.some(x=>x.toLowerCase()===key))continue;
  unique.push(value);
 }
 if(unique.length<4)throw new Error('Not enough distinct options for '+correct);
 for(let i=0;i<4;i++)out.push(unique[(((start+i)%unique.length)+unique.length)%unique.length]);
 return out;
}
function helpers(lvl,topic,form,slot){
 const sub=pick(subjects[lvl],form*5+topic*3+slot*5+lvl*2);
 const [name,pron,sgFlag]=sub,sg=!!sgFlag;
 const v=verbRows[lvl][pick(Array.from({length:12},(_,i)=>i),form*5+topic*7+slot*5+lvl*3)].split('|');
 const f=verbForms(topic,v,sg),cue=pick(timeCues[topic],form*3+slot*5+topic*7+lvl*2);
 return {name,pron,sg,v,f,cue,setting:settings[form],obj:v[5]};
}
function safeCue(topic,cue){return topic===1&&/^(Look|Listen)$/.test(cue)?'right now':cue}
function timePhrase(topic,cue){
 if(topic===1&&/^(Look|Listen)$/.test(cue))return 'Right now';
 return cap(cue);
}
function statement(topic,d,vpOverride){
 const vp=vpOverride??d.f.vp,{name,setting,cue,obj}=d;
 if(topic===1&&/^(Look|Listen)$/.test(cue))return `${cue}! ${name} ${vp} ${obj} ${setting}.`;
 if(topic===7)return `${name} ${vp} ${obj} ${setting} ${cue}.`;
 if(topic===10)return `${name} ${vp} ${obj} ${setting} ${cue} before nine.`;
 if(topic===11){const [dur,dead]=cue.split(' by ');return `By ${dead}, ${midSub(name)} ${vp} ${obj} ${setting} ${dur}.`;}
 return `${cap(cue)}, ${midSub(name)} ${vp} ${obj} ${setting}.`;
}
function questionSentence(topic,d){
 const cue=safeCue(topic,d.cue);
 return `${cap(d.f.qaux)} ${midSub(d.name)} ${d.f.qtail} ${d.obj} ${d.setting} ${lowerFirst(cue)}?`;
}
function quoteVerbPhrase(topic,v,singular){
 const [base,,ing,,pp]=v;
 if(topic===0)return base;
 if(topic===1)return (singular?'am ':'are ')+ing;
 if(topic===3)return (singular?'was ':'were ')+ing;
 if(topic===4)return 'have '+pp;
 if(topic===7)return 'have been '+ing;
 return verbPhrase(topic,v,false);
}
function contextBlank(topic,d){
 const {name,setting,obj}=d;
 return [
  `Every Monday, ${midSub(name)} ___ ${obj} ${setting} before ten.`,
  `${name} ___ ${obj} ${setting} right now, so be quiet.`,
  `${name} ___ ${obj} ${setting} yesterday before noon.`,
  `${name} ___ ${obj} ${setting} at noon yesterday.`,
  `${name} ___ ${obj} ${setting} so far, and it helps.`,
  `${name} ___ ${obj} ${setting} tomorrow, I expect.`,
  `${name} ___ ${obj} ${setting} by last Friday.`,
  `${name} ___ ${obj} ${setting} since this morning.`,
  `${name} ___ ${obj} ${setting} at noon tomorrow.`,
  `${name} ___ ${obj} ${setting} by next Friday.`,
  `${name} ___ ${obj} ${setting} for three hours before nine.`,
  `${name} ___ ${obj} ${setting} for ten years by next June.`
 ][topic];
}
function contextParagraph(topic,d){
 const {name,setting,obj}=d;
 return [
  `The team meets on Monday. ${name} ___ ${obj} ${setting} every week.`,
  `The manager is busy. ${name} ___ ${obj} ${setting} right now.`,
  `The team met last week. ${name} ___ ${obj} ${setting} yesterday.`,
  `The lights went out at noon. ${name} ___ ${obj} ${setting} then.`,
  `The manager is pleased. ${name} ___ ${obj} ${setting} so far.`,
  `The team has a plan. ${name} ___ ${obj} ${setting} tomorrow.`,
  `The manager arrived at nine. ${name} ___ ${obj} ${setting} before that.`,
  `The manager needs the file. ${name} ___ ${obj} ${setting} since nine.`,
  `Tomorrow is busy. ${name} ___ ${obj} ${setting} at noon.`,
  `The project ends next Friday. ${name} ___ ${obj} ${setting} by then.`,
  `The team was tired yesterday. ${name} ___ ${obj} ${setting} for hours before that.`,
  `Next June marks ten years. ${name} ___ ${obj} ${setting} by then.`
 ][topic];
}
function backshiftByTopic(t,v,sg){
 const [base,third,ing,past,pp]=v;
 return [past,(sg?'was ':'were ')+ing,'had '+pp,'had been '+ing,'had '+pp,'would '+base,'had '+pp,'had been '+ing,'would be '+ing,'would have '+pp,'had been '+ing,'would have been '+ing][t];
}
function vpPool(topic,v,sg){
 const all=allVerbPhrases(v,sg);
 return vpDistractors[topic].map(t=>all[t]);
}
function yesNoPool(pron,v,sg){
 const list=Array.from({length:12},(_,t)=>{const f=verbForms(t,v,sg);return `${cap(f.qaux)} ${pron}`});
 return list;
}
function whPool(pron,v,sg){
 const list=Array.from({length:12},(_,t)=>{const f=verbForms(t,v,sg);return `What ${f.qaux} ${pron} ${f.qtail}`});
 return list;
}
function tagPool(pron,sg,v){
 const wrongPron=pron==='they'?'we':pron==='she'?'he':'she';
 const list=Array.from({length:12},(_,t)=>`${verbForms(t,v,sg).neg} ${pron}`);
 return list.concat([`${verbForms(0,v,sg).neg} ${wrongPron}`,`${verbForms(1,v,sg).neg} ${wrongPron}`]);
}
function shortAnswerPool(pron,v,sg,mode,f){
 const wrongPron=pron==='they'?'we':pron==='she'?'he':'she';
 const forms=Array.from({length:12},(_,t)=>verbForms(t,v,sg));
 const lead=mode==='yes'?'Yes':'No';
 const auxes=[...new Set(forms.map(x=>mode==='yes'?x.qaux:x.neg))];
 const aux=mode==='yes'?f.qaux:f.neg,opposite=mode==='yes'?f.neg:f.qaux;
 return [...new Set([`${lead}, ${pron} ${aux}.`,...auxes.map(x=>`${lead}, ${pron} ${x}.`),`${lead}, ${wrongPron} ${aux}.`,`${lead}, ${pron} ${opposite}.`])];
}
function timeBlankStem(topic,d){
 const {name,f,setting,obj}=d;
 if(topic===10)return `${name} ${f.vp} ${obj} ${setting} ___ before nine.`;
 if(topic===11)return `${name} ${f.vp} ${obj} ${setting} ___.`;
 return `___, ${midSub(name)} ${f.vp} ${obj} ${setting}.`;
}
function timeOptions(topic,d){
 const pool=[];
 for(const dt of timeDistractors[topic]){
  const cue=pick(timeCues[dt],d.form*3+dt+lvlOf(d)+Math.floor(d.slot/2));
  const phrase=timePhrase(dt,cue);
  if(!pool.includes(phrase))pool.push(phrase);
 }
 return pool;
}
function lvlOf(d){return d.lvl}
function worksheetItem(id,lvl,topic,form,slot){
 if(lvl<0||lvl>=6||topic<0||topic>=12||form<0||form>=50||slot<0||slot>=12)return;
 const d=helpers(lvl,topic,form,slot);d.form=form;d.slot=slot;d.lvl=lvl;
 if(id.startsWith('xw-')){
  const towns=['York','Leeds','Oxford','Bath','Bristol','Cardiff','Dublin','London','Cambridge','Brighton'];
  const venues=['community centre','summer school','training centre','campus','workshop'];
  d.setting=`at the ${venues[Math.floor(form/10)]} in ${towns[form%10]}`;
 }
 const {name,pron,sg,v,f,cue,setting,obj}=d;
 const level=levels[lvl],wrongPron=pron==='they'?'we':pron==='she'?'he':'she';
 const start=form*3+slot*5+topic+lvl;
 const full=statement(topic,d),blank=statement(topic,d,'___');
 let prompt,options,why;
 switch(slot){
  case 0:
   prompt='Complete: '+blank;
   options=chooseOptions(f.vp,vpPool(topic,v,sg),start);
   why='Use the '+topicNames[topic]+' with "'+cue+'".';
   break;
  case 1:
   prompt='Negative: '+full;
   options=chooseOptions(f.neg+' '+f.tail,Array.from({length:12},(_,t)=>{const x=verbForms(t,v,sg);return x.neg+' '+x.tail}),start);
   why='For the '+topicNames[topic]+', use '+f.neg+' + '+f.tail+'.';
   break;
  case 2:
   prompt='Yes/no question: '+full;
   options=chooseOptions(`${cap(f.qaux)} ${pron}`,yesNoPool(pron,v,sg),start);
   why='Put '+f.qaux+' before the subject '+pron+' for the '+topicNames[topic]+'.';
   break;
  case 3:{
   const tag=`${f.neg} ${pron}`;
   prompt='Tag: '+full.replace(/\.$/,'')+', ___?';
   options=chooseOptions(tag,tagPool(pron,sg,v),start);
   why='A positive '+topicNames[topic]+' statement takes the tag '+tag+'.';
   break;
  }
  case 4:
   prompt='Answer yes: '+questionSentence(topic,d);
   options=chooseOptions(`Yes, ${pron} ${f.qaux}.`,shortAnswerPool(pron,v,sg,'yes',f),start);
   why='Repeat the auxiliary '+f.qaux+' in an affirmative short answer.';
   break;
  case 5:
   prompt='Best form: '+contextBlank(topic,d);
   options=chooseOptions(f.vp,vpPool(topic,v,sg),start);
   why='The time context in the sentence calls for the '+topicNames[topic]+'.';
   break;
  case 6:
   prompt='Answer no: '+questionSentence(topic,d);
   options=chooseOptions(`No, ${pron} ${f.neg}.`,shortAnswerPool(pron,v,sg,'no',f),start);
   why='Use '+f.neg+' in a negative short answer with '+pron+'.';
   break;
  case 7:{
   if(topic===11){
    const [dur,dead]=cue.split(' by ');
    const pool=[];
    for(const dt of timeDistractors[topic]){
     const c=pick(timeCues[dt],form*3+dt+lvl+Math.floor(slot/2));
     const p=lowerFirst(timePhrase(dt,c));
     if(!pool.includes(p))pool.push(p);
    }
    prompt='Time phrase: By '+dead+', '+midSub(name)+' '+f.vp+' '+obj+' '+setting+' ___.';
    options=chooseOptions(dur,pool,start);
    why='The '+topicNames[topic]+' matches the deadline and duration.';
   }else{
    const correct=topic===10?cue:timePhrase(topic,cue);
    prompt='Time phrase: '+timeBlankStem(topic,d);
    const alternatives=timeOptions(topic,d);
    options=chooseOptions(correct,topic===10?alternatives.map(lowerFirst):alternatives,start);
    why='The '+topicNames[topic]+' matches "'+correct+'".';
   }
   break;
  }
  case 8:{
   const directCue=lowerFirst(safeCue(topic,cue)),quotePron=pron==='they'?'We':'I';
   const directVp=quoteVerbPhrase(topic,v,pron!=='they');
   const direct=`${quotePron} ${directVp} ${obj} ${setting} ${directCue}`;
   const current=backshiftByTopic(topic,v,sg);
   const pool=[f.vp,...Array.from({length:12},(_,t)=>backshiftByTopic(t,v,sg))];
   prompt='Report: '+name+' said, "'+direct+'."';
   options=chooseOptions(current,pool,start);
   why='Backshift the '+topicNames[topic]+' after a past reporting verb.';
   break;
  }
  case 9:
   prompt='Ask What: '+full;
   options=chooseOptions(`What ${f.qaux} ${pron} ${f.qtail}`,whPool(pron,v,sg),start);
   why='Use What + auxiliary + subject + '+f.qtail+' for the '+topicNames[topic]+'.';
   break;
  case 10:{
   prompt=`(${topicNames[topic]}) `+statement(topic,d,`${f.neg} ___`);
   options=chooseOptions(f.tail,Array.from({length:12},(_,t)=>verbForms(t,v,sg).tail),start);
   why='After '+f.neg+' in the '+topicNames[topic]+', use '+f.tail+'.';
   break;
  }
  default:
   prompt='Paragraph: '+contextParagraph(topic,d);
   options=chooseOptions(f.vp,vpPool(topic,v,sg),start);
   why='Read the whole paragraph; the '+topicNames[topic]+' fits its time frame.';
 }
 return {id,topic,name:topicNames[topic],task:slot,level,prompt,options,why,tr:'Seviye '+level+' · '+topicNames[topic],en:'Level '+level+' · '+topicNames[topic]};
}
function practiceQuestion(id){
 const m=/^(w3|xw)-(\d+)-(\d+)-(\d+)-(\d+)$/.exec(id);
 if(m)return worksheetItem(id,+m[2],+m[3],+m[4],+m[5]);
 return advancedBank.find(q=>q.id===id)||grammarBank.find(q=>q.id===id);
}
const advancedBank=[
 {id:'a0',name:'Advanced grammar',prompt:'No sooner ___ the results than the committee requested a second review.',options:['had the team published','the team had published','did the team published','the team published','had published the team'],why:'No sooner introduces a past perfect clause with subject-auxiliary inversion.'},
 {id:'a1',name:'Advanced grammar',prompt:'It is imperative that every applicant ___ the declaration before the deadline.',options:['submit','submits','submitted','will submit','to submit'],why:'Mandative adjectives such as imperative take the base form in a that-clause.'},
 {id:'a2',name:'Advanced grammar',prompt:'___ from a distance, the painting reveals details invisible up close.',options:['Viewed','Viewing','To view','Having viewed','View'],why:'The painting receives the action, so a past-participle clause is required.'},
 {id:'a3',name:'Advanced grammar',prompt:'So convincing ___ that the panel approved the proposal without further debate.',options:['was her argument','her argument was','did her argument be','her argument had been','has her argument been'],why:'Fronted so + adjective requires inversion of be and the subject.'},
 {id:'a4',name:'Advanced grammar',prompt:'The manuscript ___ by a professional editor; several awkward phrases remain.',options:['cannot have been checked','must have been checked','could have been checked','should have been checked','may have been checked'],why:'The remaining errors support a strong negative deduction about past passive completion.'},
 {id:'a5',name:'Advanced grammar',prompt:'The committee recommended ___ the proposal until independent funding was secured.',options:['postponing','to postponing','postpone','postponed','to have postponed'],why:'Recommend can take a gerund when no object is mentioned.'},
 {id:'a6',name:'Advanced grammar',prompt:'Under no circumstances ___ the data be shared with third parties.',options:['should','should not','it should','that it should','being'],why:'A fronted negative prepositional phrase triggers inversion; not would create a double negative.'},
 {id:'a7',name:'Advanced grammar',prompt:'___ the committee had underestimated the scale of the project, it nevertheless approved the revised budget.',options:['Much as','As much','Even although','Despite','Whereas'],why:'Much as introduces a concessive clause meaning although.'},
 {id:'a8',name:'Advanced grammar',prompt:'Were the funding ___ next year, the research centre would have to close two laboratories.',options:['to be withdrawn','withdrawn','withdrawing','will be withdrawn','being withdrawn'],why:'An inverted unreal future condition uses were + subject + to-infinitive.'},
 {id:'a9',name:'Advanced grammar',prompt:'___ had the report been published than critics began to question its methodology.',options:['No sooner','Hardly','Scarcely','Seldom','Rarely'],why:'No sooner is paired with than; hardly and scarcely are paired with when.'},
 {id:'a10',name:'Advanced grammar',prompt:'Had the committee consulted the residents, the plan ___ far less opposition.',options:['would have attracted','would attract','will have attracted','had attracted','attracted'],why:'An inverted past unreal conditional takes would have + past participle.'},
 {id:'a11',name:'Advanced grammar',prompt:'Little ___ that the decision would later be overturned.',options:['did she suspect','she suspected','she did suspect','suspected she','had she suspected'],why:'Fronted Little with a negative sense triggers auxiliary inversion.'},
 {id:'a12',name:'Advanced grammar',prompt:'Only when the final report was published ___ the scale of the error.',options:['did the public realise','the public realised','the public did realise','realised the public','was the public realising'],why:'Only when fronting triggers subject-auxiliary inversion in the main clause.'},
 {id:'a13',name:'Advanced grammar',prompt:'The proposal was rejected ___ the significant cost savings it promised.',options:['despite','although','even though','because','whereas'],why:'Despite takes a noun phrase; the other options need a full clause.'},
 {id:'a14',name:'Advanced grammar',prompt:'The findings, ___ have been replicated in three independent studies, are considered robust.',options:['which','that','what','whose','where'],why:'A non-defining relative clause takes which, not that.'},
 {id:'a15',name:'Advanced grammar',prompt:'The minister insisted that the report ___ before the parliamentary recess.',options:['be published','is published','will publish','published','publishing'],why:'Insist that + demand takes the mandative subjunctive be + past participle.'},
 {id:'a16',name:'Advanced grammar',prompt:'Not until the data had been verified ___ the team release its conclusions.',options:['did','that','which','when','then'],why:'A fronted negative adverbial after Not until triggers auxiliary inversion.'},
 {id:'a17',name:'Advanced grammar',prompt:'She is believed ___ in the region for over a decade before the expedition began.',options:['to have lived','to live','to be living','having lived','lived'],why:'The perfect infinitive after is believed reports an earlier completed state.'},
 {id:'a18',name:'Advanced grammar',prompt:'___ the initial setbacks, the research team completed the trial on schedule.',options:['In spite of','Although','Even though','Whereas','Because'],why:'In spite of takes a noun phrase; the other options introduce a clause.'},
 {id:'a19',name:'Advanced grammar',prompt:'It is high time the authorities ___ decisive action on the issue.',options:['took','take','will take','have taken','to take'],why:'It is high time + subject takes the past form for a present recommendation.'}
];
const workshop=[
 {
  title:['Temeller · To be, tanımlıklar, adıllar','Foundations · To be, articles and pronouns'],
  level:'A1–A2',area:['To be, articles, pronouns, determiners, quantifiers, prepositions','To be, articles, pronouns, determiners, quantifiers, prepositions'],
  summary:['Cümleyi kuran temel parçaları ve günlük kalıpları pekiştir. Özne ile be/yardımcı fiil uyumuna ve sayılabilir–sayılamaz ayrımına dikkat et.','Build the core pieces of a sentence and everyday patterns. Check subject–verb agreement and the countable–uncountable distinction.'],
  points:[['I/you/we/they ile am/are, he/she/it ile is kullanılır.','Use am/are with I/you/we/they and is with he/she/it.'],['a/an sayılabilir tekil adlarla, some/any miktar belirtmede kullanılır.','Use a/an with singular countable nouns and some/any to talk about quantity.'],['Zaman ve yer edatlarını kalıp olarak öğren: at 9, on Monday, in July.','Learn time and place prepositions as chunks: at 9, on Monday, in July.']],
  examples:[{text:'My friends are in the classroom now.',note:['Çoğul özne → are.','Plural subject → are.']},{text:'How much rice do we need?',note:['Sayılamaz ad → how much.','Uncountable noun → how much.']}],
  sources:[['British Council · English grammar reference','https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference'],['Council of Europe · CEFR Companion Volume','https://rm.coe.int/cefr-companion-volume-with-new-descriptors-2020/16809ea0d4']]
 },
 {
  title:['Used to · Since / for · Karşılaştırma','Used to · Since / for · Comparison'],
  level:'A2–B1',area:['Past habits, duration and comparison','Past habits, duration and comparison'],
  summary:['Geçmiş alışkanlıkları, süre ifadelerini ve karşılaştırma yapılarını birbirinden ayır.','Distinguish past habits, duration expressions and comparative structures.'],
  points:[['used to + yalın fiil geçmişteki alışkanlığı anlatır; be used to + -ing alışkın olmayı anlatır.','used to + base verb describes a past habit; be used to + -ing means be accustomed to.'],['since başlangıç noktası, for süre alır; present perfect ile sık kullanılır.','since marks a starting point and for marks a duration; both often pair with the present perfect.'],['Karşılaştırmada than, en üstünlükte the kullanılır; as ... as eşitliği gösterir.','Use than for comparatives, the for superlatives and as ... as for equality.']],
  examples:[{text:'She is used to getting up early.',note:['be used to + -ing','be used to + -ing']},{text:'They have lived here since 2020.',note:['since + başlangıç noktası','since + starting point']}],
  sources:[['British Council · Grammar reference','https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference'],['Cambridge Dictionary · British grammar','https://dictionary.cambridge.org/grammar/british-grammar/']]
 },
 {
  title:['Koşullar · Edilgen yapı','Conditionals · Passive voice'],
  level:'B1–B2',area:['Conditionals and passive forms','Conditionals and passive forms'],
  summary:['Gerçek, olası ve gerçek dışı koşulları zaman ve kip uyumuyla kur; edilgen yapıda alıcı özneyi öne çıkar.','Build real, possible and unreal conditions with consistent tense and modality; use passive voice to foreground the receiver of the action.'],
  points:[['If + present simple, will + base verb gerçek gelecek koşuludur.','If + present simple, will + base verb expresses a real future condition.'],['If + past simple, would + base verb gerçek dışı şimdiki/gelecek koşuldur.','If + past simple, would + base verb expresses an unreal present or future condition.'],['If + past perfect, would have + V3 geçmişte olmayan koşulu anlatır.','If + past perfect, would have + past participle describes an unreal past condition.'],['Edilgen yapı be + geçmiş ortacıdır; zaman be fiilinde görünür.','Passive voice is be + past participle; tense is carried by be.']],
  examples:[{text:'If I were you, I would seek a second opinion.',note:['Gerçek dışı öneri','Unreal advice']},{text:'The first bridge here was built in 1905.',note:['Geçmişte edilgen','Past passive']}],
  sources:[['British Council · Conditionals 1','https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/conditionals-1'],['British Council · Passives','https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/passives']]
 },
 {
  title:['Yan cümleler · Devrik yapı','Clauses · Inversion'],
  level:'B2–C1',area:['Relative clauses, reported speech and inversion','Relative clauses, reported speech and inversion'],
  summary:['Sıfat ve isim cümleciklerini doğru bağlaçla kur; olumsuz zarf başta geldiğinde yardımcı fiille özne yer değiştirir.','Link relative and noun clauses with the right connector; when a negative adverb is fronted, the auxiliary moves before the subject.'],
  points:[['who/which/that kişi ve nesneleri, whose iyelik ilişkisini, where yer bildirir.','who/which/that refer to people and things, whose shows possession and where marks place.'],['Dolaylı soruda özne + fiil sırası korunur.','Indirect questions keep statement order: subject + verb.'],['Never, rarely, only after, no sooner gibi başlangıçlar devrik yapı ister.','Fronted never, rarely, only after and no sooner require inversion.']],
  examples:[{text:'The woman whose bicycle was stolen called the police.',note:['whose + ad','whose + noun']},{text:'Never before had I seen such a spectacular view.',note:['Yardımcı fiil + özne','Auxiliary + subject']}],
  sources:[['British Council · Relative clauses','https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/relative-clauses-defining-and-non-defining'],['British Council · Reported speech','https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/reported-speech']]
 },
 {
  title:['Kipler ve yarı kipler','Modals and semi-modals'],
  level:'B1–C1',area:['Modals, deduction, obligation and preference','Modals, deduction, obligation and preference'],
  summary:['Modal fiilden sonra yalın fiil gelir; geçmişe dönük çıkarım ve pişmanlık için modal + have + V3 kullanılır.','Modals take a base verb; for past deduction and regret use modal + have + past participle.'],
  points:[['must güçlü çıkarım, can’t olumsuz çıkarım, may/might olasılık bildirir.','must expresses strong deduction, can’t negative deduction and may/might possibility.'],['should have + V3 geçmişte yapılmayan öneriyi, needn’t have + V3 gereksiz yapılmış eylemi anlatır.','should have + past participle criticises a missed past action; needn’t have + past participle marks an unnecessary past action.'],['would rather + özne + past simple geçmiş/şimdiki tercih yapısıdır.','would rather + subject + past simple expresses a preference about the present or past.']],
  examples:[{text:'You must have missed the notice.',note:['Geçmişe dair güçlü çıkarım','Strong deduction about the past']},{text:'You needn’t have brought a gift.',note:['Gereksiz yapılmış eylem','An action that was unnecessary']}],
  sources:[['British Council · Grammar reference','https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference'],['Council of Europe · Communicative competences','https://rm.coe.int/chapter-5-communicative-language-competences/1680a084c3']]
 },
 {
  title:['Edilgenlik · Ettirgenlik · Aktarım','Passive, causatives and reporting'],
  level:'B2–C1',area:['Passive, have/get something done and reported structures','Passive, have/get something done and reported structures'],
  summary:['Eylemi kimin yaptığından çok neyin olduğunu vurgula; ettirgen yapıda hizmet alan kişiyi öne çıkar; raporlama fiillerini zaman uyumuyla kullan.','Focus on what happened rather than who did it; use causatives for services arranged for someone; report claims with consistent backshift.'],
  points:[['have/get + nesne + V3 bir işi başkasına yaptırmayı anlatır.','have/get + object + past participle means arranging for something to be done.'],['make/let + nesne + yalın fiil, have + nesne + yalın fiil kullanılır.','make/let/have + object + base verb are bare-infinitive structures.'],['It is said that / is believed to have been yapıları resmi aktarımda yaygındır.','It is said that and is believed to have been are common formal reporting frames.'],['Edilgen sürekli ve tamamlanmış biçimlerde being/have been korunur.','Passive continuous and perfect forms retain being and have been.']],
  examples:[{text:'I had the mechanic check the brakes.',note:['have + kişi + yalın fiil','have + person + base verb']},{text:'The road is being repaired at the moment.',note:['Şimdiki zaman edilgen','Present continuous passive']}],
  sources:[['British Council · Passives','https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/passives'],['British Council · Reported speech','https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/reported-speech']]
 },
 {
  title:['Sıfat ve isim cümlecikleri','Relative and noun clauses'],
  level:'B2–C1',area:['Defining/non-defining relatives and noun clauses','Defining/non-defining relatives and noun clauses'],
  summary:['Cümlecikleri tanımlama, ek bilgi verme ve cümlede özne/nesne göreviyle birleştirme becerisini geliştir.','Develop the ability to combine clauses for definition, extra information and subject/object roles.'],
  points:[['Tanımlayıcı olmayan sıfat cümlecikleri virgülle ayrılır ve that ile kurulmaz.','Non-defining relative clauses take commas and do not normally use that.'],['what isim cümleciğinde “the thing that” anlamı taşır.','what in a noun clause means the thing that.'],['that ile kurulan isim cümlecikleri fiil ve sıfatların tamamlayıcısı olabilir.','that-clauses can complement verbs and adjectives.'],['Edat + which/whom yapısı resmi dilde tercih edilir.','Preposition + which/whom is preferred in formal registers.']],
  examples:[{text:'The article, which was published last week, caused debate.',note:['Tanımlayıcı olmayan cümlecik','Non-defining relative clause']},{text:'What she said surprised everyone.',note:['İsim cümleciği özne','Noun clause as subject']}],
  sources:[['British Council · Relative clauses','https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/relative-clauses-defining-and-non-defining'],['Cambridge Dictionary · British grammar','https://dictionary.cambridge.org/grammar/british-grammar/']]
 },
 {
  title:['Bağlaçlar · İleri düzey cümle yapıları','Connectors and advanced structures'],
  level:'C1–C2',area:['Cohesion, concession, inversion and nominalisation','Cohesion, concession, inversion and nominalisation'],
  summary:['Fikirler arasındaki neden, sonuç, zıtlık ve koşul ilişkilerini açık kur; devrik yapıları ve resmi adlaştırmaları yerinde kullan.','Make cause, result, contrast and condition explicit; use inversion and formal nominalisation precisely.'],
  points:[['Although/even though + cümle; despite/in spite of + ad öbeği veya -ing alır.','Although/even though take a clause; despite/in spite of take a noun phrase or -ing.'],['No sooner ... than, hardly/scarcely ... when kalıpları devrik yapıyla kullanılır.','No sooner ... than and hardly/scarcely ... when use inversion.'],['Not only ... but also ve only after yapıları vurgu için öne alınabilir.','Not only ... but also and only after can be fronted for emphasis.'],['Resmi metinlerde that-clause ve passive reporting yapıları kanıt gücünü dengeler.','In formal texts, that-clauses and passive reporting frame the strength of evidence.']],
  examples:[{text:'Despite the heavy rain, the match continued.',note:['despite + ad öbeği','despite + noun phrase']},{text:'Hardly had we sat down when the alarm rang.',note:['Devrik geçmiş zaman','Past inversion']}],
  sources:[['British Council · Grammar reference','https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference'],['Council of Europe · CEFR descriptors','https://rm.coe.int/cefr-companion-volume-with-new-descriptors-2020/16809ea0d4']]
 }
];
const grammarBank=[
 {id:'g24',name:'Modals',prompt:'You ___ have told me earlier; I could have helped.',options:['should','must','can','will','may'],why:'should have + past participle criticises a missed past action.'},
 {id:'g25',name:'Modals',prompt:'She has not eaten all day; she ___ be hungry.',options:['must','can\'t','mustn\'t','shouldn\'t','needn\'t'],why:'must expresses a strong logical deduction.'},
 {id:'g26',name:'Modals',prompt:'You ___ to show your passport at the border.',options:['have','must','should','can','may'],why:'have to expresses external obligation; the other options cannot take to here.'},
 {id:'g27',name:'Modals',prompt:'He ___ have missed the train; he arrived ten minutes early.',options:['can\'t','must','should','may','will'],why:'can\'t have + past participle expresses a negative deduction about the past.'},
 {id:'g28',name:'Modals',prompt:'I would rather you ___ smoke inside the building.',options:['didn\'t','don\'t','won\'t','haven\'t','not'],why:'would rather + subject takes a past form for a preference about the present.'},
 {id:'g29',name:'Modals',prompt:'You needn\'t ___ the whole report; a summary will do.',options:['read','to read','reading','have read','be reading'],why:'needn\'t is a modal and takes the base verb.'},
 {id:'g30',name:'Passive',prompt:'The new library ___ by the mayor next spring.',options:['will be opened','will open','is opening','opens','has opened'],why:'The library receives the action in a future passive sentence.'},
 {id:'g31',name:'Passive',prompt:'The road ___ at the moment, so use the bypass.',options:['is being repaired','is repairing','repairs','has repaired','was repairing'],why:'Present continuous passive = is/are being + past participle.'},
 {id:'g32',name:'Causatives',prompt:'She had her hair ___ before the ceremony.',options:['done','do','doing','to do','does'],why:'have + object + past participle describes a service received.'},
 {id:'g33',name:'Causatives',prompt:'The manager made the team ___ the proposal again.',options:['rewrite','to rewrite','rewriting','rewritten','rewrites'],why:'make + person + bare infinitive.'},
 {id:'g34',name:'Reporting',prompt:'The witness claimed that she ___ the car before the accident.',options:['had seen','has seen','sees','will see','is seeing'],why:'Reported past events shift to the past perfect when the earlier action is stressed.'},
 {id:'g35',name:'Reporting',prompt:'The teacher asked, “Have you read the final chapter?” She asked us whether we ___ the final chapter.',options:['had read','have read','did read','were reading','will read'],why:'A reported present perfect question backshifts to the past perfect.'},
 {id:'g36',name:'Clauses',prompt:'The article, ___ was published last week, caused a lively debate.',options:['which','that','what','whose','where'],why:'A non-defining relative clause takes which, not that.'},
 {id:'g37',name:'Clauses',prompt:'The town ___ I grew up has changed completely.',options:['where','which','that','what','when'],why:'where introduces a relative clause of place after a place noun.'},
 {id:'g38',name:'Clauses',prompt:'The researcher ___ work was cited in the report received a grant.',options:['whose','which','who','where','whom'],why:'whose + noun shows possession in a relative clause.'},
 {id:'g39',name:'Clauses',prompt:'The report was based on ___ the witnesses had said.',options:['what','that','which','whether','how'],why:'what introduces a noun clause meaning the thing that and serves as the object of on.'},
 {id:'g40',name:'Clauses',prompt:'It is widely accepted ___ regular exercise improves mood.',options:['that','what','which','whether','if'],why:'A that-clause is the extraposed subject after It is + past participle.'},
 {id:'g41',name:'Clauses',prompt:'The evidence indicates that the method ___ reliable.',options:['is','be','were','being','has'],why:'Indicate takes an ordinary indicative that-clause, not a mandative form.'},
 {id:'g42',name:'Connectors',prompt:'She spoke slowly ___ everyone could follow the instructions.',options:['so that','despite','unless','whereas','even though'],why:'so that introduces purpose.'},
 {id:'g43',name:'Connectors',prompt:'___ the traffic was heavy, we arrived on time.',options:['Even though','Despite','Because of','In spite of','Due to'],why:'Even though takes a full clause of concession.'},
 {id:'g44',name:'Connectors',prompt:'___ the heavy rain, the outdoor concert continued as planned.',options:['Despite','Although','Even though','Because','Since'],why:'Despite takes a noun phrase; the others need a clause.'},
 {id:'g45',name:'Inversion',prompt:'Not only ___ the exam, but she also won a scholarship.',options:['did she pass','she passed','she did pass','passed she','has she passed'],why:'Fronted not only triggers auxiliary inversion.'},
 {id:'g46',name:'Inversion',prompt:'Rarely ___ such a dedicated team.',options:['have I met','I have met','I met','did I met','I did meet'],why:'Fronted rarely requires subject-auxiliary inversion.'},
 {id:'g47',name:'Inversion',prompt:'Had I known about the delay, I ___ earlier.',options:['would have left','will leave','would leave','had left','left'],why:'An inverted past unreal conditional takes would have + past participle.'}
];
const api={levels,levelIndex,topicNames,practiceQuestion,advancedBank,workshop,grammarBank};
if(typeof module!=='undefined')module.exports=api;else global.IYELevels=api;
})(globalThis);
