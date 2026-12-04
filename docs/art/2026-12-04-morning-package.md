---
title: Sabah paketi (kapak, ikon, Pınar, normal son: canlı seçim + alternatifler)
owner: artist
status: draft
updated: 2026-12-04
---

# Sabah paketi (kart A1)

**İstek (Cenk, 2026-12-04 gece):** canlıya CEO seçimiyle çıkılır; kapak, ikon, Pınar ana persona ve normal son için
alternatifler ayrı ayrı hazırlanır. Cenk sabah bakar, beğenmezse seçtiği alternatife tek adımda geçilir.

Kareler `2026-12-04-morning-package/`. Üreten betik (ses yok, oyun koduna dokunmaz):
`OUTFITS_DIR=<kıyafet denemeleri> node game/tools/playtests/2026-12-04-morning-package-render.mjs`.
Ara sahne storyboard'larında replik yok; yalnız saat ve kat göstergesi (rakam) var. Metin onaydan sonra eklenir.

## 1. Kapak (boyalı loading)

Hepsi yan yana: `cover-compare.jpg` (telefon 402×874, ×2).

| Kare | Ne | Neden |
|---|---|---|
| `cover-live.jpg` | **Canlı: B2.** Sarı zemin, "OF!İŞ" balonu baskın, küçük SURVIVORS şeridi, slogan, çubuk | Cenk onaylı (2026-12-03). İkonla aynı dil, uygulama simgesine dokunan aynı resmi görür |
| `cover-alt-a.jpg` | A: kurumsal mavi vitrin. Aynı çizim, zemin broşür mavisi | "Manipülatif vitrin" daha kurumsal okunur, ama ikonla bağ kopar; mağazada sarı daha seçilir |
| `cover-alt-b.jpg` | B: yakın plan. Figür büyük, yüz ekranın ortasında, başlık küçük | Yüz ve kulaklık öne çıkar; başlık geri planda kalır |
| `cover-alt-c.jpg` | C: eski B (büyük SURVIVORS şeridi) | Karar kaydı; uluslararası adı öne çıkarmak istenirse |

**Öneri:** canlı (B2) kalsın.
**Geçiş:** A ve B yalnız CSS. Betikteki `COVER['alt-…']` satırı `docs/art/2026-12-03-opening-v3/loading.html` CSS'ine yazılır
(Artist), sonra `node game/tools/sync-boot.mjs` (`game/index.html` #boot ve `game/public/icons/boot-*.webp`; Engineer).
C için `opening-v3-loading-build.mjs`'te `.rib.big` boyu eski değerine (÷ 0,72) döner, sonra aynı sync.

## 2. İkon (boyalı Pınar)

Hepsi ana ekran boylarında (180 / 60 / 40): `icon-compare.png`. Kareler 512 px'e küçültüldü (asıl 1024'ler Cenk'in yerel
`outfits/` klasöründe, repoya alınmadı).

| Kare | Ne | Neden |
|---|---|---|
| `icon-live.png` | **Canlı: B, açık mavi çizgili oversize gömlek** | Cenk kararı (2026-12-03); kanonla, saha sprite'ıyla ve kapakla aynı kıyafet |
| `icon-alt-a.png` | A: pembe bomber + tişört | 40 px'te en canlı; pembe kulaklıkla tek renge kaynar |
| `icon-alt-c.png` | C: krem kolej hırka | Sıcak, sarı zeminde kontrastı düşük |
| `icon-alt-e.png` | E: lila yarım fermuar polar | Ayrışır ama kanondaki gömlekten uzak |

**Öneri:** canlı (B) kalsın; mavi gömlek sarı zeminde en net ayrışan renk ve kanonla tek.
**Geçiş:** `docs/art/2026-12-03-painted-icon/build.mjs` satır 14'te `OUTFIT || 'b'` → `'a' | 'c' | 'e'`; sonra
`node docs/art/2026-12-03-painted-icon/build.mjs` → `npm run game:icons`. Dikkat: kapak figürü de `icon.svg`'den
gelir; tutarlılık için ardından `node game/tools/opening-v3-loading-build.mjs` + `node game/tools/sync-boot.mjs`. Kıyafet
kanonu (`story-bible.md`, kök `CLAUDE.md` §6) ve saha sprite'ı B'ye göre; başka kıyafet seçilirse onlar da değişir.

## 3. Pınar ana persona

Ana persona Pınar (Cenk). Saha sprite 40×34 (×6: idle, walk, attack) + büst 64×72 (×4) aynı sayfada.

| Kare | Ne | Neden |
|---|---|---|
| `persona-alt-a.png`, `persona-alt-a-closeup.png` (×10 önce/sonra) | **Canlı: A, saha gömleği çizgili** (A2, 2026-12-04, CEO kararı). Gömleğin açık mavi piksellerinde her 2. sütun bir ton koyu | Kanon "çizgili gömlek" diyor, sahada çizgi görünmüyordu; ikon ve kapakla bağ güçlenir, siluet değişmez |
| `persona-live.png` | Alternatif (eski canlı): sahada düz gömlek (pembe telefon kulakta, latte, çanta); büstte kulaklık | Çizgisiz, sade; 40 px'te gömlek tek ton okunur |
| `persona-alt-b.png` | B: büstün varsayılan anı yudum (latte ağızda) | Seçim ekranında daha canlı; ama yüz yarı kapanır, ilk izlenimde göz teması kaybolur |

Büstün `phone` / `screen` görünümleri pakete alınmadı: kanon büstte kulaklık der. `persona-live.png` adı paketin
ilk hâlinden kalır; artık canlı olan A'dır. Oyunda önce/sonra: `reviews/2026-12-04-pinar-a-live/`.
**Canlıda:** A. `game/tools/persona-looks.mjs` `DEF.pinar.draw` sonunda gömlek pikselleri (betikteki `striped()` ile
aynı kural) → `npm run game:export`. Atlas farkı yalnız `pinar_*` (26 kare; `pinar_hit_0` beyaz flaş, değişmez).
**Geçiş (eski hâle dönmek):** `DEF.pinar.draw` sonundaki "çizgili gömlek" döngüsünü sil → `npm run game:export`
(Artist). B: `game/src/ui/heroArt.ts` Pınar büst çağrısında varsayılan `sip: true` (Artist; seçim ekranı ve HUD
çağrıları Engineer'la kontrol).

## 4. Normal son

CEO kararı B (Defter). Kareler 160×90 (×4), ara sahne stili (`game/src/art/cutscenes.js` paleti, atlas sprite'ları).
Storyboard şeritleri: `ending-live-strip.png`, `ending-alt-a-strip.png`, `ending-alt-c-strip.png`.

| Seçenek | Kareler | Akış |
|---|---|---|
| **B · Defter (canlı seçim)** | `ending-b-1.png`, `ending-b-2.png`, `ending-b-3.png` + jenerik sonrası `ending-c-3.png` | Cuma 17:55 çay ocağı, Murat tezgâha açık defteri koyar → yakın çekim: son sayfada Pınar'ın kaydı (latte imi), tepsi kenarda, Murat'ın eli kalemi uzatır, Pınar'ın eli (pembe oje) uzanır → Pazartesi 08:55, Pınar tezgâhta deftere yazar, kapıda yeni junior (ters ışık siluet, yeni yaka kartı) → jenerikten sonra asansör göstergesi 25 ↑ |
| A · İmza | `ending-a-1.png`, `ending-a-2.png`, `ending-a-3.png` | 17:55 masaya kadro yazısı gelir → yakın çekim: imza karalaması, yanında çay bardağı izi → Murat tepsiyi Pınar'a uzatır |
| C · Asansör | `ending-c-1.png`, `ending-c-2.png`, `ending-c-3.png` | İç zarftan yeni yaka kartı (altın şerit, mektup yok) → asansör paneli: kart okuyucu yeşil, 24'ün üstündeki düğme ilk kez yanar → gösterge 25 ↑, çelik kapıda Pınar'ın yansıması, lobide ekip loş |

**Öneri:** B. Pınar kalemi alarak seçer; tepsi Pınar'a geçmez (çaycılık ceza gibi okunmaz); yakın çekim (`b-2`) tek karede
okunur. A'nın imzası küçük boyda karalama olarak kalıyor, vuruş görselde zayıf. C görsel olarak en temiz ama kart okutma
açılışı tekrarlıyor.
**Geçiş:** normal son sahnesi henüz oyunda yok; Engineer seçilen seçeneğin karelerini `game/src/art/story-scenes.ts`'e
sahne olarak bağlar (çizim kodu betikte `scene('b-…')` bloklarında, taşınmaya hazır). Alternatife geçmek = aynı işte
`a-*` ya da `c-*` bloklarını bağlamak. Panel metni Narrative + CEO onayından sonra (`docs/production/approvals/`).

## Açık

- Normal son: defter iki hafta boyunca görünür kurulmalı (çay ocağı panosu + defter görseli, ipucu satırları). Pano
  `b-1`'de var; oyun içi çay ocağı sahnesine bağlanması Engineer.
- Persona A seçilirse ikon/kapak değişmez; yalnız atlas yenilenir.
