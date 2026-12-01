# OF!İŞ: Plaza Survivors — üretim oyunu

Oyunun tek kaynağı (ADR 0010): **Phaser 3.90 + Vite 5 + TypeScript 5**, Capacitor ile iOS. iPhone Safari'de ve masaüstünde çalışır; `main`'e her push GitHub Pages'e yayınlanır (https://tyro-tech.github.io/gameOfis/).

Mimari, kod kuralları ve sistem listesi: [`CLAUDE.md`](CLAUDE.md). Repo haritası: [`../docs/repo-structure.md`](../docs/repo-structure.md).

## Çalıştırma (repo kökünden)

```bash
npm run setup          # bir kez
npm run game:dev       # http://localhost:5173
npm run game:phone     # derlenmiş sürüm, iPhone'dan http://<mac-ip>:4173
npm run game:build     # game/dist/
npm run check          # teslim öncesi tam kontrol
```

## Klasörler

```
game/
├─ index.html          açılış ekranı (#boot) + canvas
├─ src/
│  ├─ main.ts          Phaser config, sahne sırası
│  ├─ scenes/          Boot · Cover · Title · HeroIntro · Game + UI · Cut · Shop · ServiceRecord
│  ├─ systems/         saf oyun sistemleri (loop, spawner, weapons, bosses, meta, speech…) + *.test.ts
│  ├─ ui/              arayüz bileşenleri, pixelkit, tema, carousel
│  ├─ art/             kodla çizilen sanat; cutscenes.js (ara sahne çizimleri, ADR 0011)
│  ├─ data/            oyun metni ve dengesi (*.json, elle düzenlenir) + index.ts tipler
│  ├─ codex/           oyun kataloğu üreticisi (npm run game:catalog)
│  ├─ platform/        güvenli alan, titreşim, ekran, performans
│  └─ assets/audio/    sesler + SOURCES.md
├─ public/             atlas (sprites.png/json), ikonlar, manifest, sw.js
├─ tests/day.mjs       Playwright tam gün testi
├─ tools/              atlas export, ikon, palet, denge botu, katalog
└─ ios/                Capacitor iOS projesi
```

## Atlas

`npm run game:export` donmuş prototipten (`../legacy/prototype-v2/index.html`) yalnızca sprite atlasını yeniler; persona görünüm güncellemeleri `tools/persona-looks.mjs`'de. Kare adları `<karakter>_<anim>_<i>` (ör. `pinar_walk_3`) ve `<sprite>_<i>`. Pixel artist çizimleri aynı adlarla gelince yeni `sprites.png/json` yeterli; kod değişmez.

## Mağaza yolu

1. `npm run game:ios` → `npm run game:ios:open` (Xcode), imzala, TestFlight. Kontrol listesi: `docs/qa/ios-release-checklist.md`.
2. Personalar gerçek kişilerden esinlendiyse yayından önce yazılı onay.

Lisanslar: [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md), sesler `src/assets/audio/SOURCES.md`.
