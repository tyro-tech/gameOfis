---
paths:
  - 'docs/narrative/**'
---

# Hikâye belgeleri (`docs/narrative/`) kuralları

- **Kanon tek yerde:** `docs/narrative/story-bible.md`. Karakter görünümü, ilişki ya da hikâye kararı değişirse kök `CLAUDE.md` §6 ile **aynı commit'te** güncellenir.
- **Persona adı:** lakap + isim ("Ice Latte Pınar", "EYT Mahmut"). Kırmızı çizgiler kök `CLAUDE.md` §5.
- **Oyun metni burada değil:** satırlar `game/src/data/*.json`'da; taslaklar `docs/production/approvals/`'da (commit edilmez). Bu klasörde yalnız plan, kanon ve kayıt.
- Belge kuralları (front matter, `updated`, README satırı): `docs/CLAUDE.md`.
