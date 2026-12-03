---
title: Çizim tarzı uygulama ikonu (Pınar, kıyafet B)
owner: artist
status: approved
updated: 2026-12-03
---

# Çizim tarzı uygulama ikonu

**Karar (Cenk, 2026-12-03):** uygulama ikonu pixel değil, çizim (boyalı) tarzında Ice Latte Pınar. Kıyafet **B: açık mavi
çizgili oversize gömlek**, kulaklık, topuz, elinde ice latte, sağ üstte "OF !" balonu. Pixel Pınar kıyafet güncellemesiyle
aynı yayında çıkar.

**Kapsam:** yalnız ikonlar (PWA, ana ekran, sekme, iOS AppIcon). Açılış (boot) ve kapak pixel kalır (stil kararı: oyun
pixel art); `make-icons.mjs` onların pixel katmanlarını eskisi gibi üretir. iOS açılış görseli (Splash) de pixel kalır.

## Dosyalar (`2026-12-03-painted-icon/`)

| Dosya | Ne |
|---|---|
| `build.mjs` | Kaynak: SVG'yi kodla kurar, Chromium'da 1024 px'e basar. `node docs/art/2026-12-03-painted-icon/build.mjs` |
| `icon.svg` | Üretilen vektör (gömülü görsel yok, saf çizim) |
| `icon-1024.png` | **Ana görsel**: 1024×1024, RGB, alfa yok. Oyunun bütün ikonları bundan türer |
| `home-mock.png` | iPhone ana ekran taklidi (180 / 60 / 40 px) |
| `side-by-side.png` | Eski pixel ikonla yan yana (karar kaydı; `SIDE=1 OLD_ICON=…` ile yeniden üretilir) |
| `outfits/contact-sheet.png` | Kıyafet denemeleri (A–E + krem kapüşonlu); tek tek 1024 px denemeler repoya alınmadı (≈ 9 MB). `SHEET=1` ile yeniden üretilir |

## Oyuna bağlanışı

`npm run game:icons` (`game/tools/make-icons.mjs`) `icon-1024.png`'den üretir:

- `game/public/icons/icon-192.png`, `icon-512.png`: tam ikon, yüksek kaliteli küçültme.
- `maskable-512.png`: ikon %80 ölçekte ortada (güvenli alan), kenar payı ikonun bulanık kopyası.
- `apple-touch-icon.png` (180): iOS "Ana Ekrana Ekle".
- `favicon-32.png`, `favicon-16.png`: yalnız "OF !" balonu (32 px'te yüz seçilmez; eski kararla aynı).
- iOS `AppIcon.appiconset/AppIcon-1024.png`: `icon-1024.png`'nin bayt bayt kopyası (App Store için alfasız 1024).

İkonu değiştirmek: `build.mjs`'i düzenle → çalıştır → `npm run game:icons`.
