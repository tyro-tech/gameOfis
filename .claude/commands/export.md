---
description: Prototipten Phaser'a sprite atlas + JSON veri aktar ve farkı özetle
---
1. `npm run proto:build`, ardından `npm run game:export`.
2. `git diff --stat game/public/assets game/src/data` ile neyin değiştiğini göster; metin değişikliklerini kısaca özetle (hangi tablo, kaç satır).
3. `npm run game:build` ile tiplerin hâlâ tuttuğunu doğrula. Yeni alan geldiyse `game/src/data/index.ts` tiplerini güncellemeyi öner.
