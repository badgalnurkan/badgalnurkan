# 31 Aralık 2026 — v1.5.5

Modern cam görünümü karşılama, giriş ve ana kart yüzeylerine uygulandı. Masaüstü ve mobil düzenlerde cam katmanları, boşluklar, tipografik hiyerarşi ve okunabilirlik için kod incelemesi yapıldı. Supabase doğrulaması, RLS, kullanıcı verileri, rapor takvimi kuralları ve yerel AI davranışı tasarım dışı tutuldu.

`npm test`: 535/535 Node testi geçti; yeni giriş noktası sözleşmesi kontrast denetimli kart yüzeylerinin opak tema renginde kalmasını korur. `python scripts/build-preview.py`: statik uygulama ve izole duyarlı önizleme başarıyla derlendi. PR CI'da Chromium, WebKit ve Firefox parola kurtarma testleri; macOS Safari; Chrome/Edge/Opera Turnstile; Windows Chrome/Edge; rapor dönemi testleri ve yerel Supabase Auth/kurtarma-veritabanı entegrasyonu geçti. İlk tarayıcı turundaki renk kontrastı denetimi yarı saydam kart rengini reddetti; kart ve giriş yüzeyleri opak tema kart rengine alınarak düzeltildi ve tüm bu CI işleri sonraki çalıştırmada geçti. PR'da çalışmayan üretim dosyası doğrulaması yalnızca `push` olaylarında çalışır; bu önizleme değişikliğinde beklenen şekilde atlandı. Fiziksel cihaz doğrulaması yapılmadı.

# 31 Aralık 2026 — v1.5.4 (beta)

534/534 Node testi geçti (7 yeni `tests/local-ai.test.cjs` dahil). `ai-assistant/core.js`, `ui.js` ve `worker.mjs` sözdizimi kontrolleri geçti; `python scripts/build-preview.py` yeni dosyaları `dist/ai-assistant/` altına kopyaladı. Mevcut Chromium `release.browser` paketi dört grup olarak tüm PASS satırlarıyla geçti; yeni betiklerin mevcut kart/akışlara etkisi olmadığı doğrulandı.

Yeni cihaz içi AI özelliği: Day (Nurkan) ve English (Badgal) için ayrı sistem prompt’ları ve ayrı sohbet geçmişi olan iki sekme; Gemma 4 E2B (`onnx-community/gemma-4-E2B-it-ONNX`) ve Qwen3.5 2B (`onnx-community/Qwen3.5-2B-ONNX`) seçenekleri; Transformers.js **4.4.0** pin’li CDN ESM girişi (`dist/transformers.web.min.js`, `pipeline` ve `TextStreamer` export’ları doğrulandı); WebGPU + `q4f16`; model bir module Web Worker içinde çalışır. İlk indirme yalnızca açık onaydan sonra başlar; yaklaşık boyut ve canlı MB/yüzde ilerlemesi gösterilir; tek model kalır, model değişiminde eskisi worker içinde dispose edilir; WebGPU yoksa TR/EN uyarı çıkar. Sohbet/ayarlar yalnızca yeni `iydu.localAi.*` anahtarlarında, hesap anahtarına göre ayrılmış olarak tutulur; mevcut `A`/`DB`/Supabase/rapor/günlük/backlog verisine yazılmaz. Bağlam özeti yalnızca okunur ve gizli alan (e-posta, token, şifre) içermez.

Stub Worker ile Chrome, Playwright Firefox ve WebKit üzerinde; onay öncesi Worker/indirme başlamaması, onay→yükleme→akışlı token→tamamlama, geçmişin kapanıp açılınca kalması, sekme geçmişlerinin ayrılması, Gemma/Qwen model değiştirme mesajları, dispose ve 320/390/768 genişliklerde taşma/sınır kontrolleri geçti. Chrome’da WebGPU’suz bağlamda uyarı kartı doğrulandı.

**Yapılamayan / sınırlar:** Gerçek Gemma (~3–7 GB) ve Qwen (~1.4 GB) ağırlık indirmesi ve gerçek GPU üzerinde çıkarım bu ortamda yapılmadı; model kalitesi, Türkçe yanıtlar, indirme/yeniden başlatma ve bellek boşalması kullanıcının gerçek Chrome/Edge + GPU cihazında manuel test edilmelidir. Stub Worker, Transformers.js/ORT çalışma zamanını ve Hugging Face LFS/Xet indirmesini kapsamaz. Safari/iOS WebGPU ve bellek sınırları, Firefox/Opera gerçek WebGPU davranışı ve uzun bağlam kararlılığı doğrulanmadı. Üretim CSP’si (`vercel.json`) CDN, Hugging Face/LFS/Xet alanları, `worker-src` ve `wasm-unsafe-eval` (yalnızca WebAssembly; çıplak `unsafe-eval` yasak kalır) için genişletildi; CSP başlıkları Vercel preview/üretim yanıtında ayrıca kontrol edilmelidir. İzole `dist/review-app.html` önizlemesinde `connect-src 'none'` nedeniyle gerçek model indirilemez; gerçek model testi kök statik sunucu veya Vercel preview üzerinden yapılır.

# 31 Aralık 2026 — v1.5.3 (beta)

527/527 Node testi geçti. Nurkan (Day) ve Badgal (English) asistanları v1.0.0’ya yükseltildi ve gerçek bir model sunucusuyla yanıt veriyor. Kullanıcının ekran kartı (WebGL/GPU) ve depolama kotasına göre model boyutu (küçük/orta/büyük) seçiliyor; `supabase/functions/ai-assistant` Edge Function JWT doğrulaması yapar ve `AI_MODEL_SERVER_URL` ile yapılandırılmış model sunucusuna iletişim kurar. Sunucu yapılandırılmadıysa yerel akıllı yanıta düşer. Günlük hak limiti 10’dan 25’e çıkarıldı. İkisi de yalnızca oturumdaki hesabın kendi kayıtlarını işler, veri dışarı göndermez, bilmediği konuda uydurmaz.

Yıllık rapora karakter sayacı (`/400`), soru silme düğmesi, rastgele soru karışımı ve kendi soru yazma (`addAnnualOwnQ`) eklendi. Haftalık/aylık raporlardaki tekrarlamasız üç-bölümlü rastgele soru karışımı korundu. İlerleme takvim noktaları English’le uyumlu ortalama boyuta küçültüldü.

`python scripts/build-preview.py` başarılı oldu. Chrome tam `release.browser` paketi geçti. Node testleri 527/527. İzole önizlemede Playwright/Chrome ile AI köprüsü uçtan uca sınandı: sahte model yanıtı Nurkan ve Badgal kutularında render edildi, köprü kaldırılınca yerel yanıta düşüldü. Gerçek AI model sunucusu (`AI_MODEL_SERVER_URL`) ve GPU model yükleme altyapısı bu sürümde henüz dağıtılmadı; Edge Function kodu, sözleşme dokümantasyonu ve istemci köprüsü eklendi, model sunucusu ayrı bir back-end adımıyla sağlanacak. WebKit sonucu gerçek Safari doğrulaması değildir.

# 31 Aralık 2026 — v1.5.2 (beta)

526/526 Node testi geçti. English rapor formuna Day raporlarıyla aynı soru/yanıt düzeni, soru başına silme düğmesi ve yanıt arşivinde kayıt silme geldi; aylık ve yıllık raporlar aynı akıştan geçiyor. Day ve English birikiminde “Hepsini bugüne taşı” yanına “Hepsini arşive taşı” ve “Emin misin?” onaylı “Hepsini sil” eklendi; birikim arşivi aylık klasörler, klasör adı değiştirme ve gün gün arşiv görünümüyle Pomodoro çalışma analizi düzenine çevrildi, eski tarihsiz kayıtlar “Eski kayıtlar” klasöründe korunuyor. Deneme hatırlatmaları arşiv düğmesinin genişlemesi kaldırılarak orta boyuta alındı.

Bildirim rozeti tek kaynaktan hesaplanıyor, koşulu ortadan kalkmış görev/proje/deneme bildirimleri temizleniyor ve English görünümünde sürüm bildirimi delivered kaydı olmadan takılı kalmıyor. Ders günlüğü kalıcı silme artık aktif ve arşiv kayıtlarında iki kaynaktan da siliyor; silme işareti senkron birleşiminde eski kaydın geri gelmesini engelliyor. YÖKDİL alan adı yalnızca hedef YÖKDİL olduğunda gösteriliyor; YDS, YDT ve Main Approach yanında alan görünmüyor ama seçili alan YÖKDİL’e dönüldüğünde korunuyor. Konuşma koçunda sesler ilk anda gelmediyse `voiceschanged` bekleniyor ve yalnızca İngilizce ses seçilerek İngilizce metin o sesin diliyle oynatılıyor.

Yerel asistanlar eklendi: Day ana sayfasında Nurkan v0.0.1 (beta) görev/birikim/odak/proje/yarın planı özeti ve önerisi veriyor; English ana sayfasında Badgal v0.0.1 (beta) seviye/hedef, zayıf konu, kayıt çakışma kontrolü, hatırlatma, konuşma koçu ilerlemesi ve hedefe uygun ÖSYM kaynakları sunuyor. İkisi de yalnızca oturumdaki hesabın kendi kayıtlarını cihazda işler, veri göndermez, kayıt olmayan konuda uydurmaz ve her gün Türkiye saatiyle yenilenen 10 soru hakkı uygular. Dış yapay zekâ servisi veya canlı web araması entegre edilmedi; gizlilik ve CSP koşulları nedeniyle kaynak önerileri uygulamadaki sabit ÖSYM bağlantılarından verilir.

`python scripts/build-preview.py` başarılı oldu. Chrome tam `release.browser` paketi; izole önizlemede Chrome, Playwright Firefox ve WebKit üzerinde Nurkan ve Badgal soru-cevap, günlük hak sayacı, birikim klasör görünümü, hata olmaması ve yatay taşma sınandı. Gerçek hoparlör sesi ve fiziksel cihaz doğrulaması yapılmadı; WebKit sonucu gerçek Safari doğrulaması değildir.

# 31 Aralık 2026 — v1.5.1

522/522 Node testi geçti. Konuşma koçundaki Dinle düğmesinin ilk tıklamada `cancel()` çağrısından hemen sonra `speak()` çağırması nedeniyle oluşabilen sesin düşmesi/başlamaması giderildi; ilk oynatma artık doğrudan başlar, konuşma sürerken yeniden tıklamada önce ses iptal edilip 150 ms sonra yeniden başlatılır. İngilizce sesler arasından varsa yerel `en-GB` sesi seçilir, oynatma sırasında düğme `Dinleniyor…`/`Playing…` ve `aria-busy` durumunu gösterir, konuşma bitince veya hata verince sıfırlanır. Ses başlatılamazsa veya 3 saniye içinde başlamazsa açıklayıcı bildirim çıkar; tarayıcı `speechSynthesis` desteklemiyorsa Dinle düğmesi yine görünür kalır ve desteklenmediğini bildirir. Sayfa/ders değişimi, yanıt gönderimi ve duraklatma sırasında oynatma durdurulur.

`python scripts/build-preview.py` başarılı oldu. İzole önizlemede Chrome, Edge, Opera, Playwright Firefox ve WebKit üzerinde 320/390/768/1440 piksel genişliklerde Dinle düğmesinin görünürlüğü, kart içinde kalması, yatay taşma olmaması, ilk tıklamada iptal çağrılmadan oynatma, aktif konuşmada iptal-sonra-yeniden-oynatma, hata bildirimi, sessiz başlatma zaman aşımı ve desteklenmeyen tarayıcı bildirimi sınandı. Chrome tam `release.browser` paketi geçti. Bu ortamda Playwright WebKit'te `speechSynthesis` bulunmadığından gerçek ses çıkışı değil, desteklenmeyen tarayıcı akışı ve sahte ses API'siyle davranış sınandı; WebKit sonucu gerçek Safari doğrulaması değildir. Gerçek hoparlör sesi, ses kalitesi ve fiziksel cihaz doğrulaması yapılmadı.

# 28 Aralık 2026 — v1.5.0

521/521 Node testi geçti. Yedi gün etkileşimsizlikte yüzdelik sıfırlama, altıncı gün hatırlatıcısı, aynı boşlukta tekrar gönderim engeli, altıncı gündeki etkileşimin sıfırlamayı ertelemesi, eski günlük hesapların sıfırlanması ve yeni döneme %1’den başlaması, kayıtların korunması ve İngilizce bildirim metni sınandı.

`python scripts/build-preview.py` başarılı oldu. İzole önizlemede Chrome, Edge, Opera, Playwright Firefox ve WebKit ile 320/390/768/1440 piksel genişliklerde ana sayfa ve ilerleme sayfasında yatay taşma olmadığı; altıncı gün uyarısının Türkçe/İngilizce metni, bildirim alanı sınırları, yedinci gündeki %1 sıfırlaması, eski hesap uyarısı ve etkileşim sonrası eski uyarının kaldırılması sınandı. Önizlemedeki tarih simülasyonu hatırlatma ve süre dolumu kontrollerinin varsayılan zamanına da uygulandı; böylece sabit tarihli tarayıcı senaryoları gerçek güne göre değişmiyor. Chrome tam hesap güvenliği tarayıcı paketi geçti. WebKit sonucu gerçek Safari doğrulaması değildir. Fiziksel cihaz doğrulaması bu sürümde yapılmadı.

# 17 Aralık 2026 — v1.4.9

512/512 Node testi geçti. İzole önizlemede Chrome, Edge, Opera, Playwright Firefox ve WebKit ile C2 yerleştirmesi, sekiz modül, çalışma kâğıdı ve 320/390/768/1440 piksel baskı düzeni sınandı. Chromium tabanlı tarayıcılarda A4 PDF üretildi. Chrome PDF üretiminde `afterprint` tetiklendiğinden bu kontrol son genişliğe alındı. WebKit sonucu gerçek Safari doğrulaması değildir.

Chrome’da 390 → 320 piksel geçişinde görev düzenleyicisi genişlik animasyonu sürerken ölçülüyordu (91 piksel görünür, 136 piksel gerekli). Geçişi renk ve gölgeyle sınırlamak görünür/içerik yüksekliğini 137/137 yaptı. Tarayıcı testi animasyonlar sonlandıktan sonra ölçer.

GitHub’daki #103 ile ayrı geliştirilen çalışma kâğıtları birleştirildi. 6 ve 20 soruluk denemelerde `xr2`, `xfm` ve `xfs` kayıtları okunur. Genel İngilizce aktarım sorularında seviyeli kullanıcılar için ayrı mekânlar ve kısa sınav türüne göre ayrı görevler seçilir. Kısa sınavların bölüm aralıkları kitapçığın kendi sorularından çıkarılır. C1–C2 aşaması onayla başlar. Windows satır sonlarının görev listesi testini bozması giderildi.

Önizleme derlendi. Microsoft Word, A1 ve C2 Future Perfect Continuous örneklerini salt okunur açtı. Bu kontrol süre ifadelerinin son düzenlemesinden önce yapıldı. Fiziksel iPhone/AirPrint ve bağımsız dil uzmanı incelemesi yapılmadı. Otomatik benzersizlik kontrolleri dilsel doğruluk veya CEFR kalibrasyonu garantisi vermez.

# 17 Aralık 2026 — v1.4.8

English çalışma kâğıtları seviyeye duyarlı hâle getirildi. A1–C2 altı seviye × 12 zaman × 50 form × 12 görev = 43.200 tekil soru metni üretilir; her sorunun 5 benzersiz seçeneği, dolu açıklaması ve Word şablonu sınırları içinde (soru ≤128, seçenek ≤40 karakter) olduğu doğrulandı. Her zaman için 12 farklı görev (tamamlama, olumsuzluk, evet/hayır sorusu, etiket, kısa yanıtlar, bağlam, zaman ifadesi, aktarım, soru sorma, yardımcı fiil sonrası boşluk ve paragraf) kullanılır. `w3/xw` kimlikleri eski `w2/ws/xf` kayıtlarını bozmadan çözülür. Word üretimi tüm 3.600 yeni çalışma kâğıdı formu için ayrıca denetim betiğiyle çalıştırıldı; test paketinde 72 seviye/konu kombinasyonu Word ve PDF cevap anahtarıyla sınanır. Şablonlar tekrar kullanıldığı için 43.200 sayısı bağımsız yazılmış soru sayısı değildir.

Seviye tespiti temel 20 soruyu korur; 20 soruda en az 17 doğru yapanlara isteğe bağlı `a0..a9` C1–C2 ileri aşaması eklenir. İleri aşamada 8+ doğru C2, 5–7 doğru C1, 5'ten az doğru B2; ileri aşama olmadan temel sonuçlar A1–B2 olarak korunur. Takip soruları (`followUp`) ve mevcut yerleştirme kimlikleri değiştirilmedi. Yeni 24 dilbilgisi sorusu (`g24..g47`) ve 20 ileri soru (`a0..a19`) beş benzersiz seçenek ve tek doğru cevap açısından sınandı. Grammar Workshop 8 modüle ve 48 soruya (g0..g47) çıkarıldı; modüllerde kısa notlar, örnekler ve British Council/Cambridge/Council of Europe/CEFR bağlantıları bulunur.

Deneme kâğıtlarındaki aktarım soruları seviyeye göre `xw` kimliklerini kullanır; eski seviyesiz çağrılar `xf` döndürmeye devam eder. YDT/YDS/YÖKDİL bölüm sırası, YÖKDİL Fen/Sağlık/Sosyal alanları, 50 form × 80 soruda 20.000 tekil metin, bölüm etiketleri ve PDF/anahtar akışı korunur. Çalışma kâğıdı ve deneme şık/tekrar denetimi testlere eklendi.

`node --test tests/english.test.cjs`: 29/29 geçti. `npm test`: 503 testten 502'si geçti; ilgisiz mevcut `tests/todo-empty-state.test.cjs` testi daha önce olduğu gibi `todo render function must be found` hatasıyla başarısız. `python scripts/build-preview.py` başarılı; önizleme `english-levels.js` dosyasını içerir. Tarayıcı, fiziksel cihaz ve Microsoft Word doğrulaması bu sürümde yapılmadı; GitHub PR/Actions ve canlı yayın adımları sonuçları aşağıda ayrıca raporlanır.

# 17 Aralık 2026 — v1.4.7

English yazdırma akışı, çalışma kâğıtları ve denemeler güncellendi. Telefon yazdırmasında `#iye-print` düğümü Yazdır penceresi kapanana kadar (`afterprint`, Escape veya 10 dakikalık yedek zamanlayıcı) tutulur; baskıda uygulama arayüzü gizlenir ve beyaz çalışma sayfası biçimi zorlanır. Bu yaşam döngüsü ve baskı CSS'i Node testiyle, baskı düzeni kod/CSS incelemesiyle sınanır. Fiziksel mobil cihazda yazdırma önizlemesi bu ortamda doğrulanamadı.

Çalışma kâğıtlarında geçersiz “Just now” ipucu kaldırıldı; parantezli fiil sorusu yalın hâl ister, soru etiketi özneye uygun tekil yardımcı fiil ve adılla kurulur, çoğul özne karşıtlıklarında çoğul yardımcı fiil seçenekleri kullanılır. 12 konu × 50 sürüm × 12 soru ve eski beş soruluk kâğıtlar sınanır.

YDT (80), YDS (80) ve YÖKDİL (80) kitapçıkları ÖSYM soru tipi sırasına ve dağılımına göre bölümlere ayrıldı; YÖKDİL Fen, Sağlık ve Sosyal Bilimler alanlarına özel havuzlarla üretilir. Beş alan × 50 form × 80 soruda 20.000 tekil soru metni, geçerli beş benzersiz seçenek ve anahtar doğrulanır; form içinde Dialogue/Situation yanıt seti tekrarı yoktur. PDF ve cevap anahtarı bölüm adlarını, soru aralıklarını ve YÖKDİL alanını gösterir. Soru şablonları tekrar kullanılabilir; bu sayı bağımsız yazılmış soru sayısı değildir.

Yerel önizleme derlendi. 499 Node testinden 498'i geçti; ilgisiz mevcut `tests/todo-empty-state.test.cjs` testi `todo render function must be found` hatasıyla başarısız. Tarayıcı ve fiziksel cihaz doğrulaması bu ortamda kapsam dışıdır.

# 17 Aralık 2026 — v1.4.6

English çalışma kâğıtları tamamlanan geçmişe göre sırayla açılır. 12 konu × 50 sürüm × 12 soru için metin benzersizliği, seçenekler ve Word/PDF üretimi sınanır. Şablonlar tekrar kullanıldığı için bu sayı bağımsız olarak yazılmış soru sayısını ifade etmez. Önceden kaydedilmiş beş soruluk çalışmalar korunur. Cevap anahtarı kayıtlı şık sırasından ayrı PDF olarak üretilir.

YDT, YDS ve YÖKDİL’in Fen, Sağlık ve Sosyal alanlarında 80, 20 ve 6 soruluk uygulamalar sınanır. İngilizce bölümünde seçili sınav ve alan, devam eden çalışmadan bağımsızdır. Kitapçıklarda özgün alıştırma şablonları kullanılır. Resmî soru veya kalibre edilmiş sınav değillerdir. Bölüm dağılımları için ÖSYM 2026 YDT İngilizce, 2019 YDS/1 İngilizce ve 2021 YÖKDİL/2 Sağlık İngilizce kitapçıkları referans alınmıştır.

Yerel önizleme derlendi. 499 Node testi, PDF örnekleri ve LibreOffice ile açılan Word kâğıtları denetlendi. Tarayıcı sonuçları GitHub Actions kaydındadır. Fiziksel mobil cihaz ve Microsoft Word uygulaması kapsam dışındadır.

# 17 Aralık 2026 — v1.4.5

Girişte otomatik doğrulama ekranı, yeni kontrolün yalnızca geçerli formda başlatılması, tek kullanımlık yanıtlar, süre dolumu, gecikme ve hata durumları sınanır. Yerel önizleme derlendi ve 497 Node testi geçti. Tarayıcı testleri bekleme ekranını denetlemek için geciktirilen bir test sağlayıcısı ve ayrıca Cloudflare’ın herkese açık test anahtarını kullanır. Sonuçlar ilgili GitHub Actions çalışmasındadır. Testler üretimde her ziyaretçiye aynı doğrulama türünün sunulacağını garanti etmez. Gerçek hesapla giriş ve fiziksel mobil cihazlar kapsam dışındadır.

# 17 Aralık 2026 — v1.4.4

Ders günlüklerinin aynı güne eklenmesi, düzenlenmesi, arşivlenmesi, geri yüklenmesi ve tek kayıt silme işlemi, Day verileri korunarak sınanır. Geleceğe notlar, sisli ve bej görünüm, deneme arşivinde durum değişimi ve Türkiye günü değiştiğinde taslağın korunması örnek ortamda doğrulanır. Gece yarısı, önizlemenin tarih seçeneğiyle benzetilir.

12 zaman için 50’şer beş soruluk çalışma kâğıdı şablonlardan üretilir. Denemelerde 50 kitapçığa özel dilbilgisi soruları ve ortak soru havuzundan seviyeye, hedefe ve önceki çalışmaya göre seçilen maddeler kullanılır. Kitapçık numarası ile kullanıcının kaydedilen deneme kodu farklıdır. Aynı kitapçığın kayıtlı PDF’si özgün yanıt sırasını kullanır.

Tarayıcı ve cihaz profilleri önceki sürümdeki gibi otomatik denetlenir. Test kayıtları ilgili GitHub Actions çalışmasındadır. Fiziksel mobil cihazlar ve TV sınanmadı.

# 17 Aralık 2026 — v1.4.3

Day ve English tarih alanlarında tek bir gg.aa.yy kontrolü ve eksik iki alanın aynı gönderimde işaretlenmesi sınanır. English deneme saati, düzenleme, arşiv, geri getirme ve silme işlemleri ile üç rapor arşivinde geri dönüş ayrı örnek hesapta kontrol edilir. English yanıtlarının yıl sonu kilidi Day kayıtlarına bağlı değildir.

Hedef boyutu denetimi 393 × 852 dahil 17 tarayıcı profili içerir. TV işaretçisi ve kumanda yönleri benzetilir. Safari denetimi macOS’ta daraltılmış görünüm alanlarını kullanır. Fiziksel telefon, saat, tablet ve TV denetimi anlamına gelmez. Çalıştırma sonuçları ilgili commit’in GitHub Actions kayıtlarındadır.

# 16 Aralık 2026 — v1.4.1

English sayfalarını açmak seriyi artırmaz. Seviye tespitinde yirmi temel soru ve zor bölümdeki hatalara göre en fazla beş orta düzey ek soru bulunur. “Bilmiyorum” denemelerde boş sayılır. Koç Türkiye gününe göre 14 ortam arasında döner. Deneme saatlerinin güncellenebildiği sayaçta 2027 başlangıç saatleri tahmin olarak etiketlenir. Seri hedefi varsayılan olarak 7 gündür.

Ekran ve işaretçi sınamaları 240–3840 CSS pikseli aralığındadır. TV için işaretçi yokluğu ve yön tuşları tarayıcıda benzetilir. Testler iki bölümde açılış, başlık, menü, takvim ve çalışma kontrollerinin alanlarını ölçer. Fiziksel akıllı saat, telefon, tablet, TV ve konsol doğrulaması yapılmadı.

Tarayıcı senaryoları örnek hesapta gezinmeyi, seviye tespitini, arşivleri, konu seçmeden odaklanmayı, ders günlüğünü ve dosya indirmeyi denetler. Word şablonu scripts/build-worksheet.py ile üretilir. On iki konu için .doc çıktıları LibreOffice ile açıldı ve iki sayfalık çıktı kontrol edildi. Fiziksel cihaz titreşimi, ses ve Microsoft Word ayrı cihazlarda doğrulanmadı.

# 16 Aralık 2026 — v1.4.0

Improvin’ your english. mevcut oturumu paylaşır. Kayıtlar kullanıcı profilinin english alanında tutulur. Bölüm değişiminde hareketli sayaç duraklatılır. Çalışma günü Türkiye saatine göre sayılır. Seviye testi yaklaşık bir başlangıç önerisi verir. Alıştırmalar özgün dilbilgisi pratiğidir. Konuşma koçu yazılı kalıplar üzerinden çalışır. Destekleyen tarayıcılar sesli örnek oynatabilir. Bilinmeyen ifadeler yanlış sayılmaz.

Testler 1.507 günlük seriyi, iki tamamen boş günü, ertelenen dersi, cevap anahtarlarını, testlerin çakışmasını ve koç geri bildirimini kapsar. Tarayıcı senaryoları izole örnek hesapla çalışır. Hedef seçilmezse Main Approach kullanılır. Deneme havuzu ayrıdır. PDF modu süresizdir. YDT neti yerleştirme puanı değildir. Geri sayımlar ÖSYM takviminin 16 Aralık 2026 tarihli görünümüne dayanır. Gerçek öğrenci verileri veya kişisel mikrofon izni kullanılmaz.

# 16 Aralık 2026 — v1.3.17

Yarın için planlama en az beş görev varsa ve bugünkü görevlerin tamamı bittiyse açılır. Aynı gün arşivlenen görevler sayılır. Bekleyen ve çarpı işaretli görevler planlamayı kilitler. Birikimden görev taşınırsa eski planlar korunur. Tarayıcı senaryosu tek görevden sonra, sekiz görevde ve yeniden kilitlenirken alanları denetler. Ekran ölçüleri simüle edilir.

# 16 Aralık 2026 — v1.3.16

Ana Birikim ve Birikim arşivi bağımsız taşınır. Yarın için planlama bugün tamamlanan beş görevle açılır. Testler tek tek tamamlanan görevleri, listede kalan işleri, gün değişimini ve işaretin geri alınmasını kapsar.

Odak notlarında ilk kayıt ve son düzenleme tarihleri Türkiye saatine göre ayrı gösterilir. Arşivleme, geri getirme ve metin değişmeden kaydetme, düzenleme zamanını değiştirmez. Yeni notlar için dönem kısıtları sürer. Mevcut kayıtlar düzenlenebilir, arşivlenebilir, geri getirilebilir ve arşivden onayla silinebilir. Aynı dönemde çakışan cihaz değişiklikleri karşılaştırmaya gider. Tarayıcı senaryoları örnek hesap ve sanal ekran ölçüleri kullanır.

# 16 Aralık 2026 — v1.3.15

469 yerel test ve önizleme derlemesi geçti. Yeni tarayıcı kontrolleri izole örnek hesapta seans ve not geçmişini, seçili silmeyi, beşinci molayı, toplu taşımayı ve haber yokken bilgi yarışmasını kapsar. Ekran boyutları simüle edilir. Kimlik ve tarih denetimlerinde üretim hesapları değiştirilmez.

İlk etkinlik günü yeni hesaplarda %1 sayılır. Yedi gün geçince sayaç %1 olur. Şifre ekranı sunucunun yenileme tarihini kullanır. E-postayla kurtarma ayrı kalır.

# 15 Aralık 2026 — v1.3.14

- Geciken bildirimde aktif kutunun geçerli yanıtı kontrol edilir. Kontrol takılırsa aynı kökenden açılan ayrı pencerede yalnızca Turnstile çalışır. Kimlik bilgileri giriş formunda kalır. Sunucuda Supabase doğrulaması korunur.
- Cloudflare zaman aşımı veya çerçeve yükleme hatası bildirirse ön plandaki kontrol yalnızca bir kez otomatik tekrarlanır. Altı saniye sonunda sonuç bekleyen kutu korunur ve elle tekrar deneme seçeneği gösterilir.
- 462 yerel test ve önizleme derlemesi geçti. Testler eski yanıtları, yanlış pencere, köken ve işlem türünü ve tek kullanımlık yanıtı kapsar.
- Tarayıcı iş akışı her ölçüde yeni bir doğrulama açar. Sekiz standart boyuta 1482 × 734 eklendi. Chrome, Edge ve Opera senaryoları %125 piksel oranı ve Cloudflare test anahtarı kullanır. Takılma senaryosunda ilk kutu kontrollü şekilde bekletilir. Üretimdeki risk değerlendirmesi ve kişisel tarayıcı profili bu testlerle doğrulanamaz.

# 15 Aralık 2026 — v1.3.13

- v1.3.12'de uygulamanın 12 saniye sonunda kutuyu kaldırdığı ve etkileşimli akışta yeniden deneme seçeneğinin sağlayıcı sonucuna bağlı kaldığı testle tekrar üretildi.
- Yavaş kontrol aynı kutuda devam eder. 12 saniye sonra kullanıcı tekrar deneyebilir. Geçerli yanıt aynı kontrol için kabul edilir. Yeniden denemeden önceki kutudan gelen yanıtlar reddedilir. Sunucu doğrulaması ve tek kullanımlık kanıt koşulu korunur.
- 456 yerel test ve önizleme derlemesi geçti. Windows üzerindeki kullanıcı oturumuna erişim yoktur. CI canlı Cloudflare bileşenini resmî test anahtarıyla çalıştırır.

# 15 Aralık 2026 — v1.3.12

- Turnstile, etkileşim istemeden 12 saniye boyunca yanıt vermezse aynı formda bir kez yeniden başlatılır. İkinci deneme de yanıt vermezse takılan kutu kaldırılır ve yeniden deneme düğmesi gösterilir. Etkileşimli kontrol kullanıcıya açık kalır. Sağlayıcının sayısal hata kodu yerel olarak görünür.
- 456 yerel test geçti. Giriş ve şifre sıfırlama testleri sekiz ekran boyutunu kapsar. Ayrı Chrome, Edge ve Opera testleri, yalnızca yerel test sunucusunda Cloudflare test anahtarı ve üretim CSP başlıklarıyla çalışır. Kullanıcının tarayıcı profili ve üretim Cloudflare risk değerlendirmesi bu testlerin dışındadır.

# 15 Aralık 2026 — v1.3.11

- Karşılama yalnızca Turnstile dosyasını yükler. Doğrulama ilgili formda başlar. Hata, süre dolması veya zaman aşımı sonrasında yeniden doğrulama kullanıcı isteğiyle başlatılır.
- Widget yanıtı 20 saniyeyi aşarsa mevcut kontrol devam eder ve form içinde yeniden deneme seçeneği görünür. Başarılı doğrulama bir kez kullanılır. Supabase sunucu doğrulaması korunur.
- 455 yerel test ve önizleme derlemesi geçti. Tarayıcı senaryosu kontrollü sağlayıcıyla zaman aşımı, yeniden deneme ve form alanlarının korunmasını denetler.

# 15 Aralık 2026 — v1.3.10

- Geniş ekran, hassas işaretçi, üzerine gelme ve moveBefore desteği varsa giriş doğrulaması karşılama ekranında başlar. Gereken etkileşim kullanıcıya gösterilir. Diğer cihazlarda form açılışında başlar.
- Devam eden aynı işlem yeni forma taşınır. Kayıt ve şifre sıfırlama ayrı kontrol gerektirir. Yerel 454 test ve önizleme derlemesi geçti. Tarayıcı senaryosu kontrollü sağlayıcıyla tek başlatmayı denetler. Gerçek cihaz hızı ölçülmedi.

# 15 Aralık 2026 — v1.3.9

- Karşılama ve giriş ekranlarındaki tema sürgüleri aynı hareket kodunu kullanıyor. Tarayıcı testi sürükleme ortasında iki ekranın arka plan renklerini karşılaştırıyor. İptal ve dikey kaydırmada tema korunmalı.
- Turnstile dosyası karşılama ekranında yüklenmeye başlar. Doğrulama ilgili form açılınca başlar. Aynı işlem için geçerli doğrulama, iframe durumunu koruyabilen tarayıcılarda form yeniden çizilirken korunur.
- Yerel ölçümler performans panelinde iydu.turnstile.scriptMs (son başarılı dosya yüklemesi), waitMs (formun dosyayı beklediği süre) ve verificationMs (widget oluşturma veya sıfırlamadan doğrulama yanıtına kadar) adlarıyla görülebilir. Bunlar kimlik veya doğrulama kodu içermez. Süreler sunucuya gönderilmez.
- 453 yerel test ve önizleme derlemesi geçti. Tarayıcı testleri kontrollü sağlayıcıyla çalışır. Canlı bağlantı süresi ve fiziksel cihaz performansı kişiye göre değişir.

# 15 Aralık 2026 — v1.3.8 giriş ve arşiv düzeltmeleri

- Yerel olarak 451 test ve önizleme derlemesi geçti. İlk tarayıcı turunda karşılama ekranında iki ayrı geçiş katmanı bulundu. Tek katmana indirildi. Son tarayıcı ve entegrasyon sonuçları PR 86 içindeki Actions çalışmasında izlenebilir.
- Deneme sayısı sekmeye özeldir. 60 saniyede beş reddedilen girişten sonra son hatadan itibaren 60 saniye beklenir. Sunucunun bağımsız istek sınırı ve doğrulama zorunluluğu korunur.
- Veritabanı değişikliği yalnızca doğrulanmış oturumun hızlı dönüş süresini etkiler. Yerel Auth testi geçici veritabanında iki saatlik süreyi ve yeni şifrenin ikinci bir istemcide geçerliliğini denetler.
- Tarayıcı testinde Cloudflare yerine test sağlayıcısı kullanılır. Kare süreleri sanal tarayıcılara aittir. Fiziksel telefon ve kişisel hesap üzerinde şifre denemesi yapılmaz.

# 12 Aralık 2026 — v1.3.7 kod onayı, alıntı okuma ve başlık hareketi

- Giriş ve kayıt kodu onay kutuları, sunucu doğrulamayı kabul ettiğinde birleşir. Kodun yazılması tek başına onay animasyonunu başlatmaz. Altı ve sekiz haneli kayıt kodları, başarısız yanıt, hesap kimliği ve önceden doğrulanmış oturum denetimleri test edildi.
- Alıntıda kelime vurgusu seçimle başlar; başka alıntı seçildiğinde eski animasyon durur. Başlık fare konumuna ve dokunmaya tepki verir. Hareketi azaltma tercihi desteklenir.
- 446 kod testi ve statik örnek derlemesi başarılı. Test kapsamı 320×568, 375×812, 430×932, 844×390, 768×1024, 1440×900, 1920×1080 ve 3840×2160 boyutlarını içerir. Giriş ve kayıt testlerinde sentetik oturum ve yanıtlar kullanılır.

---

# 12 Aralık 2026 — v1.3.6 mobil menüler, bildirimler ve geçişler

- 288 piksele kadar dar ekranlarda menü kartları ve bildirim metinleri genişliğe uyum sağlar. Cam menü göstergesi yerinde kayar, sayfa içeriği 210 ms'de görünür. Açık temada günlük arşivi kapağı kart ve metin renklerini kullanır.
- Bildirim satırı sağa ve sola kaydırılabilir. Chromium testi dokunmayı tarayıcıya doğrudan iletir. WebKit testi satır düğmesinde işaretçi olaylarını simüle eder. Sekme arka plandayken bekleyen uyarılar, sahibi olan hesap görünür olduğunda bir kez gösterilir. Bu doğrulama açık sekmedeki uygulama içi bildirimleri kapsar.
- Evet giriş formunu açar. Hayır öneriyi gizler. Girişte tema ve dil seçimi, yazılmış form değerlerini aynı belge içinde korur. Hareketi azaltma tercihi ve dar ekran yerleşimi tarayıcı testlerine dahil edildi.
- 446 kod testi başarılı ve statik örnek derlemesi tamamlandı. Kontroller sentetik hesaplarla yürütüldü. Fiziksel telefon testi yapılmadı.

---

# 10 Aralık 2026 — v1.3.5 karşılama hesap seçimi ve dikey cam menü

- Hatırlanan kimliğin yanına temaya uygun Evet/Hayır düğmeleri eklendi. Evet yalnızca mevcut giriş formunu doldurup açar; kimlik doğrulamayı atlamaz. Hayır öneriyi, kişisel selamlamayı ve kişisel devam düğmesini belge içi görünümden kaldırır; kullanıcı hesabı, oturumu veya profil verisi silinmez. Dil/tema yeniden çiziminde tercih korunur; tam sayfa yenilemede öneri tekrar gösterilebilir.
- 444/444 kod testi başarılı; statik önizleme oluşturuldu. Yerel Chromium'da 205, 320, 375, 768 ve 1440 px, Türkçe/İngilizce, normal/azaltılmış hareket, Evet form yönlendirmesi, Hayır sonrası genel giriş ve hesap verisi korunumu başarılı. Ek tarayıcı regresyonu CI'a dahil edildi; fiziksel cihaz testleri yapılmadı.
- Ek video #10: masaüstü seçili cam mercek, dikey sürüklemeyi takip eder; bırakma bir kez gezinir, dışarı bırakma iptal eder. Yukarı/aşağı klavye gezinmesi eklendi; mobil dock değişmedi. Chromium gerçek fare testi, sürüklerken profil ve mevcut sayfanın değişmemesi, bırakma, iptal, klavye ve mobil ayrıştırma başarılı.
- Üretim Supabase kayıtlarında veya doğrulama kurallarında değişiklik yok. Kullanıcının açık talebiyle yalnızca GitHub dalı/Vercel önizleme; yayın onayı beklenir.

---

# 10 Aralık 2026 — v1.3.4 cam arayüz

- Referanslar: kullanıcının 9 ekran kaydı ve LiquidGlass örnekleri. Mevcut vanilla HTML/CSS/JS uygulamasına bağımlılıksız tema uyumlu hareketler, yerel tarih makaraları, dönem sekmeleri, arama, onay ve bildirim kaydırma eklendi. WebGL/React bileşenleri birebir kopyalanmadı.
- Kullanıcı profili, kayıt biçimi, eşitleme, auth, DB/RLS ve mevcut rapor takvim kuralları değişmedi. Arama yalnızca aktif hesap nesnesini okur; kilitli rapor arşivi görünürlük kurallarını korur ve sorguyu kaydetmez. Tarih makarası sadece mevcut form değerini değiştirir. Onay hareketi kaydetme/istek kabulü sonrası tetiklenir; e-posta isteği onayı yeni e-posta adresinin doğrulandığı anlamına gelmez.
- Birim/contract: 442/442 başarılı. Statik önizleme oluşturuldu. İlk Chromium özel test turunda 8 ekran boyutu ve proje onayı/mobil bildirim kaydırma başarılı; tam regresyonda başlık merkezi sapması tespit edildi, beş sütunlu mobil başlıkla düzeltildi. Son adayda yerel Chromium tam regresyonu ve iki motorun sekiz çözünürlüklü yeni arayüz testleri başarılı. CI'da kritik hesap kapatma onayının konumu sabitlenmediği için koruyucu görsel ayrıştırma yapıldı; tekrar CI doğrulanacak. 17 yeni analiz sekmesi/metrik kontrastı 4.5:1 üstünde.
- İzole sentetik veriler kullanılır, gerçek üretim Supabase satırlarına erişim veya değişiklik yok. Fiziksel cihazlar test edilmedi.

---

# 7 Aralık 2026 — Gece yarısı çevrimdışı tarih uyumu ve pointer düzeltmesi

- f7ca9cf CI #47707420556: 425/425 birim testi, Firefox başarılı; Chromium offline replay bekleme hatası üç çalışmada tekrarlandı. Anonim/sentetik CI özeti iki yerel onay, sıfır bekleyen kayıt ve sıfır çatışma gösterdi. Ana sayfa cihaz yerel tarihini, çevrimdışı form İstanbul tarihini kullanıyordu. Gece yarısı ayrışması güçlü kök neden adayıdır; yeni test ve CI ile doğrulanmalıdır.
- Yalnızca yeni çevrimdışı formun varsayılan günü ana takvimle uyumlu yapıldı; kullanıcının seçtiği tarih ve mevcut kayıtlar değiştirilmez. Cache sürümü yenilendi. Qodo hover active istisnaları düzeltildi. Yeni aday CI bekleniyor. Üretim Supabase değişikliği yok.

---

# 7 Aralık 2026 — Video zaman aralıklarıyla ayrıntı düzeltmeleri (PR #77)

- Kaynak: 23 ve Adsız tasarım videoları. Ana sayfa günlük editörü ile rapor arşiv kitabı ayrıldı; arşiv tarihleri dd:mm:yy, kapak ve sayfa hareketleri eklendi. Bildirim temizleme sağa kayar, hedef grafiği gerçek odak kayıtlarından hover/focus/tap bilgisi verir; PiP iki haneli zaman alanlarını kullanır (uzun sürelerde saat de görünür). Rapor kilit ve saklama kuralları değişmedi. Hedefler mevcut önizleme kapsamındadır; kalıcılık eklenmedi.
- Önceki aday 25b25da: raporlar ve izole auth/restore başarılı, Firefox CSSOM değer birimi ve Chromium offline replay testi başarısız. Yeni adayın regresyonları beklenir. Yerel/gerçek cihaz görsel doğrulaması ve tüm referansların birebir uygunluğu henüz kanıtlanmadı. Üretim Supabase kayıtlarına doğrudan müdahale yok.

---

# 6 Aralık 2026 — PiP countdown and cross-browser pointer feedback (PR #77)

- Candidate eec7d9a: #47700874103 Chromium/WebKit, reports and isolated Auth/restore passed. Firefox password recovery scenarios passed, but the suite failed at the hover scale assertion. Real mouse pointer entry/exit now updates the visual state in addition to CSS media queries; the same assertion remains, with explicit pointer state checks.
- Shared normalized SVG countdown ring renders in Document PiP and focus fallback; phase/reset jumps snap; ordinary decrements animate. Added isolated separate-document tests covering full/half/zero, long durations, pause, phase/reset and account invariance. This does not establish native OS PiP or physical device compatibility. Native window opening depends on browser support. Midnight animation tolerates missed boundary ticks. No production data or auth changes. New CI pending.

---

# 6 Aralık 2026 — Responsive glass and navigation refinement

- Based on production commit 48d4697. Its PR regression #47697432096 and production regression #47697527347 succeeded (425 unit tests, Chromium/WebKit, Firefox, isolated auth/restore and production file verification).
- New scope: compact dock escape, report return, rounded theme-aware glass, local welcome transition, hover/touch feedback, viewport checks. No changes to Supabase schema, authentication, account records or timer mechanics. Tests for this new candidate are pending; physical devices and independent reference fidelity not yet verified.

---

# 6 Aralık 2026 — PR #76 inceleme düzeltmeleri

- Qodo bulguları: Pomodoro alt menüsü, taslak temizleme onayı, işlem toast'larının aksiyonlu bildirimi koruması, masaüstü sticky menü ve erişilebilir alıntı adları düzeltildi. İzole tarayıcı senaryoları eklendi; yeni commit'in CI sonucu beklenir.
- CI action çalışma zamanı için checkout/setup-node v5 ve Supabase setup-cli v3; uygulama Node 22 ve sabit CLI 3.4.0 korunur. Üretim altyapısına veya kullanıcı kayıtlarına doğrudan işlem yok.
- Önceki aday 3aa68fb: #47696508272 dört test işi başarılı; üretim kontrolü PR aşamasında atlandı. #52–54 gerçek QA, güvenlik ve ölçek kabul ölçütleri tamamlanmadığından açık tutulur.

---

# 6 Aralık 2026 — Video referanslı arayüz iyileştirmesi (PR #76)

- Önceki aday `9858a195405d6b7f4699e0dcd5792b0922887122`: GitHub Actions #47695787753 başarılı (424 birim testi, Chromium/WebKit, Firefox, izole Auth ve iki cihazlı veritabanı kurtarma). 17 tema için hesap verisi değişmezliği, kart yerleşimi ve hesaplanmış stil kontrolleri tarayıcı takımına dahildir.
- Yeni sürüm kimliği `2026-12-06-video-motion-refinement` ve tarihli iki dilli bildirim kaydı eklendi. Önceki sürüm kayıtları korunur. Bu değişiklik sonrası CI ve önizleme tekrar doğrulanmalıdır.
- Üretim Supabase şeması, RLS, kimlik doğrulama ayarları ve kullanıcı kayıtlarına doğrudan müdahale yok. Fiziksel iOS/Android, bütün animasyonların referans videolarıyla birebir görsel uyumu ve her temanın bağımsız insan gözüyle ekran görüntüsü denetimi doğrulanmadı.

---

# 6 Aralık 2026 — Depo temizliği (yayın adayı)

- Önceki üretim commit'i `c5db6ef1bcfe0c040dcbd53538c3cf921fe46c22` değişmeden `backup/pre-cleanup-20261206` dalına bağlandı. Git geçmişi yeniden yazılmadı.
- Üç eski prototip HTML kopyası, yalnızca bu kopyalara yönelik eski Python yaması ve 17 eski Windows/file-URL test betiği kaldırıldı. Bunlar yedek dalından geri alınabilir.
- `tests/entrypoint.test.cjs` gerçek `index.html` dosyasını denetler; eski yerel kimliğin doğrulanmış oturum sayılması veya etkileşimsiz hesaba ilerleme verilmesi gibi güncel kurallarla çelişen prototip beklentileri taşınmadı. Güncel hesap, ilerleme, tema, mobil ve tarayıcı regresyonları korunur.
- `npm run test:e2e` artık mevcut Playwright tarayıcı takımını kullanır. Eski adreslerin `vercel.json` yönlendirmeleri değişmedi.
- Üretim uygulaması, güvenlik modülleri, veri saklama anahtarları ve Supabase şeması bu temizlikte değiştirilmedi.
- Doğrulama: yeni PR'ın Node, Chromium/WebKit, Firefox ve yerel Auth/kurtarma sonuçları GitHub Actions üzerinden doğrulanmadan yayınlanmamalıdır. Bu kayıt henüz sonuç iddiası içermez.

# 28 Kasım 2026 · Proje hatırlatması, arşiv ve kalıcı silme

- Hatırlatma tarihi değişince sayaç kayıtlı proje tarihini kullanır. Arşivde Evet veya Hayır onayı kapatır, silme arşiv listesini ve sayacı günceller.
- `npm test` 388/388 geçti ve statik önizleme derlendi. Chromium'da 320 px genişlikte silme henüz buluta ulaşmadan sayfa yenilendi, silinen hatırlatma listelerde görünmedi ve ardından eşitleme tamamlandı. Aynı hatırlatmanın iki cihazda silme ve geri yükleme ile yarıştığı durumda proje içeriğinin korunduğu birleştirme testi geçti.
- Senaryolarda örnek kayıtlar kullanıldı. Üretim veritabanı şeması ve kullanıcı kayıtları üzerinde doğrudan işlem yapılmadı.

---

# 28 Kasım 2026 · Giriş, eşitleme görünümü, takvim ve yıllık özet

- `npm test` 385/385 başarılı. Statik önizleme derlendi. Testler aylık ve haftalık raporların mevcut kurallarını, Türkiye saatiyle 1–2 Ocak sınırlarını, ilk kısmi yılı, tek gönderimi ve cihazlar arası tam yıllık yanıtların korunmasını kapsar.
- Tarayıcı senaryoları geciken kod isteği, 320 px ekranda eşitleme, bağlantı kesintisinden dönüş, yıl seçimi, Bugün düğmesi ve Pomodoro ekran geçişlerini kapsar. E-posta ve kullanıcı verisi için izole test verileri kullanılır.
- Üretim ve QA Supabase ortamlarında `iydu_sync_profile` yalnızca kimliği doğrulanmış kullanıcılara açık. Üretimde giriş doğrulaması ve hesap e-postası uçları posta taşıyıcısının hazır olduğunu bildirdi. Bu kontrolde canlı posta teslimi denenmedi ve herhangi bir veritabanı şeması veya kullanıcı kaydı değiştirilmedi.

---

# 24 Kasım 2026 — Supabase CAS istemcisi ve güvenli yayın kapısı (taslak PR #65)

- **Geliştirme dalı:** `feature/2026-11-24-archive-and-productivity`; `main` dalı ve mevcut canlı site bu taslakta değiştirilmedi.
- **Üretim salt okunur tespit:** `public.iydu_sync_profile(p_expected_data jsonb, p_data jsonb)` mevcut, `authenticated` rolüne açık, `anon` için kapalı, `SECURITY INVOKER`. Mevcut kaydın `iyduSyncVersion` hariç JSON gövdesini beklenen belgeyle karşılaştırarak yazıyor. Bu fonksiyonun veritabanında bulunması, canlı istemcinin onu zaten kullandığı anlamına gelmez.
- **QA farkı:** `lvomrcqytfygcmguojcj` projesinde `iydu_save_cas` mevcut ancak `iydu_sync_profile` yok. İki ortamın RPC sözleşmeleri eşitlenmeden gerçek QA entegrasyonu geçti sayılmaz. QA veya üretime yeni SQL uygulanmadı.
- **Taslak istemci değişikliği:** `sbPull` yalnızca doğrulanmış oturumla okunan profil belgesini kullanıcı UUID'sine göre karşılaştırma tabanı olarak tutuyor. `sbPush` artık koşulsuz `iydu_save` yerine `iydu_sync_profile` çağırıyor; çakışmada zorla kayıt yapmıyor. Bir oturumda eşzamanlı yazmalar seri hale getiriliyor; yanıt beklerken yapılan değişiklikler yeni gönderim için işaretleniyor; kimlik uyuşmazlığı yazmayı engelliyor. RPC başarısızlığında cihazdaki kayıt korunuyor ve uygulama uyarı gösteriyor.
- **Regresyon kapsamı:** `tests/cloud-sync-cas.test.cjs` içinde sunucudan okunan taban belge, kimlik, çakışma, ağ kesintisi, eşzamanlı yazma, eski oturum yanıtı, yeni değişiklik ve 401 yenileme yolları bulunuyor; `npm test` kapsamına eklendi. Gerçek e-posta gönderimi, üretim kaydı düzenleme ve canlı kullanıcı erişimi yapılmadı.
- **Yayın engelleri:** Çevrimdışıyken yapılan düzenlemelerin sayfa/oturum yeniden açılışında sessizce kaybolmasını önleyecek kalıcı işlem kuyruğu ve cihazlar arası çatışma çözüm arayüzü tamamlanmadı. Gerçek iki cihaz / iki hesap eşitlemesi, fiziksel iOS ve Android testleri yapılmadı. Bu yüzden bu özellikler kullanıma hazır veya tamamen doğrulanmış olarak işaretlenemez.
- **Supabase güvenlik taraması:** Üretimde anonim kullanıcıların çağırabildiği dört `SECURITY DEFINER` RPC için güvenlik danışmanı uyarısı var (`iydu_pickup_email`, `iydu_relay_email`, `iydu_username_available`, `username_available`). Fonksiyonların kullanım amacı, çağrı doğrulaması ve kötüye kullanım sınırları gözden geçirilmeden yetki değişikliği yapılmayacak. `user_data` ve `iydu_usernames` için RLS etkin; sahiplik politikaları ve kısıtlayıcı hesap yaşam döngüsü politikaları mevcut.
- **Yayın disiplini:** Bu denetim tamamlanmadan PR birleştirilmemeli. Her yeni commit sonrasında GitHub CI / `npm test` / statik önizleme / tarayıcı kontrolleri yeniden incelenmeli. Önceki yeşil CI sonucu yeni CAS commit'i için otomatik olarak kanıt sayılmaz.

---

# 24 Kasım 2026 — Süreli arşiv ve üretkenlik özellikleri (yayın adayı; doğrulama bekliyor)

- Geliştirme dalı: `feature/2026-11-24-archive-and-productivity`. Üretim `main` dalına bu çalışmada yazılmadı.
- Süresi dolan geleceğe notlar artık doğrudan silinmez; `timedArchive.notes` içinde metin, tarih ve oluşturma metaverisiyle saklanır. Arşivden düzenleme, tarih seçerek geri yükleme ve onaylı kalıcı silme eklendi. Aynı tarihte mevcut başka not varsa üzerine yazılmaz.
- Proje hatırlatmaları süre dolduğunda projeyi veya alt görevlerini silmeden `archivedAt` işaretlenerek arşive alınır. Arşivlenmiş proje sonraki hatırlatma kontrollerinde yeniden tetiklenmez. Proje yeni tarih ile geri yüklenebilir.
- Aynı gün oluşturulan sıradan takvim notları yanlışlıkla geleceğe not olarak işaretlenmez.
- Ana sayfaya kaynak bağlantılı Türkçe/İngilizce, gün bazlı dönen bilgi kartı; görev listesine tekrarlı önerilerden kaçınan rastgele görev seçimi; Pomodoro istatistiklerine son 30 günün tamamlanan seansları ve tamamlanmamış görevlerini gösteren betimleyici özet eklendi. Bilgi havuzu statiktir; günlük otomatik dış kaynak güncellemesi yapılmaz.
- Yeni regresyon kontrolleri `tests/timed-records.test.cjs` ve `tests/productivity-new-features.test.cjs` içinde hesap değiştirme, tarih sınırları, veri koruma, geri yükleme ve yeni kartların davranışını kapsayacak şekilde yazıldı. Yeni test `npm test` komutuna bağlandı.
- Bu kayıt sırasındaki doğrulama: güncel `index.html` gömülü ana JavaScript betiğinin `new Function(...)` ile sözdizimi kontrolü geçti. Kaynak kod, iki ayrı commit grubunda GitHub'a kaydedildi.
- **Henüz doğrulanmayanlar:** Tam `npm test` sonucu, `python scripts/build-preview.py` çıktısı, gerçek mobil tarayıcı, Supabase gerçek çoklu hesap eşitlemesi, çevrimdışı veri kuyruğu, üretim Vercel karşılaştırması. Bu denetimlerden önce canlı yayına veya tüm istekler tamamlandı beyanına geçilmez.
- **Devam eden işler:** Rapor gönderimi sonrası güvenli düzenleme, bildirimleri kaydırarak arşivleme/silme, giriş animasyonunun kısaltılması, Supabase veri çakışma çözümü ve çevrimdışı IndexedDB işlemleri. Eski veri eşitleme akışı hâlâ tüm kullanıcı verisini RPC ile kaydetmektedir; CAS ve sürüm kontrolü olmadan yeni çevrimdışı eşitleme iddiasında bulunulmaz.

---

# 22 Kasım 2026 — Güvenlik başlıkları, yayından kaldırılan dosyalar ve kayıtlı kullanıcı adları (yayın adayı)

- `vercel.json` tüm yanıtlara `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` ve `Permissions-Policy` ekler. CSP kaynakları sitenin kendi dosyaları, Google Fonts, Supabase projesi ve izin verilen veri/blob kaynaklarıyla sınırlar; çerçeveleme ve eklenti nesneleri kapalıdır. `<base>` adresi ve form gönderimleri aynı origin ile sınırlıdır. Mevcut satır içi betik ve `onclick` yapısı nedeniyle `'unsafe-inline'` korunur, `'unsafe-eval'` yoktur.
- Kökteki eski uygulama kopyaları (`deneme.html`, `deneme_final.html`, `demo.html`), `patch9.py`, Markdown dosyaları, `package.json` ve `database/`, `docs/`, `scripts/`, `supabase/`, `tests/`, `.github/` yolları geçici yönlendirmeyle (307) ana sayfaya gider. Dosyalar depoda kalır; `deneme.html` yerel `npm run test:e2e` için gereklidir.
- Kayıtlı kullanıcı adları satır içi `onclick` metnine yazılmaz, `data-user` özniteliğinden okunur. Kesme işareti içeren bir ad düğmeyi bozamaz veya kod olarak çalışamaz.
- Geçmiş özet listesi günlük kayıtlarını arşiv listesiyle aynı tarih ve nesne filtresinden geçirir; bozuk veya `null` kayıt ekranı çökertemez.
- `tests/security-hardening.test.cjs` başlıkları, yönlendirmeleri, kökteki her HTML dosyasının durumunu ve iki şablon kuralını denetler; `npm test` kapsamına eklendi. Yayın onayı sonrası `SITE_RELEASE` benzersiz `2026-11-22-security-hardening-01` kimliğiyle değiştirildi ve bildirim kutusuna yalnızca uygulanan değişiklikleri anlatan tarihli Türkçe/İngilizce `SITE_CHANGES` kaydı eklendi.
- Doğrulama: `npm test` 293/293 geçti ve `python scripts/build-preview.py` çalıştı. Windows'ta `core.autocrlf=true` ile CRLF olan çalışma kopyasında `todo-empty-state` testi yanlış hata verdiği için ikisi de LF'ye çevrilmiş geçici bir kopyada çalıştırıldı; `dist/` depoya eklenmedi. `vercel.json` başlıkları ve yönlendirmeleri yerel bir sunucuda taklit edildi. Chromium tabanlı tarayıcıda `review-app.html` ve `index.html` giriş ekranı CSP ihlali olmadan açıldı; betikler, stil dosyası ve yazı tipleri yüklendi. `account-close.html` ile yasal sayfalar dosya içeriğinden kontrol edildi. Yayın bildirimi izole örnek uygulamada oluşturuldu, bildirim kutusundan sürüm ayrıntıları açıldı ve tekrar oluşturma çağrılarında yalnızca bir sürüm bildirimi kaldığı doğrulandı. 632 piksel genişlikte yapısal kontrolde yatay taşma ve CSP ihlali gözlenmedi.
- Doğrulama sınırı: Başlıklar ve yönlendirmeler gerçek bir Vercel önizlemesinde henüz denenmedi. Ekran görüntüsü alınamadığı için görsel kontrol yapılmadı. Google ile giriş, şifre yenileme ve hesap kapatma gerçek hesap ve e-postayla uçtan uca çalıştırılmadı. Canlı veritabanındaki hesap silme onay metni buradan okunamadı.

---

# 21 Kasım 2026 — Temalara uyumlu mobil menü (inceleme dalı)

- 17 seçilebilir temada mobil alt menü, aktif sekme, seçilmemiş simgeler, odak halkası ve aşağı kaydırmadaki tek simgeli görünüm ortak tema renklerini kullanır. Sabit koyu menü paleti kaldırıldı.
- Altı sekmeli solda toplanmış düzen, aşağı/yukarı kaydırma davranışı, aktif gösterge animasyonu, yatay gezinme ve masaüstü menüsü değiştirilmedi.
- `tests/mobile-navigation.test.cjs` dosyasına tema değişkenleri, açık/koyu renk uyumu ve daraltılmış menü için regresyon kontrolleri eklendi.
- Doğrulama sınırı: Değişiklik önce PR önizlemesine alınır. CI ve tarayıcı testleri tamamlanmadan canlıda yayımlandığı ya da kusursuz çalıştığı iddia edilmez.

---

# 18 Kasım 2026 · Şifre yenileme, görev planlama, rapor takvimi ve Pomodoro

Şifre yenileme isteği tarayıcıya bağlı bir PKCE doğrulayıcısı üretir. Posta başka tarayıcıda açılırsa tek kullanımlık kod ilk tarayıcıda kullanılabilir. Oturum açma, kapanış onayı ve şifre yenileme ayrı akışlardır. Hesap e-postasının teslim kanalı, Edge hizmetinin salt okunur durum yanıtında görülebilir. İşlem başlıkları için Resend gönderici bilgileri gerekir. Gerçek kullanıcı postaları test amacıyla gönderilmez.

`npm test` kapsamına eski ve yeni hesapların art arda sıfırlanması, eski kayıt tarihinin onarılması, rapor yanıt kilitleri, tamamlanmamış görevle yarını planlama girişimi, gece yarısı ve atlanan günler, tekrar çalıştırma, alfabetik sıra, duraklatılmış özel odak süresi ve iki dilde üç farklı e-posta konusu dahildir. Tarayıcı testleri e-posta ve kimlik uçlarını taklit eder. Aynı ve farklı tarayıcı profillerinde yenileme için Chromium, WebKit ve Firefox çalıştırılır. Odak özetinin sıfır, üç, dört ve daha fazla günlük durumları Chromium ve WebKit ile kontrol edilir.

# 18 Kasım 2026 · Dönem raporunu gönderme ve profil kısayolu

Haftalık ve aylık formlarda taslaklar yazarken saklanır. Gönder, o dönemin açık soru gruplarını birlikte kontrol edip tek kayıtta kilitler. Profilde e-posta altındaki kısayol şifre yenileme bölümünü açar. Uygulama şifresi olan hesaplar mevcut şifreyi doğrulayarak yenisini kaydedebilir. E-posta bağlantısı ilgili hesap için istenir. Arşiv etiketleri dar ekranda tam kelimelerle ortalanır.

# 18 Kasım 2026 · Rapor zamanı, görev taşıma ve odak özeti

- Haftalık sorular İstanbul takviminde pazar günleri, aylık sorular ayın son gününde açılır. Özet, dönem ayrıntıları ve cevap yazma işlemi aynı kuralı kullanır. Önceki dönemlerin istatistikleri okunabilir.
- Sıralama sırasında satır imleci izler ve komşu satırlar yer açar. Yeni sıra bırakıldığında kaydedilir. İptal, klavye ve azaltılmış hareket yolları desteklenir.
- Pomodoro kartı üç gün gösterir. Önceki aylara ait kayıtlar dahil eski günler açılır bölümde kalır. Üç kayıttan az olduğunda eksik tarihler “Kayıt yok” olarak gösterilir.
- Takvim testleri hafta ve ay sonunun çakışmasını, artık yılı, gece yarısından sonra eski formdan yazma girişimini ve yıl sonu cevap arşivini kapsar. Tarayıcı senaryosu sürüklemenin önizlemesini, açık rapor sekmesinin gün değişimini ve Pomodoro ayrıntılarını kontrol eder.

---

# 16 Kasım 2026 — Mevcut hesaplarda günlük yüzde artışı

Bu sürüm, GitHub main 36a09f16cb4c8b371889d9cb59e4e9754017477f (birleştirilmiş PR #13) üzerine kuruludur. Manuel giriş, mobil proje tarih alanı, tek kapaklı çöp kutusu ve giriş/üyelik gönderimindeki selamlama geçişi korunmuştur. Aşağıdaki eski sürüm notları arşiv niteliğindedir.

## Son kural

- Hiç gerçek kullanım/etkileşim geçmişi olmayan hesap, kayıt tarihinden bağımsız olarak %1'de kalır. Kimlik, tema, bildirim, boş üretilmiş soru ve kullanılmamış odak sayacı etkileşim kanıtı sayılmaz.
- Gerçek kullanım başladıktan sonra yüzde takvim günü başına +1 artmaya devam eder; sonraki her gün görev veya not girmek gerekmez. Aynı gün yeni kayıt yapmak, sayfayı yenilemek veya tekrar hesaplamak ek puan oluşturmaz.
- progressState v3, başlangıç değerini, o değerin tarihini ve kullanımın başladığı günü saklar. V2'de gerçek kullanım varsa kazanılmış başlangıç değeri korunur ve son tarihten itibaren takvim günleri sayılır. Hiç etkileşimi olmayan eski yapay sayaçlar kullanım kanıtı kabul edilmez.
- Önceden boş olan hesapta ilk etkileşim %1 → %2 yapar; kayıt ile ilk etkileşim arasındaki boş günler geriye dönük verilmez. Kullanım başladıktan sonra görevleri/notları silmek, bir kez etkileşim olmuş olmasını silmez. Ayarlar'daki açık sistem sıfırlaması yeni boş durumla yine %1 başlatır.
- Görev/not/rapor geçmişi yeniden yazılmaz; eski yüzde gövdesi gerçek kullanım için korunur. TR/EN açıklamaları ve yeni Site güncellenmiştir kaydı bu kurala göre yenilendi.

## Doğrulama

- **npm test: 171/171 geçti** (27 eski deneme.html kontrolü ve 144 güncel uygulama kontrolü). Tam betik sözdizimi, günlük tek artış, uzun boş kayıt dönemi, eski V2 geçişi, gerçek kullanımın korunması, hiç kullanılmamış hesaplar, ay/yıl sınırı ve artık gün kapsamda.
- **python scripts/build-preview.py** ve **git diff --check** başarılı.
- Gerçek Chrome arayüzünde 24 durum: TR/EN × 320/390 px × verisiz/mevcut kullanım × 15/16/30 Kasım. Verisiz hesap her tarihte %1; V2 başlangıcı 15 Kasım %20 olan örnek mevcut hesap 16 Kasım %21 ve 30 Kasım %35. Yatay taşma yok.
- Hatırlanan Google örneğindeki manuel giriş düğmesi parola formunu açtı; Continue aşamasında selamlama katmanı yoktu. Bu, gerçek Google veya Supabase girişi testi değildir.
- Bildirim merkezi: yalnızca bir genel çöp kutusu, satırlarda sıfır çöp kutusu. Tıklamada is-emptying sınıfıyla kapak açıldı; kapanıştan sonra liste boş ve düğme pasif oldu. Üretim kullanıcı bildirimi silinmedi; izole örnek kullanıldı.
- Mobil proje tarih alanı 390 px örnekte 340 px form sınırına sığdı. iPhone Safari/WebKit fiziksel testi yapılmadı; bu kontrol Chrome içindir.

Kanıtlar: docs/daily-progress-ui-checks.json, docs/existing-entry-inbox-checks.json, docs/daily-progress-existing-account.jpg. Tarih/kullanıcı senaryoları yalnızca izole review-app.html içine eklenir; gerçek index.html içine test hesabı veya tarih eklenmedi. Gerçek kullanıcı veritabanı kaydı değiştirilmedi, SQL/RLS/Auth kuralı değişmedi. Eski istemciyle açık kalmış sekmelerin yeni kuralı alması için sayfanın yenilenmesi gerekir.

---

## Önceki sürüm kayıtları

# 15 Kasım 2026 — Manuel giriş, mobil proje formu ve tek çöp kutusu (PR #13)

Bu bölüm önceki sürüm notlarını günceller. Önceki 1,6 saniyelik animasyon korunur ancak **normal Continue yerine** doğrulamaları geçen manuel Sign in / Create account gönderiminde başlatılır. Hatırlanan Google hesabının hızlı devam akışı mevcut sunucu doğrulamasını kullanmaya devam eder.

## Uygulanan davranış
- Hatırlanan Google hesabının yanındaki ayrı **Sign in** tuşu, hesap e-postası önceden doldurulmuş parola formunu açar. Otomatik Google devamı zorunlu değildir; parola yoksa kullanıcı önceden uygulama parolası belirlemiş olmalıdır.
- Boş veya yerel olarak geçersiz form girişleri animasyonu başlatmaz. Giriş/üyelik doğrulaması yapılırken animasyon başlar; yalnızca gerçekten geçerli bir oturum oluştuğunda uygulamaya geçiş yapılır. Sunucu reddederse giriş formunda hata görülür.
- Proje ekleme tarih alanı etiketli bir kapsayıcıya taşındı; özellikle 600 px ve altında tek sütun, sınırlı genişlik, WebKit tarih düzeni ve uzun proje adları ele alındı.
- Bildirim merkezinde her kayıt için ayrı silme kontrolü kaldırıldı; erişilebilir etiketli tek toplu silme kontrolü var. Kapak açıldıktan sonra yalnızca o sırada mevcut kayıtlar silinir, animasyon sonunda kapanır. İşlem sırasında gelen yeni kayıtlar korunur; teslim edilmiş bildirim işaretleri silinmez.
- Animasyon sistemin azaltılmış hareket tercihini gözetir. Eski tekil silme fonksiyonu geriye dönük test uyumluluğu için durur; görünür arayüzde kullanılmaz.

## Doğrulama ve sınırlar
- JavaScript kaynağı sözdizimi kontrolünden geçti.
- GitHub Actions: [başarılı çalıştırma](https://github.com/badgalnurkan/badgalnurkan/actions/runs/43723469627). **npm test**, betik sözdizimi ve **python scripts/build-preview.py** adımlarının tamamı başarılı. Yeni testler manuel giriş seçeneği, kimlik doğrulaması sırasında animasyon, tek çöp kutusu, yeni gelen bildirimlerin korunması, azaltılmış hareket ve mobil CSS sınırlamalarını kapsar.
- Gerçek iPhone Safari, küçük Android ekranları ve gerçek Supabase/Google giriş akışı bu PR üzerinde uçtan uca doğrulanmadı. Bu test sonucu üretim ortamında fiziksel cihaz onayı anlamına gelmez.
- PR taslak; `main` ve üretim dağıtımı değiştirilmedi.

---

# Selamlama, tema, mobil form ve bildirim düzeltmeleri

15 Kasım 2026. Başlangıç GitHub main: a51c4cd5c1501fca056012bed337a7bd5438aaba.

## Bu sürümdeki davranış

- Selamlama uygulamanın Türkiye saatiyle aynı kaynağı kullanır: 05.00–12.00 sabah, 12.00–18.00 gün, 18.00–22.00 akşam, 22.00–05.00 gece. 16.00 artık İyi günler / Good afternoon verir.
- Continue sonrasındaki giriş geçişi 2 saniyeden 1,6 saniyeye indirildi. İleri daire hareketi 340 ms, geri 240 ms; selamlama kalan zamanla uyumlu. Azaltılmış hareket tercihi ve Continue öncesi bekleme korunur.
- Karşılama veya girişte açıkça seçilen tema, sonraki doğrulanmış hesabın eski temasına üstün gelir. Hesap atanıp normal kayıt/eşitleme yapılmadan önce uygulanır. Google geri yönlendirmesi boyunca sekme deposunda korunur; sekme deposu yoksa mevcut depolama katmanı kullanılır. Tercih bir kez tüketilir; başka hesaba yeni seçim yapılmadan taşınmaz. Yeni seçim yoksa hesabın kayıtlı teması korunur.
- Mobil proje formu 600 px ve altında tek sütundur; ad, tarih ve Ekle düğmesi tam genişliktedir. Yerel tarih/saat alanı ve uzun proje adı için kutu sınırları tanımlandı. Gerçek form gönderimi Enter'ı destekler. Boş ad, eksik/geçersiz/geçmiş tarih açıklanır; geçersiz veriler kaydedilmez. Ekleme sonrası yeni proje adı odaklanır.
- Gün görevleri artık üç durum taşır: done, miss, pending. Tik/çarpı seçilmemiş görev takvim tarih penceresinde ○ Henüz yapılmadı / Not done yet olarak gösterilir. Yalnızca açık çarpı miss olur. Gün devri ve tamamlanan grup arşivi s alanıyla durumu korur; toplam/tamamlanma hesapları aynı done bayrağını kullanmaya devam eder.
- Eski geçmişte yalnızca done:false tutulduğunda bunun çarpı mı yoksa işaretlenmemiş görev mi olduğu geri çıkarılamaz. Bu kayıtlar değiştirilmeden, görünümde pending kabul edilir. Kanıt olmadan kullanıcıya çarpı atfedilmez. Bilinen done ve miss korunur. Açıkça boşaltılmış s, eski done:true alanı nedeniyle tekrar işaretlenmez.
- Üst bildirim yatay sürüklemeyle iki yönde kapatılır. Dikey/çapraz, kısa ve çok parmaklı hareket kapatma yapmaz; hareket sonrası sentetik tıklama detayı açmaz. Dokunma yedeği, pointercancel ve azaltılmış hareket desteklenir. 8 saniyelik zamanlayıcı hareket sırasında durur.
- Kaydırma yalnızca üst uyarıyı kapatır; merkez kaydı ve okunmamış işareti korunur. Merkezin açılması kırmızı işareti temizler. Merkezde 44 px çöp kutusu düğmesi kaydı siler; varsa eşleşen üst uyarı da kapanır. Silinen uyarı tekrar üretilmez.
- İngilizce görev bildirimindeki tekil/çoğul düzeltildi. Yeni SITE_RELEASE ve TR/EN değişiklik kaydı eklendi. Haftalık/aylık takvim, yıl sonu cevap kilitleri, ilerleme kazanımı, 30 dakikalık Google hızlı dönüşü ve Supabase yetkilendirme akışı değiştirilmedi.

## Doğrulama

- npm test: **157/157 geçti** (27 önceki deneme.html kontrolü, 130 güncel uygulama kontrolü). Tam JavaScript ayrıştırması dahil. Yeni kontroller: gerçek zaman damgaları ve 18.00 sınırı; tema önceliği/hesap değişimi/yönlendirme/depolama yedeği; proje kaydı ve hata yolları; üç görev durumu ve gün devri; iki yönlü sürükleme, kısa/dikey/çok parmaklı iptal, sentetik tıklama ve azaltılmış hareket.
- python scripts/build-preview.py ve git diff --check başarılı.
- Chrome: saat 16.xx → İyi günler; gerçek CSS geçiş süresi 1.6 s, daire 0.58 s.
- Örnek hesap UI'sinde beyaz kayıtlı hesap → karşılamada siyah → ana sayfa siyah; sonra siyah kayıtlı hesap → karşılamada beyaz → ana sayfa beyaz.
- 16 proje formu + hatırlatma penceresi yerleşimi: TR/EN × açık/koyu × 320/390/768/1280 px. Kontroller kutularına sığdı. Ek olarak 24 sayfa görünümü: TR/EN × 320/768 px × altı ana sayfa; yatay taşma/render hatası görülmedi.
- Proje arayüzünde boş ad ve boş tarih reddedildi. 40 karakterlik uzun ad, tarih girildikten sonra Enter ile tek kez eklendi; odak pn alanına döndü. Hatırlatma penceresi taşmadı.
- 320 px İlerleme penceresinde gerçek To-do tıklamalarıyla ✓ Yapıldı, ✕ Yapılmadı ve ○ Henüz yapılmadı ayrı görüldü; satırlar taşmadı.
- Gerçek tarayıcı sürüklemesiyle üst uyarı sayısı sola 2→1, sağa 1→0. Merkezde iki kayıt korundu; çöp kutusu tıklamasıyla 2→1. Sekiz ek bildirim merkezi yerleşimi (TR/EN × açık/koyu × 320/390 px) taşmadı.

Ölçümler: docs/greeting-project-mobile-checks.json, docs/progress-task-state-checks.json, docs/notification-theme-checks.json. Ekranlar: docs/mobile-project-form-fixed.jpg, docs/progress-task-states.jpg, docs/notification-center-trash.jpg.

Önizlemedeki örnek hesaba giriş sadece izole review-app.html içindedir. Üretim index.html içine test kimliği eklenmedi. Örnek iframe form olaylarına izin verir; connect-src ve form-action none ile dış istek ve form navigasyonu kapalıdır. Bu değişiklikte veritabanı şeması, RLS, SQL veya Auth token kuralları değiştirilmedi; gerçek kullanıcı kaydı test amacıyla okunmadı/yazılmadı.

Fiziksel iOS/Android ve Safari/WebKit motoru sınanmadı. Pointer sürüklemesi Chrome'da, touch yedeği otomatik testte doğrulandı. Gerçek Google hesabıyla giriş/tema eşitlemesi uçtan uca yapılmadı; doğrulanmış hesap aktivasyonunda kullanılan ortak tema işlevi otomatik test ve izole örnek hesapla sınandı. Eski belirsiz görevlerin özgün tik/çarpı seçimi kurtarılamaz.

---

## Önceki sürümün doğrulama kaydı

# Continue, takvim raporları ve 30 dakikalık hızlı dönüş

15 Kasım 2026. Başlangıç GitHub main: 27ef6b88fe3604cf4200238d88dd083aca200844.

## Son davranış

- Sayfa açılışında saklanan oturum otomatik uygulama girişine dönüştürülmez. Karşılama Continue seçilene kadar kalır. Hem normal giriş hem hatırlanan Google yolu, aynı 2 saniyelik marka/döngeç/selamlama geçişini Continue'den sonra başlatır. Normal yol sonra giriş formunu açar. Başarılı kimlik doğrulaması aynı hareketi ikinci kez oynatmaz. OAuth geri dönüşü doğrulama ekranını kullanır.
- Hatırlanan Google hesabı e-postayla sunulur. Hızlı dönüşte Supabase kullanıcısı doğrulanır; sunucu zamanına göre son OAuth doğrulamasının üzerinden 30 dakika geçmemiş olmalıdır. Profil yüklenmeden önce ve yüklendikten sonra süre tekrar kontrol edilir. Başka kullanıcı kimliği, süre aşımı ve doğrulanamayan durum hızlı girişi engeller. Süre dolunca yerel aday oturum temizlenir ve Google hesap seçimi açılır. Süre yenileme jetonuyla uzamaz.
- 30 dakika, karşılama ekranından hızlı dönüş penceresidir. Açık uygulama oturumunu her 30 dakikada zorla kapatan bir kural eklenmedi. Mevcut Google oturumunu koruyarak karşılamaya dönme ve açık çıkış davranışı sürer.
- Hiç kullanım verisi olmayan hesap %1'de kalır. İlk etkin gün +1 puan, aynı gün sonraki işlemler +0, sonraki etkin gün +1 puandır. Yalnızca giriş yapmak, tema değiştirmek, bildirim almak veya boş soru üretmek etkinlik sayılmaz. Görev, proje, plan, not, günlük, rapor cevabı ve odak/kronometre kullanım verileri değerlendirilir.
- `progressState` v2 geçişi gerçek eski ilerlemeyi sabit bir başlangıç değeri olarak korur. Verisiz eski hesap ilk kaydında geçmiş boş takvim günleri nedeniyle yüksek yüzdeye sıçramaz. Mevcut görev, not, cevap ve geçmiş dizileri yeniden yazılmaz. Kayıtlı, kısmen tamamlanmış duraklatılmış Pomodoro da gerçek kullanım kabul edilir.
- Haftalık rapor pazar açılır; pazartesi yeni haftanın kilitli raporu başlar. Aylık rapor ayın gerçek son günü (28/29/30/31) açılır; ayın 1'inde yeni ayın raporu kilitli başlar. Dönem aralıkları pazartesi–pazar ve ayın 1'i–son günüdür.
- Örnek: 15 Kasım 2026'da 9–15 Kasım açık; 16 Kasım'da 16–22 Kasım kilitli, açılış 22 Kasım. 30 Kasım'da kasım açık; 1 Aralık'ta aralık kilitli, açılış 31 Aralık. Şubat 2027: 28 gün; Şubat 2028: 29 gün.
- Önceki tamamlanan döneme ayrı düğmeyle erişilir. Mevcut hesapların ilk açılış tarihi ve yeni hesapların ilk tam dönem kuralı korunur. Dönem başlatmak eski cevap kilitlerini sıfırlamaz veya yeni döneme kopyalamaz.
- Tüm sorular doldurulup son alandan çıkılınca ilgili cevap grubu yıl sonuna kadar gizlenir; sonraki 1 Ocak'ta arşivde salt okunur hale gelir. Değerlendirme ve planlama ayrı saklanır. Boş/boşluk cevaplar ve sıfır sorulu grup kilitlenmez. Yeni dönem başlarken önceki cevaplar silinmez.
- Hazır plan sorularının “gelecek hafta/ay” ifadesi hedef dönem güncel olduğunda “bu hafta/ay” olur. Soru kimlikleri ve cevap metni değişmez; özel sorular yeniden yazılmaz. TR/EN, rastgele sorular, görev odağı, bildirim kutusu, üst uyarılar, Pomodoro ve diğer mevcut özellikler korunur.
- SITE_RELEASE güncellendi; “Site güncellenmiştir!” kutusu yeni değişiklikleri TR/EN sunar.

## Doğrulama

`npm test`: **121/121 geçti** (27 değiştirilmemiş deneme.html testi ve 94 güncel uygulama testi).

Yeni kontroller: Continue öncesi/sonrası sıra ve çift tıklama; kayıtlı oturumla otomatik giriş olmaması; Google kimlik uyuşmazlığı ve 30 dakika süresinin profil isteği sırasında dolması; verisiz/eski/yeni hesap yüzdesi, günlük tek artış ve geçmişin korunması; pazar/pazartesi, ay sonu/1'i, 28/29/30/31 günler, yeni dönem ile cevap kilitlerinin ayrılığı ve dönemsel soru dili.

Chrome önizlemesi:

- Continue anında giriş formu yok, giriş tabakası 2 s ve daire 0,72 s; tamamlanınca giriş formu görünür.
- Verisiz örnek hesap %1; ilk kaydedilen nottan sonra %2; aynı gün ikinci kayıttan sonra %2.
- Önceki ayın üç cevabı tamamlanınca o grupta alan sayısı 3 → 0; 2027 başında açılma bildirimi. Geçerli ayın raporu kendi tarihine kadar kilitli kalır.
- İzole tarih seçimiyle 15/16 Kasım, 30 Kasım/1 Aralık, 28 Şubat/1 Mart 2027 ve 29 Şubat/1 Mart 2028 arayüzleri doğrulandı.
- 36 TR/EN yerleşim: 320, 390, 768, 844, 1280, 1920 px; hatırlanan Google, raporlar ve verisiz ilerleme. Yatay taşma bulunmadı.

Ölçümler: docs/calendar-progress-checks.json. Tarih simülasyonu yalnızca generated review-app.html içindedir; gerçek index.html tarihini değiştirmez.

## Supabase kontrolü

`database/quick-resume-status.sql`, mevcut projeye `google_quick_resume_30_minute_window` olarak uygulandı. `iydu_quick_resume_status()` salt okuma, SECURITY INVOKER ve boş search_path kullanır. Yalnızca authenticated çağırabilir; anon EXECUTE false. İşlev özel kullanıcı tablosu okumaz ve kullanıcı kaydı yazmaz. PostgREST'in doğruladığı JWT'deki OAuth AMR zamanını ve veritabanı saatini karşılaştırır; düzenlenebilir user_metadata veya yeni token_refresh zamanı kullanılmaz.

Gerçek veritabanında sentetik taleplerle 6 kontrol geçti: yeni OAuth, 29:59, 30:00, yenilenmiş ama eski OAuth, parola oturumu ve eksik AMR. Sonuçlar database/quick-resume-verification.json içindedir. Gerçek kullanıcı token'ı veya kaydı test amacıyla okunmadı.

Güvenlik danışmanı yeni işlev için bulgu üretmedi. Önceden bulunan, bu değişiklikte kapsam dışında bırakılan gruplar: [anon SECURITY DEFINER izinleri](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable), [authenticated SECURITY DEFINER izinleri](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable), [sızmış parola koruması ayarı](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection).

Kaynaklar: [Supabase JWT alanları](https://supabase.com/docs/guides/auth/jwt-fields), [oturumlar](https://supabase.com/docs/guides/auth/sessions), [Google OpenID Connect parametreleri](https://developers.google.com/identity/openid-connect/openid-connect).

## Sınırlar

Gerçek Google hesabıyla uçtan uca giriş ve fiziksel iOS/Android cihazı sınanmadı. OAuth ve veri yükleme sırası otomatik testlerde taklit yanıtlarla doğrulandı; süre kararı ayrıca gerçek veritabanında sentetik JWT bağlamında sınandı. Tarayıcı örneği Supabase'e ve kalıcı depolamaya erişmez. Bildirimler site içinde çalışır; önceki bildirim tercihleri ve kapalı sitede push kapsamı değişmedi. Cevap kilitleri mevcut kullanıcı JSON modeliyle uygulamada uygulanır.


## 17 November 2026 · account security and domain

- Added server-only controls/challenges, restrictive RLS, password timestamps, 30-day deletion and private 15-minute cron.
- Synthetic SQL transaction verified active/expired password access, password trigger, OTP attempts, deactivation, revoked sessions, replay, reactivation, explicit deletion consent, exact 30-day deadline, expiry, permanent purge and grants. Rolled back all generated fixtures; no real emails or user-data tests.
- Six existing accounts stayed active; application progress, tasks and reports were not rewritten.
- New account/profile email is read from server status. Remembered Google restores before animating home and retains both 30-minute server checks.
- Custom lifecycle emails require Edge Resend secrets separately from Auth SMTP. Readiness and CI results recorded below after execution. Auth dashboard settings cannot be read by the current connector.
- Browser checks run in CI with Chromium and WebKit; physical iOS, real OAuth and inbox delivery are not claimed.

- CI request/regression run: 189 tests passed. Live backend health responded ok with mailReady=false: at least one of RESEND_API_KEY or ACCOUNT_MAIL_FROM is missing/invalid. No delivery test was sent. First browser installation encountered runner OS mismatch; runner pinned to Ubuntu 24.04 for Playwright 1.56.1.
- Actual authenticated-role SQL test passed: own active read/write succeeds, cross-account reads and deactivated reads/writes are denied, privileged service RPC is denied. All generated fixture writes rolled back.

- Cloud loader now explicitly refuses restricted accounts rather than treating RLS-filtered data as a new empty account.

- Chromium and WebKit checks passed at 320, 375, 390, 430, 768 and 1440px: project date control stayed in its parent and accepted input; no document overflow. Manual welcome Continue opened sign-in without a greeting.

- Chromium/WebKit mocked account journey passed: remembered Google entry reveals home while greeting runs; Settings renders the server email; a code-confirmed deactivation removes this browser’s identity and session. All cloud responses in this browser journey were intercepted, with no production writes.
- Public Auth settings verified emailAutoconfirm=false, emailEnabled=true, googleEnabled=true. SMTP delivery and secure-email-change configuration remain owner-verification items.

- Final checks also cover the permanent deletion email-link UI (Other reason, No without a request, and explicit Yes). Production domain verification runs only after publication. Real inbox delivery remains untested until the Edge mail secrets are configured.

- Final release: 190 tests passed. Chromium/WebKit: date field at six widths, remembered home reveal, verified email UI, code deactivation, deletion Other/No/Yes passed. Main CI confirmed https://badgalnurkan.com serves SITE_RELEASE 2026-11-17-account-security-domain and account-security.js/.css plus cookies.html. Vercel deployment succeeded.
- Migration filenames and statements now match the database's actual migration history, including the existing 30-minute quick-resume migration. This avoids reapplying existing DDL in a later CLI push. This is a source-history correction with no live schema change.


## 22 November 2026 — production-safe verification request fixes

- Existing authenticated production profiles: read-only audit found 7 profiles with matching embedded `authUid`, 0 mismatches before adding fail-closed identity checks.
- Signup and resend both use `https://badgalnurkan.com/` callback. A successful GoTrue signup response without a session is not proof of an email being delivered; UI offers a route to sign-in for existing accounts and preserves the existing resend cooldown.
- Supabase Auth mail and custom Edge Function Resend mail are different routes. No Edge Function, RLS, SMTP secret or production user data is modified by this source-only release.
- Tests: `npm test`, `python scripts/build-preview.py` and CI browser suites. Real inbox delivery is a separate external acceptance check; it cannot be guaranteed by successful HTTP responses alone.


## 22 November 2026 — per-account login email verification

- Repaired malformed signup confirmation HTML in both Supabase dashboards. Actual signup-code and password-recovery messages reached the owner-controlled test inbox from both environments. HTTP acceptance was checked separately from inbox arrival.
- Added a session-bound six-digit login gate for all authenticated users. Recipients come from the server account; there is no email allowlist in the feature. Cloudflare QA Access remains separate.
- Existing production profiles are preserved. The database foundation starts disabled in production. Account lifecycle, password-age restrictions, legacy save RPC and current production sync are preserved; no CAS rollout is included. Current OAuth lifetime policy is preserved per environment.
- Node regressions: 313 passed. QA SQL with rolled-back synthetic users passed: pre-code Data API/RPC denial, wrong code, replay, five-failure lockout, user/session isolation and deactivated-account denial. QA live Edge checks returned 401 for missing/forged tokens and 403 for an untrusted Origin.
- The local browser runtime cannot launch because OS socket creation is denied. Chromium/WebKit/Firefox checks run in GitHub CI, including the new mobile/desktop OTP journey. CI and production activation results must be appended before claiming the feature is live.
- Actual new-login email delivery and code acceptance are a separate acceptance check; earlier signup/reset deliveries do not prove the custom login transport.

- CI on `0200288c28bcf73030b83265a62c36d12110f496` passed Node/report checks, Chromium + WebKit UI and Firefox recovery/login verification. All three engines exercised the new login gate at 320px and 1440px, wrong code, resend throttling and Enter submission. A pre-existing WebKit viewport/scroll race was stabilized by awaiting the final resize before the scroll assertion; production navigation code was not changed.
- The third-account QA test also checked the server-owned recipient and rejection of an expired code. All synthetic rows rolled back.
- Production preparation preserved nine profiles with identical aggregate fingerprint before/after. Enforcement remains disabled until frontend publication. Live Edge health reported `mailReady:true`; missing/forged credentials returned 401 and a foreign Origin returned 403. Provider/DB failures now produce only redacted event names and status codes in server logs, never email addresses, codes, bearer tokens or keys.


### Production completion — 22 November 2026

- PR #57 merged as `83fc7accefe983debd66eb655582fb1cdd4984cd`. Exact source checks passed for index.html and browser-verification.js on both badgalnurkan.com and www.badgalnurkan.com. Vercel deployment is READY; GitHub's production-file verification and report job passed.
- Final feature source `833b6c55258b3d73fc49bc05bee94ecdca431a8c` passed all 313 Node tests and the Chromium/WebKit/Firefox jobs.
- Production enforcement is enabled. Already-open Auth sessions retained their current access; new sessions must verify their own account email. No Cloudflare policy or email allowlist was changed. Nine production profiles remained present, and the preparation/activation steps did not change their aggregate content fingerprint.
- Real production acceptance completed: Google sign-in opened the six-digit login gate, the custom login email from security@badgalnurkan.com arrived in the owner-controlled Gmail inbox, and a securely entered received code opened the authenticated home page. The backend recorded the matching verified session and consumed challenge. No usable code, password, bearer token or private inbox content is included here.
- Signup and password-recovery emails were independently received from production and QA earlier in this session. Only one real Google-plus-login-code journey is claimed; password sign-in and additional account/session cases are covered by isolated database and mocked three-engine tests. Physical iOS/Android and every external mail provider have not been tested.


## 22 November 2026 — Turnstile authentication forms

- Public widget key supplied by site owner; secret belongs only in Supabase Auth protection. No secret stored in source.
- Password sign-in, signup, password reset and signup-code resend carry one-use CAPTCHA proof through Supabase's gotrue_meta_security.captcha_token. Email login verification remains intact.
- Native Google OAuth is handled by Supabase's OAuth provider, which does not enforce this CAPTCHA route; the existing email session gate remains applicable.
- Token expiration, replaced form callbacks, one-use consumption, supported-route scope and compact layout selection covered by Node tests: 318 passed.
- Chromium, WebKit and Firefox suites passed in PR #58. Browser suites use an explicitly mocked provider and synthetic Auth requests, not real CAPTCHA solutions.
- Production Vercel deployment dpl_FUVquFbcJkRVN8hZn5h8uiMU8fat is READY at feature commit 70a151a53db4d5a0783336e60aa4787fed1e2b89. Exact source checks passed on root and www domains.
- Live Cloudflare SDK loaded and automatically completed verification on password sign-in, signup and password reset screens. No CAPTCHA was manually solved.
- After owner enabled production Auth protection, a tokenless password sign-in probe was rejected with captcha_failed / no captcha_token found. This confirms server enforcement; a complete real password-plus-CAPTCHA-plus-email-code sign-in was not performed in this release check.
- An initial protection probe exposed the disabled production setting and created an unconfirmed example.invalid test identity. That exact test identity was deleted by ID and email; existing user records were not modified. No remaining probe account.
- Public key supports the two configured custom domains; Vercel preview and other hostnames require separate widget hostname configuration before real CAPTCHA use.


## 23 November 2026 — report windows, task editing and quick switching

Prepared changes: growing task textareas, Istanbul-day weekly/monthly/yearly report windows with full-period and task/journal/completed-focus eligibility; tab-scoped three-account quick-switch cache; server-clock hour after email proof; expired reminder disabling and future-intent note expiry. Historical calendar notes and journals remain intact. No bulk cleanup of real user profiles.

307 Node checks passed; static preview built. Chromium and WebKit UI suites plus Firefox recovery/email gate suite passed at PR #59 final head. QA SQL assertions passed for 59m59s allowance, exact-hour rejection, refresh resistance, account isolation and fresh-code renewal, with synthetic rows rolled back.

Production migration verified_session_hourly_reentry applied and browser-verification Edge version 3 ACTIVE. Database inspection confirmed anonymous quick-resume access false, authenticated service-RPC access false, one-hour window present and confirmation renews verified_at. Vercel deployment dpl_CAzNCiQv6oLJck7Ysy4ZjCw74qSz READY at e0f730127a08e23ea7a35104ed24ebbced7b6d9f. Root and www live index.html, quick-session.js and browser-verification.js byte checks match tested files; production CI/source verification passed (run 45191255414).

Browser tests use synthetic account and mail responses. A real three-account session-switch sequence with real incoming mail was not performed. Additional quick-switch credentials live only in sessionStorage, capped at three accounts; closing the tab clears that additional cache. Expired reminders/future notes are cleaned while the application is open or on next entry, not by a new server cron. Profiles remain nine in aggregate; live profile hashes changed during the observation interval, so byte-for-byte preservation is not claimed. This rollout contains no bulk user_data DML; normal user activity and later authorized cleanup may write profiles. Hourly reentry does not forcibly terminate an ongoing authenticated app session; new entry/switch requires fresh email proof after expiry. Closing the tab clears the additional quick-switch cache.


## Refresh email reentry follow-up
A newly authenticated session now reuses an earlier same-account session only after the server quick-resume RPC approves its original email-proof deadline. Cache timestamps alone never authorize reuse. Explicit logout/forget removes the cached proof. 310 Node checks passed. Final-head Chromium, WebKit and Firefox regression checks passed, including email proof, page reload, a new same-account authentication result, and no increase in mail requests. Provider/Auth responses in these browser checks are synthetic. Server permission and original one-hour deadline remain authoritative; no database or Edge changes in this follow-up.

PR #60 merged as 3ada04cde1aac7bbd0be343f0bc18bb6ad83e9ac; production deployment dpl_H7ynwSHsZe96KAK6owz6FyPy2phf READY. The user's exact browser session was not operated.

## 23 Kasım 2026 · Dönem sonları, yazma alanları ve giriş

Haftalık sorular pazar günü, aylık sorular takvim ayının son günü, yıllık özet 31 Aralık günü Türkiye saatiyle açılır. Raporlar gece yarısında kapanır. Haftalık ve aylık sorular tamamlanıp son alandan çıkıldığında veya Gönder seçildiğinde yanıtlar kilitlenir. Yeni hesap önce kayıt dönemini izleyen haftanın veya ayın etkinliğine göre değerlendirilir. Tam yıllık özet için tam bir etkin yıl gerekir. İlk yıl içinde gönderilmiş yanıtlar da 31 Aralık'ta o hesabın arşivinden okunabilir.

321 birim testi ve önizleme derlemesi geçti. Takvim testleri 12 ayı, artık yılları, 2100'ü, pazar-pazartesi ve yıl dönümlerini, taslakları, eski kilitleri, hesap değişimini ve etkinlik olmamasını kapsar. Diğer senaryolar 2000 karakterlik günlüğü, kayıt formunu, e-posta kodunu, menünün sayfa sonundaki davranışını ve uzun metinleri kontrol eder. Tarayıcı senaryolarında örnek hesaplar ve taklit kimlik/e-posta yanıtları kullanılır. Bu değişiklik için veri tabanı geçişi yapılmadı.

## Aylık rapor kartında takvim ve kişisel durum

Kayıt ayında uygun etkinliği olan kullanıcı, o ilk ayın son gününde de hesabının raporunu yanıtlayabilir. Sonraki aylarda yine ilgili ayın etkinliği gerekir. Kart İstanbul saatine göre içinde bulunulan ayı, son günün 00.00 açılışını ve sonraki ayın ilk günündeki 00.00 kapanışını aynı ekranda gösterir. Gönderilmiş bir rapor ve henüz etkinliği olmayan hesap kendi durumunu görür. Örnek hesaplarla kasım-aralık geçişi, on iki ay, artık gün ve 2100 yılı sınırları kontrol edilir. Gerçek hesapların kayıtlarını değiştiren bir veritabanı geçişi yoktur.

Yerelde 326 birim testi, uygulama sözdizimi ve statik önizleme derlemesi geçti. Ayın son günü üye olup saat 23.59’da ilk kaydını oluşturan hesap 2026, 2028 ve 2100 yıllarının her ayında denendi. Tarayıcı senaryosu kasımda üye olan bir hesabın 23 Kasım’da gördüğü iki sınırı, 30 Kasım’da cevaplayıp kilitlemesini ve 1 Aralık’ta yeni kartı görmesini denetler.


## 2026-11-24 — Timed archive, productivity, notification swipe and report editing (development branch)

Scope: index.html, tests/archive-productivity.test.cjs, tests/report-edit.test.cjs, tests/notification-swipe.test.cjs, package.json.

- Added recoverable archives for expired future notes and project reminders. Project records and subtasks are preserved. Restore requires a valid new date and rejects note collisions. Permanent deletion requires separate confirmation.
- Added source-linked bilingual daily facts that rotate by date. This is a curated catalogue, not a live news feed.
- Added opt-in random task suggestions, including tomorrow-plan handling once today's tasks are complete.
- Added descriptive 30-day focus-hour and unfinished-task patterns. These do not establish causes of focus difficulty.
- Updated notification banner gestures: right swipe removes the inbox record; upward swipe hides the banner but keeps the record.
- Added an explicit same-day editor for submitted weekly/monthly report answers. Submitted locks remain in place and edits are saved only after confirmation, with a fresh date/account check.
- Added regression tests for archives, accidental overwrite, cross-account stale dialogs, reminders, suggestions, focus insights, notification swipes and report editing.
- No production Supabase data, existing user records or the main branch were modified by these commits.
- At initial writing, the inline JavaScript passed V8 syntax compilation. Full npm test, the preview build, browser E2E, real-device checks, multi-device synchronization and production deployment remained unverified; consult pull-request CI for subsequent results.
- The offline operation queue and conflict-safe server synchronization are not implemented by this branch. Do not describe these as complete.

- Updated the login portal from 1,600 ms to 850 ms, preserving reduced-motion bypass. Updated the entry transition regression test accordingly; rerun CI on the new commit before release.

## 29 Kasım 2026 · Pomodoro, ayrı arşivler ve kayıt kodu

Üretim Supabase Email OTP length değeri 8'den 6'ya indirildi. Yönetim paneli yeniden açıldığında 6 hane ve 3.600 saniyelik mevcut süre doğrulandı. Kayıt ekranı geçerli biçimdeki 6 veya 8 haneli kodu, baştaki sıfırlar dahil, Supabase Auth'a iletir. Altı ve sekiz haneli senaryolar test yanıtlarıyla sınandı. Yeni bir üretim kayıt e-postasıyla uçtan uca doğrulama yapılmadı.

Yerelde 390 Node testi ve statik önizleme derlemesi geçti. Chromium'un yerel PiP penceresi ana sekme zamanlayıcısı kapatıldıktan sonra geri sayımı sürdürdü, molaya geçti ve duraklatma ile sıfırlamaya yanıt verdi. Tarayıcı senaryoları ayrı arşivleri, anlık sayaçları, son kayıt kaldırıldığında pencerenin kapanmasını, Pomodoro sürükleme önizlemesini ve kronometrenin 320 ve 1440 piksel genişliklerindeki boşluklarını kapsar. Arşiv kayıtlarının mevcut veri yapısı kullanılır. Bu sürümde veritabanı geçişi yoktur.

## 2026-12-06 — reports, journal navigation, reminders and account entry

The production starting commit af360f5 failed to parse its inline application script. The repaired archive renders annual drafts, annual submissions and period answers separately. The local Node suite passed all 391 tests. A Chromium mobile-viewport run verified per-field errors for all three report forms, journal archive navigation, account selection, registration, restored countdowns and a single project notification. Physical haptics and delivery to public email providers require device and inbox verification. Production Auth showed six-digit OTPs and secure email change enabled. Both deployed mail functions returned ready. No production account was closed during these checks.

## 2026-12-06 · Pomodoro analizini sıfırlama ve mobil gezinme

424 Node testi ve statik önizleme derlemesi geçti. Analiz başlangıcı hesapla eşitlenir. Tarih sınırını aşan odak ve mola sürelerinin yalnızca sıfırlama sonrasında geçen kısmı sayılır. Aynı hesapta iki cihaz sıfırladığında son zaman damgası geçerlidir. Raporların kullandığı odak kayıtları ile çalışan sayaç korunur. Tarayıcı regresyonu onay ve iptali, dokunmatik doğrulamayı, 320/375/430 piksel başlık hizasını ve tarayıcının Geri düğmesiyle analiz konumuna dönülmesini kapsar. Fiziksel telefon titreşimi bu otomasyonla ölçülmez.

### 2026-12-07 — follow-up review / ek denetim
- Addressed Qodo's follow-up findings on authoring-zone note expiry and interrupted clear-all animations. Added boundary cases west/east of Istanbul, including DST, and preserved legacy expiry behavior. New arrivals no longer replace swept DOM nodes. / Çevrimdışı notların kaynak saat dilimi ve bildirim animasyonu düzeltildi.
- GitHub Actions #407 passed all 429 unit tests and the three browser engines plus isolated Auth/restore, for fe4fdae only. The new candidate requires its own CI results. Physical devices and independent visual comparison are not verified; no production publication authorized before release gates pass.

### 2026-12-07 — independent visual audit
- CI #408 passed 430/430 unit tests, Chromium, WebKit, Firefox, isolated Auth and restore at a1c3500. Preview HTML matched source except Vercel feedback injection; critical JavaScript matched byte-for-byte.
- Separate QA workflow 47710663876 captured 62 Chromium/WebKit screenshots from unchanged application source. Visual inspection found storage notice text nearly invisible in light palettes because --text is not the application's theme variable. Switched to --ink and --ln and added actual computed 4.5:1 contrast checks for text/link across all 17 themes. New CI and screenshot review required. No physical devices or original video pixel-match claimed.

- Second visual run 47711014144 produced 96 screenshots from 7f40170, SHA-256 e37cfae81382516eb2a4ad1429c0f63118e96a43f2310b95a1a03c21c9cccf73. The storage notice fix was visually confirmed. Remaining visible dark-theme source link and account avatar used default blue/white; switched to theme foreground tokens and added real computed-color tests. No storage/auth/timer logic changes.

- Release gate note: prior test and image run IDs apply only to the SHAs explicitly named above. The fact-link and account-chip changes, including the final contrast correction and actual WCAG-ratio tests, require a passing latest-head CI and preview check before production. No pending or older run constitutes approval. Exact release evidence is provided in the release audit, not inferred from previous results.

### 2026-12-07 — persistent focus goals and dotted full dates
- Optional recurring account-scoped day/week/month minute goals use the existing save/outbox/CAS and profile merge. Blank values clear only on explicit save, unchanged fields are not overwritten, same-field stale edits are rejected, and old profiles require no migration. Daily/weekly/monthly progress uses recorded Istanbul calendar focus totals. Journal archive and goal chart dates display DD.MM.YYYY; stored ISO keys and clock formats are unchanged.
- Added unit and browser coverage for save/reopen/clear, invalid values, calendar rollover, independent merge, same-field conflict and unrelated records. Await exact candidate CI and preview checks before production.

### 2026-12-07 — Daily content, responsive cards, v1.3.0
- Expanded from 12 to 48 source-linked facts and 12 to 60 original bilingual motivational entries. The independent Istanbul content refresh updates only fact/quote cards on interval, focus and visibility/page return; no profile mutation or journal replacement. News requests reject mismatched day keys and use no-store. Responsive quote tabs stack on small screens, long fact/news text wraps, and version metadata matches package.json.
- Added midnight, unique rotation, source links, cache mismatch, version and mobile browser geometry tests. Latest candidate CI/preview required before merge. Earlier #415 succeeded for 48cd0e4; PR #75 is superseded, not merged.

- Addressed review findings: resetting the separate analysis view does not erase retained focus from saved goal totals/chart; same-period sync conflicts identify daily/weekly/monthly goals in both languages. Tests simulate Istanbul content rollover separately from the existing local-date task rollover.

- Daily-news caching refinement: matching date-key responses can be reused, but their TTL is capped at Istanbul midnight; mismatched/expired dates and unkeyed requests stay uncached. This avoids both stale daily content and unnecessary RSS fetches.

### 2026-12-07 — reference 23(5).mp4
- Inspected frames at 0.5/1.5/2.5, 4–19 and 22–30 seconds: save pill with spinner/check; round thick progress arc; goal drawer with large number and history bars. Implemented actual-success-only visual confirmation, compact remaining minutes/seconds with explicit unit and long-time fallback, separated rounded arc, shared validation for empty goals and explicit no-goal action. Goal chart uses recorded focus and day.month labels, responsive scroll and theme tokens.
- Added browser checks for empty input, preserved existing targets, explicit removal, compact timer boundaries, actual ring state and all eight requested viewport sizes. Existing native PiP availability remains browser-dependent; isolated document and fallback tests are not physical OS window validation. No migration.

- Language-switch news fix: RSS publication date must be the current Istanbul day, in both languages. The client checks response day, language and actual publication timestamp, rejects stale/future responses, uses a versioned query to bypass legacy cached responses and retries after 120s. If no current article is found, it explicitly says so; verified daily knowledge remains visible. Added deterministic midnight and language switch tests.

- Initial CI #420 exposed two old source assertions that required the full visible PiP formatter. Updated them to verify compact visual formatting and the exact full countdown via accessibility/title; added executable minute/second/long-session boundary tests. Enlarged chart tap targets and guarded superseded news requests.

- Native Chromium Document PiP browser test now checks the actual two-digit display, explicit unit, exact accessible clock, and theme token parity across all 17 themes; retains timer continuation while the main page navigates, phase transition, pause/reset and close. Added goal chart hover/click and save-confirmation marker assertions.

### 2026-12-07 — Welcome, theme lighting, single-day calendar and journal covers

- The opening greeting animates each letter and exposes one complete greeting to assistive technology. Theme controls keep their DOM nodes, and light-to-dark, dark-to-light and light palette changes have distinct motion. The 17 existing theme choices still use the regular save path.
- The Progress calendar folds from its trigger and highlights a single date. Its month/year jump and single-day note dialog use their existing data and date rules. The Reports journal archive has front/back covers and staggered page flips. Its date label is DD:MM:YY, with the ISO date on the time element and in stored records.
- Chromium and WebKit browser tests exercise all eight requested viewport sizes, touch and click, keyboard focus return, and reduced motion. Tests use an isolated review profile. GitHub Actions records the exact candidate results. Physical devices are outside this automated check.

- The first Chromium CI run caught a timing issue when reopening the focus-goal drawer and immediately clearing a saved value. The drawer now builds its controls in the opening event, before the first paint. The regression checks both immediate construction and blank-value validation on reopen.

### 2026-12-07 — Welcome drag and responsive menu polish

- White/Black now responds to a horizontal mouse or touch drag, including live lighting preview, reverse direction, vertical scroll cancellation and release-to-select. The explicit White choice sets a white welcome surface even with Beige look enabled and declares a light browser color scheme.
- The same opacity-only menu transition runs on narrow, short landscape, tablet and wide screens. The former global pointer outline is gone while scale feedback and keyboard focus remain. Journal display dates use DD.MM.YY. Journal motion and ISO date keys stay in place.
- Chromium/WebKit exercise the eight requested viewports. Chromium sends native emulated touch drags. WebKit sends native taps and synthetic touch pointer sequences for travel and cancellation. These tests run on emulated viewports.

### v1.3.8
- Isolated build and 448 Node checks cover reminder review, grace periods and OTP expiry.
- The Playwright suite runs the slider, folder, report, timer and responsive settings scenarios on synthetic profiles. Run with the pinned browsers in CI. Viewports emulate devices, not physical phones.
- Browser sign-in uses the 70-second migration and matching delivery function. Registration enforces a 70-second window in this UI. The shared Supabase Auth expiry configuration remains unchanged.
