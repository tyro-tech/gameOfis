# docs/ — Claude talimatları

Kök `CLAUDE.md` geçerli; bu dosya `docs/` altında belge yazarken ek kuraldır. Tam harita ve adlandırma: `docs/repo-structure.md`. Roller: `docs/production/team-charter.md`.

- **Yer:** belge disiplin klasörüne gider (`design/`, `narrative/`, `art/`, `ux/`, `qa/`, `engineering/`, `production/`). Kökte yalnızca `README.md` (dizin), `repo-structure.md` ve bu dosya durur. Kararlar `decisions/NNNN-kebab-case.md`.
- **Ad:** İngilizce `kebab-case.md`. Tarihli belge `YYYY-MM-DD-konu.md`, ekleri aynı adlı klasörde. İçerik Türkçe.
- **Front matter şart** (ADR'ler hariç): `title`, `owner` (`producer | game-designer | narrative-designer | artist | engineer | ux-designer | qa-engineer | release-engineer | marketing-lead | research-analyst`), `status` (`living | draft | approved | historical | superseded`), `updated` (YYYY-AA-GG). İçeriği değiştirince `updated`'ı güncelle.
- **Yeni belge** → `docs/README.md` dizinine bir satır ekle.
- **Taşıma/yeniden adlandırma** → `git mv`, sonra `git grep` ile eski yolu ara (kod yorumları, JSON `_` alanları, CLAUDE.md'ler, skill/command dosyaları).
- **Commit edilmeyenler:** `production/approvals/` (metin onay kuyruğu: ekip onayı, Cenk'e rapor), `generated/` (katalog vb. araç çıktısı).
- Belgeler Prettier dışında (`*.md`); tabloları elle hizalamak gerekmez.
- Uzun değil, karar odaklı yaz: ne, neden, açık soru. Tamamlanan plan silinmez, `status: historical` olur.
