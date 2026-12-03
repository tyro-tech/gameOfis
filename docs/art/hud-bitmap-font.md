---
title: HUD BitmapText atlası ve partikül dokuları (R14/R15)
owner: artist
status: living
updated: 2026-12-01
---

# HUD BitmapText atlası ve partikül dokuları

Üretim: `node game/tools/make-hud-assets.mjs` (sessiz Chromium; `PREVIEW=yol.png` ile ×6 önizleme). Elle PNG yok; ikisi de bu betikten yeniden çıkar.

## `of-num` (R14)

- Dosyalar: `game/public/assets/of-num.png` (128×64) + `of-num.xml` (BMFont XML, `info size="8"`, `lineHeight` 11, `base` 8).
- Yükleme: `this.load.bitmapFont('of-num', 'assets/of-num.png', 'assets/of-num.xml')`.
- Kaynak: Tiny5 (@fontsource, OFL) kendi ızgarasında: 8 px = 1 sanat pikseli, büyük harf/rakam 5 px. Dolgu **beyaz** (renk `setTint`), 1 px `#15171c` kontur (8 komşu) glife pişirili. `xadvance` = Tiny5 adımı + 1 (kontur payı).
- Glifler (94): `0-9`, boşluk, `: / % + - − × . , · ₺ ★ ! ? ( ) # ' "`, `A–Z` ve `a–z` (Q W X dahil) + `Ç Ğ İ Ö Ş Ü ç ğ ı ö ş ü`. `★` ve `₺` elle çizildi (Tiny5'te ★ yok, ₺ 5 px'te "t" okunuyordu).
- **Boy (UX R14'ün 10/15/20/30'u):** atlas tek boy, ölçek tam sayı **cihaz pikseli / sanat pikseli** olmalı. Oyun koordinatı cihaz pikseli (`zoom 1/DPR`), bu yüzden:
  `k = Math.max(1, Math.round(S * DPR / 8))`, `bitmapText(x, y, 'of-num', t, 8 * k)` (S = şartnamedeki CSS boyu).
  DPR 3: 10 → k4, 15 → k6, 20 → k8, 30 → k11. DPR 2: 10 → k3 (2,5 yukarı), 15 → k4, 20 → k5, 30 → k8. Kontur = k cihaz px (DPR 3'te 30 boyda ≈ 3,7 CSS px). `setFontSize` ile ara ölçek (k tam sayı değil) yasak: bulanıklaşmaz ama piksel eşitsiz olur.
- Alt hizası: `base` 8 → satır üstünden taban çizgisi 8×k. Web fontundaki konumla ±1 px eşlemesi entegrasyonda (engineer).

## `fx` partikülleri (R15)

- Kaynak çizim: `game/src/ui/particle-art.ts` (`PARTICLES`, `drawParticle`, `particleSheet`). Pişmiş atlas: `game/public/assets/fx.png` + `fx.json` (Phaser hash atlas).
- Yükleme: `this.load.atlas('fx', 'assets/fx.png', 'assets/fx.json')` ya da kodla `particleSheet()` → `textures.addCanvas` (yorumda örnek).
- Kareler: `fx_paper_0..2` (8×8; düz/eğik/kıvrık A4, kontur `#15171c`; rastgele kare + dönme), `fx_spark_0` (8×8 küçük vuruş), `fx_spark_1` (12×12 kritik/boss; ikisi konturlu değil, ADD karışımına uygun), `fx_coffee_0` (8×8 damla), `fx_coffee_1` (8×8 sıçrama). Renkler `game/src/art/palette.json`'dan.
- Kenney kullanılmadı (dış paket yok, SOURCES notu gerekmez). Yerdeki leke ayrı: `systems/debris.ts`.
