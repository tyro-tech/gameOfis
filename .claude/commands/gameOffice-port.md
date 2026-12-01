---
description: Bir prototip sistemini game/'e (Phaser) port et — önce plan, sonra kod
argument-hint: <sistem adı, ör. "Post-it Yörüngesi" veya "makeEvents">
---
Port edilecek sistem: **$ARGUMENTS**

1. `game/CLAUDE.md` ve `docs/engineering/principles.md`'yi oku.
2. `legacy/prototype-v2/src/v2-game.js` içinde bu sistemin tüm kodunu bul (bölüm başlıklarına bak); kullandığı veri tablolarını ve diğer sistemlerle bağlarını listele.
3. Kısa bir plan yaz: hangi prototip fonksiyonu → hangi TS dosyası/fonksiyonu, hangi JSON alanları, hangi sayılar. Planı göster ve onay bekle.
4. Onaydan sonra uygula. Sayılar ve davranış prototiple birebir aynı olmalı; değerler `src/data/*.json`'dan gelir, sihirli sayı yok. JSON'u elle düzenleme.
5. `npm run check` yeşil olmalı. `game/CLAUDE.md` → "Port durumu"nu güncelle.
6. Conventional Commit önerisiyle (`feat(game): …`) özet ver; commit'i onaydan sonra al.
