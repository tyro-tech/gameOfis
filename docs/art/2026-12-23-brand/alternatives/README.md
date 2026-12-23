---
title: Marka alternatifleri (K3, K4, P1, L2, Y2, Y3, Y4)
owner: artist
status: living
updated: 2026-12-23
---

# Marka alternatifleri

Seçilen: K1 (kapanan asansör), L1 (balon), yüklemede K1'in sahnesi (Y2 kısa süre canlıdaydı, sonra buraya geçti). Cenk 2026-12-23: "K3,K4,L2,Y3 ve y4 alternatif tutalım istediğim zaman bakabileyim". Bu klasör silinmez; oyuna bağlı değildir.

| Kod | Ne | Dosya | Geçmeden önce |
| --- | --- | --- | --- |
| K3 | Kapak: "Bir dakikan var mı?" | `cover-k3.svg` / `.webp`, `icon-k3.svg` | İkon 60 px'te kalabalık |
| K4 | Kapak: "Ayın Elemanı" | `cover-k4.svg` / `.webp` | Başka karaktere benzerlik ikinci gözle bakılır |
| İkon K4 | Uygulama ikonu: Ayın Elemanı zombisi (2026-12-23'te kısa süre canlıydı) | `icon-k4.svg`, `icon-k4-maskable.svg` | Sırıtış bilinen bir dergi maskotunu andırabilir |
| İkon P1 | Uygulama ikonu: tam zombi Pınar | `icon-p1.svg` | Yeşil ten + uzun siyah saç bilinen bir cadı karakterini andırabilir |
| İkon B | Uygulama ikonu: Pınar ve bağıran tek zombi (2026-12-23'te kısa süre canlıydı) | `icon-b.svg`, `icon-b-maskable.svg` | `make-icons.mjs` ana görselini değiştir |
| İkon A | Uygulama ikonu: "Asansör", iki zombi | `icon-a.svg` | 40 px'te zombiler lekeye iner |
| L2 | Yazı: kravat ünlem | `logo-l2.svg` + koyu zemin, tek renk, SURVIVORS'lı | 48 px'te kravat lekeye döner |
| Y2 | Yükleme: asansör, Pınar arkadan | `loading-y2-back-view.html`, `loading-y2-wall-tile.svg` | Basılmış katmanları ve betiği git geçmişinde (c5b6db3b) |
| Y3 | Yükleme: yaka kartı | `loading-y3.html` | Açılıştaki "kartını okut" adımıyla aynı hareket |
| Y4 | Yükleme: plaza gecesi | `loading-y4.html` | Ad sona kadar sönük |

Yükleme sayfaları tarayıcıda açılınca kendi oynar: `?ms=2000` hızlı, `?ms=10000` yavaş bağlantı, `?p=60` sabit kare. Canlı SVG süzgeci içerirler: oyuna bağlanırsa iPhone için WebP katmanlara basılmalı (bugünkü ekranın yolu, `game/tools/sync-boot.mjs`).
