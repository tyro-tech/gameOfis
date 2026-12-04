---
description: Yeni mizah/diyalog satırı öner (taslak önce approvals/'a; CEO ikinci göz onaylar, Cenk'e rapor)
argument-hint: <bağlam, ör. "Bedo boss intro" veya "Murat Bey çay verirken">
---
Bağlam: **$ARGUMENTS**

`gameOffice-dialogue` becerisini (`.claude/skills/gameOffice-dialogue/SKILL.md`: ses kitabı, havuz hedefleri, punch-up süreci) ve kök `CLAUDE.md` → "Mizah ve içerik" kurallarına ve `docs/design/content-plan-v3.md` §1 (mizah anayasası) ile §2'ye (persona mizaçları) uy: hedef sistem ve kurum, kimlik değil; gerçek kişi/marka yok; kısa (balon ≤ 42, panel ≤ 90 karakter), deadpan, Türkçe; İngiliz kuruluğu × Türk ofis gerçekliği, son kelimede vur.

1. `game/src/data/` altındaki ilgili JSON'u (`say`, `reply`, `quip`, `lose`, `twists`, `morning`/`evening`, `mid` vb.) oku; mevcut tonu ve uzunluğu ölç.
2. 5–8 aday satır öner; her birinin yanında hangi dosyaya/anahtara gideceğini yaz. Taslakta **hedef grubu** da yaz (kalıcı id `grup.sıra` buradan çıkar; adlandırma: ADR 0017 → "Satır kimliği"). Örnek: `quip.pinar.hurt`, `dialog.murat.whisper@day:cum`.
3. JSON'a YAZMA; taslak yalnız `docs/production/approvals/YYYY-MM-DD-konu.md`'ye. CEO (ikinci göz: içerik kuralları, ton, tekrar) onaylayınca JSON'a ekle, `npm run check`; Cenk'e raporda kısa liste + onay dosyası yolu. Kimlik/bölge/beden/cinsiyet çağrışımı, gerçek kişi/marka şüphesi ya da mağaza riski varsa Cenk'e sor.
4. Satır onaylanıp JSON'a girince (ya da mevcut metin düzeltilince) `npm run game:lines-ids` koş ve `game/src/data/lines/ids.json` değişikliğini aynı commit'e kat; koşulmazsa `ids.test.ts` kırmızı verir. Yeni satır grubun sonuna girer, silinen satırın id'si yeniden kullanılmaz.
