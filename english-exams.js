'use strict';
(function(global){
const dates=[
 ['2026-12-19','e-YDS 2026/12'],
 ['2027-01-16','e-YDS 1'],['2027-01-30','e-TEP 1'],['2027-02-06','e-YDS 2'],['2027-02-28','YÖKDİL 1'],
 ['2027-03-28','YDS 1'],['2027-04-03','e-TEP 2'],['2027-04-24','e-YDS 4'],
 ['2027-05-29','e-YÖKDİL · Sosyal'],['2027-05-30','e-YÖKDİL · Sağlık'],['2027-06-05','e-YÖKDİL · Fen'],
 ['2027-06-20','YDT'],['2027-06-26','e-YDS 6'],['2027-07-17','e-TEP 3'],['2027-07-25','YÖKDİL 2'],
 ['2027-08-21','e-YDS 9'],['2027-09-25','e-YDS 10'],['2027-10-16','e-YDS 11'],['2027-11-13','e-TEP 4'],['2027-11-21','YDS 2'],['2027-12-18','e-YDS 12']
];
const targets=['YDT','YDS','YÖKDİL'];
const minutes=(target,n)=>n*(target==='YDT'?1.5:2.25);
function score(r){
 const total=r.ids.length,right=r.ids.filter((_,i)=>r.answers[i]===0).length;
 const blank=r.ids.filter((_,i)=>!Number.isInteger(r.answers[i])||r.answers[i]===-1).length,wrong=total-right-blank;
 return {right,wrong,blank,net:r.target==='YDT'?right-wrong/4:right,points:r.target==='YDT'?null:100*right/total};
}
// Dedicated exam stems. Keys stay stable for saved booklets.
const bank=[];
function group(code,name,lines){
 lines.trim().split('\n').forEach((line,i)=>{
  const [prompt,choices,why,topic]=line.split('~');
  bank.push({id:'x'+code+i,name,prompt,options:choices.split('|'),why,...(topic?{topic:+topic}:{})});
 });
}
group('v','Vocabulary',`
Researchers replicated the trial to ___ that its results were reliable.~verify|conceal|disrupt|weaken|postpone~Verify means check the truth of a claim.
The island has no permanent residents. Only a few scientists stay there ___.~temporarily|permanently|indefinitely|constantly|continuously~A short stay is temporary.
New insulation could ___ heat loss and lower heating bills.~reduce|magnify|trigger|sustain|accelerate~Lower bills suggest a decrease in heat loss.
The two accounts are ___ because one places the event in May and the other in July of the same year.~inconsistent|identical|interchangeable|equivalent|unanimous~Two incompatible dates contradict each other.
The ruins are extremely ___, so even gentle pressure can damage them.~fragile|durable|sturdy|resilient|rigidly built~Fragile objects break easily.
A shortage of qualified staff remains a major ___ to expansion.~obstacle|incentive|benefit|contribution|invitation~A shortage hinders expansion.
The policy will be ___ in stages rather than all at once.~implemented|imagined|neglected|overlooked|disregarded~Implement a policy means put it into practice.
The historian used letters to ___ what daily life was like a century ago.~reconstruct|postpone|withdraw|enforce|install~Evidence lets us rebuild a picture of the past.
Only members can ___ the digital archive with a valid password.~access|accompany|persuade|obey|depart~Access means obtain entry to a resource.
Rainfall is scarce and the soil is ___ too dry for most crops.~consequently|nevertheless|conversely|instead|otherwise~The lack of rain causes the dryness.
As the fog lifted, the outline of the opposite shore became clearly ___.~visible|invisible|inaudible|edible|portable~The shore can now be seen.
The agency relies ___ donations to fund its work.~on|at|by|into|against~The verb rely takes on.
The new museum aims to raise awareness ___ local traditions.~of|into|forwards|beside|amongst~Awareness of something.
Despite the delay, the team managed to ___ the deadline.~meet|occupy|deliver|bring|join~Meet a deadline means finish on time.
The committee put ___ the decision until more evidence was available.~off|through|out|up with|away from~Put off means postpone.
After ten years of research, her efforts finally paid ___.~off|towards|across|forwards|onto~Pay off means yield good results.
A lack of transport accounts ___ most absences in this district.~for|to|up|through|with~Account for means explain.
The glacier is retreating at an alarming ___ of ten metres per year.~rate|weight|volume|depth|altitude~Distance per unit of time is a rate.
The two species look alike but differ considerably ___ their feeding habits.~in|by means|towards|among|at~Differ in a particular respect.
The new route is a practical alternative ___ the crowded main road.~to|at|by|into|through~An alternative to something.
`);
group('t','Grammar',`
Every spring, a local observer ___ the number of birds nesting here.~records|record|is recorded|recording|has been recorded~Every spring describes a regular action by a singular group.~0
Listen! Someone ___ the piano in the hall right now.~is playing|plays every day|played|has been played|was playing~Right now indicates an ongoing action.~1
In 1984, the team ___ its first field survey.~conducted|has conducted|conducts|is conducting|will conduct~The year is a finished past period.~2
At noon yesterday, I ___ through the market when my phone rang.~was walking|have walked|am walking|will walk|had been walked~A past event interrupted a longer action.~3
This is the most detailed map I ___ so far.~have seen|see|am seeing|was seeing|will see~So far links experience to now.~4
I think that prices ___ next winter if supplies remain limited.~will rise|rose|have risen|were rising|had risen~The prediction concerns a future winter.~5
By the time the rescue team reached the cabin last night, the hikers ___ already ___.~had / left|have / left|are / leaving|will / leave|do / leave~Use past perfect for the earlier event.~6
His hands are covered in clay because he ___ pots all morning and is still at work.~has been making|will make|made tomorrow|had made|was made~An ongoing activity has a present result.~7
At this time tomorrow we ___ over the Alps on our way to Rome.~will be flying|were flying|have flown|had flown|fly yesterday~An action in progress at a specific future time.~8
By the end of next month, the team ___ all twelve interviews.~will have completed|had completed|was completing|has completed yesterday|completed~Completion before a future deadline.~9
Before the storm interrupted them yesterday, the crew ___ continuously for six hours.~had been filming|is filming|has been filming|will film|has filmed~Duration up to a past interruption.~10
By next June, she ___ here continuously for a decade, and she intends to stay.~will have been teaching|has taught|was teaching|had taught|taught~Measure duration up to a future point.~11
The samples ___ at a constant temperature until the team analysed them.~were kept|kept|will keep|are keeping|have kept~The samples receive the action in the past.
The researcher ___ article won the prize teaches here.~whose|which|where|whom|what~Whose shows possession.
Only when the water receded ___ the extent of the damage.~did we realise|we realised|we did realise|had we realise|we have realised~Fronted only when requires subject–auxiliary inversion.
If the driver had noticed the sign, she ___ the wrong turn yesterday.~would not have taken|will not take|does not take|would not taking|has not taken~An unreal past condition takes would have plus a participle.
The students look forward to ___ abroad next year.~studying|study|have study|studied|be study~To is a preposition in look forward to.
The results suggest that neither method ___ completely reliable.~is|be|being|have been|are being made~Neither with a singular noun takes is.
The sooner you start, ___ time you will have to revise.~the more|the most|more than|as much|most of~Paired comparatives express a relationship.
Please tell me ___ the last train leaves.~what time|what time does|that when|which time does|at what does~An indirect question uses statement order.
`);
group('l','Cohesion',`
___ the journey was long, the children stayed cheerful.~Although|Because of|In spite of|Despite|During~A contrast followed by a full clause.
The soil was so dry ___ the seeds failed to germinate.~that|as|unless|though|than~Use so + adjective + that for a result.
The library extended its opening hours ___ students could study after work.~so that|despite|unless|even though|whereas~A purpose clause needs so that.
___ reliable records, it is impossible to estimate population growth. The missing records are essential.~Without|Despite having|Thanks to|As long as|Unless~The missing evidence prevents the estimate.
The road will stay closed ___ repairs are complete.~until|during|despite|because of|whereas~Until introduces the point when the closure ends.
The samples varied in size, ___ their chemical composition was identical.~but|because|so|therefore|unless~Different sizes contrast with identical composition.
The device works whenever it has power, but it cannot function ___ it is connected to a power supply.~unless|as soon as|because|even when|although~The supply is a necessary condition.
___ being inexpensive, the material is easy to recycle. Both features appeal to manufacturers.~Besides|Instead of|In contrast to|Rather than|Far from~Besides adds a second benefit.
Local demand has fallen. ___, two shops have closed as a direct result.~Consequently|Nevertheless|In comparison|Conversely|Likewise~The second sentence gives a consequence.
Some species migrate in winter, ___ others remain in the same place all year.~whereas|so that|as soon as|in case|provided that~Whereas contrasts different behaviours.
The guide carried a spare map ___ the battery failed.~in case|even though|because of|instead of|during~A precaution is taken in case something happens.
We cannot draw firm conclusions ___ the sample is too small.~because|unless|despite|whereas|so that~The clause explains the reason for uncertainty.
`);
group('m','Meaning',`
Which means “No other route is as short as this one”?~This is the shortest route.|All routes are equally short.|This is the longest route.|Only one route is shorter.|This route is longer than most.~No other route is as short implies the superlative.
Which means “She need not have booked a seat”?~She booked a seat unnecessarily.|She forgot to reserve a seat.|She could not get a seat.|She had to book in advance.|She decided against booking.~Need not have implies the action happened.
Which means “The city is unlikely to approve the plan”?~Approval is improbable.|The plan has been approved.|Approval is guaranteed.|The city has already refused.|The vote was cancelled.~Unlikely expresses low probability, not certainty.
Which means “The lecture was called off owing to illness”?~Illness caused the cancellation.|The lecture was about illness.|The speaker fell ill afterwards.|The lecture began early.|Illness was ruled out.~Call off means cancel and owing to introduces a reason.
Which means “I have not seen Eva since May”?~I last saw Eva in May.|I first saw Eva after May.|I see Eva every May.|I will meet Eva next May.|I saw Eva again in June.~Since marks the start of the interval.
Which means “Few people understood the graph”?~Not many people understood it.|Nobody saw the graph.|Nearly everyone understood it.|Everyone made the graph.|Most people could explain it.~Few means a small number.
Which means “The door must have been locked”?~The speaker is convinced it was locked.|The door is never locked.|Someone should lock it tomorrow.|The speaker is certain it was open.|The lock needs replacing.~Must have expresses a strong deduction about the past.
Which means “Hana would rather walk than drive”?~Hana prefers walking to driving.|Hana is unable to drive.|Hana dislikes walking.|Hana drives everywhere.|Hana has stopped walking.~Would rather compares preferences.
“Çalışma henüz tamamlanmadı.”~The study has not been completed yet.|The study was completed early.|The study has just begun again.|The study will never end.|The study has already ended.~Henüz with a negative corresponds to not yet.
“Biletler beklediğimizden daha pahalıydı.”~Tickets were more expensive than we expected.|Tickets cost less than we expected.|Tickets were as expensive as expected.|We expected higher prices next year.|We had not expected any tickets.~Keep the past tense and direction of the comparison.
“Veriler yayımlanmadan önce kontrol edildi.”~The data were checked before publication.|The data were checked after publication.|The data were published without checks.|The data will be checked later.|The data were never published or checked.~Önce places the check before publication.
“Sadece üyeler bu odayı kullanabilir.”~Only members may use this room.|Members must leave this room.|Anybody can use this room.|Members can use only this room.|Members cannot use this room.~Only modifies the people, not the room.
“The river used to freeze every winter.”~Nehir eskiden her kış donardı.|Nehir bu kış donacak.|Nehir ilk kez dondu.|Nehir artık her kış donuyor.|Nehir hiç donmazdı.~Used to marks a past habit.
“The earlier we leave, the less traffic we will encounter.”~Ne kadar erken çıkarsak o kadar az trafikle karşılaşacağız.|Erken çıkarsak trafik artacak.|Trafik yüzünden geç çıktık.|Geç çıktıkça trafik azalıyor.|Trafik olmasa da geç çıkacağız.~Earlier departure is paired with less traffic.
“The experiment was repeated twice to confirm the findings.”~Bulguları doğrulamak için deney iki kez tekrarlandı.|Deney tekrarlandığı için bulgular değişti.|Bulgular iki kez reddedildi.|Deney doğrulanmadan sona erdi.|Deneyin tekrarlanması yasaklandı.~To confirm expresses purpose.
“The new law applies only to large firms.”~Yeni yasa yalnızca büyük şirketler için geçerli.|Tüm firmalar yeni yasaya karşı.|Yeni yasa küçük şirketleri kapsıyor.|Büyük şirketler yasayı değiştirdi.|Yasa henüz yürürlükte değil.~Only limits the scope of the law.
`);
group('d','Dialogue',`
A guest asks for directions to the museum. Which reply is most helpful?~Turn left at the lights and walk two blocks.|I have already seen the exhibition.|Yes, admission is free.|It was painted in 1890.|It closes early on Sundays.~Directions should describe a route.
A classmate offers to proofread your essay. Accept politely.~That would be very helpful, thank you.|Please do not read it.|I can manage without any help.|No, thanks anyway.|I have decided to throw it away.~Accept the offer and express appreciation.
You did not hear the last instruction. Ask for repetition.~Could you say that last part again?|Have you finished the task?|May I leave early?|Why did you choose this topic?|Did you enjoy the last lesson?~Again signals repetition.
You want to return a faulty lamp. What do you say at the counter?~It will not switch on. Could I get a refund?|Could you tell me the price of a new table?|I need a brighter room.|Can I pay for this lamp now?|I collect antique lamps.~Mention the problem and the requested remedy.
You cannot attend a meeting. Suggest another time.~Could we meet on Thursday instead?|I will be there as agreed.|How was the meeting?|Who attended last week?|What time is it now?~Instead proposes an alternative.
A visitor asks whether photography is permitted. Reply with a restriction.~Only if you turn off the flash.|The pictures were beautiful.|I forgot my camera.|My brother studies photography.|The exhibition ends tomorrow.~Only if introduces a condition.
`);
group('r','Reading',`
Two streets planted identical trees. One watered them twice a week and the other daily. After a month both groups had grown equally. What can we conclude?~Daily watering showed no growth advantage in this trial.|Trees need no water.|Daily watering stopped growth.|The streets used different species.|Tree growth was not measured.~The groups grew equally in the measured period.
A library removed overdue fines. More books came back, yet the number borrowed stayed constant. What changed?~Returns increased.|Loans increased.|The collection shrank.|Borrowing doubled.|Books were lost more often.~Separate the return rate from the number of loans.
Students chose between a printed text and a digital version. Those choosing print scored higher. Why is a causal claim risky?~The groups selected their own format.|All students read both texts.|There was no test.|The scores were identical.|Only digital copies were available.~Self-selection can affect the comparison.
Researchers found fossil shells on a high plateau. The species once lived only in shallow seas. What is suggested?~The region was once underwater.|The species still lives there.|The plateau has never changed.|The shells formed in desert sand.|The plateau is now an ocean.~The old habitat explains the shells.
A factory reused cooling water. Output remained stable while fresh water use fell by half. Which claim is supported?~Less fresh water was needed per unit produced.|Production halved.|The factory doubled output.|No water was used.|Cooling was abandoned.~The same output required half as much fresh water.
A village installed brighter lighting to make walking easier. Residents later reported fewer stars visible at night. What was an unintended effect?~It became harder to see the night sky.|Walking became impossible.|The population declined.|The stars moved away.|Residents used fewer lights.~Compare the aim with the later observation.
In a collection of diaries, wealthy writers are overrepresented because their families could afford safe storage. What limits its use?~It may not reflect poorer groups equally.|None of the diaries survived.|All authors were anonymous.|Every group was equally represented.|All entries were copied recently.~Preservation favoured wealthier families.
A train now stops at fewer stations. End-to-end journeys are faster, but some passengers must travel farther to board. Who may benefit least?~People living near a discontinued stop.|Travellers between the two endpoints.|Passengers already at the terminal.|Those needing a quicker direct trip.|People who never use transport.~Reaching the train is harder where stops were removed.
When volunteers labelled photographs, they often disagreed on cloudy images. The team introduced a separate uncertain category. Why?~To avoid forcing doubtful choices.|To reduce the number of volunteers to zero.|To photograph more clouds.|To prevent volunteers from seeing images.|To eliminate all categories.~Uncertain gives a choice when evidence is poor.
A writer revised the ending after readers found it confusing, but retained the opening. What stayed the same?~The beginning.|The ending.|All the chapters.|The final paragraph alone.|The readers' reactions.~Retained means kept.
A survey about internet access was available only online. Which people were most likely underrepresented?~Those without a reliable connection.|Those who spend all day online.|The people who designed the website.|Those who use multiple devices.|Frequent online shoppers.~Recruitment required the resource being studied.
A family farm tested a new crop on a small plot before replacing existing crops. What does this suggest?~The farmers wanted to limit risk.|They had abandoned all farming.|The new crop had already failed.|There was no room for a trial.|All fields were converted at once.~A small trial limits potential losses.
A translation tool handled short notices well but failed to convey humour in stories. What does this illustrate?~Performance varied with the task.|It worked equally well on every genre.|The tool only translated poems.|It never translated short texts.|Readers disliked all notices.~Short notices and humour had different outcomes.
A town introduced free buses for a month. Ridership rose but most new passengers had previously walked. Why might car traffic remain unchanged?~Few drivers switched to buses.|The buses charged higher fares.|Everyone began driving.|The town banned walking.|The buses stopped running.~New riders largely came from walking.
In the study, the number of recorded butterflies rose after observers doubled their field hours. What else might explain the increase?~More observation time could raise counts.|All butterflies changed colour.|Field hours were reduced.|Observation stopped entirely.|The species became extinct.~Effort can change detected counts.
Most of the samples were intact after shipping. A few, however, had cracked. What does “however” signal?~An exception to the general pattern.|An exact repetition.|A chronological sequence.|A definition of shipping.|A list of benefits.~The damaged samples contrast with the majority.
A clinic tested a reminder service at one location. Attendance improved there. Why test it elsewhere?~To see if the finding generalises.|To prove no one received a reminder.|To replace all appointment records.|To establish that attendance fell.|To prevent comparison.~One setting may not represent others.
A plant species opened its flowers after sunset. Researchers observed moths carrying its pollen at midnight. What is likely?~Some pollination occurs at night.|The plant blooms only at noon.|The flowers never open.|Moths cannot reach the flowers.|Only wind carries the pollen.~Timing and pollen transport support night pollination.
The team published its methods so that other groups could repeat the analysis. What was its main aim?~To enable replication.|To hide the procedure.|To restrict access to results.|To prevent future work.|To claim that every result is final.~Repeat the analysis means replicate it.
Scientists compared water samples collected upstream and downstream on the same morning. Why use the same morning?~To reduce variation caused by time.|To avoid comparing locations.|To ensure both samples came from one site.|To prove water never changes.|To measure only the air.~Holding time constant helps compare locations.
`);
const variants=[
 ['Tomorrow at reception you need to state that you have a reservation.','I have a reservation.','I has a reservation.','I have reservation.','I am have a reservation.','I having reservation.'],
 ['Give the starting time of a seminar scheduled for noon.','It starts at noon.','It starts in noon.','It start at noon.','It starts on noon.','It is start noon.'],
 ['Ask about the length of a journey.','How long will the trip take?','How long the trip will take?','How long will the trip takes?','How long the trip take.','How long is take it?'],
 ['Introduce yourself at a sports club.','I am a new member.','I am new member.','I a new member.','I is a new member.','I am an new member.'],
 ['Tell a guide you are trying to find the exit.','I am looking for the exit.','I looking the exit.','I am look for exit.','I looks for the exit.','I looking for exit.'],
 ['Ask when the café closes.','When does the café close?','When the café closes?','When does the café closes?','When do the café close?','When does close it?'],
 ['Politely request a ticket.','I would like to buy a ticket.','I would like buy ticket.','I would buying a ticket.','I like to buying a ticket.','I would like to bought a ticket.'],
 ['Tell someone the destination of a bus.','It is going to Ankara.','It going Ankara.','It is go to Ankara.','It to Ankara going.','It going to Ankara.'],
 ['Ask the price of a ticket.','How much does a ticket cost?','How much does a ticket costs?','How much a ticket cost?','How much do a ticket costs?','How many is a ticket cost?']
];
variants.forEach(([prompt,...options],i)=>bank.push({id:'x'+('c'+Math.floor(i/3)+'-'+i%3),name:'Dialogue',prompt,options,why:['I + have + a singular countable noun.','Use at with a precise time.','How long + will + subject + base verb?','Use am with I, and a before new.','Look for means try to find.','Does takes the base verb.','Would like + to + verb.','Go to + destination.','How much + does + subject + cost?'][i]}));

// A new context per coach turn. These IDs also identify downloaded booklets.
const dialoguePractice=[
 [ // Café
  'I would like ___ glass of lemonade, please.|a|an|many|any|two|Glass is a singular countable noun here.',
  'You prefer black coffee. What do you say? ___|No cream, please.|Extra cream, please.|Only cream, thanks.|Could I have some cream?|More cream, please.|Black coffee has no milk or cream.',
  'You want to eat in the café. You say, “I will have it ___.”|here|to go|on the way home|on the train|outside the café|Here refers to your present location.'
 ],[ // Station
  'The express train goes ___ Bristol.|to|at|on|of|by|Use to for a destination.',
  'You plan to come back by train on the same ticket. Ask for a ___ ticket.|return|single|one-way|bus|cinema|A return ticket covers both directions.',
  'Which platform ___ the Leeds train leave from?|does|is|has|are|do|A present simple question with train needs does.'
 ],[ // Library
  'May I ___ this dictionary until Tuesday?|borrow|lend|borrowing|borrowed|to borrow|Borrow means take temporarily. Use a base verb after may.',
  'Do you have a student card? Yes, I ___.|do|am|did|was|does|Match the auxiliary in the question.',
  'A library notice says “Due on Friday.” What must happen by Friday?|Return the book.|Buy a ticket.|Join the library.|Read one chapter.|Choose another book.|Due marks the deadline for returning an item.'
 ],[ // Supermarket
  'Excuse me, where ___ the oranges?|are|is|does|has|am|Oranges is plural.',
  'How ___ pears would you like? Just two.|many|much|long|often|far|Use how many with a plural countable noun.',
  'No bag, thanks. I brought ___ own.|my|mine|me|myself|I|Use the possessive determiner before own.'
 ],[ // Hotel
  'I booked a room online. My reservation is ___ the name Baker.|under|into|by way of|over|during|A reservation is under a name.',
  'We are staying ___ three nights.|for|since|during of|on|until to|For introduces a duration.',
  'What time ___ the hotel serve lunch?|does|is|are|do|has|Use does with a singular subject and a base verb.'
 ],[ // Museum
  'Could we have two adult ___, please?|tickets|ticket|ticketing|a ticket|a tickets|Two requires a plural countable noun.',
  'Are you a university student? Yes, I ___.|am|do|was|does|have|Answer a present form of be with a present form of be.',
  'Which question asks for permission at a gallery?|May I sketch this painting?|Who painted this?|How old is this painting?|Where is the exit?|How much is a ticket?|Use “May I” to ask for permission.'
 ],[ // Restaurant
  'We would like a table ___ six, please.|for|since|over to|of to|with at|For introduces the number of guests.',
  'Could I have ___ water with my meal?|some|many|a few|an|several|Some works with uncountable water.',
  'You have finished eating and want to pay. Which item do you request?|The bill.|The menu.|A starter.|Another dessert.|A larger table.|The bill shows the amount to pay.'
 ],[ // Bus
  'Are you waiting ___ the airport shuttle?|for|to|into|from|of|We wait for a person or a vehicle.',
  'I need ___ to the station before six.|to get|getting to|to getting|got|get|Need takes a to-infinitive here.',
  'When ___ the last bus arrive?|does|has|are|is|do|For a timetable use the present simple.'
 ],[ // Gym
  'I have not joined the club ___.|yet|ago|last week|yesterday|two days ago|Yet is common in negative present perfect sentences.',
  'Would you like to try a class? Yes, I ___.|would|did|do|am|will have|Repeat would in this short answer.',
  'The membership costs ten euros per month. How often do you pay?|Monthly.|Daily.|Weekly.|Yearly.|Only once ever.|Per month means every month.'
 ],[ // Cinema
  'The evening performance begins ___ eight.|at|in|on|to|of|Use at with a clock time.',
  'Which seat is furthest from a cinema screen at the front?|One in the back row.|One in the front row.|One by the screen.|One in the second row.|One in the middle row.|The back row is opposite the front.',
  'Can I pay ___ card at the box office?|by|over|on to|of|from|By card is a common payment expression.'
 ],[ // Bakery
  'Two ___ of bread, please.|loaves|loafs|loaf|loafes|a loaf|The plural of loaf is loaves.',
  'Would you like your bread ___ before I wrap it?|sliced|slice|slices|to slicing|is sliced|Use the past participle to describe the desired result.',
  'The clerk asks “Anything else?” You have everything you want. What do you say?|That is all, thanks.|Two more rolls, please.|A cake as well.|Another loaf, please.|And a croissant.|That is all means no further items.'
 ]
];
dialoguePractice.forEach((rows,i)=>rows.forEach((line,n)=>{
 const [prompt,answer,b,c,d,e,why]=line.split('|');
 bank.push({id:'xc'+(i+3)+'-'+n,name:'Dialogue',prompt,options:[answer,b,c,d,e],why});
}));

const papers=typeof module!=='undefined'?require('./english-papers.js'):global.IYEPapers;
function pdf(run,questions=bank,worksheet=null,key=false){
 const fieldRow=Object.hasOwn(papers.fields,run.field)?papers.fields[run.field]:null;
 const field=fieldRow?fieldRow[0]+' / '+fieldRow[1]:'';
 const heading=worksheet?(key?'Answer key':'Worksheet'):run.target||'Main Approach';
 const sections=worksheet?[]:papers.sectionsFor(run.target,run.field,run.ids);
 const sectionStarts=new Map(sections.map(s=>[s.start-1,s]));
 const objects=['','<< /Type /Catalog /Pages 2 0 R >>','','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding << /Type /Encoding /BaseEncoding /WinAnsiEncoding /Differences [128 /Gbreve /gbreve /Idotaccent /dotlessi /Scedilla /scedilla] >> >>'];
 const pages=[];
 const encode=s=>[...s.replace(/[–—]/g,'-').replace(/[“”]/g,'"').replace(/[’]/g,"'")].map(c=>{const i='ĞğİıŞş'.indexOf(c);return (i>=0?128+i:c.charCodeAt(0)).toString(16).padStart(2,'0')}).join('');
 const lines=(s,n=79)=>s.split('\n').flatMap(line=>line.split(' ').reduce((a,w)=>{if(a.at(-1).length+w.length>=n)a.push(w);else a[a.length-1]+=(a.at(-1)?' ':'')+w;return a},['']));
 let y,body;
 function put(s,size=11,x=46){body+='BT /F '+size+' Tf '+x+' '+y+' Td <'+encode(s)+'> Tj ET\n';y-=16}
 function begin(){body='0.05 0.21 0.26 rg\n';y=792;put("Improvin' your english.   /   "+heading,17);y-=9;put([worksheet||run.code,worksheet?'':field].filter(Boolean).join(' / ')+'    -    '+run.ids.length+' questions    /    '+(pages.length+1));y-=15}
 function end(){const id=objects.length;pages.push(id+' 0 R');objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F 3 0 R >> >> /Contents '+(id+1)+' 0 R >>','<< /Length '+body.length+' >>\nstream\n'+body+'endstream')}
 begin();
 let lastPassage='';
 run.ids.forEach((id,i)=>{
  const q=questions.find(x=>x?.id===id)||papers.question(id)||(typeof module!=='undefined'?require('./english-bank.js'):global.EnglishBank).practiceQuestion(id);
  if(key){
   const letter='ABCDE'[run.order[i].indexOf(0)];
   const reason=lines(q.why,76);
   const sec=sectionStarts.get(i);
   const secHead=sec?lines(sec.start+'-'+sec.end+'  '+sec.label[0]+' / '+sec.label[1],74):[];
   if(y<80+reason.length*16+secHead.length*(secHead.length?24:0)){end();begin()}
   if(secHead.length){secHead.forEach(l=>put(l,13));y-=8}
   put((i+1)+'.   '+letter+')  '+q.options[0],12);
   reason.forEach(line=>put(line,10,63));y-=10;
   return;
  }
  const grouped=q.name==='Reading'||q.name==='Cloze';
  const split=grouped?q.prompt.lastIndexOf('\n'):-1;
  const passage=split<0?'':q.prompt.slice(0,split);
  const prompt=lines((i+1)+'. '+q.prompt.slice(split+1),67);
  const answers=run.order[i].flatMap((j,k)=>lines('ABCDE'[k]+') '+q.options[j],71));
  const intro=passage?lines(passage,74):[];
  const sec=sectionStarts.get(i);
  const secHead=sec?lines(sec.start+'-'+sec.end+'  '+sec.label[0]+' / '+sec.label[1],74):[];
  const need=prompt.length+answers.length+(passage!==lastPassage?intro.length:0)+secHead.length;
  if(y-16*need<60){end();begin();lastPassage=''}
  if(secHead.length){secHead.forEach(l=>put(l,13));y-=8}
  if(passage&&passage!==lastPassage){intro.forEach(line=>put(line));y-=9}
  lastPassage=passage;
  prompt.forEach(l=>put(l,12));y-=4;answers.forEach(l=>put(l,11,60));y-=16;
 });
 end();objects[2]='<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.join(' ')+'] >>';
 let out='%PDF-1.4\n',xref='xref\n0 '+objects.length+'\n0000000000 65535 f \n';
 for(let i=1;i<objects.length;i++){xref+=String(out.length).padStart(10,'0')+' 00000 n \n';out+=i+' 0 obj\n'+objects[i]+'\nendobj\n'}
 return out+xref+'trailer\n<< /Size '+objects.length+' /Root 1 0 R >>\nstartxref\n'+out.length+'\n%%EOF';
}
const api={dates,bank,minutes,targets,score,pdf};
if(typeof module!=='undefined')module.exports=api;else global.IYEExams=api;
})(globalThis);
