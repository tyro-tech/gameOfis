# 0021. Dinamik diyalog kuralları: Gün Defteri, "dün" koşulları, özgüllük + öncelik, son kullanma

- Durum: Kabul edildi
- Tarih: 2026-12-12 · Karar veren: Cenk (2026-12-12, "önerilerini yapalım") · Yazan: Ar-Ge (research-analyst), T12; kabul ve sözlük: Game Designer, T16
- İlgili: ADR 0017 (satır motoru; bu ADR onu genişletir, yerine geçmez), ADR 0019 (çay ocağı), `docs/design/choices-v2.md` (seçim etkileri), araştırma `docs/design/research/2026-12-12-dynamic-dialogue.md`, **fact sözlüğü ve sahne matrisi `docs/design/dynamic-dialogue-facts.md`** (alan adı, ömür, sayı için tek kaynak)
- Dayanak: Valve dinamik diyalog (Ruskin, GDC 2012: fact + kural + en özgül eşleşme), Hades (öncelikli olay havuzu, dolgu), storylet/salience (Short, Kreminski); `dialogue-systems` skill

## Bağlam

Cenk (T12): Hikâye modunda her gün aynı laflar dönüyor. Prolog, yolculuk, varış, Murat Bey, çay ocağı ve boss girişi önceki güne, yapılanlara ve güne göre değişmeli. Seçimli konuşmalar da değişmeli.

ADR 0017'nin motoru (`systems/lines/`: `when`, `pri`, `once`, `cd`, kalıcı hafıza, katman tohumu) bunu yapabilir, ama:

1. **Seçim sahneleri motoru kullanmıyor.** `choices.json v2.scenes.*.text` sahne başına tek metin.
2. **Boss VS kartında sabit çift motoru eziyor.** `vs-lines.ts vsSay`, `bossQuote`'un koşullu seçimini her zaman eziyor; 55 çift, çift başına 1 satır var.
3. **"Dün" kaydedilmiyor.** `secim` gün sonunda siliniyor. Kazanılan gün, yenilen boss ve dünkü lanet için gün bazında kayıt yok. `Cond.flag` ve `Effect.flag` şemada var ama yazan yok.
4. **Sabah, varış ve akşam panelleri motorun dışında.** Ya `freshPick` ile seçiliyor ya `gün % n` ile sıralanıyor, havuzlar da sığ.

## Karar

Cenk'in kararları (2026-12-12; T12 açık soruları):

1. **Seçenek metinleri de her gün değişir.** Açılış, seçenek etiketi ve tepki havuzdan gelir; seçeneğin kimliği (`listen`/`a`/`b`/`cut`) ve etkisi (`fx`) sabittir.
2. **Önce Hikâye.** Dinamik muhabbet dalga 1'de yalnız Hikâye modunda okunur; Survivor ve Fazla Mesai sonra. Gün Defteri Hikâye ve Survivor takviminde yazılır, Survivor açılınca kod değişmez.
3. **Tekrar hedefi:** aynı ana sahnede 5 oyun günü içinde aynı satır ≤ %5.
4. **Seçim süresi 10 sn** (T14 uygular); ayarlara "süresiz" seçeneği (ayrı kart).
5. **Dünkü olay ertesi güne hafif mekanik etki taşıyabilir.** Dalga 1'de tek örnek: "Lafı kes" → bayrak `murat.kus` → ertesi gün çay yarım (mevcut `muratkus` değeri). Ayrıntı sözlük §2.
6. **Gün Defteri son 7 günü tutar** (takvim başına).

Kural (T12 önerisi, sözlükle kesinleşti):


1. **Gün Defteri.** Kayıtta `lines.days`: takvim başına son 7 günün halka arabelleği. Her `applyDayEnd` o günün kaydını günceller (`tour, day, week, dow, persona, win, tries, killers[], bossMet[], bossBeat[], pick{murat,mudur,boss}, agenda, curse, twist, relDelta, flags[]`). Eski kayıtta boştur; `y.*` koşulları tutmaz, satır susar. Şema +1 yalnız eski sekme koruması için (sözlük §4).
2. **`Cond` genişler, yalnız yapısal alanlarla:** `yWin`, `yTries`, `yKiller`, `yBoss`, `yBeat`, `yPick{sahne: seçim}`, `prevPick{sahne: seçim}` (sahnenin bir önceki oynanışı; müdür ve boss sahnesi art arda iki gün gelmediği için), `yCurse`, `yAgenda`, `personaChanged`, `relDelta{eksen: Range}`, `flag` (artık yazılır), `winStreak`, `beaten{boss: Range}`. Ölü alan `lastBoss` silinir. Satırın görülme günü tutulur, `cd` hub/cut/bossIntro/seçim kanallarında **oyun günü** birimindedir.
3. **Seçim sırası:**
   1. koşullar
   2. `once` / `cd`
   3. en yüksek `pri` bandı: 3 olay, 2 bağlam, 1 persona, 0 dolgu. Kanalın `soft` olasılığı korunur.
   4. bant içinde **özgüllük çarpanı** (koşul sayısı) × ağırlık × tazelik
   5. katman tohumu (determinizm)
4. **Son kullanma.** `y.*` koşulları yalnız bir sonraki oyun gününde tutar; `prevPick` sahnenin bir sonraki oynanışında bir kez. Aynı günün yeniden denemesinde bu satırlar `cd: 1` gün alır, `tries`/`lastDeath` satırları öne geçer. Bayat tepki yok.
5. **Bütün sahneler tek seçiciden geçer:**
   - Seçim sahnelerinde seçenek **kimliği ve etkisi sabit** (`listen`/`a`/`b`/`cut` → `fx`). Açılış, etiket ve tepki havuzdan gelir.
   - VS sırası: koşullu boss lafı (`pri ≥ 1`) → boss×persona çift havuzu (`Line` + `then`) → yedek.
   - Ev paneli, yolculuk, varış ve akşam `cut` kanalına taşınır.
6. **Olay zinciri.** Seçimin `fx`'i süreli bayrak yazar, ertesi günün `pri 3` satırı bu bayrağı okur. Mekanik etki `choices-v2.md`'de kalır.
7. **Kabul ölçütü (bot, Vitest; tam liste sözlük §5):** 15 günlük Hikâye × 200 tohum.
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
