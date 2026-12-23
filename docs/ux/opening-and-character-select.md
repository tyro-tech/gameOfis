---
title: Açılış ve karakter seçimi
owner: ux-designer
status: approved
updated: 2026-12-23
---

# Açılış ve karakter seçimi: tasarım

> **Güncel akış (2026-12-23):** yükleme (`#boot`, asansör 1 → 24. kat, kapı açılır, en az 5 sn) → plaza lobisinde mod seçimi (`Modes`) → Personel Dosyası (`Title`) → mesai. Açılış parkı ve kapak (`Cover`) Cenk'in isteğiyle kaldırıldı ("park sahnesini sil gerek yok"); Ayarlar'daki "Açılışı yeniden izle" de kalktı. Aşağıda kapak ve park geçen bölümler tarihsel kayıttır.

Cenk, 2026-12-01: "Açılış ve karakter seçimi profesyonel bir mobil oyun gibi olsun. Sarı fonlu Pınar'lı görsel thumbnail ve mağaza görseli olarak güzel; içerideki açılış daha vurucu olsun. Kara, iğneleyici ofis mizahı ilk ekrandan belli olsun." Kapsam: uygulama açılışından **MESAİYE BAŞLA**'ya kadar.

## 1. Bugünkü durum (denetim)

| | İyi | Sorun |
|---|---|---|
| Yükleme (`index.html #boot`) | Sarı fon, latte içen Pınar, "OF!İŞ" uzar: marka görseli | Tek satır "MESAİ BAŞLIYOR…", mizah yok |
| Başlık (`TitleScene`) | Ataşehir 05:40, 24. kat Kartal Yuvası, intro (pencereler yanar, OF! … İŞ çakılır) | Kapak, menü ve karakter listesi aynı ekranda; kapak ekranın üçte biri, ilk izlenim "ayar listesi" |
| Karakter seçimi | Veriden kart: silah, etkiler, Can/Hız, alıntı | Liste (kaydır), küçük saha sprite'ı; 8 kilitli karakter ekranın altında; seçim hissi yok, son seçim hatırlanmıyor |
| Cut-in (`HeroIntroScene`) | 64×72 büstler çok güçlü (oyunun en iyi görseli) | Bu büstler seçimde hiç görünmüyor; oyuncu karakteri ilk kez seçtikten sonra görüyor |

## 2. Araştırma özeti

Kaynaklar: §9.

- **Süre:** iOS'ta yükleme ekranı markalama değil, "anında açılıyor" hissi içindir (Apple HIG). Logo tek ve kısa (1,5–2 sn), her zaman atlanır. Ana kural: ilk dakikada oyunun içinde ol. Tekrar açılışta 3 dokunuş, 10 sn altı.
- **Tür pratiği (Vampire Survivors, Brotato, 20 Minutes Till Dawn, Halls of Torment, Death Must Die, Archero 2):** karakter başına kısa istatistik, başlangıç silahının ikonu ve tek satırlık pasif gösterilir. Tek bir Başla/Onayla düğmesi vardır ve son seçim hatırlanır. Kilitli karakter karede **siluet** olarak kalır, koşulu yazar; içerik olarak görünür ama oynanamaz. Açılma koşulu kısa ve ölçülebilir ("300 düşman", "bir boss").
- **Dikey ekranda carousel (NN/g, Smashing, Baymard, web.dev):** komşu sayfa kenardan %10–15 görünmeli (kaydırma davet eder). 7'den fazla öğede nokta göstergesi anlamını yitirir; küçük resim şeridi ya da "3/10" sayacı kullanılmalı. Kaydırmanın yanında dokunarak da gidilebilmeli (şerit ya da oklar). Başla düğmesi altta, başparmak bölgesinde, sabit durur. Ekran kenarındaki iOS geri jestine çakışmamalı.
- **Kişilik (Brawl Stars, Darkest Dungeon):** karakter rolü ve kişiliği "anında" okunmalı. Seçili karakter ekranın ortasında, büyük durur. Darkest Dungeon'da olduğu gibi tek kuru satır tonu kurar.
- **İlk ekranda mizah (SimCity 2000 "Reticulating splines", Deep Rock, Borderlands):** sahte "sistem" yükleme satırları markanın sesidir. Satırlar dönmeli, okunacak kadar kalmalı, tekrar etmemeli ve oyunun kişiliğine uymalı.

## 3. Akış (ekran ekran)

```
[iOS launch]  →  [Yükleme #boot]  →  [KAPAK]  —dokun→  [PERSONEL DOSYASI (carousel)]  —MESAİYE BAŞLA→  [Cut-in]  →  sabah
 anında           0,5–2 sn            intro 2,5 sn (atlanır)    son seçim hazır                         1,3–2,6 sn
                  sistem satırları    "KARTINI OKUT"            kaydır / şeride dokun
```

Tekrar açılışta MESAİYE BAŞLA'ya en hızlı 2 dokunuş (kapak → başla), 4 sn altı. Oyundan dönüşte (`toTitle`) kapak atlanır, doğrudan Personel Dosyası açılır. `?test`'te Boot doğrudan Personel Dosyası'na gider (testler `Title` sahnesini bekler).

### 3.1 Yükleme (HTML `#boot`, değişmez + satır)

Sarı Pınar karesi (mağaza ve ikon görseli) aynen kalır. Altındaki "MESAİ BAŞLIYOR…" yerine **sahte sistem satırları** gelir, 700 ms'de bir değişir ve tekrar etmez: "VPN'e bağlanılıyor…", "Onay zincirine ekleniyor…". Satırlar `data/opening.json` → `boot` içindedir. `main.ts` bunları modül yüklenir yüklenmez döndürmeye başlar.

### 3.2 Kapak (yeni `CoverScene`, ~2,5 sn intro + bekleme)

Tam ekran, tek iş: atmosfer ve "dokun".

- **Gök (üst %35):** logo "OF!İŞ" (çakılma animasyonu bugünkü gibi), slogan "Beyaz yaka paça hayatta kal.", yer satırı "ATAŞEHİR · 24. KAT · KARTAL YUVASI". Gök tuvalin üstünde yıldızlar yanıp söner.
- **Kapak resmi (orta):** Ataşehir 05:40, kule, 24. kat. Kahramanlar ve zombiler kaldırımda. Bugünkünden büyük durur; ekranın ortasını kaplar.
- **Kaldırımın altı (alt %30), plaza lobisi:** pixel **turnike + kart okuyucu** (kırmızı LED). Altında nabız gibi atan komut **"KARTINI OKUT"** ve küçük harfle "dokun, mesai başlasın".
- **Duyuru bandı:** en altta plaza LED panosu gibi akan "İK / BİNA YÖNETİMİ DUYURULARI": "Bina yönetimi: 24. kat asansörü bakımda. Moral de." Satırlar `opening.json` → `ticker` içindedir, her açılışta karışık sırayla gelir.
- **Dokunuş:** okuyucu yeşile döner ("bip" efekti + hafif titreşim). Turnike kolu açılır, 24. kat tabelası bir kez parlar. Ekran 350 ms'de kararıp Personel Dosyası'na geçer. Intro sırasında gelen ilk dokunuş yalnız intro'yu bitirir, geçiş yapmaz. Atlayan dokunuş alttaki şeylere geçmez.
- **Köşeler:** sağ üstte ses aç/kapa ikonu (müzik kapaktan başlar). Hafta/gün bilgisi kapakta yok, Personel Dosyası'nın üst şeridinde.

### 3.3 Personel Dosyası (yeniden yazılan `TitleScene`)

Bir İK dosyası gibi, ama oyun kartı enerjisiyle. Yukarıdan aşağı:

1. **Üst şerit:** küçük "OF!İŞ" logosu | "Hafta 1 · Pzt · ₺0" | "PERSONEL DOSYASI 3/10" sayacı.
2. **Sahne (carousel), ekranın ~%45'i:**
   - Her persona bir sayfa. Sayfanın arka planı karakterin **kendi sabah yolu ara sahnesi**dir (160×90, `commuteScenes`; Cenk'in önerisi): Pınar plaza otobüsünde, Mahmut dolmuşta, İbrahim serviste, Serkan metrobüste, Hüseyin E-5'te şirket arabasında. Sahne canlıdır (yalnız ortadaki sayfa çizilir). Köşesinde ara sahne künyesi yazar: "07:05 · PLAZA OTOBÜSÜ".
   - Önde **cut-in büstü** (64×72, `heroArt`, tam sayı ölçek) durur. Kafası sahne çerçevesinin üstünden taşar; bu, kartı "çıkartma" gibi gösterir. Sayfa ortaya gelince büst kısa bir zıplamayla girer ("merhaba" anı) ve hafif titreşim olur.
   - Komşu sayfalar iki kenardan ~%10 görünür ve kararır. Ölçek değişmez; pixel art tam sayıda kalır.
3. **İsim plakası** (karakter renginde şerit): LAKAP büyük pixel yazıyla, altında "yeni mezun · 23".
4. **Alıntı balonu:** personanın onaylı `q` satırı ("Bu toplantı neden mail değil?"). Mizah burada, her sayfada.
5. **Künye satırı:** silah ikonu + adı, yeşil etki etiketleri, Can/Hız çubukları. Kilitli karakterde bunların yerine 🔒 koşul + ilerleme çubuğu gelir ("2/3 mesai").
6. **Kadro şeridi:** 10 küçük yüz (büstten kırpılır, 32 px). Kilitliler siluettir, seçili olanın çerçevesi sarıdır. Dokunan o sayfaya gider (kaydırmayan oyuncu için).
7. **MESAİYE BAŞLA** (sarı), altında Kısa/Tam seçici, en altta Özlük | Sicil | Ayarlar (bugünkü gibi).

**Jest ve etkileşim**
- **Sürükle:** sahnede ya da altındaki bilgi bloğunda; sayfa parmağı 1:1 takip eder. Bırakınca ya bir sonraki sayfaya ya da yerine oturur (220 ms, `Cubic.Out`). Eşik: sayfanın %18'i ya da hızlı fiske (>0,35 px/ms). Uçlarda lastik etkisi vardır (×0,35).
- **Dokunma:** kenardan görünen komşuya dokununca o sayfaya geçilir. Şeride dokununca doğrudan o sayfaya atlanır. PC'de ←/→ ve Enter çalışır.
- **iOS kenar jesti:** sahne bölgesi ekran kenarından 12 px içeride başlar.
- **Son seçim** hatırlanır (`of_persona`); açılışta o sayfa ortadadır.

**Kilitli karakter.** Sayfa görünür, mizah satırı da görünür (merak uyandırır). Büst **siyah siluet** olur, kenarında karakter renginde ince ışık kalır. Sahne karartılır. Fotoğrafın üstüne eğik kırmızı damga basılır: "İK ONAYI BEKLENİYOR". Düğme gri ve "🔒 İK ONAYI BEKLENİYOR" yazar; dokununca sallanır ve koşul satırı yanıp söner.

**Açılma töreni.** Yeni açılan persona varsa geçişten sonra carousel o sayfaya kayar. Siluet 600 ms'de renge döner. Yeşil "İK ONAYLADI" damgası çakılır, ardından "lvl" efekti ve orta titreşim gelir. Tören bir kez oynar (`seenUnlock`).

**Başlat.** MESAİYE BAŞLA'da büst bir kez daha zıplar, ekran karakter renginde parlayıp söner ve bugünkü kahraman cut-in'i (`HeroIntroScene`) başlar. Seçim ekranında büst zaten tanıtıldığı için cut-in kısa sürümüyle (1,3 sn) oynar. Uzun sürüm yalnız personanın ilk mesaisinde çıkar (bugünkü gibi).

## 4. Mizah dozu

- Hedef **kurum** (İK, bina yönetimi, onay zinciri, BT, yemekhane), kimlik değil. Marka ve gerçek kişi yok.
- Ses: resmî duyuru dili + gündelik kuru vuruş. Vurucu kelime sonda olur, nokta kullanılır, ünlem kullanılmaz.
- Doz: kapakta bir bant, seçimde personanın kendi cümlesi, yüklemede sistem satırları. Arayüz düğmeleri ciddi kalır (okunurluk). Şaka yalnız damgada ve kilitli düğmededir.
- Yeni satırlar **Cenk onayına** gider: `docs/production/approvals/2026-12-01-opening-lines.md`. Satırlar yalnızca `data/opening.json`'da durur ve tek dosyadan değişir.

## 5. Ses (testte asla)

- Müzik (`mus_title`) kapakta ilk dokunuştan sonra başlar (iOS kuralı) ve seçimde devam eder.
- Efektler: kart okuyucu "bip" (`pick`), sayfa geçişi (`swing`, kısık), damga (`boom`), başlat (`lvl`).
- `?test` / `?silent` modlarında `Audio.silent` geçerlidir. Chromium `--mute-audio` ile açılır, tarayıcıda önce `of_mute=1` yazılır. Yeni ses dosyası yoktur, var olan efekt adları kullanılır.

## 6. Performans (iPhone dikey)

- Bütün pixel art tam sayı **cihaz pikseli** ölçeğinde çizilir (DPR 3'te K=6, 9…); `image-rendering: pixelated` açıktır. Komşu sayfalar ölçeklenmez, yalnız alfa değişir.
- 10 sayfanın her birinin kendi `CanvasTexture`'ı (160×90) vardır ama yalnız ortadaki sayfa yeniden çizilir (~15 fps). Diğerleri tek kare olarak kalır. Büstler bir kez üretilir ve önbelleğe alınır.
- Bulanıklık (`backdrop-filter`) yok. Kaydırma sırasında yalnızca bir kapsayıcının x'i değişir.
- Kapak dokusu yalnızca değişince yeniden çizilir (bugünkü gibi). Yıldızlar ayrı küçük dikdörtgenlerdir.

## 7. Uygulama planı (küçük commit'ler)

1. `docs/ux/opening-and-character-select.md` + `data/opening.json` + onay dosyası.
2. Yükleme satırları (`main.ts` + `index.html`).
3. `CoverScene`: kapak, turnike/okuyucu (pixelkit), duyuru bandı, dokun geçişi; Boot → Cover (`?test` → Title).
4. `ui/carousel.ts` (saf sayfa matematiği birim testli: eşik, hız, lastik) + `TitleScene` yeniden yazımı: sahne + büst + plaka + balon + künye + şerit + düğmeler. Kilitli hal, açılma töreni, `of_persona`.
5. Cut-in: değişiklik gerekmedi (ilk mesaide uzun, sonra kısa sürüm zaten böyle).
6. `game/CLAUDE.md` mimari notu, `npm run check`, iPhone 15 Pro + SE ekran görüntüleri.

## 8. Tanıtım videosu (Remotion, `promo/`)

Yapıldı (2026-12-01): 30 sn, 1080×1920 dikey, 30 fps (App Store önizlemesi 15–30 sn sınırına, Reels/Shorts'a uyar).
Bütün çizimler oyunun kendi canvas kodundan gelir; görsel ile oyun birebir aynıdır. Kesmeler başlık müziğinin vuruş
ızgarasındadır: parça 11,34 sn'lik döngü, 84,66 BPM, vuruş 21,26 kare.

| Süre | Sahne | Kaynak |
|---|---|---|
| 0–3 sn | 05:40, Pınar'ın odası, alarm, prologun ilk satırı (daktilo) | `storyScenes.home`, `morning.json` |
| 3–7 sn | Ataşehir: pencereler yanar, OF! … İŞ çakılır, kart okutulur → beyaz parlama | `keyart.ts`, `turnstile.ts` |
| 7–13 sn | 4 kahraman cut-in'i (her biri başka gün), motto balonu | `heroArt.ts`, `persona.json` |
| 13–14 sn | +6 kilitli siluet, "İK ONAYI BEKLENİYOR" damgası | `heroArt.ts` |
| 14–20 sn | Oynanış: reply-all fırtınası, terfi kartları, onay zinciri | `tools/capture.mjs` |
| 20–26 sn | Genel Müdür gelişi (oyun içi giriş kartı) + dövüş | `tools/capture.mjs` |
| 26–30 sn | Kapanış: logo, slogan, "Tarayıcıda oyna" + adres | `keyart.ts` |

Oynanış kesitleri kare kare yakalanır. Phaser döngüsü uyutulur ve her video karesinde `game.step(t, 33,3 ms)`
çağrılır; simülasyon, tween ve arayüz tam 1/30 sn ilerler. Kayıt deterministiktir ve kare kayması olmaz.
Yeni metin yoktur: bütün yazılar oyunun onaylı metinleridir. Ses ve müzik oyunun CC0 dosyalarıdır.

## 9. Kaynaklar

- Apple HIG, Launching: https://developer.apple.com/design/human-interface-guidelines/launching
- Apple HIG, Onboarding: https://developer.apple.com/design/human-interface-guidelines/onboarding
- Apple HIG, Loading: https://developer.apple.com/design/human-interface-guidelines/loading
- Unity, Splash Screen: https://docs.unity3d.com/Manual/class-PlayerSettingsSplashScreen.html
- Game Developer, "Splash screens are wrong": https://www.gamedeveloper.com/design/splash-screens-are-wrong
- Game Developer, loading screen kuralları: https://gamedeveloper.com/design/game-design-rules-loading-screens
- PocketGamer.biz, FTUE: https://www.pocketgamer.biz/first-impressions-count-creating-the-ultimate-first-time-user-experience
- Vampire Survivors karakterleri: https://vampire.survivors.wiki/w/Characters
- Brotato karakterleri: https://brotato.wiki.spellsandguns.com/Characters
- 20 Minutes Till Dawn: https://20minutestilldawn.wiki.gg/wiki/Characters
- Halls of Torment açılmalar: https://primagames.com/tips/how-to-unlock-all-characters-in-halls-of-torment
- Death Must Die açılmalar: https://www.pcinvasion.com/how-to-unlock-all-characters-in-death-must-die/
- Archero 2 rehberi: https://www.pocketgamer.com/archero-2/guide/
- NN/g, mobil carousel: https://www.nngroup.com/articles/mobile-carousels/
- Smashing, carousel UX: https://smashingmagazine.com/2022/04/designing-better-carousel-ux
- Baymard, sayfa göstergesi: https://baymard.com/blog/page-control-ui
- web.dev, carousel: https://web.dev/articles/carousel-best-practices
- Brawl Stars yaratıcı ilkeler: https://www.pocketgamer.biz/5-creative-pillars-for-designing-brawlers-in-supercells-brawl-stars
- Darkest Dungeon anlatıcı: https://techraptor.net/gaming/features/darkest-dungeon-narrator
- "Reticulating splines": https://sims.fandom.com/wiki/Reticulating_splines
