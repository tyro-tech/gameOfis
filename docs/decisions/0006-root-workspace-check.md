# 0006. Kökte npm workspace + tek komutla kontrol
- Durum: Kabul
- Tarih: 2026-11-29 · Karar veren: Cenk

## Bağlam
Prototip testleri, Phaser oyunu ve export aracı ayrı ayrı kurulum istiyordu; testlerin bağımlılıkları repo'da kayıtlı değildi.

## Karar
Kök `package.json` npm workspace (`game/`), tek `node_modules` ve tek lockfile. `npm run setup` bir kez, `npm run check` her değişiklikten sonra: prototip build + 4 headless test + game typecheck/build. Node sürümü `.nvmrc` ile sabit.

## Sonuçlar
- Yeni sistem/test eklenince `check` zincirine bağlanır.
- `game/` içinde ayrı `npm install` çalıştırılmaz.
