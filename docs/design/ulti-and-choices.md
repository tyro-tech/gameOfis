---
title: Ulti çubuğu, persona ultileri ve diyalog seçimi
owner: game-designer
status: draft
updated: 2026-12-11
---

# Ulti çubuğu, persona ultileri ve diyalog seçimi

> **Güncel durum (2026-12-10, Cenk):** tempo seçimi kalktı; tek tempo, gün boss hariç 3 dk. Bu belgedeki "kısa/tam mesai" ölçümleri, `PACE.quick/full` ve 600/700 sn bot sınırı notları 2026-12-01 dönemine aittir (tarihî); `PACE.full` kodda yok. Ulti ve seçim kuralları (§1–§3) tempodan bağımsız geçerlidir.

Kaynak: Ar-Ge raporu [research/2026-12-01-feel-and-presentation.md](research/2026-12-01-feel-and-presentation.md) §2 kart 1–3, §7. Cenk'in kararları (2026-12-01): ortak ulti yok, 10 personaya 10 ulti; ulti düşman devirdikçe dolan çubukla; telefonda düğme, PC'de tuş, Ayarlar'da "otomatik ulti"; diyalog seçimi yalnız o günü etkiler, Sicil'e tutum yazılır; lafı kesmenin küçük bedeli var. Ulti ve seçenek **adları çalışma adıdır**; metin Narrative'in.

## 0. Ölçüm tabanı (2026-12-01, `game:balance`, K=1, N=3, bot ultisiz)

| Mesai | Gerçek süre | Devrilen (med. aralık) | Alınan hasar | Not |
|---|---|---|---|---|
| Kısa (`PACE.quick`, ×3) | ~400 sn | 840–930 (İbrahim bir koşuda 131) | 75–155 | Bot buna göre ayarlı |
| Tam (`PACE.full`, ×1,5) | 600 sn | 890–1390 (Mahmut 360) | 60–135 | **Bot 600 sn sınırına takılıyor** (`takılı` 2–3/3): tam mesai ölçümü için sınır 700 sn olmalı (Engineer) |

Sonuç: devrilen sayısı personaya göre 3–4 kat oynuyor. Çubuk yalnız "devrilen adet" ile dolarsa İbrahim/Mahmut az ulti alır. Bu yüzden devirme payı düşmanın **xp** değeriyle tartılır, saniye başına tavan konur ve zamanla küçük bir taban dolum eklenir.

## 1. Ulti çubuğu (sayılar)

Çubuk 0–100. Tüm "oyun sn" değerleri oyun saatidir (900 sn = 09:00–18:00), iki mesaide aynı.

| Kaynak | Miktar | Tavan / kural |
|---|---|---|
| Düşman devirme | `0,10 × ed.xp` (zombi 0,1 · takvim 0,4 · kıdemli 0,6) | Devirmeden gelen en çok **2,5 / oyun sn** (1 sn kayan pencere). Nuri'nin tarafa geçirdikleri ve Hale'nin sildikleri doldurmaz |
| Boss'a vuruş | boss maxHp'sinin her %1'i için 0,5 | Boss başına en çok 20; boss devrilince +15 |
| Hasar alma | alınan (dtk sonrası) her 1 can için 0,3 | Vuruş başına en çok 6 (geri dönüş hissi, ama hasar yiyerek doldurmak verimsiz) |
| Taban (zaman) | 0,05 / oyun sn (gün boyu ~45) | Ulti aktifken ve overlay açıkken durur |
| Başlangıç | **20** (boş değil) | İlk ulti ~11:30–12:00 civarı, 12:00 Yemekhane Kuyruğu'na yetişir |
| PACE çarpanı `ultiFill` | kısa 1,0 · tam 1,45 | `PACE` tablosuna yeni alan (`systems/meta.ts`) |
| Persona çarpanı `ulti.fill` | varsayılan 1,0 | Yalnız ölçümde bant dışına çıkan persona için ayar düğmesi |

**Hedef ve tahmin (gün toplamı, başlangıç dahil):**

| Mesai | Devirme | Taban | Hasar | Boss | Toplam | Kullanım |
|---|---|---|---|---|---|---|
| Kısa | ~160 | 45 | ~30 | ~40 | ~295 | **2–3** (hedef ort. 2,5) |
| Tam (×1,45) | ~305 | 65 | ~35 | ~60 | ~485 | **4–5** (hedef ort. 4,3) |

**Davranış kuralları**

| Durum | Kural |
|---|---|
| Dolu (100) | Fazlası kaybolur. Kahraman bir kez balon atar (`QUIP ulti_ready`, Narrative). Çubuk parlar |
| Aktifken | Çubuk dolmaz; bitişte 0. Ayrı bekleme süresi yok (doluluk zaten bekleme) |
| Level-up / ara sahne / mola | Çubuk ve ulti süresi donar (dünya zaten donuk); düğme pasif |
| Boss girişi (`spawnBoss`, slowmo 1,6 sn) | Giriş kartı açıkken ulti basılamaz; otomatik ulti kart kapanınca +0,5 sn bekler. Boss girişi çubuğa bonus vermez |
| Ulti sırasında boss girerse | Ulti süresi donar, kart kapanınca devam eder; iki slow-mo üst üste binmez |
| Ölüm (Mahmut kalkanı dahil) | Çubuk korunur; kalkan ultiyi tüketmez |
| Fazla mesai (GM 60 sn) | Normal çalışır |
| Tetik anı | 80 ms hit-stop (`hitStop`, `manual`'da yok) + ekran flaşı persona renginde + `Haptic.heavy` |

**Otomatik ulti kuralı** (Ayarlar "Otomatik ulti"; bot da aynısını kullanır): çubuk 100 ve aşağıdakilerden biri: (a) kahramanın 90 px'inde ≥ 12 düşman, (b) görüş alanında boss, (c) can < %35, (d) 8 oyun sn'dir dolu bekliyor. Kişiye özel istisna tabloda (`auto` sütunu). Varsayılan: **kapalı** (açık soru Cenk'e, §5).

**Kontrol:** telefonda sağ altta ≥ 56 px yuvarlak düğme (yer UX'in), ikinci parmakla; PC'de `Space` (yedek `E`). Basış 150 ms debounce.

## 2. Persona ultileri

Ortak kurallar:
- **Hasar:** sıradan düşmana maxHp oranıyla (dalga büyüdükçe ölçeklenir). **Boss'a ulti başına toplam en çok boss maxHp'sinin %8'i** (`ULTI_BOSS_CAP = 0.08`; kısa mesaide boss canı zaten ×0,6). Kuyruk segmentleri boss değil, sıradan düşman sayılır.
- **Kontrol etkisi** (sersemletme, tarafa geçirme, çekme, itme) boss'a uygulanmaz.
- **Yavaşlatma ultileri** (Pınar, Timur): yeni alan `ultiSlow` (mevcut `slowmo`'dan ayrı). Dünya dt'si çarpılır; **kahramanın hareketi, silah bekleme sayaçları ve kendi mermileri tam dt** ile ilerler. Boss'lar daha az yavaşlar (aşağıda). Oyun saati (`t`) dünya dt'siyle ilerler: mesai o an gerçekten yavaşlar.
- Süreler gerçek saniye (oyuncunun hissettiği), slow-mo'dan etkilenmez.

| id | Çalışma adı | Etki | Süre | Sayılar | Boss'a etkisi | auto | Uygulama notu (Engineer) |
|---|---|---|---|---|---|---|---|
| `pinar` | Mesai Dışı | Zaman yavaşlar, Pınar tam hızda | 4,0 sn | Dünya ×0,35; düşman mermileri ×0,35 | Boss ×0,6 (yarı etkili); hasar yok | std | `step(dt)`: `worldDt = dt × ultiSlow`; oyuncu hareketi + `weapons` cd + oyuncu mermisi `dt`. `slowmo` (boss girişi) ile çarpılmaz, büyük olanı geçerli |
| `mahmut` | Emeklilik Dilekçesi | Dokunulmazlık + iten halka | 3,0 sn dokunulmaz; halka anlık | Halka R=90 px, itme 80 px, hasar %40 maxHp, sersemletme 1,0 sn | İtme/sersem yok; hasar ≤ %4 | can<%35 öncelikli | `p.dtk = 0` geçici (recompute sonrası katman); halka faks itme kodunu (`weapons.ts` faks) tek sefer çağırır |
| `ibo` | Rollback | Son 5 sn'de alınan hasarı geri verir + çevreyi dondurur | anlık + 1,5 sn donma | İyileşme = son 5 gerçek sn'deki can kaybı, en çok maxHp'nin %40'ı, en az %10'u. 110 px içi düşmanlar 1,5 sn donar (`fz`) | Boss donmaz; hasar yok | son 5 sn kaybı ≥ %20 maxHp ya da can<%35 | Hasar halka tamponu (zaman, miktar), 5 sn. Donma mevcut `freeze`/`e.fz` yolundan. Persona `ulti.hurtFill: 1.5` (hasar dolumu ×1,5) |
| `serkan` | Toplantıyı Ben Ayarlarım | Düşmanları bir noktaya toplar, patlatır | 1,2 sn çekim + patlama | Nokta = kahraman + bakış yönü × 60 px. 140 px içi düşmanlar 220 px/sn çekilir; patlama R=70, %70 maxHp. Çekim sırasında mıknatıs ×3 | Boss çekilmez; patlama ≤ %5 | std | Çekim = `e.x/e.y` doğrudan kaydırma (stun'lı); mıknatıs `p.magnet` geçici çarpan |
| `hale` | Uçak Modu | Ekrandaki bildirim düşmanlarını siler, kalanlar susar | anlık + 2,5 sn | `NOTIFY` (wa, mail, cal, dakika) görüşteyse silinir, en çok 40 (xp düşer, çubuk dolmaz). Diğer sıradanlar 2,5 sn sersem | Boss'un sıradaki saldırı/destek sayacı +1,0 sn ertelenir; hasar yok | görüşte ≥ 15 NOTIFY | `NOTIFY` kümesi (`GameScene.ts:98`); silme `kill(e, {noCharge})`; boss sayacı `bosses.ts` zamanlayıcıları |
| `huseyin` | Toplu Duyuru | Ekrandaki herkese zincir ileti, işaretler | anlık + 5 sn işaret | En yakından başlayan zincir, en çok 25 hedef, hedef başı %50 maxHp. İşaretli düşman 5 sn +%25 hasar alır | Boss zincirde tek halka: ≤ %5 + işaret (+%25, 5 sn; işaretli hasar da %8 tavanına sayılır) | std | **Yavaşlatma/dondurma içermez** (Hüseyin'in "işlemez" kuralıyla çelişmesin); zincir hedef sırası mesafe. İşaret `e.mark` + `hit()` çarpanı. Ad "Herkese Yanıtla" olmasın (evrim/düşman adı) |
| `erhan` | Fırtına Uyarısı | Ekranı süpüren rüzgâr, mermileri siler | 1,0 sn süpürme | Bakış yönünde ekran boyu süpürme; değdiği **tüm düşman mermileri silinir** (boss mermisi dahil), sıradanlar 120 px itilir, %30 maxHp | Boss mermileri silinir; boss itilmez; hasar ≤ %4 | görüşte boss mermisi ≥ 6 ya da std | Mermi dizisi `projectiles.ts`; Lodos itme vektörü yeniden kullanılır |
| `mehmet` | Gizli Görev | Görünmez olur, düşmanlar kopyalara yönelir | 4,0 sn | Başlangıç noktasında 3 kopya (60 px üçgen). Sıradanlar en yakın kopyayı hedefler; kahramana temas hasarı ×0,25. Bitişte kopyalar patlar R=50, %40 maxHp | Boss ilk 1,5 sn kopyaya yönelir, sonra kahramana; patlama ≤ %3 | std | Hedef seçiminde `target = decoy ?? p`; kopyalar `weapons.ts` kopya WeakMap'iyle aynı çizim; kahraman alfa 0,35 |
| `timur` | Sükûnet | Durduğu sürece zaman neredeyse durur | en çok 5,0 sn | Hız < 5 px/sn iken dünya ×0,1; hareket edince ×0,6. Hareket 0,5 sn'yi geçerse ulti biter. "Dururken +%40" pasifi işler | Boss dururken ×0,4, hareketle ×0,8 | std (kahraman durmuşken) | `pinar` ile aynı `ultiSlow` yolu; çarpan her adımda hıza göre |
| `nuri` | Bir Kahve İçelim | Yakındaki düşmanlar kısa süre onun tarafına geçer | 6,0 sn | 100 px içinde en yüksek maxHp'li 12 sıradan düşman taraf değiştirir. 0,5 sn'de bir dibindeki düşmana kendi `dmg`'sinin ×2'si vurur. Düşmanlar onları hedeflemez. Süre sonunda "toplantıdan çıkar": yok olur, xp bırakır, çubuk doldurmaz | Boss ve `kidemli` geçirilemez; boss'a doğrudan etki yok | 100 px'te ≥ 8 düşman | `perks.ts:149` yalaka savaş döngüsü genellenir: `e.ally = until`; düşman hedef/çarpışma döngüleri `ally`'yi atlar |

**Dalga sırası:** A (önce, telefonda onay): `pinar`, `serkan`, `mahmut`, `ibo`. Pınar `ultiSlow` altyapısını kurar, Timur onu kullanır. B: `hale`, `huseyin`, `erhan`, `mehmet`, `timur`, `nuri`.

**Veri biçimi (öneri):** `persona.json` her personada `"ulti": { "dur": 4, "r": 90, "dmg": 0.4, "boss": 0.04, "fill": 1, ... }` (sayılar benim, ad/satır `dialog.json`/`quip.json` Narrative'in). Kod `ulti.id` yerine persona id'siyle davranış seçer.

## 3. Diyalog seçimi: lafı kes / yanıt seç

Seçenekler: **Dinle · Yanıt A · Yanıt B · Lafı kes**. Hepsi yalnız o günü etkiler (`applyDayEnd` sıfırlar). Etkiler mümkün olduğunca `DayFx` eksenleriyle (`espd, ehp, spawn, heal, hp, area, xp, boss{type:{hp}}`, gündemdeki `pay`); çarpanlar o anki `dfx`'e `mergeFx` ile çarpılır ve `recompute` çağrılır (gün ortasında: etki o andan sonra).

| Sahne | Ne zaman | Dinle | Yanıt A (çalışma adı) | Yanıt B | Lafı kes (bedel) |
|---|---|---|---|---|---|
| **Murat Bey** | Sabah varış paneli Murat ise orada; değilse 10:30 `mid: murat` | Fısıltı: günün ilk boss'u 10 sn önce sezilir (Erhan'ın sezme işareti) | "Sağ ol abim" (sıcak): `heal ×1,25` (çay 30 → 37) | "İşim çok abim" (işkolik): `xp ×1,05`, `heal ×0,9` | Sahne anında biter. **Bedel:** o gün Murat Bey bir daha çay getirmez (15:00 ziyareti iptal; 10:30'daysa bu ziyaret de çaysız gider) ≈ 2–4 çay = 60–120 can |
| **Müdür** | 15:00 `mid: can` (Performans Müdürü) | Etki yok (nötr) | "Tabii, hallederim": `pay ×1,15`, `ehp ×1,05` | "Bu benim işim değil": `spawn ×0,92`, `pay ×0,9` | Sahne biter. **Bedel:** müdürle ilişki düşer: `boss.can.hp ×1,10`, `pay ×0,9`. Ödül: çubuk +10 |
| **Boss öncesi** | Günde bir kez: 16:30 `mid: bedo` (Cuma: `mid: gm`). Müdür sahnesi zaten Performans Müdürü öncesidir | Boss zayıflığını ağzından kaçırır: `boss.<tip>.hp ×0,92` | Sakin/kurumsal: `boss.<tip>.hp ×0,96`, `pay ×1,05` | Meydan okuma: `boss.<tip>.hp ×1,05`, `pay ×1,20` | Boss sinirli başlar: hareket ×1,15 (boss'a özel; `espd` boss'a işlemiyor). Ödül: ilk darbe senden: boss maxHp'nin %6'sı anında + çubuk +25 |

Gerekçe: dinle = sabır, ufak avantaj ama süre harcar; A/B = risk-ödül (prim ↔ yük); lafı kes = hız + anlık güç, bedeli günün geri kalanına yayılır. Hiçbir seçim boss canını ±%10'dan fazla oynatmaz; bot ölçümüyle doğrulanacak (§4).

**Zamanlama (mobil)**

| Parametre | Değer |
|---|---|
| "Lafı kes" görünür/aktif | Panel açıldıktan **300 ms** sonra (önceki dokunuş kaza ile kesmesin); satır yazılırken her an |
| Yanıt seçim süresi | **3500 ms** (geri sayım çubuğu); satır bitince başlar |
| Coyote penceresi | Süre bitiminden sonra **250 ms** daha girdi kabul |
| Süre dolarsa | **Dinle** seçilir (tutuma "dinle" yazılır) |
| "Ara sahneleri geç" açık (`of_skip`) | **Nötr**: hiçbir etki yok, tutuma yazılmaz (geçmek ne ödül ne ceza) |
| Seçenek metni | Tek satır, ≤ 28 karakter (Narrative) |
| Sahne başına ek süre | Dinle ≤ 3 sn; lafı kes ≈ 0 sn. Kısa tempo vaadi korunur (gün kısa kalır) |

**Sicil kaydı (tutum).** Öneri: `Save.data.tutum?: Record<'murat'|'mudur'|'boss', { dinle: number; a: number; b: number; kes: number }>` (kalıcı sayaç) + `Save.data.secim?: { murat?: Ch; mudur?: Ch; boss?: Ch }` (bugünkü seçim, `applyDayEnd` siler). Sicil Dosyası'nda en sık tutum tek satır gösterilir (ör. "Lafı keser: 7"); metin Narrative'in. 3. hafta sahne değişimi (rapordaki öneri) bu sürümde yok: Cenk kararı "yalnız o gün".

## 4. Bot kuralı ve ölçüm

**Bot (`game/tools/balance.mjs`, Engineer):**
- `ULTI=0|1` (varsayılan 1). 1'de bot her adımda §1 otomatik ulti kuralını (ve persona `auto` istisnasını) uygular; Timur için ultiyi durunca basar ve 5 sn kaçmayı bırakır.
- `CH=murat:kes,mudur:a,boss:dinle` ile seçim zorlanır; verilmezse nötr (geç).
- Çıktıya sütun: `ulti` (run başı kullanım), `ultiBoss` (ultiden gelen boss hasarı / toplam boss hasarı).
- Tam mesai ölçümü için gerçek süre sınırı 600 → **700 sn** (bugün tam mesaide bot `takılı` sayıyor).

**Kabul ölçütleri (ölçüm: K=2,5, N=32, her persona; ölçüm döneminde kısa ve tam ayrıydı; bugün tek tempo):**

| # | Ölçüt | Eşik |
|---|---|---|
| 1 | Run başı ulti kullanımı | Kısa ort. 2,0–3,2 · tam ort. 3,8–5,2 (bant dışı persona `ulti.fill` ile düzeltilir) |
| 2 | Ulti açık − kapalı hayatta kalma farkı | Her persona **+0,03 … +0,12** (hiç etkisizse görünmüyor, fazlaysa ezici) |
| 3 | Persona güç puanı yayılımı | Bugün 0,74–0,79 (fark 0,05); ultiyle fark **≤ 0,06**, hiçbir persona ±0,04'ten fazla kaymaz |
| 4 | Boss'u ulti ezmesin | `ultiBoss` ≤ **%12**; boss başına ulti kaynaklı hasar ≤ maxHp %8 (kod tavanı) |
| 5 | Diyalog seçimleri | Her seçim nötre göre hayatta kalma farkı ≤ ±0,05; "Lafı kes" Murat'ta ortalama can kaybı ≤ 2 çay |
| 6 | Takılma ve hata | `takılı` 0, `ERR []` |
| 7 | Telefon | Ulti anında iPhone FPS düşmesi yok (`game:phone`, Cenk) |

Sonuç gdd.md "Güç dengesi"ne yazılır (Bedo, uygulama sonrası).

## 5. Açık kalanlar

- "Otomatik ulti" varsayılanı (öneri kapalı; dokunmatikte ilk 3 mesai açık da olabilir) — Cenk.
- Ulti ve seçenek adları/balonları — Narrative (`/gameOffice-line` ile Cenk onayı).
- Düğme yeri, çubuğun HUD'daki yeri, slow-mo renk dili — UX + Artist.
- Hüseyin'in zincirinin evrim "Herkese Yanıtla" ile görsel karışması — Artist.

## 6. Devir

| Kime | Ne |
|---|---|
| Engineer | `systems/ulti.ts` (çubuk, tetik, otomatik kural), `ultiSlow` (kahraman tam dt), `PACE.ultiFill`, A dalgası 4 ulti, seçim etkilerinin `mergeFx` ile gün ortasında uygulanması, `Save.data.tutum/secim`, bot `ULTI`/`CH`/700 sn |
| Narrative | 10 ulti adı + tetik/hazır balonları, 3 sahne × 4 seçenek metni (persona sesine göre) |
| UX | Düğme (≥ 56 px), PC tuşu, Ayarlar anahtarı, seçim zamanlayıcısı ve coyote göstergesi |
| Artist | Çubuk, 10 ulti ikonu (16×16), slow-mo ve tetik flaşı renkleri |
| Bedo | Uygulama sonrası §4 ölçümü, `ulti.fill` ayarı, GDD güncellemesi |

## 7. Ölçüm (A dalgası)

**Kurulum (2026-12-01, Bedo).** Commit 762be45'in donmuş kopyası (`git archive` → derleme → `vite preview`; paralel B dalgası ölçümü bozmasın diye dev sunucusu değil). `game:balance` botu, K=2,5, kısa mesai ve tam mesai (`of_quick=0`) ayrı. Hayatta kalma = mesaiyi bitirme oranı (`win`); gürültüyü azaltmak için ikinci ölçü saat oranı (`saat/900`). N=32'de win farkının gürültüsü ±0,10, N=64'te ±0,08: ölçüt 2'nin bandı (+0,03…+0,12) bu N ile ancak yön olarak okunur.

**Tur 1 — mevcut değerler (N=32 her hücre):**

| Persona | Kısa ulti/run | Tam ulti/run | Kısa win U0 → U1 | Tam win U0 → U1 | Kısa devrilen U0 → U1 | ultiBoss |
|---|---|---|---|---|---|---|
| Pınar | 2,09 ✓ | 4,16 ✓ | 0,28 → 0,19 (−0,09) | 0,06 → 0,03 | 696 → 692 | %0 |
| Mahmut | 1,88 ✗ | 3,25 ✗ | 0,31 → 0,41 (+0,10) | 0,03 → 0,06 | 465 → 527 | %1,1 |
| İbrahim | 1,44 ✗ | 3,69 ✗ | 0,22 → 0,19 (−0,03) | 0,03 → 0,12 | 556 → 506 | %0 |
| Serkan | 2,88 ✓ | 5,62 ✗ | 0,19 → 0,53 (**+0,34**) | 0,12 → 0,22 | 685 → **1060** | %0,5 |

Bulgular: Serkan'ın topla-patlat ultisi kalabalığı tek seferde siliyor (patlama maxHp'nin %70'i, 140 px çekim), devrilen +%55, kartopu etkisiyle kazanma üç katına çıkıyor: ezici. Mahmut ve İbrahim çubuğu yavaş dolduruyor (az devirdikleri için). Pınar'ın yavaşlatması iki ayrı turda (N=32 ve N=96) hayatta kalmayı düşürdü: 0,29 → 0,20.

**Tur 2 — öneri değerleriyle (kopya üzerinde denendi; kısa N=64–96, tam N=32):**

Öneri: Mahmut `fill` 1,2 · İbrahim `fill` 1,35 · Serkan `fill` 0,9, `dmg` 0,7 → 0,35, `r` 140 → 110 · Pınar `dur` 4 → 5, `slow` 0,35 → 0,25.

| Persona | Kısa ulti/run | Tam ulti/run | Kısa win U0 → U1 | Fark | Saat oranı U0 → U1 | ultiBoss |
|---|---|---|---|---|---|---|
| Pınar (N=96) | 2,17 ✓ | 4,78 ✓ | 0,29 → 0,27 | −0,02 | 0,929 → 0,926 | %0 |
| Mahmut | 2,14 ✓ | 3,62 (alt sınırda) | 0,39 → 0,36 | −0,03 | 0,955 → 0,977 | %1,0 |
| İbrahim | 2,56 ✓ | 4,69 ✓ | 0,23 → 0,27 | +0,04 ✓ | 0,926 → 0,940 | %0 |
| Serkan | 2,23 ✓ | 4,38 ✓ | 0,28 → 0,31 | +0,03 ✓ | 0,918 → 0,918 | %0,4 |

**Kabul ölçütleri durumu (Tur 2):**

1. Kullanım: kısa 2,14–2,56 (hepsi bantta); tam 3,62–4,78 (Mahmut 3,62 bant altına çok yakın; tam mesaide `takılı` koşular sayıyı düşürüyor).
2. Ulti farkı: Serkan ve İbrahim bantta; Mahmut ve Pınar gürültü içinde sıfır (saat oranında Mahmut +0,02). Serkan'ın +0,34'lük ezici etkisi gitti. Pınar'ın ultisi artık zarar vermiyor ama yardım da etmiyor: sonraki tur aday `bossSlow` 0,6 → 0,45 ya da `dur` 6.
3. Personalar arası fark: ulti açık win 0,27–0,36 (fark 0,09) > 0,06; ama ultisiz taban zaten 0,23–0,39 (fark 0,16). Ulti farkı açmıyor, daraltıyor; taban yayılımı bot/karakter dengesi işi (gdd "Güç dengesi").
4. `ultiBoss` en çok %1,5 (tam, Mahmut): ≤ %12 rahat tutuyor.
6. `ERR []` her koşuda. `takılı`: kısa 0; tam mesaide 1–12/32 (Son Dakika Müdürü saati tutuyor, 700 sn sınırı yine dar; ultiye bağlı değil, U0'da da var).

Engineer'ın kısa koşusundaki İbrahim 1,0 / Mahmut 2,0 Tur 1 ile uyumlu (1,44 / 1,88). Tam mesai K=2,5'te kazanma 0,03–0,22: tam mesai bu stres düzeyinde çok sert; ayrı iş (zorluk eğrisi).

## 8. Ölçüm (B dalgası)

**Kurulum (2026-12-01, Bedo).** b82efea'nın donmuş kopyası (`git worktree` → derleme → `vite preview :4199`; dev sunucusunda C aşaması yazılıyordu). `game:balance`, K=2,5. Kopyadaki bota iki yama: `QUICK=0|1` (koşu başında `of_quick` yazar; eski bot `localStorage`'ı temizlediği için tam mesai ancak elle ölçülebiliyordu) ve **Timur dur-bas kuralı** (§4: ulti aktifken durur; hazırken "dursaydım kural basardı" diyorsa durur). Asıl bot bunu yapmıyor: hep yürüdüğü için `autoDecide` Timur'da hiç tetiklenmez (Engineer'a devir). İlk plan N=64 × 10 persona × 2 mesai × ulti aç/kapa idi; yüklü makinede ~5 saat sürecekti, N=16 (kısa) / N=8 (tam) ile kesildi. Timur U1 ölçümü N=64 olarak tamamlandı. **N=16'da win farkının gürültüsü ±0,17**: ölçüt 2 bu turda yalnız "ezici mi" sorusuna cevap verir.

**Kısa mesai (N=16; Timur U1 N=64):**

| Persona | Ulti/run | Win U0 → U1 | Fark | Saat U0 → U1 | Devrilen U0 → U1 | ultiBoss |
|---|---|---|---|---|---|---|
| Hale | 1,9 ✗ (bant altı) | 0,38 → 0,56 | +0,19 | 872 → 876 | 588 → 649 | %0 |
| Hüseyin | 2,7 ✓ | 0,50 → 0,50 | 0,00 | 870 → 849 | 1108 → 1023 | %3 |
| Erhan | 2,6 ✓ | 0,63 → 0,50 | −0,13 | 846 → 857 | 702 → 904 | %5 |
| Mehmet | 2,1 ✓ | 0,44 → 0,31 | −0,13 | 843 → 844 | 750 → 883 | %0 |
| Timur | 2,8 ✓ | 0,38 → 0,53 (U0 N=16) | +0,16 | 864 → 865 | 738 → 948 | %0 |
| Nuri | 1,8 ✗ (bant altı) | 0,25 → 0,19 | −0,06 | 804 → 808 | 583 → 639 | %0 |
| Pınar (A) | 2,3 ✓ | — → 0,25 | | → 830 | → 722 | %0 |
| Mahmut (A) | 2,1 ✓ | — → 0,31 | | → 874 | → 582 | %1 |
| İbrahim (A) | 2,6 ✓ | — → 0,06 | | → 804 | → 667 | %0 |
| Serkan (A) | 2,4 ✓ | — → 0,44 | | → 825 | → 905 | %0 |

**Tam mesai, ulti açık (N=8; Timur N=64):**

| Persona | Ulti/run | Win | takılı | ultiBoss |
|---|---|---|---|---|
| Hale | 1,9 ✗✗ | 0/8 | 2 | %0 |
| Hüseyin | 5,1 ✓ | 0/8 | 1 | %2 |
| Erhan | 4,0 ✓ | 1/8 | 4 | %7 |
| Mehmet | 5,3 (üst sınırda) | 1/8 | 3 | %0 |
| Timur | 4,3 ✓ | 9/64 | 8 | %0 |
| Nuri | 4,9 ✓ | 1/8 | 0 | %0 |

**Kabul ölçütleri durumu:**

1. Kullanım: kısa 8/10 bantta; Hale 1,9 ve Nuri 1,8 hafif altta. A değerleri (b82efea) kısa 2,1–2,6, hepsi bantta. Tam: Hale **1,9**. Kısa ile aynı sayı, yani çubuk dolu bekliyor ve sorun dolum değil, tetik: `autoNotify` 15 görüşteki bildirim düşmanı nadiren birikiyor. Diğerleri 4,0–5,3.
2. Ulti farkı: hiçbir B ultisi Serkan Tur 1 gibi ezici değil. En büyük devrilen artışı Erhan +%29 ve Timur +%28; Serkan Tur 1'de +%55 idi ve kazanma da üçe katlanmıştı, burada win hareketi gürültü içinde. Hale ve Timur yön olarak olumlu (+0,16…+0,19); Erhan ve Mehmet yön olarak olumsuz (−0,13), ama saat oranı ikisinde de düşmüyor (846→857, 843→844): gürültü.
3. Yayılım: kısa U1 win 0,06–0,56, bu N'de okunamaz. **İbrahim 1/16** (A Tur 2'de 0,27). Şans olasılığı ~%5; b82efea'da U0 tabanı ölçülmedi. Yeniden ölçülmeli (N≥48, U0+U1).
4. `ultiBoss` en çok %7 (Erhan, tam mesai): ≤ %12 ✓. Botta hiçbir koşuda boss devrilmedi (bot boss'tan kaçar).
6. `ERR []` her koşuda. `takılı`: kısa 0; tam 0–4/8 (Son Dakika Müdürü, §7'deki gibi ultiye bağlı değil).

**Öneri (ulti.json, Engineer uygular; ölçümle doğrulanmadı, sonraki turda N≥32 ile bakılacak):**

- `persona.hale.autoNotify` 15 → **10** (tam mesaide tetik darboğazı)
- `persona.hale.fill` → **1,2** (sildikleri çubuk doldurmadığı için devirme dolumu düşük: kill 588, Hüseyin'in yarısı)
- `persona.nuri.fill` → **1,15** (tarafa geçenler doldurmuyor; kısa 1,8)
- Diğer B değerleri ve A değerleri olduğu gibi kalır. Mehmet tam 5,3 N=8 gürültüsü; dokunulmaz.

**Açık:** İbrahim yeniden ölçümü (U0/U1, N≥48); Timur dur-bas kuralı asıl bota (Engineer); tam mesai U0 tabanı B dalgası için ölçülmedi.
