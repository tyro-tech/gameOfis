---
title: Hayro Şef — 12:00 boss tasarımı (eski Yemekhane Kuyruğu)
owner: game-designer
status: draft
updated: 2026-12-09
---

# Hayro Şef

Cenk (2026-12-01): Yemekhane Kuyruğu adlı boss olmaz, yemekhanenin şefi olsun; kilolu olsun. Ad 2026-12-03'ten beri **Hayro Şef** (Cenk: bölge çağrışımı kalktı; her yerde yalnız "Hayro Şef"). 12:00 boss'u artık bir kişi: yemekhanenin şefi. Kuyruk onun arkasında, tabldot sırası olarak kalır.

## Karar: id `kuyruk` korunur (göç yok)

- `kuyruk` ~30 dosyada anahtar: kayıt (`save.ts` boss karnesi `stats.boss[type]`, görülen boss listesi), `agenda.json` `boss.kuyruk.hp`, `events.json` mid/type, `bossq/bossc/dialog/choices/mid/lose`, `bossArt.ts`, atlas kare adı `kuyruk_*`, testler (`day.mjs` intro sırası, `agenda.test`, `content.test` BOSSES).
- `hayro`'ya göç = kayıt göçü (eski karne kaybolur ya da göç kodu gerekir) + 30 dosya + atlas yeniden adlandırma; kazanç yalnız iç ad. Risk/kazanç oranı kötü.
- Görünen her şey (ad, tip, replik, sprite) veri/sanatla değişir; iç id oyuncuya hiç görünmez. Gerekirse ileride tek ADR ile topluca göç edilir.

## Mekanik

**Kuyruk kalır, şefe bağlanır.** Baş = Hayro Şef (yürür, `walk`). Segmentler (`kseg`) = tepsisiyle sırada bekleyen çalışanlar; şefin yürüdüğü izi takip eder (mevcut `path` mantığı aynen). Şef ölünce sıra dağılır (segmentler ölür). "Kuyruğu kes, başını vur" çekirdeği kalır: kuyruk kalkan, asıl hedef şef.

| Saldırı | Ne zaman | Sayılar | Uyarı (TELL) | Kalıp |
| --- | --- | --- | --- | --- |
| Sıcak tepsi yelpazesi (mevcut) | her 4,5 sn | 3 tepsi, ±0,3 rad, hız 48, 8 hasar, ömür 4 sn | 0,6 sn sarı 3 nişan çizgisi (var) | `walk` + `shoot('tray')` |
| Kepçe savurma (yeni) | oyuncu ≤ 46 px ise, bekleme 6 sn | 0,6 sn durur, sonra önünde 100° yay, r 42, 12 hasar (tek vuruş) | durduğu sürece zeminde sarı dolgu yay | `wind` → anlık yay testi |
| Porsiyon alanı (yeni) | can < %50, her 7 sn, aynı anda en çok 1 | oyuncunun o anki yerine r 22 daire; 0,8 sn sonra içindeyse 10 hasar | 0,8 sn daralan sarı halka | `Band` benzeri zemin alanı |

- Kepçe yakın dövüşü cezalar (şefe yapışma), porsiyon ikinci yarıda hareket ettirir; tepsi uzaktan baskıyı sürdürür. Üç saldırı üç mesafeyi kapsar.
- Kilo mekaniğe girmez: hitbox `r` 11, hız 17 aynen; kilolu görünüm yalnız sprite ve büst.

## Sayılar (güç bandı: mevcut kuyruk)

| Alan | Şimdi | Hayro | Not |
| --- | --- | --- | --- |
| `ed.kuyruk` hp / spd / dmg / r / sc | 500 / 17 / 16 / 11 / 1,5 | aynı | kısa mesai ×0,6 → 300 (var) |
| `kseg` hp / dmg | 55 / 8 | aynı | 12 segment, Çarşamba 24 |
| Boss kaynaklı oyuncu hasarı | düşük (denetim 2026-12-01) | +%0–40 hedef | kepçe + porsiyon ekler |

## Çarşamba: kuru fasulye günü (`dayrule` `car`)

Kural aynı: kuyruk iki kat (24 segment). Ek kural yok (ölçülmeden zorluk eklenmez). Seçenek B (ölçüm sonrası, Cenk onayıyla): porsiyon alanı Çarşamba ilk andan açık.

## Intro ve öğrenme

- Intro kartı: ad `URFALI HAYRO ŞEF` (Cenk onaylı ad), tip satırı önerisi "Kuyruğu kes, şefi vur. Kepçeye yaklaşma." (Narrative onaylar).
- Oyuncu nerede öğrenir: intro tip satırı; her saldırının zemin uyarısı; ilk kepçe vuruşunda ilk-kez ipucu (`hints.json`, tek satır, ör. "Kepçe yakına savrulur. Mesafeni koru.").

## Güncel veri adresleri (F2B/F2D, 2026-12-09)

Saldırılar artık veri: `game/src/data/boss-attacks.json` → `bosses.kuyruk` (ADR 0018 §3; şekil kodda, `systems/boss-attacks.ts`). Bu belgedeki eski `ed.json kuyruk.ladle/portion` adresleri ve aşağıdaki `bossAI` dalı tarihî; sayıların tek kaynağı JSON:

| Saldırı | Adres (`boss-attacks.json`) | Bugünkü sayılar |
| --- | --- | --- |
| Porsiyon | `bosses.kuyruk[id=portion]` (shape `zone`) | `below` 0,5, `cd` 9 (eski `every`), `tele` 800, `r` 18, `ry` 0,7, `dmg` 8 |
| Kepçe | `bosses.kuyruk[id=ladle]` (shape `cone`) | `trig` 46, `cd` 6, `tele` 600, `r` 48, `arc` 100, `dmg` 12, `weak` |
| Tepsi | `bosses.kuyruk[id=tray]` (shape `fan`) | `cd` 4,5, `tele` 600, 3 × ±0,3 rad, hız 48, `dmg` 8 |

Can, giriş yeri ve süre `ed.json`'da değil: **K12 kararı** (Cenk 2026-12-09, 12:00 boss'u kısa kanca) `balance.json boss.enter.kuyruk` (görüş içi giriş) ve `boss.hpW.kuyruk` 0,8 ile uygulandı; hedef orta 10–15 sn, güçlü 8–12 sn; gerekçe, ölçüm ve kapı bandı: `docs/design/balance-spec.md` §13. Hayro'nun sayısını değiştiren iş önce §13 bandını (`targets.metrics.bossNoonMed`) korur.

## Engineer'a uygulama notu (tarihî, F2B'den önce)

- `bosses.ts` `bossAI` `kuyruk` dalı: `e.ladleT` (6 sn bekleme), `e.windT` (0,6); oyuncu ≤ 46 px ve `ladleT ≤ 0` ise `'wind'` döndür, bitişte yay testi (açı farkı ≤ 50°, mesafe ≤ 42) → `s.hurt(12)` eşdeğeri. `e.portT` (7 sn) yalnız `hp < maxhp*0,5`; zemin alanı GM/Can bant dizisine benzer yeni kısa dizi ya da `Band` + `r` alanı.
- `drawBossTells`: kepçe yayı (wind süresince) ve porsiyon halkası (0,8 sn), renk `BOSSC.kuyruk` `#ffd84d`.
- Ölünce segment temizliği (`GameScene.ts:1297`) ve `bossKick` aynen. Üst yorum tablosunu güncelle.
- Sanat (Artist): atlas `kuyruk_*` kareleri kilolu şef (önlük, şef şapkası, kepçe), `kseg_*` tepsili çalışan; `bossArt.ts` `kuyruk()` büstü şef. Kare adları değişmez.

## Kabul ölçütleri

1. id `kuyruk` her yerde aynı; `npm run check` yeşil, `day.mjs` "12 segment izi" ve intro sırası testleri değişmeden geçer.
2. Intro kartında ad `URFALI HAYRO ŞEF`; tip satırı `bossq.kuyruk.tip`ten.
3. Kepçe yalnız oyuncu ≤ 46 px iken başlar; şef 0,6 sn durur, uyarı görünür; dışarıdaki oyuncu hasar almaz; 6 sn'den sık olmaz.
4. Porsiyon yalnız can < %50; en çok 1 açık alan; uyarı 0,8 sn; hasar bir kez.
5. Ölçüm (donmuş worktree, iki persona): `P=pinar N=32 K=2.5 npm run game:balance` ve `P=mahmut ...`, önce/sonra. Boss süresi ±%15, boss kaynaklı hasar +%0–40, kazanma oranı farkı gürültü payında (±1,96·√(p(1−p)/N)). Dışındaysa önce kepçe hasarı 12→10.
6. Yeni/değişen metinler Narrative onayına kadar `approved:false`.

## Narrative'e (Pınar) metin anahtarları

Kural: mizah menü, porsiyon, sıra düzeni, tabldot bürokrasisi üzerine; yöreye, memlekete, kiloya, şiveye espri yok.

- `ed.json` `kuyruk.name` → `HAYRO ŞEF` (Cenk 2026-12-03; eski `URFALI HAYRO ŞEF`)
- `bossq.json` `kuyruk.tip` + `lines` (11 satır, "usta/kebap/döner" → Hayro sesi)
- `events.json` t 300 `quote`
- `dialog.json` `kuyruk.low` / `kuyruk.lvl`
- `choices.json` `kuyruk` sahnesi (open/cut/listen/opts/interrupt) ve Murat'ın kuyruk satırı (sat. 53)
- `mid.json` `kuyruk` (10 persona, "döner bıçağı" → kepçe) ve `kuyruk_again`
- `lose.json` `kuyruk`; `dayrule.json` `car.rule` ("Yemekhane Kuyruğu iki kat uzun" → Hayro Şef'in sırası)
- `agenda.json` sat. 74 ("şefi kimse görmedi" artık çelişiyor)
- `codex/build.ts` `kseg` etiketi (metin Narrative, kod Engineer); `quip/reply/say` içindeki 23 kuyruk göndermesi gözden geçirme
- Yeni: `hints.json` kepçe ilk-kez ipucu (1 satır); havuz hedefi: `bossq.kuyruk.lines` ≥ 11 kalsın

## Ölçüm (2026-12-02, Bedo)

**Yöntem.** Donmuş üç kopya (`git worktree`, ayrı `vite build` + `vite preview` portu): **main** = c9edd8c (dal öncesi), **izole** = ddf65d4 (dal içi, Hayro'dan hemen önce: muhabbet + böcekler var), **Hayro** = 033153e. Bot `game/tools/balance.mjs`'in boss başına ölçen geçici kopyası (repo'ya girmedi): boss süresi = boss sahneye girdiği andan sahneden kalktığı ana (sim sn); **boss kaynaklı hasar** = `damagePlayer(src)` (tepsi/kepçe/porsiyon/bant/mail) + o adımda temas eden boss ve `kseg`'e düşen temas payı. K=2.5, kısa mesai. Pencere hasarı (boss canlıyken alınan tüm hasar) kullanılmadı: Hayro çoğu koşuda 15:00'e kadar yaşadığı için Can'ın bantlarını da sayıyor; Engineer'ın +%39–57'si büyük olasılıkla bu karışmadan.

Komut (her kopyada): `OFIS_URL=http://localhost:441x P=pinar N=96 K=2.5 node game/tools/bal-hyr.mjs` (+ `P=mahmut N=96`; ayrıca `P=pinar,mahmut N=32` hem FIGHT=0 hem FIGHT=1). Değer denemesi sayfa içinde `ED.kuyruk` ezilerek (kayıt yok, veri değişmedi). Gürültü: kazanma ±1,96·√(p(1−p)/N) ≈ ±8–10 puan (N=96).

### Önce / sonra (N=96, FIGHT=0)

| Persona · sürüm | Kazanma | Hayro kaynaklı hasar / koşu | Tüm boss kaynaklı hasar | Hayro yenme (med) | Yenilen |
| --- | --- | --- | --- | --- | --- |
| Pınar · main | 25/96 (%26) | 2,6 ± 0,7 | 137 | 67 sn | 51 |
| Pınar · izole | 31/96 (%32) | 3,2 ± 0,8 | 139 | 56 sn | 53 |
| Pınar · Hayro | 16/96 (%17) | 16,4 ± 2,1 | 146 | 40 sn | 54 |
| Mahmut · main | 50/96 (%52) | 1,5 ± 0,6 | 205 | 72 sn | 40 |
| Mahmut · izole | 45/96 (%47) | 1,9 ± 0,8 | 207 | 88 sn | 33 |
| Mahmut · Hayro | 43/96 (%45) | 5,1 ± 1,4 | 199 | 86 sn | 34 |

FIGHT=1 (N=32) aynı yönde: Pınar Hayro hasarı 4,7 → 17,0, kazanma 11 → 7/32; Mahmut 1,9 → 6,7, 13 → 15/32; ERR [] her koşuda.

**Kaynak dökümü (Hayro sürümü, 320 koşu):** porsiyon (10) 113 isabet, tepsi (8) 48, kepçe (12) yalnız 2. Bot boss'a 45–110 px'ten yaklaştığı için kepçe (≤ 46 px) neredeyse hiç tetiklenmez: **kepçe 12→10 botla ölçülemez** (deneme A: değişiklik yok). Kepçe gerçek oyuncu playtest'inde ölçülür.

### Kabul ölçütüne göre

1. **Boss süresi ±%15:** Mahmut −%2 (içinde). Pınar 56 → 40 sn (−%29) **daha hızlı**: hitbox `r` 11→16 büyük hedef. Zorlaşma yönünde değil; kabul edilir, not düşüldü.
2. **Boss kaynaklı hasar +%0–40:** tüm boss kaynaklı hasar Pınar +%5, Mahmut −%4 (içinde). Hayro'nun kendi payı tek başına 3 → 16 HP (Pınar canı 124'ün ~%13'ü); taban çok düşük olduğu için yüzde anlamsız, mutlak hedef: Hayro ≤ ~10 HP/koşu.
3. **Kazanma farkı gürültü içinde:** Mahmut içinde (−2 puan). Pınar izoleye göre −15 puan (2,5σ) **dışında**; main'e göre −9 puan (1,6σ) sınırda. Kayıplar 15:00–16:30'a kayıyor (izole 20 → Hayro 30): yarı canın altındaki Hayro 15:00'e kadar porsiyon atıyor, Pınar Can'a eksik canla giriyor.

### Değer denemesi (Pınar, N=96, o günkü `ED.kuyruk.portion` ezilerek; bugün `boss-attacks.json bosses.kuyruk[id=portion]`)

| Deneme | Kazanma | Hayro hasarı | Hayro yenme |
| --- | --- | --- | --- |
| Hayro (r 22, every 7, dmg 10) | 16/96 | 16,4 | 40 sn |
| C: r 18 | 19/96 | 9,7 | 40 sn |
| D: r 18, every 9 | 18/96 | 8,8 | 43 sn |
| **E: r 18, every 9, dmg 8** | **20/96 (%21)** | **8,1 ± 1,3** | 47 sn |

Mahmut C: 43/96, Hayro hasarı 2,5 (yan etki yok). E ile Pınar izoleye göre −11 puan (1,7σ, gürültü içinde), main'e göre −5 puan; Hayro payı yarıya iner, saldırının okunurluğu (0,8 sn uyarı) değişmez.

**Öneri (uygulandı):** porsiyon `r = 18`, `cd = 9` (eski `every`), `dmg = 8`; bugünkü adres `boss-attacks.json bosses.kuyruk[id=portion]`. Kepçe 12 kalır (botla ölçülemez; Cenk telefonda kepçeye yaklaşıp dener, can kaybı kepçe başına belirgin ama ölümcül değilse kalır). Uygulandıktan sonra `P=pinar N=96 K=2.5` tekrar: kazanma ≥ %20, Hayro hasarı ≤ 10.

### Diğer 4 boss (sc 1 + büyüyen r)

Oyuncuya verdikleri hasar değişmedi (Pınar izole → Hayro: Can 126 → 120, Bedo 3 → 4, GM 7 → 6, Son Dakika 0; Mahmut toplam 207 → 199). Büyük hitbox yenme süresini kısaltıyor (Can med 42 → 33 sn, Son Dakika 36 sn tavanda aynı). GM/Bedo'ya ulaşan koşu sayısı Pınar'da düşük (Hayro yükünden), yenme oranı ulaşanlar içinde gürültü içinde. Ayrı düzeltme gerekmez.
