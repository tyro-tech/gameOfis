# 0021. Dinamik diyalog kuralları: Gün Defteri, "dün" koşulları, özgüllük + öncelik, son kullanma

- Durum: Önerildi
- Tarih: 2026-12-12 · Karar veren: Cenk (bekliyor) · Yazan: Ar-Ge (research-analyst), T12
- İlgili: ADR 0017 (satır motoru; bu ADR onu genişletir, yerine geçmez), ADR 0019 (çay ocağı), `docs/design/choices-v2.md` (seçim etkileri), araştırma `docs/design/research/2026-12-12-dynamic-dialogue.md`
- Dayanak: Valve dinamik diyalog (Ruskin, GDC 2012: fact + kural + en özgül eşleşme), Hades (öncelikli olay havuzu, dolgu), storylet/salience (Short, Kreminski); `dialogue-systems` skill

## Bağlam

Cenk (T12): Hikâye modunda her gün aynı laflar dönüyor. Prolog, yolculuk, varış, Murat Bey, çay ocağı ve boss girişi önceki güne, yapılanlara ve güne göre değişmeli. Seçimli konuşmalar da değişmeli.

ADR 0017'nin motoru (`systems/lines/`: `when`, `pri`, `once`, `cd`, kalıcı hafıza, katman tohumu) bunu yapabilir, ama:

1. **Seçim sahneleri motoru kullanmıyor.** `choices.json v2.scenes.*.text` sahne başına tek metin.
2. **Boss VS kartında sabit çift motoru eziyor.** `vs-lines.ts vsSay`, `bossQuote`'un koşullu seçimini her zaman eziyor; 55 çift, çift başına 1 satır var.
3. **"Dün" kaydedilmiyor.** `secim` gün sonunda siliniyor. Kazanılan gün, yenilen boss ve dünkü lanet için gün bazında kayıt yok. `Cond.flag` ve `Effect.flag` şemada var ama yazan yok.
4. **Sabah, varış ve akşam panelleri motorun dışında.** Ya `freshPick` ile seçiliyor ya `gün % n` ile sıralanıyor, havuzlar da sığ.

## Karar (önerilen)

1. **Gün Defteri.** Kayıtta `lines.days`: son 7 günün halka arabelleği. Gün sonunda bir kayıt yazılır: `day, week, persona, win, tries, killer, bossMet[], bossBeat[], secim{murat,mudur,boss}, agenda, curse, twist, relDelta, flags[]`. Eski kayıtta boştur, göç gerekmez; `y.*` koşulları tutmaz, satır susar.
2. **`Cond` genişler, yalnız yapısal alanlarla:** `yWin`, `yBoss`, `yBeat`, `yPick{sahne: seçim}`, `yCurse`, `yAgenda`, `personaChanged`, `relDelta{eksen: Range}`, `flag` (artık yazılır). Satırın görülme günü tutulur, `cd` hub/cut kanallarında **oyun günü** birimindedir.
3. **Seçim sırası:**
   1. koşullar
   2. `once` / `cd`
   3. en yüksek `pri` bandı: 3 olay, 2 bağlam, 1 persona, 0 dolgu. Kanalın `soft` olasılığı korunur.
   4. bant içinde **özgüllük çarpanı** (koşul sayısı) × ağırlık × tazelik
   5. katman tohumu (determinizm)
4. **Son kullanma.** `y.*` koşulları yalnız bir sonraki oyun gününde tutar. Aynı günün yeniden denemesinde `tries`/`lastDeath` geçerlidir. Bayat tepki yok.
5. **Bütün sahneler tek seçiciden geçer:**
   - Seçim sahnelerinde seçenek **kimliği ve etkisi sabit** (`listen`/`a`/`b`/`cut` → `fx`). Açılış, etiket ve tepki havuzdan gelir.
   - VS sırası: koşullu boss lafı (`pri ≥ 1`) → boss×persona çift havuzu (`Line` + `then`) → yedek.
   - Ev paneli, yolculuk, varış ve akşam `cut` kanalına taşınır.
6. **Olay zinciri.** Seçimin `fx`'i süreli bayrak yazar, ertesi günün `pri 3` satırı bu bayrağı okur. Mekanik etki `choices-v2.md`'de kalır.
7. **Kabul ölçütü (bot, Vitest):** 15 günlük Hikâye × 200 tohum.
   - Ana sahnede aynı satırın 5 gün içinde tekrarı ≤ %5.
   - Ölü satır 0.
   - Bayat olay satırı 0.
   - `pri 3` payı %25–50.
   - Aynı girdi → aynı satır.
8. **Metin onayı değişmez.** Narrative taslağı `approvals/`'a yazar, CEO ikinci gözdür, Cenk'e rapor edilir.

## Sonuçlar

- **Artı:** yeni motor yok, tek seçici ve tek hafıza korunur. Narrative, kod değiştirmeden koşul hücresine satır ekler (Valve'ın "yazarı güçlendir" hedefi). Çeşitlilik içerikle ölçeklenir.
- **Eksi:** kayıt şeması büyür (7 günlük defter, küçük). Seçim sahnelerinin metin kaynağı `choices.json`'dan satır paketlerine taşınır, `choices` testlerinde regresyon riski var. İçerik ihtiyacı dalga 1'de (Pınar) ~150 satır.
- **Risk:** olay satırı her gün baskın çıkarsa "dün" konuşması da tekrar gibi gelir. Bunu `soft` ve olay payı tavanı dengeler.

## Değerlendirilen seçenekler

- **Sahne başına ayrı seçici yazmak** (bugünkü `freshPick` yolları): ADR 0017'nin birleştirme kararına ters. Reddedildi.
- **Tam dallanan diyalog ağacı:** kombinasyonel patlama. Reddedildi.
- **Anlık LLM satır üretimi:** onay akışı, kırmızı çizgi denetimi ve determinizm bozulur. Reddedildi.
- **Yalnız havuzu büyütmek (fact eklemeden):** tekrar azalır ama "dünü hatırlama" isteği karşılanmaz. Yetersiz.
