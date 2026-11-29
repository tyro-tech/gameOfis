---
description: Yeni mizah/diyalog satırı öner (yazmadan önce Cenk onaylar)
argument-hint: <bağlam, ör. "Bedo boss intro" veya "Murat Bey çay verirken">
---
Bağlam: **$ARGUMENTS**

`ofis-replik-yazari` becerisini (`.claude/skills/ofis-replik-yazari/SKILL.md`: ses kitabı, havuz hedefleri, punch-up süreci) ve kök `CLAUDE.md` → "Mizah ve içerik" kurallarına ve `docs/PLAN-ICERIK-V3.md` §1 (mizah anayasası) ile §2'ye (persona mizaçları) uy: hedef sistem ve kurum, kimlik değil; gerçek kişi/marka yok; kısa (balon ≤ 42, panel ≤ 90 karakter), deadpan, Türkçe; İngiliz kuruluğu × Türk ofis gerçekliği, son kelimede vur.

1. `game/src/data/` altındaki ilgili JSON'u (`say`, `reply`, `quip`, `lose`, `twists`, `morning`/`evening`, `mid` vb.) oku; mevcut tonu ve uzunluğu ölç.
2. 5–8 aday satır öner; her birinin yanında hangi dosyaya/anahtara gideceğini yaz.
3. Dosyaya YAZMA. Cenk seçince JSON'a ekle, `npm run check`.
