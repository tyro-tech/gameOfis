---
title: Ara konuşma hataları ve seçimlerin etkisi (QA bulguları)
owner: qa-engineer
status: draft
updated: 2026-12-02
---

# Ara konuşmalar: hata listesi ve seçim etki tablosu

Cenk'in şikâyeti (2026-12-02): "Ara konuşmalar hiç işe yaramıyor, çaycı ya da boss'larla; bazıları bozuk, açılıp kayboluyor. Diyalog seçimleri çok basit, neye etki ettiği belli değil, gidişatı etkilemiyor." Kod değişmedi; yalnız ölçüldü ve okundu. Düzeltme sahibi: Engineer (kod), Designer (denge), UX (gösterge), Narrative (metin).

## 0. Yöntem ve ortam

- Taban: `origin/main` 7af8a95, ayrı worktree, `vite build`, headless Chromium (`--mute-audio`, `of_mute=1`, `?test`), 390×844 dpr 2.
- Makine ölçüm sırasında yoğundu (load 25–37, ~30 başka headless Chromium; oyun 3–4 fps). Bu yüzden **gerçek süreye güvenilmedi**: Ara sahne `CutScene.update(0, 16)` ile sanal zamanda sürüldü (sahnenin kendi saati `clk`), Murat Bey ve boss konuşmaları `manual: true` modunda `G.step(1/30)` ile adımlandı. Aşağıdaki süreler oyun/sahne saatidir, duvar saati değil.
- Gerçek akış için `manual: false` kullanıldı (ara sahneler açık, seçim özelliği `approved: true`). `day.mjs` bu akışı hiç görmez: `manual` modda `cutsOn()` false (bkz. §5).
- WebKit/iPhone cihazında denenmedi.

## 1. Hata listesi (kök neden adayı dosya:satır ile)

| # | Öncelik | Belirti | Kök neden | Devir |
| --- | --- | --- | --- | --- |
| B1 | P1 | "Lafı kes" düğmesi, NPC daha konuşmadan **ilk (anlatıcı) panelde** belirir ve basılabilir; basınca seçim "kes" diye kayda geçer. Murat'ta o günün tüm çayı gider, müdürde `can` canı +%10 / prim −%10, boss'ta boss hızlı başlar. Tepki metni ("Peki ablacım. Çay da sonra.") hiç yapılmamış bir kesintiye cevap. | `tickChoice` her panelde `showCut(canCut(...))` çağırır, `open` (`this.i === c.at`) ile kapılamaz (`CutScene.ts:359`); `choose('cut')` da panel sırasına bakmaz (`CutScene.ts:308`); `showPanel` her panelde `clock.open` ile 300 ms sayacını sıfırlar (`CutScene.ts:252`). Tasarım "satır yazılırken" der (`docs/design/ulti-and-choices.md` §3), yani açılış paneli. | Engineer |
| B2 | P1 | Ara sahne açılırken parmak ekranda basılıysa (joystick), kalktığı an **dokunuş sayılır**: yazı tamamlanır/panel atlar; A/B belirdikten sonra B'nin üstünde kalkan parmak B'yi seçer. | `button()` yalnız `pointerup` dinler, basış kontrolü ve açılış kilidi yok (`ui/theme.ts:76`); resim de aynı (`CutScene.ts:128`). Aynı kök neden terfi kartında 2026-12-01'de kapatıldı (`ui/tap-pick.ts`), Cut ve ChoicePanel'e taşınmadı. | Engineer (+ UX: eşik) |
| B3 | P2 | Murat Bey'in çay verirken hitabı ("Ablacım, çay! Story'den önce iç.") **okuma süresinin %42'si** kadar görünür; hemen ardından fısıltı gelir, sanki konuşma açılıp kayboluyor. | Fısıltı `n.t > 1.1` sn'de aynı konuşanın balonunu değiştirir (`npcs.ts:84`, `GameScene.say` `:2231`); hitap `readTime` = 1,8–3,3 sn ister (`speech.ts:23`). Fısıltı olasılığı ≥ %90. | Engineer |
| B4 | P2 | Murat Bey hareket eden kahramana **yetişmez**: sabit duran oyuncuya 7,5 sn, daireyle yürüyene 3,2 sn, ondan sürekli uzaklaşana hiç (70 sn'de varmadı, `stuck`). Varmayan Murat çay vermez, fısıldamaz. Ayrıca 10:30 ara sahnesi ("Al çayını…") Murat henüz görünmeden ~7 sn önce oynar. | Murat `viewR` kadar (334 px) uzakta doğar, `WALK_IN = 40` px/sn; kahraman hızı 50–66 (`persona.json`). `in` durumunda zaman aşımı ya da ışınlama yok (`npcs.ts:39,68`). Ara sahne `doEvent`'ten (`spawnMurat`) önce açılır (`GameScene.ts:1336`). | Engineer (davranış), Designer (kural) |
| B5 | P2 | Bekleyen terfi varken ara sahne olayı aynı adımda tetiklenirse **terfi kartı ara sahnenin arkasında açılır** (`choosing` + `cutting` birlikte); boss öncesi sahnede kapanınca boss giriş kartı ile terfi kartı aynı anda. | Terfi açma kapılanmamış: `if (pendingLv > 0 && !choosing && rt >= lvlReady) openLevelUp()` (`GameScene.ts:1974`); Öğle Arası ve ulti `cutting/revealing` bakar (`faz2-fx.ts:125`, `canPressUlti`), bu yok. Olay adımın başında, terfi sonunda çalışır. | Engineer |
| B6 | P3 | Boss giriş kartı 3,8 sn'de kendiliğinden kapanır; ipucu (oyuncuya asıl bilgi) ~1,8 sn'de tam görünür, yani ~2 sn okuma payı. Projenin kendi okuma normuyla (`readTime`: 0,3 sn/kelime + 1,2) replik + ipucu 4,8–5,4 sn ister. Dokununca 0,9 sn sonra kapanır. | `delayedCall(3800, close)` (`UIScene.ts:1384`), daktilo 820 ms'de başlar, ipucu 1500 ms'de belirir. | UX |
| B7 | P3 (test) | Ara sahne + seçim + üst üste bindirme hiçbir testle korunmuyor; yukarıdakilerin hiçbiri CI'da kırmızı olmaz. | `day.mjs`/`overtime.mjs` `manual: true` çalışır, `cutsOn()` false; `choices.test.ts` yalnız saf mantık. | QA + Engineer (§5) |

Bakılıp temiz çıkanlar: Cut kendiliğinden kapanmaz (sonuç panelinden sonra 30 sn sanal süre sonra hâlâ açık); `cutWatch` (1,5 sn) normal akışta tetiklenmez; tüm Murat/boss balon metinleri ≤ 40 karakter, ekrana sığar; seçim etkileri uygulanır (§3, hepsi ölçüldü); konsol hatası yok (`ERRS []` her koşuda).

## 2. Üç soru

1. **Başka overlay diyaloğu kapatıyor/onunla yarışıyor mu?** Kapatan yok, yarışan var: B5. Terfi kartı ara sahne varken açılabilir; boss öncesi sahnenin ardından boss giriş kartı doğrudan gelir (tasarım gereği), terfi bekliyorsa onunla birlikte. Bildirim bandı ara sahnenin arkasında akmaya devam eder: 10:30 sahnesinde 10:29 "REPLY-ALL MAİLLERİ" bandı sahne açıkken süresini doldurur, kimse görmez. Çay/boss sahneleri banner, ulti ve Öğle Arası ile çakışmadı (Öğle Arası `cutting/revealing` ile bekler).
2. **Otomatik kapanma okumaya yetiyor mu?** Ara sahne hiç kapanmaz. Cevap penceresi (kilit 250 + 3500 + coyote 250 = 4,0 sn, satır bitince başlar) iki ≤ 30 karakterlik seçeneği okumaya yeter. Murat'ın hitap balonu yetmez (B3). Boss giriş kartı ipucuna yetmez (B6).
3. **Dokunuş seçim mi sayılıyor, kapatma mı?** İkisi de, kaza ile (B2). Joystick parmağı kalkarken Devam alanında panel/yazı atlar, B/A üstünde kalkarsa seçim olur.

## 3. Seçimler bugün neyi değiştiriyor

Ölçüm: `__ofisChoices.botChoose` ile her seçim ayrı oyunda uygulandı, ardından çay iyileşmesi, boss canı, ulti çubuğu ve `dfx` okundu (Pınar, seed 42, Pzt). Sayılar `data/choices.json`'dan, etki kodu `systems/choices.ts` + `choices-fx.ts`.

| Sahne (ne zaman) | Seçenek | Gerçek etki (ölçülen) | Oyuncu nerede görüyor |
| --- | --- | --- | --- |
| **Murat Bey** (10:30, yalnız ilk ziyaret) | Dinle (süre dolunca) | Sonraki boss'tan 10 sn önce "FISILTI" banner'ı | Banner + tepki metni (tek görünür etki) |
| | A "Eline sağlık Murat Bey." | Çay iyileşmesi ×1,25: 30 → 38 can, çay başına +8 | Hiçbir yerde |
| | B "Çayı masama bırakır mısın?" | XP ×1,05, çay ×0,9: 30 → 27 | Hiçbir yerde |
| | Lafı kes | O gün Murat çay getirmez (bu ziyaret çaysız, sonrakiler gelmez); artısı yok | Çay hiç gelmez (nedeni anlaşılmaz) |
| **Müdür** (15:00 `can`) | Dinle | Yok | — |
| | A "Tabii, bakarım." | Prim ×1,15, düşman canı ×1,05 | Tutanakta "Diyalog seçimi +%15" |
| | B "Bu benim işim değil." | Doğma ×0,92, prim ×0,9 | Tutanakta "−%10" |
| | Lafı kes | `can` canı ×1,1 (420 → 462), prim ×0,9, ulti +10 | Tutanakta "−%10"; gerisi yok |
| **Boss öncesi** (16:30 `bedo`; Cuma 17:30 `gm`; Cuma'da `bedo` seçimsiz) | Dinle | Boss canı ×0,92 (480 → 442) | Hiçbir yerde |
| | A | Boss canı ×0,96 (461), prim ×1,05 | Tutanakta "+%5" |
| | B | Boss canı ×1,05 (504), prim ×1,2 | Tutanakta "+%20" |
| | Lafı kes | Boss hızı ×1,15, ilk darbe %6, ulti +25 | Hiçbir yerde |

Bulgular (Cenk'in üç cümlesi karşılığı):

- **"Neye etki ettiği belli değil":** HUD etki çipleri yalnız LANET/GÜNDEM/DÜN/SABAH'ı gösterir (`ui/effect-chips.ts`), seçim yok. Tepki paneli NPC'nin esprisidir, sayıyı söylemez. Tek geri bildirim: Murat'ın Dinle bannerı ve gün sonu tutanağındaki prim satırı (seçimlerin yarısında bile prim yok: Murat'ta hiç, Dinle'de hiç).
- **"Gidişatı etkilemiyor":** Tüm etkiler yalnız o gün (`applyDayEnd` `secim`'i siler, `systems/meta.ts:190`), en büyüğü boss canında ±%8, çayda +8 can, primde −%19…+%38 toplam. Gün içinde ölçülemeyecek kadar küçük; ertesi güne, muhabbete, boss/Murat davranışına, hikâyeye hiçbir kanca yok: `Save.data.tutum` yalnız Sicil'de okunur (`ServiceRecordScene.ts:186`), Murat etiket ad alanlarında `choice` yok (`muhabbet.ts` `NAMESPACES`).
- **Sicil "Tutum" kutusu anlamsız:** `CHOICE_LABEL` nötr yer tutucu ("Seçenek A · 3"); hangi sahnede hangi A olduğu söylenmez (`choices.ts:138`).
- **"Çok basit":** her sahne tek soru, iki kısa cevap, 4 sn pencere; "Dinle" düğmesi yok (süre dolması), keşfi tek ilk-kez ipucu cümlesine bağlı. Lafı kes Murat'ta yalnız zarar (artısı yok), Boss'ta Dinle (−%8 can) A'yı (−%4 can, +%5 prim) kabaca geçer; seçenekler eşit ağırlıkta değil.
- **Ölü veri:** `choices.json` boss sahnesi metinlerinde `can`, `kuyruk`, `m55` anahtarları ulaşılmaz (`mids` yalnız `bedo`/`gm`); her sahnede `text.cut` alanı hiçbir yerde okunmaz (`choiceLines` yalnız `interrupt.label` kullanır). `kuyruk` (12:00) ve `m55` ara sahnesi seçimsiz.
- **Süreklilik:** Murat seçimi ("Al çayını ablacım. Kulağına bir şey diyeceğim") sahnede anlatıcı metniyle aynı kutuda, konuşan adı/portre yok; hemen ardından banner'da ve NPC olarak üç kez daha Murat konuşur (§B4). Bedo/müdür sahnesinden hemen sonra boss giriş kartı başka bir selam verir.

## 4. Yeniden üretim (kısa)

Hepsi: `npm run game:build`, sonra `?test` sayfası, kayıt temiz, `of_mute=1`.

- **B1:** `Game` başlat (`manual` yok, persona/seed ver), `G.t = 149.9`, `Cut` açılınca `C.update(0,16)` × 40, ardından `C.choose('cut')`. Beklenen: reddedilir. Gerçekleşen: `C.i === 0`, `chc.hold != null`, `Save.data.secim.murat === 'cut'` (`muratAt: 0`), tepki paneli "Peki ablacım. Çay da sonra." Ekran görüntüsü: ilk panelde "Sonra anlatırsın." düğmesi görünür.
- **B2:** `page.mouse.down()` (oyun alanında, y≈798), `G.t = 149.9`, Cut açılsın, `page.mouse.up()` aynı noktada: `typed` 28 → 80 (yazı atladı). A/B belirdikten sonra aynı noktada kalkış: `chc.clock.done === 'b'`.
- **B3/B4:** `manual: true`, `G.t = 149.9`, `G.step(1/30)` döngüsü; `G.npcs[0]` ve `G.bubbles`'ı kare kare logla. Sabit kahramanda `hist[0]`: balon 1,13 sn görünür, `readS` 2,67. Kaçış modu: joystick Murat'a ters yön, 70 sn sonra `n.st === 'in'`.
- **B5:** `G.pendingLv = 1; G.lvlReady = 0; G.t = 149.9999` (boss için 749.9999). İlk adımda `G.cutting && G.choosing && UI.cards.active`.

Prob betiği oturumun geçici worktree'sinde (`game/qa-tmp/dialog-probe.mjs`) kaldı, commit edilmedi. Yukarıdaki adımlar onu yeniden yazmaya yeter; isteyen Engineer ile `game/tests/dialog.mjs`'e taşınır.

## 5. Önerilen kırmızı testler (Engineer ile; bu belgede yazılmadı)

`game/tests/dialog.mjs` (yeni; `manual: false`, ara sahne sanal zamanla sürülür, sabit süreye güvenmez):

1. İlk panelde `showCut` kapalı ve `choose('cut')` etkisiz; yalnız açılış panelinde ve yazılırken açık (B1).
2. Cut açılmadan basılı parmak kalkınca yazı atlamaz, A/B seçilmez (B2).
3. `pendingLv=1` + olay aynı adımda: `choosing && cutting` aynı anda olmaz; Cut kapanınca terfi (B5).
4. Murat bir sınır süre içinde (ör. oyun saniyesiyle) varır ya da vazgeçer; hitap balonu `readTime` kadar yaşar (B3/B4).
5. Seçim sonrası görünür geri bildirim (UX kararı gelince): çip ya da banner.

Birim düzeyi (`*.test.ts`): `ChoiceClock`'un yanına panel sırası kapısı (saf fonksiyon çıkarılırsa), `npcs` varış süresi/zaman aşımı.

## 6. Devir

- **Engineer:** B1, B2, B5 (net, küçük), B3 (hitabı fısıltıdan önce bitir ya da fısıltıyı `readTime`'a göre ertele), B4 (zaman aşımı/ışınlanma ya da hız kuralı; kural Designer'la).
- **Game Designer (Bedo):** §3 tablo; etkilerin ölçeği (±%8 boss canı gün içinde hissedilmiyor), Murat'ta Lafı kes'in artısı, A/B eşitliği, gün-ötesi kancalar (tutum → ertesi gün Murat/müdür/boss tavrı; `choice:` etiket ad alanı), ölü veri temizliği.
- **UX (Lodos Erhan):** seçimin etkisini oyuncuya göstermek (HUD çipi/ toast/ tepki panelinde etki satırı), konuşan adı/portre, "Dinle"nin görünür olması, boss kartı süresi (B6), Murat balonu görünürlüğü.
- **Narrative (Pınar):** Murat'ın 10:30 sahnesi ile NPC konuşmasının tekrarı; seçim metinlerinde etkiyi ima eden satırlar (metin onayı tüzükte).
