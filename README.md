# Improvin’ Your Day & English

TR / EN günlük planlama ve odak uygulaması.

- Canlı uygulama: https://badgalnurkan.com (www adresi de aynı Vercel projesine bağlı).
- Üretim giriş noktası: `index.html`.
- GitHub Actions: otomatik birim, tarayıcı, hesap güvenliği ve veritabanı kurtarma testleri.
- Supabase: doğrulanmış kimlik, kullanıcıya özel veriler ve hesap izolasyonu.
- Cloudflare: DNS ve güvenlik; ayrı Workers derlemesi üretim için gerekli değildir.

## Proje yapısı

| Yol | Görev |
| --- | --- |
| `index.html` | Üretim arayüzü ve uygulama mantığı |
| `account-security.js`, `browser-verification.js`, `recovery-browser.js`, `quick-session.js`, `turnstile-auth.js` | Hesap güvenliği ve doğrulama akışları |
| `offline-pad.js`, `cloud-reconcile.js`, `profile-merge.js`, `sw.js` | Çevrimdışı kullanım ve eşitleme |
| `database/`, `supabase/` | Veritabanı ve sunucu tarafı kaynakları |
| `tests/` | Güncel uygulamaya yönelik regresyon ve entegrasyon testleri |
| `scripts/build-preview.py` | İzole yerel test önizlemesi (üretim giriş noktası değildir) |
| `vercel.json` | Güvenlik başlıkları ve eski URL yönlendirmeleri |
| `docs/`, `VALIDATION.md` | Geliştirme rehberleri ve doğrulama kayıtları |

## Yerel geliştirme ve test

Node.js 22, Python 3 ve güncel tarayıcılar gerekir.

```sh
npm test
npm run build:preview
npm install --no-save --ignore-scripts --package-lock=false playwright@1.56.1
npx playwright install chromium webkit firefox
npm run test:e2e
```

Linux'ta tarayıcı sistem bağımlılıkları gerekiyorsa Playwright kurulumunda `--with-deps` kullanılabilir. `test:e2e`, izole `dist/` test sunucusunda gerçek tarayıcıları çalıştırır. Üretim hesapları yerine sentetik/mok veriler kullanır; örnek arayüzü üretime taşımayın. GitHub Actions, gerçek Auth ve kurtarmayı ayrıca geçici yerel Supabase ortamında doğrular.

## Güvenli yayın ve veri koruması

- Güncellemeyi ayrı çalışma dalında yap; PR'da Node, Chromium, WebKit, Firefox ve yerel Auth/kurtarma kontrolleri tamamlanmadan main'e birleştirme.
- RLS, hesabın doğrulanmış kimliği, çevrimdışı bekleyen kayıtlar ve rapor takvimi davranışları korunmalıdır.
- Gerçek hesap verilerini, tokenları veya gizli anahtarları test çıktısına yazma.
- Önizleme ile üretim giriş noktasını karıştırma.
- Eski prototip adresleri (/deneme.html, /deneme_final.html, /demo.html) ana sayfaya yönlendirilir; bu URL'ler korunur.

## Eski sürümlere erişim

Temizlik öncesi sürüm `backup/pre-cleanup-20261206` dalında, commit `c5db6ef1bcfe0c040dcbd53538c3cf921fe46c22` olarak korunur. Eski prototipler ve Windows'a özel file-URL testleri Git geçmişinden incelenebilir. Yeni geliştirmelerde yalnızca güncel üretim giriş noktası ve desteklenen test akışları kullanılmalıdır.
