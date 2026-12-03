# 0014. Platform stratejisi: tek kod tabanı + ince platform katmanı; PC = web tarayıcı
- Durum: Kabul
- Tarih: 2026-12-03 · Karar veren: Cenk ("ADR olarak yaz ama şimdilik Steam yok, PC'de web tarayıcıda oynanacak; belki ileride exe/setup masaüstü kurulum")

## Bağlam
Oyun mobil öncelikli (iPhone dikey) başladı; FB1 düzen sistemiyle (ADR yok, şartname `docs/ux/layout-system.md`) PC tarayıcıda da oynanır oldu. Hangi platformun nasıl destekleneceği, platforma özel kodun nerede durduğu ve her platformun nasıl test edildiği yazılı değildi. Platform başına ayrı kod dalı (if iOS … else …) oyun koduna sızarsa her yeni hedef (Android, masaüstü kurulum, mağaza) bakım maliyetini katlar.

## Karar
**1. Tek kod tabanı.** Oyun `game/` (Phaser 3 + Vite + TS, ADR 0001). Her hedef aynı web derlemesini (`game/dist/`) paketler; oyun kodunda platform adına göre dal yok.

| Hedef | Paket | Durum |
| --- | --- | --- |
| PC (Windows, macOS, Linux) | Web tarayıcı: GitHub Pages (ADR 0012), PWA olarak "uygulama gibi kur" | **Birincil PC yolu** |
| iOS | Capacitor (`game/ios/`, `npm run game:ios`) | var; mağaza öncesi |
| Android | Capacitor (`@capacitor/android`) | yapılacak (mağaza planıyla) |
| Masaüstü kurulum (exe/dmg) | Tauri 2 ilk tercih (sistem WebView, küçük paket); WebGL/performans tutarsızlığı ölçülürse Electron | **sonra**; tetik: PWA kurulumu yetmezse ya da mağaza kararı |
| Steam | Electron/Tauri + Steamworks köprüsü | **yok**; ayrı ADR ile açılır |

**2. Düzen profili işletim sistemine değil form faktörü + giriş yöntemine göre.** `game/src/ui/layout.ts` (saf, birim testli) ekran ölçüsünden `PHONE | TABLET | DESKTOP` profilini, girdi modunu (`touch | mouse | keyboard`, son kullanılan) ayrı seçer; ikisi bağımsızdır (dokunmatik dizüstü = DESKTOP + touch). `navigator.platform`/user-agent ile düzen kararı verilmez.
- **DESKTOP: 1080p tasarım referansı, sabit çözünürlük değil.** Yerleşim 1920×1080 referansında tasarlanır (mantıksal ≈ 960×540, uiScale 2), pencere ne boyuttaysa ona göre responsive oranlanır (`pickScale`: mantıksal yükseklik ≈ 540'a en yakın, histerezisli; 1366×768'den 3440×1440 ultra geniş ve 4K'ya kadar).
- **Render cihazın gerçek pikselinde keskin.** Tuval CSS × DPR cihaz pikseliyle çizilir (`platform/screen.ts`, `platform/dpr.ts`; Retina/HiDPI dahil, DPR en çok 3); `DPR × uiScale` her zaman tam sayı (Windows %125 gibi kesirli DPR'de `n / DPR` adayları), yazı bulanık olmaz.
- **Dünya görüş alanı referanstaki kadar geniş.** Dünya zoom'u HUD'dan bağımsız, görüş alanını hedefler (`worldZoom`, ≈ 200 bin birim², 1080p'de ≈ 640×360 dünya birimi); büyük ekran daha çok dünya değil, aynı dünyayı daha büyük gösterir. Pixel art fiziksel pikselde tam sayı ölçekle büyür (`image-rendering: pixelated`, ADR 0004).
- PHONE (dar kenar < 600) ve TABLET (dikey, ≤ 1100) aynı kurallarla; güvenli alan `platform/safearea.ts`.

**3. Platform servisleri `game/src/platform/` arayüzü arkasında.** Oyun kodu (`scenes/`, `systems/`, `ui/`) Capacitor, `navigator.*`, `localStorage` gibi platform API'lerini doğrudan çağırmaz; `platform/<servis>.ts` modülünü çağırır. Modül platformu kendisi algılar (Capacitor varsa yerel eklenti, yoksa web API, o da yoksa sessiz no-op) ve hata yutup oyunu durdurmaz.

| Servis | Modül | Bugün | Yapılacak |
| --- | --- | --- | --- |
| Ekran, DPR, ölçek | `screen.ts`, `dpr.ts`, `viewport.ts`, `layout-host.ts` | var | — |
| Güvenli alan | `safearea.ts` | var | — |
| Tam ekran (PC) | `fullscreen.ts` | var | — |
| Haptik | `haptics.ts` (Capacitor Haptics → `navigator.vibrate` → no-op) | var | — |
| Güncelleme algılama | `update.ts` (+ saf kural `systems/update-check.ts`) | var (web) | mağaza paketinde mağaza güncellemesine yönlendirme |
| Pil / kare tavanı | `perf.ts` | var | — |
| Kayıt deposu | `systems/save.ts` doğrudan `localStorage` | **eksik** | `platform/storage.ts`: web `localStorage`, iOS/Android Capacitor Preferences (WKWebView depolaması işletim sistemince silinebilir); `of_save_phaser_v1` anahtarı ve göçü aynı |
| Paylaşım | `ui/playtest-panel.ts` doğrudan `navigator.share` | **eksik** | `platform/share.ts` (Web Share → Capacitor Share → indirme bağlantısı) |
| Mağaza içi satın alma | — | yok | gelir modeli kararından sonra `platform/store.ts` (açık soru, GDD) |
| Masaüstü kurulum köprüsü | — | yok | Tauri/Electron gelince `platform/desktop.ts` (pencere, kapanışta kayıt) |

PWA ayarı: `game/public/manifest.webmanifest` `orientation: "portrait"` PC kurulumunda yatay pencereyi kısıtlamamalı → `"any"` (yapılacak, ilk PC kurulum testiyle).

**4. Platform başına test matrisi.** Canlı tablo: `docs/engineering/platform-matrix.md`. Üç katman:
1. **Saf birim testi** (`npm run game:unit`, tarayıcısız): `ui/layout.test.ts` her matris satırı için profil, uiScale, `DPR × uiScale` tam sayı, bölgeler kenar içinde ve birbirini kesmiyor (HUD metin çakışması), dokunmatikte hedef ≥ 44.
2. **Headless tam gün** (`npm run game:test`, Chromium; `npm run game:test:ios`, WebKit = iOS WKWebView motoru).
3. **Çözünürlük kareleri** (`game/tools/layout-shots.mjs`; telefon, tablet, 1366, 1080p, 1440p, 4K, ultra geniş, Retina) + metin çakışma denetimi; düzen değişikliğinde önce/sonra `docs/ux/playtests/`'e.

## Sonuçlar
- Yeni platform = yeni paketleme + `platform/` modülleri; oyun kodu değişmez. Platforma özel `if` oyun koduna girmez (kod incelemesinde reddedilir).
- PC oyuncusu kurulum yapmadan tarayıcıdan oynar; masaüstü kurulum ve Steam kararı ertelenir, maliyetsiz geri dönülebilir.
- Eksikler (kayıt deposu, paylaşım, Android, PWA yönü) "yapılacak" olarak bu ADR'de ve `platform-matrix.md`'de izlenir; her biri ayrı iş kartıdır.
- İlgili: ADR 0001 (stack), 0004 (pixel art), 0012 (GitHub Pages), şartname `docs/ux/layout-system.md`.
