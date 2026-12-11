# 0018. Boss karşılaşma çerçevesi: aşama makinesi, saldırı = veri, tek saat kilidi

- Durum: Kabul edildi (Cenk 2026-12-04)
- Tarih: 2026-12-04 · Karar veren: Cenk (Faz 0; koordinatör aktarımı, "evet onaylı") · Yazan: Engineer
- İlgili: vizyon `docs/design/vision.md` §7; `docs/design/boss-hayro.md`, `overtime-mode.md`; ADR 0016, 0017
- Dayanak (skill): `phaser-core` (kurallar Phaser'sız modülde, sahne çizer ve niyet uygular), `roguelike` (haksız ölüm hissi → büyük vuruş telegraph'lı, her hasar kaynağı kayıtta), `game-feel` (vuruş anı geri bildirimi; sarsıntı/flaş Sakin modda kısılır)

## Bağlam

Vizyon her boss'a 2–3 telegraph'lı saldırı, VS tarzı kısa giriş (≤ 2,5 sn, tekrarında ≤ 1 sn) ve boss lider (saat durur, maiyet/kaçış, süre/öfke) istiyor; Fazla Mesai saat başı boss'ları ve 2. turun "Kadrolu Pınar" boss yuvası aynı yapıdan gelmeli. Bugün:

- **Davranış tür dallarında.** `bosses.ts` (648 satır) `bossAI` içinde `if (e.type === 'kuyruk' | 'bedo' | …)`; saldırı sayıları kodda (4,5 sn tepsi, 48 hız, 8 hasar, 6 sn bot…). Yalnız Hayro'nunki `ed.json`'da (`ladle`, `portion`). Telegraph ortak 0,6 sn (`drawBossTells`).
- **Bir boss'u etkileyen 8 bağımsız kural, 8 ayrı yerde:** giriş kartı (`UIScene.showBossIntro`, 3,8–5,6 sn, `holdForReveal`), giriş kalkanı (`boss-gate.ts`), çekilme (`balance.json boss.leave`), gündem kayması (`agenda shiftBosses`), Faz 2 boss maddeleri (`bossmod.ts`), Fazla Mesai ölçeği (`otScale`, `bossMul`), saat rampası (`bossRampMul`), Son Dakika Müdürü'nün saati durdurması. Dalda (`engineer/boss-lead`, BL1) dokuzuncusu: `boss-lead.ts` saf (maiyet ayrımı, formasyon, `LeadClock`) + `boss-lead-fx.ts` yapıştırıcı, `enabled: false`.
- **Saati üç kaynak durduruyor** (giriş kartı, m55, boss lider) ve birbirinden habersiz.
- Boss sırası `events.json` (300 Hayro, 600 Performans, 750 Bedo, 850 GM, 891 m55).

5 boss × 3 saldırı + Fazla Mesai + yeni boss yuvası bu düzende tür dalı olarak eklenirse `bosses.ts` ~1.500 satıra çıkar ve sayılar Designer'a kapalı kalır.

## Karar

**1. Karşılaşma = aşama makinesi (saf).** `systems/encounter.ts`; boss başına bir `Encounter`:

`intro → lock → retinue → fight → rage → (reward | leave) → resume`

| Aşama              | Ne olur                                                                       | Kaynak                                |
| ------------------ | ----------------------------------------------------------------------------- | ------------------------------------- |
| `intro`            | giriş kartı; dünya durur; tam / kısa                                          | ED `boss.intro`, ADR 0017 `bossIntro` |
| `lock`             | oyun saati durur (`clockLock` al)                                             | mod (ADR 0016) + `boss-lead.json`     |
| `retinue`          | en yakın n düşman maiyet, kalanlar kaçar (tek adım)                           | `boss-lead.ts splitRetinue`           |
| `fight`            | saldırı döngüsü; can eşiklerinde evre değişir                                 | ED `boss.phases`, `boss.attacks`      |
| `rage`             | süre dolunca "Toplantı uzadı": hasar/hız ×; `release` sn sonra saat yine akar | `LeadClock`                           |
| `reward` / `leave` | devirme ödülü + karne + `seenBoss` / ödülsüz çekilme                          | `balance.json boss`                   |
| `resume`           | `clockLock` bırak                                                             | —                                     |

Kapalı aşama atlanır (ör. boss lider bayrağı kapalıyken `lock/retinue/rage` yok: bugünkü davranış). Makine `step(dt, world) → Intent[]` üretir (telegraph başlat, hasar ver, söyle, saati kilitle); GameScene niyetleri uygular. `boss-lead-fx` deseni: saf çekirdek + ince yapıştırıcı.

**2. Boss tanımı `ed.json`'da genişler.** Gövde sayıları (`hp`, `spd`, `r`…) aynı yerde; yeni `boss` bloğu:

```json
"kuyruk": { "hp": 500, "…": "…", "boss": {
  "short": "Hayro", "bust": "bust_kuyruk", "color": "#ffd84d",
  "intro": { "line": "bossIntro.kuyruk", "reply": true },
  "phases": [ { "below": 1, "attacks": ["tray", "ladle"] }, { "below": 0.5, "attacks": ["tray", "ladle", "portion"] } ],
  "attacks": { "ladle": { "shape": "cone", "tele": 0.6, "dmg": 12, "cd": 6, "trig": 46, "r": 42, "arc": 100, "say": "bossAtk.kuyruk.ladle" } },
  "traits": ["queue"],
  "lead": { "n": 18, "timer": 75 }
} }
```

`bossc.json` renkleri ve `bossq.json` metinleri bu bloğa / ADR 0017 satırlarına taşınır; tek boss tek kayıt.

**3. Saldırı = veri; şekil = kod.** Saldırı: `shape` (`circle | cone | band | line | ring | fan | volley`), `tele` (uyarı sn), `dmg`, `cd`, `trig` (mesafe ya da koşul), boyut (`r`, `arc`, `w`, `len`, `gap`), `aim` (`player | self | lead`), `count`, `spread`, `say`. Her şekil bir modül (`systems/attacks/<shape>.ts`): telegraph çizimi + saf vuruş testi (geometri). Mermi saldırıları (`fan`, `volley`, `ring`) bugünkü `ebul` havuzunu kullanır. Yeni boss çoğunlukla yalnız veridir. Gerçekten özel davranış (Hayro tepsi sırası, Bedo silah bağışıklığı, m55 saat) **kapalı bir trait listesi**dir (`queue | immune | clockHold`), her biri testli; yeni trait ADR değil ama kod incelemesi ister.

Her saldırı hasarı kaynağıyla kaydedilir (`ptlog`: boss + saldırı id; bot ve playtest "beni ne öldürdü" sorusunu cevaplar, `roguelike` haksız ölüm kuralı). Okunurluk kuralları çerçevede, boss'ta değil (vizyon §7): uyarı süresi tabanı kısa ≥ 0,6 / tam ≥ 0,7 sn (doğrulayıcı veride daha kısa değeri reddeder); ekranda aynı anda en çok 2 telegraph alanı (fazlası sırada bekler); her saldırının güvenli bölgesi var (`ring` için `gap` zorunlu, alan görüş alanının belli payını aşamaz; sınır Designer'ın); alt başparmak bölgesinde alan yarı saydam + net kontur.

**4. Tek saat kilidi.** `systems/clock-lock.ts`: saati durdurmak isteyen her kaynak (`intro`, `lead`, `m55`, ileride sahne) bir kilit alır, bırakır; saat kilit sayısı 0 iken akar. Kilitler süreli olabilir (sonsuz kilit yok: `rage + release` emsali). m55'in "ayakta kaldıkça saat ilerlemez" kuralı bu kilit olur; boss lider açıkken m55 farkını Designer belirler (açık soru 3).

**5. Fazla Mesai ve yeni boss yuvaları aynı çerçeve.** Fazla Mesai boss'u = aynı `Encounter`, farkı yalnız ölçek (`bossMul(h)`) ve mod yapılandırması (`lead.timed: false`, giriş her zaman kısa). Kadrolu Pınar (2. tur) = yeni `ed.json` kaydı + Pınar kitinden şekillerle saldırılar.

**6. Giriş (VS).** Çapraz bölme, boss sağ üst, kahraman sol alt, büst `boss.bust`; tam ≤ 2,5 sn, aynı boss'la 2. karşılaşmadan sonra ≤ 1 sn; dokununca geçer. Bugünkü `introHoldMs` (3,8–5,6 sn) yerini alır. **Kartta hem boss hem kahraman karşılıklı birer laf söyler** (Cenk 2026-12-04): boss lafı, ardından Pınar'ın cevabı, ikisi de kartta. İki laf 2,5 sn'ye sığmıyorsa (`readTime` en az 1,8 sn) sınır uzar; ölçüt saniye değil okunurluk (pragmatik): süre = iki lafın `readTime` toplamı, dokunuş ilerletir. Satırlar kısa tutulur (Narrative; doğrulayıcı uyarır, kırmaz). Kısa sürümde laf yok ya da tek.

**7. Denge kapısı.** (a) Taşıma adımları davranış değiştirmez: aynı seed ile boss hasar günlüğü (`ptlog` boss satırları, `bossLog` süreleri) ve `balance:gate` çıktısı önce/sonra aynı; fark varsa birleşmez. (b) Yeni saldırı boss başına `boss.v2: false` bayrağı arkasında gelir; açılmadan önce `balance:gate --full` yeşil + bot ölçümü: telegraph'tan alınan hasar boss başına toplam hasarın ≤ %40'ı, boss süresi `balance.json targets` bandında. (c) Sayılar yalnız JSON'da, Designer'ın.

## Seçenekler

| Seçenek                                                               | Neden reddedildi                                                                                                                                 |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Bugünkü yol: `bossAI`'ye boss başına yeni dallar                      | 15+ saldırı + Fazla Mesai + yeni boss = 1.500+ satır dal; sayılar kodda, Designer ayarlayamaz, saldırı tek tek test edilemez.                    |
| Boss başına sınıf (`class Hayro extends Boss`)                        | Davranış yine kodda, veri ayarı kapalı; ortak kurallar (2 alan sınırı, uyarı tabanı) her sınıfta tekrar. Kalan özel davranış için trait yeterli. |
| Genel saldırı betik dili / zaman çizelgesi (bullet-hell kalıp betiği) | Mobilde 2 alan + okunurluk sınırı zaten basit kalıp istiyor; betik dili Designer için öğrenme, bizim için yorumlayıcı + test yükü.               |

## Sonuçlar / riskler

- Yeni boss / saldırı = veri + (gerekirse) bir şekil modülü; `bosses.ts` küçülür, `UIScene` giriş kartı tek yerden beslenir.
- `boss-lead` dalı çerçevenin `lock/retinue/rage` çekirdeği olur; `boss-lead.json` genel ayar olarak kalır, boss başına ayar `ed.json boss.lead`.
- **Risk:** taşırken boss hissi kayar (zamanlama, hedefleme). Önlem: hasar günlüğü eşitliği + boss kareleri önce/sonra (`docs/ux/playtests/`).
- **Risk:** iki boss üst üste (çekilme kuralı, Fazla Mesai). Önlem: makine boss başına; `clockLock` sayaçlı; "aynı anda en çok 2 alan" kuralı tüm boss'lar için ortak kuyruk.
- **Risk:** VS girişi için 5 boss + kahraman büstü (AI aracıyla üretilir, Cenk 2026-12-04; Artist son düzeltme) ve satırlar (Narrative) yoksa: yer tutucu bugünkü `bossArt` büstü, satır yoksa fallback; giriş bayraklı.

## Test kapsamı

- **Birim:** aşama geçişleri tablo testi (bayraklar kapalı/açık; intro sırasında boss ölürse; `leave`; NaN/0 dt; ölü boss için niyet yok); şekil geometrisi (koni yayı sınırı, bant, halka boşluğu, çizgi); uyarı tabanı doğrulayıcısı; 2 alan kuyruğu; `clockLock` (iç içe kilit, süreli kilit, bırakılmayan kilit zaman aşımı); determinizm (aynı seed → aynı niyet dizisi).
- **Veri:** her boss `phases` ≥ 1, `attacks` referansları var, `say` id'leri ADR 0017 havuzunda, `tele` ≥ taban.
- **Entegrasyon:** `day.mjs` her boss görünür, devrilir ya da çekilir, saat kilidi bırakılır (gün biter: Son Dakika Müdürü emsali, sabit süre bütçesi yok); `overtime.mjs` saat başı boss'lar.
- **Eski kayıt:** `seenBoss`, `stats.boss` karnesi göç sonrası korunur (ADR 0016 fixture'ları).
- **balance:gate / tam gün:** taşıma adımlarında fark = 0; yeni saldırı bayrağı açılırken `--full` + telegraph payı ölçümü.

## Geçiş planı (her adım yeşil `check` ile birleşir)

1. **S** — `clockLock`: giriş kartı + m55 aynı kilide; davranış aynı.
2. **M** — `Encounter` aşama makinesi, bugünkü akışın birebir modeli (`intro → fight → reward | leave`); `bosses.ts` tür dalları trait/saldırı olarak makineden çağrılır; hasar günlüğü eşit.
3. **M** — saldırı şeması + şekil modülleri; önce Hayro (sayıları zaten veride), sonra diğer 4 boss'un bugünkü saldırıları değer değişmeden JSON'a.
4. **S** — boss-lead (BL1) birleşince `lock/retinue/rage` aşamalarına bağlanır; bayrak kalır.
5. **M** — VS girişi (bayraklı; Artist büst, Narrative satır; ADR 0017 `bossIntro`).
6. **M/L (Faz 1+)** — boss başına yeni 2–3 saldırı: Designer belgesi (`boss-hayro.md` örneği) + `boss.v2` bayrağı + gate.

## Uygulama durumu

- **F2 (2026-12-04):** adım 1 (`systems/clock-lock.ts`: giriş kartı, m55, GM mesaisi, boss lider tek kilitte) ve
  adım 2'nin makine kısmı (`systems/encounter.ts`; `boss-lead` lock/retinue/rage çekirdeği makineye bağlı, adım 4'ün
  bağı) birleşti; davranış aynı (bot `DUMP` önce/sonra bayt bayt aynı, Pınar K=1 N=8 kısa/tam, BL=0 ve BL=1).
  `bosses.ts` tür dalları ve saldırılar yerinde (adım 3, Faz 2). §6'nın "kartta karşılıklı laf" kısmı bugünkü kartta
  (cevap `introPlan`, sığmazsa READ normuyla uzar); VS düzeni ve 2,5 sn hedefi adım 5'te.
- **F2B (2026-12-09):** adım 3 bitti. Saldırılar ayrı dosyada (`data/boss-attacks.json`; `ed.json` içinde `boss`
  bloğu yerine, saldırı listesi düşman tanımından bağımsız büyüyor), tek yürütücü `bosses.ts runAttacks` + biçim
  başına uyarı çizimi (uyarı alanı = hasar alanı), saf geometri ve doğrulayıcı `systems/boss-attacks.ts`. Uyarı kuralı
  birim testinde: ≥ 500 ms tam sayı, kaçılabilirlik `hız 50 × tele ≥ kaçış mesafesi`, boss başına ≥ 2 saldırı. Eşlik:
  `balance:gate` quick döküm satırları önce/sonra aynı. m55 ikinci saldırısı (`rush`, alan, 900 ms) `v2` bayrağı
  arkasında (§7b; açılış `--full` + uyarı payı ölçümü, Designer).
- **F2C (2026-12-09):** adım 4 bitti. Boss lider çerçevede bir saldırı: `boss-attacks.json` içinde boss'un
  `retinue` girdisi (listenin başında, tek sefer, uyarı 600 ms toplanma halkası); tek yürütücü `runAttacks` ateşleyince
  `boss-lead-fx.ts leadBegin` makineden `lock` + `retinue` niyetini alır ve uygular. `boss-lead-fx` içindeki ayrı
  tetik (her adım "lider olmamış boss ara") silindi; `leadStep` yalnız süren liderin bakımı (kaçanlar, `rage`/`unlock`
  niyetleri, yön, balon). Boss başına ayar (`count`, `timer`, `timed`) girdide; `boss-lead.json` genel/tempo
  varsayılanı, `boss` bloğu kalktı. Girdi yalnız lider bayrağı açıkken etkin listede (`attacksOf(..., lead)`); bayrak
  kapalıyken `balance:gate` quick döküm önce/sonra aynı. Pilot: Hayro (12:00) + Performans Müdürü (15:00); diğer üç
  boss lider olmaz (girdi eklenince olur, Son Dakika Müdürü `timed: false`).

## Kararlar (2026-12-04)

- **Boss girişi iki laf:** boss + Pınar karşılıklı (Cenk). 2,5 sn hedef, gerekirse uzar (§6).
- **Büstler AI aracıyla** (Cenk); stil kuralları aynen, Artist son düzeltmeyi yapar.
- **Boss lider (BL1) varsayılanı:** bayrak arkasında, varsayılan kapalı kalır; açma Cenk'in telefon önizlemesinden sonra ayrı karar (yol haritası ilke 5). CEO kararı (Cenk bıraktı).

## Açık sorular

1. ~~Boss lider (BL1) varsayılan açık mı?~~ Kapandı: varsayılan kapalı, açma ayrı karar (Kararlar).
2. Fazla Mesai'de giriş her zaman kısa mı, saatin ilk boss'unda tam mı?
3. Boss lider saati zaten durduruyorsa Son Dakika Müdürü'nün farkı ne olsun? (Designer önerisi gerekli.)
4. Uyarı süresi tabanı Kısa/Tam'a göre mi (vizyon: 0,6 / 0,7), yoksa erişilebilirlik ayarıyla uzatılabilir mi?

## Güncelleme (2026-12-11)

Yukarıdaki F2C "Pilot: Hayro + Performans Müdürü" ve "Kararlar" bölümündeki "varsayılan kapalı" ifadeleri tarihsel kayıttır, güncel değildir. Boss lider F5F (2026-12-09) ile varsayılan açık (`boss-lead.json enabled: true`); G3 (2026-12-11, `docs/design/balance-spec.md` §10.3) ile beş boss'un hepsi temalı maiyetle lider olur (`boss-attacks.json` retinue girdisi; Son Dakika Müdürü `timed: false`), `escort` girişte ve lider sürerken maiyeti tamamlar. Açık soru 1 kapalıdır; çerçeve kararı değişmedi.
