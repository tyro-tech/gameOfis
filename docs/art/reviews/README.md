---
title: Görsel inceleme kareleri
owner: artist
status: living
updated: 2026-12-09
---

# Görsel inceleme kareleri

Sanat işinin önce/sonra ve oyun içi kanıt kareleri. Her inceleme `YYYY-MM-DD-konu/` klasörü; uzun anlatım gerekiyorsa aynı adlı `.md` yanına. Yeni klasör açınca bu tabloya satır ekle. Üreten betik `game/tools/` altında (ör. `vfx-preview.mjs`), `docs/` altında kod yok. Oyuncu deneyimi playtest'leri: `ux/playtests/`.

| Klasör | Ne | Üreten |
| --- | --- | --- |
| [2026-12-03-murat/](2026-12-03-murat/) | Murat Bey büstü, Tepsi Turu ve Çay Molası ikonları önce/sonra (FK4) | elle |
| [2026-12-03-pinar-outfit/](2026-12-03-pinar-outfit/) | Pınar kıyafeti uygulama ikonuyla uyumlu: sprite, büst, HUD, açılış (T27) | elle |
| [2026-12-03-pinar-scenes/](2026-12-03-pinar-scenes/) | Pınar yeni kıyafeti ara sahnelerde ve kapakta (T32 önce/sonra) | elle |
| [2026-12-03-speech-bubbles/](2026-12-03-speech-bubbles/) | FB6 konuşma balonu ve boss plakası pixel dili: 3 stil (A/B/C) önce/sonra, karşılaştırma şeridi; Cenk A seçti (`final-*`); Kartal Yuvası tabelası önce/sonra (`sign-*`) | `game/tools/bubble-shots.mjs` |
| [2026-12-03-vfx/](2026-12-03-vfx/) | FC VFX kareleri: 5 silah kimliği, kritik yıldızı, ulti alevi | `game/tools/vfx-preview.mjs` |
| [2026-12-04-pinar-a-live/](2026-12-04-pinar-a-live/) | Pınar saha gömleği çizgili (sabah paketi A canlıda, A2): oyunda önce/sonra, PC 1366×768 + telefon 402×874, tam ekran + yakın (`before-*`, `after-*`), yan yana `compare.png` (sol önce, sağ sonra; `?test`, ses kapalı) | elle (Playwright, dünya `manual`) |
| [2026-12-04-phaser4/](2026-12-04-phaser4/) | Phaser 3.90 → 4.2.1 geçişi (P4b) önce/sonra, sol 3.90 sağ 4.2.1: telefon 402×874 DPR 3 + PC 1920×1080; Title (PC iki sütun kırpma), HeroIntro ve boss VS (eğik büst kırpması), HUD, kalabalık + 6 silah efekti, boss + vuruş parlaması, terfi, mola, Özlük ve Sicil (kaydırma kırpması, kaydırılmış hâli), yavaş yürüyüş şeridi (10 ardışık kare, 1:1), 1:1 kesitler (`phone-crop-*`). Tam ekran JPEG yarı boy | `game/tools/p4-shots.mjs` |
| [2026-12-04-boss-card-reply/](2026-12-04-boss-card-reply/) | F2 boss giriş kartı: boss sözü + kahramanın cevabı (portre + kahraman renginde balon), cevap okunduktan sonra; telefon 402×874 DPR 3, PC 1920×1080 ve 1280×720; Pınar (Hayro, GM) ve Mahmut (Performans Müdürü), gerçek olay yolu, onaylı satırlar (`?test`, ses kapalı) | `game/tools/boss-card-shots.mjs` |
| [../2026-12-04-morning-package/](../2026-12-04-morning-package/) | Sabah paketi kareleri: kapak, ikon, Pınar, normal son storyboard (canlı + alternatifler; anlatım `../2026-12-04-morning-package.md`) | `game/tools/playtests/2026-12-04-morning-package-render.mjs` |
| [../2026-12-09-bust-pilot/](../2026-12-09-bust-pilot/) | B1 VS girişi büst pilotu: Pınar + Hayro büst kâğıdı, telefon 402×874 A/B, PC 1920×1080 (anlatım `../2026-12-09-bust-pilot.md`) | `game/tools/playtests/2026-12-09-bust-pilot.mjs` |
