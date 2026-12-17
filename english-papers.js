'use strict';
// Original practice scenarios. Append rows rather than reordering them: saved IDs encode their positions.
(function(global){
const fields={science:['Fen Bilimleri','Science'],health:['Sağlık Bilimleri','Health Sciences'],social:['Sosyal Bilimler','Social Sciences']};
const plans={
 YDT:{Vocabulary:8,Grammar:7,Cloze:5,Completion:8,Reading:15,Dialogue:5,Restatement:5,Situation:5,Paragraph:5,EnglishToTurkish:6,TurkishToEnglish:6,Coherence:5},
 YDS:{Vocabulary:6,Grammar:10,Cloze:10,Completion:10,EnglishToTurkish:3,TurkishToEnglish:3,Reading:20,Dialogue:5,Restatement:4,Paragraph:4,Coherence:5},
 'YÖKDİL':{Vocabulary:6,Grammar:14,Cloze:10,Completion:11,EnglishToTurkish:6,TurkishToEnglish:6,Paragraph:6,Coherence:6,Reading:15}
};
const rows=s=>s.trim().split('\n').map(line=>line.split('|'));
// Topic, observation, equivalent Turkish clause, possible explanation, competing explanation.
const cases={
YDT:rows(`
school gardens|pupils tried more vegetables|öğrenciler daha fazla sebze denedi|growing their own food made pupils curious|the lunch menu also changed
museum maps|visitors spent longer in the galleries|ziyaretçiler galerilerde daha uzun süre kaldı|the new maps highlighted quieter rooms|a popular exhibition opened that month
bicycle routes|more students cycled to school|daha fazla öğrenci okula bisikletle gitti|the new lanes separated bikes from cars|the weather became unusually mild
book clubs|teenagers borrowed more novels|gençler daha fazla roman ödünç aldı|readers enjoyed discussing the endings|library hours were extended
dance rehearsals|dancers remembered longer sequences|dansçılar daha uzun hareket dizilerini hatırladı|short breaks allowed time for mental rehearsal|the final routine used familiar steps
music classes|fewer learners missed lessons|daha az öğrenci ders kaçırdı|students could choose their own instruments|classes moved to a more convenient time
coastal walks|walkers left less litter|yürüyüşçüler daha az çöp bıraktı|signs described the risks to wildlife|extra bins were installed
language exchanges|learners spoke for longer|öğrenciler daha uzun süre konuştu|partners agreed not to interrupt|groups became smaller
wildlife photography|students identified more birds|öğrenciler daha fazla kuş tanıdı|close photographs revealed feather patterns|larger birds arrived in spring
public transport|passengers waited less at stops|yolcular duraklarda daha az bekledi|the app showed live arrival times|the city added buses
theatre workshops|more pupils volunteered for speaking roles|daha fazla öğrenci konuşmalı roller için gönüllü oldu|the director introduced warm-up games|the scripts became shorter
recycling projects|families sorted more waste|aileler daha fazla atık ayrıştırdı|colourful labels made sorting easier|the town offered free collection
local history|students interviewed more residents|öğrenciler daha fazla sakinle görüşme yaptı|the school provided recording equipment|a local festival attracted former residents
online lessons|students submitted their work earlier|öğrenciler çalışmalarını daha erken teslim etti|the course displayed weekly reminders|teachers reduced the workload
sports clubs|more families attended matches|daha fazla aile maçlara katıldı|the club offered shared transport|the team reached the finals
`),
YDS:rows(`
urban conservation|historic buildings required fewer repairs|tarihi binalar daha az onarım gerektirdi|routine inspections revealed damage early|annual rainfall declined
labour mobility|employees changed jobs less often|çalışanlar daha seyrek iş değiştirdi|flexible schedules improved retention|regional vacancies declined
scientific publishing|reviewers identified more errors|hakemler daha fazla hata saptadı|the checklist standardised the review process|authors submitted longer manuscripts
water management|farms consumed less water|çiftlikler daha az su tüketti|sensors helped farmers schedule irrigation|farmers switched to more resilient crops
literary translation|readers recognised more cultural references|okurlar daha fazla kültürel göndermeyi fark etti|the translator added brief notes|the new edition attracted specialist readers
digital preservation|archivists recovered more records|arşiv uzmanları daha fazla kaydı kurtardı|the software detected damaged files|the institution hired experienced staff
energy policy|households reduced peak consumption|haneler yoğun saatlerde tüketimi azalttı|hourly pricing encouraged flexible use|major employers changed shift patterns
marine archaeology|divers located more artefacts|dalgıçlar daha fazla eser buldu|sonar revealed buried structures|water clarity improved
adult education|more trainees completed the course|daha fazla kursiyer kursu tamamladı|modular lessons accommodated shift workers|the entry requirements became stricter
rural economies|producers earned higher returns|üreticiler daha yüksek kazanç elde etti|direct sales reduced distribution costs|regional demand rose sharply
urban logistics|deliveries arrived earlier|teslimatlar daha erken ulaştı|routing software avoided congested streets|the municipality restricted private traffic
environmental reporting|readers recalled more figures|okurlar daha fazla sayısal veriyi hatırladı|interactive charts clarified comparisons|articles covered fewer indicators
cultural tourism|visitors stayed longer in the region|ziyaretçiler bölgede daha uzun süre kaldı|combined tickets encouraged longer visits|rail services became less frequent
industrial design|technicians replaced fewer parts|teknisyenler daha az parça değiştirdi|modular components were easier to repair|the factory reduced production
archival research|scholars cited more primary sources|araştırmacılar daha fazla birincil kaynağa atıfta bulundu|digitisation improved access to manuscripts|the journal revised its submission rules
`),
science:rows(`
soil chemistry|samples retained more nitrogen|örnekler daha fazla azot tuttu|the mineral coating slowed leaching|the acidity of the water changed
stellar imaging|the telescope detected fainter stars|teleskop daha sönük yıldızları tespit etti|a new filter reduced background glare|atmospheric conditions improved
coral ecology|coral colonies grew faster|mercan kolonileri daha hızlı büyüdü|shading reduced heat exposure|the water temperature fell
polymer science|the fibres resisted higher loads|lifler daha yüksek yüklere dayandı|slower cooling aligned the molecules|the second batch contained thicker fibres
glacier dynamics|the glacier moved more slowly|buzul daha yavaş hareket etti|less meltwater reached the base|winter snowfall declined
photovoltaic materials|the cells produced more electricity|hücreler daha fazla elektrik üretti|the coating reduced reflection|the angle of illumination changed
seed germination|more seeds germinated|daha fazla tohum çimlendi|the porous substrate retained moisture|the room became warmer
acoustic engineering|the panels absorbed more sound|paneller daha fazla ses emdi|surface grooves dispersed the waves|the distance to the speaker increased
coastal erosion|the beach lost less sand|kıyı daha az kum kaybetti|the barrier weakened incoming waves|storms became less frequent
insect migration|butterflies arrived earlier|kelebekler daha erken geldi|changes in wind patterns shortened the journey|observers began monitoring earlier
battery storage|the batteries retained more charge|piller daha fazla yük tuttu|insulation limited temperature fluctuations|the test cycles became shorter
atmospheric optics|sensors recorded less scattered light|sensörler daha az saçılmış ışık kaydetti|larger particles settled more rapidly|humidity decreased
river sediment|sediment accumulated more slowly|tortu daha yavaş birikti|vegetation stabilised the riverbanks|the current became stronger
thermal conductivity|the samples cooled more slowly|örnekler daha yavaş soğudu|air pockets restricted heat transfer|the ambient temperature rose
orbital modelling|the model predicted eclipses more accurately|model tutulmaları daha doğru öngördü|the new algorithm accounted for orbital drift|the observation period was shorter
`),
health:rows(`
hospital scheduling|patients waited less for appointments|hastalar randevu için daha az bekledi|the new system redistributed bookings|the clinic employed more staff
clinical communication|patients recalled more instructions|hastalar daha fazla talimatı hatırladı|illustrations clarified the written material|consultations lasted longer
sleep research|participants reported fewer interruptions|katılımcılar daha az kesinti bildirdi|the new windows reduced street noise|night traffic declined
rehabilitation services|more patients attended follow-up sessions|daha fazla hasta takip seanslarına katıldı|reminders made scheduling easier|the centre opened a local branch
medical imaging|radiologists identified more subtle features|radyologlar daha fazla ince ayrıntı saptadı|the display improved visual contrast|the second group had more experience
patient records|nurses spent less time on paperwork|hemşireler evrak işlerine daha az zaman ayırdı|electronic forms removed duplicate fields|the ward admitted fewer patients
public health surveys|more households returned questionnaires|daha fazla hane anketleri geri gönderdi|the survey used simpler language|the deadline was extended
health literacy|readers understood more medical terms|okurlar daha fazla tıbbi terimi anladı|a glossary explained technical vocabulary|the final text was shorter
hospital design|visitors asked for directions less often|ziyaretçiler daha seyrek yol sordu|coloured signs distinguished the wards|the main corridor reopened
hearing research|participants recognised more words|katılımcılar daha fazla kelimeyi tanıdı|the recording contained less background noise|the speaker read more slowly
laboratory reporting|laboratories issued reports earlier|laboratuvarlar raporları daha erken yayımladı|automatic sorting reduced delays|the sample volume declined
community health|more residents attended workshops|daha fazla bölge sakini atölyelere katıldı|the programme offered evening sessions|public transport improved
clinical education|trainees detected more recording errors|stajyerler daha fazla kayıt hatası saptadı|simulation exercises improved attention to detail|the assessment allowed more time
hospital logistics|wards received supplies earlier|servisler malzemeleri daha erken aldı|electronic tracking improved coordination|the warehouse moved closer
health statistics|analysts found fewer missing entries|analistler daha az eksik kayıt buldu|the form flagged empty fields|the team examined fewer records
`),
social:rows(`
voting behaviour|more young adults voted|daha fazla genç yetişkin oy kullandı|local campaigns highlighted youth issues|polling stations became easier to reach
migration studies|families moved less often|aileler daha seyrek taşındı|longer leases provided stability|housing costs fell
media studies|viewers remembered more sources|izleyiciler daha fazla kaynağı hatırladı|captions identified each speaker|the programme featured fewer guests
economic history|merchants traded over longer distances|tüccarlar daha uzak mesafelerde ticaret yaptı|new credit networks reduced risk|shipping costs declined
social psychology|participants shared more resources|katılımcılar daha fazla kaynak paylaştı|shared goals encouraged cooperation|the groups became smaller
linguistic diversity|children used the local dialect more often|çocuklar yerel ağzı daha sık kullandı|storytelling sessions encouraged local speech|more grandparents joined the households
urban sociology|residents attended more meetings|mahalle sakinleri daha fazla toplantıya katıldı|the council introduced childcare services|the meetings moved to weekends
education policy|more pupils stayed in school|daha fazla öğrenci okula devam etti|transport subsidies improved access|local employment opportunities declined
cultural history|newspapers devoted more space to theatre|gazeteler tiyatroya daha fazla yer ayırdı|touring companies reached smaller towns|newspapers expanded their arts sections
consumer behaviour|shoppers compared more prices|alışveriş yapanlar daha fazla fiyat karşılaştırdı|labels displayed unit costs|household budgets declined
political communication|readers consulted more sources|okurlar daha fazla kaynağa başvurdu|articles linked to primary documents|the election attracted unusual interest
anthropology|researchers recorded more oral traditions|araştırmacılar daha fazla sözlü geleneği kaydetti|community members helped conduct interviews|the project lasted longer
labour relations|workers filed fewer complaints|işçiler daha az şikâyette bulundu|mediation resolved disputes early|reporting procedures became more complex
development economics|local firms employed more graduates|yerel şirketler daha fazla mezun istihdam etti|regional grants encouraged recruitment|the university expanded its programmes
social geography|commuters spent less time travelling|işe gidip gelenler yolculuğa daha az zaman ayırdı|remote work reduced congestion|a new railway opened
`)
};
const cap=s=>s[0].toUpperCase()+s.slice(1);
const trCap=s=>s[0].toLocaleUpperCase('tr')+s.slice(1);
const labels=['I','II','III','IV','V'];
const vocab=rows(`
To check whether the finding was reliable, a second team tried to ___ the study of @ under identical conditions.|replicate|conceal|terminate|invalidate|summarise|Repeating a study under the same conditions tests reliability.
The estimate in the report on @ is still ___ and may change when the remaining records arrive.|provisional|definitive|irreversible|unanimous|permanent|May change indicates a temporary estimate.
Two independent accounts of @ give conflicting dates. The authors cannot explain this ___.|discrepancy|consensus|incentive|concession|sequence|Conflicting dates are an inconsistency.
Because the evidence on @ came from a single district, the authors were ___ to generalise beyond it.|reluctant|eager|determined|obliged|entitled|The narrow sample calls for caution.
A grant enabled the team studying @ to ___ the cost of travel, which would otherwise have exhausted its budget.|cover|estimate|inflate|overlook|predict|Funding pays for or covers costs.
The team studying @ discarded incomplete entries to prevent them from ___ the final estimate.|distorting|validating|substantiating|confirming|reinforcing|Incomplete records may introduce bias.
The archive on @ is organised ___, from the earliest document to the most recent one.|chronologically|alphabetically|randomly|geographically|thematically|The ordering principle is time.
The figures for @ differ so little that the difference is of ___ practical importance.|negligible|considerable|paramount|substantial|enormous|A very small difference matters little here.
A missing signature forced the committee to ___ the launch of the project on @ until the following month.|put off|carry out|bring forward|rule out|take over|Until the following month signals postponement.
The report on @ draws on several independent sources whose findings ___ one another, lending weight to the conclusion.|corroborate|contradict|undermine|obscure|distort|Independent support strengthens a conclusion.
Rather than restricting access, the institute aims to ___ the findings on @ through public lectures.|disseminate|withhold|suppress|dispute|conceal|Public lectures spread information.
As funding for @ gradually ___, the team had to abandon all but one of its planned visits.|dwindled|multiplied|recovered|stabilised|peaked|The team lost resources over time.
The article on @ is accessible to non-specialists because it ___ technical language wherever possible.|avoids|requires|preserves|introduces|promotes|Avoiding jargon improves accessibility.
In the debate on @, the panel reached a ___ only after every member agreed to the revised wording.|consensus|stalemate|dispute|division|contradiction|Agreement among members is a consensus.
The earliest records of @ are extremely ___, so decades of change remain undocumented.|sparse|comprehensive|detailed|abundant|systematic|Large gaps imply scarce records.
`);
// Items here test the language of the discipline, not factual or clinical knowledge.
const specialised={
 science:rows(`
As water vapour cooled against the laboratory window, it began to ___ into tiny droplets.|condense|evaporate|dissolve|erode|ignite|Condensation is the change from gas to liquid.
Repeated measurements showed that the signal varied by less than one part in a million, indicating remarkable ___.|stability|volatility|scarcity|diversity|fragility|Almost no variation indicates stability.
A narrow band of light was enough to ___ the sensor, which immediately began transmitting data.|activate|insulate|conceal|disable|disconnect|The sensor started operating.
Unlike a transparent material, an opaque barrier prevents light from ___ it.|passing through|reflecting off|falling on|heating|reaching|Opaque materials block transmission.
The rock layers had been gradually worn away by wind and water, a process known as ___.|erosion|sedimentation|crystallisation|absorption|expansion|Wearing away is erosion.
The two species compete for the same limited resources, so their ecological niches ___ considerably.|overlap|vanish|diverge|deteriorate|collapse|Shared resource use implies an overlap.
`),
 health:rows(`
The participants described their own sleep patterns, so the findings depend partly on the ___ of their memories.|accuracy|frequency|length|availability|quantity|Recall can be more or less accurate.
The new archive allowed staff to ___ a record in seconds simply by entering its reference number.|retrieve|misplace|disguise|invent|delay|Retrieve means find and bring back.
The survey measured the proportion of people living with a condition at a given point in time, in other words its ___.|prevalence|severity|duration|origin|outcome|Prevalence refers to the proportion affected.
To prevent individual patients from being identified, the team removed personal details and published only ___ figures.|aggregate|identifiable|personal|individual|unverified|Aggregate figures describe groups.
A study that follows the same participants over many years is described as ___ because it tracks change over time.|longitudinal|instantaneous|anonymous|cross-sectional|preliminary|Repeated observations over time make a study longitudinal.
The researchers could not establish which factor came first, so they reported an association without claiming ___.|causation|uncertainty|variation|similarity|participation|A relationship alone does not establish cause.
`),
 social:rows(`
By interviewing residents who had never attended a council meeting, the researchers hoped to include voices that were usually ___.|overlooked|dominant|amplified|celebrated|represented|The researchers sought underrepresented views.
Historians compared the diary with tax records to ___ the author's account of a decline in trade.|verify|compose|translate|circulate|publish|Independent records help check a claim.
The survey included almost exclusively university graduates, making the sample poorly ___ of the wider population.|representative|aware|protective|critical|independent|A narrow sample may not reflect the population.
As the cost of rent rose faster than wages, housing became less ___ to workers on low incomes.|affordable|visible|profitable|applicable|familiar|The comparison concerns the ability to pay.
Policies that preserve several languages within one community contribute to linguistic ___.|diversity|uniformity|isolation|extinction|standardisation|Several coexisting languages create diversity.
A historian should distinguish the events described in a memoir from the author's later ___ of those events.|interpretation|prevention|implementation|distribution|prediction|A memoir reflects a personal reading of the past.
`),
 YDS:rows(`
Since the original archive is inaccessible, the dates must be inferred from ___ evidence such as references in private letters.|indirect|indisputable|irrelevant|immediate|identical|The dates are inferred from other sources.
The official figures obscure regional differences because they ___ results from several highly dissimilar districts.|aggregate|isolate|contradict|suppress|exclude|Aggregation combines distinct observations.
The reliability of the comparison is ___ by the fact that the two surveys used incompatible definitions.|undermined|reinforced|guaranteed|established|enhanced|Incompatible definitions weaken confidence.
The two accounts initially appeared incompatible, but a newly discovered diary helped historians ___ them.|reconcile|distribute|invalidate|erase|separate|Reconcile means make conflicting accounts consistent.
A temporary increase in output cannot, on its own, justify the ___ that the industry has entered a period of sustained growth.|assumption|restriction|interruption|refusal|procedure|A conclusion drawn without sufficient evidence is an assumption.
The distinction between these two legal terms is so ___ that even experienced translators sometimes overlook it.|subtle|striking|prominent|obvious|explicit|An easily missed difference is subtle.
`),
 YDT:rows(`
During rehearsals, the dancers used coloured tape to mark their positions so that they would not ___ one another on the dark stage.|bump into|count on|speak for|look after|wait for|The markers prevent collisions.
The library has extended its opening hours to ___ students who cannot visit until after school.|accommodate|discourage|disturb|exclude|delay|The change makes access easier.
The ending was deliberately left ___, allowing readers to decide for themselves what happened next.|open|predictable|fixed|unchanged|explicit|An open ending invites different interpretations.
Because the song was composed for a much larger orchestra, the teacher had to ___ it for just three instruments.|adapt|postpone|memorise|discover|record|Adapt means change to suit a new purpose.
The last bus had already left, so we had no ___ but to walk back to the campsite.|alternative|intention|permission|purpose|reason|Have no alternative but to means have no other choice.
The volunteers took turns looking after the exhibition so that the entrance was never left ___.|unattended|unlocked|unmarked|uncovered|unnoticed|A person was always on duty.
Although the trail looked easy on the map, the steep climb proved far more ___ than anyone had expected.|demanding|convenient|effortless|predictable|familiar|The contrast suggests greater difficulty.
Several chapters were missing from the old manuscript, so the scholars could offer only a ___ account of the story.|partial|comprehensive|complete|definitive|detailed|The account covers only part of the story.
`)
};
const grammar=rows(`
By the time the review of @ began last year, the team ___ data for nearly a decade.|had been collecting|will have collected|has been collecting|is collecting|collects|The duration leads up to a past reference point.
The study of @, ___ findings were published in May, relied on records from three regions.|whose|which|where|that|whom|The findings belong to the study.
___ the differences between their methods, both groups studying @ reached the same conclusion.|Despite|Although|Because|Even if|Whereas|Despite introduces the noun phrase "the differences between their methods".
The report on @ distinguishes ___ changes in measurement and changes in the phenomenon itself.|between|among|to|over|against|Distinguish between A and B.
Had the original records been preserved, the historians studying @ ___ the earlier trend last year.|could have traced|will trace|are tracing|have traced|can trace|Inverted past unreal conditionals take a modal perfect.
Not until the files on @ were released ___ the scale of the problem.|did the authors realise|the authors realised|have the authors realise|the authors have realised|the authors did realise|A fronted negative time expression triggers inversion.
The survey on @ was translated twice ___ participants could answer in their preferred language.|so that|as if|unless|whereas|even though|The second clause states the purpose.
The final report on @ ___ available to the public yet.|has not been|have not been|are not being|were not|have not|The subject is singular. Yet links the result to now.
The more precisely the team defined its terms in the study of @, ___ it became to compare the results.|the easier|easiest|as easily|so easy|the easiest|Use parallel comparatives.
___ across three sites last year, the study of @ has just been published.|Conducted|Conducting|To conduct|Having conducted|Conducts|The study received the action, so a passive participle is needed.
The authors of the review on @ insist on ___ access to the original records before drawing conclusions.|having|have|to have|had|to having|Use a gerund after the preposition on.
The committee postponed the debate on @ ___ the relevant figures became available.|until|despite|during|in case of|instead of|Until introduces the time boundary clause.
It is essential that each entry in the archive on @ ___ independently before publication.|be checked|is checking|has checked|checks|to check|The mandative passive uses be plus a past participle.
A new database on @ ___ last year and has since been updated twice.|was launched|has launched|launches|will be launched|had been launching|Last year marks a completed passive event.
The team studying @ has worked at the same site ___ the project began in 2016.|since|for|during|by|while|Since introduces the starting point of an ongoing activity.
Only after the final report on @ appeared ___ why the two surveys differed.|did we understand|we understood|we did understand|we have understood|we understand|An initial restrictive only-clause calls for inversion.
The evidence on @ is too limited ___ a firm conclusion about the entire region.|to support|supporting|support|supported|for support|Too plus adjective takes an infinitive here.
The committee is interested not only in the results of the study on @ ___ in its methods.|but also|as well|instead|rather|or else|Not only pairs with but also.
`);
// Each cloze keeps a single numbered passage across the five items in a set.
function cloze(c,variant,pos){
 const [t,o,,a,b]=c;
 const passages=[
 [`In a survey of ${t}, two teams (1) ___ their observations independently last June. Both found that ${o}. (2) ___ the agreement was encouraging, the teams ruled out a firm conclusion. Their explanation, (3) ___ was based on preliminary interviews, was that ${a}. A second change might account (4) ___ the pattern, however. In fact, ${b}. The next survey will therefore include an additional site (5) ___ the two explanations can be tested separately.`,
 'recorded|have recorded|will record|are recording|record','Although|Because|Unless|In case|So that','which|where|who|what|whose','for|from|against|on|with','so that|despite|in spite of|whereas|unless'],
 [`Interest in ${t} (1) ___ considerably since the release of a regional report. According to the authors, ${o}. Some commentators attributed this change (2) ___ a single factor, arguing that ${a}. (3) ___, the report also noted that ${b}. Without a comparison group, the researchers were unable (4) ___ the effects of these factors. They recommended a larger study (5) ___ design would allow for such comparisons.`,
 'has grown|grow|had grown|will grow|were growing','to|for|as|with|from','However|Therefore|Similarly|In other words|For instance','to separate|separating|separate|separated|to separating','whose|which|that|what|whom'],
 [`Before a recent project on ${t} began, only one local survey (1) ___ published. The new project was designed (2) ___ that gap. Its preliminary figures indicate that ${o}. One possible reason is that ${a}. (3) ___ this interpretation, several authors point out that ${b}. They call for data (4) ___ a wider range of sources before any policy changes (5) ___.`,
 'had been|has been|is being|will be|has','to fill|fill|filled|to filling|having filled','Questioning|Questioned|To be questioned|Having been questioned|Questions','from|towards|under|over|against','are made|will make|have making|were making|make'],
 [`A group of analysts (1) ___ the records on ${t} last month found that ${o}. At first they assumed that ${a}. Yet this interpretation depends (2) ___ an assumption that no other conditions changed. A closer look (3) ___ that ${b}. (4) ___ than dismissing the original account, the group proposed a further test. If funding is approved next week, the team (5) ___ a new series of observations next spring.`,
 'examining|examined|to be examined|examine|were examining','on|at|by|to|off','revealed|has revealing|reveal|was revealed|was revealing to','Rather|Other|More|Less|Better','will begin|began|had begun|would have begun|has begun']
 ];
 const [passage,...items]=passages[variant%4],options=items[pos].split('|');
 return [passage+'\nWhich option fits gap ('+(pos+1)+')?',options,'Read the whole sentence around gap '+(pos+1)+'. The missing expression is "'+options[0]+'".'];
}
function reading(c,style,pos){
 const [t,o,,a,b]=c;
 const introductions=[
  `A headline about ${t} claimed that a single change had transformed the field. The underlying report was less emphatic. The authors documented that ${o} and suggested that ${a}. What the headline omitted was that ${b}. The authors had interviewed only people directly involved in the project. In a follow-up, they plan to consult independent observers as well.`,
  `A doctoral student examining ${t} noticed a gap in the archive. Several months were missing from one set of records. The complete set held by a neighbouring institution showed that ${o}. One explanation offered in the accompanying notes was that ${a}. A letter in a different collection revealed that ${b}. The student now intends to examine the original correspondence before accepting either account.`,
  `Two research groups set out to explain a change in ${t}. Both agreed that ${o}. The first proposed that ${a}. The second noted that ${b}. Neither had collected observations outside the original district. Instead of repeating their separate surveys, the groups have agreed to compare districts in which only one of these factors was present.`,
  `When an exhibition on ${t} opened, the organisers invited visitors to interpret an unlabelled graph. It showed that ${o}. The most popular explanation was that ${a}. Few visitors considered a note in the catalogue reporting that ${b}. The organisers intend to move the note next to the graph to see whether its position influences how visitors interpret the figures.`,
  `A review of research on ${t} began with an apparently straightforward observation. According to the published studies, ${o}. Most authors argued that ${a}. Unpublished field notes, however, showed that ${b}. Since only projects with striking results tended to appear in print, the reviewers intend to include unpublished reports in their next analysis.`
 ];
 const focus=['the headline overstated the strength of the evidence','one collection contained an incomplete record','the two groups agreed on the observation but differed on its cause','the position of an explanatory note may have shaped interpretation','publication practices may have affected the overall picture'];
 const action=['seek views from outside the project','check the original letters','compare areas with different combinations of factors','place the note beside the graph','analyse material that never appeared in print'];
 const terms=['emphatic','gap','set out','considered','straightforward'];
 const definitions=['forceful in making a claim','a break in continuity','undertook an effort','took into account','easy to understand'];
 const questions=[
  ['Which point does the passage emphasise?',[cap(focus[style])+'.','The observation was invented to attract funding.','All alternative explanations have been eliminated.','No information was available about '+t+'.','The project was abandoned before any results emerged.']],
  ['What might complicate the initial explanation?',[cap(b)+'.','There was no evidence that '+o+'.','Every observer denied that '+a+'.','The findings concerned a different period altogether.','The original research question was never recorded.']],
  ['What is the proposed next step?',[...action.slice(style),...action.slice(0,style)].map(x=>'To '+x+'.')],
  ['In the passage, what does "'+terms[style]+'" most nearly mean?',[...definitions.slice(style),...definitions.slice(0,style)]]
 ];
 const [stem,options]=questions[pos];
 return [introductions[style]+'\n'+stem,options,'Distinguish the reported finding from its interpretation. Here, '+focus[style]+'.'];
}
function translation(c,variant,toTr){
 const [,o,z]=c;
 const pair=[
 [`The report confirmed that ${o}.`,`Raporun doğruladığı bulgu şuydu: ${z}.`],
 [`Although the sample was small, the data showed that ${o}.`,`Örneklem küçük olmasına rağmen veriler şunu gösterdi: ${z}.`],
 [`It was only after the second survey that we learnt that ${o}.`,`Ancak ikinci araştırmadan sonra şunu öğrendik: ${z}.`],
 [`Contrary to expectations, ${o}.`,`Beklentilerin aksine ${z}.`],
 [`Researchers disagree about why ${o}.`,`Araştırmacılar şu durumun nedeni konusunda anlaşamıyor: ${z}.`],
 [`As the earlier report had predicted, ${o}.`,`Önceki raporun öngördüğü gibi ${z}.`],
 [`There is no reliable evidence that ${o}.`,`Şu iddiayı destekleyen güvenilir bir kanıt yok: ${z}.`],
 [`Even before the survey ended, it was clear that ${o}.`,`Araştırma sona ermeden bile şu durum açıktı: ${z}.`],
 [`According to local records, ${o}.`,`Yerel kayıtlara göre ${z}.`],
 [`The authors failed to explain why ${o}.`,`Yazarlar şu durumun nedenini açıklayamadı: ${z}.`],
 [`Several independent studies suggest that ${o}.`,`Birbirinden bağımsız birkaç araştırma şuna işaret ediyor: ${z}.`],
 [`It is still uncertain whether the following claim is true: ${o}.`,`Şu iddianın doğru olup olmadığı hâlâ belirsiz: ${z}.`]
 ];
 const key=variant%pair.length;
 return [(toTr?'Choose the closest Turkish translation.':'Choose the closest English translation.')+'\n'+pair[key][toTr?0:1],[0,1,4,6,9].map(i=>pair[(key+i)%pair.length][toTr?1:0]),'Preserve the timing, concession and degree of certainty of the original.'];
}
const completions=rows(`
Although the initial report on @ was widely praised,|a later review exposed gaps in its evidence.|the authors received several awards for it.|it attracted considerable public interest.|its popularity continued to grow.|its findings were welcomed by the press.
The researchers decided to repeat their survey on @ because|the first sample excluded rural districts.|their aim would be achieved if.|despite the objections of the editor.|unless a new sample could be found.|having collected the original data.
Unless the missing records on @ are recovered,|it will be impossible to reconstruct the entire sequence.|the archive will contain every original document.|all the missing data will be available for inspection.|the gaps will have been filled by those very records.|the lost files will be available online in full.
The committee funded a translation of the guide to @ so that|readers unfamiliar with English could use it.|having already paid the translator.|in spite of the limited budget.|to distribute it more widely.|because the library requested one.
Whereas the first study of @ relied entirely on interviews,|the second drew exclusively on written records.|the second also used interviews alone.|so did the second study in exactly the same way.|neither study used spoken evidence.|it never included any interviews.
The more extensive the archive on @ becomes,|the longer it takes to check every entry.|the most detailed of the catalogues.|which increases the cost of storage.|that more assistants are required.|an increase in the number of files.
Even if the preliminary findings on @ are confirmed,|further work will still be needed to explain them.|confirmation alone will settle every remaining question.|there will be no need to verify them because they remain unconfirmed.|they will never have been tested.|the findings will necessarily be false.
Rather than discarding the conflicting accounts of @,|the authors compared them with original documents.|the authors destroyed them immediately.|the editors removed every account without reading it.|all the accounts were discarded at once.|the team refused even to look at them.
Since the institute first published its findings on @ in 2018,|several independent groups have replicated the study.|the report had appeared a decade earlier.|the team would finish in the previous century.|the original paper was written in 2010.|publication had already ended in 2005.
The review of @ was postponed until|both authors had checked the figures.|the unexpected loss of funding last month caused it.|despite a request for an early decision.|because the figures were inaccurate.|in order to verify the figures.
It was not the size of the dataset on @ that concerned the panel|but the way the observations had been selected.|as well the number of participants.|instead the methods were reliable.|nor were the records incomplete.|so as the evidence was limited.
By comparing the two reports on @,|the analyst identified a change in terminology.|a change in terminology was identified by itself.|the date of publication remained unchanged.|the footnotes were printed in small type.|the reports were both fifteen pages long.
The journal will publish the study of @ provided that|the authors make their data available.|the editor having already accepted it.|in response to requests from readers.|because the report is important.|despite its length.
`);
const discourse=rows(`
A colleague wants to announce a causal link on the basis of a single observation.|Could we check for other explanations before making that claim?|The title is too long for the cover.|There is no reason to check anything else.|We should say the cause is beyond doubt.|Let us remove every reference to the evidence.
A reader cannot tell which years a graph represents.|I will add the dates to the horizontal axis.|The colours were chosen last week.|All the figures came from one archive.|The vertical axis shows percentages.|I can remove the caption if you prefer.
A classmate needs to consult the original source rather than a summary.|Here is the reference to the full study.|I can shorten my notes further.|The summary is just two pages long.|I will read the abstract aloud.|The title was changed twice.
A teammate has included confidential names in a public draft.|We need to anonymise those entries before sharing it.|Let us highlight the names in bold.|We can send it to everyone now.|I suggest adding addresses too.|The font is already easy to read.
You notice that two charts use different units and want a fair comparison.|Could we convert both sets of figures to the same unit first?|Both charts would look better in blue.|Let us compare only the titles.|We should ignore the scales altogether.|A longer introduction would solve that.
A visitor wants to know why the results may not apply elsewhere.|We only collected evidence in one district.|Our presentation begins at noon.|The report is available in two languages.|The figures were printed yesterday.|All the contributors approved the design.
A reviewer asks how to make the work reproducible.|We could provide a detailed account of the procedure.|We could withhold all the methods.|Let us state only the conclusion.|The author list is complete.|We should delete the technical appendix.
A student asks how to distinguish an observation from an interpretation.|Underline what was measured and circle the proposed reason.|Start by memorising the authors' names.|Ignore the evidence and look at the cover.|Both terms always mean the same thing.|Try to finish before lunch.
A team member needs more time to verify a surprising result.|Shall we delay publication until the checks are complete?|Let us publish the figure without checking.|We can skip the review entirely.|There is no need to examine the data.|We should bring the deadline forward.
A presenter is unsure how to explain a technical term to beginners.|Why not use a familiar example and define it in plain language?|Use the term without any explanation.|Avoid examples and add more jargon.|Just read out the bibliography.|I suggest speaking much faster.
`);
const dialoguePrompts=['Can we say this proves the cause?','Which years do these bars cover?','Where can I read the original study?','Should those names appear in public?','Can we compare tonnes with kilograms directly?','Why might this result be specific to our region?','How can another team repeat our study?','How do I separate the finding from the explanation?','Can I have another day to check this result?','How do I explain this term to a beginner?'];
const patterns=[
 ['A study of @ began with an unexpected result.','Observers reported that %.', 'One possible explanation is that $.','The team therefore plans to test that explanation separately.','The results of that test will appear in a follow-up report.'],
 ['An archive on @ includes two accounts of the same period.','The first states that %.','The second adds that &.','Neither account gives exact dates for these changes.','It is therefore impossible to say which came first.'],
 ['A class was asked to evaluate a report on @.','The report suggested that $.','The students were asked to find evidence for this explanation.','They looked for references but found none.','They therefore marked the explanation as unverified.'],
 ['A conference on @ attracted two groups with different views.','Both groups agreed that %.','They disagreed, however, about the cause.','One side argued that $, while the other noted that &.','The chair proposed a joint study to resolve the disagreement.'],
 ['A local survey on @ produced a surprising finding.','According to the summary, %.','The summary did not say how the information had been collected.','A reader therefore requested the original methods section.','It revealed that only three interviews had taken place.'],
 ['A research team investigating @ initially assumed that $.','An independent reviewer questioned this assumption.','She pointed out that &.','This alternative account prompted a revision of the report.','The final version discussed both possibilities.'],
 ['Students preparing a poster on @ had to choose a headline.','Their first draft simply stated that %.','The teacher asked them to identify the source of that claim.','They added the name of the survey to the headline.','The revised wording made the origin of the information clear.'],
 ['An exhibition on @ featured an interactive display.','It invited visitors to explain why %.','Each visitor could choose between two accounts of the change.','A screen then displayed the proportion choosing each account.','The figures were updated after every vote.']
];
const tangents=['The building was designed by a local architect.','The university team won its first rowing medal last year.','The cafeteria now serves breakfast at weekends.','The publisher recently replaced its office furniture.','The city is also known for its medieval gates.','The railway station has a new clock tower.','The annual concert sold out in a single afternoon.','The region exports large quantities of fruit.'];
function paragraph(c,k,odd,form){
 const [t,o,,a,b]=c;
 const render=x=>x.replace('@',t).replace('%',o).replace('$',a).replace('&',b);
 const lines=patterns[k%8].map(render);
 if(odd){
  const index=(form*3+k*2+Math.floor(form/5))%5;
  lines.pop();
  lines.splice(index,0,tangents[(k+form)%8]);
  return ['Which sentence interrupts the flow?\n'+lines.map((s,i)=>'('+labels[i]+') '+s).join(' '),[labels[index],...labels.filter((_,i)=>i!==index)],'The digression about "'+lines[index]+'" is unrelated to '+t+'.'];
 }
 const gap=[2,3,1,2,2,3,2,3][k%8];
 const correct=lines[gap];lines[gap]='___';
 const wrong=['The authors had never considered this subject.','In fact, no such project had ever existed.','The event was cancelled long before it began.','For this reason the original evidence was destroyed.','The only question concerned the price of admission.','As a result, no one had access to either account.','The participants refused to discuss the subject at all.','The organisers had already decided to abandon the project.'];
 return ['Complete the paragraph.\n'+lines.join(' '),[correct,...[0,1,3,6].map(n=>wrong[(k+n)%8])],'The missing sentence connects "'+lines[gap-1]+'" with "'+lines[gap+1]+'".'];
}
function restate(c,k){
 const o=c[1];
 const pairs=[
 ['Only after the review did the team realise that '+o+'.','The team did not know that '+o+' until the review had taken place.'],
 ['The team has yet to establish whether '+o+'.','The team is still unsure whether '+o+'.'],
 ['According to the authors, it is quite likely that '+o+'.','The authors consider it probable that '+o+'.'],
 ['No one except the editor doubted that '+o+'.','The editor alone questioned the claim that '+o+'.'],
 ['The researchers were unable to account for the fact that '+o+'.','The researchers could not explain why '+o+'.'],
 ['Had we checked the figures earlier, we would have noticed that '+o+'.','We failed to notice that '+o+' because we did not check the figures sooner.'],
 ['The records leave no doubt that '+o+'.','The records provide conclusive evidence that '+o+'.']
 ];
 const j=k%7;
 return ['Choose the closest meaning.\n'+pairs[j][0],[0,1,3,4,5].map(n=>pairs[(n+j)%7][1]),'Match the certainty, cause and time reference in both sentences.'];
}
const domainKeys=['YDT','YDS',...Object.keys(fields)];
const planFor=d=>plans[d]||plans['YÖKDİL'];
function section(domain,index){
 for(const [type,count] of Object.entries(planFor(domain))){
  if(index<count)return [type,index];
  index-=count;
 }
}
function question(id){
 const m=/^xp([0-4])-(\d+)-(\d+)$/.exec(id);
 if(!m)return;
 const domain=domainKeys[+m[1]],form=+m[2],index=+m[3];
 if(form>=50||index>=80)return;
 const [name,i]=section(domain,index),pool=cases[domain],s=Object.keys(planFor(domain)).indexOf(name);
 const pick=(n,offset=0)=>pool[(form*7+s*4+n+offset)%pool.length];
 const blockSize=domain==='YDS'?4:3;
 const k=i+form*5;
 const c=pick(i);
 let value;
 switch(name){
  case 'Grammar':
  case 'Vocabulary':{
   const list=name==='Grammar'?grammar:vocab;
   if(name==='Vocabulary'&&i%2===0){
    const [prompt,...rest]=specialised[domain][(form*(domain==='YDT'?4:3)+i/2)%specialised[domain].length];
    value=[prompt,rest.slice(0,5),rest[5]];break;
   }
   const [prompt,...rest]=list[(form*11+i)%list.length];
   value=[prompt.replace('@',c[0]),rest.slice(0,5),rest[5]];break;
  }
  case 'Completion':{
   const [stem,...options]=completions[(form*3+i)%completions.length];
   value=[stem.replace('@',c[0])+' ___',options,'Read the two clauses together. The opening construction determines the link.'];break;
  }
  case 'Cloze':value=cloze(pick(Math.floor(i/5)),form+Math.floor(i/5)*2,i%5);break;
  case 'Reading':{
   const group=Math.floor(i/blockSize);
   value=reading(pick(group), (group+form)%5,i%blockSize);break;
  }
  case 'EnglishToTurkish':case 'TurkishToEnglish':{
   const offset=name==='EnglishToTurkish'?0:6;
   value=translation(pool[(form*7+i+offset)%15],k+offset,!offset);break;
  }
  case 'Coherence':case 'Paragraph':value=paragraph(c,k,name==='Coherence',form);break;
  case 'Restatement':value=restate(c,k);break;
  case 'Dialogue':case 'Situation':{
   const j=(form*3+i+(name==='Situation'?5:0))%10;
   const [scenario,...options]=discourse[j];
   value=[name==='Dialogue'?'At a seminar on '+c[0]+'.\nA: '+dialoguePrompts[j]+'\nB: ___':'During a project on '+c[0]+', you face this situation. '+scenario+' What do you say?',options,scenario];break;
  }
 }
 const [prompt,options,why]=value;
 return {id,name,prompt,options,why,domain};
}
function select(target,field,form,n){
 const domain=target==='YÖKDİL'?field:target;
 const d=domainKeys.indexOf(domain);
 if(d<0||!Number.isInteger(form)||form<1||form>50||![6,20,80].includes(n))throw RangeError('Invalid practice paper');
 let offset=0;
 const slots=[];
 // Keep complete cloze and reading groups on the full paper. Mini papers sample each skill.
 const short=n===6?['Vocabulary','Grammar','Completion','Reading','EnglishToTurkish','Coherence']:null;
 const counts=target==='YDT'?[2,2,1,2,3,1,1,1,1,2,2,2]:target==='YDS'?[2,3,2,2,1,1,4,1,1,1,2]:[2,4,2,3,2,2,1,1,3];
 Object.entries(planFor(domain)).forEach(([name,count],i)=>{
  const total=n===80?count:short?Number(short.includes(name)):counts[i];
  const start=n===80?0:name==='Reading'&&!short?((form-1)%5)*total:(form-1)%(count-total+1);
  for(let j=0;j<total;j++)slots.push('xp'+d+'-'+(form-1)+'-'+(offset+start+j));
  offset+=count;
 });
 return slots;
}
const api={plans,fields,question,select};
if(typeof module!=='undefined')module.exports=api;else global.IYEPapers=api;
})(globalThis);
