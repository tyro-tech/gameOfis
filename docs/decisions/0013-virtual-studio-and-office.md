# 0013. Sanal stüdyo: ajan ekibi + Kartal Yuvası canlı ofisi
- Durum: Kabul
- Tarih: 2026-12-01 · Karar veren: Cenk

## Bağlam
İş yama üstüne yama ilerliyordu; Cenk işi bir CEO'ya verip gerçek pozisyonlardaki çalışanlar gibi dağıtılmasını, toplantı yapılmasını ve ekibin çalışırken canlı izlenmesini istedi. Claude Code alt ajanları başka alt ajan çağıramaz.

## Karar
- **Ekip:** `.claude/agents/<rol>.md`: producer, game-designer, narrative-designer, artist, engineer, ux-designer, qa-engineer, release-engineer, marketing-lead. Görev tanımları ve sahiplik `docs/production/team-charter.md`'den.
- **CEO = ana oturum:** `/gameOffice-ceo <iş>`. Dağıtım ana oturumda olmak zorunda (alt ajan alt ajan çağıramaz). Toplantı = katılımcıların tek mesajda paralel çağrılıp yalnız görüş vermesi ("Toplantı: …" açıklamasıyla), sonra CEO kararı.
- **Ofis:** `studio/office/` (bağımlılıksız Node + tek HTML). Claude Code hook'ları (`.claude/settings.json`: PreToolUse, SubagentStart/Stop, UserPromptSubmit, Stop) `hook.mjs` ile olayları `.office/events.ndjson`'a yazar; `server.mjs` SSE ile yayınlar; ekran oyunun atlasındaki personalarla çizilir. Ajanlar `say.mjs` ile konuşur, toplantı açar, panoya kart yazar.

## Sonuçlar
- Ofis kapalıyken de hook'lar zararsız (tek satır ekleme, hata yutulur); `.office/` gitignore'da.
- Ofiste kişi ↔ rol eşlemesi `studio/office/roster.json`; yeni rol = ajan dosyası + roster satırı + tüzük bölümü.
- Hook'lar bu projedeki tüm oturumları gösterir; ana oturumların işi CEO'nun masasında görünür.
