---
title: Dinamik diyalog — her gün farklı muhabbet (literatür, envanter, plan; T12)
owner: research-analyst
status: draft
updated: 2026-12-12
---

# Dinamik diyalog: her gün farklı muhabbet (T12)

Hazırlayan: Ar-Ge (Kurumsal Hüseyin). İsteyen: Cenk (CEO kartı T12). Karar taslağı: [ADR 0021](../../decisions/0021-dynamic-dialogue-rules.md). Köşeli numara = kaynak (sonda), **[T]** = tahmin. Kod, denge sayısı ve oyun metni yok; örnek satırlar yalnız yer tutucu.

Cenk'in şikâyeti: Hikâye modunda her gün aynı laflar dönüyor. Prolog, metrobüs, işe giriş, Murat Bey, çay ocağı ve boss girişi (VS) önceki güne, yapılanlara ve güne göre değişmeli; seçimli (3'lü) konuşmalar da.

## Özet

Bilginize, iyi haber: motor zaten var. ADR 0017'nin satır motoru (`systems/lines/`: `when` koşulu, `pri` bandı, `once`, `cd`, kalıcı hafıza) Valve ve Hades'in kullandığı yapının aynısı [1][2][5]. Sorun motorda değil, üç yerde:

1. **Sahnelerin yarısı motoru kullanmıyor.** 10:30 Murat, müdür ve boss seçim sahnelerinin (`choices.json v2`) her birinde tek metin var, yani her gün birebir aynı. Boss VS kartında motor her gün farklı bir boss lafı seçiyor ama `vs-lines.ts` bunu sabit çiftle eziyor.
2. **"Dün" diye bir bilgi kaydedilmiyor.** Dünkü seçimler gün sonunda siliniyor (`secim = null`). Kazanılan gün, yenilen boss ve dünkü lanet için gün bazında kayıt yok.
3. **Havuzlar sığ.** Sabah ev paneli her hafta günü için 1 satır. Varışta persona başına 8 metin var, eve dönüşte `gün % uzunluk` sırası.

**En iyi 3 öneri:**

- **(1) Gün Defteri.** Son 7 günün olayları ve bu olaylara dayanan "dün" koşulları, son kullanma süresiyle birlikte.
- **(2) Bütün sahneler tek seçiciden geçsin.** VS'de sıra tersine dönsün: önce bağlama göre koşullu laf, sonra çift havuzu. Seçim sahnelerinde seçeneğin kimliği ve etkisi sabit kalsın, metni değişsin.
- **(3) Ölçülebilir hedef.** 15 günlük Hikâye'de aynı satır 5 gün içinde tekrar etmesin, bot ile ölçülsün.

İçerik ilk dalgası yalnız Pınar için ~150 satır **[T]**. Seçim penceresi için kanıta dayalı norm ~10 sn; Cenk'in "2 kat"ı buna denk düşüyor.

## 1. Literatür (kanıt)

| Kaynak | Ne yapıyor | Bize dersi |
| --- | --- | --- |
| **Valve, "AI-driven Dynamic Dialog"** (Elan Ruskin, GDC 2012) [1][2][3] | Dünya durumu, yüzlerce "fact" olarak bir sorguya konur. Binlerce kural (kriter listesi + cevap) arasından **en çok kriteri tutan, yani en özgül kural** kazanır, genel kurallar yedek kalır [2]. Satır söylenince hafızaya yazılır, sonraki kurallar "söylendi mi, kaç kez" diye bakar [3]. Yazar, kod değiştirmeden özel durum ve süregelen espri ekler [1]. | Özgüllük = koşul sayısı. Genel satır ile başla, özel olanı üstüne ekle; kapsama zorunluluğu yok [4]. |
| **Hades** (Supergiant) [6][7][8][9] | Durum tetikli, ağırlıklı olay havuzu (ör. can eşiğin altındayken ayrı karşılaşma) [6]. Hikâye olayları dolgudan **önce** gelir, dolgu tükenene kadar döner [7]. Supergiant Hades II yamalarında da "key event" önceliğini artırıyor [8]. | Öncelik bantları: olay > bağlam > dolgu. Dolgu havuzu derin olmalı (önceki notumuz: `2026-12-04-hades-vs-lessons.md`). |
| **Hades oyuncu sesi** [7] | Şikâyet: karakterler run'lar önce biten olaylara geç tepki veriyor, aynı tebriği iki kez ediyor. Savunma: satırı atlamak, içeriği kalıcı kaybettirir. | Olay satırının **son kullanma süresi** olsun (ör. "dün" satırı yalnız ertesi gün). Tebrik `once` olsun. |
| **Storylet / QBN** (Failbetter, Emily Short) [4][10] | Sayısal "quality" ile açılan küçük içerik parçaları; yeni içerik eklemenin yan etkisi az, çok yazarlı işe uygun [4]. Tasarım ekseni: önkoşul, tekrarlanabilirlik, seçim mimarisi [10]. | Bizim gündüz sahnelerimiz storylet: önkoşul + tekrar kuralı + seçici. |
| **Salience-based narrative** (Short) [4] | Sistem havuzdan "şu an en uygun" parçayı kendisi seçer (Ruskin, Firewatch). Risk: kötü sıralama, ağırlıkların deneme yanılmayla bulunması. Çare: çok sayıda rastgele koşu ile hiç çıkmayan ve fazla çıkan içeriği bulmak [4]. | Aşama C: bot ile tekrar oranı ve ölü satır ölçümü. |
| **Süreli seçim** (Telltale, Oxenfree, Indigo Prophecy) [11][12][13] | Telltale tarzında süre dolunca sessizlik de bir seçimdir [11]. Oxenfree oyunu durdurmaz, balon süre dolunca kaybolur [12]. Indigo Prophecy "birkaç saniye" verir, süre dolarsa oyun seçer [13]. Resmî saniye değeri yayımlanmamış. | Bizde süre dolunca "Cevap vermedin" zaten var. Süre açıkça sayıya bağlanmalı (bkz. §4). |
| **Okuma hızı** [14][15][16] | Yetişkin sessiz okuma ortalaması 238 k/dk (kurgu dışı) [14]. Türkçe MNREAD (basit cümle) ~190 k/dk [15]. Netflix Türkçe altyazı tavanı yetişkin 17 karakter/sn, çocuk 13 [16]. | Seçim penceresi = okuma + karar + dokunuş. |
| **Erişilebilirlik** [17][18] | Xbox XAG 116: süre sınırı yalnız zorunluysa olmalı, oyuncu ayarlayabilmeli (en az 10 kat) [17]. Life is Strange: Double Exposure'da "Longer Choice Times" seçeneği var [18]. | Ayarlarda "uzun seçim süresi" / "süresiz" seçeneği. |

## 2. Mevcut durum envanteri (repo, `main` 2026-12-12)

### 2.1 Sahne sahne: ne değişiyor, ne sabit

| Sahne | Kaynak | Ne değiştiriyor | Sorun |
| --- | --- | --- | --- |
| Prolog (ilk gün) | `MORNING` 6 panel × persona (`morning.json`, `flow.ts`) | yalnız persona | Bir kez görülür (`seenProlog`), sorun yok. |
| Sabah ev paneli (05:40) | `dayrule.json` `line`, hafta günü başına 1 | gün | **Her Pazartesi aynı cümle**, 3 haftada 3 kez. |
| Yolculuk (metrobüs vb.) | `commute.json` `factors` (11), `freshPick` + `hist` | sabah durumu, taze seçim | Değişiyor. Durum başına tek metin var, dünü bilmiyor. |
| Varış (çay ocağı/turnike/lobi/masa) | `arrive.json` + `dialog.json murat.talk`, `arrive.ts` | dünkü tür gelmez, taze seçim | Persona başına 2+3+3 metin, yaklaşık 2 haftada tekrar başlar **[T]**. |
| **10:30 Murat seçimi** | `choices.json v2.scenes.murat.text` | **hiçbir şey** | Açılış, 4 seçenek ve tepkiler her gün birebir aynı. |
| **Müdür seçimi** (gün 1, 3) | `v2.scenes.mudur.text` | hiçbir şey | Aynı. |
| **Boss seçimi** (gün 0, 2, 4) | `v2.scenes.boss.text` (yalnız `bedo`, `gm`) | boss | Boss başına tek metin. |
| Sahada Murat muhabbeti | `muhabbet.ts` + `muhabbet.json` | 13 etiket ad alanı (gün, lanet, gündem, dünkü twist, sabah, ruh hali, boss, saat, ziyaret, çay…), son 12 yasak, 24 hafıza, kalıcı | **İyi örnek.** Eksik: dünkü sonuç, dünkü seçim, ilişki bandı. |
| **Boss VS kartı** | `cuts.ts bossQuote` (motor: 11–13 satır + `tries`/`lastDeath` koşullu) → `ui/vs-intro.ts` → `vs-lines.ts vsSay` | motor değişken seçiyor… | …ama `vsSay` 5 boss × 11 persona = 55 sabit çifti **her zaman** önce koyuyor. Motorun seçtiği laf ancak yedekte görünür. Sonuç: aynı boss + aynı persona için her karşılaşmada aynı iki laf. |
| Çay ocağı (Hikâye, hub) | `lines/conditional.json` (~86 satır; `week`/`day`/`once`/`fesih`/`lastDeath`/`rel`) | gün, hafta, ölüm, ilişki | Hikâye ilerledikçe değişiyor. Dolgu az: Pınar cevabı 16, Murat dolgu 6. |
| Akşam dönüşü | `commute.json eve`, `pool[day % len]`; çıkış `dayIdx % 2` | gün sırası | Sıralı ve öngörülebilir, dünü bilmiyor. |

### 2.2 Kaydedilen "fact"ler (bugün)

- **Kalıcı:** `day`, `week` (`weekNo`), `tour`, `runs`, `wins`, `fesih`, `seenBoss`, `bossMet` (sayaç), `stats.boss` (kill/best), `stats.per` (persona), `rel` (murat/mudur/bedo, −5…+10), `gifts`, `tutum` (sahne → seçim → **toplam** sayı), `clues`, `tea`, `contract`.
- **Son gün:** `lines.fesih` (son kaybın nedeni, aynı nedenle seri, bugünkü deneme; kazanınca `null`), `lastTwist`/`next`, `morn`, `lastMood`, `lastArrive`, `hist` (gündem/sabah/varış taze seçim geçmişi).
- **Satır hafızası:** `lines.hist` (akış başına son id'ler), `lines.seen` (`once`/`seen`/`notSeen`).

### 2.3 Eksik fact'ler

| Eksik | Neden gerekli | Bugün |
| --- | --- | --- |
| Dünkü sonuç (kazandı/kaybetti) ve kaçıncı denemede | "Dün zor geçti" / "dün temiz çıktın" | Yalnız kayıpta `fesih.last` var, kazanç "dün" olarak tutulmuyor. |
| Dün yenilen / dün yenildiği boss | VS'de "dünkü rövanş", Murat'ın dedikodusu | `stats.boss` toplam sayaç, gün bilgisi yok. |
| Dünkü seçimler (Murat/müdür/boss: a/b/listen/cut) | "Dün beni dinlemedin" (olay → sonuç) | `secim` gün sonunda **siliniyor**; `tutum` yalnız toplam. |
| Dünkü gündem ve lanet | "Dün kamera vardı, bugün yok" | `curse` her sabah sıfırlanıyor; `hist.agenda` var ama gün etiketi yok. |
| Dünkü persona | Persona değişince "yeni yüz" | Yok (`prefs.persona` yalnız son tercih). |
| İlişki değişimi (dün ±) | Murat'ın küslüğü bir gün sürsün | `rel` değer olarak var, son değişim yok. |
| Satırın görüldüğü gün | `cd` gün biriminde ("5 gün gelmesin") | `lines.seen` tarihsiz; `cd` şemada var, gün birimi yok. |
| Olay bayrağı yazımı | "Olay sonucu yeni olay" zinciri | `Cond.flag` ve `Effect {flag}` şemada var, **yazan yok** (ADR 0017 adım 5). |

## 3. Boşluk analizi ve öneri (Valve + Hades karışımı)

Yeni motor yok; ADR 0017'deki tek seçici (`pickLine`) genişletilir. Öneri dört parçadan oluşuyor.

### 3.1 Gün Defteri (fact deposu)

Kayıtta `lines.days`: son 7 günün halka arabelleği. Gün sonunda (`applyDayEnd` / `noteShift`) tek kayıt yazılır:

```
{ day, week, persona, win, tries, killer, bossMet[], bossBeat[], secim{murat,mudur,boss}, agenda, curse, twist, relDelta{murat,mudur,bedo}, flags[] }
```

Seçici bağlamı buradan türetilir: `y.*` dün, `d2.*` iki gün önce, sayaçlar (`streakWin`, `bossBeatCount`). Şema yalnız yapısal alan kullanır, `eval` yok (ADR 0017 ilkesi).

### 3.2 Fact sözlüğü (koşul alanları; mevcutlar korunur)

| Fact | Örnek koşul | Var mı |
| --- | --- | --- |
| `mode`, `persona`, `week`, `day` (hafta günü), `tour` | Hikâye, Pınar, hafta 2, Salı | var |
| `tries`, `fesihToday`, `lastDeath`, `deathStreak` | bugün 2. deneme, Hayro'ya üst üste 2 | var |
| `rel.murat` / `rel.mudur` / `rel.bedo` | Murat ≥ 6 | var |
| `seen` / `notSeen` / `once` | ilk tanışma bir kez | var |
| `tags` (muhabbet ad alanları: `curse`, `agenda`, `mod`, `morn`, `mood`, `time`, `visit`, `tea`) | `curse:kamera` | var |
| **`yWin`** dün kazandı mı | `yWin: false` | yeni |
| **`yBoss` / `yBeat`** dün karşılaşılan / yenilen boss | `yBeat: ['kuyruk']` | yeni |
| **`yPick`** dünkü seçim | `yPick: { murat: 'cut' }` | yeni |
| **`yCurse` / `yAgenda`** | `yCurse: ['kamera']` | yeni |
| **`yPersona`** dünkü persona (değişti mi) | `personaChanged: true` | yeni |
| **`relDelta`** dünkü ilişki değişimi | `relDelta.murat ≤ −1` | yeni |
| **`flag`** olay bayrağı (`fx` yazar, süreli) | `flag: ['murat.kustu']` | şema var, yazan yok |
| **`ago`** satırın görüldüğü günden beri geçen gün | `cd` gün biriminde | yeni (görülme günü) |

### 3.3 Seçim kuralları

1. **Özgüllük (Valve):** bant içinde koşulu çok olan satır öne geçer. Bugünkü `w` ağırlığına "koşul sayısı" çarpanı eklenir.
2. **Öncelik bantları (Hades):**
   - `pri 3` olay: dünkü sonuç, dünkü seçim, zincir bayrağı. `once` ya da kısa `cd`, **son kullanma 1 gün**.
   - `pri 2` bağlam: hafta günü, lanet, gündem, ilişki bandı.
   - `pri 1` persona.
   - `pri 0` dolgu.

   Bugünkü yumuşak tercih (`soft`: bark %75, npc %80) korunur. Böylece olay satırı her gün baskın çıkmaz, dolgu da duyulur.
3. **Son kullanma (stale guard):** `y.*` koşulları yalnız oyun günü bir sonraki güne geçtiyse ve araya başka gün girmediyse tutar. Hades oyuncu şikâyetinin çaresi [7]. Aynı gün içinde yeniden denemede (Fesih) "dün" değil `tries` satırları çalışır.
4. **Tekrar önleme:**
   - Sahne başına `cd` gün biriminde: ana sahne satırı 5 oyun günü gelmez **[T]**.
   - Tebrik/tepki satırları `once`.
   - Dolgu taze seçimle döner (`freshPick` zaten var).
   - Havuz tükenirse susmak yerine en eski satır gelir. Bugün `ban` bunu yapıyor.
5. **Olay → sonuç zinciri:** seçimin `fx`'i bayrak yazar (ör. "lafı kesti"). Ertesi gün `pri 3` bir satır bayrağı okur, ilişki sayısını değiştirmez. Mekanik etki Bedo'nun `choices-v2.md` tablosunda kalır, metin yalnız hatırlar.
6. **Determinizm:** rastgelelik bugünkü katman tohumuyla (`layerRng`): aynı kayıt aynı satırı verir. Test ve tekrar oynatma bozulmaz.

### 3.4 Sahne bazında uygulama

- **Seçim sahneleri (Murat 10:30, müdür, boss):**
  - Seçenek **kimlikleri ve etkileri sabit** kalır (`listen`/`a`/`b`/`cut` → `fx`). Oyuncu "dinle = dedikodu" bağını öğrenir, bu bozulmamalı.
  - **Açılış cümlesi, seçenek etiketi ve tepki** havuzdan seçilir (`hub`/`cut` kanalı, `then` ile tepki).
  - Etiket değişse bile niyeti tanınmalı: altta `show` etki kartı zaten var.
- **Boss VS:** sıra `bossQuote` koşullu satırı (`pri ≥ 1`: ilk karşılaşma, tekrar, dün yenildin/yendin, Cuma) → boss×persona **çift havuzu** (bugünkü 55 çift, her biri 1 satır; havuz 3'e çıkar) → yedek. Çiftler `Line` + `then` biçimine çevrilir. Karışık çift yok kuralı korunur.
- **Ev paneli / yolculuk / varış / akşam:** bugünkü `freshPick` yolu motora taşınır (`cut` kanalı). Yolculuk için `morn` × `yWin` gibi iki boyutlu bağlam yeterli.
- **Çay ocağı:** zaten motor üzerinde. Yalnız `y.*` koşulları ve dolgu derinliği eklenir.

### 3.5 İçerik hedefi (sahne × varyant; Hikâye 15 gün, dalga 1 yalnız Pınar)

Hesap: bir sahne 15 günde en çok 15 kez görülür. "5 günde tekrar yok" için en az 5 genel satır ve bunun üstüne bağlam/olay satırları gerekir. Rakamlar **[T]**, Narrative hacim planı (`narrative/2026-12-04-line-volume-plan.md`) ile uzlaştırılmalı.

| Sahne | Dolgu (pri 0–1) | Bağlam (pri 2) | Olay (pri 3) | Toplam (Pınar) |
| --- | --- | --- | --- | --- |
| Murat 10:30 açılış | 6 | 5 (gün) + 3 (ilişki bandı) | 6 (dün kazandı/kaybetti, dünkü seçim ×4) | ~20 |
| Murat seçim etiketleri + tepkileri | 4 seçenek × 2 etiket | — | 4 × 2 tepki | ~16 |
| Müdür seçimi (gün 1, 3) | 3 | 2 | 3 | ~8 |
| Boss VS (5 boss) | 5 × 2 yeni çift | 5 × 1 (Cuma/ilk) | 5 × 2 (dün yendin/yenildin) | ~25 |
| Ev paneli 05:40 | 5 gün × 2 | — | 4 (dünkü sonuç/lanet) | ~14 |
| Yolculuk | 11 durum × 1 ek | — | 4 | ~15 |
| Varış | +2 / tür (4 tür) | — | 4 | ~12 |
| Çay ocağı dolgu | 10 | — | 6 | ~16 |
| Akşam dönüşü | 4 | — | 4 (bugün kazandı/kaybetti) | ~8 |
| **Toplam** | | | | **~134–150** |

Dalga 3 (diğer 9 persona, Survivor): sahne çerçeveleri persona-bağımsız (`{HITAP}`) yazılırsa persona başına yalnız VS çiftleri ve 4–6 tepki eklenir, persona başına ~40 **[T]**.

### 3.6 İçerik üretim akışı

1. Bedo fact sözlüğünü ve sahne başına koşul matrisini yazar (bu tablonun kesinleşmiş hâli).
2. Narrative (Pınar) matris hücresi başına satır yazar (`/gameOffice-line`, `gameOffice-dialogue` skill). Taslak `docs/production/approvals/`'a gider, commit edilmez.
3. CEO ikinci göz: kurallar, ton ve **tekrar** kontrolü. Yeni kontrol: aynı hücrede iki satır aynı vuruşu taşımasın.
4. Satırlar `lines/*.json`'a id ile girer (`npm run game:lines-ids`). Doğrulayıcı (`content.test.ts`) yeni koşul alanlarını tanımalı.
5. Cenk'e rapor: kısa liste + onay dosyası yolu. Sınırda kalan içerik Cenk'e sorulur.

## 4. Seçim penceresi süresi (norm)

- **Bugün:** `choices.json v2.answerMs` = 5000 ms (T10: 3500). Murat ve müdür sahnesinde açılış + 4 etiket = 144–145 karakter, 21 kelime (ölçüm: `choices.json`).
- **Okuma süresi:** 17 kr/sn'de (Netflix TR yetişkin [16]) 8,5 sn. 190 k/dk'da (TR MNREAD [15]) 6,6 sn. 238 k/dk'da [14] 5,3 sn.
- **Karar + dokunuş:** +1,5–2 sn **[T]**.
- **Sonuç:** 5 sn okuma süresinin bile altında kalıyor. **Norm 9–11 sn; önerilen 10 sn**, yani Cenk'in "2 kat"ı.
- **Formül önerisi (ayrı kart için):** `answerMs = clamp(karakter / 17 + 2 sn, 8 sn, 14 sn)`. Metin havuzdan geldiği için süre metinle birlikte ölçeklenir.
- **Erişilebilirlik:** Ayarlarda "Uzun seçim süresi" (×2) ya da "süresiz" seçeneği (XAG 116 [17], LiS [18]). Varsayılan süre adrenalin temposunu korur.

## 5. Aşamalı plan

| Aşama | İş | Rol | Süre **[T]** | Risk |
| --- | --- | --- | --- | --- |
| **A1** | Fact sözlüğü + sahne koşul matrisi (§3.2, §3.5 kesinleşir) | Game Designer (Bedo) | 0,5 gün | Sözlüğün şişmesi. Çare: yalnız bir sahnenin okuduğu fact girer. |
| **A2** | Gün Defteri (`lines.days`), `Cond` genişlemesi (`yWin`, `yBoss`, `yBeat`, `yPick`, `yCurse`, `relDelta`, `flag`), gün birimli `cd` (görülme günü), özgüllük çarpanı, son kullanma | Engineer (İbrahim) | 1,5–2 gün | Kayıt şeması artar → göç (`save-migrate`). Eski kayıtta defter boş, `y.*` tutmaz, susar. |
| **A3** | Seçim sahneleri ve VS'nin motordan geçmesi (seçenek kimliği/etkisi sabit), `vsSay` sırasının düzeltilmesi, `fx` bayrak yazımı | Engineer | 1 gün | `choices` etkilerinde regresyon. Bugünkü testler (`choices-v2.test.ts`, `vs-lines.test.ts`) yeşil kalmalı. |
| **B1** | İçerik dalga 1: boss VS + Murat 10:30 + müdür (Pınar, ~70 satır) | Narrative (Pınar) → CEO onay | 1 gün + onay | Ton tekrarı ve kırmızı çizgi. Onay akışı aynen. |
| **B2** | Dalga 2: ev paneli, yolculuk, varış, çay ocağı, akşam (Pınar, ~70 satır) | Narrative → CEO | 1 gün + onay | Ara sahnenin uzaması. Panel ≤ 90 karakter kuralı korunur. |
| **B3** | Dalga 3: diğer personalar (VS çiftleri + tepkiler) | Narrative → CEO | persona başına 0,5 gün | Hacim. Önce Hikâye'de oynanabilir personalar. |
| **C1** | Tekrar ölçer bot (Vitest, saf): 15 günlük Hikâye × 200 tohum, rastgele sonuç ve seçimle | QA (Serkan) | 0,5–1 gün | Test kırılganlığı. Tohum sabit tutulur. |
| **C2** | Cenk telefonda 1 hafta oynar (`game:phone`), "aynı lafı gördüm" notu | Cenk + UX (Erhan) | 1 hafta (takvim) | Öznel. C1 sayılarıyla birlikte okunur. |
| Ayrı kart | Seçim süresi 10 sn + erişilebilirlik ayarı (§4) | Engineer + UX | 0,5 gün | Tempo. Bedo'nun nefes payı kuralı. |

**C1 ölçütleri (kabul):**

- **Tekrar oranı:** her ana sahnede (VS, Murat 10:30, ev paneli) aynı satırın önceki 5 oyun günü içinde görülme oranı ≤ %5. Aynı gün yeniden denemede ≤ %20.
- **Ölü satır:** 200 tohumda hiç çıkmayan satır = 0. Koşulu imkânsız satır doğrulayıcıda yakalanır.
- **Bayat olay:** `pri 3` satırların %100'ü olayın ertesi günü çıkar. 2+ gün sonra çıkan = 0.
- **Olay payı:** bir sahnede `pri 3` satırın görünme oranı %25–50 **[T]**. Her gün "dün" konuşması da yorar.
- **Determinizm:** aynı kayıt + aynı tohum → aynı satır.

## 6. Yapmayalım

- **Anlık LLM ile satır üretimi:** onay akışını (taslak → CEO → JSON) ve kırmızı çizgi denetimini delip geçer, deterministik değildir. Repo public, metin onayı ekipte.
- **Tam dallanan diyalog ağacı:** kombinasyonel patlama [4]. Storylet + seçici aynı çeşitliliği çok daha ucuza verir.
- **Her olaya tepki:** bayat ve yinelenen tepki Hades'te en çok şikâyet edilen konu [7]. Son kullanma süresi ve olay payı tavanı şart.
- **Seçeneğin etkisini her gün değiştirmek:** oyuncu seçimi öğrenemez. Metin değişir, etki sabit kalır.
- **Zamanlayıcıyı tamamen kaldırmak (varsayılan olarak):** adrenalin tempo kararına ters düşer. Kaldırma yalnız erişilebilirlik seçeneği olarak sunulur.
- **Rakip satırı ya da karakteri uyarlamak:** yalnız mimari alınır. Valve ve Hades metni ya da yapısı kopyalanmaz.

## 7. Açık sorular (Cenk)

1. Seçim sahnelerinde **seçenek etiketleri** de değişsin mi, yoksa yalnız Murat'ın açılışı ve tepkisi mi? (Öneri: ikisi de, etki sabit.)
2. Dinamik muhabbet **yalnız Hikâye**'de mi, yoksa Survivor/Fazla Mesai'de de mi? (Öneri: motor her yerde; dalga 1 içeriği Hikâye/Pınar.)
3. Tekrar hedefi: "5 günde ≤ %5" yeterli mi, yoksa "15 günde sıfır tekrar" mı? (Sıfır tekrar için içerik ~2 katına çıkar **[T]**.)
4. Seçim süresi: 10 sn sabit mi, metne göre formül (8–14 sn) mü? Ayarlarda "süresiz" seçeneği olsun mu?
5. Olay zinciri ertesi güne **mekanik** etki de taşısın mı (ör. Murat küs → çay yok), yoksa yalnız metin mi? (Bugün `rel` ve hediye zaten mekanik.)
6. Gün Defteri kaç gün tutsun? (Öneri: 7. Hafta sonu dükkânı "geçen hafta" diye özetleyebilir.)

## Kaynaklar

1. GDC Vault, Elan Ruskin, "AI-driven Dynamic Dialog through Fuzzy Pattern Matching. Empower Your Writers!" (GDC 2012). https://gdcvault.com/play/1015317/AI-driven-Dynamic-Dialog-through · slaytlar: https://cdn.fastly.steamstatic.com/apps/valve/2012/GDC2012_Ruskin_Elan_DynamicDialog.pdf
2. Emily Short, "GDC 2012 talk on dynamic dialogue" (2012-03-16). https://emshort.blog/2012/03/16/gdc-2012-talk-on-dynamic-dialogue/
3. Game Developer, "Creating Behaviours with Fuzzy Pattern Matching". https://www.gamedeveloper.com/game-platforms/creating-behaviours-with-fuzzy-pattern-matching
4. Emily Short, "Beyond Branching: Quality-Based, Salience-Based, and Waypoint Narrative Structures" (2016-04-12). https://emshort.blog/2016/04/12/beyond-branching-quality-based-and-salience-based-narrative-structures/
5. ADR 0017 (repo): `docs/decisions/0017-data-driven-dialogue.md`; önceki not `docs/design/research/2026-12-04-hades-vs-lessons.md`.
6. Game Developer, "How Supergiant weaves narrative rewards into Hades' cycle of perpetual death" (Kasavin). https://www.gamedeveloper.com/design/how-supergiant-weaves-narrative-rewards-into-i-hades-i-cycle-of-perpetual-death
7. Steam topluluğu (oyuncu sesi), Hades, "THE DIALOGUE HAS SOME PROBLEMS!" (2020-12-09). https://steamcommunity.com/app/1145360/discussions/0/2987539784417139179
8. Siliconera, Hades II yama 2 notları (2026-04-15): "increased priority of key events". https://www.siliconera.com/?p=1114705
9. GameSpot, "Hades writer explains script philosophy…". https://gamespot.com/articles/hades-writer-explains-script-philosophy-after-player-discovers-incredible-detail/1100-6482650/
10. Max Kreminski & Noah Wardrip-Fruin, "Sketching a Map of the Storylets Design Space" (ICIDS 2018). https://mkremins.github.io/publications/Storylets_SketchingAMap.pdf
11. Kotaku, Dispatch'in Telltale tarzı süreli seçimleri. https://kotaku.com/dispatch-dialogue-options-chair-episode-3-golem-choice-2000640791 · Steam, Minecraft: Story Mode tartışması (oyuncu sesi). https://steamcommunity.com/app/376870/discussions/0/483367798507022216
12. GamesRadar, "Why choosing to interrupt dialogue in Oxenfree makes the conversations feel natural". https://gamesradar.com/interrupt-dialogue-in-oxenfree-makes-conversations-feel-natural · Wikipedia, Oxenfree. https://en.wikipedia.org/wiki/Oxenfree
13. Game Developer, "A Matter of Time" (Indigo Prophecy süreli diyalog). https://gamedeveloper.com/business/a-matter-of-time
14. Brysbaert, M. (2019), "How many words do we read per minute? A review and meta-analysis of reading rate", Journal of Memory and Language 109. https://www.Gwern.net/doc/psychology/linguistics/2019-brysbaert.pdf
15. MNREAD Türkçe uyarlaması (Türk Oftalmoloji Dergisi). https://oftalmoloji.org/articles/the-development-and-validation-of-mnread-acuity-charts-in-turkish/2962
16. Netflix, Turkish Timed Text Style Guide (yetişkin 17 kr/sn, çocuk 13). https://partnerhelp.netflixstudios.com/hc/en-us/articles/215342858-Turkish-Timed-Text-Style-Guide
17. Microsoft, Xbox Accessibility Guideline 116: Time limits. https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/116
18. Square Enix, Life is Strange: Double Exposure erişilebilirlik ("Longer Choice Times"). https://square-enix-games.com/en_AU/news/life-is-strange-double-exposure-accessibility · Steam, The Wolf Among Us, daha yavaş seçim isteği (oyuncu sesi). https://steamcommunity.com/app/250320/discussions/0/2270319981527645657
