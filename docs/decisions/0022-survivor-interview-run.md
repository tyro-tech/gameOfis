# 0022. Survivor = Mülakat Günü: tek run, takvimsiz; takvime bağlı her şeyin eşlemesi

- Durum: Kabul edildi
- Tarih: 2026-12-17 · Karar veren: Cenk (2026-12-17; `docs/design/survivor-mode.md` approved, §12) · Yazan: Engineer (Survivor aşama 1)
- İlgili: ADR 0016 (oyun akışı, mod = yapılandırma, sürümlü kayıt; bu ADR onu daraltır, yerine geçmez), ADR 0018 (saat kilidi, boss karşılaşması), ADR 0019 (çay ocağı), ADR 0021 (Gün Defteri), `docs/design/survivor-mode.md` §2, §3, §6, §10, §11, araştırma `docs/design/research/2026-12-17-survivor-meta.md`

## Bağlam

Survivor bugüne kadar Hikâye'yle aynı iskeleti kullanıyordu: Pazartesi–Cuma takvimi, 3 hafta, gün kuralı, haftalık ölçek
(`weekScale`), Cuma'dan sonra hafta sonu Özlük'ü, 3. hafta Cuma finali (R20) ve ondan açılan Performans Notu. F4H
(şema 8) Hikâye ile Survivor'a ayrı takvim verdi (`systems/calendar.ts`). Cenk 2026-12-17'de Survivor'ı tek bir
**mülakat günü** yaptı: 10 dk'lık tek run, kendi saat senaryosu, 18:00'de kaçınılmaz son boss "Sizi Ararız". Run'lar
arasında takvim ilerlemez. Gündem kalır. Lanet ve Performans Notu Survivor'dan çıkar; 4. aşamada yerlerine Aday Beyan
Formu gelir.

Takvime bağlı her şey ya yeni yapıya eşlenmeli ya Survivor'da kapanmalı. Kural: **oyuncunun kazandığı hiçbir şey
kaybolmaz; bugün açık olan açık kalır.** Hikâye'nin takvimi aynen kalır (Hikâye şu an kapalı, ama bozulmamalı).

## Karar

1. **Run = tek mülakat günü** (`RunConfig.iv`). Mod `survivor` kalır, yeni mod açılmaz. Kural tablosuna
   `interview` girer (`run-result.ts ruleOf`: `cfg.iv` → `interview`), kayıt etkisi tek yerden
   (`interview-result.ts applyInterviewEnd`). Bayrak `survivor.json on` (varsayılan açık). `?iv=1` açar, `?iv=0`
   kapatır. `?test`'te varsayılan kapalı: eski headless testler ve bot takvim motorunu ölçmeye devam eder.
2. **Takvime yazılmaz.** `day`, `tries`, `next`, `lastTwist`, `cal`, Gün Defteri, `finale`, twist ve ertesi gün etkisi
   yok. Run sonu `iv` dilimi (`runs`, `done`, `sizi`, `best`), genel sayaçlar (`runs`, `wins`, `fesih`, `kills`,
   `gold`, `earned`, `stats`) ve hedef sayaçları yazılır. Kayıt şeması değişmez: `iv` isteğe bağlı alan, eski
   kayıtta yok = sıfır (`ivOf` bozuk değeri onarır). Göç adımı ve yeni fixture gerekmez. Kayıtta silinen ya da
   anlamı değişen alan yok.
3. **Saat:** `survivor.json scale` 1,5 (10 dk). Survivor'da boss saati tutmaz (`boss` kilidi yok, `lead` kilidi yok).
   Yenilmeyen boss çekilmez, kovalar (`bosses.ts` leave ve m55 kendini yok etme `!s.iv`). Kilitçioğlu (`m55`) saati
   en çok `m55Cap` (20) gerçek sn tutar. 18:00 = "mülakat tamamlandı". Saat 18:00'de kalır, Sizi Ararız gelir.
4. **Saat senaryosu veride** (`survivor.json`):
   - yarım saat satırları; en az düşman sayısı ve doğuş aralığı;
   - 7 imza olay, 3 elit, nefes satırları;
   - boss saatleri: 4 boss 11:00–16:15, mülakatçı 17:30. Sırayı tohum seçer (Açık Ofis).
   - Gün olayları T21 boss sessizliğine takılmaz: `boss-hush.ts PASS_DO` = boss, end, iv, elite. Bu olaylar kart
     değil doğuştur, uyarı rozetleri kendilerine aittir ve tablo saatinde başlamaları gerekir.
5. **Formasyonlar** mevcut `waves`/`gate-door`/`boss-density` yapısının üstüne gelir: `sweep` (tek kapı, düz geçiş),
   `ring` (ekran dışı kurulum, 1,5 sn önce yer işareti, boşluk ≥ 80, hareket yönünde açılır). Uyarı rozeti grup
   görüşe girmeden 1,2 sn önce yanar.

### Takvim eşlemesi

| Takvime bağlı şey | Bugün (Hikâye ve eski Survivor) | Mülakat Günü (Survivor) | Gerekçe |
| --- | --- | --- | --- |
| `calendar.ts` kapsamı | `story` / `survivor` iki takvim, üst düzey alanlar oynanan kapsamın | Survivor takvimi **donar**: okunur, yazılmaz. `story` aynen | Hikâye bozulmaz. Mülakat kapanırsa (`?iv=0`) eski Survivor kaldığı günden sürer, kayıp yok |
| Gün kuralları (Salı yavaş, Çarşamba kuyruk 24, Perşembe toplantı, Cuma GM ×1,5) | `DAYRULE[dayIdx]` | Yok: kural `pzt` (nötr), gün başlığı banner'ı yok | Gün yok. Değişkenlik saat senaryosundan ve gündemden gelir |
| `weekScale` haftalık ölçek | Hafta + gün eğrisi | `weekScale(1)` sabit. Dalga tip havuzu da hafta 1 | Zorluk tırmanışı run içinde (§2.3 satırları). Hafta yok. 2. hafta tipleri (Onay Salih, CC Sinan) saat senaryosuna Designer ekler |
| Gündem | Sabah planı, ilk gün yok | Kalır: run başında, `layerRng('agenda')`, dünkü gelmez. İlk mülakatta yok | Cenk kararı 3. "İlk gün yok" kuralı ilk mülakata eşlenir |
| Lanet (Mesai Kartı) | `CURSE_FROM_RUNS` sonrası 2 lanet + Lanetsiz | **Yok** (`sv.curse` run sonunda temizlenir) | Cenk kararı 3. 4. aşamada Aday Beyan Formu |
| Performans Notu (R20) | Finalden sonra açılır, Not N | **Yok** (`grade` 0). Kayıttaki not ve rozetler durur | Cenk kararı 3. Kazanılan rozet silinmez, Hikâye'de geçerli |
| Survivor finali (R20) | 3. hafta Cuma kazancı → final, `finale` yazılır | **Yok**. Yerine 18:00 Sizi Ararız (her run'ın sonu) | Takvim yok, final her run'da. `finale` alanı silinmez: bugün final görmüş oyuncunun Not'u ve rozeti kalır |
| Fazla Mesai kilidi ("ilk Cuma kazancı", `friWins` ≥ 1 → `ot.open`) | Cuma 18:00'e ulaşmak | **18:00'e ulaşmak + mülakatçıyı (17:30 boss'u) yenmek** → `friWins++`, `markOtUnlock` | Cuma = haftanın zor günü + GM. Karşılığı günün zor sonu (mülakatçı, can ×`finalHp`). Açılmış kilit kapanmaz |
| Persona açılım koşulları (`unlocks.ts`) | `runs`, `wins`, `fesih`, `friWins`, `bestKills`, `bestPay` | Aynı sayaçlar: run = mesai, 18:00 = kazanç, ölüm = fesih, Erhan'ın "bir Cuma" = yukarıdaki `friWins` | Sayaç anlamı korunur, açık olan açık kalır. İpucu metni ("Bir Cuma mesaisini bitir") Survivor'da yanlış okunur. Narrative'e soru |
| Hafta sonu dükkânı / Özlük | Cuma kazancından sonra Hafta Sonu (geri sayım) | Run sonunda yok. Özlük başlıktan açılır (bugünkü menü kipi) | Hafta yok. Harcama yolu aynı, `gold` kalır |
| Çay ocağı (ADR 0019, tutanak → ÇAY OCAĞI) | Takvimli modlarda tutanaktan sonra | Yok. Tutanakta TEKRAR BAŞVUR + Ana menü | Ocak gün arası sahnesi. Mülakatta "gün arası" yok. Hikâye'de aynen |
| Ara sahneler (05:40 prolog, sabah, MID, akşam) | Takvime göre | Yok. Yerine mülakat kartı (§6) | Cenk: Hikâye'nin prologu Survivor'da açılmaz |
| Murat Bey ziyareti, seçimler (Faz E) | Gün ve sahneye göre | Saat senaryosunda yok (aşama 1) | Seçim günleri takvime bağlı. Designer senaryoya eklerse gelir |
| R13 boss gündem maddesi ("Ertelendi" kaydırır) | `pickBossMods` gün/hafta | Yok | Boss saatleri sabit olmalı (§2.3 kabul 1) |
| Gün Defteri (ADR 0021) | `applyDayEnd` yazar | Yazılmaz | Takvim günü yok. Diyalog "dün" koşulları Hikâye'de |
| Sicil | Genel sayılar | Ek: "Mülakat" (tamamlanan/toplam), "Sizi aradık." rozeti (sayaç) | Cenk kararı 4 (kozmetik sonraki aşamada) |
| VS sayacı (`bossMet`, mod başına) | `survivor:<boss>` | Aynı anahtar | Mülakat Survivor modudur |

### ADR 0016 ile ilişki

Mod = yapılandırma ilkesi korunur. Mülakat ayrı bir mod değildir: `RunConfig.iv` ile run kuralı değişir
(`ruleOf` → `interview`). Akış makinesi değişmez. `retry` olayı `iv` taşır. Tutanakta ocak/dükkân dalı yoktur.
Sürümlü kayıt ilkesi gereği yeni şema açılmaz: alan isteğe bağlıdır, anlamı yenidir, eskisi bozulmaz.

## Sonuçlar

- Survivor'da takvim, gün kuralı ve haftalık ölçek yok. Hikâye'nin takvimi, finali ve Notu aynen. `?iv=0` eski
  Survivor'ı (takvimli) geri getirir: aynı kod yolu, kayıp yok.
- Denge kapısı (`balance:gate`): Survivor satırları "Mülakat <profil>" oldu (bot `IV=1`, `balance.json
  targets.survivor`, §2.1 ve §2.3 kabul ölçütleri). Eski gün satırları takvim motorunu ölçer. Nöbetçi onları koşar,
  hızlı/tam kapıya `GATE_DAYS=1` ile girerler. Fazla Mesai satırları aynen.
- Açık kalan tasarım soruları (Designer/Narrative) aşama 1 raporunda listelendi: Erhan ipucu metni, 2. hafta
  düşman tipleri, Murat/seçim sahneleri, boss canının 10 dk tempoya uyumu, ilk mülakatta gündem yok.
