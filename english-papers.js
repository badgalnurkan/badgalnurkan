'use strict';
// Original practice scenarios. Append rows rather than reordering them: saved IDs encode their positions.
(function(global){
const fields={science:['Fen Bilimleri','Science'],health:['Sağlık Bilimleri','Health Sciences'],social:['Sosyal Bilimler','Social Sciences']};
const plans={
 YDT:{Vocabulary:5,Grammar:10,Cloze:5,Completion:8,Reading:15,Dialogue:5,Restatement:5,Situation:5,Paragraph:5,EnglishToTurkish:6,TurkishToEnglish:6,Coherence:5},
 YDS:{Vocabulary:6,Grammar:10,Cloze:10,Completion:10,EnglishToTurkish:3,TurkishToEnglish:3,Reading:20,Dialogue:5,Restatement:4,Paragraph:4,Coherence:5},
 'YÖKDİL':{Vocabulary:6,Grammar:14,Cloze:10,Completion:11,EnglishToTurkish:6,TurkishToEnglish:6,Paragraph:6,Coherence:6,Reading:15}
};
// ÖSYM question-type labels in booklet order. Internal keys stay stable because
// saved paper IDs and old attempts encode their positions in these plans.
const types={
 Vocabulary:['Kelime Bilgisi','Vocabulary'],
 Grammar:['Dil Bilgisi','Grammar'],
 Cloze:['Cloze Test','Cloze Test'],
 Completion:['Cümle Tamamlama','Sentence Completion'],
 Reading:['Okuma Parçaları','Reading Comprehension'],
 Dialogue:['Diyalog Tamamlama','Dialogue Completion'],
 Restatement:['Anlamca En Yakın Cümle','Restatement'],
 Situation:['Duruma Uygun İfade','Situation'],
 Paragraph:['Paragraf Tamamlama','Paragraph Completion'],
 EnglishToTurkish:['İngilizceden Türkçeye Çeviri','English to Turkish Translation'],
 TurkishToEnglish:['Türkçeden İngilizceye Çeviri','Turkish to English Translation'],
 Coherence:['Anlam Bütünlüğünü Bozan Cümle','Irrelevant Sentence']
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
The two research groups worked ___ on the project on @, sharing only their final results.|independently|deliberately|reluctantly|previously|temporarily|Sharing only final results means they worked separately.
The report on @ was criticised because its conclusion went far beyond what the available evidence could ___.|support|prevent|postpone|replace|conceal|Evidence supports a conclusion.
Data from the survey on @ were not detailed enough to ___ between the two possible explanations.|distinguish|confuse|combine|promote|repeat|Distinguish between two explanations means tell them apart.
The committee refused to fund the project on @ until the team agreed to ___ the scope of its research.|narrow|expand|ignore|announce|duplicate|Agreeing to reduce the scope satisfied the committee.
It would be ___ to draw firm conclusions about @ from such a small sample.|misleading|reasonable|necessary|promising|beneficial|A small sample does not justify firm conclusions.
The new report on @ puts forward a convincing ___ for the sudden change in the figures.|explanation|replacement|instruction|condition|permission|Explanation for a change accounts for it.
Because the two datasets on @ were collected differently, any direct comparison should be treated with ___.|caution|enthusiasm|urgency|relief|approval|Different methods call for care in comparison.
The authors of the review on @ were asked to ___ their claim after readers pointed out an error.|withdraw|publish|expand|celebrate|translate|Withdrawing a claim means taking it back.
A number of minor errors in the report on @ do not ___ the overall value of its findings.|diminish|emphasise|confirm|strengthen|reveal|Minor errors reduce, but do not destroy, the value.
The committee postponed its decision on @ until the missing records had been ___.|examined|ignored|invented|deleted|shortened|Records are examined before a decision is made.
When interviewing participants about @, the researchers considered whether the wording of their questions had ___ the answers they received.|influenced|prohibited|forbidden|prevented|deserved|Question wording can affect answers.
The latest figures on @ are not yet final; they are still ___ to small changes in the method used.|sensitive|resistant|indifferent|opposed|superior|Sensitive figures change when the method changes.
The handbook on @ offers clear guidance to beginners and experienced researchers ___.|alike|alone|instead|apart|otherwise|Alike means both groups equally.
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
The report on @, ___ last month, was based on interviews with local residents.|published|publishing|to publish|publish|having published|The report received the action, so a passive participle is needed.
The team studying @ would have finished earlier ___ they had not lost part of the dataset.|if|unless|although|despite|because of|A past unreal condition uses if plus the past perfect.
The archive on @ is said ___ more than a century ago.|to have been established|to establish|established|establishing|to be establishing|The passive perfect infinitive reports an earlier passive event.
The findings on @ were so unexpected that the researchers decided ___ the experiment again.|to repeat|repeating|repeat|repeated|for repeating|Decide takes a to-infinitive.
Although the results of the study on @ were promising, the authors warned ___ drawing firm conclusions.|against|from|to|about|for|Warn against something or warn against doing something.
The research group on @ has been asked to provide ___ information about its methods.|further|farther|more further|most|furthermore|Further means additional; farther refers to physical distance.
It was not until the final interview of the study on @ that the team discovered ___ the records had been kept in two separate buildings.|that|which|what|whose|whether|The clause reports a fact, so that introduces it.
The survey on @, ___ participants were selected at random, is often cited as a model study.|whose|which|whom|where|that|Whose shows possession before a noun.
The committee insisted that the data on @ ___ available to other researchers without delay.|be made|were made|are making|make|made|The mandative subjunctive uses be plus a past participle.
By the time the report on @ is published next year, the team ___ the same site for over a decade.|will have been studying|studied|has studied|had studied|will study|Measure duration up to a future point with the future perfect continuous.
Researchers should be careful not to confuse correlation ___ causation when they discuss the findings on @.|with|by|from|for|over|Confuse A with B.
The more carefully the sample for @ is selected, ___ reliable the results are likely to be.|the more|more|the most|most|as much|Use parallel comparatives with the more ... the more ...
There is little evidence ___ the changes in @ were caused by the new policy.|that|which|what|whether|whose|Evidence takes a that-clause when it introduces a fact.
The authors of the study on @ claim that the results ___ by at least three independent teams before publication.|were confirmed|confirmed|have confirming|are confirming|confirm|The results received the action in the past, hence the passive.
The villagers near the site studied for @ had been using the same well for years ___ the researchers arrived to test the water.|before|since|during|in spite of|unless|Before places the arrival after the earlier ongoing activity.
The report on @ recommends that local authorities ___ stricter rules on waste disposal.|introduce|introduces|introduced|will introduce|to introduce|Recommend that takes the mandative base form.
Neither the survey results nor the interviews ___ enough evidence to support the theory about @.|provide|provides|is providing|has provided|was providing|With neither ... nor, the verb agrees with the nearer subject, interviews.
The assistant offered to help us ___ the data on @ before the deadline.|analyse|analysing|analysed|to analysing|analysis|Help takes an object plus a bare infinitive.
Only after the final results on @ had been checked ___ the team willing to announce its conclusion.|was|were|did|had|has|A fronted only after expression triggers subject-auxiliary inversion.
The laboratory where the tests on @ were carried out ___ closed for repairs since Monday.|has been|have been|was being|will be|is being|Since Monday links the lasting state to the present.
The findings of the latest study on @ are consistent with those ___ in the previous report.|reported|reporting|to report|report|having reported|Those reported is a reduced passive relative clause.
Had the researchers studying @ consulted local residents earlier, they ___ several important changes in the area.|might have noticed|might notice|would notice|had noticed|notice|An inverted past unreal conditional needs a modal perfect.
The paper on @ is too technical to be easily understood by readers ___ the field.|outside|without from|beyond of|out of|away|Outside the field means not belonging to that discipline.
What surprised the committee reviewing the study on @ most was the fact ___ the team had kept its records so carefully.|that|what|which|whose|whether|The fact that introduces an appositive clause.
The committee has decided to go ahead with the project on @, ___ the concerns raised by local residents.|despite|although|because|unless|whereas|Despite takes a noun phrase, not a finite clause.
It is believed that the settlement on @ ___ much larger in the past than the surviving ruins suggest.|was|were|has been|is being|being|The past time reference calls for the past simple.
The researchers asked the participants to describe ___ they had noticed during the experiment on @.|what|that|which|whose|whether|What introduces the object of describe.
So rapidly ___ the technology behind the project on @ that the rules soon became outdated.|did the technology change|the technology changed|changed the technology|the technology did change|was the technology changing|A fronted so rapidly expression requires auxiliary inversion.
If the funding for @ ___ next month, the team will have to delay its fieldwork.|is not renewed|will not renew|does not renewed|not renews|will not be renewed|A first conditional uses the present simple in the if-clause.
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
 'examining|examined|to be examined|examine|were examining','on|at|by|to|off','revealed|has revealing|reveal|was revealed|was revealing to','Rather|Other|More|Less|Better','will begin|began|had begun|would have begun|has begun'],
 [`Despite the attention given to ${t}, the evidence remains incomplete. A study published last year (1) ___ that ${o}. The researchers could not (2) ___ why the change had occurred, since ${a}. (3) ___ the results were encouraging, they warned that the study had covered only one area. A follow-up project is needed (4) ___ the same conditions can be tested elsewhere. The team has also recommended that local data (5) ___ openly alongside the final report.`,
 'found|has found|finds|will find|was found','explain|explaining|explained|to explain|explains','Although|Because|Unless|So that|Even if','so that|despite|unless|whereas|in spite of','be made available|was made available|are making available|may made available|to be made available'],
 [`Interest in ${t} has increased since researchers reported that ${o}. One explanation offered for this pattern is that ${a}. (1) ___, not everyone agrees with that interpretation. Critics point out that ${b}, which makes it harder to isolate a single cause. They are also concerned about the way the data (2) ___ at the beginning of the project. For this reason, (3) ___ further evidence emerges, the findings should be treated cautiously. The research team has promised (4) ___ all of its original records so that other scientists can (5) ___ the analysis.`,
 'However|Therefore|For instance|Likewise|In addition','were collected|collected|was collected|are collecting|have collecting','until|since|despite|because of|whereas','to publish|publishing|publish|published|having published','check|to check|checking|checked|be check'],
 [`A team analysing ${t} (1) ___ that ${o}. At first, the researchers assumed that ${a}. (2) ___, when they examined the data more closely, they found that ${b}. This discovery led them to question their original assumption. The team now plans to repeat the study with a larger sample so that the results (3) ___ more reliably. They also admit that they (4) ___ the limitations of the original design more carefully. Finally, they suggest that future reports (5) ___ the raw data as well as their conclusions.`,
 'observed|observing|was observed|has observing|to observe','However|Therefore|Moreover|For example|Similarly','can be interpreted|can interpret|can be interpreting|can been interpreted|interpreting','should have considered|should consider|must consider|considered|were considered','include|includes|included|will including|to include'],
 [`Before any large-scale study of ${t} could begin, the research team had to (1) ___ a pilot project in two small districts. The pilot showed that ${o}. The team concluded that ${a} was a plausible explanation for the observation. (2) ___, they agreed that more evidence was needed before drawing any firm conclusion. They also noted that ${b}. These observations were (3) ___ by independent researchers who had visited the same sites. Only then (4) ___ that a larger sample would be necessary. The final report therefore recommends (5) ___ the study to include at least five regions.`,
 'carry out|carried out|carrying out|be carried out|to carry out','However|Therefore|For instance|Likewise|In other words','confirmed|confirming|confirm|to confirm|have confirmed','did the team realise|the team realised|the team did realise|had the team realise|the team has realised','expanding|to expand|expand|expanded|expansion']
 ];
 const [passage,...items]=passages[variant%8],options=items[pos].split('|');
 return [passage+'\nWhich option fits gap ('+(pos+1)+')?',options,'Read the whole sentence around gap '+(pos+1)+'. The missing expression is "'+options[0]+'".'];
}
function reading(c,style,pos,frame=0){
 const [t,o,,a,b]=c;
 const frames=[
  'A short summary of the work was later posted on the institute website.',
  'The study was also discussed at a meeting of local researchers.',
  'A subsequent newsletter invited readers to comment on the findings.',
  'The original documents are now available in the institute archive.'
 ];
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
 const reasons=[
  'The passage stresses that '+focus[style]+'.',
  'The passage notes a complication: '+b+'.',
  'The proposed next step is to '+action[style]+'.',
  'In this context, "'+terms[style]+'" means '+definitions[style]+'.'
 ];
 return [introductions[style]+' '+frames[frame%frames.length]+'\n'+stem,options,reasons[pos]];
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
 [`It is still uncertain whether the following claim is true: ${o}.`,`Şu iddianın doğru olup olmadığı hâlâ belirsiz: ${z}.`],
 [`The results suggest that ${o}.`,`Sonuçlar şuna işaret ediyor: ${z}.`],
 [`The second analysis produced a different conclusion: ${o}.`,`İkinci analiz farklı bir sonuç ortaya koydu: ${z}.`],
 [`It is widely believed that ${o}.`,`Yaygın olarak şuna inanılmaktadır: ${z}.`],
 [`The researchers were surprised by the finding that ${o}.`,`Araştırmacılar şu bulgu karşısında şaşırdı: ${z}.`],
 [`The data provide no clear evidence that ${o}.`,`Veriler şu konuda net bir kanıt sunmuyor: ${z}.`],
 [`Further research is needed before we can conclude that ${o}.`,`Şu sonuca varmadan önce daha fazla araştırmaya ihtiyaç var: ${z}.`],
 [`The authors acknowledge that ${o}.`,`Yazarlar şunu kabul ediyor: ${z}.`],
 [`Not all the evidence supports the claim that ${o}.`,`Tüm kanıtlar şu iddiayı desteklemiyor: ${z}.`]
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
The team studying @ had to revise its original hypothesis after|the first results failed to support it.|the first results supported it exactly as expected.|the research received widespread praise.|the members agreed to cancel the project.|the funding was increased without conditions.
The report on @ was received with considerable interest, partly because|it challenged a widely accepted view.|it repeated the conclusions of every previous study.|its authors refused to discuss their methods.|it contained no evidence at all.|it had been written in a very short time.
Unless the archive on @ is properly catalogued,|many important documents may remain unnoticed.|all of its contents will be easy to find.|researchers will have no difficulty locating records.|every document will be restored automatically.|the collection will certainly be destroyed.
The first survey on @ was carried out in 2010, whereas|the second took place a decade later.|the second was completed in 2010 as well.|both surveys took place in the same year.|it was the only survey ever conducted.|the second used exactly the same questions.
The new rules on @ will take effect next month,|once they have been approved by the council.|as soon as they were rejected last year.|until the council has rejected them.|before they were written.|if nobody had reviewed them.
Some authors have argued that the evidence for @ is weak,|while others insist that it is conclusive.|so they all agree that it is conclusive.|which is why no one has studied it before.|unless the evidence disappears completely.|because every researcher has rejected it.
The training programme on @ was designed for new staff,|many of whom had no previous laboratory experience.|all of whom had worked there for twenty years.|which was attended only by senior managers.|that nobody was allowed to attend.|whose members had all retired.
The first results of the study on @ were not entirely consistent; ___, the team repeated the experiment with a larger sample.|consequently|meanwhile|for example|in contrast|otherwise|Consequently introduces the result of the inconsistency.
Not only did the new method reduce the cost of studying @,|but it also improved the accuracy of the results.|but it also made the results less reliable.|so it also increased the cost.|and it also prevented any comparison.|yet it also made accuracy worse.
The committee agreed to publish the report on @ on condition that|all personal data be removed first.|all personal data was published first.|the authors refused to check the figures.|no one could read the report.|the data would be lost immediately.
The students were asked to summarise the article on @ in their own words,|rather than copy whole sentences from it.|so they copied it word for word.|in order to copy every sentence.|which copying was allowed.|because copying was encouraged.
Although the samples from @ were stored at the recommended temperature,|some of them deteriorated before they could be analysed.|all of them remained in perfect condition.|the laboratory was closed for the weekend.|the researchers used new equipment.|the temperature was recorded every hour.
The museum's decision to lend objects from its exhibition on @ abroad was welcomed by the public,|even though some experts feared the objects might be damaged in transit.|because the objects had never been moved before.|so that the objects could stay in storage.|unless the objects were insured.|in case the objects were lost.
The number of applications for the course on @ rose sharply last year,|mainly because the university began offering evening classes.|so the university decided to cancel the course.|although the course had only just opened.|unless the students were informed.|which the students had not expected.
The researchers compared the two sets of figures from the study on @ carefully,|only to discover that one of them contained several typing errors.|so they decided not to check them.|which they had already corrected.|because both sets were identical.|in order to ignore the differences.
The guidebook on @ is written in a simple style,|so that even readers with little background knowledge can follow it.|so that only specialists can understand it.|in case readers have no interest in the subject.|unless readers already know the field.|although nobody can understand it.
The panel recommended that the museum delay the exhibition on @ until|every label had been checked for accuracy.|every label was printing quickly.|the visitors had left the building.|the objects were being borrowed.|the catalogue will be written again.
The archive on @ attracts researchers from many countries,|many of whom travel long distances to consult its records.|none of whom are interested in its contents.|which is why it is never visited.|whose records are all lost.|that nobody can read.
It was only when the results of @ were analysed that the team realised|how seriously the method had affected the outcome.|that the outcome has been affecting the method since.|how the method was affecting the outcome since.|what the method had been affected by the outcome.|which the outcome was affected the method.
The old records on @ are difficult to read because|the ink has faded in many places.|the paper is completely new.|the handwriting is too clear.|the pages are all blank.|the language is modern English.
The first estimates suggested that the project on @ would cost far more than expected; ___, the final cost was much lower.|however|therefore|for instance|in addition|otherwise|However signals a contrast with the first estimate.
Scientists studying @ have called for more detailed records,|without which it will be difficult to test the hypothesis.|with which the hypothesis will be proved immediately.|which will make research impossible.|that will prevent any further study.|whose records have all disappeared.
The lecture on @ was cancelled at the last minute,|so the organisers apologised to everyone who had already arrived.|because everyone had already arrived.|unless the organisers apologised.|which everyone had already arrived.|in case the organisers apologised.
A second edition of the book on @ will be published next year,|by which time the authors hope to have added new material.|by which time the authors had added new material.|which time the authors have added new material.|that time the authors add new material.|whose time the authors will add new material.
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
A junior colleague wants to submit a draft without checking the references.|Could we verify the references before we submit it?|The draft is already quite long.|Let us remove all the citations.|We can submit it without the bibliography.|The title needs a shorter version.
A reader asks what the vertical axis of a chart measures.|The vertical axis shows the percentage of respondents.|The chart was designed last month.|All the data came from one school.|The horizontal axis lists the years.|We could remove the axis labels.
A student is not sure whether a statistic comes from a reliable source.|Let us check the original report before using the figure.|The figure looks convincing enough.|We can invent a source for it.|Statistics are always correct.|The report is too long to read.
A team member worries that a small sample may limit the study.|We should state the limitation clearly in the report.|Let us hide the sample size.|A smaller sample is always better.|The readers will never notice.|We can remove the methods section.
A presenter wants to make a complicated result easier to understand.|Why not use a simple diagram and explain each step?|Use more technical terms instead.|Read the equations aloud slowly.|Remove all the numbers from the slide.|I suggest making the audience wait.
A colleague suggests publishing the same data in two journals without mentioning it.|We must tell both editors about the earlier submission.|That is a good way to save time.|Let us publish before anyone checks.|No journal will ever notice.|We can change the author names.
A visitor asks why a historical building was closed for repair.|The roof was damaged in last winter's storms.|The building was built many years ago.|It has always been open to visitors.|The tickets are sold online.|The museum shop opens at nine.
`);
const dialoguePrompts=['Can we say this proves the cause?','Which years do these bars cover?','Where can I read the original study?','Should those names appear in public?','Can we compare tonnes with kilograms directly?','Why might this result be specific to our region?','How can another team repeat our study?','How do I separate the finding from the explanation?','Can I have another day to check this result?','How do I explain this term to a beginner?','Can we submit the draft without checking the references?','What does the vertical axis of this chart measure?','Can we trust this statistic without checking its source?','Does a small sample make our conclusion less reliable?','How can I make this complicated result easier to understand?','Should we submit the same data to another journal without telling them?','Why has the historical building been closed for repair?'];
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
function paragraph(c,k,odd,variant=0){
 const [t,o,,a,b]=c;
 const render=x=>x.replace('@',t).replace('%',o).replace('$',a).replace('&',b);
 const lines=patterns[k%8].map(render);
 if(odd){
  const index=[0,2,4][variant%3];
  lines.pop();
  lines.splice(index,0,tangents[(k+variant*3)%tangents.length]);
  return ['Which sentence interrupts the flow?\n'+lines.map((s,i)=>'('+labels[i]+') '+s).join(' '),[labels[index],...labels.filter((_,i)=>i!==index)],'The digression about "'+lines[index]+'" is unrelated to '+t+'.'];
 }
 const gap=[1,2,3][variant%3];
 const correct=lines[gap];lines[gap]='___';
 const wrong=['The authors had never considered this subject.','In fact, no such project had ever existed.','The event was cancelled long before it began.','For this reason the original evidence was destroyed.','The only question concerned the price of admission.','As a result, no one had access to either account.','The participants refused to discuss the subject at all.','The organisers had already decided to abandon the project.'];
 return ['Complete the paragraph.\n'+lines.join(' '),[correct,...[0,1,3,6].map(n=>wrong[(k+n+variant)%8])],'The missing sentence connects "'+lines[gap-1]+'" with "'+lines[gap+1]+'".'];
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
 ['The records leave no doubt that '+o+'.','The records provide conclusive evidence that '+o+'.'],
 ['The team apparently failed to notice that '+o+'.','It seems that the team did not notice that '+o+'.'],
 ['Although '+o+', the committee rejected the proposal.','The committee rejected the proposal despite the fact that '+o+'.'],
 ['It is possible that '+o+'.','There is a possibility that '+o+'.'],
 ['The authors claim that '+o+', but they provide no evidence.','The authors provide no evidence for their claim that '+o+'.'],
 ['The results were checked before they were published, although '+o+'.','Despite the fact that '+o+', the results were checked before publication.'],
 ['The researchers expected the change to occur earlier. In fact, '+o+'.','Contrary to the researchers\' expectations, '+o+'.'],
 ['The report does not explain why '+o+'.','The report offers no explanation for why '+o+'.'],
 ['It is unlikely that '+o+'.','There is little likelihood that '+o+'.'],
 ['The researchers were unable to determine whether '+o+'.','The researchers could not establish whether '+o+'.'],
 ['The new measures are intended to ensure that '+o+'.','The purpose of the new measures is to ensure that '+o+'.'],
 ['The report\'s conclusion was based on the observation that '+o+'.','The conclusion of the report rested on the observation that '+o+'.']
 ];
 const j=k%pairs.length;
 return ['Choose the closest meaning.\n'+pairs[j][0],[0,1,3,4,5].map(n=>pairs[(n+j)%pairs.length][1]),'Match the certainty, cause and time reference in both sentences.'];
}
const domainKeys=['YDT','YDS',...Object.keys(fields)];
const planFor=d=>d==='general'?plans.YDT:plans[d]||plans['YÖKDİL'];
const vocabPools={};
for(const domain of domainKeys){
 // YDT vocabulary covers everyday and school contexts, so the general pool is
 // already appropriate. Academic and field papers also use discipline items.
 vocabPools[domain]=domain==='YDT'?[...vocab]:[
  ...specialised[domain].map(([prompt,...rest])=>['In work on @, '+prompt[0].toLowerCase()+prompt.slice(1),...rest]),
  ...vocab
 ];
}
function section(domain,index){
 for(const [type,count] of Object.entries(planFor(domain))){
  if(index<count)return [type,index];
  index-=count;
 }
}
function sectionsFor(target,field,ids){
 const domain=target==='YÖKDİL'?field:target;
 if(!domain||!(target==='YÖKDİL'?Object.hasOwn(fields,field):Object.hasOwn(plans,domain)))return [];
 const list=[];
 let start=1;
 const counts=ids&&ids.length<80?ids.reduce((out,id)=>{
  const q=question(id);
  if(q)out[q.name]=(out[q.name]||0)+1;
  return out;
 },{}):planFor(domain);
 for(const [name,count] of Object.entries(counts)){
  list.push({name,count,start,end:start+count-1,label:types[name]||[name,name],field:target==='YÖKDİL'?field:null});
  start+=count;
 }
 return list;
}
function sectionAt(target,field,index){
 const domain=target==='YÖKDİL'?field:target;
 if(!Number.isInteger(index)||index<0||index>=80)return null;
 if(!(target==='YÖKDİL'?Object.hasOwn(fields,field):Object.hasOwn(plans,domain)))return null;
 return section(domain,index);
}
// Short tests have their own question families. Each block of four forms
// covers all its variants. Thirteen blocks fit into fifteen topic contexts.
cases.general=rows(`
shared kitchens|fewer meals went to waste|daha az yemek ziyan oldu|people shared ingredients|the portions were smaller
commuting|workers arrived earlier|çalışanlar daha erken geldi|a new bus service began|the morning rush started later
weekend markets|customers bought more fruit|müşteriler daha fazla meyve aldı|prices fell|new stalls opened
swimming lessons|more children joined the course|kursa daha fazla çocuk katıldı|fees were reduced|the pool opened earlier
community choirs|more singers attended rehearsals|provalara daha fazla şarkıcı katıldı|the group moved indoors|the rehearsal day changed
pet care|more owners used the local park|daha fazla hayvan sahibi yerel parkı kullandı|the park added water bowls|a new path opened
train travel|passengers made fewer complaints|yolcular daha az şikâyette bulundu|trains ran on time|tickets became cheaper
home baking|families made more bread|aileler daha fazla ekmek yaptı|a shop began selling flour|a local baker offered lessons
language learning|learners made fewer spelling mistakes|öğrenciler daha az yazım hatası yaptı|the class kept word lists|the texts became shorter
school lunches|more pupils ate at school|daha fazla öğrenci okulda yemek yedi|the menu changed|a new dining room opened
evening walks|walkers took longer routes|yürüyüşçüler daha uzun yollar seçti|the paths were better lit|the evenings were warmer
music streaming|listeners discovered more artists|dinleyiciler daha fazla sanatçı keşfetti|the app added playlists|a festival took place
flat sharing|tenants paid less for electricity|kiracılar elektriğe daha az para ödedi|the building was insulated|prices fell
public libraries|children borrowed more comics|çocuklar daha fazla çizgi roman ödünç aldı|the shelves were lower|new titles arrived
street markets|visitors stayed longer|ziyaretçiler daha uzun süre kaldı|the council added benches|the weather improved
`);
const shortItems={
 Vocabulary:rows(`
The reviewers of the article on @ asked the author to ___ a vague term by giving its precise definition.|clarify|conceal|misquote|overlook|complicate|A precise definition makes a term clearer.
The two estimates for @ were almost identical. The difference was barely ___.|noticeable|enormous|deliberate|compulsory|unanimous|Barely noticeable means very hard to detect.
The editor cut repeated examples from the chapter on @ to make it more ___.|concise|repetitive|lengthy|ambiguous|inaccurate|Removing repetition reduces length.
The grant for the study of @ is ___ for travel only. It cannot be spent on equipment.|earmarked|mistaken|exchanged|blamed|praised|Earmark money for a purpose means reserve it.
The original records on @ are missing. Can anyone ___ their disappearance by explaining what happened?|account for|take after|put up with|look forward to|bring about|To account for something is to explain it.
The archive on @ is open to all, with no fee or registration. Access is ___.|unrestricted|confidential|prohibited|exclusive|compulsory|There are no restrictions on access.
The new index of articles on @ lets students ___ a title in seconds instead of searching every shelf.|locate|misplace|abandon|overlook|discard|The index helps readers find a title.
The team working on @ kept a second copy as a ___ against accidental loss.|safeguard|penalty|protest|cause|substitute|A safeguard protects against a risk.
The report on @ offers no evidence for its main claim. That claim remains ___.|unsupported|proven|verified|confirmed|documented in detail|There is no supporting evidence.
An entire page was accidentally ___ from the printed guide to @. The text jumps from page 8 to page 10.|omitted|repeated|extended|underlined|inserted|Page 9 is missing.
The interview about @ was recorded word for word. The written version is a ___ transcript.|verbatim|partial|fictional|condensed|summarised|Verbatim means in the original words.
The two reports on @ cannot both be correct. Their conclusions are mutually ___.|incompatible|supportive|beneficial|consistent|dependent|Incompatible conclusions cannot both be true.
`),
 Grammar:rows(`
Neither of the two articles on @ ___ a list of references when I read them last night.|contained|has contained|will contain|is containing|has been containing|Last night specifies a finished past time.
The author ___ book on @ won first prize will visit us tomorrow.|whose|whom|which|who|what|Whose shows that the book belongs to the author.
If the editor had checked the dates in the chapter on @, she ___ the error before publication last week.|would have noticed|will notice|notices|is noticing|has noticed|The result of an unreal past condition takes a modal perfect.
Not once during yesterday's discussion of @ ___ the chair interrupt a speaker.|did|has|was|had|is|Fronted not once requires inversion with did before the base verb.
The report on @ is worth ___ even if you disagree with the author.|reading|to read|read|to reading|have read|Worth takes the -ing form here.
The more carefully the figures on @ are checked, ___ errors will remain.|the fewer|fewest|fewer than|the least|the fewest|Pair the two comparatives. Errors is countable.
The article on @ was written in English ___ it could reach readers in many countries.|so that|because of|in order to|despite|in spite of|So that introduces a purpose clause with a subject and verb.
The editor asked me where I ___ the data on @ the previous year.|had found|am finding|will find|have found|am about to find|An indirect question keeps statement order and the earlier event takes past perfect.
The report on @, ___ appeared last week, contains six maps.|which|that|whose|what|whom|A non-defining relative clause about a thing takes which here.
Students must refrain ___ sharing private records from the study of @.|from|to|by|at|with|Refrain from is followed by a gerund.
No sooner had the lecture on @ started ___ the fire alarm rang.|than|when|while|since|as|No sooner pairs with than.
By this time next year, the editors ___ all six volumes on @.|will have published|had published|were publishing|have published|published|The deadline is in the future.
Only one of the chapters on @ ___ available online at present.|is|are|were|have been|being|One is the singular head of the subject.
The editor had the figures on @ ___ by an independent statistician.|checked|checking|to check|check|checks|Have something done takes a past participle.
The author apologised for ___ two sources from the bibliography on @.|omitting|omit|to omit|omits|have omitted|For is a preposition and takes a gerund.
The interview on @ was cancelled ___ a sudden power cut.|because of|because|even though|so that|whereas|Because of introduces a noun phrase giving the cause.
___ the data on @ were incomplete, the editor still accepted the paper.|Although|Despite|In spite of|During|Because of|Although introduces a finite clause expressing contrast.
Each of the researchers studying @ ___ required to sign a form before yesterday's meeting.|was|were|are|have been|being|Each is singular and yesterday sets past time.
The author of the guide to @ suggested ___ a glossary to help new readers.|adding|to add|add|adds|to adding|Suggest takes a gerund when the proposed action immediately follows.
It was the final chart in the report on @ ___ led the reviewers to change their minds.|that|whom|whose|what|where|The cleft sentence uses it was ... that.
`),
 Completion:rows(`
If the only surviving copy of the report on @ were lost,|we would have no copy left to consult.|every copy would remain safely on the shelf.|two original copies would still exist.|that very copy would still be available.|the only copy would remain intact in its box.|The condition rules out access to a surviving copy.
The author provided a glossary for the chapter on @ in order to|help readers understand technical terms.|readers could understand each term.|helping readers with the terminology.|the readers understood the terms.|that readers might use it.|In order to takes the base form of a verb.
The editor of the journal on @ could not decide whether|to publish the paper now or wait for more evidence.|the publication of the paper.|publishing the paper yesterday.|the paper to be published.|about the paper.|Whether to ... or presents a choice.
By the time the lecture on @ ended yesterday,|the audience had already left the hall.|the visitors will arrive tomorrow.|the lecture has not started yet.|the audience is arriving next week.|the speaker will have begun tomorrow.|The earlier of two past actions takes the past perfect.
The first survey on @ included no one under eighteen, so|it provides no direct responses from children.|all respondents were schoolchildren under ten.|half the sample was aged twelve.|most answers came from toddlers.|the youngest participant was six.|The age limit excludes responses from children.
As soon as the new guide to @ is released next week,|the library will put a copy on display.|the library put it on display last year.|the release took place a century ago.|the library had already closed in 1980.|the new guide was released in 1990.|A future time clause uses the present with a future main clause.
The workshop on @ was so popular that|the organisers had to find a larger room.|to require a bigger venue.|because of its large audience.|despite the number of visitors.|the need for extra seats.|So ... that introduces a result clause.
The only way to read the locked file on @ is|to enter the correct password.|unless you have the key.|so that the file opens.|because access is restricted.|if opening the document.|The infinitive specifies the method.
Instead of relying on a summary of the paper on @,|the student read the original article.|the student consulted only that summary.|the student used the summary as the sole source.|the summary was the only text the student read.|the student ignored everything except the summary.|Instead of indicates a different choice.
The reviewers rejected the paper on @ on the grounds that|it contained several inaccurate quotations.|despite its poor editing.|to correct the figures.|a lack of reliable evidence.|owing to its length.|On the grounds that requires a complete clause.
The new catalogue of material on @ makes it possible|to find documents by year.|finding records by date.|that locate the books.|of finding a volume.|for search the collection.|Make it possible to takes a base verb.
The survey of @ was restricted to one town, which means that|no other town was included.|every town in the country took part.|it covered at least ten towns.|it excluded the only town it studied.|it was conducted in every capital city.|Restricted to one town excludes the others.
The lecturer repeated the definition of @ more slowly so as to|give the class time to take notes.|the students wrote it down.|allowing for more questions.|because the room was noisy.|that everyone could hear.|So as to takes the base form.
The researchers cannot finish their review of @ without|examining the last two reports.|they examine the records.|to examine the last report.|unless the data arrive.|examine the sources.|Without takes a noun or gerund.
What interested me most about the exhibition on @ was|how the organisers displayed the evidence.|because of the exhibits on the wall.|to showing the original material.|with the arrangement of the room.|although the exhibits were old.|The how clause describes what was interesting.
The archivist will lend us the file on @ on condition that|we return it by Friday.|to bring it back tomorrow.|returning the folder next week.|in case of a late return.|despite a strict deadline.|On condition that introduces a full clause.
`)
};
function shortReading([t,o,,a,b],j,pos){
 if(pos===4){
  const [text,question,answer,...wrong]=[
   [`An article on ${t} stated that ${o}. In the first draft, the writer presented this as a direct result of one change: ${a}. After learning that ${b}, she replaced "caused" with "coincided with".`,'Why did the writer revise the wording?','Another factor could also explain the observation.','She wanted to claim a stronger causal link.','She found the dates had been printed incorrectly.','She decided to remove every reference to the change.','The two factors were proved to be unrelated.'],
   [`A radio programme on ${t} received many messages after reporting that ${o}. The host read only messages that agreed with the claim that ${a}. Other listeners wrote to say that ${b}, but their messages were left out.`,'What is the main weakness of the broadcast?','It presented only one side of the discussion.','It gave equal time to incompatible accounts.','It failed to mention the initial finding.','It included no listener feedback at all.','It relied entirely on recordings made abroad.'],
   [`A class preparing a poster about ${t} learnt that ${o}. The students put this finding in the centre. They placed two suggestions below it: ${a}, and ${b}. A dotted line links each suggestion to the finding. A note says that neither link has been tested.`,'What do the dotted lines represent?','Possible explanations awaiting evidence.','Changes already shown to be impossible.','Two dates missing from the records.','Measurements that were taken twice.','Causes confirmed by controlled experiments.'],
   [`Two summaries of a project on ${t} both say that ${o}. One suggests that ${a}. The other suggests that ${b}. When asked to check whether the summaries drew on separate observations, a student traced both back to the very same table.`,'What did the student discover?','Both summaries relied on a single set of figures.','Neither summary used any data.','The authors agreed on the cause.','The original figures were no longer available.','Each summary reported an independent experiment.']
  ][j];
  return [text+'\n'+question,[answer,...wrong],answer];
 }
 const [passage,term,definition,problem,action]=[
  [`The exhibition on ${t} initially featured a graph showing that ${o}. Its caption suggested that ${a}. A visitor noted that ${b}. Since the graph alone could not distinguish the two accounts, the curator replaced the caption with a question and invited visitors to propose tests.`,'initially','at first','the graph did not establish which explanation was correct','invite the public to suggest ways to test the explanations'],
  [`For a podcast on ${t}, Sara interviewed five people who agreed that ${o}. They attributed the change to the fact that ${a}. An editor then discovered that all five worked together. To broaden the range of views, Sara spoke to an independent observer, who pointed out that ${b}.`,'broaden','widen','the first interviewees all worked together','consult someone outside the original group'],
  [`A new textbook on ${t} states that ${o}. The author assumes that ${a}. A reviewer found an earlier draft mentioning that ${b}. The author had accidentally deleted this observation while shortening the chapter and has promised to restore it in the next edition.`,'restore','put back','an observation was lost during editing','include the omitted point in the next edition'],
  [`A journalist investigating ${t} was told that ${o}. An official suggested that ${a}. A second source claimed that ${b}. As neither source could provide dates, the journalist decided to consult the original records to establish the sequence of events before writing the article.`,'establish','determine','the sources could not date the events','check the chronology against original documents']
 ][j];
 const items=[
  ['Which finding prompted the discussion?',[cap(o)+'.','There was no difference between the two periods.','A previous measurement error was confirmed.','The initial claim was withdrawn as false.','The change occurred only outside the study period.'],o],
  ['What limitation or problem is mentioned?',[cap(problem)+'.','The records covered the wrong region.','Two sources gave contradictory figures for the same year.','The study was published without the authors’ consent.','The material was available only in translation.'],problem],
  ['What step was taken or planned in response?',['To '+action+'.','To publish the first account as an established fact.','To repeat the measurements in a laboratory.','To remove all discussion of causes.','To commission a survey in another country.'],action],
  ['What does "'+term+'" mean here?',[definition,...(j?['restrict','withdraw','predict','overlook']:['permanently','eventually','recently','repeatedly'])],'The context gives the meaning "'+definition+'".']
 ];
 const [stem,options,why]=items[pos];
 return [passage+'\n'+stem,options,cap(why).replace(/\.?$/,'.')];
}
function shortCloze(t,j,pos,single){
 const [passage,...gaps]=[
  [`A review of ${t} (1) ___ last Friday by a team of editors. The authors supplied a glossary (2) ___ readers could follow the technical discussion.`,'was published|publishes|is publishing|has published|will publish|Last Friday and by a team require a past passive.','so that|in order to|because of|despite|during|A purpose clause follows so that.'],
  [`Ever since the project on ${t} began, the researchers (1) ___ a detailed log. This enables them (2) ___ each decision back to the evidence.`,'have kept|keeps|will keep|is keeping|had keeping|Ever since connects a past starting point to now.','to trace|tracing|trace|traced|to tracing|Enable someone to do something.'],
  [`The paper on ${t}, (1) ___ received an award last year, is now available free of charge. Students can download it without (2) ___ an account.`,'which|that|who|where|whose|A non-defining relative clause refers to the paper.','creating|to create|create|creates|created|Without takes a gerund here.'],
  [`The first collection of records on ${t} was lost (1) ___ a flood in 1998. If the staff had made copies, they (2) ___ the collection the following year.`,'because of|because|although|unless|so that|Because of takes a noun phrase.','could have restored|will restore|can restore|have restored|are restoring|A hypothetical past outcome takes a modal perfect.']
 ][j];
 const parts=gaps[pos].split('|');
 const text=single?passage.replace('(2) ___',gaps[1].split('|')[0]):passage;
 return [text+'\nChoose the expression for gap ('+(pos+1)+').',parts.slice(0,5),parts[5]];
}
function shortTranslation([,o,z],j,toTr){
 const pairs=[
 ['The latest survey indicates that '+o,'Son araştırma şunu gösteriyor: '+z],
 ['We still do not know why '+o,'Şu durumun nedenini hâlâ bilmiyoruz: '+z],
 ['Some experts question the claim that '+o,'Bazı uzmanlar şu iddiayı sorguluyor: '+z],
 ['The chart makes it clear that '+o,'Grafik şu durumu açıkça ortaya koyuyor: '+z],
 ['The interviews alone cannot prove that '+o,'Görüşmeler tek başına şunu kanıtlayamaz: '+z],
 ['It came as a surprise to us that '+o,'Şu durum bizi şaşırttı: '+z],
 ['The two teams agree on one point: '+o,'İki ekip bir noktada hemfikir: '+z],
 ['It would be wrong to deny that '+o,'Şu durumu inkâr etmek yanlış olur: '+z],
 ['The question is whether it is true that '+o,'Soru, şu iddianın doğru olup olmadığıdır: '+z],
 ['Even the critics acknowledged that '+o,'Eleştirmenler bile şunu kabul etti: '+z],
 ['The committee sought evidence that '+o,'Komite şu iddiayı destekleyecek kanıt aradı: '+z],
 ['We were the first to discover that '+o,'Şu durumu ilk biz keşfettik: '+z]
 ];
 const from=toTr?0:1;
 return [(toTr?'Translate into Turkish.':'Translate into English.')+'\n'+pairs[j][from]+'.',[0,2,3,5,7].map(n=>pairs[(j+n)%12][1-from]+'.'),'Keep the original claim and who makes it. '+pairs[j][0]+'.'];
}
const briefThreads=[
 ['A librarian received a box of papers on @.','None of the papers had a date.','She compared the handwriting with dated letters.','This comparison helped her put the papers in order.'],
 ['A talk on @ was scheduled for Friday.','The speaker missed the last train.','The organisers therefore arranged a video call.','The audience watched the talk on a large screen.'],
 ['The first edition of a guide to @ contained an error.','One graph had its axes reversed.','The editor corrected the labels.','The revised graph appeared in the second edition.'],
 ['Two students wanted to translate an article about @.','They divided the text into two parts.','Each translated one half.','They then checked each other’s work.'],
 ['A newspaper printed a story on @.','It reported that %.','A reader asked where the figures came from.','The editor replied with a link to the source.'],
 ['A teacher handed out a chapter on @.','Some of its vocabulary was unfamiliar.','The class compiled a list of difficult terms.','They wrote a definition beside each term.'],
 ['A seminar on @ attracted more people than expected.','The room could seat only thirty.','The organisers moved the meeting to a larger hall.','Everyone then had a seat.'],
 ['A team recorded a discussion of @.','Background noise made parts of the recording unclear.','An engineer removed the noise.','The voices became much easier to hear.'],
 ['A poster on @ claimed that %.','The claim was printed in tiny letters.','Visitors found it hard to read.','A designer enlarged the text.'],
 ['An online course on @ opened in September.','It had no fixed meeting times.','Students could choose when to watch each lesson.','This flexibility suited people with irregular working hours.'],
 ['A review of @ drew on three articles.','Two of them quoted the same source.','The reviewer traced the quotation to a single interview.','It therefore counted as one piece of evidence rather than two.'],
 ['A documentary on @ was filmed in two languages.','Some viewers understood only one of them.','The director decided to add subtitles.','Viewers could then follow both parts of the film.']
];
function shortFlow([t,o],j,f,hole){
 const lines=briefThreads[j].map(s=>s.replace('@',t).replace('%',o));
 if(hole){
  const answer=lines[2];lines[2]='___';
  return ['Supply the missing link. '+lines.join(' '),[answer,'The event had never been planned.','The document did not exist.','Nobody took any action at all.','The problem was deliberately left unresolved.'],'Connect the problem to the outcome in the last sentence.'];
 }
 const i=(f+2*j)%5;
 lines.splice(i,0,tangents[(f+j)%8]);
 return ['Find the unrelated statement. '+lines.map((x,k)=>'('+labels[k]+') '+x).join(' '),[labels[i],...labels.filter((_,k)=>i!==k)],'Only the sentence about this separate topic breaks the sequence: '+lines[i]];
}
const exchanges=rows(`
I need the exact page for this quotation. Can you help?|It is on page 34 of the second edition.|The author lives nearby.|I only own the cover.|The print is quite small.|I prefer the first title.
Can we make the graph easier to read from the back row?|Let us enlarge the labels.|We should shrink the lettering.|The speaker has arrived.|The room is downstairs.|The figures are from May.
What time do we need to hand in our review?|By noon on Friday.|It is six pages long.|The cover is blue.|I wrote mine in English.|The topic is interesting.
How can a student who missed the talk hear it?|There is an audio recording on the course page.|The room has twenty seats.|It finished early.|There was no coffee break.|It took an hour.
You want permission to quote a participant. Ask directly.|May I quote your words in my report?|I already published your name.|Please leave now.|The report has ten pages.|I have lost the file.
You have just noticed a wrong date. Correct it politely.|Sorry, that should be 2019, not 2018.|The date is correct.|Please ignore every figure.|The paper is very short.|I like the cover.
A visitor cannot hear you. Offer to help.|Would you like me to use the microphone?|I will speak even more quietly.|Please stop listening.|This is my last slide.|The meeting began at ten.
You disagree with a claim. Ask politely for evidence.|Could you tell us which data support that claim?|I agree completely.|There is no need for evidence.|Let us change the subject.|The chairs are comfortable.
`);
function shortMeaning([,o],j){
 const pairs=[
 ['The author is certain that '+o,'The author has no doubt that '+o],
 ['The author was surprised that '+o,'The author did not expect to find that '+o],
 ['The author cannot explain why '+o,'The reason for the finding that '+o+' is unclear to the author'],
 ['The author denies that '+o,'The author rejects the claim that '+o]
 ];
 return ['Which sentence restates this claim? '+pairs[j][0]+'.',[pairs[j][1]+'.','The author has yet to hear of this claim.','The author has deliberately concealed the data.','The author refuses to discuss the finding.','The author recommends ending the investigation.'],'Preserve the attitude of the author.'];
}
const shortCounts={
 YDT:[2,2,1,2,3,1,1,1,1,2,2,2],
 YDS:[2,3,2,2,1,1,4,1,1,1,2],
 'YÖKDİL':[2,4,2,3,2,2,1,1,3]
};
const surpriseSkills=['Vocabulary','Grammar','Completion','Reading','EnglishToTurkish','Coherence'];
function shortSlots(domain,n){
 if(n===6)return surpriseSkills;
 const counts=shortCounts[domain==='general'?'YDT':domain]||shortCounts['YÖKDİL'];
 return Object.keys(planFor(domain)).flatMap((skill,i)=>Array(counts[i]).fill(skill));
}
function shortQuestion(id,m){
 const [,d,size,f,k]=m,domain=[...domainKeys,'general'][+d],n=+size,form=+f,index=+k;
 if(!domain||form>=50||index>=n)return;
 const slots=shortSlots(domain,n),name=slots[index],start=slots.indexOf(name),pos=index-start;
 const grouped=name==='Reading'||name==='Cloze';
 const width=grouped?1:slots.filter(x=>x===name).length;
 const cycle=Math.floor(form/4);
 const j=(n===6?4*({Vocabulary:2,Grammar:4,Completion:3,Reading:1,EnglishToTurkish:2,Coherence:2})[name]:0)+4*((cycle+pos)%width)+form%4;
 const c=cases[domain][(cycle+4*j+start*7)%15];
 const t=c[0];
 let v;
 if(shortItems[name]){
  const [stem,...parts]=shortItems[name][j];
  v=[stem.replace('@',t)+(name==='Completion'?' ___':''),parts.slice(0,5),parts[5]];
 }else if(name==='Reading')v=shortReading(c,j%4,n===6?4:pos);
 else if(name==='Cloze')v=shortCloze(t,j,pos,slots.lastIndexOf(name)===start);
 else if(name==='EnglishToTurkish'||name==='TurkishToEnglish')v=shortTranslation(c,j,name==='EnglishToTurkish');
 else if(name==='Coherence'||name==='Paragraph')v=shortFlow(c,j,form,name==='Paragraph');
 else if(name==='Restatement')v=shortMeaning(c,j);
 else{
  const [line,...options]=exchanges[j+(name==='Situation'?4:0)];
  v=['At a workshop on '+t+'. '+(name==='Dialogue'?'A: '+line+' B: ___':line),options,line];
 }
 const [prompt,options,why]=v;
 return {id,name,prompt,options,why,domain};
}

function question(id){
 const short=/^xr2-([0-5])-(6|20)-(\d+)-(\d+)$/.exec(id);
 if(short)return shortQuestion(id,short);
 const m=/^xp([0-4])-(\d+)-(\d+)$/.exec(id);
 if(!m)return;
 const domain=domainKeys[+m[1]],form=+m[2],index=+m[3];
 if(form>=50||index>=80)return;
 const [name,i]=section(domain,index),pool=cases[domain],d=domainKeys.indexOf(domain);
 // Each (form, local item index) pair has its own base-50 code. Using the
 // template as the fast-moving coordinate changes the structure on every form
 // instead of only swapping the topic word between fifteen near-identical forms.
 const combo=i*50+form;
 let value;
 switch(name){
  case 'Grammar':{
   const list=grammar,c=pool[Math.floor(combo/list.length)%15];
   const [prompt,...rest]=list[combo%list.length];
   value=[prompt.replace('@',c[0]),rest.slice(0,5),rest[5]];break;
  }
  case 'Vocabulary':{
   const list=vocabPools[domain],c=pool[Math.floor(combo/list.length)%15];
   const [prompt,...rest]=list[combo%list.length];
   value=[prompt.replace('@',c[0]),rest.slice(0,5),rest[5]];break;
  }
  case 'Completion':{
   const list=completions,c=pool[Math.floor(combo/list.length)%15];
   const [stem,...rest]=list[combo%list.length];
   const prompt=stem.replace('@',c[0]);
   value=[/___/.test(prompt)?prompt:prompt+' ___',rest.slice(0,5),rest[5]||'Read the two clauses together. The opening construction determines the link.'];break;
  }
  case 'Cloze':{
   const group=Math.floor(i/5),pos=i%5,k=group*50+form;
   const row=pool[Math.floor(k/8)%15],variant=(k%8+d)%8;
   value=cloze(row,variant,pos);break;
  }
  case 'Reading':{
   const blockSize=domain==='YDS'?4:3,group=Math.floor(i/blockSize),pos=i%blockSize;
   const row=pool[(form+group*3)%15],style=(form+group)%5,frame=Math.floor(form/15);
   value=reading(row,style,pos,frame);break;
  }
  case 'EnglishToTurkish':case 'TurkishToEnglish':{
   const toTr=name==='EnglishToTurkish',wrapped=(combo+(toTr?0:150))%300;
   const pairIndex=wrapped%20,topicIndex=Math.floor(wrapped/20)%15;
   value=translation(pool[topicIndex],pairIndex,toTr);break;
  }
  case 'Coherence':case 'Paragraph':{
   const odd=name==='Coherence',q=Math.floor(combo/8);
   const pattern=(combo+(odd?3:0))%8;
   const topicIndex=(q%15+(odd?5:0))%15,variant=(Math.floor(q/15)+(odd?1:0))%3;
   value=paragraph(pool[topicIndex],pattern,odd,variant);break;
  }
  case 'Restatement':{
   const c=pool[Math.floor(combo/18)%15];
   value=restate(c,combo%18);break;
  }
  case 'Dialogue':case 'Situation':{
   // Dialogue and situation items in one form must not share the same response
   // set. Since 50 = -1 (mod 17), a +5 shift gives five other discourse rows.
   const wrapped=(combo+(name==='Situation'?5:0))%255;
   const row=pool[Math.floor(wrapped/17)%15],j=wrapped%17;
   const [scenario,...options]=discourse[j];
   value=[name==='Dialogue'?'At a seminar on '+row[0]+'.\nA: '+dialoguePrompts[j]+'\nB: ___':'During a project on '+row[0]+', you face this situation. '+scenario+' What do you say?',options,scenario];break;
  }
 }
 const [prompt,options,why]=value;
 return {id,name,prompt,options,why,domain};
}
function select(target,field,form,n){
 const domain=target==='YÖKDİL'?field:target;
 const d=domain==='general'&&n!==80?5:domainKeys.indexOf(domain);
 if(d<0||!Number.isInteger(form)||form<1||form>50||![6,20,80].includes(n))throw RangeError('Invalid practice paper');
 const prefix=n===80?'xp'+d:'xr2-'+d+'-'+n;
 return Array.from({length:n},(_,i)=>prefix+'-'+(form-1)+'-'+i);
}
const api={plans,fields,types,sectionsFor,sectionAt,question,select};
if(typeof module!=='undefined')module.exports=api;else global.IYEPapers=api;
})(globalThis);
