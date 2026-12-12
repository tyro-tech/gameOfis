---
title: Dinamik diyalog — fact sözlüğü ve sahne × koşul matrisi (T16, A1)
owner: game-designer
status: approved
updated: 2026-12-12
---

# Dinamik diyalog: fact sözlüğü ve sahne × koşul matrisi (T16, A1)

Hazırlayan: Game Designer (AI Ajan Bedo). Karar: [ADR 0021](../decisions/0021-dynamic-dialogue-rules.md) (Kabul edildi, Cenk 2026-12-12). Kaynak: [araştırma T12](research/2026-12-12-dynamic-dialogue.md), [ADR 0017](../decisions/0017-data-driven-dialogue.md), [choices-v2.md](choices-v2.md). Kod ve oyun metni yok; satır yerine yalnız hücre ve sayı.

Bu belge A2–A3 (Engineer), B1–B2 (Narrative) ve C1 (QA) için tek tablo: hangi bilgi var, kim yazar, ne kadar yaşar, hangi sahne okur, kaç satır gerekir.

## 0. Cenk'in kararları (2026-12-12) ve bu belgedeki karşılığı

| # | Karar | Burada |
| --- | --- | --- |
| 1 | Seçenek metinleri de her gün değişir, kimliği ve etkisi sabit | §3.2 seçim sahneleri: açılış, etiket, tepki ayrı havuz |
| 2 | Önce Hikâye; Survivor ve Fazla Mesai sonra | Defter her iki takvimde yazılır, dalga 1'de yalnız Hikâye okur (§1.4) |
| 3 | Aynı ana sahnede 5 gün içinde tekrar ≤ %5 | §3.1 tanım, §5 C1 ölçütü, §3.3 kapsama tabanı |
| 4 | Seçim süresi 10 sn (T14), ayarlarda "süresiz" (ayrı kart) | Bu belgenin dışında; etiket uzunluğu bütçesi §3.2 |
| 5 | Dünkü olay ertesi güne hafif mekanik etki taşıyabilir | §2 bayrak `murat.kus` (ertesi gün Murat Bey'in elden çayı 30 → 28; T21) |
| 6 | Gün Defteri son 7 günü tutar | §1.4 halka arabellek, takvim başına 7 |

## 1. Fact sözlüğü

Sütunlar: **ad** (Cond / bağlam alanı), **tip**, **kaynak** (kim yazar), **ömür**, **örnek**, **durum**. Durum: `mevcut` (Cond'da var ve yazılıyor), `yeni` (A2'de eklenir), `ölü` (şemada var, yazan yok).

### 1.1 Mevcut (ADR 0017 `Cond` / `PickCtx`, `book.ts runCtx`)

| # | Ad | Tip | Kaynak | Ömür | Örnek |
| --- | --- | --- | --- | --- | --- |
| 1 | `mode` | string | `prefs.mode` / run yapılandırması | run | `story` |
| 2 | `persona` | string | run personası | run | `pinar` |
| 3 | `tour` | Range | `Save.tour` (`tourOf`) | kalıcı | 2 |
| 4 | `week` | Range | `Save.weekNo()` | takvim (kapsam başına) | 2 |
| 5 | `day` | Range 0–4 | `Save.dayIdx()` hafta günü | bugün | 4 (Cuma) |
| 6 | `fesih` | Range | `Save.fesih` toplam | kalıcı | 7 |
| 7 | `fesihToday` | Range | `lines.fesih.today` (`noteShift`) | bugün; kazanınca 0 | 2 |
| 8 | `tries` | Range | `fesihToday + 1` | bugün | 3 |
| 9 | `deathStreak` | Range | `lines.fesih.streak`, yalnız tetiğin konusuysa | aynı nedenle seri; kazanınca 0 | 2 |
| 10 | `lastDeath` | string[] | `lines.fesih.last` | bugün (yeniden deneme); kazanınca null | `kuyruk` |
| 11 | `rel` | Record<eksen, Range> | `Save.rel` (`meta.applyDayEnd`); eksen `murat`/`mudur`/`bedo`/`<persona>` | kalıcı, −5…+10 | `{murat:{min:6}}` |
| 12 | `seen` / `notSeen` | id[] | `lines.seen` | kalıcı | ilk tanışma |
| 13 | `tags` | string[] | kanalın etiketleri (aşağıda) | çağrı anı | `curse:kamera` |

`tags` ad alanları (mevcut, değişmez):

- **npc (Murat muhabbeti, `muhabbet.ts NAMESPACES`, 13):** `day`, `week`, `persona`, `curse`, `agenda`, `mod` (bugün uygulanan dünkü twist, `Save.next`), `morn`, `mood`, `boss`, `time`, `last`, `visit`, `tea`.
- **bossIntro (`cuts.ts bossQuote`):** `ilk` (modda ilk karşılaşma, `bossMet`), `cum`.
- **bark (`speech-ctx.ts`):** hafta günü (`pzt`…), `ogle`, `mudur`, `kritik`, `ilk`, `curse:x`, ruh hali.

Mevcut ama okunmayan kayıt alanları (Cond'a girmez, gerekçe: hiçbir hücre okumuyor): `tutum` (toplam sayaç), `gifts`, `clues` (çay ocağı kendi okur), `contract`.

### 1.2 Ölü alan

| Ad | Durum | Karar |
| --- | --- | --- |
| `lastBoss` | Cond'da var, yazan yok, kullanan satır yok | A2'de silinir; ihtiyacı `yBoss`/`yBeat` karşılar. Doğrulayıcı bilinmeyen alanı reddeder. |

### 1.3 Yeni (A2)

| # | Ad | Tip | Kaynak | Ömür | Örnek | Not |
| --- | --- | --- | --- | --- | --- | --- |
| 14 | `yWin` | bool | Defter[dün].`win` | 1 gün | `true` | Bugün gün yalnız kazanınca ilerliyor (`meta.ts` `day++`), yani dün **her zaman** kazanılmış gündür. Alan, "kaybedince gün ilerlesin mi" açık sorusu için durur; asıl sinyal `yTries`. |
| 15 | `yTries` | Range | Defter[dün].`tries` | 1 gün | `{min:3}` | 1 = temiz gün, ≥ 2 zor gün |
| 16 | `yKiller` | string[] (biri tutsun) | Defter[dün].`killers` (başarısız denemelerin nedenleri, benzersiz) | 1 gün | `['kuyruk']` | |
| 17 | `yBoss` | string[] (biri tutsun) | Defter[dün].`bossMet` (denemelerin birleşimi) | 1 gün | `['m55']` | |
| 18 | `yBeat` | string[] (biri tutsun) | Defter[dün].`bossBeat` (birleşim) | 1 gün | `['gm']` | GM kaçtıysa yok (`gmLeft`) |
| 19 | `yPick` | Record<sahne, seçim> | Defter[dün].`pick` (kazanılan denemenin `secim`'i; cevapsız = `quiet`) | 1 gün | `{murat:'cut'}` | Murat her gün var; müdür (Salı, Perşembe) ve boss sahnesi (Pzt, Çar, Cuma) dünü değil, ertesi günün **öteki** sahnesini besler |
| 20 | `prevPick` | Record<sahne, seçim> | Defter'de o sahnenin **bir önceki** oynanışı (≤ 7 gün) | sahnenin bir sonraki oynanışına kadar (tek kullanım) | `{mudur:'b'}` | Yeni gerekçe: müdür ve boss sahnesi art arda iki gün gelmez, `yPick.mudur` müdür sahnesinde hiç tutmaz |
| 21 | `yCurse` | string[] | Defter[dün].`curse` | 1 gün | `['kamera']` | |
| 22 | `yAgenda` | string[] | Defter[dün].`agenda` | 1 gün | `['denetim']` | |
| 23 | `personaChanged` | bool | Defter[dün].`persona` ≠ bugünkü | 1 gün | `true` | Dünkü persona bağlamda `yPersona` (string) olarak da durur |
| 24 | `relDelta` | Record<eksen, Range> | Defter[dün].`relDelta` (denemelerin `secim.rel` toplamı) | 1 gün | `{murat:{max:-1}}` | |
| 25 | `flag` | string[] | Defter bayrakları `{id, until}`; seçimin `fx`'i yazar (§2) | süreli, `until` oyun gününe kadar | `['murat.kus']` | Şema vardı, yazan yoktu |
| 26 | `winStreak` | Range | `stats.streak` (mevcut kayıt alanı) | kalıcı; kaybedince 0 | `{min:3}` | Cond'a yeni eşleme |
| 27 | `beaten` | Record<boss, Range> | `stats.boss[t].kills` (mevcut kayıt alanı) | kalıcı | `{kuyruk:{min:5}}` | Cond'a yeni eşleme |
| 28 | `seenDay` (`ago`) | hafıza: id → oyun günü | satır gösterilince `lines.at` | kalıcı, 7 günden eski budanır | `cd: 5` | Cond değil; `cd`'nin gün birimi ve C1 ölçümü |

**Sayım:** mevcut 13 alan (+ 13 npc ad alanı, bossIntro ve bark etiketleri), yeni 15 (14–28), silinecek 1 (`lastBoss`).

**Etiket takma adları (yalnız npc ve bark kanalı, A2):** Murat muhabbeti anahtarları (`whisper@etiket`) yalnız etiket okur. Defter fact'leri bu kanallarda etiket olarak da verilir, ayrı fact sayılmaz: `ypick:<sahne>-<seçim>` (`ypick:murat-cut`), `ybeat:<boss>`, `ykill:<neden>`, `ytries:1|2|3+`, `flag:<id>`. `flag:murat.kus` bağlamdayken `mod:muratkus` da eklenir; mevcut `cay@mod:muratkus` ve `ev_murat@mod:muratkus` satırları kendiliğinden çalışır.

### 1.4 Gün Defteri (`lines.days`)

```
lines.days: { story?: DayLog[], survivor?: DayLog[] }   // takvim başına en çok 7, en yeni başta
DayLog = { tour, day, week, dow, persona, win, tries, killers[], bossMet[], bossBeat[],
           pick{murat?, mudur?, boss?, bossType?}, curse, agenda, twist, relDelta{}, flags[{id, until}] }
```

- **Yazım:** her `applyDayEnd` (kazanç ve Fesih) o günün kaydını günceller (upsert, anahtar `tour + day`): `tries` = o günün deneme sayısı, Fesih'te `killers`'a neden, `bossMet`/`bossBeat` birleşim, `relDelta` toplam. Kazançta `win: true`, `pick` = bu denemenin seçimleri, bayraklar yazılır, gün kapanır.
- **Yazmaz:** Günün Vakası (`Save.hold`), Fazla Mesai (takvimi yok), yarıda bırakılan mesai (`quitRun`).
- **Okuma:** "dün" = aynı takvimde `tour` aynı ve `day === bugün − 1` olan kayıt. Yoksa (boş defter, yeni tur, takvim değişti) bütün `y.*` alanları **tanımsız**, koşul tutmaz, satır susar (ADR 0017: bilinmeyen bağlamda susar).
- **Dalga 1 (karar 2):** defter Hikâye ve Survivor'da yazılır, `y.*`/`prevPick` yalnız `mode: story` bağlamına verilir. Survivor açılınca kod değişmez, bağlam açılır.
- **Akşam dönüşü:** `applyDayEnd` gün sayacını artırdıktan sonra oynar, yani akşam bağlamında "dün" = **az önce kapanan gün**. Akşam satırları bu yüzden "bugün" der; ertesi sabah aynı kayıt "dün"dür. Bu bayatlık değildir (§5 C1 tanımı akşamı olay günü sayar).

### 1.5 Son kullanma ve yeniden deneme

- `y.*`: yalnız `bugün − 1` kaydından. İki gün sonra kayıt "dün" olmaz, satır kendiliğinden düşer.
- `prevPick`: sahnenin bir önceki oynanışından; o sahne bir kez daha oynanınca tükenir.
- Aynı gün yeniden deneme (`tries ≥ 2`): `y.*` hâlâ geçerli, ama `y.*` ya da `prevPick` koşullu her satır **varsayılan `cd: 1` gün** alır (adaptör/doğrulayıcı koyar), aynı gün ikinci kez çıkmaz. O denemede `tries`/`lastDeath` satırları (`pri 3`) öne geçer.

## 2. Bayraklar (olay zinciri, karar 5)

| Bayrak | Yazan | `until` | Mekanik | Okuyan |
| --- | --- | --- | --- | --- |
| `murat.kus` | `choices.json v2 scenes.murat.fx.cut` (Lafı kes) | ertesi gün | Ertesi gün Murat Bey'in **elden getirdiği** çay az iyileştirir: `policy.json flags["murat.kus"]` `tea` 28, `teaBy` `murat` (yerden düşen çay 30 kalır; T21, ilk sürüm her çay 15 idi). Bant: `nextfx.json["murat.kus"]`. O gün twist `murat` ya da `muratkus` ise twist geçerli, üst üste binmez. Çay hiç kesilmez (hafif). | ev paneli, varış, Murat 10:30, sahada Murat (`mod:muratkus`) |
| `murat.dinledi` | `murat.fx.listen` | ertesi gün | yok (metin) | Murat 10:30, çay ocağı |
| `mudur.kizgin` | `mudur.fx.b` ve `mudur.fx.cut` | bir sonraki müdür sahnesi (≤ 5 gün) | yok (öfke zaten bugün `angry`) | müdür açılışı, akşam |
| `boss.kizgin` | `boss.fx.b` ve `boss.fx.cut` | bir sonraki boss sahnesi | yok | boss sahnesi açılışı, VS (o boss) |

**Neden yalnız bir mekanik:** "Lafı kes" bugün çaysız ziyaret ve Murat −1 ile zaten ödeniyor. Ertesi gün Murat'ın elden çayının azalması, seçimin hatırlandığını oyuncuya hissettiren en küçük etki. Ölçüm Hikâye'de: `balance:gate` Survivor profillerini koşar, etkilenmez. A2 sonrası `P=pinar N=32 npm run game:balance` bayrak zorla açık/kapalı; kabul: hayatta kalma farkı ≤ 2 puan (gürültü payı N=32'de ~±3; fark sınırda çıkarsa N=64 tekrar).

**T21 ölçümü (2026-12-12, `KUS=1 P=pinar N=64 K=2.5 npm run game:balance`, aynı tohum, eşli):** bayrak kapalı 27/64 (%42,2). Bot tohum başına deterministik (kontrol: bayrak açık + değer 30 → 27/64, sıfır fark).

| Ceza | Kazanma | Fark | Kaybedilen tohum |
| --- | --- | --- | --- |
| her çay 15 (T20 ilk sürüm) | 20/64 | −10,9 | 8 (1 kazanç) |
| her çay 24 | 24/64 | −4,7 | 3 |
| elden çay 15 | 24/64 | −4,7 | 3 |
| elden çay 20 / 24 / her çay 27 / elden 27 | 25/64 | −3,1 | 2 (tohum 10, 57) |
| **elden çay 28 (seçilen)** | **26/64** | **−1,6** | **1** |
| elden çay 29 | 27/64 | 0 | 0 |

Kabul ≤ 2 puan yalnız 28'de tuttu. Etki artık küçük: Murat ziyareti başına iki çay, çay başına −2 can. Hissedilen kısım bant ("Murat Bey küs: elden çayı az iyileştirir."), `+28 çay` yazısı ve `mod:muratkus` satırları. "Lafı kes"in asıl bedeli bugün kalıyor: çaysız ziyaret ve Murat −1.

## 3. Sahne × koşul matrisi

### 3.1 Ortak kurallar

- **Bantlar:** 3 olay (dün, önceki seçim, bayrak, bugünkü deneme), 2 bağlam (hafta günü, hafta, ilişki bandı, lanet, ilk karşılaşma), 1 persona, 0 dolgu.
- **Bant içi:** ağırlık × **özgüllük** × tazelik. Özgüllük = `1 + 0,5 × (koşul sayısı − 1)`, en az 1 (`tags` içindeki her etiket bir koşul).
- **Yumuşak bant (`soft`, satır başına, `policy.json`):** `pri 3` bandı yalnız bu olasılıkla tercih edilir; tutmazsa alt banda bakılır. Başlangıç: Murat 10:30 açılışı 0,4 (olay her gün var), ev paneli 0,6, öteki sahneler 1,0 (olay seyrek). `pri 2` için cut/hub/bossIntro 0,75. C1'deki olay payı (%25–50) bu sayılarla ayarlanır.
- **`cd` birimi:** hub, cut, bossIntro ve seçim sahnelerinde **oyun günü** (`Save.data.day`). Bugünkü hub birimi "sabah" (mesai sayısı); yeniden deneme günü ilerletmediği için gün birimine geçer.
- **Tekrar tanımı (C1):** bir ana sahnede oyun günü `d`'nin **ilk** gösterimi, aynı satır `[d−4, d−1]` günlerinde de görüldüyse tekrardır. Aynı günün sonraki denemeleri ayrı ölçülür.

### 3.2 Matris

Varyant sütunları **yalnız Pınar** için (B1/B2) yeni satır hedefi; `genel` = persona bağımsız (Murat ya da anlatıcı konuşur, `{HITAP}`), bir kez yazılır bütün personalara yeter. Mevcut satırlar sayılmadı.

| Sahne (kanal) | Okunan fact'ler | 3 olay | 2 bağlam | 1 persona | 0 dolgu | `once`/`cd` | Yeni hedef |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Ev paneli 05:40** (`cut`, bugün `dayrule.line`) | `day`, `week`, `yTries`, `yKiller`, `yCurse`, `flag`, `personaChanged` | `yTries ≥ 3`, `yKiller`, `flag:murat.kus`, `personaChanged` | hafta günü × hafta (bugünkü 5 motto + her gün için 2 yeni; her hafta başka Pazartesi) | — | 3 | olay `cd 1`, bağlam `cd 5`, dolgu `cd 5` | 4 + 10 + 3 = **17 genel** |
| **Yolculuk** (`cut`, `commute.json factors`) | `morn`, araç, `yTries`, `personaChanged` | `yTries ≥ 2` ("dünün yorgunluğu"), `personaChanged`, `yCurse` | `morn` × 11 durum (her duruma +1) | araç metni (`rideText`) | — | `cd 5` | 3 + 11 = **14 genel** |
| **Varış** (`cut`, `arrive.json`, 4 tür) | tür, `day`, `rel.murat`, `yPick.murat`, `flag`, `yBeat` | `murat.kus` (çay ocağında soğuk), `yBeat: gm` (koridor dedikodusu), `yTries ≥ 3`, `winStreak ≥ 3` | `day: cum`, `rel.murat` bandı | tür başına Pınar | — | olay `cd 1`, öteki `cd 5` | 4 + 0 + 8 (tür başına 2) = **12 Pınar** |
| **Çay ocağı** (`hub`, `conditional.json`) | `week`, `day`, `tries`, `lastDeath`, `rel`, `seen`, `yPick`, `yBeat`, `yKiller`, `relDelta`, `flag` | `yPick.murat` × 3 (listen/cut/quiet), `yKiller`, `relDelta.murat ≤ −1`, `yBeat` | mevcut hafta/gün satırları | Pınar cevabı (`then`) | Murat dolgu +8 | olay `once` ya da `cd 1`, dolgu `cd 5` | 6 + 8 + 2 cevap = **16 (Murat genel + Pınar cevap)** |
| **10:30 Murat açılışı** (seçim sahnesi) | `day`, `week`, `rel.murat`, `yPick.murat`, `relDelta.murat`, `winStreak`, `yTries`, `flag`, `tea` | `yPick.murat` × 5 (listen/a/b/cut/quiet), `yTries ≥ 3` | hafta günü 5, `rel.murat` bandı 3 (≤ −3, 0…5, ≥ 6) | — | 5 | olay `cd 1`, öteki `cd 5`; olay `soft 0,4` | 6 + 8 + 5 = **19 genel** |
| 10:30 Murat etiketleri | seçenek kimliği | — | — | seçenek başına +1 (listen/a/b/cut) | — | `ban 1` (dünkü etiket gelmez) | **4 Pınar** |
| 10:30 Murat tepkileri | seçenek kimliği, `rel.murat` | — | — | — | seçenek başına +1 | `ban 1` | **4 genel** |
| **Müdür** (Salı, Perşembe) | `day`, `week`, `rel.mudur`, `prevPick.mudur`, `flag:mudur.kizgin`, `yBeat` | `prevPick.mudur` × 4, `mudur.kizgin` | `rel.mudur` bandı 2 | — | 2 | olay tek kullanım, öteki `cd 5` | açılış 8 + etiket 4 (Pınar) + tepki 4 = **16** |
| **Boss sahnesi** (Pzt, Çar, Cuma; `bedo`, `gm`) | boss tipi, `day`, `prevPick.boss`, `flag:boss.kizgin`, `yBeat`, `beaten` | `prevPick.boss` × 2 (listen, cut), `boss.kizgin` | `day: cum` | — | 2 | olay tek kullanım, öteki `cd 5` | boss başına 5 × 2 + etiket 4 + tepki 4 = **18** |
| **Boss VS** (`bossIntro`, 5 boss) | boss, `persona`, `ilk`, `cum`, `week`, `tries`, `lastDeath`, `deathStreak`, `yKiller`, `yBeat`, `beaten` | mevcut `tries`/`lastDeath` + yeni `yKiller ∋ boss` (rövanş) | mevcut `ilk`, `cum` + `week ≥ 3` ya da `beaten ≥ 5` | boss × Pınar çifti (`Line` + `then`; bugün 1, +3) | mevcut boss lafı (boss başına 11–13) | `ilk` `once`; olay `cd 1`; çift ve dolgu `cd 5` | boss başına 1 + 1 + 3 = 5 × 5 = **25 Pınar** |
| **Sahada Murat** (`npc`) | mevcut 13 ad alanı + takma adlar | `ypick:murat-cut`, `ykill:<boss>`, `ybeat:gm` | mevcut | mevcut hitap | — | akış `ban 12` (mevcut) | **6 genel** |
| **Akşam dönüşü** (`cut`, `commute.json eve`) | kapanan gün (`y.*`), araç, `day` | bugün `tries ≥ 3`, bugün `bossBeat ∋ m55`, `gmLeft`, `murat.kus` | — | — | toplu taşıma +3, araba +3 | olay `cd 1`, dolgu `cd 5` | 4 + 6 = **10 genel** |

**VS sırası (A3):** koşullu boss lafı `pri ≥ 2` → boss × persona çifti (`pri 1`) → boss lafı dolgusu (`pri 0`) → yedek metin. Çift bozulmaz: boss lafı çiftten geldiyse cevap da o çiftin `then`'i.

**Seçim sahnesi parçaları (A3):** açılış, dört etiket ve dört tepki ayrı akış. Seçenek kimliği (`listen`/`a`/`b`/`cut`) ve `fx` sabit, yalnız metin havuzdan. Etiket her gün değişse de alttaki `show` etki kartı aynı kalır; oyuncu seçimi etkiyle tanır. Etiket ≤ 32 karakter (10 sn pencerede açılış + 4 etiket ≤ 150 karakter, T12 §4 okuma bütçesi).

### 3.3 Kapsama tabanı (tekrar hedefinin aritmetiği)

`cd 5` ile her gün taze aday kalması için bir ana sahnede **herhangi bir günde koşulu tutan `pri ≤ 1` satır ≥ 6** olmalı (5 günlük pencere + yeniden deneme payı). Olay ve bağlam satırları bunun üstüne gelir, tabana sayılmaz; çünkü yumuşak bant tutmayınca alt banda düşülür. VS bu tabanı bugünkü boss lafı havuzuyla zaten aşıyor; Murat açılışı, ev paneli ve varış yeni dolgu ile aşar.

### 3.4 İçerik toplamı (Pınar dalgası)

| Dalga | Sahneler | Satır |
| --- | --- | --- |
| B1 | VS 25, Murat 10:30 27, müdür 16, boss sahnesi 18 | **86** |
| B2 | ev paneli 17, yolculuk 14, varış 12, çay ocağı 16, sahada Murat 6, akşam 10 | **75** |
| Toplam | | **~161** (T12 tahmini 134–150; fark: seçenek etiket/tepki havuzu ve müdür/boss sahnesi `prevPick`) |

`genel` satırlar (~95) bütün personalara yeter; dalga 3'te persona başına yalnız VS çiftleri, etiketler, varış ve çay ocağı cevabı (~40) kalır.

## 4. Kayıt göçü

- Yeni alanlar `lines` (LineSave) altında, isteğe bağlı: `days` (Defter) ve `at` (`seenDay`).
- Eski kayıtta yoksa **boş başlar**: ilk gün `y.*` tutmaz, olay satırları susar, bağlam ve dolgu çalışır. Geriye dönük doldurma yok (`secim` zaten silinmiş, `tutum` toplam).
- `save-migrate.ts` `lines` temizleyicisi bugün yalnız bilinen alanları taşıyor: `days` ve `at` eklenmezse okuma anında **silinir**. Temizleyici: bozuk kayıt düşer, sayılar NaN korumalı, takvim başına en çok 7 kayıt, `at` 7 günden eski budanır.
- Şema numarası +1 (göç adımı yalnız `days: {}` koyar). Neden: eski sürüm sekmesi (PWA önbelleği) yeni kaydı `locked` ile tanıyıp üstüne yazmasın; yazsa defter kaybolur.
- Yeni oyun ve yeni Hikâye turu ilgili takvimin defterini temizler (kayıt `tour` taşıdığı için temizlenmese de okunmaz; temizlik boyut için).

## 5. Kabul ölçütleri ve test listesi

### 5.1 Engineer A2 (Gün Defteri, Cond, seçici)

1. `Cond` ve `COND_KEYS` §1.3'teki alanlarla genişler; `lastBoss` silinir. Doğrulayıcı (`validate.ts`, `content.test.ts`) bilinmeyen alanı ve bilinmeyen sahne/seçim/boss değerini reddeder.
2. `applyDayEnd` defteri §1.4 kuralıyla yazar; Vaka, Fazla Mesai ve `quitRun` yazmaz.
3. Bağlam kurucu (`runCtx` genişler) `y.*`'yi yalnız `tour` + takvim + `day − 1` eşleşince verir; `prevPick` sahnenin bir önceki oynanışından.
4. `cd` hub/cut/bossIntro/seçim kanallarında oyun günü birimi; `y.*`/`prevPick` koşullu satıra varsayılan `cd: 1`.
5. Özgüllük çarpanı bant içinde (§3.1); `soft` değerleri `policy.json`'dan.
6. Bayrak `murat.kus` ertesi gün Murat Bey'in elden çayına veri değerini (`tea` 28) uygular, twist `murat`/`muratkus` ile üst üste binmez; npc/bark takma ad etiketleri (§1.3).
7. Kayıt göçü §4; `npm run check` yeşil.

**Birim testleri (Vitest):**

- Defter: kazanç/Fesih/kazanç dizisinde tek kayıt, `tries` 3, `killers` sırası, `bossBeat` birleşimi; 8. gün en eski kaydı düşürür.
- Son kullanma: gün `d+1`'de `yPick` tutar, `d+2`'de tutmaz; aynı gün ikinci denemede `y.*` satırı `cd 1` yüzünden gelmez.
- `prevPick.mudur`: Salı `b` → Perşembe tutar → sonraki Salı tutmaz.
- Takvim: Hikâye defteri Survivor bağlamına sızmaz; Survivor bağlamında `y.*` tanımsız (dalga 1).
- Tur: yeni turda eski turun kaydı "dün" sayılmaz.
- Vaka (`Save.hold`) sonrası defter değişmemiş.
- Göç: defteri olmayan eski kayıt yüklenir, `days` boş, hata yok; bozuk `days` (NaN, yanlış tip) düşer; `days`/`at` yükle-yaz turunda korunur.
- Özgüllük: aynı bantta 3 koşullu satır, 1 koşullu satıra karşı 2:1 oranında seçilir (sabit tohum, 1000 çekiliş, ±%5).
- `murat.kus`: ertesi gün elden çay 28, yerden çay 30; twist `murat` varken 60, twist `muratkus` varken 15.

### 5.2 Engineer A3 (seçim sahneleri ve VS)

1. Murat, müdür ve boss sahnesinin açılış/etiket/tepki metni motordan; seçenek kimliği ve `fx` değişmez.
2. VS sırası §3.2; `vsSay` artık motoru ezmez.
3. Seçim `fx`'i bayrak yazar (§2).
4. Bugünkü `choices-v2.test.ts`, `vs-lines.test.ts`, `choices-approval.qa.test.ts` yeşil; havuz boşsa bugünkü sabit metin yedek.

**Testler:** aynı kayıt + aynı tohum → aynı açılış, etiket, tepki; etiket değişse de seçilen seçeneğin `fx`'i aynı (4 seçenek × 3 gün); VS'de `yKiller ∋ kuyruk` iken rövanş satırı `pri 3` bandından gelir; çift bozulmaz (boss lafı çiftten ise cevap aynı çiftten).

### 5.3 QA C1 (tekrar ölçer bot, saf Vitest)

Kurulum: 15 günlük Hikâye × 200 tohum, Pınar; her gün rastgele deneme sayısı (1: %60, 2: %25, 3+: %15), rastgele seçim (cevapsız %10 dahil), rastgele lanet ve gündem. Rapor tablosu: sahne × ölçüt, komut ve tohum aralığı raporda.

| Ölçüt | Hedef | Kapsam |
| --- | --- | --- |
| Tekrar (§3.1 tanımı) | ≤ %5 | her ana sahne: ev paneli, yolculuk, varış, Murat açılışı, müdür açılışı, boss sahnesi açılışı, VS (boss başına), çay ocağı ilk satırı, akşam |
| Gün içi tekrar (yeniden deneme) | ≤ %20 | VS, Murat açılışı |
| Ölü satır | 0 | 200 tohumda hiç çıkmayan satır; doğrulayıcı imkânsız koşulu ayrıca yakalar |
| Bayat olay | 0 | `y.*` satırı yalnız olay gününün akşamı ya da ertesi günü; `prevPick` satırı yalnız sahnenin bir sonraki oynanışında |
| Olay payı (`pri 3`) | %25–50 | sahne başına; dışarıdaysa `soft` ayarlanır (§3.1), satır silinmez |
| Kapsama tabanı | ≥ 6 | her ana sahne, her gün, koşulu tutan `pri ≤ 1` satır |
| Determinizm | %100 | aynı kayıt + tohum → aynı satır dizisi |
| Bayrak etkisi | `murat.kus` günlerinin %100'ünde çay 15, ertesi gün 30 | mekanik |

İçerik B1/B2 girmeden C1 yalnız mevcut havuzla koşar; tekrar ve kapsama ölçütlerinin kırmızı çıkması beklenir, rapor hangi hücrenin eksik olduğunu Narrative'e verir.

## 6. Açık kalanlar

- `yWin` bugün hep `true` (gün yalnız kazanınca ilerler). "Kaybedince gün ilerlesin mi" kararı değişirse olay hücreleri hazır.
- Hafta sonu dükkânının "geçen hafta" özeti (7 günlük defterden toplam) bu dalgada yok; ihtiyaç olursa defter yeterli, yeni fact gerekmez.
- Seçim süresi 10 sn ve "süresiz" ayarı ayrı kart (T14 + UX).
