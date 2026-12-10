---
title: Faz 2 sistem tasarımı (R8–R13)
owner: game-designer
status: draft
updated: 2026-12-11
---

# Faz 2 sistem tasarımı (R8–R13)

> **Güncel durum (2026-12-10, Cenk):** tempo seçimi (Kısa/Tam mesai) kalktı; gün tek tempoda, boss hariç 3 dk. **R12 Öğle Arası tamamen kaldırıldı** (yalnız tam mesaiye bağlıydı; kod F6B). Bu belgede "kısa/tam mesai", `QUICK`/`OGLE` ve Öğle Arası geçen yerler tarihî tasarım ve ölçüm kaydıdır; güncel kural için `gdd.md` "Mesai yapısı" ve `balance-spec.md`.

Kaynak: `docs/production/roadmap.md` §2. Cenk kararları: **K2** eski stat kalemleri kalır · **K4** Öğle Arası yalnız
tam mesai (K4 artık geçersiz: Öğle Arası kalktı) · **K12** Kapsam Dışı üst sınırı başlangıçta 3, ölçümle ±1 (aşağıda R11). Adlar **çalışma adıdır**: metin
Narrative'in (Pınar), Cenk onaylar. Sayılar benim; her biri R1 botuyla (`card-metrics.md`) doğrulanır.

## 0. Uygulama sırası ve dosya trafiği

`progression.ts` `rollOptions()` (yol haritasındaki adıyla `offer()`) tek elden, sıralı: **R7 → R10 → R8 → R9 → R11 →
R12**; R13 boss tarafında. Faz 1 (UIScene/GameScene/progression) birleşmeden hiçbiri başlamaz.

| Sıra | İş | Yazdığı dosyalar | Önceki adım | Sonrası ölçüm |
| --- | --- | --- | --- | --- |
| 1 | R10 Tadil | `wd.json` (`mods`), `weapons.ts` (4 fn), `progression.ts` | R7 (bitti), Faz 1 | taban + dal güç farkı |
| 2 | R8 Takaslı | `pd.json`, `progression.ts`, `GameScene.recompute` | R10 | evrim oranı yeniden |
| 3 | R9 Departman | `tags.json` (`bonus`), `progression.ts`, `GameScene.hit` | R8 | arketip dağılımı |
| 4 | R11 Özlük v1 | `upg.json`, `progression.ts`, terfi UI, `ShopScene` | R9 | evrim oranı K=3 |
| 5 | R12 Öğle Arası (KALDIRILDI 2026-12-10) | `progression.ts`, `momentum.ts`, mola UI | R11 | 3.–5. dk terfi |
| — | R13 Boss maddesi | yeni `bossmod.json`, `bosses.ts`, `agenda.ts`, intro kartı | bağımsız | TTK varyansı |

Teklif sırası kuralı (tüm Faz 2 sonrası, yukarıdan aşağı öncelik; **aynı terfide en çok bir "özel karar"**):
evrim (1 kart) > Tadil (2 kart, A/B) > departman bonusu (1 kart) > persona kartı (`PERK_CHANCE`) > ağırlıklı havuz.

## 1. R8 Takaslı pasifler (5 kart)

**Şema** (`pd.json`, mevcut pasiflerin yanına; `desc` metni Pınar'ın):

```json
"mesai": { "name": "Fazla Mesai", "icon": "⏰", "max": 3,
           "trade": { "plus": { "dmg": 0.15 }, "minus": { "hp": -0.08 } }, "desc": "..." }
```

Eksen anahtarları `recompute()`'taki alanlara birebir: `dmg`→`dmgMul`, `hp`→`maxHp`, `magnet`, `area`→`areaMul`,
`spd`, `cd`→`cdMul`, `dtk` (alınan hasar), `regen` (toplanır). Çarpan: `1 + v × sv` (doğrusal). `max` yoksa `MAX_LV`.

| id (çalışma) | Çalışma adı | Artı (sv başına) | Eksi (sv başına) | sv3 net | Kıyas (düz pasif sv3) |
| --- | --- | --- | --- | --- | --- |
| `mesai` | Fazla Mesai | hasar +%15 | max can −%8 | +%45 hasar / −%24 can | Terfi Hırsı +%36 |
| `acikkapi` | Açık Kapı Politikası | toplama +%50 | alınan hasar +%8 | +%150 / +%24 | Profesyonel Ağ +%105 |
| `multitask` | Multitasking | silah bekleme −%9 | alan −%8 | ×0,73 cd / −%24 alan | Çift Espresso ×0,78 |
| `odak` | Odak Modu | alan +%18 | hareket −%6 | +%54 / −%18 hız | Geniş Monitör +%36 |
| `kosu` | Plaza Koşusu | hareket +%12 | hasar −%6 | +%36 / −%18 hasar | Rahat Ayakkabı +%30 |

Kural: artı ≈ düz pasifin **1,25–1,5 katı**, eksi ≈ artının yarı değeri. **Evrim eşi yok** (`evos.json` aynı), `max` 3.
Kart sayısı R2'nin `num` şemasıyla iki satır üretir (artı yeşil, eksi kırmızı); `trade`'den türetilir, elle yazılmaz.

**`offer()` etkisi** (evrim eşleri seyrelmesin diye):

| Durum | Ağırlık | Not |
| --- | --- | --- |
| yeni takaslı, run'da < 2 takaslı var | 0,6 | düz yeni pasif 1, evrim eşi 2/5 olarak kalır |
| sahip olunan takaslı | 1,2 | düz pasif 1,6 |
| run'da 2 farklı takaslı var | yeni takaslı havuza girmez | sahip olunanlar yükselmeye devam eder |

Seyrelme: havuz ağırlığı ~25–30; 5 × 0,6 = +3,0 → evrim eşinin çekilme payı ~%10 düşer (sınır aşağıda).

**Ölçüm (R1 botu):** taban `N=16` kısa mesai, 4 persona → R8 sonrası aynı koşu.
- Evrim **görme** oranı düşüşü ≤ 2 puan (ölçüm: `card-metrics.md` "evrim K=…" satırı). Aşarsa yeni takaslı 0,6 → 0,4.
- Bot rastgele seçer, seçim% bilgi vermez: `PICK=trade` kipi (takaslı teklifte hep onu al) ile güç puanı farkı
  |Δ| ≤ 0,03 (`gdd.md` "Güç dengesi"). Δ > +0,03 = bedava, < −0,03 = tuzak.
- Oyuncu seçim oranı (playtest/Sicil sayacı `Stats.pick`, öneri): teklif başına %20–45. <%20 eksi fazla, >%45 bedava.

## 2. R9 Departman bonusu (5 kart, etiket başına 1)

Koşul: `pairedTags(Object.keys(l.w))` (`systems/tags.ts`) içinde etiket var ve bonusu alınmadı. Evrimleşen silah
etiketini taşır (`wd.json` evrim girdilerinde `tags` var). Tek seviye (`max` 1).

**Şema** (`tags.json` her etikete `bonus` alanı; ad/desc Pınar'ın):

```json
"kirtasiye": { "name": "Kırtasiye", "color": "#e8d8a8",
               "bonus": { "name": "Zımbalı Dosya", "fx": { "dmg": 0.2, "stunP": 0.1, "stun": 0.3 } } }
```

| Etiket | Çalışma adı | Etki (yalnız o etiketli silahların vuruşu) | Uygulama yeri |
| --- | --- | --- | --- |
| Kırtasiye | Zımbalı Dosya | hasar +%20; isabette %10 ihtimal 0,3 sn sersemletme (boss hariç) | `hit()` |
| Dijital | Sunucu Odası | hasar +%15; vurulan 1 sn %20 yavaş (`e.slow`, boss'ta %10) | `hit()` |
| İkram | Çay Ocağı Rotası | bu etiketle devrilen düşman +0,5 can (saniyede en çok 3 can) | ölüm |
| Ağ | Referans Mektubu | bu etiketle devrilen düşmanın XP'si +%25 | ölüm |
| İdari | Islak İmza | hasar +%15; boss'a +%15 yerine +%25 | `hit()` |

`hit(e, dmg, …, id)` silah id'sini zaten alıyor → `tagsOf(id)` ile bonus çarpanı; iki etiketli silah iki bonusu da
alır (çarpımsal). Etiket sayısı (temel silah): Kırtasiye 4, Dijital 4, İdari 3, Ağ 3, İkram 2.

**`offer()` etkisi:** uygun bonus varsa ağırlık **3,0** ile havuza bir giriş (birden çok uygunsa biri rastgele);
terfi başına en çok 1 departman kartı; evrim veya Tadil olan terfide gelmez. Yeni `Option` türü:
`{ kind: 'dept'; id: TagId }`. Kartta etiket şeridi (R7) zaten var.

**Ölçüm:** `dept:*` satırları kart tablosunda; hedef: bonus kartı run% %50–80. **Arketip** = run sonunda en çok
silahın paylaştığı etiket; N=32 koşuda her etiket ≥ %10 arketip, hiçbiri > %40. Güç puanı artışı ≤ +0,04.

## 3. R10 Tadil Onayı (pilot 4 silah)

**Kural.** `mods` alanı olan silah **sv3**'e ulaşınca, sonraki terfide iki dal kartı (A, B) gelir; üçüncü kart normal.
- **Aynı terfide ikisi gelmez:** evrim kartı varsa Tadil o terfide yok, bir sonrakine kayar. Bekleyen birden çok Tadil
  varsa en yüksek seviyeli silah (eşitse `wd.json` sırası).
- Normal kart seçilirse Tadil kaybolmaz, sonraki terfide yine gelir (en çok 3 terfi; sonra düşer, run boyu gelmez).
- Dal seviye harcamaz; silah sv4/sv5 ve evrime devam eder. **Dal evrime taşınır:** anahtar temel silah id'si
  (`l.mod[WD[id].base ?? id]`), evrim fn'i aynı temel fn'i kullandığı için veri aynen okunur.
- `Loadout`'a `mod?: Record<string, 'a' | 'b'>`; `Option`: `{ kind: 'mod'; id: string; br: 'a' | 'b' }`.

**Şema** (`wd.json`, silah girdisine; ad/desc Pınar'ın):

```json
"mods": { "a": { "name": "…", "fx": { "n": 1, "dmgMul": 2.6, "pierceAdd": 2, "spd": 210 } },
          "b": { "name": "…", "fx": { "bounce": true, "dmgMul": 0.9 } } }
```

| Silah (etiket, evrim) | Dal | Çalışma adı | Davranış (`weapons.ts` fn içinde) |
| --- | --- | --- | --- |
| Ataş (Kırtasiye, —) | A | Zımba Modu | yelpaze yerine tek ataş: `n`=1, hasar ×2,6, `pierce` +2, hız 170→210 |
|  | B | Sekmeli Ataş | `pierce` yerine sekme: isabette 90 px içindeki vurulmamış en yakına döner; sekme sayısı = `pierce`; hasar ×0,9 |
| Ice Latte (İkram, Venti) | A | Buzlu Zemin | inişte `addPuddle` (R = sıçrama r ×0,8, 2 sn, tik hasarı ×0,35, %40 yavaş) |
|  | B | Zincir Sipariş | bardak indikten sonra 1 kez sıçrar: 120 px içindeki başka hedefe ikinci iniş, hasar ×0,6 |
| Faks (İdari, Telgraf) | A | Toplu Çekim | itme ters: `push` × −0,6 (merkeze toplar), sersemletme 0, hasar ×1,15 |
|  | B | Hat Meşgul | her ateşte 0,15 sn arayla 3 halka: R ×0,6 / ×0,8 / ×1,0, her biri hasar ×0,5, itme ×0,5 |
| Excel (Dijital, Pivot) | A | Makro Döngüsü | zincir `j` +3, her sıçramada hasar ×0,85 (ilk tam) |
|  | B | Hücre Kilidi | zincir yok (`j`=1); hedef 1,2 sn sersemler (boss hariç), hasar ×2,5, `cd` ×1,15 |

Pilot seçimi: dört farklı atış biçimi (mermi, kavis, halka, zincir), dört etiket, üçünün evrimi var (evrimle yarışı
test eder), Ataş'ın evrimi yok (doruk anı onun için Tadil).

**Ölçüm:** dal başına güç farkı `PICK=modA` / `PICK=modB`: |güç(A) − güç(B)| ≤ 0,04, her biri tabanın ≥ −0,02'si.
Evrim görme oranı Tadil öncesine göre düşüş ≤ 2 puan. Oyuncu tarafı (Stats sayacı, playtest): dal seçim dengesi
%35–65; 3.–6. dk terfi ekranı medyan süresi (engineer `GameScene` seçim süresi sayacı, Faz 1 bitince).

## 4. R11 Özlük v1: Kapsam Dışı + Atla

`upg.json` (K2: mevcut 8 kalem aynen kalır):

```json
"kapsam": { "name": "Kapsam Dışı", "icon": "🚫", "desc": "…", "max": 3, "base": 150 },
"atla":   { "name": "Atla",        "icon": "⏭️", "desc": "…", "max": 1, "base": 100 }
```

| Kalem | Fiyat (`base × 1,6^sv`) | Run içi etki | Sınır |
| --- | --- | --- | --- |
| Kapsam Dışı | 150 / 240 / 384 | terfi ekranında kartı run boyu havuzdan çıkarır | run başına hak = sv (0–3) |
| Atla | 100 | kart almadan geç: run primi +%3 | run başına en çok 5 (+%15) |

- **Kapsam Dışı çıkaramaz:** evrim, Tadil, departman, can kartları. Çıkarılan `tür:id` anahtarı `banned: Set` olarak
  `rollOptions()`'a girer, havuz filtresinde elenir; kart hemen yenisiyle değişir (reroll gibi).
- **K12 önerisi:** üst sınır 3 (kalıcı) ile başla. N=16 botta `KAPSAM=3` kipi (bot, eldeki silahların etiketi dışında
  kalan silah kartlarını çıkarır) evrim görme oranını tabandan **> +10 puan** artırırsa `max` 2'ye iner; < +3 ise 4'e.
- **Kayıt göçü:** gerekmez. `Save.up(id)` olmayan anahtara 0 döner; eski kayıt yeni iki kalemi 0'da görür. Kabul:
  eski kayıt (ör. tüm statlar 5) yüklenince prim, stat seviyeleri ve Özlük ekranı bozulmaz (birim test).
- Özlük ekranı 8 → 10 kalem: dikey telefonda sığma UX'in (Lodos Erhan).
- **Ölçüm:** prim harcama dağılımı (öneri sayacı `Stats.spent[upgId]`): 2. haftadan sonra stat dışı pay
  (`reroll`, `rapor`, `kapsam`, `atla`) %15–35.

## 5. R12 Öğle Arası (yalnız tam mesai, K4) — KALDIRILDI (2026-12-10)

Geçmiş: Öğle Arası tam mesaiye bağlıydı; tam mesai ve Öğle Arası oyundan çıktı (F6B). Aşağısı tasarım kaydıdır, uygulanmaz.

| Alan | Değer |
| --- | --- |
| An | oyun saati 12:30 = `t` 350 (tam mesaide gerçek 3:53) |
| Koşul | `!quick`, eğitim değil, run'da bir kez |
| Erteleme | sahnede boss varsa (12:00 Kuyruk) boss devrilince +2 sn; terfi/ara sahne açıksa kapanınca; `t` 450'ye kadar gelmezse o gün yok |
| Zaman | durur (`choosing` gibi); süre sınırı yok |
| Momentum | kapanınca `relief` evresine 6 sn (`momentum.ts`'e `rest()` metodu) |

Teklifler (3 kart + "yemekhaneye inme"; adlar Pınar'ın):

| Kart (çalışma) | Etki | `offer()` |
| --- | --- | --- |
| Tabldot | can tam dolar; bu run max can +%10 | sabit |
| Masa Sohbeti | 1 pasif kartı: yalnız `p` türü, normal ağırlıklar (evrim eşi 2/5) | `rollOptions(..., { only: 'p', n: 1 })` |
| Tatlı | sonraki 60 oyun-sn XP ×1,4 | sabit |
| Yemekhaneye inme | run primi +%15 | sabit (geç düğmesi) |

**Ölçüm:** `OGLE=0` / `OGLE=1` tam mesai N=16: 3.–5. dk (`t` 270–450) terfi sayısı düşmez; güç puanı +0,02…+0,05.
Oyuncu: medyan mola süresi < 6 sn (UI sayacı, playtest).

## 6. R13 Boss gündem maddesi (7 madde)

Yeni `game/src/data/bossmod.json` (sayılar benim, `t`/`q` metni Pınar'ın; `bossc.json` renk tablosu olarak kalır):

| id | Çalışma adı | Etki | Uygun boss | w |
| --- | --- | --- | --- | --- |
| `kamera` | Kamera Kapalı | 10 sn'de bir 2 sn hedeflenemez (silah hedef seçmez, alan vurur); can ×0,9 | hepsi | 1 |
| `liste` | Katılımcı Listesi Uzun | doğarken 2 kopya: %25 can, yalnız temas hasarı | kuyruk, can, bedo, gm | 1 |
| `uzatma` | Toplantı Uzatıldı | can %50 altına inince bir kez %25 geri dolar; can ×0,9 | hepsi | 1 |
| `gundemdisi` | Gündem Dışı Madde | hız ×1,2, can ×0,85 | hepsi | 1 |
| `ekkatilimci` | Ek Katılımcı | destek çağırma aralığı ×0,67 | bedo, gm, m55 | 1 |
| `ertelendi` | Ertelendi | 30 oyun-sn geç gelir; can ×1,15 | kuyruk, can, bedo | 0,7 |
| `kisa` | Kısa Toplantı | can ×0,7; 45 sn'de devrilmezse çekilir (boss ödülü yok) | hepsi | 0,7 |

**Ne zaman gelir:** boss başına %40; günde en çok 2 maddeli boss; 1. hafta Pazartesi hiç (ilk karşılaşma saf boss).
**Çakışma kuralı (eksen tekliği):** bir boss o gün başka kaynaktan değişiyorsa madde **gelmez**:
- gündem `boss[tip]` (`agenda.json`: `sunum`→bedo, `yemekhane`→kuyruk, `ceyrek`→can),
- gün kuralı (`car`→kuyruk ×2, `cum`→gm %50),
- `ertelendi` ayrıca: m55 hiç (17:55'e kilitli), `shiftBosses` sonrası komşu ağır olaya 60 sn'den yakınsa düşer.
Lanetler (`curse`) boss ekseni kullanmıyor; ileride kullanırsa aynı kural.

**Kod yeri:** `agenda.ts` `rollDay` seçer (aynı `layerRng`, tohumlu; aynı gün yeniden girişte korunur),
`Save.data.dayPick`'e `bossmod: Record<bossTip, id>`; `bosses.ts` doğumda uygular; intro kartı adı ve tek satırı gösterir.

**Ölçüm:** bot her boss için devirme süresi (TTK) basar. Hedef: boss başına TTK varyasyon katsayısı tabandan ≥ %30
yüksek; ortalama TTK değişimi ±%15 içinde; boss sırasında ölüm oranı ≤ taban +5 puan.

## 7. R14 / R15 (tasarım gerekmez; kabul teyidi)

- R14: HUD sayıları ve hasar sayıları BitmapText; `game:phone` FPS önce/sonra eşit ya da yüksek.
- R15: level-up açılışında takılma yok, iPhone `game:phone` FPS ölçümü kabul şartı, leke üst sınırı sabit.

## 8. Engineer kabul ölçütleri (özet)

1. Her adımdan sonra `npm run check` yeşil ve `N=16` kart tablosu bu belgeye "Ölçüm" notu olarak eklenir (Bedo yazar).
2. `rollOptions()` birim testleri: evrim + Tadil aynı terfide yok; 2 takaslı sonrası yeni takaslı yok; departman
   kartı terfi başına ≤ 1; banlı kart hiç gelmez; Öğle `only: 'p'` yalnız pasif döner.
3. Bot kipleri (`game/tools/balance.mjs`): `PICK=trade|modA|modB`, `KAPSAM=3`, `OGLE=0|1`, boss TTK çıktısı.
4. Eski kayıt yüklenir, iki yeni Özlük kalemi 0'da görünür.
5. Metinler Pınar'dan, Cenk onayından gelmeden oyuna yalnız çalışma adı ile, `?test`/dev'de girer.

## 9. Ölçüm ve ayar (2026-12-02)

Kaynak: `engineer/faz2-logic` (18f6f68) donmuş kopyası, `FAZ2=1`, 4 persona, N=16/persona (64 run/K), seed'li rastgele
bot. Komut: `OFIS_URL=… FAZ2=1 [QUICK=0 OGLE=1] N=16 K=… npm run game:balance`. Varyantlar yalnız ölçüm kopyasında
denendi (geçici tanı satırları: departman uygunluğu, Öğle açılış saati, boss ölüm saati); oyun verisi değişmedi.
Gürültü: 64 run'da oran için ±6–8 puan (1σ ≈ 5).

### 9.1 Öğle Arası penceresi: karar "Hayro devrilince; en geç 13:30" (tarihî; Öğle Arası kalktı)

| Ölçüm (tam mesai, K=1+2,5, 128 run) | Öğle açıldı / 12:30'da sağ | Hayro hiç devrilmedi |
| --- | --- | --- |
| Taban (`until` 450) | %25 (16/64, yalnız K=1) | 31/64 |
| `until` 540 | %26 (33/128) | 74/128 |
| **Öneri: `until` 450 + boss beklemesi `until`'de biter** | **%100 (128/128)** | 0 (öğleyi engellemez) |

Neden: Hayro TTK botta 105–112 sn (tam mesai), ölüm saati medyanı `t` 448–468; run'ların ~%55'inde bot onu hiç
devirmiyor. Pencereyi uzatmak (540) ölçümde bir şey değiştirmedi: sorun süre değil, kapının tek koşula (boss ölümü)
bağlı olması. Kural:

- 12:30'dan (`t` 350) sonra Hayro sahnedeyse beklenir; devrilince `bossDelay` (2 sn) sonra açılır.
- **13:30'da (`until` 450) Hayro hâlâ ayaktaysa beklemek biter, Öğle yine açılır** (boss sahnede kalır, mola bitince
  dövüş sürer). `until` artık "vazgeç" değil "beklemeyi bırak" saati; terfi/ara sahne açıksa kapanınca açılır.
- Ölçüm: 128 run'da açılış medyanı `t` 450 (bot Hayro'yu yavaş devirir); 13:30'dan önce devirende ölüm +2 sn
  (ör. `t` 388, 419). Kuyruğu deviren erken öğle yer, devirmeyen geç öğle.

5N1K: **Ne** öğle kapısı. **Kim** tam mesai oyuncusu (K4). **Nerede** 12:00 Hayro (yemekhane kuyruğu) sonrası.
**Ne zaman** kuyruk bitince, en geç 13:30. **Neden** kuyruğu yenip yemeğe oturmak oyunun kendi hikâyesi; 11:30'a
çekmek Tabldot'u boss öncesi tam cana çevirir (Hayro'yu kolaylaştırır) ve "kuyruktan önce yemek" mantığına ters.
**Nasıl** `LunchClock.tick` küçük değişiklik (aşağıda), veri aynı.

Güç (`OGLE=0` / `OGLE=1`, aynı kod, tam mesai, 64 run/K): zafer K=1 48→57 (+14 puan), K=2,5 8→11 (+5); 3.–5. dk terfi
1,14 → 1,15 (düşmüyor, hedef tuttu). K=1 farkı 2σ sınırında; **izlenecek**: N=32'de +10 puanı aşarsa Tabldot "can
tam" → "can %60'a" (`lunch.heal` yeni alan) önerilir. Şimdilik değişiklik yok.

### 9.2 Departman bonusu: ilk uygun terfide garanti

| Ölçüm | Uygun run% | Teklif run% | Uygun → teklif |
| --- | --- | --- | --- |
| Taban w 3 (kısa / tam K=2,5 / tam K=1) | 67 / 63 / 63 | 53 / 50 / 53 | %79 / %80 / %85 |
| w 5 (kısa / tam) | 67 / 63 | 52 / 55 | %77 / %89 (gürültü) |
| **Öneri: ilk uygunlukta garanti + sonra w 3** (kısa / tam K=1+2,5) | 67 / 62 | **67 / 62** | **%100** |

Ağırlık kol değil: bonusu kaçıranlar geç uygun olan run'lar (uygunluk `t` p75 255–314, en geç 698), az terfi kalıyor.
Asıl tavan uygunluk (rastgele bot ~%65; etiket şeridini gören oyuncu daha yüksek kurar). Garanti, oyuncunun mekaniği
öğrendiği anı da sabitler: iki silah aynı etiketi ilk paylaştığında kart gelir. Alma oranı 36–42% run (bot 1/3 seçer).
Arketip notu: İkram teklif run% 3–5 (yalnız 2 silah); §2'deki "her etiket ≥%10 arketip" İkram için tutmaz → İkram'a
3. silah içerik planında (Narrative + Engineer), sayı ayarıyla çözülmez.

### 9.3 Takaslı: değişiklik yok

Alınan/run 0,70–0,98 (Engineer N=8'de 1,19; gürültü), bot seçim% %35–39 (rastgele ≈ 1/3, tuzak/bedava sinyali yok).
Evrim görme `FAZ2=1` %6–13 / `FAZ2=0` %8 (kısa, K=2,5): fark gürültü içinde, seyrelme kanıtı yok. `newW` 0,6,
`ownW` 1,2, `maxDistinct` 2 kalır. Not: evrim görme oranı Faz 2'den bağımsız olarak düşük (%2–14, hedef ≥%25);
ayrı iş (EVO_LV / evrim pasifi ağırlığı), bu ölçümün konusu değil.

### 9.4 Bot sınırı

Tam mesai K=1'de bot run'ı gerçek ~705 sn sürüyor (600 + Son Dakika/boss saat durdurmaları; p90 732). `LIMIT` 700'de
64 run'ın 40'ı "takılı" sayıldı (Engineer'ın "700 sn'ye takıldı" bulgusu bu). Ölçümde 1100 kullanıldı: takılı 0.

### 9.5 Uygulanacak değerler ve kabul ölçütleri (Engineer)

| Dosya | Alan | Değer |
| --- | --- | --- |
| `game/src/data/faz2.json` | `lunch.until` | 450 (aynı; anlamı "boss beklemesinin bittiği saat") |
| `game/src/data/faz2.json` | `dept.first` (yeni) | `true` |
| `game/src/data/faz2.json` | `dept.w` | 3 (aynı) |
| `game/src/data/faz2.json` | `trade.*` | aynı |
| `game/tools/balance.mjs` | `LIMIT` | 900 |

1. `LunchClock.tick`: `t > until` iken boss beklenmez (boss canlıyken de açılır); `blocked` yine bekletir. Birim
   test: boss 12:30–14:00 canlı → `t` 450'yi geçen ilk bloksuz adımda açılır; boss 12:40'ta ölür → +2 sn'de açılır.
2. `rollOptions`: run'da departman kartı hiç gösterilmediyse ve `deptReady` boş değilse, evrim/Tadil olmayan ilk
   terfide kart sabit gelir (havuz çekişi yerine; kartın yeri perk gibi rastgele olabilir). Bayrak run durumunda
   (`Faz2Run.deptShown`), Kapsam Dışı yenilemesi saymaz. Birim test: ilk uygun terfide dept kartı var; sonrası w 3.
3. Bot (N=16, `FAZ2=1`): kısa ve tam mesaide dept teklif run% ≥ %55; tam mesai `OGLE=1` Öğle açıldı / 13:30'da sağ
   = %100; takılı 0.
4. Metin: Hayro canlıyken açılan Öğle için ek satır gerekiyorsa Narrative'in (Pınar); sayı tarafı hazır.
