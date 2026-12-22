---
title: Kontrol kademeleri
owner: release-engineer
status: living
updated: 2026-12-22
---

# Kontrol kademeleri

Üç kademe vardır; işin büyüklüğüne göre seçilir. Yeşil olmayan şey teslim edilmez.

| Ne değişti                                           | Yerelde                                                              | Sonra                             |
| ---------------------------------------------------- | -------------------------------------------------------------------- | --------------------------------- |
| Küçük iş (metin, veri, küçük UI, tek sistem)         | `npm run check:fast -- <test adları>` (örn. `zones hud2`)            | —                                 |
| Oyun akışı, saat, boss, kayıt, günlük döngü          | Tam `npm run check` (proto + game unit + build + denge nöbetçisi + tam gün testi) | Büyük işten sonra CI elle: `gh workflow run CI --repo tyro-tech/gameOfis` |
| Büyük iş toplu kontrol (elle)                        | Gerekmez                                                             | `.github/workflows/ci.yml`: tam `npm run check` |

## `check:fast`

`scripts/check-fast.mjs`: adlandırma, lint, format, typecheck, game unit ve build'i sırayla koşar; ardından verilen headless testleri çalıştırır. Test adı `game:test:<ad>` betiğinden, yoksa `game/tests/<ad>.mjs` dosyasından çözülür. Argüman yoksa yalnız statik kademe ve build koşar. Her adımın süresi yazılır; ilk kırmızıda durur. Mevcut `npm run check` değişmedi.

## Denge ön kontrolü (`balance:static`)

`npm run balance:static` (`game/tools/balance-static.mjs`): oyunu koşmadan `wd.json`'u birkaç ms'de tarar. Kontrol ettikleri:

- silah başı DPS (hasar × adet / bekleme);
- kademe ve evrim çarpanının `balance-spec.md` bandına uyup uymadığı;
- havuz medyanından uç değerler;
- veri hataları: kademede düşen hasar, son kademeden zayıf evrim.

Sonuç PASS, CONCERNS, FAIL ya da NOT ASSESSED'dir. Bekleme süresi olmayan alan/yörünge silahları ölçülmez, NOT ASSESSED yazılır; sahte yeşil verilmez. Yalnız FAIL çıkış 1'dir.

`check`'e girmez: push süresi değişmez. Silah sayısı değişince elle koşulur, sonra `balance:gate`. Sinerji, pasif ve kart çarpanlarını görmez; denge kararı botun işidir.

## CI

- Tetik: yalnız elle (`workflow_dispatch`; Cenk 2026-12-10: "yalnız büyük işte"). Push ve PR'da koşmaz. Başlatma: `gh workflow run CI --repo tyro-tech/gameOfis` ya da GitHub Actions → CI → Run workflow.
- ubuntu-latest, `.nvmrc` Node sürümü, `npm ci`, Playwright Chromium (`--with-deps`), python3 (proto build). İki iş yan yana: `static` (`npm run check:static`, tam check'in headless öncesi adımları) ve sekiz parçalı `headless` (`scripts/ci-game-tests.mjs`, liste `game:test` satırından; test başına 14 dk sınır, düşen bir kez tekrar, `FLAKY` yazar).
- `concurrency`: aynı dalda koşan iptal edilmez. Zaman aşımı parça başına 60 dk (2026-12-22: tek iş vs-drag'de takılıp 60 dk'yı doldurdu, o yüzden bölündü; 4 parça → 8: en uzun parça ~11 dk). Hata olursa GitHub kendi e-postasını yollar; ek bildirim yok.
- Ses yok: testler `--mute-audio` / `?test` / `of_mute=1` ile koşar.
- Yayın ayrıdır: `pages.yml` main'e push'ta CI'dan bağımsız deploy eder. CI kırmızı olsa da Pages çıkar; kırmızıyı hemen düzelt.
- iOS/WebKit (`npm run game:test:ios`) CI'da yok; yayın öncesi yerelde ([qa/ios-release-checklist.md](../qa/ios-release-checklist.md)).
