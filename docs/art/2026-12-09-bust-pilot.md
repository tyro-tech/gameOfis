---
title: VS girişi büst pilotu (Pınar + Hayro Şef)
owner: artist
status: draft
updated: 2026-12-09
---

# VS girişi büst pilotu

Kart B1, Faz 2 hazırlığı. **Yalnız önizleme:** oyun atlasına ve koduna büst eklenmedi; Cenk onayından sonra Engineer
bağlar. Kareler `2026-12-09-bust-pilot/`, üreten betik (ses yok, oyun koduna dokunmaz):
`node game/tools/playtests/2026-12-09-bust-pilot.mjs` (`COPY_DIR=<klasör>` ile kopya).

## Seçilen yol: ücretsiz, mevcut kodlu büst hattı

Ücretli yol (Retro Diffusion, `2026-12-04-bust-pipeline-research.md`) iptal. Büstler `game/src/ui/pixelkit.ts`
üzerindeki mevcut hattan: Pınar `heroArt.ts` (rev 8, kulaklıklı büst görünümü: pembe kulaklık, pembe oje, belirgin ice
latte, açık mavi çizgili gömlek + beyaz tişört, topuz), Hayro Şef `bossArt.ts` (`kuyruk`: kepçe, aşçı bonesi, arkada
kuyruk siluetleri). Yeniden çizim yok; kural uyumu (1 px `#15171c`, ışık sol üst, tam sayı ölçek) kodla garanti.

## Büst ölçüsü (sabit)

- **Tuval 64×72** (bugünkü `HERO_W/H` = `BUST_W/H`). 128 px'e çıkmak kodla pahalı; VS ekranında 64×72 tam sayı
  büyütmeyle yeterince net (kareler).
- **Ölçek kuralı** (tam sayı, en az ×3):
  - telefon dikey: `floor(min(W·0,66/64, H·0,36/72))` → 402×874'te **×4** (256×288 CSS px; DPR 3'te art pikseli 12 px)
  - PC yatay: `floor(min(W·0,30/64, H·0,45/72))` → 1920×1080'de **×6** (384×432), 1366×768'de ×4
- Yüz açısı: iki büst de önden; aynalama yok (aynalamak ışığı sağ üste taşır).

## Kompozisyon

- Çapraz bölme: kahraman yarısı (Pınar pembe tonu), boss yarısı (boss halka rengi, Hayro sarı), arada açık bant ve
  ortada `VS`. Telefonda Pınar sol üst, boss sağ alt; PC'de Pınar sol, boss sağ.
- Büstün alt kenarını diyagonal keser; boss adı boss yarısında, boss sözü balonu boss büstünün altında, kuyruğu ağza.
- Metin yalnız oyunda zaten onaylı olanlar: adlar, `⚠ BOSS · 12:00`, `bossq.json` → `kuyruk.first`.

| Kare | Ne |
| --- | --- |
| `busts.png` | İki büst ×1, ×4, ×5, ×6 (oyun zemini `#29233a`) |
| `vs-phone-a.png` | Telefon A: tam büst ×4, her biri kendi yarısında |
| `vs-phone-b.png` | Telefon B: yakın plan ×5, büstler ekran kenarından taşar |
| `vs-pc.png` | PC 1920×1080, ×6 |

## Zamanlama önerisi (≤ 2,5 sn; Engineer/UX için)

0–0,25 sn bant ve yarılar kayarak girer (ease-out) · 0,25–0,6 büstler kendi kenarından içeri (ease-out, hafif
overshoot) · 0,6 `VS` damgası: ölçek 1,4 → 1 (back ease-out), orta kademe sarsıntı (trauma ~0,3), hit-stop yok ·
0,8–2,2 boss sözü balonu · 2,2–2,5 çıkış. Parlama yok (WCAG 2.3.1); "sarsıntıyı azalt" ayarı varsa ona uyar.

## Açık sorular (Cenk)

1. Telefon A (tam büst ×4) mı, B (yakın plan ×5) mi?
2. Kahraman tarafında Pınar'ın kısa cevabı da VS kartına girsin mi (bugün boss kartında ayrı balon)?
