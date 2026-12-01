---
title: Grafik yol haritası
owner: artist
status: living
updated: 2026-12-01
---

# OF!İŞ: Grafik Yol Haritası (premium pixel art, düşük bütçe)

> Tarih: 2026-11-30 · Kaynak: web araştırması (60 kaynak, sonda), repo incelemesi.
> Hedef (Cenk): "grafik, font, texture, model ve karakter çiziminde premium, zevkli, gamer friendly".
> Referanslar: Katana Zero (ışık/renk), Hotline Miami (afiş), Papers, Please (tema + tanıtım), Dead Cells (his/kalite), Vampire Survivors / Balatro / Brotato / Halls of Torment (tür).

## 0. Özet: ne yapacağız

1. **Tek palet: OF!İŞ paleti** (`game/src/art/palette.json`): kendi atlasımızdan çıkarılan 48 renk + 22 sabit vurgu (arayüz, karakter, boss renkleri). Satın alınan/indirilen her paket ve AI taslağı `npm run game:palette -- giriş.png çıkış.png` ile bu palete indirilir. _(Resurrect 64 denendi: açık bej/haki tonu olmadığı için Mahmut'un gömleği ve Pınar'ın kabanı ten rengine döndü; vazgeçildi.)_
2. **Tek ışık ve renk katmanı (Katana Zero yöntemi):** sahne tint'i (sabah serinliği, floresan öğle, 17:00 sonrası turuncu), additive ışık sprite'ları ve vignette overlay. Farklı kaynaklardan gelen sanatı birbirine bağlar.
3. **Emoji yerine 16×16 pixel ikon:** Raven "Modern Office" ikon paketi ($2–3, Resurrect 64 ile çizilmiş) ve eksikleri `pixelkit.ts` ile tamamlanır.
4. **9-slice pixel paneller:** Kenney Pixel UI (CC0) paletimize boyanır. Kartlar, menüler, mola ve Sicil aynı çerçeve dilini kullanır.
5. **Juice:** Balatro tarzı sayan rakamlar, kart eğilme/zıplama, kamera geri tepmesi, partikül. Hit-stop zaten var.
6. **İnsan sanatçı yalnız en yüksek getirili işe:** App Store ikonu, mağaza kapsülü/key art (Hotline Miami gibi tek güçlü illüstrasyon), istenirse 4 ana kahramanın spritesheet'i.
7. **AI yalnız taslak ve prop varyasyonu için** (Retro Diffusion, palet kilitli), elle temizlenir; ana karakterlerde kullanılmaz.

Tahmini maliyet:

| Seviye | İçerik | Maliyet |
|---|---|---|
| Sıfır | Kenney + CC0 efektler + Pixelorama | $0 |
| Yalın | Paketler + Aseprite + Retro Diffusion kredisi | ≈ $35 |
| Sanatçılı | Yalın + kapsül/ikon + 4 kahraman | ≈ $700–1.100 |

---

## 1. Referans oyunlardan alınacaklar

| Oyun | Ne yapıyor | Biz nasıl uyarlarız |
|---|---|---|
| **Katana Zero** | Pixel art + güçlü ışık + aşırı efekt. Uyumsuz asset'leri neon ışıkla bağladı. Pause menüsü VHS. | Sahne tint'i + ışık sprite'ları. Mola ekranı "toplantı kaydı" VHS görünümü (kayıt ●, zaman damgası, tarama çizgisi). |
| **Hotline Miami** | Kapak pixel değil: tek, güçlü, dönemsel bir illüstrasyon. | Kapsül/key art için tek bir illüstrasyon: Kartal Yuvası plazası gece, 4 kahraman, ekranlarda zombi çalışanlar. Pixel olmak zorunda değil. |
| **Papers, Please** | Sınırlı palet, eşyalarda ~3 ton. Kasvetli zemin, renk yalnız vurgu. Bürokrasi teması. | Ofis zemini düşük doygunluk. Renk yalnız prim, tehlike, boss ve evrime. Damga/evrak dili (Sicil'de var) bütün UI'a yayılır. |
| **Dead Cells** | Hit feedback'te dövüş oyunu dili: partikül, donma, yavaşlatma. "Önce kilit poz." | Hit-stop ve slow-mo var. Eksik: vuruş partikülleri, kamera geri tepmesi, ölüm kalıcılığı (kâğıt yığını, kahve lekesi). |
| **Balatro** | Ücretsiz pixel font, zıplayan yazı, sayarak artan rakamlar, tutarlı CRT dokusu. | Tutanak ve mesai sonu karnesinde rakamlar sayarak artar. Kart seçiminde eğilme ve zıplama. Tek ekran dokusu (hafif tarama çizgisi overlay'i, isteğe bağlı). |
| **Vampire Survivors** | Hazır paketle başladı (~£1.100), sonra stile kilitlendi, artist bulmakta zorlandı. | Ana karakterler bizim kalır (kodla çiziliyor, iyi). Paketler yalnız dekor, UI ve efekt için. |
| **Vlambeer "Art of Screenshake"** | Hit pause, knockback, kamera geri tepmesi, namlu ışığı, kalıcılık. | Silah ateşlerken 1–2 px kamera geri tepmesi. Faks halkasında ışık parlaması. Düşen ticket'lar kısa süre yerde kalır. |

## 2. Görsel kurallar (sanat yönergesi)

- **Palet:** OF!İŞ paleti (`src/art/palette.json`, araç `tools/palette.mjs`; `--make` atlastan yeniden çıkarır). Referans olarak bakılan: [Resurrect 64](https://lospec.com/palette-list/resurrect-64).
  - En koyu rengi `#2e222f`, şimdiki zemine (`#29233a`) yakın.
  - Outline `#15171c` palet dışı tek istisna olarak kalır.
  - Daha sıkı bir alternatif: Endesga 32.
- **Ölçek:**
  - İnsan sprite'ı 40×34 kalır. Dekor 16 px tabanlı, **1× doğal boyutta** kullanılır.
  - Satın alınan paketlerin 32/48 px sürümleri **kullanılmaz**. Karışık piksel yoğunluğu ucuz görünümün bir numaralı sebebi.
- **Işık:** tek yön (sol üst). Gölge rengi paletteki mor-lacivertler. Asla saf siyah.
- **Renk kodu:**

  | Renk | Anlam |
  |---|---|
  | Sarı | Silah / terfi |
  | Mavi | Pasif |
  | Pembe | Karaktere özel |
  | Turuncu | Evrim |
  | Kırmızı | Tehlike / boss |
  | Yeşil | Para / can |

  Bu kod HUD, kart, ikon ve efektlerde aynı kalır.
- **Okunurluk (mobil):**
  - Kahramana 1 px açık persona rengi dış çizgi.
  - Düşman silüetleri rollere göre ayrışır.
  - Boss her zaman renkli halka + ekran dışı ok.

## 3. Fontlar

| Kullanım | Font | Lisans | Türkçe |
|---|---|---|---|
| Başlık, HUD harfleri | Pixelify Sans | OFL | ✅ doğrulandı (latin + latin-ext birlikte) |
| Rakamlar | Tiny5 ("OF Rakam", 2026-11-30) | OFL | ✅ rakamlar |
| Gövde metni | Rubik | OFL | ✅ |

- **Sonraki adım:** HUD sayıları ve hasar rakamları için sabit boyutlu **BitmapText** üret (Phaser'da pixel metnin en keskin yolu, web fontundan da hızlı).
- **Kaçınılacak tuzaklar:**
  - **Zpix:** ticari kullanım için $1.000.
  - **Silver:** CC-BY, $100.000 üzeri bütçede ayrı lisans.
  - **m6x11:** atıf zorunlu, Türkçe doğrulanmadı.

## 4. Paketler (satın alma listesi)

| # | Paket | Fiyat | Lisans | Ne için |
|---|---|---|---|---|
| 1 | [Kenney Pixel UI](https://www.kenney.nl/assets/pixel-ui-pack) | Ücretsiz | CC0 | 9-slice panel, buton, çerçeve |
| 2 | [Raven Modern Office ikonları](https://clockworkraven.itch.io/raven-fantasy-pixel-art-rpg-icons-modern-office) | $2–3 | Ticari ✅, atıf gerekmez | Emoji yerine 16×16 ikon (Resurrect 64 ile çizilmiş) |
| 3 | [LimeZu Modern Office](https://limezu.itch.io/modernoffice) | $2,5–5 | Ticari ✅, **credit zorunlu** | Ofis mobilyası, dekor (yalnız 16 px) |
| 4 | [LimeZu Modern Interiors](https://limezu.itch.io/moderninteriors) | $1,5+ | Ticari ✅, **credit zorunlu** (ücretsiz demo ticari değil) | Ev (prolog), çay ocağı, metrobüs içi |
| 5 | [Office UI Elements](https://thestarvingartificer.itch.io/office-ui-elements) | $2 | Ticari ✅ | Evrak, klasör, damga UI parçaları |
| 6 | [Free Pixel Effects](https://store.godotengine.org/asset/cs5475/free-pixel-effects/) | Ücretsiz | CC0 | Vuruş kıvılcımı, patlama (önce kalitesine bak) |

- **Önerilmeyen paket:** "Mega Office Pack". Lisansında "AI içerikte kullanım yasak" maddesi var ve bizim oyunda AI Ajan Bedo var; madde muğlak.
- **Public repo uyarısı:** Paketlerin çoğu "tek başına dağıtım yasak" diyor. Repo public olduğu için ham PNG'ler **repoya girmez**:
  - Ham dosyalar repo dışında (ör. `~/OFIS-assets/`) tutulur.
  - Yalnız quantize edilmiş ve atlas'a gömülmüş hali commit'lenir.
  - Credit'ler "Künye" ekranına ve `THIRD_PARTY_NOTICES.md`'ye yazılır.

## 5. Araçlar ve iş akışı

- **Çizim:** Aseprite ($19,99; kaynaktan derleyip kişisel kullanmak serbest) ya da ücretsiz Pixelorama (MIT).
- **Palet uyumu:** `npm run game:palette -- giriş.png çıkış.png` (`game/tools/palette.mjs`). Paket PNG'sini OF!İŞ paletine indirir (outline `#15171c` korunur); ölçek elle 1× tutulur.
- **AI:** [Retro Diffusion](https://retrodiffusion.ai/) (görsel başına $0,05–0,18, palet kilidi, çıktı sizin).
  - Yalnız prop ve varyasyon taslağı için; elle temizlenir.
  - Steam, oyuncunun gördüğü AI içeriğinin beyan edilmesini istiyor. Apple'da ayrı bir beyan maddesi bulunamadı.
  - Ana karakter ve key art'ta kullanılmaz (oyuncu algısı riski).
- **Claude / MCP:** [diivi/aseprite-mcp](https://github.com/diivi/aseprite-mcp) (MIT, ~1,1k yıldız) en olgunu, ama keyfi Lua çalıştırabiliyor; kurmadan önce kodu okunmalı. Şu an gerek yok, kodla çizim hattımız çalışıyor.
- **Freelance:** büst ~$20; spritesheet $15 + kare başına ~$5 (küçük örneklem). Kahraman başına ~$130.

## 6. Phaser tarafı

| Teknik | Durum | Plan |
|---|---|---|
| `pixelArt` + `roundPixels` | ✅ açık | — |
| NineSlice paneller | ❌ | Kenney panelleri, trim kapalı atlas (NineSlice trimmed frame desteklemiyor) |
| BitmapText | ❌ | HUD ve hasar sayıları |
| Sahne tint'i + ışık sprite'ları | ❌ | Saat dilimine göre tint, masa lambası / monitör ışığı (additive) |
| Vignette / CRT | ❌ | Önceden çizilmiş overlay PNG (FX shader değil; mobilde ucuz) |
| FX glow/bloom | ❌ | Yalnız boss ve evrim anında, kısa süre. Tam ekran bloom yok (iPhone kare bütçesi). |
| Normal-map ışık (Light2D) | — | **Yapılmayacak:** kodla çizilen sprite'larda maliyetli; tint + ışık sprite'ı yeterli |
| Partikül | kısmen | Vuruş kıvılcımı, kâğıt uçuşması, kahve damlası |

## 7. Mağaza, afiş ve trailer

- **Kapsül/key art:** bütçenin en verimli harcanacağı yer (Zukowski). Hotline Miami gibi tek güçlü illüstrasyon.
  - Küçük boyutta okunmalı: 231 px altında detay gürültüye dönüşür.
  - Pixel sürümü yalnız oyun içinde ve küçük ikonlarda.
- **Trailer (Derek Lieu kuralları):**
  - İlk 10–15 saniyede kanca; başta logo yok; uzun oynanış klipleri; sese önce karar ver.
  - Ücretsiz yol: oyun içinden 30 fps kayıt (test modu, sesli kayıt yalnız montajda).
  - Kurgu: 05:40 alarm → metrobüs → turnike → ilk boss girişi ve slow-mo → kalabalık → evrim → 18:00.
  - Papers, Please tonu: kuru metin kartları ("Mesai 09:00'da başlar. Sen 08:59'da öldün.").
- **App Store ikonu:** şimdiki Pınar büstü + "OF!" balonu iyi bir başlangıç. Sanatçı versiyonu kapsülle birlikte yaptırılır.

## 8. Uygulama sırası

| Faz | İş | Kim | Maliyet |
|---|---|---|---|
| G1 ✅ | OF!İŞ paleti + palete indirme aracı (`game:palette`); ölümde piksel dağılması (`systems/shatter.ts`) | kod | $0 |
| G2 ✅ | 16×16 ikon seti kodla (`ui/icons.ts`, 39 çizim + 16 evrim), emoji kaldırıldı; özel kartta karakter portresi | kod | $0 |
| G3 ✅ | Kodla 9-slice pixel çerçeveler (`ui/frames.ts`): düğmeler, mola/tutanak kâğıdı, dükkân; basma hissi. (VHS mola sonraya) | kod | $0 |
| G4 ✅ | Saat tonu + vignette, monitör ışıkları (additive), sayan rakamlar, piksel dağılan ölüm, VHS "toplantı kaydı" mola. Kamera geri tepmesi bilinçli olarak yok (otomatik ateşte baş döndürür) | kod | $0 |
| G5 | Dekor: LimeZu ofis mobilyası (16 px, quantize), credit ekranı | kod + $7 | $7 |
| G6 | BitmapText HUD | kod | $0 |
| G7 | Kapsül/key art + App Store ikonu | sanatçı | $150–500 |
| G8 | (İsteğe bağlı) 4 kahraman spritesheet'i | sanatçı | ~$520 |

## 9. Riskler

- **Lisans:** LimeZu'da credit zorunlu ve ücretsiz demo ticari değil. Public repoya ham paket koymak yasak.
- **Marka (Apple 5.2.1):** `polish-pass.md`'deki LinkedIn "in" logolu kart ve WhatsApp'ı andıran yeşil balon değişmeli. Adlar 2026-11-30'da değişti; çizimler hâlâ duruyor.
- **AI:** Steam beyan istiyor; oyuncu algısı riski var. Ana karakterde kullanılmaz.
- **Stil uyumsuzluğu:** tek palet, tek outline, 1× ölçek ve sahne tint'i şart.

## Kaynaklar

Vampire Survivors: wikiwand.com/en/articles/Vampire_Survivors, pcgamer.com (Castlevania sprites) · Balatro: fontsinuse.com/uses/65816, managore.itch.io/m6x11, blakecrosley.com/guides/design/balatro · Dead Cells: gamedeveloper.com (Sébastien Bénard), 80.lv/articles/interview-with-the-developers-of-dead-cells · Katana Zero: gamesbeat.com, mcvuk.com/business-news/askiisoft-katana-zero · Hotline Miami: kotaku.com (cover artist) · Papers, Please: dukope.com/devlogs/papers-please/tig-00, exhibitions.cooperhewitt.org · Halls of Torment: godotengine.org/showcase/halls-of-torment · Vlambeer: gamedeveloper.com (better action games), dkliao.itch.io (screenshake) · Paketler: kenney.nl, limezu.itch.io, clockworkraven.itch.io, thestarvingartificer.itch.io, store.godotengine.org/asset/cs5475, craftpix.net/file-licenses · Fontlar: managore.itch.io/m5x7, datagoblin.itch.io/monogram, github.com/rektdeckard/departure-mono, github.com/TakWolf, github.com/SolidZORO/zpix-pixel-font, poppyworks.itch.io/silver · Araçlar: aseprite.org/faq, github.com/orama-interactive/pixelorama, retrodiffusion.ai, pixellab.ai, github.com/diivi/aseprite-mcp, github.com/willibrandon/pixel-mcp · Phaser: docs.phaser.io (nineslice, fx, light), developer.arm.com (mobile post-processing) · Mağaza: howtomarketagame.com, gamedeveloper.com (trailer <$100), lospec.com/palette-list/resurrect-64 · Apple: developer.apple.com/app-store/review/guidelines · Steam AI: pcgamer.com (AI disclosure).
