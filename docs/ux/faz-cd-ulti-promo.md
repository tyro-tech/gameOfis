---
title: Faz C/D: ulti hazır göstergesi ve terfi ekranı redesign'ı (nadirlik, departman, Tadil dalı, Ortak Proje, ayrıntı, toplu terfi)
owner: ux-designer
status: draft
updated: 2026-12-03
---

# Faz C/D: ulti hazır göstergesi + terfi ekranı

Kaynaklar: [çekirdek döngü planı](../production/2026-12-02-core-loop-plan.md) (Faz C, D), [düzen sistemi](layout-system.md) (bölgeler), [Ar-Ge raporu](../design/research/2026-12-02-core-loop-feel.md) (kart 2, 5), [ulti ve seçim UX'i](ulti-and-choices.md) (bugünkü ulti), Cenk'in PC terfi geri bildirimi. Önizleme: [playtests/2026-12-03-faz-cd/contact-sheet.png](playtests/2026-12-03-faz-cd/contact-sheet.png) (HTML mock: oyun fontu, palet, gerçek dünya katmanı; ikon ve alev yer tutucu; `mock.html`; üretim `game/tools/playtests/2026-12-03-faz-cd-render.mjs` + `-contact-sheet.mjs`). Kod yok. Ölçüler **mantıksal px** (PC'de uiScale 2: 1920×1080 = 960×540; telefon 402×874 = 402×874). Kartlardaki sayılar örnek; metinler wd/pd/perks/tags.json'daki gerçek metinlerdir.

## 0. Kararlar (CEO için: ana akışa dokunanlar işaretli, en iyi seçenek seçildi)

| # | Karar | Gerekçe |
| --- | --- | --- |
| K1 * | **Kart zemini tür rengi olmaktan çıkar: sabit kâğıt (`#efe7d3`). Renk = NADİRLİK (üst bant + 4 elmas), tür = bantta yazı.** Alt renk açıklaması (silah/pasif/özel/evrim) kalkar. | Bugün zemin bazen tür (sarı/mavi), bazen departman (Tadil: ten rengi) renginde; aynı kartta üç renk dili. Hades dersi: renk tek ekseni taşır (nadirlik); tür yazıyla kartın üstünde okunur, açıklama kutusu gerekmez. |
| K2 * | **"İkram" kutusu kaldırıldı.** Yerine **departman rozeti**: piktogram + ad + 2 kutu (■ elindeki, çizgili ▨ bu kart, □ kalan). | Kutu bir etiket değil, dekor gibi okunuyordu. Rozet ilerleme gösterince "2 silah = bonus" mekanizmasını kendisi anlatır. Terim her yerde **departman** (aile denmez). |
| K3 * | **Tadil A/B ayrımı: dal rozeti (A = kare turkuaz, B = daire mor) + plaka rengi + davranış glifi.** İkon aynı silah kalır, ayrım ikonu değiştirmeden gelir. | Üç ipucu üst üste: harf, şekil, renk (renk körü güvenli); glif dalın ne yaptığını söyler (damla = ıslak zemin, çift ok = ikinci iniş). 8 yeni silah ikonu çizmekten ucuz. |
| K4 * | **Sayı tuşu (1–N) doğrudan seçer** (layout §12-3 önerisi; Cenk gece onayı). Eylem tuşları: **R** yeniden değerlendir, **S** atla, **X** kapsam dışı, **I** ayrıntı. | Hız; terfide yürüme tuşları kullanılmaz. Yanlış basma riski: açılış kilidi (350 ms) + mühür aynı. |
| K5 * | **Toplu terfi ve Danışman tek sayaç ("1/3") ile aynı overlay'de, kartlar yerinde yenilenir; her yenilemede giriş kilidi yeniden (dokunmatik 500 ms, PC 350 ms).** | Overlay kapanıp açılmaz (takılma yok); kilit parmak altında yeni kartın seçilmesini önler. |
| K6 | **Ayrıntı bilgisi ikinci katman:** telefon basılı tut (350 ms) → alt sayfa, bırakınca **seçmez**, seçim ayrı "BUNU SEÇ" düğmesi; PC hover 500 ms ya da `I` → kart yüzü yerinde döner (düzen kaymaz). | Casual tek bakışta seçer, premium oyuncu sayıya iner. Yanlış dokunuş yok. |
| K7 | **Ulti: tek bileşen, iki yer.** Halka + ikon + alev + nabız her iki cihazda aynı; yardımcı yazı farklı (PC halka altı: [E] + ad; telefon: ad şeritte). | Faz B yerleşimi bozulmaz (telefon sol alt, PC sol orta), "görünüm aynı" şartı karşılanır. |
| K8 | **Ulti hatırlatması 20 sn'de bir, en çok 3 kez; ses yok, balon yok; haptic hafif.** | Kaçırmayı önler, rahatsız etmez (Ar-Ge: sürekli nabız rahatsız eder). |
| K9 | **Nadirlik sunumda türetilir** (şimdilik veri yok): evrim = EFSANE, özel/Tadil = DESTANSI, yeni silah/pasif/departman = NADİR, seviye artışı = STANDART. Bedo gerçek nadirlik (teklif olasılığı) getirirse yalnız `rarityOf` değişir. | Bugün nadirlik kavramı yok; ek denge yükü açmadan görsel kimlik verir. |

\* = Cenk'e raporlanacak ana akış kararı.

## 1. Cenk'in üç şikâyeti ve çözümü

| Şikâyet | Neden | Çözüm | Ölçü |
| --- | --- | --- | --- |
| Boşluk fazla | Kartlar 380 css px telefon kolonunda; 1920'de ekranın %20'si kullanılıyor, gövde 14 css px | PC'de kartlar yan yana, ortalı: 3 kart 264×308, 4 kart 210×308 (mantıksal) = ekran genişliğinin %82'si; boşluk içerikle dolar (plaka, şu an → sonra, departman) | boş piksel oranı kart başına < %15 |
| Metin küçük | Gövde 14 **css** px (≈ 7 mantıksal) | Mantıksal 14 (= 28 css px @1080p): etki 14/18, kart adı 20, rozet 12 (= 24 css), sayı satırı 14 800 | hiçbir metin < 12 mantıksal |
| İlk iki kartın ikonu aynı | Tadil A/B aynı silahın ikonunu kullanır; normal kart da aynı | K3: plaka + rozet + glif (§4); üç kartın hepsi aynı silahtan olsa bile ayrışır | A/B/normal üç ayrı plaka rengi + üç ayrı şekil |
| "İkram" anlaşılmıyor | Bkz. K2 | Departman rozeti (§3) | 5 sn testi: "Bu ne?" → "departman" |

## 2. Ulti hazır göstergesi (Faz C)

### 2.1 Yer ve boyut (Faz B ile aynı, bozulmaz)

| | Konum | Halka Ø | Dokunma | Alt/yan yazı |
| --- | --- | --- | --- | --- |
| Telefon | sol alt, merkez `(16+32+safe.l, H−safe.b−20−32)` | 64 | 80 (SE 72) | yok; ad HUD şeridinde, hazırken "HAZIR" |
| TABLET / iPad (touch) | sol alt | 72 | 88 | yok |
| PC fare | sol orta, merkez `(edge.l+40, H/2)` | 80 (kompakt 64) | 96 | altında `[E]` kapağı 20×20 (8 boşluk) + ad cap 12; hazırken "HAZIR" cyan, harf aralığı 1,5 |

### 2.2 Anatomi (her iki yerde aynı)

1. **Kapak diski** Ø d, `#1b1a25`, 2 px `#2c3e66` çerçeve.
2. **İlerleme halkası** 4 px, saat yönü, 12'den; dolarken `#8fb8ff`, hazır `#4fd3ff`. Yalnız **%1'lik adım değişince** yeniden çizilir (her karede `Graphics` yok).
3. **Ulti ikonu** (`ic_ulti_<persona>`) ×2, dolarken alfa 0,55 + gri, ≥%75 alfa 0,8, hazır 1. (Mock'taki kum saati bugünkü ikon.)
4. **%75 tikini** 9 yönünde 4×2 px: dolarken `#5a6a96`, ≥%75 sarı `#ffd84d`.
5. **Alev ("deadline")** Hale: **6×10** px içerik, 3 kare, ×2 ölçekle **12×20** mantıksal. Konum: yatay ortalı, **tabanı halkanın üst kenarının 6 px içinde** (halka üstünde duran mum gibi; üst kenar `cy − d/2 − 14`). Palet: dış `#ff5d73`, orta `#ff8a3d`, iç `#ffd84d`, 1 px çerçeve yalnız PNG'de (oyunda çevre zaten koyu). Alev yalnız **hazır / hatırlatma** durumunda; **kor** (4×6, 2 kare) yalnız ≥%75'te.
6. **Nabız halkası:** ölçeksiz **3 hazır halka dokusu** (Ø+8, +16, +24; 2 px, `#4fd3ff`), alfa 0,9 / 0,6 / 0,3, 80 ms'de bir kare ilerler (dalga hissi, keskin kalır).
7. **Parlama:** halkanın dışında 6 px yumuşak cyan halo (hazır doku), alfa `0,5 ↔ 0,9`, 2 sn sinüs.

### 2.3 Durumlar ve zamanlama

| Durum | Koşul | Görünüm | Süre / hız |
| --- | --- | --- | --- |
| DOLUYOR | %0–74 | halka mavi, ikon %55 gri, alev yok. Bas: ikon 4 px titrer + Haptic.select (bugünkü `ultiNo`) | halka lerp, tween yok |
| YAKLAŞIYOR | %75–99 | ikon %80, tik sarı, **kor** alev kıpırdar | kor 2 kare, 400 ms/kare; haptic yok |
| HAZIR (t=0) | `ultiReady` | 0–120 ms disk %30 beyaz flaş; alev doğar (3 kare, 40 ms/kare); ilk nabız | **Haptic.medium + ding (sessizde yok)**; kahraman balonu mevcut (`ulti.json ready`) |
| HAZIR nabız | t=0–3 sn | 3 nabız, 1 Hz | yalnız ilk 3 sn |
| SAKİN HAZIR | t>3 sn | alev 3 kare 125 ms/kare, halo 2 sn sinüs; **sonsuz, tek tween** | ≤ 1 Hz parlama |
| HATIRLAT | hazırda `20·k` sn (k=1,2,3) | alev **×3 ölçek** 3 kare pop (1 sn), 2 nabız | Haptic.light, ses yok, balon yok |
| ATEŞLEME | bas | halka 400 ms'de boşalır (ulti süresi uzunsa kalan süreyi gösterir), alev 2 kare söner, dolum yeniden mavi | Haptic.medium (bugünkü) |

### 2.4 Hatırlatma kuralları (20 sn)

1. Sayaç **oyun saatiyle** işler: terfi/mola/ara sahne/boss intro overlay'i açıkken durur, kapanınca kaldığı yerden sürer.
2. `k` = 1, 2, 3; 3. hatırlatmadan sonra **susar** (sakin hazır kalır). Basılınca ya da otomatik ultide sayaç iptal.
3. **Boss intro / slow-mo** sırasında hatırlatma ertelenir (+3 sn), ekran zaten kalabalık.
4. **Otomatik ulti açıkken** hazır olayı ve hatırlatma yok (anında patlar); halka dolum gösterir, düğme gizli kalır (bugünkü kural).
5. Haptic yalnız `Haptic.on` iken (Ayarlar'daki titreşim); web'de `navigator.vibrate` yoksa sessiz geç.
6. **Hareketi azalt** (`Access.shake=false` ya da `prefers-reduced-motion`): nabız ve alev animasyonu kalkar; hazırken sabit cyan halka + sabit alev (kare A) + "HAZIR" yazısı; hatırlatma = halo 1 kez parlar.
7. Takılma yok: parçacık, `postFX`, her karede çizim yok. Alev 3 kare sprite + zamanlayıcı; nabız 3 doku alfa; halo tek tween.

### 2.5 Telefon HUD şeridi (ulti çubuğu satırı)

Şerit 4. satır (bugünkü: `y0+100`, 8 px): hazırken çubuk **tam dolu `#4fd3ff`** ve etiket "HAZIR" (cyan); hazır değilken etiket ad (mavi). Nabız yok (şerit kenarda, dikkat zaten düğmede). PC'de bu satır yok.

### 2.6 Ölçüm

- Doldu → basıldı arası medyan (hedef < 6 sn; hatırlatma açıkken düşmeli), run başına ulti sayısı, otomatik ulti açılma oranı, hatırlatma sayısı/run.
- Playtest sorusu: "Ultinin dolduğunu fark ettin mi? Nereden?"

## 3. Terfi kartı: hiyerarşi ve parçalar

Okuma sırası (kart yüzünde yukarıdan aşağı): **nadirlik + tür → ikon → ad → etki → şu an → sonra → departman**.

### 3.1 PC kartı (mantıksal px)

| Bölge | y | Boyut / stil |
| --- | --- | --- |
| Üst bant | 0–26 | nadirlik rengi dolgu; solda tuş numarası 20×20 koyu + tür cap 12 800 (letter 0,4); sağda **4 elmas** 7 px (dolu = nadirlik basamağı) |
| İkon plakası | 36–100 | 64×64, ortalı; ikon ×5; normal: `#d8cdb0` + 2 px ink çerçeve |
| Ad | 108 | 20 Rubik 800, ortalı, tek satır (>16 harf: 17) |
| Etki | 134–170 | 14/18 Rubik 600, ortalı, ≤ 2 satır (kesilmez; uzunsa `short` alanı, bkz. Devir > Narrative) |
| Şu an → sonra | 172–246 | koyu `#1b1724` kutu, başlık cap 12 "ŞU AN → SONRA", 2 satır × 24; satır: ad (muted) · şu an (muted) → sonra (yeşil kazanç / kırmızı bedel) · sağda fark (`+%26`, `−%8`, işaret hep yazılı). 3+ satır ayrıntıda |
| Departman | 250–272 | rozet(ler) 22 yüksek (piktogram 11×11, ad 12 800, kutular); 274–296: bonus satırı (cap 12, `#5b5368`): "<bonus adı>: 1/2 silah / açılır / aktif" ya da **ORTAK PROJE** bandı |
| Kart | 308 yüksek, çerçeve 2 px nadirlik rengi, alt gölge 4 px | N=3: 264 geniş, N=4: 210 (`(W − 2m − (N−1)·24)/N`, tavan 264), aralık 24 |
| Odak / hover | kart 4 px yukarı, 2 px beyaz dış çerçeve (2 boşluk); tween yok | |

Yatay yerleşim: başlık `TERFİ!` px48 `y=22`; sayaç (varsa) başlığın sağında px24 sarı kutu; `tag` (DANIŞMAN / TOPLU TERFİ ×n) başlığın altı `y=84` cap 12 letter 1,5; Tadil bandı `y=90`, 24 yüksek; kartlar `y=120`; **eylem satırı** `y=120+308+12=440`, 44 yüksek, 3 düğme **264** geniş, 12 aralık, ortalı (içinde tuş kapağı, 16 yazı); tuş ipucu satırı `H−m−20` (496). Kompakt: bkz. §3.8.

### 3.2 Telefon kartı (402×874; cw = `min(W−32, 480)` = 370)

| Bölge | y | Stil |
| --- | --- | --- |
| Üst bant | 0–20 | nadirlik rengi; solda tür cap 12; (Ortak Proje ise sağda mor etiket); sağda 4 elmas |
| İkon plakası | x 10, y 30 | 56×56, ikon ×4 |
| Ad | x 78, y 22 | 18 Rubik 800, tek satır |
| Etki | y 44 | 14/18, tek satır (taşarsa üç nokta; tam metin ayrıntıda) |
| Sayı çipleri | y 64, 22 yüksek | koyu çip, 12 800: `Hasar 19 → 24 +%26`; en çok 2 çip |
| Departman | y 89, 20 yüksek | rozet(ler) 12 800 |
| Kart | **116** yüksek, aralık 8 | tüm kart dokunma hedefi (370×116) |

Alt yığın (aşağıdan): güvenli alan + 24; "Basılı tut: ayrıntı" cap 12 muted (ilk 3 terfide **ve** Ayarlar Oyun'da "Tuş/dokunma ipuçları: Hep" ise; aksi hâlde yok); eylem satırları: satır 1 `Yeniden değerlendir (n)` + `Atla (n)` (yan yana, 14 yazı: dar yarım genişlik), satır 2 `Kapsam dışı (n)` tam genişlik, hepsi 44, aralık 8; hakkı 0 olan alfa 0,45. Kart bloğu eylem satırının 12 üstünde biter. 402×874'te: eylem satırları `y=696–792`, kartlar `y=320–684` (3 kart).

### 3.3 Nadirlik (K1, K9)

| Basamak | Elmas | Bant | Hangi kartlar (türetme) |
| --- | --- | --- | --- |
| STANDART | ◆◇◇◇ | `#c9d1de` | silah/pasif seviye artışı (`lv>0`), Öğle Arası, Yıllık İzin |
| NADİR | ◆◆◇◇ | `#8fb8ff` | yeni silah/pasif (`lv=0`), takaslı pasif, departman bonusu kartı |
| DESTANSI | ◆◆◆◇ | `#d6a6ff` | persona özel (perk), Tadil dalı, (Faz D kiti) imza silah değiştirici |
| EFSANE | ◆◆◆◆ | `#ffcf4d` | evrim (bugünkü beyaz çerçeve korunur) |

- Ink `#1b1724` bant üstünde ≥ 8:1; elmas **sayısı** + bant yazısı rengi körlüğünde de ayırır. Nadirlik adı yalnız ayrıntıda yazılır (kartta yer harcamaz).
- Kod: `rarityOf(card): 0|1|2|3` saf fonksiyon (`systems/card-model.ts`), testli.

### 3.4 Departman rozeti ("İkram" kararı) — K2

Rozet = `[piktogram 7×7 ×1,5] Ad [■▨□]` koyu çip, 22 (telefon 20) yüksek, 12 800 beyaz. Kutu sayısı = bonus eşiği (`pairedTags` min 2 → 2 kutu); **■ elindeki silah, ▨ bu kart eklenirse dolacak slot, □ kalan**. Bu kart eşiği tamamlıyorsa rozet 1,5 px **yeşil çerçeve + ✓**; zaten aktifse ✓ çerçevesiz. Pasif ve perk kartlarında rozet yok (etiketleri yok). Piktogramlar: Kırtasiye = ataş, Dijital = monitör, İkram = bardak, Ağ = düğüm, İdari = damga; renk `tags.json`.

**Oyuncu nerede öğrenir** (kademeli):
1. Kartın kendisinde: kutular "2'si lazım"ı söyler; altındaki satır bonus adını verir ("Çay Ocağı Rotası: 1/2 silah", `tags.json bonus.name`).
2. İlk karşılaşmada mevcut ilk-kez ipucu (`f2Hint('dept')`: "Aynı departmandan iki silah: küçük bonus.", onaylı metin) overlay alt başlığında.
3. Ayrıntı yüzünde (§3.9) bonus açıklaması (`bonus.desc`) ve "elindeki" listesi.
4. Departman bonusu kartı (`kind: 'dept'`) türü "DEPARTMAN" yazar, ikonu eşleşen iki silahın ikonudur.
5. Mola ızgarasındaki "DEPARTMAN" satırı (var).
6. HUD etki çipi ("Latte Molası · 24 sn"): bonus aktifken (var).

### 3.5 Sinerji: Ortak Proje

- **Tanım (veriden):** kart `wd.json tags` iki departman taşıyorsa (kase, kart, kartvizit, post, vipkart, altinkv, viral, grup, herkese, gul, buket) ve oyuncu **iki departmandan da** en az bir silah tutuyorsa, bu kart iki eşiği birden ilerletir: **ORTAK PROJE**.
- **Görünüm:** PC: iki rozet yan yana + altında mor `#3a2a5a` bant (ikon: iki iç içe kare, iki departman renginde) "ORTAK PROJE". Telefon: bant sağında mor etiket "ORTAK PROJE" (satır sığmaz). Ayrıntıda: "Bu kart iki departmanı birden ilerletir" ve iki bonus adı.
- Sinerji **seçim anında görünür** (20MTD hatası tekrarlanmaz). Seviye artışında (zaten tutulan silah) etiket yok.
- Açılışta iki departmanın sesinden kısa satır: Pınar'a anahtar (§7); satır yoksa etiket yine çalışır.

### 3.6 Tadil A/B (K3) ve kilitli B şeridi

| Parça | Şart |
| --- | --- |
| Grup bandı | kartların üstü, 24 (telefon 28) yüksek, koyu + altın çerçeve: `<SİLAH> · TADİL ONAYI`; sağda **A** (turkuaz) `/` **B** (mor) harfleri dal renginde; son hakta "SON HAK" kırmızı |
| Kart bandı | nadirlik DESTANSI (mor); tür "TADİL · DAL A/B" |
| Plaka | dal renginde **3 px çerçeve** + %20 tint; **dal rozeti** plaka boyutunun %44'ü (PC 28, telefon 24), sağ alt köşeyi 8 px taşar: **A = kare, `#2ec4b6`; B = daire, `#8a7bff`**, harf ink 800; sol üstte 9×7 **davranış glifi** (koyu 2 px dolgu) |
| Aynı silahtan normal kart | açık kâğıt plaka, rozet yok, tür "SİLAH · SV 3→4": plaka rengi dal kartlarından ayrı |
| Etki + sayı | dalın davranışı (kazanç yeşil, bedel kırmızı; bedel yoksa tek yeşil) |
| Kilitli B | B kartı yerine A'nın altında 56 yüksek şerit: koyu, 2 px **kesik** mor çerçeve, soluk "B" dairesi + kilit ikonu, "KİLİTLİ · TADİL DAL B", altında hedef ilerlemesi (mevcut `lockedBInfo`/`gt('locked')` metni; mock'taki "Hedef: 1/3" örnek). Kart değil, seçilemez (dokunuşta hiçbir şey; PC odak almaz) |
| Envanter / mola | seçilmiş dalın 12×12 "A"/"B" rozeti aynı şekil ve renkte (kare/daire) |

Glif listesi (Tadil fx'inden, `ui/faz2-card.ts modChips` ile bire bir): damla (puddle), çift ok (hop), sekme, delme, halka, zincir, nişan, patlama, kart sayısı, iz ömrü, alan. Hale 9×7 çizer (Devir > Artist); eksik glif = glifsiz (harf + renk yeter).

### 3.7 Danışman ve toplu terfi — K5

- **Tek sayaç:** başlığın sağında px24 sarı kutu `i/N`; N = bu overlay oturumundaki kalan seçim (Danışman + biriken). `tag` satırı kaynağı söyler: **DANIŞMAN** ya da **TOPLU TERFİ ×n**.
- Bir seçim yapılınca ONAY mührü (350 ms) → **kartlar yerinde yeni setle değişir** (overlay kapanmaz; alfa 120 ms), sayaç artar. **Her yenilemede giriş kilidi** (dokunmatik 500 ms, PC 350 ms) ve açılışta basılı parmak seçemez (`TapPick` kuralı 2).
- Toplu terfi yalnız güvenlik ağıdır (plan): ayrı "otomatik seç" yok.
- Son seçimden sonra tek kapanış (120 ms), joystick yeni dokunuşa kadar başlamaz (Faz B kuralı).

### 3.8 Boyut kuralları (layout.ts `cards(n)` günceli)

| | PHONE/TABLET | DESKTOP | DESKTOP kompakt (H<480) | PHONE kompakt (SE, H<700) |
| --- | --- | --- | --- | --- |
| cw | `min(W−32, 480)` | `min(264, (W−2m−(N−1)·24)/N)` | 200 | `W−32` |
| ch | 116 | 308 | 252 (H<400: 236) | 96 (departman satırı düşer, çipler tek satır) |
| aralık | 8 | 24 | 16 | 8 |
| başlık | px48 | px48, `y=22` | px32, `y=12` | px32 (4 kart ya da Tadil+kilit) |
| tuş satırı | yok | `H−m−20` | H≥400 var, altı yok (kapaklar kartta/düğmede) | yok |

Sığma sırası (kod, `layout.test.ts` ile): **(1)** tuş satırı, **(2)** departman bonus satırı, **(3)** etki 2→1 satır, **(4)** plaka 64→48, **(5)** telefonda kart 116→96. Büyük yazı (×1,25): kart yüksekliği içerikten hesaplanır (sabit değil); sığmazsa yukarıdaki sıra. 4 kartta PC tavanı 210 geniş: ad 17, çip metni sarılır.

### 3.9 Ayrıntı (K6)

- **Telefon:** kartta basılı tut ≥ 350 ms (kayma ≤ 16 px) → hafif haptic + **alt sayfa** (370×470, alt kenar güvenli alan + 16): nadirlik + tür bandı, ikon plakası 64, ad 22, tam açıklama, şu an → sonra (tüm satırlar, 26 yüksek), departman satırları (rozet + bonus adı + "açılır/n/2 silah"), Ortak Proje notu, **BUNU SEÇ** (ana sarı, 48) ve **Geri** (44). Parmak kalkınca sayfa açık kalır (seçim yok); dışarı dokunuş = Geri. Sayfa açıldıktan sonraki 250 ms'de düğmeler pasif ve yalnız **sayfa içinde başlayan** dokunuş geçerli (basılı parmak "BUNU SEÇ"e kaymaz). Sayfa 80 ms alfa; boyut/konum animasyonu yok.
- **PC:** hover ≥ 500 ms ya da `I`: odaktaki kartın yüzü **aynı yerde** ayrıntı yüzüne döner (koyu zemin, 0 ms içerik değişimi, boyut aynı); `I`/`Esc`/fare ayrılınca (150 ms) kapanır; `Enter` yine seçer. Tüm sayısal satırlar (en çok 6), departman bonus açıklaması, ipucu satırı.
- Ayrıntı **seçimi engellemez**: PC'de `1–N` ayrıntıdayken de seçer.

### 3.10 Eylem satırı (yeniden değerlendir / atla / kapsam dışı)

Mevcut Özlük hakları ve R-kuralları aynı; yalnız yerleşim ve tuşlar: PC tek satır 3 düğme (R · S · X kapakları), telefon 2 satır (§3.2). "Kapsam dışı" modunda başlık "KAPSAM DIŞI" kırmızı, uygun kartlara 2 px beyaz kesik çerçeve, uygun olmayanlar alfa 0,4 + "ÇIKARILAMAZ" (mevcut `faz2-screens.md` R11, değişmedi; yeni kart yüzüne taşınır).

### 3.11 Açılış / kapanış (yanlış dokunuş, parmak devamlılığı)

Layout §5 kuralları aynen: ilk 500/350 ms girdi yok, kartlar 120 ms alfa ile gelir (boyut/konum animasyonu yok: parmak hedefi kaymaz), ilk kart PC'de odaklı. **Fark:** Faz D'de kart girişindeki `Back.Out` y-tween'i kalkar (layout kuralıyla çelişiyordu). Seçim → ONAY mührü 350 ms → söner 120 ms.

### 3.12 Erişilebilirlik

- Renk tek başına bilgi taşımaz: nadirlik = elmas sayısı; dal = harf + şekil; kazanç/bedel = `+`/`−` yazılı; departman = piktogram + ad.
- Kontrast: ink üzeri bant ≥ 8:1; `#8a7bff` üzeri ink ≥ 5:1; koyu kutuda `#5be0a3` ≥ 9:1, `#ff6b7d` ≥ 6,5:1.
- Odak = hover (aynı görünüm); klavye odağı kartta halkasız (`ring:false`) çünkü kart kendi çerçevesini çizer.
- Sarsıntı/hareket kapalı: kart yükselme 4 px sabit kalır (animasyonsuz), ayrıntı yüzü zaten anlık.

### 3.13 Yeni etiketler (nötr sistem dili; Pınar kontrol eder)

`ŞU AN → SONRA`, `TADİL · DAL A/B`, `<SİLAH> · TADİL ONAYI` (mevcut), `KİLİTLİ · TADİL DAL B`, `ORTAK PROJE`, `DANIŞMAN` (mevcut kavram), `TOPLU TERFİ ×n`, `AYRINTI`, `BUNU SEÇ`, `Geri`, `Basılı tut: ayrıntı`, nadirlik adları (`STANDART/NADİR/DESTANSI/EFSANE`, yalnız ayrıntıda), tür etiketleri (`SİLAH · SV 3→4`, `YENİ SİLAH`, `GÜÇLENDİRME · YENİ`, `ÖZEL · SV 1/3`, `TADİL`, `EVRİM`, `DEPARTMAN`), bonus durumu (`1/2 silah`, `açılır`, `aktif`), `HAZIR`. Hepsi işlev etiketi, espri yok.

## 4. Mock'tan okunacaklar (kare listesi)

`playtests/2026-12-03-faz-cd/`: `contact-sheet.png` (hepsi), ulti: `ulti-sheet`, `ulti-pc-fill/hazir`, `ulti-ph-fill/hazir`; PC 1920×1080: `pc-terfi-normal`, `pc-terfi-tadil` (Cenk senaryosu), `pc-terfi-toplu` (×3 + 4 kart + Ortak Proje + evrim), `pc-terfi-ayrinti`; telefon 402×874@2: `ph-terfi-normal`, `ph-terfi-tadil` (A + kilitli B), `ph-terfi-danisman` (1/2 + Ortak Proje), `ph-terfi-ayrinti` (alt sayfa). Önce kareleri `2026-12-03-layout/before-*-cards.png`.

## 5. Kabul ve denetim

- **Ekran görüntüsü (`?test`, sessiz, `of_mute=1`):** 402×874 `?sa=47,34`, 375×667 `?sa=20,0`, 1920×1080, 1366×768, 1280×800; her birinde normal terfi, Tadil+kilit, 4 kart, Danışman/toplu, ayrıntı; ulti dolu/hazır. Mock ile ±2 px.
- **Birim:** `rarityOf` tablosu; `deptProgress` (have/add/need, tamamlayan kart); `ortakOf` (iki etiket + iki departmandan silah); `deltaRows` işaret/renk (kazanç/bedel); ulti hatırlatma durum makinesi (20/40/60 sn, overlay'de durma, boss ertelemesi, oto-ulti, basınca iptal); `cards(n)` sığma testi (2–4 kart × 5 profil × Büyük yazı).
- **Elle:** 5 sn testi (ikon aynı mı, "İkram" ne, ulti doldu mu); parmak testi: ayrıntı sayfasında bırakınca seçmiyor, toplu terfide yenilenen kartlara kazara dokunuş yok; 60 sn ulti hazır bekleme (3 hatırlatma, 4. yok).
- **Perf:** `game:phone` 10:00 ve 17:00 kalabalığında terfi açılış kare süresi bugünkünden kötü olmayacak (yeni dokular sahne `create`'inde bir kez).
- **Ölçüm (kart):** seçim süresi, ayrıntı açılma oranı, yeniden değerlendirme kullanımı, Ortak Proje teklif/seçim oranı.

## 6. Açık sorular

1. **Gerçek nadirlik** (teklif olasılığı) Bedo'dan gelir mi? Gelmezse K9 türetmesi kalıcı.
2. **Ayrıntı panelini Ayarlar'da kapatmak?** (Ar-Ge açık soru 2): önerim varsayılan açık, kapatma gerekmez (zaten seçmez).
3. Tadil'li 8 silahın **tam ikon varyantı** (A/B) istenirse Hale için ek iş; önerim: rozet + glif yeter.
4. **Kilitli B** hedef metni (`gt('locked')`) ayrıntı sayfasında genişlesin mi? (Pınar.)
5. Ulti basılmayan oyuncuya 3. hatırlatmadan sonra "Ayarlar > Otomatik ulti" önerisi (tek seferlik): önerilir, metin Pınar'ın.

---

# Devir

## Engineer (İbrahim)

Faz B (`layout.ts`) canlıya çıktıktan sonra; her adım ayrı küçük commit, her adımda `npm run check`.

**Faz C (ulti)**
1. `game/src/ui/ulti-ready.ts` + test (yeni, saf): durum makinesi (§2.3) ve hatırlatma sayacı (§2.4): girdi = `pct`, `ready`, `auto`, `overlayOpen`, `bossIntro`, `dt`; çıktı = `visual: 'fill'|'near'|'ready'|'calm'|'remind'` + olaylar `onReady`, `onRemind(k)`.
2. `UIScene.buildUltiButton` (`ubtn`) ve güncelleme döngüsü: halka %1 adımda yeniden çizilir; alev sprite 3 kare + `time.addEvent` 125 ms; kor 400 ms; nabız 3 hazır doku (yeni doku `ulti_pulse_0..2` kodla ya da Hale'nin PNG'si; sahne `create`'inde bir kez); halo tek tween; `Access.shake=false` dalı (§2.4-6). Konum Faz B `layout.hud.ulti` (`ui/ulti-place.ts` sarmalayıcı).
3. `GameScene` `ultiReady` olayı (2940 civarı): `Haptic.medium` + mevcut ding; `remind` olayı: `Haptic.light`. Telefon şerit 4. satır hazır rengi (§2.5), PC `[E]` kapağı ve ad/"HAZIR" etiketi (§2.1).
4. Alev dokuları: Hale gelene kadar `ulti-art.ts` kalıbıyla ASCII haritadan (mock'taki `FL`/`EMB` dizileri) kodla; atlas adı gelince o kullanılır.
5. Test: `ulti-ready.test.ts` (20/40/60 sn, overlay'de durma, boss ertelemesi, oto-ulti, basınca iptal, 4. hatırlatma yok).

**Faz D (terfi)**
1. `game/src/systems/card-model.ts` + test (yeni, saf): `rarityOf`, `deptProgress(card, weapons)`, `ortakOf`, `deltaRows(card)` (`numParts`, `tradeChips`, `modChips` çıktısını `[ad, şu an, sonra, fark, kazanç?]` satırına çevirir; mevcut chip kaynakları korunur), `shortText(card)` (`short` alanı, yoksa ilk cümle).
2. `game/src/ui/choice-card.ts` (yeni): kart yüzü çizimi `UIScene.cardFace` (1968) ve `cardInfo` (2153) içinden çıkar; PC ve telefon şablonu §3.1/§3.2; `cardChips` yerine `deltaRows`. Renk dili: bant = nadirlik, zemin sabit; plaka/rozet/glif (§3.6); departman rozeti (§3.4); `edge` seçili iç çerçeve yerine bugünkü lift + 2 px beyaz dış çerçeve.
3. `game/src/ui/layout.ts` `cards(n)` değerlerini §3.8 tablosuna güncelle (232×300 → 264×308, 92 → 116, aralıklar, eylem satırı, başlık yerleri) ve `layout.test.ts` sığma testini 2–4 kart × tüm profil × Büyük yazı için genişlet. `layout-system.md §5` tablosu bu belgeyle günceldir.
4. `UIScene.showCards` (2318): lejant ve "İkram" etiketi kalkar; eylem satırı PC tek satır + R/S/X tuşları (`ui/keys.ts` kapsamı içinde); `1–N` doğrudan seçer; `I` / hover 500 ms ayrıntı yüzü; telefon uzun basış (`ui/tap-pick.ts`: `SLOP=16` mevcut, `HOLD_MS=350` yeni) → alt sayfa (§3.9) ve "bırakınca seçme yok" testi; Tadil bandı ve kilitli şerit yeni görünüm; giriş animasyonundaki `Back.Out` y-tween'i kalkar (alfa 120 ms).
5. Toplu terfi/Danışman: `g.pickN/pickI` sayaç kutusu + `tag` satırı; yerinde yenileme (`showCards(again)` yolu; **yenilemede** `TapPick` kilidi yeniden, `again` kısayolu `now−1000` yalnız yeniden-değerlendirme/kapsam için).
6. Eski testler: `faz2-card.test.ts` yeni satır biçimine; `layout.test.ts`; `check` yeşil.
7. Önizleme karşılaştırması: mock karelerine ±2 px; kare setini UX'e ver.

## Artist (Hale)

Hepsi 1 px `#15171c` çerçeve, OF!İŞ paleti, tam sayı ölçek; yer tutucular mock'ta.
1. **Ulti alevi ("deadline")**: `ulti_flame_0..2` (6×10 içerik, 3 kare: ortada, sola, sağa titreyen), `ulti_ember_0..1` (4×6). Palet `#ff5d73 / #ff8a3d / #ffd84d`; 125 ms/kare okunur olmalı.
2. **Nabız halkası** `ulti_pulse_0..2` (Ø+8/+16/+24, 2 px `#4fd3ff`; ya da kod çizer: söyle).
3. **Departman piktogramları 7×7** (tek renk): ataş (Kırtasiye), monitör (Dijital), bardak (İkram), düğüm (Ağ), damga (İdari).
4. **Tadil davranış glifleri 9×7**: damla, çift ok (hop), sekme, delme, halka, zincir, nişan, patlama, kart sayısı, iz ömrü, alan (11). Tek renk + koyu zemin üstünde okunur.
5. **Dal rozetleri**: A kare 20×20 ve B daire 20×20 (üç durum: normal, kilitli ghost kesik çizgili, envanter 12×12), kilit 7×7, ORTAK PROJE bağ glifi (iki iç içe kare).
6. **Nadirlik elması** 7×7 dolu/boş (ya da kod; söyle).
7. Opsiyonel: ulti ikonunda "hazır" parlak varyantı (şimdiki ikon koyu zeminde soluk).

## Narrative (Pınar): yalnız anahtar listesi (taslak `approvals/`, repoya girmez)

- `wd.json`: tüm silah id'leri için `short` (lv0 tek cümle etki, ≤ 36 harf; yoksa ilk cümle otomatik): `latte faks legacy hallederiz atas cay postit kase kart kartvizit excel lazer post semaver vipkart altinkv pivot projeksiyon viral sessiz grup lodos kopya avuc gul venti telgraf monolit hallettik dnd herkese poyraz ajans tekders buket` (35).
- `pd.json`: her pasif için `short`; `perks.json`: her persona perk'i için `short` (aynı kural).
- `faz2.json text`: `ortak.<çift>` (iki departmanın sesinden tek satır, ≤ 60 harf): `kirtasiye_idari` (kase), `idari_ag` (kart, vipkart), `kirtasiye_ag` (kartvizit, altinkv), `dijital_ag` (post, viral, grup, herkese), `ikram_ag` (gul, buket).
- Ulti: yeni satır yok; `ulti.json ready` mevcut balonlar kullanılır. (Açık soru 5 onaylanırsa) `hints.json`: `ultiAuto` tek seferlik ipucu.

## Game Designer (Bedo)

K9 türetmesine onay ya da gerçek nadirlik alanı; Faz D kitinde "imza silah değiştirici" kart türünün DESTANSI olması; toplu terfi ×n tavanı (kuyrukta en çok kaç seçim).
