'use strict';
// Original prompts, organized around Main Approach's tense, structure and consolidation topics.
(function(global){
const topics=[
['Present Simple','A1','V1 · he/she/it + -s','Rutinler ve genel gerçekler. He, she ve it ile fiile -s gelir.','Habits and facts. Add -s after he, she or it.','every Monday','works|is working|worked|has worked|will work',[
'On a typical weekday, Lara ___ from home.','Our school librarian usually ___ until four.','As a rule, this printer ___ best with thick paper.','My brother rarely ___ on Saturdays.','This key only ___ in the front door.','Every summer, my cousin ___ at a seaside café.']],
['Present Continuous','A1','am / is / are + V-ing','Şu anda sürmekte olan veya geçici eylemler.','Actions in progress or temporary situations.','right now','is reading|reads|read|was reading|will read',[
'Please be quiet. Mina ___ aloud right now.','Look! The teacher ___ my essay to the class.','Ali cannot answer the phone. He ___ a story to the children at the moment.','Can you hear that voice? Our guest ___ a poem now.','Everyone is listening as the judge ___ the results right now.','Why is she smiling? She ___ your message right now.']],
['Past Simple','A2','V2 · did + V1','Geçmişte bitmiş ve zamanı belli bir olay.','A finished event at a definite time in the past.','yesterday','wrote|writes|has written|will write|is writing',[
'The director ___ a letter of thanks yesterday.','In 2019, Julia ___ her first book.','Sam ___ the article two weeks ago.','Last Friday, Ali ___ a review and posted it online.','She ___ her first play when she was sixteen.','My grandfather ___ this note in 1974.']],
['Past Continuous','A2','was / were + V-ing','Geçmişte belirli bir anda sürmekte olan eylem.','An action in progress at a past moment.','when the bell rang','was studying|is studying|has studied|will study|studies',[
'Yesterday at eight she ___ in her room when the lights went out.','When I arrived last night, he ___ for his exam and did not hear me.','At this time yesterday, my classmate ___ in the library.','While Ela ___ in the kitchen yesterday, her sister was making tea.','At midnight last night, Mark ___ while we were asleep.','When the alarm went off yesterday, Ben ___ his notes.']],
['Present Perfect','B1','have / has + V3','Sonucu bugüne bağlı deneyimler ve henüz bitmemiş dönemler.','Past experience or results connected to the present.','so far','has visited|visits|is visiting|had visited|will visit',[
'So far this year, my sister ___ six museums.','This is the first time that Deniz ___ London.','Since moving here, Eda ___ us three times so far.','To date, our guide ___ more than thirty countries.','No one else in the class ___ both cities yet.','It is the second time this week that a doctor ___ the village.']],
['Future Simple','A2','will + V1','Anlık kararlar, teklifler ve gelecek hakkında tahminler.','Decisions made now, offers and predictions.','I promise','will help|helped|have helped|was helping|helps',[
'That bag looks heavy. I ___ you carry it.','I promise I ___ you tomorrow.','If you call me tonight, I ___ you revise.','I think the new plan ___ us next year.','Do not worry. We ___ you as soon as you arrive tomorrow.','I have just decided that I ___ at the shelter next weekend.']],
['Past Perfect','B1','had + V3','Geçmişteki bir noktadan daha önce tamamlanan eylem.','An action completed before another past event.','by the time','had left|has left|leaves|will leave|is leaving',[
'By the time we reached the station yesterday, the train ___.', 'When she called me last night, I realised I ___ my keys at work.','The room was empty because everyone ___ before we got there.','He could not get in yesterday because he ___ his pass at home.','I knew from the empty desk that the manager ___ earlier that day.','They discovered last night that the last ferry ___ an hour earlier.']],
['Present Perfect Continuous','B1','have / has been + V-ing','Geçmişte başlayıp şimdiye kadar süren eylemin süresini vurgular.','Emphasizes duration leading up to now.','for two hours','has been waiting|waits|had been waiting|will wait|waited',[
'She ___ since nine this morning and is still in the queue.','The bus is late. Tom ___ for forty minutes and is still at the stop.','How long has she been here? She ___ for an hour and is still here.','Our guest ___ outside since noon. Please let her in now.','The caller ___ on the line for ten minutes and is still holding.','He ___ for an answer since March and still has no news.']],
['Future Continuous','B2','will be + V-ing','Gelecekte belirli bir anda sürüyor olacak eylem.','An action in progress at a future time.','this time tomorrow','will be travelling|travelled|was travelling|has travelled|had travelled',[
'This time tomorrow, I ___ across Italy.','Do not call me at noon tomorrow. I ___ through a tunnel then.','At this time next week, they ___ by train.','At ten tomorrow, we ___ to the conference.','When you wake up tomorrow, I ___ towards the coast.','This time next Friday, our team ___ to Madrid.']],
['Future Perfect','B2','will have + V3','Gelecekte bir zamana kadar tamamlanmış olacak eylem.','Completion before a future deadline.','by next Friday','will have finished|had finished|finished|was finishing|has finished',[
'By this time tomorrow, I ___ the final chapter.','By the end of next month, we ___ our training.','By the time you arrive tomorrow, they ___ the repairs.','By next Friday, you ___ all six lessons.','By next summer, the builders ___ the new library.','By the time the bus arrives tonight, we ___ dinner.']],
['Past Perfect Continuous','B2','had been + V-ing','Geçmişteki bir ana dek devam eden sürece odaklanır.','Duration leading up to a past moment.','before the race ended','had been running|has been running|is running|will run|runs',[
'She was exhausted yesterday because she ___ for hours.','By the time the race stopped yesterday, he ___ for forty minutes.','The engine was hot when we arrived last night. It ___ all day.','Last Sunday my legs hurt because I ___ uphill for an hour.','When it broke down last week, the pump ___ continuously for a month.','Before the coach called a break yesterday, the team ___ for an hour.']],
['Future Perfect Continuous','B2','will have been + V-ing','Gelecekte bir noktaya gelindiğinde birikmiş olacak süre.','Duration accumulated by a point in the future.','for ten years by June','will have been working|had been working|was working|has been working|worked',[
'By next June, she ___ here for ten years.','By noon tomorrow, we ___ on the problem for six hours.','Next May, they ___ together for a decade.','By this time next Friday, I ___ abroad for a year.','By the end of next week, you ___ on this project for three months.','By midnight tonight, he ___ without a break for twelve hours.']]
];
const extra=[
['To be','My friends ___ in the classroom now.','are|is|am|be|being','Plural subject → are.'],
['Articles','There is ___ umbrella by the door.','an|a|many|some|two','An + vowel sound.'],
['Pronouns','That is Lara. Please give ___ the key.','her|she|hers|herself|he','give + object pronoun + noun'],
['Quantity','How ___ rice do we need?','much|many|few|a few|a little','How much + uncountable noun.'],
['Prepositions','The meeting starts ___ 9 a.m.','at|on|in|over|by the','at + exact time'],
['Going to','Look at those clouds! It is ___ rain.','going to|goes to|go to|will|going','be going to + verb'],
['Since / for','They have lived here ___ 2020.','since|for|during|until|while','since + starting point'],
['Since / for','I have known her ___ ten years.','for|since|while|from|at','for + duration'],
['Used to','When I was little, I ___ play outside every day, but I no longer do.','used to|am used to|use to|get used to|would to','used to + base verb'],
['Be used to','She is used to ___ early.','getting up|get up|got up|gets up|have got up','be used to + noun / -ing'],
['Comparison','This route is ___ than the old one.','shorter|short|shortest|as short|the shortest','comparative + than'],
['Modals','You must ___ your ID at the entrance.','show|to show|showed|showing|shows','modal + base verb'],
['Conditionals','If I were you, I ___ a second opinion.','would seek|will seek|seek|seeking|would sought','If + past, would + base verb.'],
['Conditionals','If we had left earlier, we ___ the train yesterday.','would have caught|will catch|would catch|had catch|catch','If + past perfect, would have + V3.'],
['Passive voice','The first bridge here ___ in 1905.','was built|built|has built|is building|builds','was / were + past participle'],
['Relative clauses','The woman ___ bicycle was stolen called the police.','whose|which|where|what|whom','whose + noun'],
['Reported speech','He asked me where ___.','I lived|did I live|do I live|I living|was I live','Indirect question → subject + verb.'],
['Gerund','My sister enjoys ___ photos.','taking|take|to take|took|takes','enjoy + -ing'],
['Infinitive','We decided ___ the bus.','to take|taking|took|takes|take','decide + to + base verb'],
['Connectors','___ the heavy rain, the match continued.','Despite|Although|Because|Even though|Whereas','despite + noun phrase'],
['Inversion','Never before ___ such a spectacular view.','had I seen|I have seen|I had seen|I see|I seeing','Initial negative adverb → auxiliary + subject.'],
['Question tags','You have met Alice, ___?','haven’t you|don’t you|didn’t you|aren’t you|won’t you','Present perfect → have / has in the tag.'],
['Causatives','I had the mechanic ___ the brakes.','check|checking|to check|checked|checks','have + person + base verb'],
['Polite requests','Would you mind ___ the window?','closing|close|closed|to close|closes','Would you mind + -ing?']
];
const scenes=[
['Hastane','Hospital',[
['Good morning. How can I help you?','Randevun olduğunu söyle.','I have an appointment.','I has an appointment.|I have appointment.|I having an appointment.','I have + an + appointment.','I’ve got an appointment.|I have an appointment today.'],
['What time is your appointment?','Saat on olduğunu söyle.','It is at ten.','It is on ten.|It at ten.|It is in ten.','at + time','It’s at ten.|My appointment is at ten.|It is at ten o’clock.'],
['Please take a seat.','Ne kadar bekleyeceğini sor.','How long will I have to wait?','How long I will have to wait?|How long will I has to wait?|How long will I have wait?','How long + will + subject + verb?','How long do I have to wait?|How long is the wait?']]],
['Okul','School',[
['Hi! Are you new here?','Yeni bir öğrenci olduğunu söyle.','I am a new student.','I is a new student.|I am new student.|I a new student.','I am + a + singular noun.','I’m a new student.|Yes, I am a new student.'],
['Welcome! What are you looking for?','Kütüphaneyi aradığını söyle.','I am looking for the library.','I looking for the library.|I look at the library.|I am look for the library.','be looking for + noun','I’m looking for the library.'],
['It is upstairs, next to the lab.','Ne zaman açıldığını sor.','When does it open?','When it opens?|When does it opens?|When do it open?','When + does + it + base verb?','What time does it open?|When does the library open?']]],
['Postane','Post office',[
['Hello. What would you like to do?','Bu paketi göndermek istediğini söyle.','I would like to send this parcel.','I would like send this parcel.|I like to sending this parcel.|I would sending this parcel.','would like + to + verb','I’d like to send this parcel.|I want to send this package.|I want to send this parcel.'],
['Where is it going?','Londra’ya gideceğini söyle.','It is going to London.','It going to London.|It is go to London.|It goes London.','be going to + place','It’s going to London.|To London, please.'],
['We have standard and express delivery.','Ücretini sor.','How much does it cost?','How much it costs?|How much does it costs?|How many does it cost?','How much + does + it + base verb?','How much is it?|How much will it cost?']]]
];
// Prompt each verb in a distinct context. Inflections are written explicitly for irregular verbs.
const verbs={
 start:'starts|starting|started|started',open:'opens|opening|opened|opened',take:'takes|taking|took|taken',live:'lives|living|lived|lived',
 play:'plays|playing|played|played',write:'writes|writing|wrote|written',read:'reads|reading|read|read',carry:'carries|carrying|carried|carried',
 make:'makes|making|made|made',go:'goes|going|went|gone',see:'sees|seeing|saw|seen',meet:'meets|meeting|met|met',send:'sends|sending|sent|sent',
 lose:'loses|losing|lost|lost',break:'breaks|breaking|broke|broken',teach:'teaches|teaching|taught|taught',study:'studies|studying|studied|studied',
 run:'runs|running|ran|run',work:'works|working|worked|worked',train:'trains|training|trained|trained',wait:'waits|waiting|waited|waited',
 sleep:'sleeps|sleeping|slept|slept',travel:'travels|travelling|travelled|travelled',cook:'cooks|cooking|cooked|cooked',paint:'paints|painting|painted|painted',
 finish:'finishes|finishing|finished|finished',build:'builds|building|built|built',leave:'leaves|leaving|left|left'
};
const practice=[
 ['open:The library ___ at nine every weekday.','take:Ben usually ___ the train to work.','teach:As a rule, my aunt ___ two classes on Mondays.','play:He often ___ tennis after school.'],
 ['write:Look! Emma ___ her name on the board right now.','make:At the moment our chef ___ soup.','sleep:Please whisper. The baby ___ upstairs right now.','paint:Look at Ada! She ___ a portrait right now.'],
 ['go:Last week, Marie ___ to Oxford.','meet:On 3 May 2010 he ___ his future wife.','send:Our teacher ___ us the file yesterday.','see:Last night, Mark ___ a comet.'],
 ['sleep:At this time yesterday, Sam ___ on the sofa.','cook:When I got home last night, Dad ___ dinner.','paint:At noon yesterday, she ___ the fence.','play:Ela ___ chess when the phone rang last night.'],
 ['write:So far this term, Ava ___ four essays.','see:This is the first time he ___ snow.','make:Since January, she ___ ten short films so far.','send:To date, Alex ___ over a hundred invitations.'],
 ['carry:That bag is heavy. I ___ it for you.','meet:I promise I ___ you here tomorrow.','send:I promise I ___ the results next Monday.','make:I think she ___ a fine teacher one day.'],
 ['lose:She could not board yesterday because she ___ her ticket the night before.','finish:By the time he called last night, she ___ dinner.','go:When I arrived yesterday, everyone ___ home already.','break:He was limping yesterday because he ___ his ankle a week earlier.'],
 ['study:She ___ since dawn and is still at her desk.','run:He ___ for an hour and is still on the track.','work:She ___ on that project since May and is still busy with it.','train:He ___ since seven and is still at the gym.'],
 ['sleep:At this time tomorrow, she ___ on the plane.','teach:Do not call at ten tomorrow. She ___ a class then.','play:At this time next week, we ___ in the final.','work:At eight tomorrow, I ___ at the front desk.'],
 ['read:By next Friday, I ___ all three books.','build:By next summer, we ___ ten houses.','leave:By the time you arrive tomorrow, they ___ the city.','write:By next June, we ___ twenty articles.'],
 ['wait:By the time the bus arrived last night, she ___ for an hour.','teach:When she retired in 2018, she ___ for forty years.','work:He was tired yesterday because he ___ through the night.','study:When the test began last Friday, she ___ for six months.'],
 ['study:By next May, I ___ English for five years.','live:By next June, she ___ here for a decade.','teach:By the end of next term, he ___ for thirty years.','train:By the time the race starts next month, I ___ for six months.']
];
function optionsFor(topic,verb){
 const [s,ing,past,part]=verbs[verb].split('|');
 const forms=[s,'is '+ing,past,'was '+ing,'has '+part,'will '+verb,'had '+part,'has been '+ing,'will be '+ing,'will have '+part,'had been '+ing,'will have been '+ing];
 const alternatives=[[1,2,6,9],[0,3,6,10],[0,1,4,5],[1,4,5,8],[0,1,6,9],[2,3,6,10],[0,1,4,9],[0,3,6,10],[2,3,6,10],[2,3,6,10],[0,1,7,11],[2,3,6,10]];
 return [forms[topic],...alternatives[topic].map(i=>forms[i])];
}
const bank=[];
topics.forEach(([name,level,form,tr,en,hint,choices,lines],topic)=>{
 const add=(i,prompt,options)=>bank.push({id:'t'+topic+'-'+i,topic,name,prompt,options,why:form,tr,en});
 lines.forEach((prompt,i)=>add(i,prompt,choices.split('|')));
 practice[topic].forEach((v,i)=>{const [verb,prompt]=v.split(':');add(i+6,prompt,optionsFor(topic,verb))});
});
extra.forEach(([name,prompt,choices,why],i)=>bank.push({id:'g'+i,name,prompt,options:choices.split('|'),why}));
scenes.forEach(([tr,en,turns],i)=>turns.forEach(([prompt,goal,model,wrong,why],j)=>bank.push({id:'c'+i+'-'+j,name:en,prompt:prompt+' — '+goal,options:[model,...wrong.split('|'),model.replace(/[.?]$/,model.endsWith('?')?'.':'?')],why})));
const passages=[
 ['A school moved its reading club from Friday afternoons to Monday mornings. Attendance doubled, although the membership list did not change. Many members had previously left early to catch the last bus. Which conclusion is best supported?', 'The new time made it easier to attend.|The school bought a new bus.|The club doubled its membership.|Most pupils preferred longer meetings.|The school cancelled all Friday classes.', 'The same members attended more often after the change of time.'],
 ['A museum began lending small replicas to schools. Teachers could use the objects in class even when a visit was too expensive. What was the main purpose of the loans?', 'To give more students access to the collection|To sell museum objects to schools|To replace all guided tours|To train museum employees|To reduce the number of teachers', 'Replicas let students study the collection without paying for a visit.'],
 ['In a trial, two groups read the same article. One group summarised it from memory. The other reread it. A week later, the first group recalled more details. What does the trial suggest?', 'Recalling information may improve retention.|Reading twice always harms memory.|The groups studied different articles.|The first group spent a full week reading.|Summaries make reading unnecessary.', 'Only the recall task and later scores are compared.'],
 ['To save water, the garden team collects rain in tanks. During dry weeks, they use it to water the plants. What does “it” refer to?', 'Collected rainwater|The garden team|The dry season|A plant|The garden', 'The pronoun refers to the water collected earlier.'],
 ['The town added bike lanes. ___, the number of cyclists remained almost unchanged because there was nowhere safe to park.', 'Nevertheless|Therefore|For instance|Similarly|In other words', 'The second sentence contrasts with the expected result.'],
 ['The first experiment produced inconsistent results. ___, the researchers repeated it with a larger sample.', 'Consequently|Nevertheless|In contrast|For example|Likewise', 'The second action follows from the first result.'],
 ['The course is open to all students, ___ their previous experience.', 'regardless of|although|even if|whereas|unless', 'Regardless of is followed by a noun phrase.'],
 ['Which sentence has the closest meaning to “The trip was postponed because of heavy snow”?','Heavy snow caused the trip to be delayed.|The trip began just before the snow.|The snow stopped because the trip was delayed.|The trip was cancelled permanently.|The weather improved during the trip.', 'Postpone means to delay until a later time.'],
 ['Which sentence means “Only after the meeting did I notice the mistake”?','I first noticed the mistake after the meeting.|I found the mistake before the meeting.|I missed the meeting because of a mistake.|I never noticed the mistake.|The meeting was held to correct my mistake.', 'Only after introduces a time restriction and triggers inversion.'],
 ['“Toplantıya katılabilseydim fikrimi söylerdim.” Which translation describes a missed opportunity in the past?', 'If I had been able to attend the meeting, I would have shared my opinion.|If I attend the meeting, I will share my opinion.|I shared my opinion before the meeting.|I could attend the meeting, so I spoke.|I will be able to attend the meeting tomorrow.', 'Past unreal condition → if + had + V3, would have + V3.'],
 ['Which sentence is punctuated correctly?', 'When the bell rang, we left the room.|When the bell rang we, left the room.|When, the bell rang we left the room.|When the bell rang, we left the room?|When the bell, rang we left the room.', 'A comma follows the introductory dependent clause.'],
 ['“The lab had to put off the launch.” Which expression can replace “put off” here?', 'postpone|announce|prepare|fund|repeat', 'Put off means postpone in this context.']
];
passages.forEach(([prompt,choices,why],i)=>bank.push({id:'r'+i,name:'Reading & usage',prompt,options:choices.split('|'),why}));
// IDs encode the topic, edition and position, so old downloads and paused work
// can be recreated without storing question text or loading 4,200 items at login.
const activities=[
 ['write','short stories','lab reports'],['make','paper flowers','scale models'],
 ['take','dance lessons','soil samples'],['paint','portraits','stage sets'],
 ['teach','piano lessons','physics classes'],['build','birdhouses','test circuits'],
 ['cook','meals for volunteers','meals for the crew'],['send','postcards','survey forms'],
 ['study','local birds','trade patterns'],['play','chess','violin solos'],
 ['train','young swimmers','new engineers'],['carry','boxes upstairs','supplies to camp'],
 ['run','art workshops','safety checks'],['meet','new students','research partners'],
 ['write','song lyrics','field notes'],['make','puppets','weather charts'],
 ['take','photos of the sea','water samples'],['paint','garden fences','maps of the coast'],
 ['teach','dance classes','coding workshops'],['build','wooden toys','solar ovens'],
 ['cook','fresh pasta','rice for the team'],['send','letters to friends','reminders to staff'],
 ['study','French poems','glacier movement'],['play','the drums','the flute'],
 ['train','guide dogs','rescue teams']
];
const miniObjects=['book reviews','clay bowls','music lessons','street scenes','maths classes','model ships','school lunches','parcels abroad','ancient languages','the guitar','basketball players','bags into the hall','summer camps','new clients','travel guides','paper masks','photographs of insects','theatre scenery','writing courses','wooden bridges','vegetable soup','invoices','marine life','table tennis','police dogs'];
const quickObjects=['film scripts','fruit salads','driving lessons','watercolours','evening classes','tree houses','breakfast for guests','letters to the editor','wild animals','the trumpet','junior athletes','books to class','weekend courses','local artists','news articles','costumes','photos of mountains','murals','singing lessons','sandcastles','fish for guests','posters to schools','ancient history','badminton','young horses'];
const cues=[
 ['Every Monday,','As a rule,','On most days,','Each spring,','As a habit,','Every winter,','Each weekend,','Most Fridays,','Every Tuesday,','On school days,'],
 ['Right now,','At this moment,','Look!','At present,','Listen!','As we speak,','At the moment,','See for yourself!','Watch closely!','Right this minute,'],
 ['Yesterday,','Last Friday,','Two days ago,','Last summer,','In 2019,','Last Sunday,','A week ago,','In March 2020,','Last winter,','A year ago,'],
 ['At noon yesterday,','When I called yesterday,','At six last Friday,','As I walked in yesterday,','At this time last week,','When the bell rang,','At ten yesterday,','When the lights went out,','When I looked inside,','At nine last Monday,'],
 ['So far this week,','Since May,','To date,','So far this term,','Until now,','Since last July,','Since 2020,','So far this month,','Since Monday,','So far today,'],
 ['I think that|tomorrow','I predict that|next year','I expect that|next week','I am sure that|soon','I bet that|next month','I believe that|next term','I hope that|tomorrow','I expect that|next Friday','I predict that|next spring','I am sure that|next year'],
 ['By noon yesterday,','By the time I arrived,','Before I called last night,','By last Friday,','By the end of 2019,','By then, back in 2020,','By the time we met,','By six yesterday,','By January 2018,','By that point in 2022,'],
 ['|since dawn and is still busy','|for hours without a break so far','|all morning and is still busy','|since seven and is still busy','|since May and still does so','|all day and is still busy','|since noon and is still busy','|for weeks and is still busy','|since Monday and still does so','|for months and still does so'],
 ['At noon tomorrow,','This time next week,','At six tomorrow,','At this time tomorrow,','At ten next Sunday,','At dawn tomorrow,','At five next Friday,','This time next month,','At nine tomorrow,','At four next Monday,'],
 ['By next June,','By tomorrow,','By next Friday,','By the time we meet tomorrow,','By next week,','By next month,','By next year,','By noon tomorrow,','By next summer,','By next Monday,'],
 ['By noon yesterday,|for hours','When I arrived,|since dawn','By six yesterday,|for an hour','When we met,|for years','By 2019,|for a decade','When I called,|since noon','By last May,|for months','When I arrived,|for weeks','By last July,|for years','By then, in 2020,|for months'],
 ['By noon tomorrow,|for hours','By next June,|for a year','By next week,|for a month','By six tomorrow,|for hours','By next year,|for a decade','By next May,|for years','By tomorrow,|for weeks','By next Friday,|for months','By next term,|for a year','By next July,|for years']
];
const students=['Ada','Noah','Mina','Leo','Ella','Sam','Lina','Arda','Maya','Ali'];
// New IDs are versioned so five-item worksheets saved before this release still reopen unchanged.
const sheetSize=12;
function worksheetItem(id,match){
 const [topic,form,slot]=match.slice(1).map(Number);
 if(topic>=topics.length||form>=50||slot>=sheetSize)return;
 const task=(form*7+slot*11)%16;
 const index=(form*7+task*3+topic)%25;
 const [v,obj]=activities[index],s=students[(Math.floor(form/25)*5+task+index)%10];
 const [name,,rule,tr,en]=topics[topic];
 const [third,ing,past,part]=verbs[v].split('|');
 const forms=(base,prog,preterite,pp,sg)=>[sg?'does '+base:'do '+base,(sg?'is ':'are ')+prog,'did '+base,(sg?'was ':'were ')+prog,(sg?'has ':'have ')+pp,'will '+base,'had '+pp,(sg?'has ':'have ')+'been '+prog,'will be '+prog,'will have '+pp,'had been '+prog,'will have been '+prog];
 const full=forms(v,ing,past,part,true),plural=forms(v,ing,past,part,false);
 const split=x=>[x.split(' ')[0],x.slice(x.indexOf(' ')+1)];
 const [aux,tail]=split(full[topic]),verb=optionsFor(topic,v)[0];
 const cap=x=>x[0].toUpperCase()+x.slice(1);
 const alternatives=arr=>[topic,...[1,5,8,3].map(k=>(topic+k)%12)].map(i=>arr[i]);
 const unique=(correct,other)=>[...new Set([correct,...other])].slice(0,5);
 const singularAuxiliaries=['does','is','has','did','will','had','was'];
 const pluralAuxiliaries=['do','are','have','did','will','had','were'];
 const auxSet=(x,list=singularAuxiliaries)=>unique(x,list.slice(form%5).concat(list));
 const pronoun=['Ada','Mina','Ella','Lina','Maya'].includes(s)?'she':'he';
 const negative=x=>x.replace(' ',' not ');
 const [a,b]=cues[topic][(form+task)%10].split('|');
 const context=[a,s,'___',obj,b].filter(Boolean).join(' ')+'.';

 const label=name+' / ';
 let prompt,options,why;
 switch(task){
 case 0:prompt=label+context;options=optionsFor(topic,v);break;
 case 1:prompt=label+'Make it negative. '+s+' ___ '+obj+'.';options=alternatives(full).map(negative);why='Put not after '+aux+' and keep '+tail+'.';break;
 case 2:prompt=label+'Ask a question. ___ '+s+' '+tail+' '+obj+'?';options=auxSet(aux).map(cap);why='Move '+aux+' before the subject.';break;
 case 3:prompt=label+'Change the subject. They ___ '+obj+' with '+s+'.';options=alternatives(plural).map(x=>x==='do '+v?v:x==='did '+v?past:x);break;
 case 4:prompt=label+'Choose the correct form of the verb in brackets. '+s+' ['+v+'] '+obj+'.';options=optionsFor(topic,v);break;
 case 5:prompt=label+'Add a question tag. '+s+' '+verb+' '+obj+', ___ '+pronoun+'?';options=auxSet(split(full[topic])[0]).map(x=>x==='will'?"won't":x+"n't");why='Use the negative auxiliary for '+pronoun+'.';break;
 case 6:prompt=label+'Reply briefly. '+cap(aux)+' '+s+' '+tail+' '+obj+'? Yes, '+s+' ___.';options=auxSet(aux);why='Repeat the first auxiliary in the short answer.';break;
 case 7:prompt=label+'Report a negative answer. '+s+' says the twins ___ '+obj+'.';options=alternatives(plural).map(negative);break;
 case 8:prompt=label+'Ask about '+s+'. Why ___ '+obj+'?';options=alternatives(full).map(x=>{const [u,t]=split(x);return u+' '+s+' '+t});break;
 case 9:prompt=label+'Complete the statement. '+cap(aux)+' '+s+' '+tail+' '+obj+'? '+s+' ___.';options=optionsFor(topic,v);why='Choose the verb form that completes the statement.';break;
 case 10:prompt=label+'Complete the contrast. '+s+' '+verb+' '+obj+', but the others ___.';options=auxSet(split(plural[topic])[0],pluralAuxiliaries).map(x=>x+' not');why='Match the auxiliary to the plural subject.';break;
 case 11:prompt=label+'Choose the verb after the auxiliary. '+s+' '+aux+' not ___ '+obj+'.';options=unique(tail,[third,ing,past,v,'to '+v,'has '+part]);why=aux+' not is followed by '+tail+'.';break;
 case 12:prompt=label+'Choose the question opening. ___ '+tail+' '+obj+' with '+s+'?';options=auxSet(split(plural[topic])[0],pluralAuxiliaries).map(x=>cap(x)+' they');break;
 case 13:prompt=label+'Remove the negative. '+s+' '+negative(full[topic])+' '+obj+'.';options=optionsFor(topic,v);break;
 case 14:prompt=label+'Complete the reply. Who '+verb+' '+obj+'? '+s+' ___.';options=auxSet(aux);why='Use the first auxiliary, or do-support for a simple tense.';break;
 case 15:prompt=label+'The subject is singular. Only one of '+s+"'s friends ___ "+obj+'.';options=optionsFor(topic,v);break;
 }
 return {id,topic,name,task,prompt,options,why:why||name+' · '+rule,tr,en};
}
function practiceQuestion(id){
 const levels=typeof module!=='undefined'?require('./english-levels.js'):global.IYELevels;
 if(levels&&(/^(w3|xw)-/.test(id)||/^a\d+$/.test(id)||/^g(2[4-9]|3\d|4[0-7])$/.test(id))){const q=levels.practiceQuestion(id);if(q)return q}
 const item=/^w2-(\d+)-(\d+)-(\d+)$/.exec(id);
 if(item)return worksheetItem(id,item);
 const match=/^(ws|xf|xfm|xfs)(\d+)-(\d+)-(\d+)$/.exec(id);
 if(!match)return;
 const [,type,t,f,p]=match,topic=+t,form=+f,slot=+p,exam=type!=='ws';
 if(topic>=12||form>=50||slot>=(exam?2:5))return;
 const cue=(form+slot*3+topic)%10;
 const index=(Math.floor(form/10)*5+slot+cue*7+topic*3)%activities.length;
 const [verb,sheetObject,examObject]=activities[index],subject=students[(index+cue+slot*2)%10];
 const [before,after]=cues[topic][cue].split('|');
 const stem=[before,subject,'___',exam?examObject:sheetObject,after].filter(Boolean).join(' ')+'.';
 const prompt=exam?topics[topic][0]+' / '+stem:stem;
 if(type==='xfm'||type==='xfs'){
  const object=(type==='xfm'?miniObjects:quickObjects)[index];
  const text=[before,subject,'___',object,after].filter(Boolean).join(' ')+'.';
  return {id,topic,name:'Grammar',prompt:topics[topic][0]+' / '+text,options:optionsFor(topic,verb),why:topics[topic][2],tr:topics[topic][3],en:topics[topic][4]};
 }
 const [name,,why,tr,en]=topics[topic];
 return {id,topic,name:exam?'Grammar':name,prompt,options:optionsFor(topic,verb),why:name+' · '+why,tr,en};
}
const api={topics,scenes,bank,practiceQuestion,sheetSize};
if(typeof module!=='undefined')module.exports=api;else global.EnglishBank=api;
})(globalThis);
