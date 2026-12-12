---
paths:
  - 'game/tests/**'
  - '**/*.test.ts'
  - '**/*.test.mjs'
---

# Test kuralları

- **Ses yok:** headless testler `?test`/`?silent` ile açılır, Chromium `--mute-audio` ile koşar. Tarayıcıda elle açarken önce `of_mute=1`.
- **Sabit süre bütçesi yok:** Son Dakika Müdürü saati durdurabilir ve boss sahadayken saat durur; gün bitene kadar simüle et, saniye sayma.
- **Deterministik ol:** `?seed=N` ile sabit RNG; gerçek zamana ve sıraya bağlı beklemeden kaçın.
- **Sonuç dürüst:** test koşmadıysa ya da atlandıysa "geçti" deme, "koşulmadı" yaz.
- Hangi kontrol ne zaman: `docs/engineering/checks.md` (küçük işte `npm run check:fast -- <test>`, büyük işte `npm run check`).
