---
paths:
  - 'game/src/data/**'
---

# Oyun verisi (`game/src/data/`) kuralları

Bu kural yalnız veri dosyalarına dokunulunca yüklenir. Kaynak kurallar kök `CLAUDE.md` §4–5 ve `game/CLAUDE.md`; burada yalnız veriye özel hatırlatmalar var.

- **Elle düzenlenir.** `npm run game:export -- --data` verileri donmuş prototipten ezer; kullanma.
- **Mizah ya da diyalog satırı:** önce `docs/production/approvals/` (gitignore'da, commit edilmez), CEO ikinci göz onayından sonra JSON'a. Sınırda içerik (kimlik, bölge, beden, gerçek kişi ya da marka şüphesi) Cenk'e sorulur. Ses kitabı: `.claude/skills/gameOffice-dialogue/`.
- **Sayı değişikliği (denge):** hedef ve gerekçe `docs/design/balance-spec.md`'de. Değişiklikten sonra `npm run balance:gate` (check'e girmez, ~3 dk) ya da `npm run game:balance`; sonucu rapora yaz.
- **Ölçemediysen söyle:** bot ya da test koşmadıysa sonucu "yeşil" değil **"ölçülmedi"** diye raporla.
- **Şema ve satır kimliği:** satır `id`'leri kalıcıdır (ADR 0017; Gün Defteri ve "görüldü" koşulları onlara bağlı, ADR 0021); var olanı yeniden adlandırma, silmek yerine değiştir. Şema testi `game/src/data/content.test.ts` (`npm run game:unit`).
