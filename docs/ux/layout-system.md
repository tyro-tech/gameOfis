---
title: Düzen sistemi (FB1): profiller, ölçek, HUD bölgeleri, terfi/Title yerleşimi, dünya zoom'u
owner: ux-designer
status: draft
updated: 2026-12-25
---

# Düzen sistemi (Faz B, madde 8)

Kaynak: [çekirdek döngü planı](../production/2026-12-02-core-loop-plan.md) (Faz B, Cenk onaylı), önceki toplantıdaki UX görüşü, Cenk: "Bilgisayarda açtığımda Steam'den indirmişim gibi olmalı. Responsive'in ötesi. Spacing, boyutlar, yerleşim, simetri, zoom, ölçek, görsel tasarım, vuruş ve dokunuş hissi premium olsun." Düzeltme: **telefonda ulti SOL ALTTA kalır** (Cenk).

**Durum: önizleme onayı bekliyor, kod yok.** Önizleme: [playtests/2026-12-03-layout/contact-sheet.png](playtests/2026-12-03-layout/contact-sheet.png) (önce = bugünkü oyundan gerçek kare, `?test` sessiz; sonra = HTML mock, oyunun fontu ve paletiyle, gerçek dünya katmanı üstünde). Mock'taki her sayı bu belgedeki sayıdır; yerleşim `mock.html` içindeki `computeLayout` ile hesaplanır ve `layout.ts`'in referansıdır.

Kapsam sınırı: **ulti hazır göstergesinin ve terfi ekranının görsel tasarımı ayrı gelir** (Faz C, D). Burada yalnız yer, boyut ve bölge tanımlanır. Mock'taki ulti halkası ve terfi kartı yüzü yer tutucudur (bugünkü görünüm).

## 0. Bugünkü durum (önce karelerinden bulgu)

1. HUD her cihazda tek tasarım: 1920×1080'de can çubuğu 1050 px, TERFİ çubuğu 1850 px, saat sağ köşede, yazılar 12 px (ekranın %1,1'i). İki kenara gerilmiş şerit hem okunmuyor hem "premium" değil.
2. Ulti düğmesi 480 px'lik telefon kolonuna bağlı: PC'de ekranın solunda değil, ortaya yakın bir yerde yüzüyor (`ui/ulti-place.ts`).
3. Terfi kartları 380 px'lik tek kolon, alt alta: 1920 genişliğin %20'si kullanılıyor, klavye ipucu yok.
4. Menü/HUD sahneleri `create` anında bir kez ölçüyor; pencere yeniden boyutlanınca yalnız dünya kamerası uyuyor (`GameScene.fitZoom`), HUD eski ölçüde kalıyor.
5. HUD tipografisi sabit 12/16/32 px; ölçek kavramı yok: aynı px 1080p'de 1,1%, telefonda 1,9% ekran yüksekliği.
6. Telefon HUD'unda mola düğmesi görünürde 38×34 (dokunma alanı 44×44, ama görsel küçük); bölge ofsetleri 10/56/76/96 gibi ızgaraya oturmuyor.
7. İyi olanlar (korunur): telefon Title güvenli alanı doğru taşıyor (`?sa=47,34` ile alt yığın home bar'ın 45 px üstünde bitiyor); telefon HUD iskeleti ve ulti sol altta; dünya zoom'u telefonda doğru görüş alanı veriyor (aşağıda §8 kuralı bunu aynen yeniden üretir).

## 1. İlkeler

1. **Üç profil, tek hesap.** Yerleşim tek bir saf fonksiyondan çıkar (`computeLayout`); sahneler piksel değil bölge okur.
2. **Tam sayı ölçek.** Her şey `uiScale` ile mantıksal px'te çizilir; `DPR × uiScale` her zaman tam sayı cihaz pikseli. Pixel font ve sprite hiçbir ölçekte bulanmaz.
3. **Dünya HUD'dan bağımsız.** Dünya zoom'u görüş alanından (§8), arayüz ölçeği fiziksel boyuttan (§2.3) gelir.
4. **Simetri.** Masaüstünde sol/sağ/üst/alt kenar boşlukları eşit (`m`); HUD köşe kümeleri aynalıdır (sol kimlik ↔ sağ sistem, orta saat).
5. **Girdi modu profilden ayrı.** Profil ekran boyutundan, `input` (touch / mouse) son kullanılan girdiden gelir; dokunmatik iPad yatay = DESKTOP şablonu + touch kuralları (ulti sol altta, 44 px hedef).
6. **Başparmak bölgesi.** Dokunmatik profillerde eylem (ulti, terfi kartları) alt %60'ta; bildirim ve ipucu üst/orta, parmağın altında değil.
7. Boss her zaman fark edilir, level-up açılırken takılma yok, `backdrop-filter` yok: değişmez (kök CLAUDE.md §5).

## 2. Profil, histerezis, uiScale

### 2.1 Profil seçimi (CSS px, `short = min(w, h)`)

| Profil | Koşul | Örnek |
| --- | --- | --- |
| **PHONE** | `short < 600` | iPhone SE/16/17 Pro Max, Pixel (dikey) |
| **TABLET** | `short ≥ 600` ve dikey (`h > w`) ve `w ≤ 1100` | iPad dikey (744–1024 genişlik) |
| **DESKTOP** | diğer her şey (yatay, `short ≥ 600`) | PC, Mac, Steam Deck, iPad yatay |

- **kompakt** işareti: DESKTOP'ta mantıksal yükseklik `H < 480`; PHONE'da `H < 700` (SE). TABLET'te yok.
- Yatay telefon (`short < 600`, `w > h`): PHONE şablonu çalışır, ama tasarım dikey içindir; Info.plist/Capacitor dikey kilit önerilir (bkz. §11 açık soru). Web'de yatay telefon desteklenen senaryo değil, taşma olmaz ama güzel de görünmez.
- **Histerezis:** ölçü, mevcut profile göre ±32 CSS px kaydırılır: bir profile girmek için eşiği 32 px aşmak, çıkmak için 32 px geri düşmek gerekir (pencere kenarını sürüklerken titreme olmaz). `uiScale` adayı iki ardışık ölçümde (150 ms aralıkla) aynı çıkmadıkça değişmez.
- Yeniden hesap tetikleyicisi: yalnız `platform/viewport.ts watchViewport` geri çağrısı (zaten debounce'lu ve aynı boyutu iki kez bildirmiyor) + girdi modu değişimi + tam ekran değişimi.

### 2.2 Girdi modu

`input = 'touch' | 'mouse'`: açılışta `(pointer: coarse)` / `maxTouchPoints`; sonra son `pointerdown`ın `pointerType`'ı ('touch' → touch, 'mouse'/'pen' → mouse; klavye tuşu → mouse). Yalnız şunları değiştirir: ulti yeri (§5), tuş ipuçlarının görünmesi (§5), hover davranışı, imleç (§9). Düzen profilini değiştirmez.

### 2.3 uiScale

Mantıksal px = `CSS px / uiScale`. Kamera zoom'u `DPR × uiScale` (bugünkü `DPR`in yerine).

- Adaylar `{1, 1.5, 2, 3, 4, 5, 6}`; yalnız **`DPR × s` tam sayı** olanlar geçerli (DPR 1: 1,2,3…; DPR 2: 1, 1.5, 2, 3…; DPR 3: 1, 2, 3…).
- PHONE: her zaman **1** (mantıksal = CSS; 360–430 × 640–932).
- TABLET: `W/s ≥ 480` ve `H/s ≥ 720` koşulunu sağlayan en büyük aday (iPad 820×1180@2 → 1,5 → 547×787).
- DESKTOP: `W/s ≥ 640` ve `H/s ≥ 360` olan adaylar arasından `|H/s − 540|` en küçüğü (eşitlikte büyük `s`). Mantık: mantıksal yükseklik ≈ 540 hedeflenir, böylece 1080p, 1440p, 4K ve retina Mac'te arayüz aynı fiziksel oranda görünür.
- Alt sınır: mantıksal 640×360. Pencere bundan küçükse `s=1` ve kompakt şablon çalışır; taşan bölge kırpılmaz, bölgeler kendi kenarına yaslanır.

Tablo (hesap `docs/ux/playtests/2026-12-03-layout/mock.html` fonksiyonuyla birebir):

| Cihaz (CSS@DPR) | Profil | uiScale | Mantıksal | Dünya zoom (cihaz px) | Görüş (birim) |
| --- | --- | --- | --- | --- | --- |
| 1920×1080@1 | DESKTOP | 2 | 960×540 | 3 | 640×360 |
| 2560×1440@1 | DESKTOP | 3 | 853×480 | 4 | 640×360 |
| 3840×2160@1 | DESKTOP | 4 | 960×540 | 6 | 640×360 |
| 1440×900@2 (MacBook) | DESKTOP | 1,5 | 960×600 | 5 | 576×360 |
| 1366×768@1 | DESKTOP kompakt | 2 | 683×384 | 2 | 683×384 |
| 1280×800@1 (Steam Deck) | DESKTOP kompakt | 2 | 640×400 | 2 | 640×400 |
| 1280×720@1 | DESKTOP kompakt | 2 | 640×360 | 2 | 640×360 |
| 1024×768@1 | DESKTOP | 1 | 1024×768 | 2 | 512×384 |
| 3440×1440@1 (ultrawide) | DESKTOP | 3 | 1147×480 | 4 | 860×360 |
| 1180×820@2 (iPad yatay) | DESKTOP (touch) | 1,5 | 787×547 | 4 | 590×410 |
| 402×874@3 (iPhone 17) | PHONE | 1 | 402×874 | 4 | 302×656 |
| 390×844@3 | PHONE | 1 | 390×844 | 4 | 293×633 |
| 430×932@3 (Pro Max) | PHONE | 1 | 430×932 | 4 | 323×699 |
| 375×667@2 (SE) | PHONE kompakt | 1 | 375×667 | 2 | 375×667 |
| 360×800@3 (Android) | PHONE | 1 | 360×800 | 4 | 270×600 |
| 820×1180@2 (iPad) | TABLET | 1,5 | 547×787 | 4 | 410×590 |
| 744×1133@2 (iPad mini) | TABLET | 1,5 | 496×755 | 4 | 372×567 |

Ultrawide: arayüz **merkez sahne** (`stage`) içinde kalır: en çok `H × 2,33` (21:9) genişlikte, ortalı; ekranın kalanında yalnız dünya akar (HUD köşe kümeleri sahnenin köşesine değil ekranın köşesine yaslanır, ama terfi/Title içeriği sahnede toplanır). Bu belgede 3440×1440 için ek kare yok; kural: terfi kartları ve Title paneli `stage` içinde.

### 2.4 Spacing (4/8 ızgarası, mantıksal px)

`SP = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48, 8: 64 }`. Bölge ofseti, boşluk ve kutu boyutu yalnız bu değerler ve katlarıdır (istisna: 1–2 px çerçeve).

| Token | PHONE | TABLET | DESKTOP | DESKTOP kompakt |
| --- | --- | --- | --- | --- |
| Kenar boşluğu `m` (+ güvenli alan) | 12 | 16 | 24 | 16 |
| Küme içi dolgu | 8 | 8 | 8 | 8 |
| Bileşenler arası boşluk | 8 | 8 | 8–12 | 8 |
| Bölüm arası boşluk | 16 | 16 | 24 | 16 |

### 2.5 Tip ölçeği (mantıksal px)

Pixel yazı yalnız 16'nın katlarında (kural zaten var, `ui/theme.ts`); Rubik 800 serbest ama bu basamaklar.

| Rol | Font | Boyut | Kullanım |
| --- | --- | --- | --- |
| `px48` | Pixelify | 48 | TERFİ! başlığı |
| `px32` | OF Rakam / Pixelify | 32 | saat, Title kahraman adı (PC) |
| `px24` | Pixelify | 24 | logo, "1/2" rozeti |
| `px16` | OF Rakam / Pixelify | 16 | sayılar (can, ticket, SV), kahraman adı HUD |
| `h2` | Rubik 800 | 24 | (ileride) pencere başlığı |
| `title` | Rubik 800 | 20 | kart başlığı (PC), düğme ana |
| `ui` | Rubik 800 | 16–18 | düğme, kart başlığı (telefon 18) |
| `body` | Rubik 400/700 | 14 | açıklama, ipucu, alt başlık |
| `cap` | Rubik 800 | 12 | etiket, unvan, tuş kapağı, ikincil bilgi |

- **Okunurluk tabanı:** hiçbir metin 12 mantıksal px'in altında olamaz; telefonda ana okunacak gövde ≥ 14. Fiziksel karşılık: 12 mantıksal × uiScale 2 = 24 CSS px (1080p'de %2,2 yükseklik; bugün %1,1).
- **Dokunma hedefi:** dokunmatik profilde (PHONE, TABLET, `input=touch`) her basılabilir ≥ 44×44 mantıksal, görsel boyut da ≥ 44 (bugün mola görseli 38×34). Fare modunda görsel ≥ 32, ama HUD'daki mola 44.
- **Büyük yazı** (Ayarlar > Erişim, `ui/access.ts`) bu ölçeğin üstüne `×1,25` yazı katsayısıdır; yerleşim bölgeleri onunla büyür (sığmıyorsa HUD kümesi genişler, taşmaz).

## 3. Güvenli alan

- Kaynak: `platform/safearea.ts insets()` (CSS px) → `/ uiScale` → `safe {t,b,l,r}` (mantıksal).
- `edge = m + safe` her kenarda. Masaüstünde `safe = 0` ama **title-safe** `m` (24 / kompakt 16) zaten tüm kenarlarda uygulanır: oyuncu köşeye yapışık bir HUD görmez (Steam kuralı: pencere köşesi ≠ içerik köşesi).
- Yalnız PHONE/TABLET HUD **şeridi** güvenli alanın üstünden başlar (`strip.y = 0`, içerik `safe.t`'den): şerit arka planı çentik arkasına kadar uzar, içerik çentiğin altında. Alt: eylem bölgeleri (`ulti`, terfi kartları, Title alt yığın) `H − safe.b − 16`'dan aşağı inmez.
- Yan güvenli alan (yatay iPad, çentik yanı): `safe.l/r` küme ve düğmeleri içe iter.
- Test: `?sa=47,34` (iPhone), `20,0` (SE), `24,20` (iPad); `?sa` yalnız üst/alt taklit eder (yan değer ileride eklenecek: `?sa=t,b,l,r`).

## 4. HUD profilleri: bölge tanımı

Koordinatlar mantıksal px; `y0 = safe.t`. A–H harfleri `playtests/2026-12-03-layout/after-pc1920-bolgeler.png` ile aynıdır.

### 4.1 PHONE / TABLET: şerit (bugünkü iskelet, ızgaraya oturtulmuş)

| Bölge | PHONE | TABLET |
| --- | --- | --- |
| Şerit | `0,0 → W × (y0+112)`, arka plan `#0e0c16` %95; altında 2 px karakter rengi çizgi | aynı |
| Kimlik | portre 44×44 `(m, y0+8)`; ad px16 `(m+52, y0+10)`; unvan cap `(m+52, y0+34)` | aynı, `m=16` |
| Saat | px32, sağa yaslı, sağ kenar `W − m − 44 − 12`, `y0+6`; altında "ÇAR · 24. KAT" cap, aynı hiza, `y0+42` | aynı |
| Mola | 44×44 `(W − m − 44, y0+8)`, görsel = hedef | aynı |
| Can | kalp + çubuk `y0+56`, yükseklik 16, çubuk genişliği `0,56·W − (m+20)`, sayı px16 çubuğun sağ içinde | aynı |
| Ticket | ikon + sayı px16, sağa yaslı `W − m`, can ile aynı satır | aynı |
| XP / terfi | SV rozeti 46×16 `(m, y0+76)`; TERFİ çubuğu 16 yüksek, `m+50 → W−m`; "TERFİ HAZIR" aynı çubukta | aynı |
| Ulti çubuğu | `y0+100`, yükseklik 8, etiket (ulti adı, cap) solda `y0+96`; çubuk `m+74 → W−m` | aynı |
| Ulti düğmesi | **sol alt** Ø64, dokunma 80×80 (SE 72×72); merkez `x = safe.l + 16 + 32`, `y = H − safe.b − 20 − 32` | Ø72, dokunma 88; merkez `x = safe.l + 16 + 36`, `y = H − safe.b − 20 − 36` |
| İpucu | `y = H − safe.b − 140` (ulti ve başparmağın üstünde), ortalı, en çok `min(W,480) − 32` | aynı |
| Bildirim / toast | `y = y0+112 + 12`, ortalı | aynı |
| Etki çipleri | şeridin altı `y0+112+6`, `m`'den sağa | aynı |
| Tuş ipuçları | yok (touch) | yok (klavye bağlıysa DESKTOP kuralı §4.2-H) |

Şerit yüksekliği 108 → **112** (4/8 ızgarası); fark yalnız dikey 4 px, ulti satırı artık "Mesai Dışı" etiketiyle çakışmıyor (bugün etiket TERFİ satırına 2 px biniyor).

### 4.2 DESKTOP: köşe kümeleri (şerit yok)

HUD tam genişlik şerit olmaktan çıkar; dünya ekranın tamamını kaplar. `edge = m + safe`.

| | Bölge | Standart (960×540, `m=24`) | Kompakt (≤ 683×384, `m=16`) |
| --- | --- | --- | --- |
| **A** | **Kimlik + can + terfi** kümesi, sol üst `(edge.l, edge.t)` | 304×80. Portre 64×64 `(8,8)`; sağda yığın `x=84`: ad px16 + unvan cap (aynı satır, unvan sağa yaslı; sığmazsa unvan düşer), can çubuğu 20 yüksek (kalp 14×12 + sayı px16 içeride), SV rozeti 40×20 + TERFİ çubuğu 20 yüksek | 256×64. Portre 48×48; ad px16; can 16 yüksek; TERFİ 14 yüksek |
| **B** | **Saat**, üst orta | 136×56 `(W/2 − 68, edge.t)`; px32 saat + "ÇAR · 24. KAT" cap | 104×56 |
| **C1** | **Ticket sayacı** | 80×32, mola düğmesinin 8 solunda, mola ile dikey ortalı | 72×28 |
| **C2** | **Mola** düğmesi, sağ üst `(W − edge.r − 44, edge.t)` | 44×44; altında "Esc" tuş kapağı 32×20 (4 boşluk) | 44×44 |
| **D** | **Ulti** | fare: **sol orta**, Ø80, merkez `(edge.l + 40, H/2)`, dokunma 96×96; altında "E" tuş kapağı 20×20 (8 boşluk) + ulti adı cap (mavi). Ulti çubuğu HUD satırı yok: ilerleme halkanın kendisi | Ø64, dokunma 80×80 |
| | touch (iPad yatay) | **sol alt**, Ø72, dokunma 88, merkez `(edge.l + 36, H − edge.b − 36)`; tuş kapağı yok | aynı |
| **E** | **Bildirim / toast** | ortalı, `y = edge.t + 56 + 8`, en çok 480 | `y = edge.t + 56 + 8` |
| **F** | **Etki çipleri** | A'nın altı `(edge.l, edge.t + 80 + 8)`, genişlik 304, taşarsa alt satıra | `edge.t + 64 + 8`, 256 |
| **G** | **İpucu** | ortalı, tuş satırının 8 üstü: `y = H − edge.b − 20 − 8 − 36`, ≤ 480 × 36 | aynı formül |
| **H** | **Tuş ipuçları** (yalnız `input=mouse`) | sağ alt, `y = H − edge.b − 20`: `[W][A][S][D] Hareket · [E] Ulti · [Esc] Mola` (cap 12, tuş kapağı 18–20) | aynı |
| | Boss oku / ekran dışı işaret | ekranın `edge` çerçevesine kenetlenir; A, B, C kümeleri ve D'nin dikdörtgeni içinden geçmez (bu dikdörtgenler "yasak bölge", ok en yakın serbest kenara kayar) | aynı |
| | Oyuncu | **ekranın merkezi** (HUD'a göre kaydırma yok, çünkü şerit yok) | aynı |

Notlar:
- **Simetri:** sol (A) ve sağ (C1+C2) kümeler aynı `edge.t`'ye hizalı; üst orta B kendi başına ortalı; sol/sağ boşluk her zaman `m` (1920'de 48 CSS px).
- **Mola:** fare/dokunuş düğmesi; tuş `Esc` ya da `P` (`GameScene.ts:1009`). Tuş kapağı yalnız `Esc` gösterir.
- **Tuş ipuçları (H) politikası:** ilk 3 mesai her koşuda görünür, sonra kaybolur (4. mesai ve sonrası: yalnız `Ctrl`/`?` ile ya da Ayarlar'da "Tuş ipuçları: Hep / İlk 3 mesai / Kapalı", varsayılan "İlk 3 mesai"). İlk kez görülen eylem ikonunun yanındaki tuş kapakları (E, Esc) kalıcıdır.
- **Ulti sol ortada:** parmakla değil fareyle/klavyeyle kullanılır; yürüme WASD/oklar olduğu için ulti `E`. Solak seçeneği PC'de "Sağ orta" olur (mirror).

### 4.3 Oyun içi bölge haritası (F5J, 2026-12-09)

Cenk: "Köprü Günü kutusu hâlâ mobilde aşağıda geliyor, canların HUD'un oraya gelse güzel olur … ekranın ortasına düşmemeli; karakterimi, düşmanımı ve yazıları rahatça görebilmeliyim." Kaynak: saf `game/src/ui/play-zones.ts` `playZones` (HUD v2 açıkken; `?hud2=0` eski düzen, değişmedi) + `hud-v2.ts` `hudV2`.

**Bulgu (önce):** "Köprü Günü kutusu" = etki çipi yığını (LANET / GÜNDEM / SABAH, dikey sütun). Telefonda her zaman ayrılan boss yuvasının **altına** çiziliyordu: 402×874'te y ≈ 240–320 (ekranın %27–37'si, oyun alanı), 375×667'de 213–260. Bildirim şeridi açılınca üstteki çipler gizleniyor, alttaki ("Islak paça") boss'un yanında asılı kalıyordu. Gündem rozeti (44×44) aynı bilgiyi ikinci kez gösteriyordu. PC'de ulti adı sol kenarda kesiliyordu.

| Bölge | Telefon (dikey, `chipMode: 'row'`) | PC / yatay (`chipMode: 'column'`) |
| --- | --- | --- |
| **Üst bant** | 1. satır: A (kimlik + can + terfi) sol, saat + mola sağ, bilet saatin altında. 2. satır **durum satırı**: canın 4 px altında tüm genişlikte küçük çipler (işaret + ad, ad ≤ 110 px, sığmayan "+N"). 3. satır: boss çubuğu (varsa; sıkı: iç boşluk 4, çubuk 8). Sonra bildirim şeridi. | A sol üst; çipler A'nın altında sol kenar sütunu (ad + etki, en çok 3, kenarın %30'unu geçmez). Boss çubuğu ve bildirim üst orta. Bilet + saat + mola sağ üst. |
| **Bant sınırı** | Kalıcı bant (A + durum satırı + boss) ≤ güvenli alanın %25'i; bildirim dahil ≤ ekranın %40'ı ve oyuncuya ≥ 80 px | aynı (çip sütunu kenarda, bant ölçüsüne girmez) |
| **Orta** | Yalnız oyun: kahraman, düşman, balon, hasar sayısı. HUD kutusu yok. | Orta %40 şerit HUD'suz |
| **Alt %30** | Başparmak bölgesi, boş. Ulti sol kenarda hemen üstünde. | Ulti sol orta (fare) ya da sol alt (dokunmatik) |

- **Lanet/gündem ayrıntısı:** oyunda kısa hâli (çip); çipe dokun/tıkla → bildirim şeridinde tam metin; "+N" → mola (tam liste mola menüsünde). PC'de üstüne gelince ipucu.
- **Çift bilgi kaldırıldı:** v2'de gündem rozeti yok (çip aynı bilgi).
- **Balonlar:** ulti düğmesi de balon engeli (PC'de NPC balonu halkanın arkasına girmez).
- Punto küçülmez (çip 13, Büyük yazıda ×BIG_K); kutular yarı saydam; yeni metin, ses yok.

Test: `play-zones.test.ts` (4 ekran × Büyük yazı × boss × lanet: çakışma yok, bant ≤ %25, orta ve alt %30 boş, Köprü Günü çipi canın altında) + headless `tests/zones.mjs` (gerçek akış: mod menüsü → Survivor; Köprü Günü + lanet + Hayro Şef + olay bildirimi aynı anda; `--shots <klasör>` kareler).

## 5. Terfi ekranı yerleşimi (yalnız yer ve boyut; görsel Faz D)

> **Güncel (2026-12-03):** kart yüzü, kart boyutları (PC 264×308 / 4 kartta 210, telefon 116), eylem satırı ve tuşlar [faz-cd-ulti-promo.md](faz-cd-ulti-promo.md) §3'te; `layout.ts cards(n)` oradaki tabloyu uygular. Aşağıdaki kart boyutu satırları o belgeyle değişir.

Genel kurallar (tüm profiller):
- Overlay tam ekran, `0x0e0c16` %88, dünya donuk, `backdrop-filter` yok.
- **Açılış:** ilk 500 ms (dokunmatik) / 350 ms (PC) girdi yok sayılır (bugünkü `ui/tap-pick.ts` `ARM_TOUCH/ARM_PC`, değişmez), kartlar 120 ms'de saydamdan gelir, **boyut/konum animasyonu yok** (parmak hedefi kaymaz). İlk kart odaklı gelir (klavye), seçili gelmez.
- **Kapanış:** seçimden sonra ONAY mührü 350 ms (`STAMP_MS`, değişmez), sonra overlay 120 ms'de söner; açılış sırasında başlayan parmak seçim yapamaz (`TapPick` kuralı 2) ve kapanıştan sonra yeni dokunuş gerekene dek joystick başlamaz (yanlış dokunuş yok, parmak devamlılığı bozulmaz).
- Aynı ekranda 2 seçim (Danışman, "1/2"), Kapsam Dışı, Öğle Arası ve Evrim aynı iskeleti kullanır.

| | PHONE / TABLET | DESKTOP standart | DESKTOP kompakt |
| --- | --- | --- | --- |
| Düzen | **dikey yığın, alta yaslı** | **yan yana**, ortalı | yan yana, ortalı |
| Kart genişliği | `min(W − 2·16, 480)` | `min(232, (W − 2m − (N−1)·24)/N)` | 200 |
| Kart yüksekliği | 92 (Tadil bandı varsa +32+8) | 300 | 216 |
| Kart aralığı | 8 | 24 | 16 |
| Başlık "TERFİ!" | px48, ortalı, kart bloğunun üstünde: `bloğun üstü − 12 − alt başlık(36) − 8 − 48` | px48, `y=52` | px32, `y=24` |
| Alt başlık | body 14/18, 2 satır | body 14, 1 satır, `y=112` | cap 12, `y=68` |
| Kart bloğu üstü | `H − safe.b − 24 − 16(gösterge) − 12 − (3·92+2·8) − (32+8)` (3 kart, Tadil bandı ile; telefonda 390×844 → y≈442) | `y=152` (seçili/odaklı kart −4 yukarı) | `y=92` |
| Renk göstergesi (silah/pasif/özel/evrim) | kart bloğunun 12 altı, 16 yüksek, ortalı | kartların 20 altı | 12 altı |
| Tuş ipucu satırı | yok | `H − m − 20`: `[←][→] Gez · [1][2][3] Seç · [Enter] Onayla · [Esc] Mola` | aynı |
| Kart içi | ikon solda 52×68, ad ui 18, açıklama body 14, etki çipi 12 (altta), "İkram" cap sağ, tür etiketi sağ üst | ikon üstte ortada 56×74, ad title 20, açıklama body 14 (≤ 3 satır, ortalı), etki çipi altta (iki satıra sarar), sol üstte tuş numarası kapağı 24×20, sağ üstte tür etiketi, "İkram" cap sol alt | ad 16, geri kalan aynı |
| Kart sayısı N | 2–4: yükseklik aynı; 4 kartta blok yukarı uzar, başlık küçülmez (ekran sığmazsa kart yüksekliği 84'e iner, SE) | 2–4: genişlik formülden, ortalı | aynı |

- **Başparmak:** telefonda kartlar alt %60'ta (bugün ekranın ortasında, alt 220 px boş). Başlık ve açıklama kartların üstünde, parmak yolunun dışında.
- **Klavye (PC):** `←/→` (ve `↑/↓` kompaktta) odak gezer, `Enter/Space` onaylar, `1…N` doğrudan **seçer** (aynı mühür yolu; açılış kilidinden sonra) → karar için Cenk'e bkz. §12, `Esc` / `P` mola. Fare: hover = odak (kart 4 px kalkar), tıklama onay. Odak çerçevesi `ui/keys.ts`'te zaten var; kart kendi seçili hâlini çizer (`ring: false`).
- **Dokunuş (touch + DESKTOP touch):** bugünkü davranış aynen: tek dokunuş, aynı kartta bırakınca seçilir, kayma > 16 px iptal (`SLOP`). Seçim etkileşimi Faz D'nin; bu belge yalnız bölgeyi verir.

## 6. Title, Özlük, Sicil

### 6.1 Title (Personel Dosyası)

| | PHONE | TABLET | DESKTOP standart | DESKTOP kompakt |
| --- | --- | --- | --- | --- |
| İçerik sütunu | tüm genişlik, `m=16` | ortalı, en çok 520 | **iki sütun**: sol sahne `x=24 → 536`, sağ panel `x=560 → W−24` | iki sütun, sahne `x=16`, panel `x=368` |
| Hero kartı (160×90 sanat) | 2× (≈ 323 css) | 3× = 480×270 | **3× = 480×270** (cihazda 6×, tam sayı) | 2× = 320×180 |
| Üst şerit | logo px24 `(16, safe.t+8)`, "Hafta · gün · ₺" cap sağda | aynı | logo `(24, 14)`, "Hafta…" body 14 sağda | aynı, `y=10` |
| Kadro şeridi (10 yüz) | hero ile ad arası | hero altı | hero altı: 400×38, `y=446`; "PERSONEL DOSYASI · 1/10" cap, harf aralığı 3, `y=424` | aynı |
| Ad / unvan / alıntı | ad px32 ortalı, unvan, alıntı balonu | aynı | sağ panelde sola yaslı: ad px32 `y=56`, unvan body 14 `y=98`, zimmet cap `y=120`, alıntı kutusu 44 yüksek `y=142` | zimmet satırı düşer, Can/Hız tek satır |
| Silah + ulti + Can/Hız | alıntının altı | aynı | alıntının altı `y=204/226/262` | aynı sıra, sıkı |
| MESAİYE BAŞLA | tam genişlik, **48** yüksek | aynı, ≤ 520 | panel genişliği, 48 yüksek, `y=304` | 44 yüksek |
| Kısa/Tam/Fazla mesai | 3'lü bölünmüş, 44 yüksek | aynı | 3'lü, 44, `y=364` | aynı |
| Özlük · Sicil · Ayarlar | 3 eşit düğme, 44 yüksek, aralık 8 | aynı | 3 eşit, 44, `y=420` | aynı |
| Alt boşluk | alt yığın `H − safe.b − 16`'da biter | aynı | tuş ipucu satırı `H − m − 20`: `[←][→] Karakter · [Enter] Mesaiye başla · [Esc] Ayarlar` | aynı |

Telefon Title değişmez (güvenli alan zaten doğru), yalnız ofsetleri token'a oturur. PC Title bugünkü "ortada tek kolon + yan kartlar" düzenini bırakır; sol sahne + sağ panel Steam kütüphanesi hissi verir. Kaydırma/komşu sayfa (carousel) PC'de yan oklarla (`←/→`), tıklama ve kadro şeridiyle; sürükleme dokunmatikte.

**Sadeleşme (Cenk 2026-12-23: "karakter seçim ekranları çok kalabalık günün vakası..vb çok yoğun gözle rahat seçemiyorum").** Yukarıdaki tablonun yerine geçer:

- **Kadro yüzleri:** telefonda iki sıra (6 + 5), yüz 44–56 pt (eskiden 32); iki sütunda tek sıra.
- **Künye:** silah, ulti ve Can/Hız (Cenk aynı akşam: "karakter ekranına can ve hızı koyabilirsin"). Etkiler, hayatta kalma aracı ve dosya satırı "Ayrıntı" kâğıdında (`ui/dossier-rows.ts`): telefonda dosyanın ikinci sekmesi, iki sütunda künyenin altındaki düğme. Kilitli personada yok.
- **Günün Vakası:** büyük satır yok; alt sırada "Vaka" düğmesi (oynanmadıysa kırmızı nokta), kural ve durum kendi kartında (`ui/daily-ui.ts dailySheet`).
- **Ayarlar:** telefonda ve dar iki sütunda sağ üstte dişli (mod ekranıyla aynı yer), geniş PC'de alt sırada.

**"Telefon A" sahneli seçim (Cenk 2026-12-24: "bu tarza benzer karakter seçim ekranları … özellikle mobilde sonra pcde").** Geçerli düzen budur; yukarıdaki tablo ve sadeleşme maddeleri geçmiştir (Ayrıntı kâğıdı, Vaka kartı ve dişli sürüyor). Ölçülerin kaynağı `game/src/ui/stage-place.ts` (saf, `stage-place.test.ts`):

- **Sayfa:** karakterin kendi sahnesi ekranı doldurur, önünde boydan figür; pano ve düğmeler üstte sabit, sayfalar altından kayar. Bütün karakterler aynı zeminde, aynı ölçekte.
- **Telefon (dikey):** solda cam pano (genişliğin ~%45'i, 152–182), içinde ad → rol → alıntı → çizgi → silah → ulti + açıklama → Can/Hız → çizgi → 11 yüz + Ayrıntı (3 sütun, yüz 44–50). Altta tam genişlik MESAİYE BAŞLA (58, kısa ekranda 48), altında Vaka · Özlük · Sicil. Üstte Modlar · sayaç · dişli; figürün başı sayaca çıkıyorsa sayaç gizlenir. Tablette pano 264, yüzler 4 sütun.
- **Yatay telefon ve PC:** pano solda (303–380), yüzler 6 sütun × 2 sıra, BAŞLA panonun içinde; Vaka · Özlük · Sicil · dişli sağ üstte. Figür panonun sağında; başı düğmelere değecekse sola kayar.
- **Pano akar:** blok ölçülen yazıyla dizilir, çizgi her zaman alıntının altındadır. Sığmıyorsa sırayla ad 32 → 24, aralıklar yarıya + Can/Hız yan yana, alıntı, ulti açıklaması, rol düşer (hepsi Ayrıntı'da duruyor).
- **Figür ölçeği** cihazda tam sayı; en az dizine kadar görünür (`KNEE`), sığmazsa ayakları BAŞLA'nın arkasında kalır, o da olmazsa bir küçük tam sayı ölçek.
- **Kilitli:** aynı yerde koyu siluet (yalnız arka ışığı renkli), karartılmış sahne, "İK ONAYI BEKLENİYOR", panoda koşul + ilerleme.
- **İmza hareketi (Cenk 2026-12-25: "imza hareketini yapsın sonra pozunu vererek dursun"):** karaktere geçilince (kaydırma, ok, yüz) ve ekran açılınca bir kez oynar (0,9–1,2 sn), pozuna oturur, bekleyiş oradan başlar. Sayfa oturduktan 120 ms sonra başlar; art arda geçişte ara sayfada oynamaz, yeni geçiş süreni keser, MESAİYE BAŞLA beklemez. Şerit 1,2 sn'de yetişmezse oynamaz. "Hareketi azalt"ta ve kilitli siluette yok. Vuruşta yalnız sahne 2 px kayar (80 ms). Çizelge `game/src/ui/stage-move.ts` (saf, `stage-move.test.ts`).
- **Mekân seçimi (yalnız Survivor, 2026-12-25):** BAŞLA satırının sağ ucunda koyu kat düğmesi ("KAT 24" + ad; 80–92 px, tablette 120, panoda 84), BAŞLA o kadar daralır, başka hiçbir kutu oynamaz. Kilitli karakterde gizli (yerini tam en kilit düğmesi alır). Dokununca "Mekân seç" sayfası (`game/src/ui/venue-sheet.ts`): mekân başına kart (katın kendi planından kesit, kat, ad), dokunuş seçer ve kapatır; Kapat / Esc / karartma değiştirmez. Telefonda 2, geniş ekranda en çok 4 sütun; sığmazsa kayar (8 mekânla 320×568 ve 667×375'te bakıldı). Son seçim kayıtta. Kareler: `node game/tools/playtests/2026-12-25-venue-pick-shots.mjs`.
- **Denetim:** `node game/tools/playtests/2026-12-25-stage-select-shots.mjs` (11 karakter × her boy: binme, taşma, görünen figür payı; kareleri de yazar; `--perf` açılış ve sayfa çevirme süresi).

### 6.2 Özlük (Shop) ve Sicil

Bugün: tek kolon, `cw = min(400/420, W − 20/24)`, ortalı (`ShopScene.ts:54,144`, `ServiceRecordScene.ts:84`). Yeni:
- **PHONE/TABLET:** tek kolon, `cw = min(W − 2m, 440)`, ortalı, `m` tablo §2.4; kaydırma `ui/scroll-area.ts` aynı. Üst: başlık + parasal bilgi şeridi; alt: "Geri" düğmesi 44 yüksek, `H − safe.b − 16`.
- **DESKTOP:** içerik `min(W − 2m, 720)` genişlikte ortalı; **2 sütunlu kart ızgarası** (her kart ≥ 340, aralık 16), sekmeler (Sicil: Karne/Hedefler) üstte 44 yüksek bölünmüş düğme; klavye: `Tab / Shift+Tab` sekme, `↑↓←→` gezinme, `Enter` onay, `Esc` geri. Kaydırma tekerlek + sürükleme.
- Bu iki ekranın ayrıntılı kare tasarımı bu önizlemede yok (Faz B uygulaması sırasında Title → Özlük → Sicil sırasıyla ayrı önizleme gelir); burada yalnız şablon ve ölçü.

### 6.3 Mola, mesai sonu tutanağı, ara sahne

- **Mola (pause)** ve **tutanak (over)** paneli: `cw = min(390, W − 24)` (`UIScene.ts:3203,3331`) → `min(W − 2m, 440)` (telefon/tablet), DESKTOP'ta `min(W − 2m, 480)`, ortalı; düğmeler 44 yüksek.
- **Ara sahne (CutScene), kapak, HeroIntro:** hepsi `uiCamera/view`'dan geçer; ölçek otomatik gelir. Sanat 160×90 → DESKTOP'ta 3× (6× cihaz), `stage` içinde ortalı.

## 7. Boss intro, banner ve diğer katmanlar

Bölgeler yukarıdakilerden türer: boss intro kartı ekranın dikey ortası (`H·0,4`), genişlik `min(W − 2m, 480)`; banner üst orta `edge.t + 56 + 8` (DESKTOP) / `strip.h + 12` (telefon). Çakışma kuralı: E (bildirim) ile G (ipucu) aynı anda açılırsa sıra kuyruğa girer (`HintQueue`), üst üste binmez.

## 8. Dünya zoom kuralı (HUD'dan bağımsız)

Bugünkü kural (`GameScene.fitZoom`): `z = max(2, round(min(H/370, W/240)))`, dokunmatikte −1. Yeni kural **görüş alanını** hedefler, ekran boyunu değil:

```
cihaz px: Wd = css.w · DPR, Hd = css.h · DPR
z ∈ {1…10} tam sayı; görüş = (Wd/z) × (Hd/z) dünya birimi
geçerli: dikeyde dar kenar ≥ 240; yatayda yükseklik ≥ 320; uzun kenar ≥ 360
seçim: argmin | ln( alan(z) / 200 000 ) |
histerezis: mevcut z'nin alanı yeni adayın %15'i içindeyse mevcut z kalır
```

- Bu kural bugünkü telefon davranışını **aynen** üretir (iPhone 17 → 4, SE → 2, Android 360×800 → 4); fark yalnız PC: 1080p 3, 1366×768 2, 1440p 4, 4K 6 (hepsinde görüş ≈ 640×360), MacBook retina 5, iPad dikey 4 (bugün 5: biraz daha fazla görüş).
- Dolayısıyla "görüş alanı dengeli": telefon dikeyde ~300×650, PC yatayda ~640×360, alan ≈ 200–260 bin birim² (± %30). Aralarındaki fark yalnız en-boy oranı.
- **Oyuncu merkezi:** PHONE/TABLET'te kamera takip ofseti `y = −strip.h/2` (oyuncu şerit altındaki oyun alanının ortasında, bugün tüm ekranın ortasında; HUD 112 + çentik ≈ 160 px yer kaplıyor). DESKTOP'ta ofset 0.
- Doğuş halkası ve boss uzaklık oku `viewR`'ı görüş boyutlarından hesaplar (zaten `GameScene.ts:1164` `c.width / c.zoom`); zoom değişince yeniden okunur.
- **Zoom ve uiScale birbirinden bağımsız**: pencere büyüyünce önce uiScale (fiziksel boyut) sonra z (görüş) kendi kuralıyla hesaplanır; biri değişince öteki değişmek zorunda değildir.

## 9. Pencere boyutu değişimi, tam ekran, imleç

- **Yeniden boyutlama:** `watchViewport` → `layout.update()`. `uiScale`/profil/`compact` değişirse yayın (`'layout'`). Dünya kamerası `fitZoom` yeni kuralla, aynı karede.
- **Sahneler:** menü sahneleri (Title, Shop, Sicil, Cut, Cover, HeroIntro, Agenda) `scene.restart` ile yeniden kurulur (veri `init`'ten); `UIScene` HUD'ı yeniden kurar (`buildHud` yeniden çağrılır); açık terfi/mola/tutanak katmanı **aynı seçeneklerle** yeniden çizilir (`showCards(same)`, yeniden rastgele seçim yok, kilit/ilk-kez animasyonu yok: kodda `again` yolu zaten var).
- **Boyutlama sırasında** (sürükleme): 120 ms sessizlik beklenir, o sırada eski düzen kırpılarak kalır; titreme yok.
- **Tam ekran (PC):** `F11` / `Alt+Enter` ve Ayarlar > Oyun > "Tam ekran" anahtarı (`document.documentElement.requestFullscreen`, `fullscreenchange` → `layout.update`). Kapakta ilk dokunuş (tarayıcı kullanıcı jesti ister) PC'de "Tam ekranda oyna" düğmesini sunabilir: karar Cenk'e (§12). Tam ekranda kenar boşluğu aynı (`m`).
- **İmleç:** oyun içinde (overlay yok) son girdi klavye ise 1,5 sn hareketsizlikten sonra imleç gizlenir (`cursor: none`), fare hareketinde döner; menü, terfi, mola, Ayarlar'da her zaman görünür; basılabilirde `pointer` (zaten `useHandCursor`). Bugün fareyle sürükleyerek yürüme var (joystick); imleç gizleme yalnız klavye modundayken.
- **Odak kaybı:** sekme/pencere arka plana düşünce oyun otomatik mola (var, `visibilitychange`); geri gelince ölçü yeniden okunur (`measure()` zaten yapıyor).

## 10. Test matrisi

Ekran görüntüsü: her satırda `?test` (sessiz), `localStorage.of_mute=1`, Chromium `--mute-audio`. Bot koşusu ve Playwright ağır işleri gece/boşta; kare başına tek yükleme.

| # | Boyut (CSS@DPR) | Profil | Ekranlar | Neye bakılır |
| --- | --- | --- | --- | --- |
| 1 | 1920×1080@1 | DESKTOP | oyun içi, terfi (2/3/4 kart), mola, tutanak, Title, Özlük, Sicil, boss intro | simetri (sol = sağ = 48 px), 12 mantıksal alt sınır, tuş ipuçları |
| 2 | 1366×768@1 | DESKTOP kompakt | oyun içi, terfi, Title | kümeler çakışmıyor, saat ↔ kimlik arası ≥ 8 |
| 3 | 1280×800@1 / 1280×720@1 | kompakt | oyun içi, terfi | alt sınır 640×360 sığıyor |
| 4 | 2560×1440@1 | DESKTOP | oyun içi, Title | uiScale 3, görüş 640×360 |
| 5 | 3840×2160@1 | DESKTOP | oyun içi | uiScale 4, bulanık yazı yok |
| 6 | 1440×900@2 | DESKTOP | oyun içi, terfi | uiScale 1,5, yazılar keskin (DPR×s=3) |
| 7 | 3440×1440@1 | DESKTOP | oyun içi, Title, terfi | `stage` ortalı, HUD ekran köşesinde |
| 8 | 402×874@3 `?sa=47,34` | PHONE | oyun içi, terfi, Title, mola, tutanak | çentik altı, home bar üstü, ulti sol altta, hedef ≥ 44 |
| 9 | 375×667@2 `?sa=20,0` | PHONE kompakt | oyun içi, terfi | 4 kartlı terfi sığıyor (kart 84) |
| 10 | 360×800@3, 430×932@3 | PHONE | oyun içi | dar/geniş uçlar |
| 11 | 820×1180@2 `?sa=24,20` | TABLET | oyun içi, terfi, Title | uiScale 1,5, ulti Ø72 |
| 12 | 1180×820@2 touch | DESKTOP touch | oyun içi, terfi | ulti sol altta, tuş ipucu yok |
| 13 | yeniden boyut: 1920→1366→1920, 402→820 | – | oyun içi + terfi açıkken | seçenekler korunuyor, rastgele yeniden dağılım yok, titreme yok |
| 14 | tam ekran aç/kapa | DESKTOP | oyun içi | `m` korunuyor, zoom yeniden hesaplanıyor |

Otomatik (birim, `layout.test.ts`; saf, tarayıcı yok):
1. Tablo §2.3'ün her satırı (profil, uiScale, mantıksal ölçü, dünya zoom, görüş).
2. Histerezis: eşik ±8 px dalgalanmada profil değişmez.
3. `DPR × uiScale` her zaman tam sayı.
4. Her bölge dikdörtgeni `edge` çerçevesinin içinde, bölgeler birbirini kesmiyor (A, B, C1, C2, D, E, F, G, H) her satır için.
5. Dokunmatik profilde her basılabilir ≥ 44×44.
6. Masaüstünde `edge.l == W − edge.r − (W − 2·edge)`: kenar boşlukları eşit (simetri).
7. Terfi kart bloğu `[2,3,4]` kart için sığıyor ve alt güvenli alanın üstünde.

Kabul ölçütü: bu tablonun 1, 2, 8, 9, 11 numaralı satırları önce/sonra karesiyle bu belgenin önizlemesindeki bölgelere piksel düzeyinde uyar (±2 px); 13. satırda hiçbir kare "kırık" ara hâl göstermez.

## 11. Açık sorular (Cenk dışı)

- Yatay telefon: dikey kilit (Capacitor `Info.plist` + `screen.orientation.lock`) var mı? (Engineer/Release.)
- Oyun kolu (Steam Deck / Xbox kolu): bu belgede yok; Steam hedefi netleşirse ayrı küçük belge (odak halkası + ulti/mola tuşları).
- `?sa=` yan değerleri (yatay çentik) için test kancası eklenmeli.

## 12. Cenk'e sorulacak kararlar (en çok 3)

1. **PC'de arayüz boyutu: kalın ve piksel-belirgin (önerim) mi, ince ve yoğun mu?** 1366×768'de önerim uiScale 2 (mantıksal 683×384; yazılar 24 css px, kümeler büyük ve okunur, Steam Deck'te de aynı), alternatifi uiScale 1 (yazılar 12–16 css px, dünyanın yarısı bile HUD'a kalmaz, ama bugünkü gibi ince). 1080p'de ikisi de 2.
2. **PC HUD: köşe kümeleri + ulti sol ortada (önerim) mi, bugünkü gibi üst şerit mi?** Köşe kümeleri Steam hissi verir ve dünya tam ekran kalır; şerit daha tanıdık ama tam genişlikte okunmaz. (Telefonda şerit + sol alt ulti aynen kalır.)
3. **Sayı tuşu (1–3) terfi kartını doğrudan seçsin mi, yalnız odaklasın mı?** Önerim: doğrudan seçsin (aynı ONAY mührüyle; Hades hızı; yanlış basma riski düşük, sayı tuşları yürümede kullanılmıyor; Enter yine odaktakini seçer). Ayrıca PC'de kapakta "Tam ekranda oyna" düğmesi sunulsun mu (tarayıcı jest ister)?

---

# Engineer devir notu

Hedef: telefon çıktısı bugünkünün **piksel eşi** kalsın (PHONE uiScale 1, aynı ofsetler; fark yalnız §4.1'deki 4 px şerit ve 44 px mola görseli), PC çıktısı yeni. Her adım ayrı küçük commit, her adımda `npm run check` yeşil, telefon karesi (402×874 `?sa=47,34`) adım sonunda bugünküyle karşılaştırılır.

## `layout.ts` API'si (`game/src/ui/layout.ts`, saf çekirdek + ince platform kabuğu)

```ts
export type Profile = 'PHONE' | 'TABLET' | 'DESKTOP';
export interface Rect { x: number; y: number; w: number; h: number }
export interface Insets { t: number; b: number; l: number; r: number }

/** 4/8 ızgarası (§2.4) ve tip ölçeği (§2.5) */
export const SP = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48, 8: 64 } as const;
export const TYPE = { cap: 12, body: 14, ui: 16, title: 20, h2: 24, px16: 16, px24: 24, px32: 32, px48: 48 } as const;
export const TOUCH_MIN = 44;

export interface LayoutInput {
  cssW: number; cssH: number; dpr: number;
  safe: Insets;            // CSS px (platform/safearea.ts)
  input: 'touch' | 'mouse';
  prev?: Layout;           // histerezis için (profil, uiScale)
}

export interface Layout {
  profile: Profile; compact: boolean; input: 'touch' | 'mouse';
  s: number;               // uiScale (1 | 1.5 | 2 | 3 …); DPR × s tam sayı
  dpr: number;
  W: number; H: number;    // mantıksal boyut = round(css / s)
  safe: Insets;            // mantıksal
  m: number;               // kenar boşluğu token'ı
  edge: Insets;            // m + safe
  stage: Rect;             // ultrawide'da ortalı en çok H·2,33 genişlik; aksi hâlde tüm ekran
  hud: HudRegions;
  cards: (n: number) => { cards: Rect[]; title: Rect; sub: Rect; legend: Rect; keys: Rect | null; band?: Rect };
  title: TitleRegions;     // §6.1
  column: (max: number) => Rect;  // Özlük/Sicil/mola/tutanak tek kolon (§6.2-6.3)
  world: { zoom: number; viewW: number; viewH: number; followOffsetY: number }; // §8
}

export interface HudRegions {
  kind: 'strip' | 'corners';
  strip?: { h: number };                     // yalnız PHONE/TABLET (safe.t dahil)
  identity: Rect; clock: Rect; ticket: Rect; pause: Rect;
  hp: Rect; xp: Rect; ulti: { cx: number; cy: number; d: number; hit: number; bar?: Rect };
  toast: Rect; hint: Rect; chips: Rect; keys: Rect | null;
  forbidden: Rect[];                         // boss oku / ekran dışı işaret için yasak bölgeler
}

/** saf: aynı girdi → aynı çıktı (birim testli) */
export function computeLayout(i: LayoutInput): Layout;
export function pickProfile(w: number, h: number, prev?: Profile): Profile;       // ±32 histerezis
export function pickScale(p: Profile, w: number, h: number, dpr: number): number;  // §2.3
export function worldZoom(wd: number, hd: number, portrait: boolean, prev?: number): number; // §8

/** platform kabuğu (aynı dosya ya da platform/layout-host.ts) */
export const layout: {
  readonly current: Layout;
  update(): boolean;                          // viewport.ts onChange + input/fullscreen olayı; değiştiyse true
  subscribe(fn: (l: Layout) => void): () => void;
};
```

Kural: yerleşim kodunda **sihirli sayı yok**: ofset/ boyut `L.hud.*`, `SP`, `TYPE`'tan okunur; `mock.html computeLayout` bire bir referanstır (aynı sayılar).

## Uygulama sırası (dosya / satır)

Satır numaraları 2026-12-03 başı (`b9d0f05`) için; dosya değişmişse sembolü ara.

1. **`game/src/ui/layout.ts` + `layout.test.ts`** (yeni, saf). §10 otomatik testleri. `docs/ux/playtests/2026-12-03-layout/mock.html` içindeki `pickProfile/pickScale/computeLayout` TS'e çevrilir.
2. **`game/src/platform/screen.ts`** (`uiCamera`, `view`; DPR yerine `DPR × L.s`, `view()` mantıksal boyut döner). PHONE'da `s=1` olduğundan telefonda sıfır fark. `DPR` sabiti dışa aktarılmaya devam eder (dünya için).
   - **`game/src/main.ts:75`** metin fabrikası `resolution: DPR` → `DPR × L.s` (yeniden kurulumda geçerli; ölçek değişince sahne yeniden kurulduğu için bulanık metin kalmaz).
   - **`game/src/main.ts:~134`** `watchViewport` geri çağrısı: `game.scale.resize(...)` + `layout.update()`.
3. **`game/src/scenes/GameScene.ts`** `fitZoom` (satır 1058) → `layout.current.world.zoom`; `this.scale.on('resize', …)` (973–974) → `layout.subscribe`; kamera takip ofseti (`startFollow` 972): `followOffsetY`; `ulti-place.test.ts`/mevcut zoom testleri yeni kurala göre güncellenir (telefon değerleri değişmemeli: 402×874→4, 375×667→2). `viewR` (1164) yeni zoom'dan okunur.
4. **`game/src/ui/ulti-place.ts`** (16 satır; `Math.min(W, 480)` kolonuna bağlı) → `layout.hud.ulti` okuyan ince sarmalayıcı; solak/sağ seçeneği `side` ile aynalar (PC fare modunda "sol orta ↔ sağ orta"). Test güncellenir.
5. **`game/src/scenes/UIScene.ts`** (en büyük adım; üç alt adım, her biri ayrı commit):
   - 5a. `buildHud` (satır 417, `HUD_H/ULTI_ROW` 123–125) → `hudStrip(L)` (telefon/tablet: bugünkü satırlar, ofsetler token'dan, §4.1) ve `hudCorners(L)` (DESKTOP, §4.2: A–H). `create` (267) içinde `L.hud.kind`'a göre dallanır, `this.hudH/hudBottom` (300, 309) şerit için aynı, köşe kümelerinde `hudBottom = A.bottom + 8` (efekt çipleri ve toast buna bağlı: `effectBadges` 1783, `installOt` 310).
   - 5b. `buildUltiButton` (604): konum/boyut `L.hud.ulti`; PC'de E kapağı düğmenin altında (bugün köşede), `ultiBarHelp` (696) çubuk satırı yoksa halka üzerinde hover/tıklama.
   - 5c. İpucu (331), toast (349), "Eğitimi geç" (372) konumları `L.hud.hint/toast`; yeni **tuş ipuçları** (H) bileşeni (`ui/keys.ts` yanına `key-hints.ts`; Ayarlar'da "Tuş ipuçları: Hep / İlk 3 mesai / Kapalı", `settings-panel.ts` Oyun sekmesi, `Save.data.tipsKeys`).
6. **`UIScene.showCards`** (2315; `cw` 2443, `ty` ~2335, `stripH` 2454): bölgeleri `L.cards(n)`'den al; DESKTOP yan yana + tuş ipuçları + sayı tuşu (`ui/keys.ts focusScope` içinde `1…N`); telefon alta yaslı yığın. Faz D'nin kart yüzü bu bölgelere oturur (bu adım yüzü değiştirmez). `showPause` (3201), `showOver` (3329), `showBossIntro` (1079), `showBanner` (1659): sütun genişliği `L.column(440|480)`.
7. **Menü sahneleri:** `TitleScene.ts:163` (`cw = min(380, W−32)`) → DESKTOP iki sütun `L.title`, PHONE aynı; `ShopScene.ts:54,144`, `ServiceRecordScene.ts:84`, `ui/contract-sheet.ts:99` → `L.column`, DESKTOP 2 sütun ızgara; `ui/scroll-area.ts` ölçüyü parametre alır. `CoverScene/CutScene/HeroIntroScene/AgendaScene`: `uiCamera/view` ölçeği otomatik, yalnız sabit `480/390` kolonları ara ve `L.column`'a bağla (`git grep -n "Math.min(W"`).
8. **Yeniden boyutlama / tam ekran / imleç:** `layout.subscribe` → menü sahneleri `scene.restart` (veri `init`'ten), `UIScene` HUD'ı yeniden kur, açık katmanı aynı seçeneklerle yeniden çiz. `F11`/`Alt+Enter` + Ayarlar "Tam ekran" (`ui/settings-panel.ts`, `ui/keys.ts`), `fullscreenchange` → `layout.update`. İmleç gizleme `ui/keys.ts` (girdi modu algısı) + `UIScene` (overlay yok iken).
9. **Test:** `game/tools/playtests/2026-12-03-layout-capture-before.mjs` kalıbıyla §10 tablosu için `capture-after.mjs` (aynı dosya, `BASE` + boyut listesi); bot koşusu/Playwright'ı gece ya da boşta çalıştır. Önizleme karesi ile gerçek kare yan yana (±2 px) UX'e verilir; UX denetler.

Bağımlılık: 1 → 2 → 3/4 → 5 → 6 → 7 → 8. Faz C (ulti göstergesi) 5b'den, Faz D (terfi yüzü) 6'dan sonra; ikisi de bu bölgeleri kullanır, bölge değiştirmez.

## Riskler

- **Yeniden kurulumda durum kaybı:** UIScene `restart` sırasında Game çalışıyorsa dinleyici çiftlenmesi: `create` zaten `shutdown`'da `off` ediyor; yine de yeniden boyutlama için `rebuildHud()` (restart yerine yalnız HUD nesnelerini yok edip kurma) tercih edilir.
- **Metin keskinliği:** `resolution = DPR × s` ile yazılar tam çözünürlükte; `s` 1,5 iken `DPR × s` tam sayı garantisi (§2.3) olmazsa bulanık: adaylar bu yüzden filtreleniyor.
- **BitmapText HUD (Faz 2 R14):** sayı yazıları sabit piksel ölçeğiyle çizilir; `s` ile uyum için `scale = s` ve `roundPixels` kontrolü (`ui/digit-font.ts`).
- **PC'de `?test` ölçüsü:** Playwright 1280×720 vb. ile çalışan mevcut testler bu ölçülerde yeni HUD'a göre güncellenmeli (`game/tests/`); bot koşuları HUD'a bağlı değil.
