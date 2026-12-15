'use strict';
const IYFacts=(()=>{
 const topics=[
  {id:'space',names:['Uzay','Space'],facts:[
    ['Ay, ekseninde bir turu Dünya çevresindeki bir turla aynı sürede tamamlar. Bu yüzden Dünya’dan genellikle aynı yüzünü görürüz.','The Moon turns once on its axis during each orbit around Earth, so we usually see the same face.','NASA','https://science.nasa.gov/moon/tidal-locking/'],
    ['Venüs kendi ekseninde yaklaşık 243 Dünya gününde döner. Güneş çevresindeki turu ise yaklaşık 225 Dünya günü sürer.','Venus takes about 243 Earth days to rotate and about 225 Earth days to orbit the Sun.','NASA','https://science.nasa.gov/venus/facts/'],
    ["Merkür, Güneş etrafındaki bir turunu 88 Dünya gününde tamamlar.","Mercury orbits the Sun in 88 Earth days.","NASA","https://science.nasa.gov/mercury/facts/"],
    ["Mars’ın iki küçük uydusu Phobos ve Deimos’tur.","Mars has two small moons, Phobos and Deimos.","NASA","https://science.nasa.gov/mars/moons/"],
    ["Güneş Sistemi’nin en büyük volkanı Olympus Mons, Mars’tadır.","Olympus Mons on Mars is the largest volcano in the solar system.","NASA","https://science.nasa.gov/mars/facts/"],
    ["Satürn’ün ortalama yoğunluğu sudan düşüktür.","Saturn’s average density is lower than that of water.","NASA","https://science.nasa.gov/saturn/facts/"],
    ["Jüpiter’in Büyük Kırmızı Lekesi, Dünya’dan büyük bir fırtınadır.","Jupiter’s Great Red Spot is a storm larger than Earth.","NASA","https://science.nasa.gov/jupiter/jupiter-facts/"],
    ["Ceres, Mars ile Jüpiter arasındaki asteroit kuşağının en büyük cismidir.","Ceres is the largest body in the asteroid belt between Mars and Jupiter.","NASA","https://science.nasa.gov/solar-system/planets/"]]},
  {id:'culture',names:['Kültür','Culture'],facts:[
    ['UNESCO, bir topluluğun kuşaktan kuşağa aktardığı dansları da somut olmayan kültürel miras kapsamında değerlendirir.','UNESCO includes dances passed between generations among the performing arts of intangible cultural heritage.','UNESCO','https://ich.unesco.org/en/performing-arts-00054'],
    ['Bir gösteri geleneğinde kullanılan çalgılar, kostümler ve sahne mekânları da o geleneğin kültürel mirasının parçası olabilir.','In a performing tradition, instruments, costumes and the spaces used to perform can form part of its cultural heritage.','UNESCO','https://ich.unesco.org/en/performing-arts-00054'],
    ["UNESCO’nun 2003 sözleşmesi, yaşayan kültürel mirasın korunmasını amaçlar.","UNESCO’s 2003 convention aims to safeguard living cultural heritage.","UNESCO","https://ich.unesco.org/en/convention"],
    ["Masallar ve sözlü hikâyeler, kuşaklar arasında kültürel belleği taşır.","Storytelling and oral traditions carry cultural memory between generations.","UNESCO","https://ich.unesco.org/en/intangible-cultural-heritage-00053"],
    ["Geleneksel zanaatın korunmasında, eşyanın kendisi kadar yapım bilgisinin aktarımı önemlidir.","Safeguarding traditional crafts involves passing on skills, not merely preserving objects.","UNESCO","https://ich.unesco.org/en/traditional-craftsmanship-00057"],
    ["Bir topluluk kendi geleneğini miras olarak tanımlamadıkça, dışarıdan birinin onu bu şekilde ilan etmesi yeterli değildir.","Living heritage is recognized by the communities that practise it, not imposed by outsiders.","UNESCO","https://ich.unesco.org/en/what-is-intangible-heritage-00003"],
    ["Festivaller müzik, dans, anlatı ve zanaat gibi birden fazla kültürel miras türünü bir araya getirebilir.","Festivals can combine music, dance, storytelling and craftsmanship.","UNESCO","https://ich.unesco.org/en/intangible-heritage-domains-00052"],
    ["Geleneksel yemek kültürü, UNESCO’nun toplumsal uygulamalar alanında ele aldığı miras biçimlerindendir.","Food traditions are among the social practices considered in intangible cultural heritage.","UNESCO","https://ich.unesco.org/en/foodways-and-traditions-00055"]]},
  {id:'earth',names:['Yeryüzü','Earth'],facts:[
    ['Okyanuslar, Dünya’daki suyun yaklaşık yüzde 96,5’ini barındırır.','Earth’s oceans hold about 96.5 percent of its water.','USGS','https://www.usgs.gov/water-science-school/science/oceans-and-seas-and-water-cycle'],
    ['Dünya yüzeyinin yaklaşık yüzde 71’i suyla kaplıdır.','Water covers about 71 percent of Earth’s surface.','USGS','https://www.usgs.gov/water-science-school/science/how-much-water-there-earth'],
    ["Ses, deniz suyunda havadakinden yaklaşık dört kat daha hızlı yayılır.","Sound travels roughly four times faster in seawater than in air.","NOAA","https://oceanservice.noaa.gov/facts/sound.html"],
    ["Deniz akıntılarını rüzgâr, gelgitler ve su yoğunluğundaki farklar oluşturabilir.","Wind, tides and differences in water density can drive ocean currents.","NOAA","https://oceanservice.noaa.gov/facts/current.html"],
    ["Yeraltı suyu, birçok akarsuya doğal olarak su sağlar.","Groundwater naturally supplies water to many streams.","USGS","https://www.usgs.gov/water-science-school/science/groundwater-flow-and-water-cycle"],
    ["Okyanusun tuzunun önemli bir bölümü karadaki kayaçlardan ve deniz tabanındaki açıklıklardan gelir.","Much of the ocean’s salt comes from land rocks and openings in the seafloor.","NOAA","https://oceanservice.noaa.gov/facts/whysalty.html"],
    ["SOFAR adı verilen doğal ses kanalı, denizde sesin yüzlerce kilometre yayılmasına yardımcı olur.","The natural SOFAR channel lets sound travel hundreds of kilometres through the ocean.","NOAA","https://oceanservice.noaa.gov/facts/sofar.html"],
    ["Kar ve buzullar, su döngüsünde suyun katı halde depolandığı yerlerdir.","Snow and glaciers store water in solid form within the water cycle.","USGS","https://www.usgs.gov/water-science-school/science/ice-snow-and-glaciers-and-water-cycle"]]},
  {id:'tech',names:['Teknoloji','Technology'],facts:[
    ['Tim Berners-Lee, World Wide Web’i 1989’da CERN’de bilim insanlarının bilgi paylaşımını kolaylaştırmak için önerdi.','Tim Berners-Lee proposed the World Wide Web at CERN in 1989 to help scientists share information.','CERN','https://home.cern/science/computing/birth-web'],
    ['İlk web sitesi CERN’de kurulmuştu. Sayfaları, web’in ne olduğunu ve kendi web sunucunu nasıl kurabileceğini anlatıyordu.','The first website at CERN explained the Web itself, including how to set up a web server.','CERN','https://home.cern/science/computing/birth-web'],
    ["CERN, Web yazılımını 30 Nisan 1993’te kamu malı olarak yayımladı.","CERN released Web software into the public domain on 30 April 1993.","CERN","https://home.cern/science/computing/the-birth-of-the-web/licensing-web/"],
    ["1990 sonunda Web’in temel bileşenleri HTML, HTTP ve URL geliştirilmişti.","By the end of 1990, the core Web components HTML, HTTP and URL had been implemented.","CERN","https://home.cern/world-wide-web-35/"],
    ["Dünyanın ilk Web sunucusunun adresi info.cern.ch idi.","The address of the world’s first Web server was info.cern.ch.","CERN","https://home.cern/science/computing/the-birth-of-the-web/short-history-web/"],
    ["Mosaic tarayıcısının ilk sürümü 1993’te yayımlandı.","The first version of the Mosaic browser appeared in 1993.","CERN","https://home.cern/science/computing/the-birth-of-the-web/short-history-web/"],
    ["1993 sonunda bilinen Web sunucusu sayısı 500’ü aşmıştı.","By late 1993, there were more than 500 known Web servers.","CERN","https://home.cern/science/computing/the-birth-of-the-web/short-history-web/"],
    ["Web’in 1994 sürümü, kamu malı duyurusu yerine açık kaynak lisansıyla yayımlandı.","The 1994 Web software release used an open-source licence rather than a public-domain declaration.","CERN","https://home.cern/30-years-free-and-open-web"]]},
  {id:'art',names:['Sanat','Art'],facts:[
    ['Metropolitan Sanat Müzesi, kamu malı eserlerinin açık erişim kapsamındaki görsellerini CC0 ile paylaşıyor.','The Metropolitan Museum of Art shares open-access images of public-domain works under CC0.','The Met','https://www.metmuseum.org/hubs/open-access'],
    ['The Met’in koleksiyonundaki açık erişimli eser görsellerini kendi tasarımında kullanabilir ve yeniden düzenleyebilirsin.','The Met’s open-access collection images can be remixed and used in new designs.','The Met','https://www.metmuseum.org/hubs/open-access'],
    ["The Met, açık erişim programını 2017’de başlattı.","The Met launched its Open Access programme in 2017.","The Met","https://www.metmuseum.org/perspectives/open-access-at-the-met"],
    ["The Met’in açık erişim koleksiyonunda eser sayfalarındaki CC0 simgesi, yeniden kullanılabilir görselleri ayırt etmeye yardımcı olur.","The CC0 mark on Met object pages helps identify reusable images.","The Met","https://www.metmuseum.org/perspectives/open-access-at-the-met"],
    ["The Met’in koleksiyon API’si, geliştiricilerin açık erişim verileriyle yeni araştırma araçları üretmesine olanak tanır.","The Met Collection API lets developers build research tools using open-access data.","The Met","https://www.metmuseum.org/ru/perspectives/met-collection-api-2"],
    ["ABD Kongre Kütüphanesi yalnızca kitap değil, harita, fotoğraf, film ve ses kaydı da toplar.","The Library of Congress collects maps, photographs, films and recordings as well as books.","Library of Congress","https://www.loc.gov/about/"],
    ["Kongre Kütüphanesi’nin Thomas Jefferson binası 1897’de açılmıştır.","The Library of Congress’s Thomas Jefferson Building opened in 1897.","Library of Congress","https://www.loc.gov/about/general-information/"],
    ["Kongre Kütüphanesi’nin koleksiyonlarında 470 dilde basılı malzeme bulunur.","The Library of Congress holds printed materials in 470 languages.","Library of Congress","https://www.loc.gov/about/general-information/"]]},
  {id:'sport',names:['Spor','Sport'],facts:[
    ['Standart maraton mesafesi tam 42 kilometre 195 metredir.','A standard marathon measures exactly 42 kilometres and 195 metres.','World Athletics','https://worldathletics.org/disciplines/road-running/marathon'],
    ['1908 Londra Olimpiyatları’nda koşulan 42,195 kilometrelik mesafe, 1921’de maratonun standart uzunluğu oldu.','The London 1908 marathon distance became the standard 42.195 kilometres in 1921.','World Athletics','https://worldathletics.org/disciplines/road-running/marathon'],
    ["4 × 100 metre bayrak yarışında dört sporcu sırayla koşar ve bir bayrak çubuğunu birbirine aktarır.","In a 4 × 100 metre relay, four runners take turns carrying and passing a baton.","World Athletics","https://worldathletics.org/disciplines/relays/4x100-metres-relay"],
    ["400 metre engelli yarışında sporcular bir tur boyunca on engeli aşar.","The 400 metre hurdles event includes ten barriers over one lap.","World Athletics","https://worldathletics.org/disciplines/relays/400-metres-hurdles"],
    ["400 metre engellide ilk engel başlangıçtan 45 metre ileridedir.","The first barrier in the 400 metre hurdles is 45 metres from the start.","World Athletics","https://worldathletics.org/disciplines/relays/400-metres-hurdles"],
    ["Karma 4 × 400 metre bayrak yarışı 2019 Dünya Şampiyonası’nda ilk kez yer aldı.","The mixed 4 × 400 metre relay debuted at the 2019 World Championships.","World Athletics","https://worldathletics.org/disciplines/relay-event/4x400-metres-relay"],
    ["Karma 4 × 400 metre bayrak yarışı Tokyo 2020’de Olimpiyat programına girdi.","The mixed 4 × 400 metre relay joined the Olympic programme at Tokyo 2020.","World Athletics","https://worldathletics.org/disciplines/relay-event/4x400-metres-relay"],
    ["1908’deki ilk Olimpiyat bayrak yarışında tüm sporcular aynı mesafeyi koşmuyordu.","The first Olympic relay in 1908 used legs of different lengths.","World Athletics","https://worldathletics.org/disciplines/relays/4x100-metres-relay"]]}
 ];
 const dayFormat=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'});
 function dayKey(at=new Date()){return dayFormat.format(at)}
 function select(day){
   const n=Math.floor(Date.parse(day+'T00:00:00Z')/86400000);
   const index=((n%topics.length)+topics.length)%topics.length,topic=topics[index];
   return {topic,fact:topic.facts[Math.abs(Math.floor(n/topics.length))%topic.facts.length]};
 }
 const quizBank=[
  ['Hangi gezegene Kızıl Gezegen denir?','Which planet is called the Red Planet?','Mars|Venüs|Satürn|Merkür','Mars|Venus|Saturn|Mercury'],
  ['Bir saatin çeyreği kaç dakikadır?','How many minutes are in a quarter of an hour?','15|10|20|25'],
  ['Türkiye’nin başkenti neresidir?','What is the capital of Türkiye?','Ankara|İzmir|İstanbul|Bursa'],
  ['Hangi aletle sıcaklık ölçülür?','Which instrument measures temperature?','Termometre|Pusula|Saat|Cetvel','Thermometer|Compass|Clock|Ruler'],
  ['Bir oktavda kaç yarım ses vardır?','How many semitones are in an octave?','12|8|6|10'],
  ['Dünyanın en büyük okyanusu hangisidir?','Which ocean is the largest?','Pasifik|Atlas|Hint|Arktik','Pacific|Atlantic|Indian|Arctic'],
  ['Hangisi bir memelidir?','Which is a mammal?','Yunus|Alabalık|Penguen|Sazan','Dolphin|Trout|Penguin|Carp'],
  ['Mona Lisa’yı kim resmetti?','Who painted the Mona Lisa?','Leonardo da Vinci|Van Gogh|Picasso|Monet'],
  ['Bir üçgenin iç açıları düzlemde kaç derecedir?','How many degrees are in the interior angles of a flat triangle?','180|90|270|360'],
  ['Hangi spor raketle oynanır?','Which sport uses a racket?','Tenis|Futbol|Basketbol|Hentbol','Tennis|Football|Basketball|Handball'],
  ['Bitkiler fotosentez için havadan hangi gazı alır?','Which gas do plants take from the air for photosynthesis?','Karbondioksit|Oksijen|Helyum|Hidrojen','Carbon dioxide|Oxygen|Helium|Hydrogen'],
  ['Hangisi bir dans türüdür?','Which is a dance style?','Tango|Piyano|Keman|Flüt','Tango|Piano|Violin|Flute'],
  ['Küçük Prens’in yazarı kimdir?','Who wrote The Little Prince?','Antoine de Saint-Exupéry|Jules Verne|Victor Hugo|Charles Dickens'],
  ['Satrançta hangi taş L şeklinde ilerler?','Which chess piece moves in an L shape?','At|Kale|Fil|Piyon','Knight|Rook|Bishop|Pawn'],
  ['Bir bayt kaç bittir?','How many bits make one byte?','8|2|4|16'],
  ['Ay hangi gezegenin doğal uydusudur?','The Moon is a natural satellite of which planet?','Dünya|Mars|Neptün|Satürn','Earth|Mars|Neptune|Saturn']
 ];
 function quiz(slot,day,tr){
  if(!slot.append||slot.querySelector('.iy-quiz'))return;
  const n=Math.floor(Date.parse(day+'T00:00Z')/86400000),q=quizBank[n%quizBank.length];
  const options=(tr?q[2]:q[3]||q[2]).split('|'),answer=options[0];
  const box=document.createElement('span');box.className='iy-quiz';
  const title=document.createElement('strong');title.textContent=(tr?'Günün sorusu · ':'Daily quiz · ')+q[tr?0:1];box.append(title);
  const feedback=document.createElement('span');feedback.setAttribute('role','status');
  const buttons=[];
  for(let i=0;i<4;i++){
   const value=options[(i+n+Math.floor(n/16))%4],button=document.createElement('button');
   button.type='button';button.className='g s';button.textContent=value;
   button.onclick=()=>{
    for(const b of buttons){
     b.disabled=true;
     if(b.textContent===answer){b.textContent='✓ '+answer;b.classList.add('iy-right')}
     else if(b===button){b.textContent='✕ '+value;b.classList.add('iy-miss')}
    }
    feedback.textContent=value===answer?(tr?'Doğru!':'Correct!'):(tr?'Doğru cevap · ':'Correct answer · ')+answer;
   };
   buttons.push(button);box.append(button);
  }
  box.append(feedback);slot.append(box);
 }
 const requests=new Map();
 function card(day,turkish){
   const {topic,fact}=select(day),index=turkish?0:1;
   return `<section class="card" id="daily-fact" data-day="${day}" data-lang="${turkish?'tr':'en'}"><div class="daily-fact-heading"><span class="mut">${turkish?'Günün bilgisi':'Daily discovery'} · ${topic.names[index]}</span><time datetime="${day}">${day.split('-').reverse().join('.')}</time></div><p>${fact[index]}</p><a href="${fact[3]}" target="_blank" rel="noopener noreferrer">${fact[2]}</a><p class="mut" data-fact-news hidden></p></section>`;
 }
 function refresh(day,turkish){
   const slot=document.querySelector('#daily-fact[data-day="'+day+'"] [data-fact-news]');if(!slot)return;
   const lang=turkish?'tr':'en',key=day+lang;
   const now=Date.now();let entry=requests.get(key);
   if(!entry||entry.expires<=now){
     if(requests.size>=4)requests.clear();
     entry={expires:now+120000,promise:fetch('/api/daily-fact?lang='+lang+'&day='+day+'&policy=2',{signal:AbortSignal.timeout(9000)}).then(r=>r.ok?r.json():null).catch(()=>null)};
     requests.set(key,entry);
   }
   if(slot._iyNewsEntry===entry)return;
   slot._iyNewsEntry=entry;entry.promise.then(data=>{
     if(!slot.isConnected||slot._iyNewsEntry!==entry||slot.closest('#daily-fact')?.dataset.day!==day||slot.closest('#daily-fact')?.dataset.lang!==lang)return;
     const unavailable=()=>{if(slot.querySelector?.('.iy-quiz'))return;slot.textContent=turkish?'Bugüne ait doğrulanmış haber henüz bulunamadı.':'No verified news for today yet.';quiz(slot,day,turkish);slot.hidden=false};
     const date=new Date(data?.published),valid=data?.day===day&&data?.lang===lang&&data.title&&data.link&&Number.isFinite(date.getTime())&&date.getTime()<=Date.now()&&dayKey(date)===day;
     if(!valid){unavailable();return;}
     let url;try{url=new URL(data.link)}catch{unavailable();return}
     if(url.protocol!=='https:'||!['www.aa.com.tr','www.trthaber.com','www.bbc.com','www.bbc.co.uk','www.nasa.gov'].includes(url.hostname)){unavailable();return}
     const link=document.createElement('a');link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';link.textContent=data.title;
     slot.replaceChildren(document.createTextNode((turkish?'Bugünün haberi':'Today’s news')+' · '+data.source+' · '+day.split('-').reverse().join('.')+' — '),link);slot.hidden=false;
   });
 }
 return {select,card,refresh,dayKey,count:topics.reduce((n,t)=>n+t.facts.length,0)};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=IYFacts;
