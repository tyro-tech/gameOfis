---
title: Platform test matrisi
owner: engineer
status: living
updated: 2026-12-03
---

# Platform test matrisi

Karar: [ADR 0014](../decisions/0014-platform-strategy.md). Düzen kuralları: [ux/layout-system.md](../ux/layout-system.md) §2, §8, §10. Bu tablo yeni hedef, profil ya da servis eklendikçe güncellenir.

## 1. Form faktörü × giriş × çözünürlük

Profil ekran ölçüsünden, girdi modu son kullanılan girdiden seçilir (`ui/layout.ts`); işletim sistemi adı karar vermez. Bütün satırlar `layout.test.ts` tablosunda saf testli; "Kare" sütunu `game/tools/layout-shots.mjs` adıdır.

| Satır | CSS@DPR | Profil · giriş | uiScale · mantıksal | Dünya zoom | Kare | Ne doğrulanır |
| --- | --- | --- | --- | --- | --- | --- |
| iPhone 17 | 402×874@3 `?sa=47,34` | PHONE · touch | 1 · 402×874 | 4 | `phone402` | çentik/home bar, hedef ≥ 44, ulti sol alt |
| iPhone SE | 375×667@2 | PHONE · touch | 1 | 2 | `se375` | 4 kartlı terfi sığıyor |
| iPad dikey | 820×1180@2 | TABLET · touch | 1,5 | 4 | `ipad820` | tek kolon, ulti Ø72 |
| iPad yatay / dokunmatik dizüstü | 1180×820@2 | DESKTOP · touch | — | — | `ipad1180` | tuş ipucu yok, ulti sol alt |
| PC 1366 | 1366×768@1 | DESKTOP · mouse | 2 · 683×384 (kompakt) | 2 | `pc1366` | kümeler çakışmıyor |
| **PC 1080p (referans)** | 1920×1080@1 | DESKTOP · mouse/keyboard | 2 · 960×540 | 3 | `pc1920` | simetri, tuş ipuçları, görüş ≈ 640×360 |
| PC 1440p | 2560×1440@1 | DESKTOP | 3 · 853×480 | 4 | birim | yazı keskin, görüş ≈ 640×360 |
| PC 4K | 3840×2160@1 | DESKTOP | 4 | 6 | birim | bulanık yazı yok |
| MacBook Retina | 1440×900@2 | DESKTOP | 1,5 · 960×600 | 5 | birim | `DPR × s` = 3 tam sayı |
| Ultra geniş | 3440×1440@1 | DESKTOP | 3 | 4 | birim | sahne ortalı, HUD köşede |
| Windows %125 | ör. 1536×864@1,25 | DESKTOP | `n / DPR` | — | birim | kesirli DPR'de tam sayı cihaz pikseli |

Metin çakışma: `layout.test.ts` "bölgeler edge içinde ve kesişmiyor" (her satır) + kare incelemesi; yeni HUD/terfi metni eklenince en dar satırlar (SE, 1366 kompakt) kareyle bakılır.

## 2. Motor ve paket

| Hedef | Motor | Otomatik test | Elle |
| --- | --- | --- | --- |
| PC tarayıcı (Chrome, Edge, Firefox) | Chromium / Gecko | `npm run game:test` (Chromium) | Firefox: sürüm öncesi elle |
| PC Safari, iOS Safari, iOS paket | WebKit | `npm run game:test:ios` (WebKit, iPhone öykünmesi) | `npm run game:phone` + cihaz; paket: `docs/qa/ios-release-checklist.md` |
| Android | Chromium WebView | — (paket yok) | yapılacak |
| PWA kurulumu (PC) | tarayıcının | — | ilk PC kurulum testinde (`manifest` yönü `any` olmalı) |
| Masaüstü kurulum (Tauri/Electron) | — | — | sonra (ADR 0014) |

## 3. Platform servisleri

`game/src/platform/` durumu ve yapılacaklar ADR 0014 §3 tablosunda. Yeni servis: `platform/<servis>.ts` + `<servis>.test.ts` (platform algılama ve no-op yolu birim testli), oyun kodu yalnız bu modülü çağırır.
