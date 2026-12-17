'use strict';
(function(global){
const source=typeof module!=='undefined'?require('./english-bank.js'):global.EnglishBank;
const levels=typeof module!=='undefined'?require('./english-levels.js'):global.IYELevels;
const {topics,scenes,bank}=source;
// Five items per band. Keep the initial IDs fixed when resuming an older test.
const placement=['g0','g1','t0-6','t1-6','g4','t2-6','t3-6','t5-6','g8','g18','t4-6','t6-6','g12','t7-6','g14','t8-6','t9-6','t10-6','t11-6','g20'];
const bridge={
 't8-6':['At this time tomorrow, I ___ on a train.','will be sitting|sat|am sat','will be + verb-ing'],
 't9-6':['By next Friday, I ___ all the chapters.','will have finished|finished yesterday|was finishing','will have + past participle'],
 't10-6':['She was tired because she ___ for three hours before lunch yesterday.','had been running|will run|is running','had been + verb-ing'],
 't11-6':['By June, I ___ here for two years and will still be working here.','will have been working|was working|had worked','will have been + verb-ing'],
 g20:['Never before ___ such a large bird.','had I seen|I had seen|I did saw','Never before + auxiliary + subject + verb']
};
const followUpBank=[];
for(const [id,[prompt,choices,why]] of Object.entries(bridge)){
 const {topic,name}=bank.find(q=>q.id===id);
 followUpBank.push({id:'b'+id,topic,name,prompt,options:choices.split('|'),why});
}
function followUp(run){
 if(run.kind!=='level'||run.baseCount)return [];
 return run.ids.filter((id,i)=>Object.hasOwn(bridge,id)&&run.answers[i]!==0).map(id=>'b'+id);
}
function advanced(run){
 if(run.kind!=='level'||run.advancedCount)return [];
 const baseCount=run.baseCount||run.ids.length;
 if(baseCount<20)return [];
 const baseCorrect=run.ids.slice(0,baseCount).filter((_,i)=>run.answers[i]===0).length;
 return baseCorrect>=17?['a0','a1','a2','a3','a4','a5','a6','a7','a8','a9']:[];
}
function level(run){
 const count=run.baseCount||run.ids.length;
 const correct=run.ids.slice(0,count).filter((_,i)=>run.answers[i]===0).length;
 if(run.advancedCount){
  const start=run.ids.length-run.advancedCount;
  const advancedCorrect=run.ids.slice(start).filter((_,i)=>run.answers[start+i]===0).length;
  return advancedCorrect>=8?'C2':advancedCorrect>=5?'C1':'B2';
 }
 const partial=run.ids.slice(count).filter((_,i)=>run.answers[count+i]===0).length;
 const score=correct+partial/2;
 return correct>=17?'B2':score>=12?'B1':score>=7?'A2':'A1';
}
function worksheetFields(run){
 const fields=[topics[run.topic][0]];
 run.ids.forEach((id,i)=>{
  const q=source.practiceQuestion(id)||(levels&&levels.practiceQuestion?levels.practiceQuestion(id):null)||bank.find(q=>q.id===id);
  fields.push(q.prompt,...run.order[i].map(j=>q.options[j]));

 });
 return fields;
}
const days=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000);
function insights(log,now,goal=7){
 const keys=Object.keys(log).filter(d=>log[d]&&d<=now&&Number.isFinite(Date.parse(d))).sort();
 const runs=[];
 keys.forEach((d,i)=>{if(!i||days(keys[i-1],d)>2)runs.push(0);runs[runs.length-1]++});
 const live=keys.length>0&&days(keys.at(-1),now)<=2;
 const current=live?runs.at(-1):0,window=keys.length?Math.min(30,days(keys[0],now)+1):0;
 const active=keys.filter(d=>days(d,now)<30).length;
 return {active,window,absent:Math.max(0,window-active-(log[now]?0:1)),current,best:runs.reduce((a,b)=>Math.max(a,b),0),
  lost:runs.length-Number(live),reached:runs.filter(n=>n>=goal).length,goal};
}
function instant([d,name],time){
 const clock=time||(name==='YDT'?'15:45':name.startsWith('e-')?'13:45':'10:15');
 return Date.parse(d+'T'+clock+':00+03:00');
}
function remaining(at,now){
 const seconds=Math.max(0,Math.ceil((at-now)/1000));
 return [Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60];
}
function unknowns(w){
 const cards=new Map();
 function add(id,at){
  if(!id)return;
  const before=cards.get(id);
  cards.set(id,{id,at:Math.max(at,before?.at||0),count:(before?.count||0)+1});
 }
 for(const r of Object.values(w.attempts))r.ids.forEach((id,i)=>{if(r.answers[i]===-1||!Number.isInteger(r.answers[i]))add(id,r.at)});
 for(const [date,x] of Object.entries(w.daily))if(x.choice===-1)add(x.id,Date.parse(date));
 for(const x of Object.values(w.dialogues))if(x.status==='unknown')add(x.id,x.at);
 return [...cards.values()].sort((a,b)=>b.count-a.count||b.at-a.at);
}
// Append only. Historical dialogues reference these positions.
const places=[
 ['Kafe','Café','What can I get you?','Çay iste.','I would like a cup of tea.','A cup of tea, please.','Would you like milk?','Süt istemediğini söyle.','No milk, please.','No, thank you.','For here or to go?','Burada içeceğini söyle.','For here, please.','I will have it here.'],
 ['Tren istasyonu','Station','Where are you going?','Oxford’a gittiğini söyle.','I am going to Oxford.','To Oxford, please.','Single or return?','Gidiş dönüş bileti iste.','A return ticket, please.','I would like a return ticket.','Any questions?','Peronu sor.','Which platform is it?','Which platform does it leave from?'],
 ['Kütüphane','Library','Can I help you?','Bir kitap ödünç almak istediğini söyle.','I would like to borrow a book.','Can I borrow a book?','Do you have a library card?','Kartının olduğunu söyle.','Yes, I do.','Yes, I have a library card.','Here is your book.','Teslim tarihini sor.','When is it due?','When should I return it?'],
 ['Market','Supermarket','What are you looking for?','Elma aradığını söyle.','I am looking for apples.','Where are the apples?','How many would you like?','Dört tane iste.','Four, please.','I would like four.','Would you like a bag?','Çantan olduğunu söyle.','I have my own bag.','No, I have a bag.'],
 ['Otel','Hotel','Welcome. How can I help?','Rezervasyonun olduğunu söyle.','I have a reservation.','I have a booking.','How long are you staying?','İki geceliğine kalacağını söyle.','For two nights.','I am staying for two nights.','Here is your key.','Kahvaltı saatini sor.','What time is breakfast?','When is breakfast?'],
 ['Müze','Museum','How many tickets do you need?','İki bilet iste.','Two tickets, please.','I need two tickets.','Are you a student?','Öğrenci olduğunu söyle.','Yes, I am.','I am a student.','Enjoy your visit!','Fotoğraf çekme izni iste.','Can I take photos?','May I take pictures?'],
 ['Restoran','Restaurant','A table for how many?','Üç kişilik masa iste.','A table for three, please.','Three, please.','What would you like to drink?','Su iste.','Water, please.','I would like some water.','Anything else?','Hesabı iste.','Could I have the bill, please?','The bill, please.'],
 ['Otobüs durağı','Bus stop','Are you waiting for the bus?','Otobüs beklediğini söyle.','Yes, I am.','I am waiting for the bus.','Where do you need to go?','Şehir merkezine gitmen gerekiyor.','I need to go to the city centre.','To the city centre.','You need the number five.','Saatini sor.','When does it arrive?','What time does it come?'],
 ['Spor salonu','Gym','Are you a member?','Henüz üye olmadığını söyle.','Not yet.','No, I am not.','Would you like to join?','Katılmak istediğini söyle.','Yes, I would.','I would like to join.','Do you have any questions?','Aylık ücreti sor.','How much is it per month?','What is the monthly fee?'],
 ['Sinema','Cinema','Which show would you like?','Saat yedi seansını iste.','The seven o’clock show, please.','The show at seven, please.','Where would you like to sit?','Arkada oturmak istediğini söyle.','At the back, please.','I would like to sit at the back.','How would you like to pay?','Kart ile ödeme yapacağını söyle.','By card, please.','I will pay by card.'],
 ['Fırın','Bakery','What would you like?','Bir ekmek iste.','A loaf of bread, please.','I would like a loaf of bread.','Would you like it sliced?','Dilimlenmesini kabul et.','Yes, please.','Yes, thank you.','Anything else today?','Başka bir şey istemediğini söyle.','That is all, thank you.','No, thank you.']
];
places.forEach(([tr,en,...lines])=>{
 const index=scenes.length,turns=[];
 for(let i=0;i<lines.length;i+=4){
  const [prompt,goal,model,alt]=lines.slice(i,i+4);
  const why=model.endsWith('?')?'Question · ?':'Statement · .';
  const id='c'+index+'-'+turns.length;
  turns.push([prompt,goal,model,'',why,alt]);
  bank.push({id,prompt:prompt+' — '+goal,name:en,options:[model],why});
 }
 scenes.push([tr,en,turns]);
});
function sceneFor(date){return ((days('2026-12-20',date)%scenes.length)+scenes.length)%scenes.length}
const api={followUpBank,placement,followUp,advanced,level,worksheetFields,insights,instant,remaining,unknowns,sceneFor};
if(typeof module!=='undefined')module.exports=api;else global.IYEStudy=api;
})(globalThis);
