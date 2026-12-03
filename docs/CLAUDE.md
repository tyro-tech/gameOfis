# docs/ — Claude talimatları

Kök `CLAUDE.md` geçerli. Tek doğru kaynak: `docs/repo-structure.md` (§2 nereye, §3 ad, §4 belge kuralı). Roller: `docs/production/team-charter.md`. Denetim: `npm run repo:naming` (pre-commit'te de çalışır).

- **Yer:** belge disiplin klasörüne (`design/`, `narrative/`, `art/`, `ux/`, `qa/`, `engineering/`, `production/`); karar `decisions/NNNN-kebab-case.md` + `decisions/README.md` tablosu. `docs/` kökünde yeni belge yok.
- **Ad:** İngilizce `kebab-case.md`; zamana bağlı kayıt `YYYY-MM-DD-konu.md`, ekleri aynı adlı klasörde. İçerik Türkçe.
- **Front matter şart** (ADR ve CLAUDE.md hariç): `title`, `owner` (rol), `status` (`living | draft | approved | historical | superseded`), `updated`. İçerik değişince `updated`.
- **Yeni belge** → `docs/README.md`'ye satır. Playtest/önizleme → `ux/playtests/README.md` satırı; görsel inceleme kareleri → `art/reviews/README.md` satırı.
- **Kod yok:** kare/mock üreten betik `game/tools/` (tek seferlik: `game/tools/playtests/YYYY-MM-DD-konu-eylem.mjs`); burada yalnız çıktısı.
- **Kareler:** küçük harf ASCII; önce/sonra için `before-`/`after-`.
- **Taşıma** → `git mv`, sonra `git grep` ile eski yol (kod yorumu, JSON `_`, CLAUDE.md, skill/komut).
- **Commit edilmez:** `production/approvals/` (metin onay kuyruğu), `generated/`.
- Uzun değil, karar odaklı yaz: ne, neden, açık soru. Biten plan silinmez, `status: historical`.
