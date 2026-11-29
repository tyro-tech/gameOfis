---
description: Tam kontrol (proto build + 4 test + game build) ve kısa sonuç raporu
---
Repo kökünde `npm run check` çalıştır.

- Yeşilse: tek satır rapor ver (kaç test geçti, FLAKY olan var mı).
- Kırmızıysa: hangi adımın düştüğünü, ilgili hata satırlarını ve olası nedeni yaz. Düzeltmeye başlamadan önce kısa bir öneri sun ve onay bekle.
- `FLAKY` görürsen nedenini araştır (rastgelelik, sabit süre bütçesi); gizleme.
