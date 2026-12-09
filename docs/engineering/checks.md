---
title: Kontrol kademeleri
owner: release-engineer
status: living
updated: 2026-12-09
---

# Kontrol kademeleri

Üç kademe vardır; işin büyüklüğüne göre seçilir. Yeşil olmayan şey teslim edilmez.

| Ne değişti                                           | Yerelde                                                              | Sonra                             |
| ---------------------------------------------------- | -------------------------------------------------------------------- | --------------------------------- |
| Küçük iş (metin, veri, küçük UI, tek sistem)         | `npm run check:fast -- <test adları>` (örn. `zones hud2`)            | Push sonrası CI tam check koşar.  |
| Oyun akışı, saat, boss, kayıt, günlük döngü          | Tam `npm run check` (proto + game unit + build + denge nöbetçisi + tam gün testi) | Push sonrası CI tam check koşar.  |
| Her push (`main`) ve PR                              | Gerekmez                                                             | `.github/workflows/ci.yml`: tam `npm run check` |

## `check:fast`

`scripts/check-fast.mjs`: adlandırma, lint, format, typecheck, game unit ve build'i sırayla koşar; ardından verilen headless testleri çalıştırır. Test adı `game:test:<ad>` betiğinden, yoksa `game/tests/<ad>.mjs` dosyasından çözülür. Argüman yoksa yalnız statik kademe ve build koşar. Her adımın süresi yazılır; ilk kırmızıda durur. Mevcut `npm run check` değişmedi.

## CI

- Tetik: `main`'e push, PR, elle (`workflow_dispatch`). Yalnız `docs/**`, `*.md`, `studio/**`, `promo/**`, `legacy/**` değiştiyse koşmaz; `game/`, `scripts/`, `package*.json` ya da `.github/` değiştiyse koşar.
- ubuntu-latest, `.nvmrc` Node sürümü, `npm ci`, Playwright Chromium (`--with-deps`), python3 (proto build), ardından `npm run check`.
- `concurrency`: PR'da eski koşu iptal edilir; `main`'de koşan iptal edilmez, yalnız bekleyen en yeni koşu kalır (tam check 25+ dk sürer, peş peşe push'ta iptal hiçbirini bitirmezdi). Zaman aşımı 60 dk. Hata olursa GitHub kendi e-postasını yollar; ek bildirim yok.
- Ses yok: testler `--mute-audio` / `?test` / `of_mute=1` ile koşar.
- Yayın ayrıdır: `pages.yml` main'e push'ta CI'dan bağımsız deploy eder. CI kırmızı olsa da Pages çıkar; kırmızıyı hemen düzelt.
- iOS/WebKit (`npm run game:test:ios`) CI'da yok; yayın öncesi yerelde ([qa/ios-release-checklist.md](../qa/ios-release-checklist.md)).
