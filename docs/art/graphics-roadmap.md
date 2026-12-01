---
title: Grafik yol haritası v2
owner: artist
status: draft
updated: 2026-12-01
---

# OF!İŞ: Grafik Yol Haritası v2

> v1: 2026-11-30 (web araştırması, 60 kaynak). v2: 2026-12-01, kod taraması (`game/src`) + Ar-Ge raporu
> `docs/design/research/2026-12-01-feel-and-presentation.md` (§3 font tablosu, §4 bulgular) + canlıda ölçüm.
> Hedef (Cenk): premium, zevkli, gamer friendly pixel art; düşük bütçe; iPhone'da akıcı.

**Değişmeyen kararlar (v1'den):**
- **Tek palet:** OF!İŞ paleti `game/src/art/palette.json` (atlastan 48 renk + 22 sabit vurgu). Her paket ve AI taslağı `npm run game:palette -- giriş.png çıkış.png` ile buna indirilir. Outline `#15171c` palet dışı tek istisna.
- **Resurrect 64 reddedildi:** açık bej/haki tonu yok; Mahmut'un gömleği ve Pınar'ın kabanı ten rengine döndü.
- **Ölçek:** insan 40×34, dekor 16 px tabanlı ve 1×; paketlerin 32/48 px sürümleri kullanılmaz (karışık piksel yoğunluğu = ucuz görünüm).
- **Işık:** tek yön (sol üst), gölge mor-lacivert, saf siyah yok. Shader yerine doku + tint.
- **Renk kodu:** sarı silah/terfi · mavi pasif · pembe karaktere özel · turuncu evrim · kırmızı tehlike/boss · yeşil para/can.
- **İnsan sanatçı** yalnız kapsül/key art + App Store ikonu (+ isteğe bağlı 4 kahraman). **AI** yalnız prop taslağı, elle temizlenir; ana karakterde yok.
- **Rakip oyunların sanatı kopyalanmaz**; yalnız yöntem alınır. Oyun içinde gerçek marka adı/logosu yok.

## 1. Durum tablosu

Kanıt `game/src/` altına göredir. "Canlı" = https://tyro-tech.github.io/gameOfis/?test üzerinde ölçüldü.

| # | v1 maddesi | Durum | Kanıt |
|---|---|---|---|
| G1 | OF!İŞ paleti + palete indirme aracı | ✅ yapıldı | `art/palette.json`, `../tools/palette.mjs` |
| G1 | Ölümde piksel dağılması | ✅ yapıldı | `systems/shatter.ts` |
| G2 | 18×18 ikon seti, emoji kaldırıldı | ✅ yapıldı | `ui/icons.ts:43` (`ICONS`), `:592` (`ICON_PX = 18`) |
| G3 | 9-slice pixel çerçeveler | ✅ yapıldı | `ui/frames.ts:64` (`frame`) |
| G4 | Saat tonu (sabah mavi, 17:00+ turuncu, boss kırmızı) | ✅ yapıldı | `scenes/UIScene.ts:136` (`mood`), `:1170` (`updateMood`) |
| G4 | Vignette | ✅ yapıldı | `ui/frames.ts:101`, `UIScene.ts:138` |
| G4 | Monitör ışığı (additive) | ✅ yapıldı | `systems/office.ts:178` (`BlendModes.ADD`, kodda tek yer) |
| G4 | Sayan rakamlar | ✅ yapıldı | `UIScene.ts:1425` (`countUp`) |
| G4 | VHS "toplantı kaydı" mola | ✅ yapıldı | `UIScene.ts:1483` |
| Juice | Hit-stop (boss ölümü 140 ms, büyük hasar 50 ms) | ✅ yapıldı | `scenes/GameScene.ts:1128`, `:1202` |
| Juice | Vuruş beyaz parlaması | ✅ yapıldı | `GameScene.ts:1721` (`setTintFill`) |
| Juice | Sarsıntı, Ayarlar'dan kapanır | ✅ yapıldı | `ui/access.ts:22` (`of_shake`), `platform/screen.ts` (`shakeCss`) |
| Juice | Kart girişinde zıplama | ✅ yapıldı | `UIScene.ts:1355` (`Back.Out`) |
| Juice | Kart eğilme/büyüme + "ONAY" damgası | ⏳ kalan | kodda yok |
| Juice | Ölüm kalıcılığı (yerde kalan kâğıt/leke) | ⏳ kalan | kodda yok |
| Juice | Partikül (kâğıt, kahve damlası) | ⏳ kalan | `add.particles` hiç yok; efektler el yapımı |
| Okunurluk | Boss ekran dışı ok + mesafe | ✅ yapıldı | `UIScene.ts:916` |
| Okunurluk | Kahramana persona renginde 1 px dış çizgi | ❓ kalan | kodda bulunamadı; canlıda göz kontrolü **doğrulanmadı** |
| Font | Rakam 5/S, 2/Z (Tiny5 "OF Rakam") | ✅ yapıldı | `main.ts:36` (`RAKAM = 'U+0030-003A'`) |
| Font | ₺ işareti pixel fontta | ❌ kalan | Pixelify'da glif yok; canlıda ölçüldü: ₺ genişliği `monospace` ile aynı → sistem fontuna düşüyor. Metinler: `UIScene.ts:1715`, `:1735` |
| G5 | LimeZu dekor + Künye + `THIRD_PARTY_NOTICES.md` | ⏳ kalan | kodda `LimeZu` yok, dosya yok |
| G6 | BitmapText HUD | ⏳ kalan | kodda `BitmapText` yok |
| FX | Glow (preFX/postFX), boss/evrim anı | ⏳ kalan | kodda `preFX`/`postFX` yok |
| Işık | Silah/efekt ışığı (additive) | ⏳ kalan | yalnız monitörler additive |
| Risk | Marka çizimleri ("in" kartı, yeşil balon) | ◐ kısmen | `icons.ts:370` ikon id'si `linkedin` ama çizim insan + ağ, logo yok; yeşil balon ve ara sahneler **doğrulanmadı** |
| G7 | Kapsül/key art + App Store ikonu (sanatçı) | ⏳ kalan | bütçe kararı |
| G8 | 4 kahraman spritesheet (isteğe bağlı) | ⏳ kalan | bütçe kararı |

**Sayım:** 27 satır · ✅ 15 yapıldı · ◐ 1 kısmen · ⏳/❌/❓ 11 kalan.

## 2. Sıradaki seviye

Sıra: **Yazı 2 → Işık 2 → An 2 → G5 → G7**. Yazı 2 önde çünkü ₺ tek satırlık ve her ekranda görünüyor.

| Faz | Ne | Neden | Kabul ölçütü | Maliyet | Sahibi | Mobil risk |
|---|---|---|---|---|---|---|
| **Yazı 2** | (a) `OF Rakam` aralığına `U+20BA` (+ `+ - %`); (b) HUD ve hasar sayıları için BitmapText (G6); (c) diyalog vurgu işaretleri: kırmızı titrek (≤ 1 px), soluk yavaş, "—" ile kesilme | ₺ şu an piksel değil; BitmapText hem keskin hem web fontundan hızlı; vurgu diyaloğa ritim katar | ₺ HUD/tutanak/dükkânda pixel; önce/sonra ekran görüntüsü; HUD sayıları BitmapText; 3 işaret Narrative örnekleriyle | S (a) · M (b) · S (c) | engineer (kod), artist (BitmapText atlası, glif çizimi) | Düşük; BitmapText metin dokusu yeniden üretimini azaltır |
| **Işık 2** | (a) silah/efekt ışığı: latte sıçraması, faks halkası, sunum lazeri için palete indirilmiş additive doku; (b) slow-mo ve ulti renk dili (tek ton kayması); (c) 18:00 sonrası "ışıklar kapandı" modu (monitör + koridor ışığı, kahraman çevresinde ışık havuzu); (d) boss evre değişiminde kısa renk kayması | Katana Zero yöntemi: ışık farklı kaynaktan sanatı birbirine bağlar. Şu an yalnız monitörler parlıyor | Shader yok; additive sprite ekranda ≤ ~40; iPhone'da `npm run game:phone` ile FPS değişmez; önce/sonra ekran görüntüsü | M | artist (dokular, renk değerleri), engineer (bağlama) | **Orta:** additive katman fill-rate yer → doku havuzu + üst sınır |
| **An 2** | Evrim töreni ve ulti anı: 0,5 sn slow-mo + tek kısa Glow (preFX) + Kenney Particle Pack'ten 2–3 palete indirilmiş parça (kâğıt, kıvılcım, kahve); kart eğilme + "ONAY" damgası; ölüm kalıcılığı (havuzlu, düşük alfa, üst sınırlı leke) | Evrim/terfi şu an fark edilmiyor; partikül ve glow hiç yok | Evrim anı playtestte fark ediliyor; level-up açılışında takılma yok (kök CLAUDE.md §5); **iPhone'da `game:phone` FPS ölçümü kabul şartı** | M | engineer (FX, tween, partikül), artist (parça dokuları, damga) | **Yüksek:** preFX yalnız WebGL, Canvas'ta kapalı; glow yalnız anlık, bloom yok |
| **G5** | LimeZu ofis dekoru (16 px, quantize), Künye ekranı, `THIRD_PARTY_NOTICES.md` | Ofis dekoru zenginleşir; credit lisans gereği zorunlu | Ham PNG repoya girmez; yalnız atlas; Künye'de tüm credit'ler | M + ~$7 | artist (quantize, atlas), engineer (Künye ekranı) | Düşük (atlas tek doku) |
| **G7** | Kapsül/key art + App Store ikonu | Mağazada bütçenin en verimli yeri | 231 px altında okunur; Cenk onayı | $150–500 | sanatçı (dış), artist (yönerge) | — |

Sonra: G8 (isteğe bağlı kahraman spritesheet'i, ~$520).

## 3. Font kararı önerisi

Şart: `ğüşıİöçĞÜŞÖÇ` tam + gerekiyorsa `₺` (Ar-Ge cmap taraması, 2026-12-01). Hepsi OFL 1.1.

| Kullanım | Font | Türkçe / ₺ | Öneri |
|---|---|---|---|
| Başlık, HUD harfleri | Pixelify Sans (mevcut) | tam · ₺ yok | **Kalır**; yalnız 16/24/32 px |
| Rakamlar + **₺** | Tiny5 = "OF Rakam" (mevcut) | tam · ₺ var | **Kalır, aralığa `U+20BA` eklenir** |
| Gövde | Rubik (mevcut) | tam | Kalır |
| VHS mola, Bedo/sistem satırları | VT323 | tam · ₺ var | **Ekle** (Yazı 2 sonrası, isteğe bağlı) |
| Metrobüs tabelası, dar rozet | Handjet | tam · ₺ var | Aday |
| Boss intro kartı | Jersey 10/15 | tam · ₺ yok | Aday (₺ gerekmeyen yerde) |
| — | Silkscreen, DotGothic16, Sixtyfour | ğ ş İ yok | **Kullanma** |
| — | Press Start 2P | tam | Kullanma (geniş, mobilde satır sığmaz) |
| — | Zpix, Silver, m6x11 | — | Kullanma (lisans/atıf, Türkçe doğrulanmadı) |

Karar sorusu Cenk'e: VT323 eklensin mi (yeni ikinci pixel aile = biraz daha yükleme).

## 4. Görsel referanslar ve neden

Yöntem alınır, sanat kopyalanmaz.

| Referans | Neden | Nerede |
|---|---|---|
| Katana Zero | Işıkla farklı kaynaklı sanatı birleştirme; vurgulu diyalog; VHS mola | Işık 2, Yazı 2 (c) |
| Balatro | Arayüz canlılığı, sayan rakamlar, tek doku dili | An 2 (kart eğilme, damga) |
| Papers, Please | Sınırlı palet, renk yalnız vurguda; evrak/damga dili | Genel yönerge, "ONAY" damgası |
| Dead Cells / Vlambeer "Art of Screenshake" | Vuruş dili: donma, partikül, kalıcılık | An 2 |
| Hotline Miami | Kapak = tek güçlü illüstrasyon | Yalnız G7 kapsül/afiş |

**Yapılmayacaklar:** sürekli tam ekran bloom/CRT shader; Normal-map ışık (Light2D); otomatik ateşte kamera geri tepmesi (ulti anında tek sefer olabilir); karışık piksel yoğunluğu.

## 5. Açık sorular (Cenk)

1. "Işıklar kapandı" modu yalnız hikâye anı (akşam twist'i) mi, her günün 18:00 sonrası mı?
2. VT323 ikinci pixel font olarak eklensin mi?
3. G5 için LimeZu (~$7, credit zorunlu) alınsın mı?
4. G7 kapsül/key art için bütçe ($150–500) ve zaman?
5. Ulti olacaksa (Ar-Ge T2) An 2 ultiyi bekleyip birlikte mi yapılsın, evrim töreni önden mi?

## Maliyet seviyeleri (v1'den)

| Seviye | İçerik | Maliyet |
|---|---|---|
| Sıfır | Kenney + CC0 efektler + Pixelorama | $0 |
| Yalın | Paketler + Aseprite + Retro Diffusion kredisi | ≈ $35 |
| Sanatçılı | Yalın + kapsül/ikon + 4 kahraman | ≈ $700–1.100 |

**Lisans kuralı:** paketlerin çoğu tek başına dağıtımı yasaklar; repo public → ham PNG repo dışında (`~/OFIS-assets/`), yalnız quantize edilmiş atlas commit'lenir. "Mega Office Pack" önerilmez (AI içerik maddesi muğlak). Freelance kaba fiyat: büst ~$20, kahraman spritesheet ~$130.

## Kaynakça

Ayrıntılı kaynak listesi ve font cmap taraması: `docs/design/research/2026-12-01-feel-and-presentation.md` §3, §8.
v1 kaynakları (özet): Vampire Survivors (wikiwand, pcgamer) · Balatro (fontsinuse, managore.itch.io/m6x11) · Dead Cells (gamedeveloper, 80.lv) · Katana Zero (gamesbeat, mcvuk) · Hotline Miami (kotaku) · Papers, Please (dukope.com, cooperhewitt) · Vlambeer (gamedeveloper, dkliao.itch.io) · Paketler: kenney.nl (Pixel UI, Particle Pack), limezu.itch.io (Modern Office, Modern Interiors), clockworkraven.itch.io, thestarvingartificer.itch.io, store.godotengine.org/asset/cs5475, craftpix.net/file-licenses · Fontlar: fonts.google.com (Pixelify Sans, Tiny5, VT323, Handjet, Jersey), github.com/rektdeckard/departure-mono, datagoblin.itch.io/monogram, github.com/TakWolf, zpix, poppyworks.itch.io/silver · Araçlar: aseprite.org, pixelorama, retrodiffusion.ai, github.com/diivi/aseprite-mcp · Phaser: docs.phaser.io (nineslice, fx, bitmaptext) · Mağaza: howtomarketagame.com, Derek Lieu (trailer) · Apple 5.2.1 · Steam AI beyanı (pcgamer) · Palet: lospec.com/palette-list/resurrect-64, Endesga 32.
