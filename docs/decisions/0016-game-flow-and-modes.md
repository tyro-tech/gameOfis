# 0016. Oyun akışı ve mod mimarisi: tek akış durum makinesi, mod = yapılandırma, sürümlü kayıt

- Durum: Kabul edildi (Cenk 2026-12-04)
- Tarih: 2026-12-04 · Karar veren: Cenk (Faz 0; koordinatör aktarımı, "evet onaylı") · Yazan: Engineer
- İlgili: vizyon `docs/design/vision.md` §4, §9; ADR 0014 (platform/storage), 0017, 0018, 0019
- Dayanak (skill, `.claude/skills/`): `save-systems` (tam sayı sürüm, adım adım göç, yeni kaydı reddet, yedek, sürüm başına fixture), `roguelike` §3/§6 (run durumu ile profil durumu ayrı), `phaser-core` (kurallar sahne dışında; restart'ta durum sızıntısı)

## Bağlam

Vizyon üç mod (Hikâye 2 hafta + 2. tur, Survivor, Fazla Mesai), mesailer arası merkez (çay ocağı) ve "Fesih'te gün ilerlemez, hikâye ilerler" kuralını getiriyor. Bugünkü kod bunu taşıyacak omurgaya sahip değil:

- **Akış dağınık.** 13 dosyada 36 `scene.start/launch/restart` çağrısı var (`flow.ts`, `GameScene` 6, `UIScene`, `TitleScene`, `ui/title-settings.ts` 5, `ui/overtime-ui.ts`…). "Mesaiden sonra nereye?" sorusunun cevabı tek yerde değil; test için Phaser açmak gerekiyor.
- **Mod bir bayrak kümesi.** `GameScene.init` 15 alan alıyor (`quick`, `tutorial`, `ride`, `after`, `ot`, `daily`, test kancaları); `end()` bu bayraklara göre dallanıyor. Başlıktaki seçici `of_mode` (`quick | full | ot`) Kısa/Tam'ı mod gibi tutuyor.
- **Kayıt sürümsüz.** `SaveData` ~45 alan, sürüm alanı yok; yükleme `{...def(), ...s}` sığ birleştirme, `migrate` yalnız `catchUpGifts`. Alan anlamı değişirse (3 hafta → 2 hafta, `day` → Hikâye ilerlemesi) kayıt sessizce bozulur. İlerleme sayılabilecek 5 değer kayıt dışında, ayrı `localStorage` anahtarlarında (`of_quick`, `of_mode`, `of_best`, `of_persona`, `of_hero_seen`); yedek/içe aktarma bunları taşımıyor.
- **Durum sahnelerin içinde.** `Save.data` 30 dosyada 191 yerde (testler hariç) doğrudan okunup yazılıyor (GameScene 34, flow 25, cuts 15).

## Karar

**1. Tek akış durum makinesi (saf) + tek yönetmen (Phaser).**

- `systems/flow-machine.ts` saf: `next(state, event, ctx) → { state, steps }`. Durumlar: `boot → cover → menu → hub → prep → shift → result → hub …`; `prep` sabah adımlarıdır (ara sahne, yolculuk, Mesai Kartı), `result` tutanak + akşam twist'i. Yan durumlar: `shop` (hafta sonu / Özlük), `record` (Sicil), `ending`. Olaylar: `bootDone, coverDone, pickMode, startShift, shiftEnd(result), stay(ot), leaveHub, quit, back`.
- `steps` sahne listesidir (`{scene:'Cut', data} → {scene:'Agenda'} → {scene:'Game', data: RunConfig}`); ara sahne bir durum değil adımdır.
- `systems/flow-director.ts` adımları oynatan **tek** yerdir; `scene.start/launch` yalnız orada. Sahneler geçiş istemez, olay yollar: `flow.send({ type: 'shiftEnd', result })`. Geçersiz olay durumu değiştirmez, hata atmaz, `Crash.report` uyarısı yazar (donma yok).
- Merkez her modda zorunlu değil: mod yapılandırması `hub: true` ise `result → hub`, değilse `result → menu` (ya da "Tekrar").

**2. Mod = yapılandırma nesnesi; süre parametre.**

- `data/modes.json` + `systems/mode.ts` (`ModeDef`): `id` (`story | survivor | overtime | daily | tutorial`), `personas` (`['pinar']` | `unlocked`), `clock` (`day` 09–18 | `overtime` 18–24), `pace` (`param`: Kısa/Tam oyuncu seçer | `fixed`), `calendar` (`weeks`, `advanceOnLose`), `hub`, `cuts` (sabah/akşam/gün içi), `agenda`, `curse` (`daily | contract | none`), `bosses` (`day | hourly`), `ending`, `saveScope`.
- Run girişi tek değişmez nesne: `RunConfig = { mode, persona, pace: 'quick' | 'full', seed, day, tea, debug }`. `GameScene.init(cfg: RunConfig)`; test kancaları `cfg.debug` altında. Kısa/Tam artık mod değil, `pace` (Fazla Mesai'de yok sayılır).
- `end()` mod dalı yazmaz: saf `RunResult` üretir; kayda etki `applyResult(save, cfg, result)` modun kural tablosundan (Hikâye: kazanınca gün ilerler, Fesih'te `tries++` ve hikâye sayaçları; Survivor: istatistik + prim; Fazla Mesai: `recordOt`; Vaka: `hold/release`).
- Sahne dışında durum: **akış** (oturum: mod, persona, sıradaki adım), **kayıt** (kalıcı), **mod** (salt okunur yapılandırma). Mesai içi `RunState`'i GameScene'den ayırmak bu ADR'nin kapsamı dışında (ayrı iş, ölçümle).

**3. Sürümlü kayıt + zincirli göç.**

- Anahtar `of_save_phaser_v1` kalır (ADR 0014: storage taşınınca da aynı); kökte `schema: number` (yoksa 1).
- `systems/save-migrate.ts`: `MIGRATIONS[n]` kaydı n → n+1 götüren saf fonksiyon; `CURRENT = MIGRATIONS.length + 1`. Yükleme: ayrıştır → zinciri koş → `normalize` (sayı NaN/string → varsayılan, dizi değilse `[]`, bilinmeyen alan korunur) → `reconcile` (bugünkü `catchUpGifts` gibi her yüklemede kural uyumu; şema değil).
- **Yedek ve güvenli yazma** (`save-systems` §2): her yazımda önceki geçerli kayıt `of_save_bak`'a, yeni kayıt ana anahtara (localStorage tek anahtar yazımı bölünmez; Capacitor Preferences'ta aynı sıra). Ana kayıt ayrıştırılamaz ya da doğrulanamazsa yedekten açılır ve oyuncuya tek satır bildirilir; ikisi de bozuksa yeni kayıt + bozuk ham metin `of_save_bad`'e (silinmez, destek için).
- Göç fonksiyonları **asla silinmez** (silinen göç o sürümdeki her kaydı yolda bırakır); şema başına en az bir değişmez fixture.
- Kayıt `schema > CURRENT` ise (eski sürüm sekme/PWA önbelleği yeni kaydı açtı): kayıt olduğu gibi okunur, **yazma kapanır**, güncelleme bildirimi (T21) gösterilir. Yeni kaydı eski kod ezmez.
- **Dilimler** (`roguelike` §6): `profile` (açılan persona, prim, Özlük, istatistik, `rel`, `gifts`, görülenler; ölümle silinmez), `story` (Hikâye turu; "yeni tur" yalnız bunu sıfırlar), `today` (gündem, lanet, `dayPick`, `secim`, `morn`, `tea`: gün sonunda `applyResult` temizler). **Mesai içi run durumu kayda yazılmaz**: yarıda kalan mesai baştan başlar (bugünkü davranış, T21 uyarısı da bunu söyler).
- Yeni kod `Save.data` alanına doğrudan yazmaz; dilim başına saf `apply*` fonksiyonu (`(sv, …) => void`, birim testli). Eski 191 referans dokunuldukça taşınır.
- İlk göç (schema 2, geçiş adımı 1): ilerleme anahtarları kayda (`prefs { mode, pace, persona }`, `seen.hero`, `best`); eski anahtar açılışta kayda katılır ve silinir. Hikâye göçü (schema 3, adım 5): `story { week, day, tries, done, tour, ending }` eski `day` / `finale`'den türetilir (H3'teki kayıt H2 Cuma'ya kırpılır, aşağıda Kararlar); `clues: []`, `tea: null`, `rel` persona eksenleriyle genişler. Cihaz ayarları (`of_mute`, ses, `of_fps30`, `of_bigtext`, `of_shake`, `of_haptics`, `of_keyhints`, `of_skip`, `of_ride`, ulti ayarları) kayıt dışında kalır; tanılama (`of_funnel`, `of_ptlog*`, `of_upd_skip`, `of_lastErr`) da.

**4. Geri kaymayı önleyen mandal (ratchet).** Vitest `flow-ratchet.test.ts` kaynakta sayar: director dışındaki `scene.start/launch/restart` ve `Save.data` yazımları testteki taban sayıyı aşamaz; sayı yalnız düşer, düşünce taban aynı commit'te güncellenir. Kural belgede değil testte yaşar (ADR 0015 deseni).

## Seçenekler

| Seçenek                                                        | Neden reddedildi                                                                                                 |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `flow.ts`'i büyütmek, sahne yöneticisini olduğu gibi kullanmak | Geçiş kuralı 13 dosyada kalır; akış Phaser'sız test edilemez; yeni mod = yeni dallar.                            |
| Hazır durum makinesi kütüphanesi (XState vb.)                  | ~10 durum için paket bütçesine (Phaser hariç 300 KB) yük, ekip öğrenme maliyeti; saf TS tablo yeterli ve okunur. |
| Mod başına GameScene alt sınıfı                                | 3.565 satırlık sahneyi kalıtımla çoğaltır; Fazla Mesai aynı sahnede "Kal" ile başlıyor, kalıtım bunu kırar.      |
| Her şema için yeni anahtar (`of_save_v2`)                      | İki anahtar uyumsuz kalabilir, içe aktarma iki yerden okur; tek anahtar + `schema` + yedek daha basit.           |
| Göçsüz "varsayılanla birleştir" (bugünkü)                      | Alan anlamı değişince (hafta yapısı, `day`) veri sessizce yanlış okunur; test edilebilir bir sözleşme yok.       |

## Sonuçlar / riskler

- Yeni mod ya da akış adımı = `modes.json` satırı + makine tablosu satırı + test; sahne kodu değişmez.
- Hikâye ilerlemesi persona bağımsız `day` yerine `story` diliminde; Survivor ilerlemesi (prim, Özlük, açılan persona) ortak kalır. Hikâye "yeni tur" yalnız `story` dilimini sıfırlar.
- **Risk:** Director'a geçişte sahne yeniden kurulumu (`main.ts` düzen değişince menü sahnelerini `restart` ediyor). Önlem: restart director'ın son adım verisiyle yapılır; `layout-shots` ve `opening.mjs` kareleri önce/sonra.
- **Risk:** göçte veri kaybı. Önlem: yedek anahtar, değişmez fixture'lar, idempotent yükleme testi.
- **Risk:** restart'ta durum sızıntısı (`phaser-core` scene-flow: sahne örneği yeniden kullanılır, kurucuda atanan alan bir kez atanır). Önlem: `RunConfig` geçişinde run alanları yalnız `init`'te kurulur, modül düzeyi diziler `shutdown`'da boşalır; `day.mjs` iki mesaiyi arka arkaya oynatıp ikincinin temiz başladığını doğrular.
- **Risk:** büyük dosyalarda (GameScene, UIScene) paralel dal çakışması. Önlem: adımlar küçük, her biri tek sorumluluk; ratchet büyük toplu düzeltme istemez.

## Test kapsamı

- **Birim (Vitest):** makine tablo testi (her durum × olay; geçersiz olay = aynı durum); `modes.json` doğrulama (bilinmeyen alan, eksik persona); `RunConfig` kurucusu (eski scene data → `RunConfig` adaptörü); `applyResult` mod başına (Hikâye Fesih'te gün sabit, `tries++`); göç zinciri, `normalize` (NaN, string sayı, `null`), `schema > CURRENT` yazma kilidi, yükle → yaz → yükle eşitliği; yarım yazılmış ana kayıt → yedekten açılır (`save-systems` §5 deseni); ratchet.
- **Eski kayıt:** `game/tests/fixtures/saves/v1-*.json`, değişmez (yeni şema yeni fixture ekler, eskisi silinmez): boş, ilk gün, prolog yarıda, H1 Cuma, H3 `finale: istifa`, Murat +10 açık, Fazla Mesai açık, Vaka sürerken (`held`), bozuk alanlar, gelecek şema. Her biri: göç sonrası `schema === CURRENT`, prim/Fesih/açılan persona/`rel`/`gifts`/Özlük korunur, NaN yok.
- **Entegrasyon (headless):** `day.mjs`, `overtime.mjs`, `opening.mjs` akış izini (`__flow.trace`: sahne sırası) beklenenle karşılaştırır; `?save=<fixture>` kancası eski kaydı tarayıcıda yükler, bir mesai oynar.
- **balance:gate / tam gün:** adım 3–4 davranış değiştirmez: aynı seed ile `day.mjs` sonuç özeti ve `balance:gate` çıktısı önce/sonra aynı (fark = 0); fark varsa birleşmez.

## Geçiş planı (her adım ayrı dal, `npm run check` yeşil)

1. **S** — `schema` alanı, göç zinciri, `normalize`, yedek (`of_save_bak`, bozuk ham metin `of_save_bad`), gelecek şema kilidi, değişmez v1 fixture'ları; schema 2 göçü (5 ayrı anahtar kayda). Dilimler (`profile / story / today`) yalnız tipte (`save-migrate.ts` `SLICES`). Davranış aynı.
2. **S** — ratchet testi (bugünkü sayılar taban).
3. **M** — `ModeDef` + `RunConfig`; `GameScene.init` adaptörle `RunConfig` alır, mod bayrakları `cfg.mode`'dan; `end()` → `RunResult` + `applyResult`. Aynı seed, aynı sonuç.
4. **M** — akış makinesi + director, bugünkü akış birebir (Kapak → Title → HeroIntro → Cut → Agenda → Game → tutanak → Title/Shop); sahnelerdeki geçişler director'a; ratchet 0.
5. **M** — schema 3 göçü (`story`, `clues`, `tea`, `rel.<persona>`; H3 → H2 Cuma kırpması burada, 2 haftalık takvimle birlikte, Faz 4), Hikâye takvimi `modes.json`'da 2 hafta (final H2 Cuma; `final.json` + hafta çarpanı Designer/Narrative ile), Hikâye `enabled: false` arkasında.
6. **L (Faz 1)** — menüde üç mod, Hikâye akışı merkezle (ADR 0019), Survivor/Fazla Mesai `hub: false`.

Durum (2026-12-04): 1–2 F1; 3–4 F4 (`modes.json`, `RunConfig`, `applyResult`, kayıt schema 5 = mod/tempo ayrı; `flow-machine.ts` + `flow-director.ts`, mandalda dağınık geçiş 0). Fazla Mesai bugün tempoyu okuyor (saat kotası, prim): `pace: param` (eşlik); "Fazla Mesai'de yok sayılır" Designer kararıyla ayrı iş.

Durum (2026-12-09, F4H): Hikâye ile Survivor takvimi ayrıldı (schema 8). Tam `story { week, day, tries, done, tour }` taşıması yerine en küçük ayrım: üst düzey `day/tries/next/lastTwist` oynanan kapsamın takvimi, öteki `cal`'da park eder (`systems/calendar.ts`; kapsam = Hikâye dilimi, yönetmen + `GameScene.init` kurar, açılış ve Ana menü Survivor). Gerekçe: ~40 okuyucu (sabah, ara sahne, twist, gündem, `Save.dayIdx/weekNo`) değişmeden doğru takvimi görür. Hikâye sonu `story.done`, Survivor finali `finale` (R20 yalnız ondan); `finaleBy` göçte kalkar (Hikâye sonu `story.done`'a taşınır, Hikâye izi olan eski kayıtta takvim Hikâye'ye de kopyalanır). `tour` üst düzeyde kalır (yalnız Hikâye yazar).

## Kararlar (2026-12-04)

- **H3'te kalmış kayıt H2 Cuma'ya kırpılır** (Cenk, evet). Göç Faz 4'te, 2 haftalık takvim gelince yazılır (geçiş adımı 5, schema 3); şimdi yazılmaz. Fixture `v1-week3-finale-istifa.json` bugünden durur.
- **Kısa/Tam mod değil, bir ayar** (`pace`; her modda geçerli, Fazla Mesai'de yok sayılır). CEO kararı (Cenk bıraktı).
- **Fazla Mesai baştan açık** (`modes.json` kilitsiz). CEO kararı (Cenk bıraktı); Cenk 2026-12-02 kararının teyidi.
- **1. haftadan sonra Pınar'a başlangıç silahı seçimi** (Hikâye; `RunConfig`'e silah alanı Faz 1'de). CEO kararı (Cenk bıraktı).
- **Murat'ın Torpili** kabul (her yenilgide −%5, tavan −%25, Hikâye'de açık, ayarlardan kapanır; ayrıntı ADR 0019 §5). CEO kararı (Cenk bıraktı).

## Açık sorular

1. ~~H3'te kalmış kayıt~~ Kapandı: H2 Cuma'ya kırpılır (Kararlar).
2. Survivor'da gün kuralı ve hafta çarpanı oyuncu seçimi mi, sabit mi? (Vizyon "gün kuralı serbest" diyor; hafta zorluğu açık.)
3. Prim/Özlük ekonomisi Hikâye ile Survivor arasında ortak mı? (Öneri: ortak; Hikâye yeni turu ekonomiyi silmez.)
4. Birden çok kayıt yuvası gerekir mi? (Öneri: hayır; tek kayıt, dilim başına sıfırlama.)
