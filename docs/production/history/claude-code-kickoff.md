---
title: Claude Code ilk oturum
owner: producer
status: historical
updated: 2026-12-01
---

# Claude Code — ilk oturum

Bu metni Claude Code'a (The Game klasöründe açılmış oturumda) ilk mesaj olarak yapıştır.

---

Merhaba. Bu repo OF!İŞ adlı mobil roguelite oyunumuz. Önce `CLAUDE.md`'yi, sonra `docs/design/gdd.md`'yi baştan sona oku; `prototype-v2/src/v2-game.js` ve `game/src/` altını tara. Sonra şu sırayla ilerle, her adım sonunda kısa rapor ver ve onayımı bekle:

1. **Repo kurulumu:** `git init`, mevcut durumu ilk commit olarak al ("chore: import prototype v2.4 + phaser skeleton"). GitHub'a private repo açmayı öner (komutu ver, ben çalıştırırım).
2. **Sağlık kontrolü:** `python3 prototype-v2/src/build.py` çıktısının commit'teki `index.html` ile aynı olduğunu doğrula. `prototype-v2/tests` altında Playwright kur, 4 testi çalıştır (`ERR []` beklenir). `cd game && npm install && npm run typecheck && npm run build`.
3. **Port planı:** `CLAUDE.md` §7'deki eksik listesi için dosya bazında bir port planı çıkar (hangi prototip fonksiyonu → hangi TS modülü/sahnesi). Mimari öneri: `systems/events.ts`, `systems/bosses/*.ts`, `scenes/CutScene.ts`, `scenes/ShopScene.ts`, `systems/audio.ts`. Bana planı göster, onaydan sonra başla.
4. **Port, 1. dilim:** Post-it + 5 yeni silah + 6 evrim (`EVOS`) + olay zaman çizelgesi + banner. Her silah için prototipteki davranışla birebir aynı sayıları kullan (`WD` JSON'undan). Playwright ile game/ için bir headless "tam gün" testi yaz (prototipteki `v4t.js` mantığı).
5. **Kalite:** ESLint + Prettier ekle, `npm run lint`. GitHub Actions: typecheck + build + headless test.

Kurallar: Türkçe konuş, teknik terimler İngilizce kalsın. Mizah/içerik metinlerine dokunma (JSON'dan gelir); yeni satır gerekirse öner, ben onaylarım. Gerçek kişi/marka adı ekleme.
