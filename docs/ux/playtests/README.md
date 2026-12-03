---
title: Playtest ve önizleme kayıtları
owner: qa-engineer
status: living
updated: 2026-12-03
---

# Playtest ve önizleme kayıtları

Her kayıt `YYYY-MM-DD-konu.md` (rapor) ve/veya aynı adlı `YYYY-MM-DD-konu/` klasörü (kareler, HTML mock). Yeni kayıt açınca bu tabloya bir satır ekle (`npm run repo:naming` linklenmeyen ek klasörünü kırmızı yazar). Kareleri üreten betik `game/tools/` altında durur (`*-shots.mjs`, tek seferlikler `game/tools/playtests/`); `docs/` altında kod yok.

| Kayıt | Ne | Üreten |
| --- | --- | --- |
| [2026-11-30-revision-v1.md](2026-11-30-revision-v1.md) · `2026-11-30-revision-v1/` | Baştan sona playtest + revizyon önerileri | elle |
| [2026-12-01-cenk-feedback/](2026-12-01-cenk-feedback/) | Cenk geri bildirimi önce/sonra kareleri (belge: `ux/2026-12-01-cenk-feedback.md`) | elle |
| [2026-12-01-ulti-a.md](2026-12-01-ulti-a.md) · `2026-12-01-ulti-a/` | Ulti A dalgası ve his paketi ekran denetimi (T8) | elle |
| [2026-12-02-faz2/](2026-12-02-faz2/) | Faz 2 önizleme ekranları (402×874, 1280×800) + contact sheet (belge: `ux/faz2-screens.md`) | elle |
| [2026-12-02-faz3a/](2026-12-02-faz3a/) | Faz 3-A önizleme: Not seçimi, Sicil rozeti, Özlük v2 + SE, VT323, Faz 2 ipuçları | elle |
| [2026-12-02-faz3b/](2026-12-02-faz3b/) | Faz 3-B önizleme: terfi + bildirim bandı önce/sonra, Not seçimi, Özlük v2 | elle |
| [2026-12-02-faz3-goals/](2026-12-02-faz3-goals/) | Faz 3 Hedefler ekranları HTML mock (belge: `ux/faz3-goals-screens.md`) | `game/tools/playtests/2026-12-02-faz3-goals-render.mjs` |
| [2026-12-02-faz3-goals-impl/](2026-12-02-faz3-goals-impl/) | R16 Yıllık Hedefler uygulama kareleri | `npm run game:shots:goals` |
| [2026-12-02-faz3-daily/](2026-12-02-faz3-daily/) | R21 Günün Vakası kareleri | `npm run game:shots:daily` |
| [2026-12-02-faz3-dark/](2026-12-02-faz3-dark/) | R22 Işıklar kapandı + boss renk kayması kareleri | `game/tools/dark-shots.mjs` |
| [2026-12-02-mode-picker/](2026-12-02-mode-picker/) | Mod seçici önizlemesi (Kısa / Tam / Fazla Mesai) | elle (mock.html) |
| [2026-12-02-opening/](2026-12-02-opening/) | Açılış: vitrin, yaka kartı, şimşek, gri gerçek, karanlık seçim | `npm run game:shots:opening` |
| [2026-12-02-opening-park/](2026-12-02-opening-park/) | Açılış vitrini park sahnesinde, karakter ekranı yağmursuz | elle |
| [2026-12-02-promo-stamp/](2026-12-02-promo-stamp/) | Terfi kartı ONAY mührü, taşan metin düzeltmesi önce/sonra | elle |
| [2026-12-03-layout/](2026-12-03-layout/) | FB1 düzen sistemi önce/sonra önizleme (belge: `ux/layout-system.md`) | `game/tools/playtests/2026-12-03-layout-*.mjs` |
| [2026-12-03-faz-cd/](2026-12-03-faz-cd/) | Faz C/D ulti göstergesi + terfi redesign HTML mock (belge: `ux/faz-cd-ulti-promo.md`) | `game/tools/playtests/2026-12-03-faz-cd-*.mjs` |
| [2026-12-03-fc/](2026-12-03-fc/) | FC kanıt kareleri: 5 silah vuruşu + kritik, ulti dolum/hazır/hatırlatma | `game/tools/fc-shots.mjs` |
| [2026-12-03-pc-scale/](2026-12-03-pc-scale/) | FB4 PC ölçeği: tek piksel kuralı, oyun alanı güvenli bölgesi, metin çakışmaları önce/sonra | `game/tools/pc-scale-shots.mjs` |
| [2026-12-03-survival/](2026-12-03-survival/) | FS2 hayatta kalma aracı önce/sonra: persona kartı araç satırı + HUD (Pınar kalkan şeridi, Hüseyin tutanak ikonu, Nuri "+N"); PC 1920/1366, telefon 402/375 | `game/tools/playtests/2026-12-03-survival-shots.mjs` |
| [2026-12-03-boss-label/](2026-12-03-boss-label/) | FB5 dünya üstü yazı önce/sonra: Bedo ad plakası sprite'ın üstünde + "ÖĞRENDİ" plakada küçük, balonlar dünyayla ölçekli ve bir tık küçük (telefon 12 px); PC 1512@2/1920/1366/2560, telefon 402/375 | `game/tools/playtests/2026-12-03-boss-label-shots.mjs` |
