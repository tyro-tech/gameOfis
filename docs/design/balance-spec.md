---
title: Denge şartnamesi (güç eğrisi, terfi ritmi, boss, zorluk)
owner: game-designer
status: draft
updated: 2026-12-19
---

# Denge şartnamesi

> **Güncel durum (2026-12-10, Cenk):** tempo seçimi kalktı; tek tempo, gün boss hariç 3 dk (F5X: `pace.quick` sayıları tek tempo olarak kaldı, `full` dalı F6B'de silindi). Boss takvimi 12:00, 13:20, 14:40, 16:00, 17:55; boss sırasında saat durur. Öğle Arası yok. Bu belgede "Kısa mesai" sütunu/satırı bugünkü tek tempodur; "Tam mesai" sütunları, `pace.full`, `dtkFull`, `touchT.full` ve Öğle Arası geçen ölçüm kayıtları tarihîdir, uygulanmaz. Denge kapısı yalnız tek tempo satırlarını koşar.

Cenk (2026-12-02): "oyun biraz kolay, silahlar güçlenince boss'ları bir vuruşta öldürdüm" · "öğleden sonra 2–3 saniyede
bir terfi düşüyor, oynayamıyorsun" · "dengeli, öz ama kaliteli bir sistem; zırt pırt saniye başı boss ölmesi, düşman
ölmesi, terfi barı dolup boşalması olmasın". Bu belge önce bugünü ölçer (§2), kökü yazar (§3), hedef aralıkları koyar
(§4), iki isteği (saatle güçlenen boss, terfi yağmuru) prototiple çözer (§5), dağınık çarpanları tek tabloya toplar
(§6), bot kapısını önerir (§7), persona kimliği ve terfi → karakter önerisini açar (§8). Kod ve sayılar Cenk onayından
sonra main'e girer; prototip `design/difficulty` dalında.

## 1. 5N1K

| | |
| --- | --- |
| Ne | Güç eğrisi ile düşman/boss eğrisinin ve terfi ritminin ölçülmüş hedef aralıkları; iki istek için sayılar |
| Neden | Güçlü oyuncuda öğleden sonra her şey anında ölüyor, terfi 3–5 sn'de bir geliyor; zayıf oyuncu ise sv 9'da donuyor |
| Kim | Bedo (ölçüm, şartname, sayılar) · İbrahim (taşıma, kod) · Erhan (terfi bekleme göstergesi) · Cenk (onay, telefonda his) |
| Nerede | `game/src/data/*` çarpanları, `GameScene` (spawn, finishPick), `balance.mjs` profilleri, `npm run balance:gate` |
| Ne zaman | Önce bu belge + prototip ölçümü; Cenk onayı; sonra Engineer taşıması (§6) ve kapı (§7) |
| Nasıl | Bot profilleri × tempo × gün, saat başı kayıt; her değişiklik aynı tohumlarla önce/sonra |

## 2. Ölçüm (2026-12-02 tabanı, origin/main `7af8a95`; tarihî)

Bot `game/tools/balance.mjs` (dalda yeni kipler: `DMGX`, `DAY`, `VAC`, `TUNE`, `TRACE`, koşu başı saat kaydı). Kısa ve
tam mesai, Pzt h1 (`DAY=0`) ve Cum h3 (`DAY=14`), N = 8 tohum × 4 ana persona = 32 koşu/satır (gürültü: kazanma ±12
puan, iki satır farkı ±16). Sabah 09–12, öğle 12–15 (12:00 Hayro), öğleden sonra 15–18 (o dönemin boss'ları 15:00, 16:30, 17:30, 17:55; güncel takvim 12:00, 13:20, 14:40, 16:00, 17:55). Süreler gerçek sn (ölçüm dönemi: kısa mesaide oyun saati 33 sn, tamda 67 sn; tek tempoya geçince saat başı ~20 sn, boss hariç gün 3 dk).

**Profiller.** Rastgele kart seçen bot insanın kart seçimini yapamaz; iki eksen ayrı vekillenir: puan toplama
(`VAC` = mıknatıs ×k) ve kurgu kalitesi (`DMGX` = hasar ×k).

| Profil | Bot kipi | Kimi temsil eder |
| --- | --- | --- |
| zayıf | `K=2.5` (hasar ×2,5, kaçar, toplamaz) | yeni oyuncu, kalabalıkta sıkışan |
| orta | `K=1 FIGHT=1 VAC=3` (dövüşür, puanı toplar, rastgele kart) | ortalama insan oyuncu |
| güçlü | `K=1 FIGHT=1 VAC=3 DMGX=2` (+ iyi kurgu) | Cenk'in anlattığı "silahlar güçlendi" oyuncusu |

Sütunlar: kazanma; mesai sonu sv (medyan); öğleden sonra saat başı terfi ekranı (medyan) · iki terfi arası (medyan /
en kısa, gerçek sn); boss ölüm süresi (doğuştan, gerçek sn, medyan / en kısa) ve sayım (öldü / ölmeden kaldı /
çekildi); öğleden sonra saat başı alınan hasar (maxHp oranı) · en düşük can p10; canlı sıradan düşman ortalaması.

| Satır | Kazanma | sv 18:00 | Terfi/saat ös · aralık med/min | Boss 12:00 med/min (öldü/kaldı/çekildi) | Boss ös med/min (öldü/kaldı/çekildi) | Hasar/saat ös · minCan p10 | Düşman öğle/ös |
| --- | --- | --- | --- | --- | --- | --- | --- |
| kısa Pzt h1 zayıf | %44 | 9 | 0,0 · 42,3 / 3,1 | 40,8 / 9,7 (16/16/0) | 37,9 / 8,3 (30/52/0) | %43 · 0,0 | 202 / 220 |
| kısa Pzt h1 orta | %100 | 31 | 5,0 · 5,0 / 3,0 | 30,4 / 7,6 (26/6/0) | 10,8 / 6,0 (88/17/0) | %16 · 0,5 | 151 / 217 |
| kısa Pzt h1 güçlü | %100 | 43 | 7,0 · 5,1 / 3,0 | 11,9 / 6,6 (30/2/0) | 7,7 / 4,5 (117/7/0) | %14 · 0,7 | 79 / 183 |
| kısa Cum h3 zayıf | %19 | 8 | 0,0 · 104,1 / 39,8 | 118,7 / 26,3 (6/26/0) | 31,8 / 31,8 (1/72/0) | %46 · 0,0 | 218 / 221 |
| kısa Cum h3 orta | %97 | 22 | 2,0 · 6,0 / 3,0 | 97,3 / 8,2 (22/10/0) | 26,7 / 6,3 (69/28/0) | %29 · 0,3 | 212 / 219 |
| kısa Cum h3 güçlü | %100 | 43 | 6,0 · 4,9 / 3,0 | 16,1 / 7,5 (30/2/0) | 9,5 / 4,6 (112/8/0) | %19 · 0,5 | 119 / 207 |
| tam Pzt h1 zayıf | %9 | 9 | 0,0 · 114,4 / 3,1 | 149,0 / 16,5 (14/18/0) | 118,0 / 34,2 (5/58/0) | %71 · 0,0 | 219 / 219 |
| tam Pzt h1 orta | %94 | 30 | 5,0 · 9,5 / 3,1 | 71,8 / 9,2 (25/7/0) | 9,5 / 6,0 (79/26/0) | %30 · 0,3 | 211 / 217 |
| tam Pzt h1 güçlü | %100 | 46 | 7,0 · 9,6 / 3,0 | 15,7 / 7,2 (30/2/0) | 7,4 / 5,1 (116/7/0) | %19 · 0,6 | 117 / 202 |
| tam Cum h3 zayıf | %16 | 8 | 0,0 · 117,3 / 3,1 | 173,6 / 81,9 (8/24/0) | – / – (0/70/0) | %62 · 0,0 | 219 / 220 |
| tam Cum h3 orta | %94 | 19 | 2,0 · 10,8 / 3,0 | 186,2 / 11,7 (20/12/0) | 44,3 / 6,5 (58/30/0) | %37 · 0,1 | 218 / 219 |
| tam Cum h3 güçlü | %97 | 47 | 7,0 · 9,0 / 3,0 | 35,3 / 8,3 (28/4/0) | 9,2 / 3,4 (109/9/0) | %25 · 0,4 | 173 / 213 |

Ek ölçümler (aynı tohumlar, kısa Pzt h1):

| Satır | sv 18:00 | Terfi aralığı ös (med / en kısa) | Boss ös med | Not |
| --- | --- | --- | --- | --- |
| toplamayan (`K=1 FIGHT=1`) | 9 | 29 / 3 | 30 (39 öldü / 44 kaldı) | eski "orta" bot: kalabalıkta puanı alamıyor |
| yalnız toplama (`VAC=3`) | 31 | 5 / 3 | 11 | = orta profil |
| yalnız kurgu (`DMGX=2`) | 18 | 9 / 3 | 12 | |
| ikisi (güçlü) | 43 | 5 / 3 | 8 | |

- **Hasar kaynağı** (kısa Pzt h1, 16 koşu): orta profilde alınan hasarın %64'ü Performans Müdürü'nden (15:00 boss), %18
  GM, %8 Bedo, %6 Hayro, **%3 sıradan düşman teması**. Zayıfta %80 Performans Müdürü, %11 temas. 220 düşmanlık kalabalık
  tehdit değil, puan kaynağı; ölümleri tek bir boss belirliyor.
- **Zayıfı öldüren:** ölmeden kalan boss'ların üst üste binmesi. Kısa Pzt h1 zayıfta öğleden sonraki 82 boss'un 52'si
  gün sonuna kadar yaşıyor; kayıpların %39'u 17:55 sonrası (Son Dakika Müdürü saati durdurunca).
- **Fazla Mesai** (başlıktan, N=3 × 4, kısa): terfi aralığı her profilde saat başına 6–8 ekran, medyan 4–7 sn, en kısa
  3 sn; zayıf medyan 22:00, orta ve güçlü 24:00'e varıyor (12/12). Terfi yağmuru Fazla Mesai'de de var.
- **Bot sınırları:** bot kalabalığa girmeden toplar (`VAC` mıknatısla); insan puana yürürken daha çok temas hasarı alır.
  Rastgele kart seçer; insanın kurgusu `DMGX` ile vekillenir. Kazanma oranları insan için üst sınır sayılmalı; terfi ve
  boss süreleri iyi vekil (gelir ve güç bot ile insanda aynı mekanikten).

## 3. Kök neden

1. **Puan geliri sınırsız ve kendini besliyor.** Puan = devrilen düşman × `ed.xp` × `(1 + t/900)` × tempo (`PACE.xp`
   kısa 3,2, tam 1,55) × persona `xpMul` (1–1,2) × toplama. Devirme hızı güce bağlı, düşman 220 tavanına kadar hep
   yenilenir: güçlenen oyuncu daha çok devirir, daha çok puan alır, daha çok terfi eder (kartopu). Tek başına toplama
   (`VAC` 1 → 3, hasar aynı) kısa mesai sonu sv'yi 9'dan 31'e çıkarıyor, öğleden sonra boss medyanı 30 → 11 sn; tek
   başına kurgu (`DMGX=2`, toplama aynı) sv 18, boss 12 sn. İkisi birlikte sv 43, terfi aralığı medyan 5 sn, en kısa
   3 sn (bugünkü tek fren `lvlReady = rt + 3`).
2. **Seviye eğrisi gelire göre yavaş.** `xpNeed(l) = 5 + 12(l−1) + (l−1)²` (sv 20: 594, sv 30: 1194, sv 45 için toplam
   ~39 bin). Güçlü oyuncunun öğleden sonra geliri ~300+ puan/sn; eğri karesel, gelir güçle birlikte büyüyor. Eğriyi
   dikleştirmek gelirdeki 50 katlık oyuncu farkını kapatamaz, toplamayanı daha da dondurur.
3. **Silah ölçeklemesi çarpımsal katlanıyor.** Tek silah DPS'i (hasar × adet / bekleme) sv1 → sv5: ×2,6 (Gruba Yaz) ile
   ×11,8 (Ice Latte, Ataş) arası; evrim: ×3 (Herkese) ile ×36 (Buket) arası. Üstüne pasifler (Terfi Hırsı +%12/sv,
   Çift Espresso −%8 bekleme/sv, Geniş Monitör alan), 6 silah yuvası, persona ve kart çarpanları. Güçlü kurgu sv 43'te
   neredeyse her yuvayı doldurmuş olur (6 silah × 5 + 6 pasif × 5 = 60 basamak); toplam DPS başlangıcın yüzlerce katı.
4. **Düşman ve boss canı zamanla yavaş artıyor.** Sıradan düşman `1 + t/220` (09:00 → 18:00 ×5,1), doğma aralığı
   `max(0.16, 1 − t/1000)`, tavan 220 (12:00 civarı doluyor). Boss canı gün içinde sabit (`PACE.bossHp × weekScale.boss`,
   hafta 3 ×1,4). Güç yüzlerce kat, düşman ×5, boss ×1: öğleden sonra her şey anında ölür. Giriş kalkanı (6 sn · %50)
   yalnız ilk 6 sn'yi kesiyor, sorunun kendisi değil.
5. **Tehdit tek kaynakta.** Hasarın %64–80'i bir boss'tan (Performans Müdürü), sıradan düşman teması %3–11. Düşman
   kalabalığı ölüm riski değil, puan kaynağı; boss ölünce oyun "boş" hisseder, boss ölmezse (zayıf) birikip öldürür.
6. **İki rejim.** Toplamayan oyuncu (zayıf ve eski "orta" bot) 12:00'de tavana dayanan kalabalıkta puanı alamıyor: sv 8–9'da
   donuyor, öğleden sonra terfi yok, boss'ların üçte ikisi ölmeden gün bitiyor. Aynı oyunda toplayan oyuncu sv 31–43.
   Denge kolu tek oyuncuya göre değil, iki uca göre kurulmalı: güçlüyü frenle, zayıfı cezalandırma.

## 4. Hedef aralıklar

Kural (tek tempoya geçince "Kısa mesai" sütunu geçerli, "Tam mesai" tarihî): hedef profil × gün için; dışında kalırsa §7 kapısı uyarır. "Öğleden sonra" 15:00–18:00.

Gerekçe sütunu tek cümle; sayılar §2 tabanı ve §5 prototipinden. Ölçü birimi gerçek sn (oyuncunun hissettiği).

| Ölçü | Profil | Kısa mesai | Tam mesai | Gerekçe |
| --- | --- | --- | --- | --- |
| Terfi aralığı, sabah (09–12) | orta, güçlü | med 8–20 · en kısa ≥ 3 | med 12–30 · en kısa ≥ 3 | açılışta hızlı terfi kancası kalır |
| Terfi aralığı, öğle (12–15) | orta, güçlü | med 12–25 · en kısa ≥ 8 | aynı | geçiş: kurgu oturuyor |
| Terfi aralığı, öğleden sonra | orta, güçlü | med 18–35 · en kısa ≥ 12 (taban güvencesi) | aynı | Cenk: 2–3 sn'de bir terfi akışı kesiyor; her kart anlamlı |
| Terfi aralığı, Fazla Mesai | hepsi | med 18–35 · en kısa ≥ 15 (18:00 açılış paketi hariç) | aynı | aynı kural |
| Saat başı terfi, öğleden sonra | orta, güçlü | ≤ 2 | ≤ 4 | aralık kuralının sonucu (oyun saati kısada 33 sn) |
| sv 18:00 | zayıf / orta / güçlü | ≥ 8 / 15–25 / 18–30 | ≥ 8 / 18–30 / 22–35 | güçlenme hissi kalır, 60 basamağın hepsi dolmaz |
| Boss ölüm süresi 12:00 (med / en kısa) | orta / güçlü | 15–35 / 12–30 · ≥ 6 (Cum h3 15–40 / 15–35) | 18–40 / 15–32 · ≥ 6 (Cum h3 20–50 / 18–40) | giriş kalkanı tabanı korunur; G1 (§11): Faz D2 sonrası |
| Boss ölüm süresi öğleden sonra | güçlü | 15–30 / ≥ 8 (Cum h3 15–40) | 18–35 / ≥ 8 (Cum h3 18–48) | Cenk: öğleden sonraki boss sabahkinden belirgin güçlü |
| Boss ölüm süresi öğleden sonra | orta | 18–40 (Cum h3 20–50) | 22–50 (Cum h3 25–65) | boss bir sahne, saniyelik olay değil; Cum h3 boss canı ×1,71 |
| Öğleden sonra boss devirme oranı | orta / güçlü | ≥ %50 / ≥ %70 | aynı | ödül çoğunlukla alınır; çekilen boss ödülsüz |
| Gün sonu kilidi (kayıpların 17:55 sonrası payı) | zayıf | ≤ %25 | ≤ %25 | saat durunca ölüm haksız hisseder |
| Kazanma Pzt h1 | zayıf / orta / güçlü | %35–55 / %85–100 / ≥ %95 | %10–30 / %80–100 / ≥ %90 | ilk hafta öğretir, zayıf yarı yarıya |
| Kazanma Cum h3 | zayıf / orta / güçlü | %15–35 / %70–95 / ≥ %90 | %5–20 / %65–90 / ≥ %85 | hafta rampası hissedilir |
| Öğleden sonra saat başı alınan hasar (maxHp) | orta / güçlü | %15–40 / %10–30 | %20–45 / %15–35 | tehdit var, ölüm değil |
| Öğleden sonra en düşük can p10 | orta / güçlü | Pzt 0,05–0,40 / 0,20–0,60; Cum h3 alt sınır yok | aynı | en az bir "az kaldı" anı; Cum h3 kazanma hedefi < %95, p10 = 0 kaçınılmaz |
| Hasar kaynağı: tek boss payı | orta | ≤ %50 | ≤ %50 | bugün Performans Müdürü %64–80; tehdit tek kaynaktan gelmesin |
| Canlı sıradan düşman (ortalama) sabah / öğle / ös | hepsi | 10–60 / 100–220 / 150–225 | aynı | ekran boş kalmasın; tavan 220 tasarım (bugün güçlü ös 147–204: ekran boşalıyordu) |
| Taban devrede (öğleden sonra puan terfilerinin tabanda bekleme oranı, zarf hariç) | orta, güçlü | ≤ %20 | ≤ %15 | taban güvenlik ağı; aralığı gelir belirler (G1, §11: %10 Faz A ayar turundan beri tutmuyordu) |
| Ulti dolum süresi (ateşlemeden hazır olana, medyan) | orta, güçlü | 45–90 sn | 45–90 sn | ulti bir sahne aracı: dakikada en çok bir |

Persona yayılımı (aynı satırda personalar arası kazanma farkı) ≤ 15 puan; Fazla Mesai için `overtime-mode.md` §9
bantları geçerli (medyan saat 21:00–22:30 zayıfta), bu belge yalnız terfi aralığını ekler.

## 5. İki istek: önerilen sayılar ve prototip ölçümü

> Bu bölümün ilk tabloları ilk prototipin (`design/difficulty`, ayrı JSON'lar) ölçümüdür; güncel sayılar yukarıdaki kol
> tablosu ve §5b (Faz A, `design/faz-a`, `balance.json`). Eski satırlar karar izi olarak kalır.

Dört kol, birlikte (biri tek başına dengeyi bozuyor; ölçüm sırası aşağıda). Hepsi veride, Fazla Mesai'nin kendi
saat çarpanları ayrı kalır (terfi aralığı Fazla Mesai'ye de işler).

| Kol | Veri (prototip) | Sayı | Ne yapar |
| --- | --- | --- | --- |
| A. Terfi aralığı tabanı | `promo.gap` | `min 3 · from 3 · per 1,5 · max 12` | güvenlik ağı (Faz A): ekran kapanınca sonraki terfi en erken max(3, min(12, (sv − 3) × 1,5)) sn; doğal aralığı E kolu belirler (§5b) |
| B. Boss saat rampası | `boss.ramp` | `t0 300 · T 650 · max 3 · w { gm 0,25, m55 0 }` | 12:00 değişmez; 15:00 ×1,46, 16:30 ×1,69, 17:30 GM ×1,2; Son Dakika Müdürü değişmez |
| C. Sıradaki toplantı | `boss.leave` | `next 2 · skip [gm, m55]` | iki boss üst üste biner, üçüncü gelince en eski ödülsüz kalkar (GM ve Son Dakika Müdürü günü kapatır, çekilmez); `next 1` (her yeni boss öncekini kaldırır) zayıfa fazla merhametliydi (kısa Pzt %66) |
| D. Kalabalık tehdidi | `enemy.touchT` | `kısa 250 · tam 450 · touchWeek 0` | sıradan düşman temas hasarı × (1 + t/touchT): kısada 18:00 ×4,6, tamda ×3 (tamda aynı oyun saatinde iki kat gerçek süre temas) |

Faz A ile birlikte boss canı tabanı `pace.bossHp` 0,6 / 0,9 → 0,8 / 2,1, hafta boss rampası `week.boss.per` 0,2 → 0,05
(saat rampası geldi; Cum h3'te ikisi birlikte orta oyuncuyu boss'suz bırakıyordu).

**Neden dördü birlikte (ölçüm sırası, kısa Pzt h1, aynı tohum):**

| Adım | Zayıf kazanma | Orta kazanma | Güçlü sv · terfi aralığı ös | Güçlü boss ös med |
| --- | --- | --- | --- | --- |
| Bugün | %44 | %100 | 43 · 5,1 / 3,0 | 7,7 |
| + A (yalnız terfi aralığı) | %38 | %100 | 21 · 19,2 / 18,0 | 14,2 |
| + A + B (rampa T 600, çekilme yok) | %31 | %97 | 22 · 19,2 / 18,0 | 19,5 |
| + A + B (T 450) + C (45 sn'de çekilme) | %88 | %100 | 22 | 18,2 |
| + A + B (T 450) + C (sıradaki toplantı) | %84 | %100 | 21 | 14,5 |
| + D temas T 150 (B T 450) | %25 | %88 | | |
| + D temas T 300, B T 600 (**öneri**) | %63 | %94 | 22 · 19,2 / 18,0 | 13,0 |

- A tek başına terfi yağmurunu çözüyor (güçlü öğleden sonra aralık 5 → 19 sn, en kısa 18) ve güçlü kurguyu sv 43 → 21'e
  çekiyor; boss süresi kendiliğinden ikiye katlanıyor. Zayıfa dokunmuyor (zaten terfi alamıyor).
- B tek başına zayıfı vuruyor: ölmeyen boss'lar daha uzun yaşayıp üst üste biniyor (%44 → %31; T 450'de ~%21). C bunu çözüyor ama
  zayıf için fazla merhamet (%84–88). D kaybolan tehdidi geri getiriyor: kalabalık artık gerçek tehdit (hasar kaynağı
  temas %44–54, tek boss payı %38–40); temas T, zayıfın kazanmasını tek başına ve düzgün ayarlıyor (B T 450 ile T 150 %25, T 300
  %56): **bundan sonra genel zorluk kolu bu.**
- Taşan puan: A ile güçlü oyuncunun puanı öğleden sonra boşa akar (bar dolu bekler). Öneri: bekleyen terfi varken
  toplanan puan prime döner (Faz 4 adayı, §8 (7)-1); prototipte kesilir.

**Önerilen sayılarla hedef tablo (kol A–D, prototip `design/difficulty`, N = 8 × 4):**

| Satır | Kazanma | sv 18:00 | Terfi/saat ös · aralık med/min | Boss 12:00 med/min (öldü/kaldı/çekildi) | Boss ös med/min (öldü/kaldı/çekildi) | Hasar/saat ös · minCan p10 | Düşman öğle/ös |
| --- | --- | --- | --- | --- | --- | --- | --- |
| kısa Pzt h1 zayıf | %63 | 9 | 0,0 · 44,0 / 14,4 | 35,5 / 10,5 (10/0/22) | 31,1 / 22,1 (7/12/44) | %23 · 0,0 | 204 / 221 |
| kısa Pzt h1 orta | %94 | 20 | 2,0 · 19,2 / 18,0 | 28,0 / 7,6 (18/0/14) | 22,1 / 6,6 (48/2/45) | %18 · 0,3 | 172 / 219 |
| kısa Pzt h1 güçlü | %100 | 22 | 2,0 · 19,2 / 18,0 | 9,4 / 6,8 (27/0/5) | 13,0 / 6,1 (96/0/24) | %19 · 0,4 | 112 / 216 |
| kısa Cum h3 zayıf | %38 | 8 | 0,0 · 94,0 / 28,0 | 45,7 / 23,6 (5/0/27) | – / – (0/19/29) | %40 · 0,0 | 218 / 221 |
| kısa Cum h3 orta | %84 | 19 | 2,0 · 19,2 / 18,0 | 55,7 / 11,9 (13/0/19) | 27,4 / 7,8 (28/8/57) | %17 · 0,2 | 214 / 220 |
| kısa Cum h3 güçlü | %97 | 22 | 2,0 · 19,2 / 18,0 | 18,1 / 7,2 (27/0/5) | 13,4 / 6,2 (73/1/35) | %17 · 0,3 | 162 / 218 |
| tam Pzt h1 zayıf | %47 | 9 | 0,0 · 131,4 / 23,1 | 53,4 / 16,6 (9/2/21) | 36,7 / 36,7 (1/13/33) | %37 · 0,0 | 218 / 220 |
| tam Pzt h1 orta | %97 | 24 | 3,0 · 19,2 / 8,1 | 38,8 / 9,0 (18/0/14) | 13,6 / 6,5 (67/1/32) | %34 · 0,2 | 216 / 218 |
| tam Pzt h1 güçlü | %100 | 31 | 4,0 · 18,1 / 10,6 | 14,8 / 6,9 (27/0/5) | 10,4 / 6,0 (111/0/12) | %21 · 0,5 | 151 / 213 |

Tam mesai Cum h3 (üç profil) ve Fazla Mesai satırları makine paylaşımı için duraklatıldı; "devam" ile koşulup buraya
eklenecek. Bugünle karşılaştırma için §2 tablosu (aynı tohumlar).

**Hedef kontrolü (kol A–D):**

| Hedef | Durum | Not |
| --- | --- | --- |
| Terfi aralığı ös, kısa: med 18–35, en kısa ≥ 15 | **tutuyor** | 19,2 / 18,0 (bugün 5,0 / 3,0) |
| Terfi aralığı ös, tam: en kısa ≥ 15 | **tutmuyor** | orta 8,1, güçlü 10,6: tamda öğleden sonra sv daha düşük, sv kuralı kısa kalıyor → `per` 2 → 2,5 ya da saat tabanı (12:00 sonrası ≥ 15 sn) eklenir, ölçülür |
| sv 18:00 | tutuyor | orta 19–24, güçlü 22 (kısa) / 31 (tam); bugün 31 / 43–46 |
| Güçlü boss 12:00 ve ös | tutuyor | 9,4 ve 13,0 sn med, en kısa 6,1 (bugün ös 7,7 / 4,5) |
| Öğleden sonra boss devirme | sınırda | orta kısa Pzt %51, Cum h3 %30; güçlü %80 / %67. Bedo'nun penceresi kısada 33 sn (16:30 → 17:30) |
| Kazanma, zayıf | **yüksek** | kısa Pzt %63 (hedef 35–55), Cum h3 %38 (15–35), tam Pzt %47 (10–30): temas T 300 → ~220 adayı (T 150'de %25 ölçüldü) |
| Kazanma, orta / güçlü | tutuyor | orta %84–97, güçlü %97–100 |
| Gün sonu kilidi (zayıf) | tutuyor | 17:55 sonrası kayıp 12'de 1 (bugün 18'de 7) |
| Tek boss hasar payı (orta) | tutuyor | Performans Müdürü %38, temas %44 (bugün %64 / %3) |

**Sıradaki ayar turu (devam gelince, ≤ 4 eşzamanlı):** temas T 220 ve 250; terfi `per` 2,5; bedo için rampa `w.bedo`
0,5 ya da `leave` için 10 sn tolerans; tam Cum h3 ve Fazla Mesai satırları. Kısa: 6 satır × 32 koşu ≈ 35 dk.

### 5b. Art arda terfi: kök neden ve E kolu (puan geliri)

Cenk: "Art arda gelen terfiler neden geliyor? Yanlış bir şey yok mu, yoksa bu türde normal mi?" Cevap: türde geç oyunda
terfi yağmuru görülür (Vampire Survivors'ta sandık ve mıknatıs zincirleri), ama bizde üç ayrı kaynaktan ve tasarım
dışı bir büyüklükte geliyor. A kolu (taban) yalnız güvenlik ağı; çözüm gelirin kendisi.

**Kaynaklar (ölçüldü, kısa Pzt h1, taban 3 sn iken doğal aralık):**
1. **Gelir kübik büyüyor.** Devirme puanı × `(1 + t/900)` × dalga büyüklüğü `(1 + t/170)` / doğma aralığı
   `max(0,16, 1 − t/1000)`: kalabalığı temizleyen oyuncunun puan arzı 09:00 → 18:00 ~78 kat. Eşik karesel (sv 5 → 25
   ~10 kat). Sonuç: öğleden sonra puan terfisi medyanı güçlüde 5,2 sn, ortada 5,6 sn; aralıkların %77–91'i 12 sn'nin altında.
2. **Ödül patlamaları.** Her boss bir ikramiye zarfı (bedava terfi ekranı) **ve** 10 × 10 puan × çarpanlar (sv 17'de
   eşiğin ~%60'ı) bırakıyor: boss ölünce iki terfi. Bekleyen terfi varken taşan puanın %50'si taşınıyor: kısa-uzun-kısa
   ritmi. Toplu mail yerdeki bütün puanı çekiyor. 300 gem üstü "banka" bir sonraki toplamada tek seferde ekleniyor
   (toplamayan oyuncuda patlama; botta ölçülmedi, insan oyununda olası).
3. **Tek fren 3 sn** (`lvlReady`). Bugün öğleden sonra terfilerin %24–27'si bu frende bekliyor.

**E kolu (veri: `balance.json`; ilk prototip `xpflow.json`, Faz A'da tek tabloya taşındı):**

| Sayı | Bugün | Öneri | Ne yapar |
| --- | --- | --- | --- |
| Devirme puanı (`enemy.gemT`, `gemNorm`) | `ed.xp × (1 + t/900)`, yuvarlı | `ed.xp × (1 + t/300) / R(t)`, yuvarlanmaz | arz kübik değil doğrusal büyür (18:00'de ×78 yerine ×4); R(t) dalga büyüklüğü / doğuş aralığı, t = 0'da 1 |
| Puan çarpanı `pace.xp` kısa / tam | 3,2 / 1,55 | 6 / 4,6 | sabah kancası kalır; tamda gerçek sn başına gelir yarı, aralık benzer |
| Maaş `xp.salary` (yeni) | yok | `frac 0,6 · T 30` | terfi beklenmiyorken bar gerçek sn başına 0,6 × eşik / 30 dolar: tek başına 50 sn'de bir terfi. Oyuncular arası farkı daraltır (devirmeye bağlı pay küçülür), toplayamayan oyuncu da öğleden sonra terfi alır |
| Eşik üssü `xp.need.pow` | 2 | 2,3 | sv 10 ×1,4, sv 20 ×1,9; sv 1–6 neredeyse aynı |
| Boss puanı `boss.gems` | 10 × 10 × çarpanlar | `v 0` (zarf kalır) | bir boss = bir terfi |
| Taşan puan `xp.overflowKeep` | eşiğin %50'si | 0 | bekleyen terfi varken toplanan puan birikmez |
| Taban `promo.gap` (A) | 3 sn | `max(3, min(12, (sv − 3) × 1,5))` | yalnız güvenlik ağı (zarf ve toplu mail) |

**Adım adım ölçüm** (güçlü, kısa Pzt h1, N = 4 × 4, taban 3 sn: doğal aralık; puan terfisi = seviye artan ekran):

| Adım | Puan terfisi ös med | p10 | 12 sn altı |
| --- | --- | --- | --- |
| Bugün | 5,2 | 3,1 | %91 |
| Gelir + eşik (k 3, gemT 300, üs 2,3) | 20,3 | 6,9 | %28 |
| + boss puanı 0 | 21,7 | 9,5 | %12 |
| + taşan puan 0 | **29,1** | **12,3** | **%9** |

Kalan kısa aralıklar zarf (boss başına bir) ve toplu mail: ödülün kendisi, taban onları ayırır. Zarf ileride Hades'teki
boss lütfu gibi "sonraki terfi bir kademe nadir" olabilir (§8 (7)-3); o zaman ayrı ekran da kalkar.

### 5c. Faz A ölçümü: önce / sonra (`npm run balance:gate -- --full`)

Önce: origin/main `b9d0f05` (FA1 tek tablo, değerler eski). Sonra: `design/faz-a` (A–E kolları, `balance.json`). Aynı
tohumlar, N = 8 × 4 persona = 32 koşu/satır, Fazla Mesai N = 3 × 4; kapı ölçüleri (`game/tools/balance-gate.mjs`).
Terfi aralığı bütün ekranlar arası (zarf dahil); "taban devrede" öğleden sonra puan terfilerinin (zarf hariç)
`promo.gap`'te bekleme oranı (önce 3 sn tabanı). Kapı: **önce 70 KIRMIZI · 13 UYARI → sonra 23 KIRMIZI · 14 UYARI.**

| Satır | Kazanma | sv | Terfi aralığı ös med / en kısa | Saat başı terfi ös | Taban devrede (ös) | Boss 12:00 med / en kısa | Boss ös med / en kısa | Ös devirme | Ulti dolum | Düşman ös |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| kısa Pzt h1 zayıf | %28 → %41 | 9 → 13 | 27,2 / 3,1 → 48,6 / 12,1 | 0,3 → 1 | %14 → %1 | 55,6 / 11 → 35,5 / 10,6 | 26,3 / 6,5 → 31,7 / 14,1 | %21 → %7 | 138,7 → 135,6 | 219,8 → 218,9 |
| kısa Pzt h1 orta | %100 → %81 | 33 → 18 | 5,3 / 3 → 35,2 / 12 | 5,3 → 1,7 | %28 → %8 | 30,7 / 7,7 → 30,1 / 9,9 | 14,1 / 5,7 → 28 / 6,9 | %82 → %43 | 72,5 → 99,8 | 216,7 → 218,4 |
| kısa Pzt h1 güçlü | %100 → %100 | 44 → 21 | 5,1 / 3 → 23,8 / 12 | 7 → 2 | %26 → %8 | 9,4 / 6,4 → 16,8 / 6,8 | 7,3 / 4,3 → 13,8 / 6 | %96 → %79 | 42,1 → 75,3 | 147,4 → 215,9 |
| kısa Cum h3 zayıf | %22 → %34 | 8 → 13 | 100 / 42 → 49,6 / 10,6 | 0 → 1 | %0 → %0 | 140,6 / 22,6 → 92,7 / 19,8 | 126,7 / 43,6 → 34,4 / 27,6 | %3 → %10 | 157,7 → 133,9 | 222,1 → 219,6 |
| kısa Cum h3 orta | %94 → %91 | 24 → 18 | 5,8 / 3 → 40,3 / 12 | 3,7 → 1,7 | %28 → %4 | 116,1 / 8,2 → 26,1 / 11,5 | 28,2 / 6,3 → 33,2 / 7,9 | %67 → %35 | 98,8 → 124,5 | 218,8 → 219,3 |
| kısa Cum h3 güçlü | %100 → %97 | 44 → 21 | 5,3 / 3 → 26,8 / 12 | 7 → 1,7 | %24 → %14 | 16,6 / 7,8 → 15,3 / 7,1 | 8,9 / 5,6 → 17,4 / 6,3 | %92 → %71 | 47,3 → 90,9 | 194,4 → 217,2 |
| tam Pzt h1 zayıf | %9 → %22 | 9 → 20 | 67,5 / 3,1 → 46,1 / 12 | 0 → 2 | %5 → %9 | 105,3 / 15,9 → 101,5 / 17,9 | 160,8 / 118 → 27,6 / 7,5 | %5 → %22 | 172,3 → 80,2 | 219 → 216,8 |
| tam Pzt h1 orta | %94 → %78 | 27 → 27 | 9,3 / 3 → 29,1 / 12 | 5 → 2,7 | %9 → %4 | 79,6 / 8,7 → 49,9 / 13,2 | 11,9 / 4,2 → 25,2 / 7 | %80 → %67 | 42,2 → 54,3 | 217,5 → 215,4 |
| tam Pzt h1 güçlü | %100 → %94 | 47 → 28 | 9,9 / 3 → 26,2 / 12 | 7,3 → 3 | %7 → %5 | 18,8 / 7,1 → 19,3 / 9,1 | 8 / 3,4 → 12 / 6,3 | %96 → %89 | 35 → 40,8 | 160,5 → 196 |
| tam Cum h3 zayıf | %16 → %41 | 8 → 19 | 159,8 / 3,1 → 49,2 / 12,1 | 0 → 2 | %8 → %2 | 158,8 / 54,3 → 204,1 / 36,5 | – / – → 34,2 / 34,2 | %0 → %2 | 182,5 → 98,1 | 221,8 → 218 |
| tam Cum h3 orta | %91 → %69 | 18 → 26 | 9,4 / 3 → 35,9 / 12 | 2,3 → 2,3 | %8 → %5 | 171,9 / 14 → 133,4 / 26,8 | 15,6 / 6,2 → 30,6 / 9,3 | %65 → %50 | 52 → 59,9 | 218,6 → 217,2 |
| tam Cum h3 güçlü | %97 → %88 | 46 → 28 | 9,4 / 3 → 26,4 / 12 | 7,3 → 2,7 | %9 → %4 | 36,9 / 8,3 → 28 / 8,1 | 9,5 / 5,7 → 15,2 / 6,5 | %95 → %85 | 34,1 → 43,8 | 204 → 209,7 |
| Fazla Mesai orta | | 41 → 18 | 6,6 / 0,6 → 20,8 / 0,4 (19:00 sonrası) | | | | | | | |
| Fazla Mesai güçlü | | 40 → 17 | 5,2 / 2 → 13,7 / 0,8 (19:00 sonrası) | | | | | | | |

**Kalan kırmızılar (gerekçe ve sıradaki kol):**
- **Persona yayılımı (`spread`, 7 satır):** aynı satırda personalar arası kazanma farkı %25–75 (hedef ≤ %15). Bugün de
  vardı; kökü silah ölçek farkı (§3.3, Latte evrimde ×26, Faks ×4). Bu işin değil, §8 (1) "kadro" ve `wd.json`
  normalizasyonunun konusu.
- **Tam mesai alınan hasar (`hurtPm` %44–61) ve en düşük can (`minHpPm`):** orta/güçlü bot boss'un etrafında dolanırken
  kalabalığa giriyor; tam mesaide aynı oyun saatinde iki kat gerçek süre temas var (`touchT.full` 450 bunu yarıladı).
  Kazanma hedef bandında ya da sınırda (orta %69–78, güçlü %88–94). Sıradaki: `touchT.full` 450 → 550, ölç.
- **Kısa Cum h3 orta:** terfi aralığı 40 sn (hedef ≤ 35), öğleden sonra devirme %35, ulti 125 sn. 3. haftada düşman
  canı ×1,3, orta oyuncu daha az devirir; maaş payı tek başına yetmiyor. Sıradaki: `xp.salary.frac` 0,6 → 0,7 ya da
  hafta çarpanını puana da yansıtmak (`enemy.gemWeek`, yeni anahtar).
- **Kısa Cum h3 güçlü taban %14:** güçlü vekil (`DMGX=2 VAC=3`) en hızlı devirendir; taban kalan patlamaları kesiyor.
- **Tam Pzt h1 güçlü boss ös 12 sn (hedef ≥ 15):** tam mesaide sv 28; `pace.full.bossHp` 2,1 → 2,4 adayı.
- **Tam Cum h3 zayıf kazanma %41 (hedef 5–20):** maaş + iki boss sınırı zayıfı belirgin güçlendirdi (sv 8 → 19). Bilinçli
  seçim: "zayıf cezalandırılmasın". Hedef bandı Cenk'e soru (§9).
- **Fazla Mesai terfi aralığı:** saat sonu terfi paketi (`overtime-fx` saat başı `pendingLv`) taban dışından açılıyor
  (en kısa 0,4–0,8 sn); medyan 21 / 14 sn (önce 7 / 5). Fazla Mesai geliri `overtime.json` tune'da, ayrı iş.

**Ulti dolum önerisi (45–90 sn):** Faz A sonrası orta 54–125 sn, güçlü 41–91 sn (önce 42–99 / 34–47). `ulti.json bar`
`killCap` 2,5 → 1,5 (devirme payı tavanı) ve `base` 0,05 → 0,15 (zamanla dolum) ile aynı tohumlarda: orta 58–96, güçlü
47–64, zayıf 81–108 (önce 80–136); kazanma değişimi gürültü içinde (±7 puan). Kısa orta 92–96 sınırda. Uygulamak için
`ulti.test.ts` sabitleri güncellenir (Engineer); sayılar Cenk onayıyla.

**Engineer kabulü (Faz A, `design/faz-a`):** sayılar `balance.json`'da (`enemy.gemT/gemNorm/touchT/touchWeek`,
`boss.ramp/leave/gems`, `xp.need.pow`, `xp.overflowKeep`, `xp.salary`, `promo.gap`, `pace.*.xp/bossHp`,
`week.boss.per`); kod yalnız `BAL` üstünden (`gemMul`, `spawnGrowth`, `touchMul`, `bossRampMul`, `bossLeaves`);
`balance.test.ts` yeni değerleri ve formülleri sınar. Kapıya `floorPm`, `ultiFill`, `enemyPm` eklendi; `balance.mjs`
terfi kaydına "tabanda bekledi" (`w`) ve ulti dolumu (`ulFill`) yazar. Çekilen boss: Kısa Toplantı'nın onaylı alt
satırı, başlık metni Narrative'e.

**Engineer kabulü (İbrahim):** (1) Sayılar §6 `balance.json`'a (`promo.gap`, `boss.ramp`, `boss.leave`, `enemy.touchT`);
saf fonksiyonlar `promoGap(sv)`, `bossRamp(t, tür)`, `leaveNow(boss, bosslar, tempo, rt)`, `touchRamp(t)` + Vitest
(prototipte yazıldı: `systems/promo-gap.ts`, `systems/boss-ramp.ts`). (2) Uygulama yerleri: `GameScene.finishPick`
(`lvlReady`), `GameScene.spawn` (boss canı; Fazla Mesai hariç), `bossAI` başı (çekilme; Fazla Mesai ve segment hariç),
temas hasarı satırı (Fazla Mesai hariç). (3) Çekilen boss karneye işlenmez, ödül düşmez (Kısa Toplantı ile aynı yol).
(4) Görünürlük: çekilmede başlık + alt satır (bugün Kısa Toplantı'nın onaylı alt satırı; başlık metni Narrative'e),
terfi bekleme göstergesi (UX, Erhan: bar dolu + kısa geri sayım ya da nabız). (5) Bot: §7 hızlı kapı yeşil.

### 5d. Faz A ayar turu (Cenk 2026-12-03: "çok kolay, Pazartesi'yi bitirdim, boss'lar da çok kolaydı")

**Cenk'in sorusu: "Her gün ya da hafta geçtikçe boss'lar zorlaşıyor mu?"**

| | Pzt → Cum (aynı hafta) | Hafta başına | 3. hafta Cuma (Pzt h1'e göre) |
| --- | --- | --- | --- |
| Önce (d77eb0a, canlı) | artmıyor (yalnız gün kuralları: Salı yavaş, Çarşamba kuyruk ×2, Perşembe davet ×2, Cuma 17:30 GM %50) | boss canı +%5, düşman canı +%15, kalabalık +%8, boss hasarı yok | boss canı ×1,1, düşman ×1,3, boss hasarı ×1 |
| Sonra (bu dal) | gün başı boss canı +%9, boss hasarı +%4, düşman canı +%5, kalabalık +%3 (Cuma: boss ×1,36, düşman ×1,2) | boss canı +%13, boss hasarı +%6, düşman +%15, kalabalık +%8 | boss canı ×1,71, boss hasarı ×1,34, düşman ×1,56, kalabalık ×1,30 |

Pazartesi her hafta hafta tabanına döner (öğretici), Cuma en sert. Veri: `balance.json` `day`, `week`
(`systems/meta.ts weekScale(w, gün)`).

**Bot profilleri yeniden (gerçek oyuncu eski güçlü kadar).** Cenk oyunu "çok kolay" buldu; bot orta Pazartesi'yi %81
kazanıyordu. Gerçek oyuncu eski "güçlü" kadar oynuyor: puanı toplar, kurgusu rastgeleden iyi. Yeni profiller
(`targets.profiles`; ölçü adları aynı, T23 playtest kaydı gelince Cenk'in sayılarıyla eşlenir):

| Profil | Kip | Kim |
| --- | --- | --- |
| zayıf | `K=2 FIGHT=1 VAC=1.5 DMGX=0.8` | yeni oyuncu: dövüşür, az toplar, hasarı ×2, kurgusu zayıf |
| orta | `K=1 FIGHT=1 VAC=3 DMGX=2` | Cenk'in alt sınırı (eski güçlü) |
| güçlü | `K=1 FIGHT=1 VAC=3 DMGX=3` | Cenk'in üst sınırı, usta kurgu |

Ulti her profilde otomatik (`ULTI=1`). Kapıya Cum h1 günü eklendi (gün eğrisi ayrı görünsün).

**Sayılar:** `day` (yukarıda); `week.boss.per` 0,05 → 0,13, `week.bossDmg.per` 0,06 (yeni); boss tehdidi
`boss.dmgMul` 1,25 (taban), `boss.dmgW` { can 0,85, gm 0,85 } (Performans Müdürü tek başına hasarın %40–67'si),
`pace.full.bossDmg` 0,75 (tamda boss iki kat gerçek süre ateş eder); boss canı `pace.bossHp` 0,8 / 2,1 → 2,3 / 4,2;
maaş `xp.salary.frac` 0,6 → 0,4 ve puan çarpanı `pace.xp` 6 / 4,6 → 7,5 / 5,8 (asıl kaynak kesmek); evrim
`promo.evoLv` 4 → 3.

**Önce / sonra** (`balance:gate --full`, yeni profiller, aynı tohumlar, N = 8 × 4; önce = d77eb0a sayıları, sonra =
bu dal; kapı 45 → 62 KIRMIZI, çoğu yeni sertliğin kendisi: hasar ve en düşük can hedefleri eski profile göreydi):

| Satır | Kazanma | sv | Terfi aralığı ös med / en kısa | Boss 12:00 / ös med (sn) | Evrim / mesai (≥1 alan) | İlk evrim | Ulti dolum (sn) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| kısa Pzt h1 zayıf | %53 → %44 | 14 → 13 | 47,4 / 12,1 → 67,3 / 12,1 | 31,3 / 33,9 → 43 / – | 0,1 (%9) → 0,3 (%19) | 17:59 → 13:23 | 129 → 137,5 |
| kısa Pzt h1 orta | %100 → %75 | 21 → 21 | 23,8 / 12 → 20,2 / 12 | 16,8 / 13,8 → 22,3 / 17,6 | 0,4 (%31) → 0,8 (%56) | 15:29 → 15:16 | 75,3 → 77,7 |
| kısa Pzt h1 güçlü | %97 → %84 | 20 → 22 | 19,5 / 12 → 18,7 / 12 | 10,1 / 11,7 → 15,8 / 13,7 | 0,4 (%34) → 0,9 (%59) | 15:14 → 14:35 | 77,5 → 68,1 |
| kısa Cum h1 zayıf | %38 → %53 | 13 → 13 | 48,7 / 13,2 → 68,8 / 12 | 43,5 / 29,3 → 105,6 / – | 0,1 (%6) → 0,3 (%22) | 17:46 → 13:39 | 132 → 161,8 |
| kısa Cum h1 orta | %78 → %59 | 20 → 20 | 27 / 12 → 25,6 / 12 | 12,7 / 16,1 → 24,7 / 22 | 0,3 (%31) → 0,8 (%56) | 16:35 → 15:37 | 84 → 84 |
| kısa Cum h1 güçlü | %97 → %69 | 21 → 22 | 22,5 / 12 → 20 / 12 | 11,4 / 15,9 → 18,6 / 15,1 | 0,4 (%34) → 0,9 (%59) | 15:20 → 14:48 | 67,8 → 70,3 |
| kısa Cum h3 zayıf | %38 → %44 | 12 → 12 | 49,9 / 32,1 → 74,8 / 12,1 | 121,4 / – → 83,4 / – | 0 (%3) → 0,2 (%13) | 17:14 → 15:21 | 153,7 → 180,3 |
| kısa Cum h3 orta | %69 → %59 | 19 → 20 | 32,6 / 12 → 33,8 / 12 | 30,9 / 20,8 → 33,2 / 31,6 | 0,3 (%25) → 0,7 (%47) | 16:02 → 14:38 | 102,4 → 115,4 |
| kısa Cum h3 güçlü | %81 → %53 | 21 → 21 | 25,8 / 12 → 19,9 / 12 | 11,9 / 16,3 → 22,3 / 22 | 0,4 (%38) → 0,9 (%59) | 15:12 → 14:39 | 72,9 → 80,9 |
| tam Pzt h1 zayıf | %34 → %41 | 22 → 19 | 46,3 / 12 → 68,9 / 12,1 | 80,5 / 32,3 → 87,5 / 17,7 | 0,6 (%47) → 0,8 (%53) | 15:19 → 14:27 | 73,8 → 78,1 |
| tam Pzt h1 orta | %94 → %78 | 28 → 28 | 26,2 / 12 → 25,8 / 12 | 19,3 / 12 → 26 / 16 | 1,2 (%78) → 1,8 (%91) | 15:04 → 13:32 | 40,8 → 44,2 |
| tam Pzt h1 güçlü | %97 → %100 | 29 → 29 | 26,6 / 12 → 25,8 / 12 | 13,6 / 10,1 → 18,6 / 12,3 | 1,3 (%81) → 1,9 (%91) | 14:49 → 13:20 | 38 → 37 |
| tam Cum h1 zayıf | %25 → %34 | 20 → 19 | 48,5 / 12,1 → 69,8 / 12,1 | 144,1 / 34,6 → 76,3 / 60 | 0,3 (%31) → 0,8 (%56) | 14:58 → 14:49 | 91,8 → 101,9 |
| tam Cum h1 orta | %66 → %56 | 29 → 28 | 25,9 / 12 → 26,5 / 12 | 28 / 21 → 28,8 / 21,3 | 1,2 (%75) → 1,7 (%91) | 14:46 → 13:41 | 42,9 → 42,9 |
| tam Cum h1 güçlü | %84 → %72 | 29 → 28 | 24,8 / 12 → 25,5 / 12 | 15,8 / 12,8 → 19,4 / 16,9 | 1,3 (%88) → 1,9 (%91) | 14:40 → 13:20 | 37,6 → 38,2 |
| tam Cum h3 zayıf | %19 → %47 | 19 → 17 | 49,5 / 12,1 → 73,3 / 12,1 | 226,9 / – → 88,3 / 17,6 | 0,3 (%22) → 0,6 (%44) | 15:23 → 16:15 | 132 → 129,6 |
| tam Cum h3 orta | %50 → %28 | 28 → 27 | 28,8 / 12 → 27,7 / 12 | 50,4 / 24,6 → 69,6 / 28,2 | 1,2 (%84) → 1,6 (%88) | 15:10 → 13:25 | 47,4 → 48,3 |
| tam Cum h3 güçlü | %59 → %66 | 29 → 29 | 26,8 / 12 → 27,1 / 12 | 23,1 / 15,1 → 27,7 / 18,6 | 1,4 (%88) → 1,7 (%91) | 14:47 → 13:10 | 40,3 → 40 |

- **Gün/hafta eğrisi tutuyor (orta, güçlü):** kısa mesaide orta Pzt %75 → Cum h1 %59 → Cum h3 %59, güçlü %84 → %69 →
  %53; Pazartesi artık bedava değil (önce orta %100, güçlü %97). Boss öğleden sonra güçlüde 11,7 → 13,7 sn (Pzt),
  22 sn (Cum h3); boss artık öldürüyor (öğleden sonra saat başı hasar %42–93, önce %15–30).
- **Zayıf profil eğriye tepki vermiyor (%34–53 her gün):** zayıf bot boss'u kesemiyor, boss'lar sıradaki toplantıyla
  çekiliyor; ölüm kalabalıktan. Bu bot vekilinin sınırı: T23 playtest kaydıyla yeniden kurulacak. Hedef bandı kırmızı.
- **Tam mesai Cum h3 orta %28** (hedef 45–75): fazla sert. Sıradaki kol: `pace.full.bossDmg` 0,75 → 0,6 ya da
  `week.bossDmg.per` 0,06 → 0,04.
- **Evrim (madde 3):** `evoLv` 3 ile kısa mesaide evrim/mesai orta 0,4 → 0,8, güçlü 0,4 → 0,9; ilk evrim 15:15–15:30 →
  14:35–15:15; tamda 1,2–1,4 → 1,6–1,9, ilk evrim 13:10–13:40. Kısa mesaide sv5 silah sayısı 1 (main'de 2–3).
- **Kart başına güç (madde 4, ölçüm):** öğle (12) → 16:00 hasar hızı oranının o arada alınan puan terfisine kökü
  (`ev.mjs`): main'de kart başı +%11–16, Faz A'da +%24–27 (kısa) / +%16–22 (tam). Terfi sayısı yarıya inince kart
  başı etki kendiliğinden ~2 kat; ek düz güç gerekmiyor. Öneri (Faz B, Cenk'in 2. maddesi): her terfi personanın imza
  stat'ına +%3 hasar eşdeğeri basamak (§8 (2)), kart değeri aynı kalır.
- **Canlıdaki 3 kırmızı:** kısa Cum h3 güçlü `floorPm` %16 → %13 (sınırda); tam Pzt güçlü boss 11,1 → 12,3 sn (hedef ≥ 18:
  `pace.full.bossHp` 4,2 → 5,5 adayı); tam Cum h3 güçlü 12:00 boss 28,8 → 27,7 sn (hedef 12–25: hafta boss rampası
  12:00 boss'una da işliyor; `boss.ramp` t0 öncesi için hafta çarpanını yumuşatmak adayı). Ulti kısa mesaide 68–180 sn:
  §5c ulti önerisi (killCap 1,5, base 0,15) hâlâ geçerli.

**Ek tur (Cenk onayı, 2026-12-03):** tam mesai Cum h3 orta %28 fazla sertti. `pace.full.bossDmg` 0,75 → 0,5 ve
`enemy.touchT.full` 450 → 600 ile (tam satırlar, N = 8 × 4): orta Pzt %88 · Cum h1 %63 · Cum h3 %63, güçlü %100 · %94 ·
%78 (hedef bantlarında). `bossDmg` 0,6 + `bossHp` 5,5 ve `week.bossDmg` 0,04 + `bossHp` 5,5 denendi: Cum h3 orta %34 ve
%22 (boss daha uzun yaşayınca daha çok vuruyor); `pace.full.bossHp` 4,2'de kaldı. Ulti önerisi uygulandı (`ulti.json bar`
`killCap` 1,5, `base` 0,15): tam mesaide dolum orta 49–56, güçlü 45–51 sn; kısa mesai ölçümü (§5c) orta 58–96, güçlü
47–64 sn. Kapı hedefleri yeni profillere çekildi: `hurtPm` orta 25–60/30–70, güçlü 20–50/25–60; `minHpPm` yalnız üst
sınır; `enemyAm` 10–110; `enemyNoon` güçlü 60–220. Zayıf tam Cum h3 %69: bot vekili sınırı (§5d), T23 kaydı bekleniyor.

### 5e. FS3 tam mesai sertleşmesi (2026-12-03, Bedo)

Cenk: "kısa mesaide hepsi %50–60, tam mesai %90 altı". Tam mesai Cum h1 orta N 128 taban %62–100 (11 persona'dan 8'i
≥ %88). Tempo kolu (persona başına değil): `pace.full.bossDmg` 0,5 → 0,9, `enemy.touchT.full` 600 → 350; kısa mesai
değişmedi. Persona ayarları ve önce/sonra tablosu: `character-kits.md` §11. Hafta 2–3 tam mesai ve kapı `--full`
bu turda ölçülmedi.

### 5f. FS4 tam mesai tabanı (2026-12-03, Bedo)

Hedef tam mesai %45–85 (tüm personalar). `pace.full.bossDmg` 0,9 → 0,8; `persona.json` `dtkFull` (tam mesaide alınan
hasar) Mahmut 1, Murat 1,1. Tam Cum h1 orta 25–74 → 50–83 (N 32–64). Kapı `targets.metrics.win` yeni bantlara çekildi.
Ayrıntı: `character-kits.md` §12.

### 5g. FS5 tam mesai tavanı %70 (2026-12-04, Bedo)

Cenk: "70 altına düşsün üstündekiler". `dtkFull` Hüseyin 1,25 · Erhan 1,15 · Mehmet 1,25 · Nuri 1 · Timur 1,4;
kapı orta Cum h1 tam [0,45, 0,7], yayılım tam ≤ 0,25. Ayrıntı: `character-kits.md` §13.

## 6. Tek ayar tablosu (öneri, Engineer taşır)

Bugün zorluk sayıları sekiz yerde: `systems/meta.ts` (`PACE`, `weekScale`), `GameScene.ts` (düşman canı `1 + t/220`,
doğma `1 − t·0,001` taban 0,16, `WAVE_CAP` 220, `EN_CAP` 260, `lvlReady` 3 sn, puan `1 + t/900`, taşan puan yarım
seviye, direktör %3 @ t ≥ 360, temel hasar 1,12), `data/index.ts` (`xpNeed`), `systems/progression.ts` (`EVO_LV`,
`EVO_OWN_W`, `PERK_CHANCE`, `MAX_WEAPONS`), `systems/momentum.ts` (`MOM`), `data/bossgate.json`, `data/ease.json`,
`data/grade.json` (Not), `data/contract.json` (sözleşme), `data/overtime.json` (`tune`). Öneri: tek
`game/src/data/balance.json`, her anahtarın yanında ne değiştirdiği (`_` alanı), kod yalnız okur.

```
balance.json
  pace.quick / pace.full     scale, xp, bossHp, waveDiv, pay, ultiFill        (PACE)
  week                       hp, spawn, boss, pay: { per, cap }; easeWeek 1   (weekScale)
  enemy                      hpT 220 (can × (1 + t/hpT)), touchT (§5 D), cap 220, enCap 260, gemT 900 (puan × (1 + t/gemT)),
                             spawn: { base 1, perT 0.001, floor 0.16 }, direktor: { from 360, p 0.03 }
  boss                       ramp: { t0, T, max, w } (§5), leave: { next, skip, quick, full } (§5),
                             gate: { t, keep, k } (bossgate.json buraya)
  xp                         need: { base 5, lin 12, quad 1, early: { from 0.55, per 0.15 } }, overflowKeep 0.5
  promo                      gap: { min, from, per, max } (§5), perkChance 0.5, evoLv 4, evoOwnW 4, maxWeapons 6
  player                     dmgBase 1.12
  momentum                   MOM alanları
  ease                       ease.json
```

Ayrı kalanlar (kendi sistemi olan, kendi JSON'unda): `grade.json` (Not adımları), `contract.json` (tip etkileri),
`overtime.json tune` (Fazla Mesai saat çarpanları), `wd.json` / `pd.json` / `evos.json` (silah ve pasif değerleri).
Bunlar `balance.json`'a referansla yazılmaz; şartname tablosu (§4) hepsini birlikte ölçer.

**Taşıma planı (İbrahim):** (1) `balance.json` + tipli okuyucu `systems/balance.ts` (`BAL.enemy.hpT` gibi), değerler
bugünküyle birebir. (2) Kod yerleri tek tek okuyucuya bağlanır (davranış değişmez; aynı tohumla `game:test` ve bot
satırları birebir aynı sonuç: kabul). (3) `bossgate.json` ve `ease.json` içeri taşınır, eski dosyalar silinir. (4) §5
sayıları ayrı commit (Cenk onaylı). (5) Birim test: okuyucu bozuk/eksik alanda bugünkü değere düşer.

## 7. Bot kapısı (`npm run balance:gate`)

**Ne yapar.** Profil × tempo × gün satırlarını koşar, §4 tablosundaki her ölçüyü aralığıyla karşılaştırır, satır
başına `OK` / `UYARI` (aralık dışı ama sınırın %15'i içinde ya da gürültü payında) / `KIRMIZI` yazar; bir `KIRMIZI`
varsa çıkış kodu 1. Hedefler `game/src/data/balance.json` `targets` (Bedo'nun; §4 ile aynı sayılar; oyun okumaz). Çıktının sonunda
satır sayısı, N ve gürültü payı.

**Nasıl kurulur (Engineer).** (1) `balance.mjs`'in dalda eklenen kipleri (`DMGX`, `DAY`, `VAC`, `TUNE`, `TRACE`, saat
başı kayıt, terfi anları, boss doğuş saati) main'e girer. (2) `game/tools/balance-gate.mjs`: satır listesi + hedefler,
`balance.mjs`'i `DUMP` ile en çok 4 paralel çağırır (makinede başka bot varsa bekler), sonuçları değerlendirir. (3)
`vite preview` (derlenmiş sürüm) üstünde koşar; `TUNE` yalnız geliştirme sunucusunda (varyant denemesi), kapıda yok.

**Maliyet ve yeri.**

| Kip | Satır | Koşu | Süre (4 paralel, bu makine) | Ne zaman |
| --- | --- | --- | --- | --- |
| `balance:gate` (hızlı) | 3 profil × 2 tempo × 3 gün = 18 | N=2 × 4 persona = 144 | ~2,5 dk (G1 ölçümü) | denge/veri değişikliği merge'ünden önce (CEO) |
| `balance:gate --full` | aynı 18 + Fazla Mesai 2 | N=8 × 4 = 576 + 24 = 600 | ~9 dk (G1 ölçümü) | haftalık ya da büyük denge işinde |
| `balance:sentinel` (= `--sentinel`) | kısa Pzt h1 orta + güçlü = 2 | N=2 × 4 = 16 | ~20 sn boşta, ~30 sn yükte (G2) | **her `npm run check`** (`game:build`'den sonra) |

Hızlı kipte kazanma oranı gürültüsü ±30 puan: orada yalnız sağlam ölçüler kırmızı verir (terfi aralığı en kısa ve
medyan, boss süresi en kısa ve medyan, sv, taban); kazanma oranı yalnız uyarı. `--full`'da hepsi. **Hızlı ve tam kip
`npm run check`'e girmez:** tohum gürültüsü taşır; check'i kırmızıya boyayan gürültü herkesin işini durdurur. Kural:
`data/` altındaki denge JSON'una ya da §6 kod yerlerine dokunan iş, merge'den önce hızlı kapıyı yeşil gösterir
(raporda satır).

**Nöbetçi (G2, 2026-12-04, İbrahim): check'e giren tek parça.** Kapı aylarca kırmızı kaldı, kimse görmedi (§11).
Nöbetçi gürültüyü değil "kapı unutuldu" durumunu yakalar: bant ya da denge büyük kaydığında check kırmızı.

- **Kapsam** (Bedo'nun §11 önerisi): yalnız kısa mesai, 1. hafta Pazartesi, orta + güçlü; N=2 tohum (1–2) × 4 persona
  = 16 koşu, iki satır paralel. Hedefler hızlı kapıyla aynı (`targets` `quick` bantları), ayrı bant yok.
- **Eşik:** KIRMIZI yalnız tolerans × 2 (%30) dışında; bant dışı ama %30 içi UYARI (check'i durdurmaz). Ölçünün hiç
  verisi yoksa (ör. 8 koşuda 12:00 boss'u hiç devrilmedi) ya da koşu eksik/hatalıysa da KIRMIZI.
- **Ölçüler:** `targets.hard` eksi `floorPm` ve `bossNoonMed` (T30h, 2026-12-13: öğle boss süresi persona başına iki tepeli, 8 koşunun medyanı gürültü; uzun kapıda kalır): gapAm/Noon/Pm Med ve Min, sv, bossNoon/Pm Med ve Min. Sağlamlık ölçümle
  seçildi: kısa Pzt h1 orta ve güçlü N=16 (64 koşu/satır) koşuldu, ölçüler 8 ayrık tohum çiftinde (nöbetçinin
  örneklemi, her biri 8 koşu) hesaplandı. Kod değişikliği tohum dizisini kaydırınca nöbetçi bu çiftlerden birine
  benzer bir örnek görür; en kötü çift eşiğe ne kadar yakın?

| Ölçü (bant, kısa) | orta: 8 çift min–max | güçlü: 8 çift min–max | × 2 eşik | Karar |
| --- | --- | --- | --- | --- |
| gapAmMed (8–20) | 11,0–13,1 | 11,0–12,6 | < 5,6 · > 26 | sağlam |
| gapAmMin (≥ 3) | 3,0 (hep) | 3,0 (hep) | < 2,1 | sağlam (kod tabanı) |
| gapNoonMed (12–25) | 12,7–15,6 | 12,7–15,4 | < 8,4 · > 32,5 | sağlam |
| gapNoonMin (≥ 8) | 9,1–12,0 | 10,2–12,0 | < 5,6 | sağlam |
| gapPmMed (18–35) | 16,1–23,3 | 17,1–21,5 | < 12,6 · > 45,5 | sağlam (alt uç UYARI görebilir) |
| gapPmMin (≥ 12) | 12,0 (hep) | 12,0–12,1 | < 8,4 | sağlam (taban `promo.gap`) |
| sv (orta 15–25, güçlü 18–30) | 19–21 | 21–22 | orta < 10,5 · > 32,5 | sağlam |
| bossNoonMed (orta 15–35, güçlü 12–30) | 22,3–33,2 | 24,0–33,1 | orta > 45,5 · güçlü > 39 | sağlam (güçlü UYARI görebilir) |
| bossNoonMin (≥ 6) | 12,6–22,8 | 11,8–21,5 | < 4,2 | sağlam |
| bossPmMed (orta 18–40, güçlü 15–30) | 24,3–29,8 | 19,8–24,3 | güçlü > 39 | sağlam |
| bossPmMin (≥ 8) | 10,9–15,8 | 8,5–13,3 | < 5,6 | sağlam |
| floorPm (≤ %20) | %9–21 | %10–25 | > %26 | **hariç**: oran, payda 8 koşuda küçük; en kötü çift eşiğe 1 puan |

- **Belirlenimci:** `balance.mjs` sabit adımla (`manual`, süre sınırı simülasyon sn) ve tohumla koşar; aynı build aynı
  sonuç. Ölçüldü: boşta iki koşu ve 12 ek CPU yükü altında bir koşu, üç rapor (ölçüler + koşu kayıtları) birebir aynı;
  yük yalnız süreyi uzatır (21 → 31 sn). Bugünkü değer: YEŞİL, UYARI 1 (güçlü `gapPmMed` 17,4, bant 18).
- **Yük ve kilit:** kendi `vite preview`'ünü açar (boş port, yarışta 3 deneme; çıkışta kapatır). Başka oturumun
  botlarını beklemez (hızlı/tam kip bekler): check kilit altında koşar, başka oturumun `--full` kapısı check'i rehin
  almasın. Altyapı hatası (tarayıcı açılmadı, çıkış ≠ 0) bir kez tekrar denenir (`FLAKY` satırı); sayfa hatası
  (`ERR [...]` dolu) tekrar edilmez. Rapor geçici klasöre yazılır, yeşilse silinir (`docs/generated/` ve
  `playtest:compare`'in "en yeni" raporu kirlenmez).
- **Kırmızı yanarsa:** `npm run balance:gate` (hızlı kapı) koş, §11'deki gibi ayır: bant mı eskidi (Designer bandı
  ölçüme çeker, gerekçe yazar) yoksa denge mi kaydı (kök neden, düzeltme). Nöbetçiyi susturmak için eşik ya da ölçü
  listesi değişmez; değişecekse Designer + Engineer birlikte, bu tabloya ölçümle.
- Kod: `game/tools/balance-gate.mjs --sentinel`, kapsam ve yargı `game/tools/gate-judge.mjs` (birim testi
  `gate-judge.test.mjs`: tolerans × 2, ölçüler `hard` altkümesi, satırlar `targets`'ta tanımlı).

**Survivor satırları (ADR 0022, 2026-12-17).** Hızlı ve tam kapının Survivor satırları gün bazlı değil, takvimsiz
**"Mülakat <profil>"** (bot `IV=1`); hedefler `targets.survivor`, ölçüler `ivRt900`, `ivEvDev`, `ivBreath`, `ivAlive17`,
`ivDeathMed`, `ivReach` (KIRMIZI: ilk üçü + `ivReach` tabanı). Bantların gerekçesi ve bugünkü durum:
[survivor-mode.md §2.3 "Kapı hedefleri"](survivor-mode.md). Yukarıdaki eski gün satırları (Pzt h1, Cum h1/h3) Hikâye
takvim motorunu (`?iv=0`) ölçer: nöbetçi onları koşar, hızlı/tam kapıya yalnız `GATE_DAYS=1` ile girer.

**Güçlü satırı eski botla ölçülür (Cenk 2026-12-18, "ölçüm eski botla").** Mülakat güçlü satırı (K0 ve +YH) kapıda eski
güçlü botla koşar ve %50–70 bandına o tabi olur; zayıf ve orta satırlar zaten eski botla, bayt bayt aynı. Usta bot
(`balance.mjs` `SKILL=1`: kıstırma, evrim farkında kart, yer eşyası arama) ayrı **"Mülakat güçlü usta"** (ve `+YH`)
satırıdır: yalnız bilgi verir, durumu hep `BİLGİ`, `KIRMIZI`/`UYARI` üretmez, çıkış koduna ve "Aralık dışı" listesine
girmez (altyapı hatası da yargılamaz, satırda yazılır). Tablo hedef sütununu yine gösterir; usta botun bandın ne kadar
üstünde kaldığı oradan okunur. `GATE_SKILL=0` usta satırlarını atlar (~1,5 dk kazandırır). Nöbetçi usta satırlarını
koşmaz.

## 8. Kimlik ve terfi: Cenk'in maddeleri (1), (2), (7) için öneri

Bugün personayı ayıran: başlangıç silahı, ulti, 1–2 stat (hız, can, `xpMul`, `dmgTaken`, `cdMul`, mıknatıs) ve 3
özel kart. Ortak silah ve pasif havuzu herkes için aynı (6 silah yuvası, 6 pasif): sv 20'den sonra her persona aynı
"çorbaya" varıyor, kimlik silinir. Güç ölçeklemesi de silaha göre çok farklı (§3.3): Ice Latte evrimde ×26, Faks ×4.

**(1) Karakter başı silah ve güç kimliği: "kadro".**
- Persona başına havuz: imza silahı + 2 yakın silah (teklif ağırlığı ×3) + 1 yasak silah (hiç gelmez; ör. Mahmut'a
  Kariyer Postu). Etkin havuz ~8 silah; silah yuvası 6 → 4 (daha az, daha derin kurgu).
- İmza silahı sv 5 → sv 7: iki persona'ya özel basamak (Hades "aspect" hissi). Tadil dalları bu silahın kimliği olur.
- Ölçek bandı (`wd.json` tablosu, sayılar Bedo'nun): sv1 → sv5 DPS ×4–6, evrim ×8–12 (bugün ×2,6–×12 ve ×3–×36). Faks
  gibi düşük çarpanlı imza silahları yukarı, Ataş/Latte/Buket aşağı. Ölçüm: `START=<silah>` kipiyle silah başı.
- Gün/hafta/boss ile bağ: §4 hedefleri persona başına da raporlanır (kapı, persona yayılımı ≤ 15 puan kazanma).

**(2) Terfi karakteri doğrudan etkilesin.**
- Her terfi kart seçiminin yanında personanın imza stat'ına küçük, görünür bir basamak verir (kariyer unvanı ile):
  Pınar hız +%2, Mahmut can +4, İbrahim bekleme −%1, Serkan mıknatıs +%3 (sayılar ölçümle). Terfi ekranında
  unvan satırının altında tek satır. Kart seçmek kurguyu, terfinin kendisi karakteri büyütür.
- Persona özel kartları (`perks.json`) terfi aralığı uzayınca (§5) daha sık görünür: `PERK_CHANCE` 0,5 → 0,6 adayı.

**(7) Hades'ten yalnız mekanik ve his (öneri sırası, Faz 4 adayı).**
1. **Ödül ritmi:** Hades'te lütuf oda başına gelir, puan yağmuru yoktur. Bizde §5 terfi aralığı tabanı bunun karşılığı;
   taşan puan boşa gitmesin: bekleyen terfi varken toplanan puan prime (dükkân parası) döner (UX: "terfi hazırlanıyor"
   göstergesi; Erhan).
2. **Temalı teklif:** her terfi ekranı bir departmandan gelir (IT / İK / Finans / Satış), üç kart o temada; sıradaki
   ekranın departmanı önceden görünür (Hades'te kapı simgesi). Faz 2 departman kartı bunun tohumu.
3. **Nadirlik:** kart değeri Standart / Kıdemli / Direktör (×1 / ×1,5 / ×2). Güç kart sayısından değil kart kalitesinden
   gelir: daha az terfi, her biri daha anlamlı.
4. **İkili kart:** iki departmanın kartı eldeyse ortak kart açılır (evrimin genellemesi). **Zam:** yeni kart yerine
   eldekini bir basamak büyütme (Hades'teki güç narı). Çekiç zaten var: Tadil.
Metin (departman adları, nadirlik adları, ikili kartlar) Narrative'in; ekran UX'in; sayılar benim.

## 9. Açık sorular (Cenk)

1. **Zayıf oyuncu hedefi:** kısa Pzt h1 %35–55 doğru bant mı? (Temas T bunu tek başına ayarlıyor.)
2. **Çekilen boss:** ödülsüz çekilmek adil mi, yoksa yarım ödül mü? (Bugün Kısa Toplantı ödülsüz.)
3. **Taşan puan:** prime mi dönsün, ulti çubuğuna mı, kesilsin mi?
4. **Kimlik (§8):** silah yuvası 6 → 4 ve persona havuzu kararı; ölçek bandı normalizasyonu (`wd.json`) bu işle mi, Faz 4 mü?
5. **Hades kolu:** temalı teklif + nadirlik Faz 4 kapsamına girsin mi?
7. **Faz A zayıf bandı:** maaş + iki boss sınırıyla zayıf oyuncu tam mesai Cum h3'te %41 kazanıyor (hedef %5–20,
   önce %16). Bu bant korunacaksa sıradaki kol `xp.salary` ya da `boss.leave.next` 3; korunmayacaksa hedef %20–40.
8. **Maaş:** bar zamanla da dolar (terfi temposunun ~yarısı). Oyuncuya görünür mü (ör. barın ince ikinci rengi), yoksa
   sessiz mi? UX (Erhan) + Narrative ("maaş" metaforu).
6. Telefonda his kontrolü: Cenk kısa ve tam mesaiyi prototip dalında oynar (`design/difficulty`).
9. **12:00 boss'u (G1, §11):** Faz D2'den beri güçlü oyuncu 12:00 boss'unu öğleden sonrakiyle aynı sürede (~25 sn)
   deviriyor. Öğle boss'u daha kısa bir "kanca" mı olsun (12:00 boss canı −%25, FS5 yeniden ölçülür), yoksa böyle mi kalsın?
   **Kapandı (Cenk 2026-12-09, K12):** kanca olsun. Çözüm ve ölçüm §13: Hayro Şef görüş içinde girer, can × 0,8;
   12:00 TTK orta 27 → 12 sn, güçlü 24 → 10 sn (kısa Pzt h1), öğleden sonra boss'u değişmedi.

## 10. Boss lider (BL2, 2026-12-04, Bedo)

**Soru:** BL1 boss lider (`data/boss-lead.json`; saat durur, en yakın n düşman maiyet olur, kalanlar kaçar, süre dolunca
"Toplantı uzadı") varsayılan açılabilir mi? CEO şartı: bayrak açıkken her satır kapalı değerin N=16 gürültüsü içinde
(+25 puana kadar kolay, en çok −15 puan zor), kapı bantları kırmızı değil, medyan süre kısa ≤ 480 sn, tam ≤ 800 sn.

**Ölçüm:** `P=<p> N=16 K=<k> FIGHT=1 VAC=3 DMGX=2 DAY=4 QUICK=0|1 BL=0|1 LIMIT=1500 npm run game:balance` (S0=1,
tohumlar eşli; kendi dev sunucusu). Kazanma /16; parantezde kapalıya göre puan farkı.

| Profil | Tempo | Kapalı | BL1 ayarı | BL2 son | Süre med kapalı → BL2 |
|---|---|---|---|---|---|
| Pınar K=1 | kısa | 9 | 11 | 14 (+31) | 354 → 471 |
| Pınar K=1 | tam | 11 | 14 | 16 (+31) | 675 → 811 |
| Pınar K=2,5 | kısa | 0 | 0 | 1 (+6) | 243 → 267 |
| Pınar K=2,5 | tam | 0 | 0 | 1 (+6) | 462 → 503 |
| Mahmut K=1 | kısa | 12 | 6 | 9 (−19) | 407 → 494 |
| Mahmut K=1 | tam | 10 | 14 | 15 (+31) | 649 → 824 |
| Mahmut K=2,5 | kısa | 4 | 0 | 0 (−25) | 265 → 292 |
| Mahmut K=2,5 | tam | 2 | 2 | 6 (+25) | 491 → 763 |

Ek tohum (S0=17, N=16; havuz N=32): Mahmut K=1 kısa 21 → 15 /32 (−19), Mahmut K=2,5 kısa 5 → 0 /32 (−16). İki
kısa Mahmut satırı gürültü değil. BL2 son: lider/run 2,1–5,0 · öfke/run 0–0,6 · kaçan/run 245–754 (Pınar K=1 run başı
~75 maiyet).

**Kök neden (TRACE, Mahmut K=1 kısa):** maiyet boss'u mermiden kalkanlıyor; boss ölüm süresi uzuyor (Kısa Toplantı
34,5 → 48,5 sn, Performans Müdürü 31 → 43, GM 29 → 51), 15:00 saatinde alınan hasar maxHp'nin %49'u → %116'sı.
Kaçanlar ödülsüz gitse de sv düşmüyor (17,9 → 19,5): sorun puan değil, boss teması süresi.

**Ayar turları (TUNE, kayıtsız):** A maiyet can ×0,75 hasar ×0,6, timer 60, release 20 · B A'nın sertçesi + n 15 +
`spawnMul` 0,4 (dalga sürerken: tüm satırlar daha kötü) · C can ×0,4 hasar ×0,5, release 10, n 15 · D C + lider boss
hasarı ×0,75 (son) · E can ×0,5, boss ×0,6, öfke 1,15/1,1, n 18. Hiçbiri sekiz satırı birlikte tutmadı: lider boss'u
yumuşatan her kol tam mesai ve Pınar'ı +31…+50 kolaylaştırıyor, kısa Mahmut satırları ise hiçbir varyantta kapalı
değere dönmüyor (K=2,5 kısa tüm varyantlarda 0/16). Persona ve tempo asimetrisi: global kol yetmiyor.

**Son ayar (veride, bayrak kapalı):** `n` 18 → 15, `timer` 75 → 60, `release` 45 → 10, yeni `retinue` { hp 0,4,
dmg 0,5, boss 0,75 } (maiyet canı/temas hasarı; lider boss'un saldırı hasarı saat dururken, serbest kalınca geri alınır).
`spawnMul` 0, öfke 1,25/1,2 aynı. Kod: `retinueMul` (`systems/boss-lead.ts`), `?bosslead=0` kapatma kancası.

**Karar: `enabled: false` kalır.** Hedef tutmadı: kısa Mahmut −19/−16 (sınır −15), dört satır +31 (sınır +25), süre
kısa 471–494 (Mahmut > 480), tam 811–824 (> 800).
Kapı (`balance-gate.mjs` hızlı kip, 144 koşu, BL=0 / BL=1): main bugün de kırmızı (7 satır, 10 ölçü: bossNoonMed,
floorPm, bossPmMed); BL2 açıkken 6 satır, 6 ölçü (hepsi bossNoonMed; yeni kırmızı: kısa Cum h3 orta 36,5, hedef
12–30). Açıkken kazanma bandı yukarı kayıyor (tam Cum h1 orta %100, hedef %45–70; tam Cum h3 orta %38 → %88) ve
enemyPm 150 altına iniyor (dalga duruyor): kapı da "daha kolay ve daha uzun" diyor.

**Açılış için sıradaki kollar (Engineer + Game Designer):** (1) maiyet mermiyi boss'tan önce yememeli (hedefleme boss
öncelikli ya da maiyete delip geçme): kök neden bu; (2) tempo başına ayar (`retinue` / `timer` kısa ve tam ayrı) ve
kısa mesaide süre bütçesi; (3) persona eşli ölçüm (Faks Makinesi maiyete en çok takılan silah mı). Cenk telefonda
`?bosslead=1` ile his kontrolü yapabilir (kısa mesai, Pınar).

### 10.1 BL3 (2026-12-04, İbrahim): kök neden yeniden ölçüldü, tempo başına ayar

**Kök neden düzeltmesi.** BL2'nin "maiyet boss'u mermiden kalkanlıyor" teşhisi ölçümde küçük çıktı. Sonda (Mahmut K=1
kısa, N=16, boss canlıyken hasar): maiyetin yediği hasar boss'unkinin %10–15'i, maiyet boss ile oyuncu arasında
zamanın %11–20'si. Hedefleme zaten boss öncelikli (`GameScene.nearest`, 2026-11-30). Yine de "boss önde lead eder"
tarifi için mermi maiyeti deler: maiyete çarpan düz mermi hasar verir ama tükenmez, sekmez, Hallederiz balonu
patlamaz (`boss-lead.ts shotPasses`, `projectiles.ts`). Denge etkisi sıfıra yakın (aynı tohumla BL2 ile TTK aynı).

**Asıl neden.** (1) Kapalıyken boss TTK kesik ölçülüyor: geç devrilen boss `boss.leave` ile ödülsüz kalkıyor ya da gün
bitiyor, kayda yalnız hızlı ölümler giriyor (Mahmut kısa Hayro 7/16 kayıt). Lider açıkken saat durduğu için her boss
devrilir, yavaşlar da kayda girer: "TTK uzadı" büyük ölçüde bu. Tam mesaide lider TTK'yı kısaltıyor (Mahmut Hayro
117,8 → 50,7 sn). (2) Süre: saat boss devrilene dek durur, run'a boss başına ≈ TTK eklenir. (3) Kolaylık: lider
sürerken dalga yok (`spawnMul` 0), maiyet zayıf; tam mesaide ~4 boss × 40 sn dalgasız geçiyor. Dalgayı açmak
(`spawnMul` 0,5–1) iki personada da kötü (Mahmut kısa 3–5/16), denenip bırakıldı.

**Tempo verisi** (`boss-lead.json pace`, `boss` > `pace` > genel): kısa `timer` 90, `release` 5, `retinue` 0,4/0,5/0,75;
tam `timer` 35, `release` 5, `retinue` 0,7/0,8/1. Tam mesaide 35 sn sonra "Toplantı uzadı" ve 5 sn sonra saat akar:
hem süreyi hem kolaylığı kesen tek kol. `timerMin` 60 → 30 (yalnız tam tempo kullanıyor; genel `timer` 60 aynı).

**Ölçüm** (N=16, S0=1, eşli tohum, `FIGHT=1 VAC=3 DMGX=2 DAY=4`, kendi dev sunucusu; BL2 sütunu bugünkü main):

| Profil | Tempo | Kapalı | BL2 (main) | BL3 | Süre med kapalı → BL2 → BL3 |
|---|---|---|---|---|---|
| Pınar K=1 | kısa | 9 | 14 (+31) | 14 (+31) | 356 → 465 → 465 |
| Pınar K=1 | tam | 10 | 16 (+38) | 10 (0) | 677 → 822 → 793 |
| Pınar K=2,5 | kısa | 0 | 1 (+6) | 1 (+6) | 244 → 269 → 269 |
| Pınar K=2,5 | tam | 0 | 1 (+6) | 0 (0) | 460 → 492 → 486 |
| Mahmut K=1 | kısa | 12 | 8 (−25) | 11 (−6) | 407 → 478 → 482 |
| Mahmut K=1 | tam | 10 | 15 (+31) | 11 (+6) | 640 → 821 → 778 |
| Mahmut K=2,5 | kısa | 2 | 0 (−12) | 0 (−12) | 259 → 295 → 307 |
| Mahmut K=2,5 | tam | 3 | 8 (+31) | 1 (−12) | 526 → 774 → 504 |

Kısa mesai denemeleri (yalnız K=1, Pınar / Mahmut): `timer` 30–40 (öfke sık) 10–13 / 3–6; lider boss hasarı 1,0
11 / 4; 0,6 16 / 13; dalga açık 12–16 / 3–5. Kısa mesaide Pınar (uzaktan) her kolda kolaylaşıyor, Mahmut (yakın halka)
boss hasarına ve öfkeye çok duyarlı: tempo kolları iki personayı birlikte banda sokmuyor.

**Karar: `enabled: false` kalır.** Sekiz satırdan yedisi ±25 içinde, tam mesai süreleri ≤ 800; kalan: kısa Pınar K=1
+31 (bir kazanma fazla) ve kısa Mahmut K=1 süre 482 (> 480). Sıradaki kol persona ya da menzil başına ayar (Designer):
kısa mesaide lider sürerken uzak menzilli personaya baskı (ör. maiyet kaçanları sınırlamak, boss'un menzilli
saldırısı). Tam tempo `timer` 35, BL1'in 60–90 sn aralığının dışında: Cenk/Designer onayı.

### 10.2 F2 (2026-12-04, İbrahim): tam tempo süresi onaylı aralığa

Tam tempo `pace.full.timer` 35 → **60**, `timerMin` 30 → **60** (Cenk'in onayladığı 60–90 sn aralığı; kısa tempo 90
aynı). Bayrak kapalı (`enabled: false`), oyuncuya etkisi yok; §10.1'deki "Pınar/Mahmut tam" BL3 satırları 35 sn ile
ölçüldü, bayrak açılmadan önce tam tempo 60 sn ile yeniden ölçülmeli (öfke daha geç: tam mesai süresi BL2'ye, 811 sn,
yaklaşabilir). Kapı: `boss-lead.test.ts` (timerMin 60, tam 60, kısa 90). Saat kilidi artık tek modülde
(`systems/clock-lock.ts`, ADR 0018 §4), lider süresi boss karşılaşma makinesinde (`systems/encounter.ts`).

### 10.3 G3 (2026-12-11, Bedo): her boss Hayro kadar kalabalık

**Soru (Cenk):** "Boss geldiğinde yanındaki düşmanlar çok az olmasın, Hayro'daki gibi." Yalnız Hayro ve Performans
Müdürü lider (F2C pilotu); Bedo, GM ve Son Dakika Müdürü maiyetsiz geliyordu. Fazla Mesai'de çevrede düşman az: Hayro
bile 6–8 kişiyle giriyordu.

**Tasarım.** (1) Beş boss da lider (`boss-attacks.json` retinue girdisi; Son Dakika Müdürü `timed: false`, kendi
kilidi var). (2) Tema eşliği `kind`: Hayro zombi (kuyruk), Performans Müdürü onay + torpilli, Bedo bot, GM yalaka,
Son Dakika Müdürü takvim + dakika. (3) Giriş tabanı: yakında `escort.min` (12) düşman yoksa eksik kadar tema düşmanı
ekran dışında, boss'un ötesinde formasyon yerinde doğar ve yuvasına yürür. (4) Takviye: lider sürerken 6 sn'de bir canlı
maiyet 8'in altındaysa 4 kişi (maiyet boyu `n` 15'i aşmaz, düşman tavanı doluysa gelmez). (5) Lider varken dalga
çarpanı boss başına (`spawnMul`): Hayro ve Performans Müdürü 0 (öğle aynı), öğleden sonra üç boss 0,3. BL2 maiyet
çarpanı (can 0,4 / hasar 0,5 / lider boss 0,75) aynı. Kod: `boss-lead.ts escortTune / escortAt / refillNeed`,
`boss-lead-fx.ts escort`.

**Ölçüm** (`systems/boss-lead*` dışında oyun kodu aynı; `balance.mjs` kopyası + boss başına örnekleyici, 20 Hz adım;
orta profil Cum h1 `P=pinar,mahmut,ibo,serkan N=4 K=1 FIGHT=1 VAC=3 DMGX=2 DAY=4`, Fazla Mesai `MODE=overtime
P=pinar,mahmut N=3 K=1 FIGHT=1 DMGX=2 VAC=3`). Maiyet = boss'un arkasındaki canlı lider maiyeti; giriş medyan, boss
boyunca ortalama.

| Boss | Gün giriş önce → sonra | Gün ort. önce → sonra | FM giriş önce → sonra | FM ort. önce → sonra |
| --- | --- | --- | --- | --- |
| 12:00 Hayro (referans, + 9 kuyruk halkası) | 15 → 15 | 9,0 → 9,7 | 8 → 12 | 5,5 → 9,5 |
| 13:20 Performans Müdürü | 15 → 15 | 9,2 → 11,1 | 8 → 12 | 5,2 → 9,1 |
| 14:40 Bedo | 0 → 15 | 0 → 10,4 | 0 → 12 | 0 → 6,3 |
| 16:00 GM (FM: Yönetim Kurulu dahil) | 0 → 15 | 0 → 10,3 | 0 → 12 | 0 → 3,7 |
| 17:55 Son Dakika Müdürü | 0 → 15 | 0 → 10,7 | 0 → 12 | 0 → 7,4 |

Önce Bedo/GM/Son Dakika girişten 5 sn sonra 90 px içinde 3–4 düşman; sonra 11–14. Boss ömrü (orta, medyan sn) Bedo
59 → 46, GM 47 → 33, Son Dakika 18 → 16 (maiyet mermiyi kalkanlamıyor, lider boss hasarı × 0,75). Fazla Mesai 24:00
0/6 → 2/6 (N küçük), Yönetim Kurulu saati 241 sn (önce o saate kimse varmadı).

**Kapı** (`npm run balance:gate`, hızlı kip, 144 koşu; main `origin/main` aynı makinede):

| Ayar | KIRMIZI | Not |
| --- | --- | --- |
| main | 6 | gapNoonMin × 3, floorPm × 2 (Pzt orta %30, Pzt güçlü %27), gapPmMed Cum h1 güçlü |
| beş lider, dalga 0 | 6 | yeni: güçlü sv 15 × 3 (dalgasız süre uzadı, terfi azaldı) |
| genel dalga 0,5 | 4 | yeni: gapNoonMin Cum h1 orta 6,4 (Hayro'da da dalga) |
| öğleden sonra 0,5 | 5 | yeni: floorPm Cum h3 güçlü %24 |
| **öğleden sonra 0,3 (son)** | **4** | gapNoonMin × 3 (main ile aynı değer), floorPm Pzt orta %23 (main %30) |

Son ayarda yeni kırmızı yok; kalan dördü main'de de kırmızı ve değerleri aynı ya da daha iyi. Cuma h3 `bossPmMed`
orta 27,9 → 27,2, güçlü 22,7 → 22,7 (kötüleşmedi); sv güçlü 17/18/16 → 16/16/17 (UYARI, bant 18–30). Nesne bütçesi:
maiyet en çok 15 canlı, takviye düşman tavanına (`enCap` 260, FM 190) takılır.

**Kabul (Engineer/QA):** her boss girişinden 5 sn sonra arkasında ≥ 12 maiyet; maiyet 8'in altına inince 6 sn içinde
takviye ekran dışından gelir; `?bosslead=0` eski davranış (lider yok). Birim: `boss-lead.test.ts`, `boss-lead-attack.test.ts`.

## 11. Kapı neden kırmızıydı (G1, 2026-12-04, Bedo)

**Soru:** `npm run balance:gate` main'de bayraktan bağımsız kırmızı (BL2 ölçümünde fark edildi). Kapı `check`'e girmediği
için kimse görmedi. Hangi satır, ne zamandan beri, bant mı eskidi yoksa denge mi kaydı?

**Ölçüm** (kendi worktree'si, `vite preview` derlenmiş sürüm, Phaser 4.2.1; S0=1, 4 persona):

- Hızlı: `npm run balance:gate` → 18 satır, 144 koşu, 2 dk 15 sn. **KIRMIZI 11** (7 satır, 3 ölçü).
- Tam: `node game/tools/balance-gate.mjs --full` → 600 koşu, 8 dk 34 sn. KIRMIZI 26 (bant tabanı için N=32/satır).
- Tarihçe: aynı hızlı kapı eski commit'lerde (`bd75b5a`, `9128ac5`, `d28fd7d`; Phaser 3.90 ayrı `node_modules`),
  yalnız güçlü satırları (48 koşu, ~30 sn).

**Ne zamandan beri:** kapı bu bantlarla hiç yeşil olmadı. Bantlar Faz A ayar turunda (`bd75b5a`) kondu; o commit'te
de 14 KIRMIZI vardı (o zaman boss öğleden sonra fazla **kısa**, `floorPm` yüksek). Faz D2 (`d28fd7d`, silah yuvası
6 → 4, kit havuzu) boss süresini ikiye katladı ve kırmızıyı öğleden sonradan 12:00'ye taşıdı. FS3/FS4/FS5, BL2/BL3 ve
Phaser 4 geçişi boss süresini değiştirmedi (güçlü satırları `d28fd7d` ile main aynı, gürültü içinde).

| Güçlü, hızlı kapı (N=8) | `bd75b5a` | `9128ac5` | `d28fd7d` (D2) | main | main N=32 |
| --- | --- | --- | --- | --- | --- |
| kısa Pzt h1 · boss 12:00 / ös (sn) | 13,4 / 12,7 | 15,3 / 11,9 | 29,1 / 23,5 | 25,3 / 23,0 | 25,3 / 21,9 |
| kısa Cum h3 · boss 12:00 / ös | 21,6 / 22,0 | 25,7 / 16,2 | 32,2 / 31,5 | 25,4 / 32,2 | 25,6 / 30,0 |
| tam Pzt h1 · boss 12:00 / ös | 18,6 / 13,2 | 15,6 / 14,8 | 28,9 / 27,6 | 29,9 / 29,1 | 27,2 / 26,8 |
| tam Cum h3 · boss 12:00 / ös | 24,4 / 25,7 | 24,3 / 25,0 | 40,3 / 43,0 | 34,7 / 46,3 | 29,3 / 39,1 |

**Kırmızılar ve kararlar** (hızlı kapı main; "sonra" = aynı ölçüm yeni bantlarla ve yeniden koşu):

| Satır · ölçü | Değer (N=8) | N=32 | Bant önce → sonra | Karar |
| --- | --- | --- | --- | --- |
| kısa Pzt h1 güçlü · bossNoonMed | 25,3 | 25,3 | 10–22 → 12–30 | (a) bant eskimiş |
| kısa Cum h3 güçlü · bossNoonMed | 25,4 | 25,6 | 10–22 → 15–35 (cum3) | (a) |
| tam Pzt h1 güçlü · bossNoonMed | 29,9 | 27,2 | 12–25 → 15–32 | (a) |
| tam Cum h1 güçlü · bossNoonMed | 30,0 | 27,0 | 12–25 → 15–32 | (a) |
| tam Cum h3 güçlü · bossNoonMed | 34,7 | 29,3 | 12–25 → 18–40 (cum3) | (a) |
| tam Cum h3 orta · bossNoonMed | 47,3 | 36,7 | 15–35 → 20–50 (cum3) | (a) |
| tam Cum h3 orta · bossPmMed | 62,4 | 47,9 | 22–50 → 25–65 (cum3) | (a) gün bandı |
| tam Cum h3 güçlü · bossPmMed | 46,3 | 39,1 | 18–35 → 18–48 (cum3) | (a) gün bandı |
| kısa Pzt h1 güçlü · floorPm | %12 | %13 | ≤ %10 → ≤ %20 | (a) |
| kısa Cum h1 güçlü · floorPm | %15 | %14 | ≤ %10 → ≤ %20 | (a) |
| tam Pzt h1 orta · floorPm | %13 | %9 | ≤ %10 → ≤ %15 | (a) |

**Gerekçe.**
- **Boss süresi (a):** Faz D2 silah yuvasını 6 → 4'e indirip imza silahını derinleştirdi; 12:00'de kurgu daha ince,
  boss güçlüde 13–18 sn'den 25–29 sn'ye çıktı. Bu, Faz A'nın kendi niyeti ("boss'lar çok kolay", ös boss 14 sn) ile
  aynı yönde: öğleden sonra boss'u D2'den önce bandın **altındaydı** (12–15 sn), şimdi bantta. Kazanma bantları (FS4/FS5)
  bu boss süreleriyle kalibre edildi; boss'u kısaltmak FS5'i (tam 50–69, kısa 51–59) bozar. Bandı ölçüme çektim.
- **Gün bandı (a):** boss canı 3. hafta Cuma'da Pzt h1'in ×1,71'i (hafta 1,26 × gün 1,36, §5d) ama bant tekti. Bant
  yalnız `cum3` için açıldı (Cum h1 tolerans içinde). Kapı gün anahtarını zaten destekliyor (`rangeOf`).
- **Taban (a):** `floorPm` %10 Faz A ayar turunda puan çarpanı bilerek 6 → 7,5'e çıktığından beri tutmadı (`bd75b5a`'da
  %13–22). Terfi aralığı medyanı bantta (ös 19–31 sn), en kısa 12 sn taban; taban terfilerin 5'te 4'ünden fazlasına
  dokunmuyor. Gerçek kol (`pace.quick.xp` öğleden sonra) kazanma bantlarını oynatır; T23 playtest kaydı "bekleme
  hissediliyor" derse açılır.
- **(b) gerçek kayma yok:** veri değişmedi. Tek denge kuşkusu tasarım niyeti: güçlüde 12:00 boss'u (25 sn) öğleden
  sonrakiyle (22–30 sn) aynı uzunlukta; "öğleden sonraki boss belirgin güçlü" kuralı süre açısından tutmuyor (tehdit
  açısından tutuyor: ös alınan hasar %55–90). Cenk'e soru (§9 madde 9).

**Sonra:** hızlı kapı (origin/main F2 birleşmiş, yeni koşu) **YEŞİL · 0 KIRMIZI · 33 UYARI**, 144 koşu, 2 dk 05 sn.
Aynı build'de kapı belirlenimci: F2 birleşmesinden önce ve sonra satır değerleri birebir aynı (gürültü tohumdan, koşudan değil). Aynı bantlar
`bd75b5a` verisinde 7 KIRMIZI verir (ös boss fazla kısa): bantlar eski kolay hali hâlâ yakalıyor.

**`--full`'da kalan 16 KIRMIZI (bu işin dışı, bilinen):** persona yayılımı `spread` 9 satır (§5c, §8 (1) kadro ve
`wd.json` normalizasyonu); tam Cum h3 `hurtPm` orta %92 / güçlü %77 (3. hafta Cuma tam mesai boss hasarı; kazanma
orta %25, bandın alt sınırı: sıradaki kol `week.bossDmg.per` tam mesaide, FS5'le birlikte ölçülmeli); Fazla Mesai
`gapOtMin` 1,7–2,1 sn (saat sonu paketi, §5c); kısa Cum h3 orta `bossPmKill` %41 ve `ultiFill` 115 sn; kısa Pzt h1
zayıf kazanma %25 (bant 30–60; zayıf bot vekili, T23).

**Öneri: kapı `check`'e girsin mi?** Hayır, olduğu gibi değil: hızlı kapı 2,5 dk ve N=8'de boss süresi ±%30 oynar;
`check` kırmızısı herkesi durdurur. Öneri iki katman:
1. **Gece (ya da haftalık) tam kapı:** `balance:gate --full` (~9 dk) zamanlanmış iş olarak main'de koşar, raporu
   `docs/generated/`'e yazar, KIRMIZI sayısı bir önceki geceden artarsa Producer/Designer'a satır. `check`'e girmez.
2. **`check` içinde hafif nöbetçi (isteğe bağlı):** yalnız `hard` ölçüler, yalnız kısa mesai Pzt h1 orta + güçlü
   (2 satır × 8 koşu, ~30 sn), KIRMIZI yalnız tolerans × 2 dışında. Amaç gürültüyü değil "kapı unutuldu" durumunu
   yakalamak (bugünkü gibi kapı bantları konduğundan beri fark edilmeden kırmızı). Kurulum Engineer'ın (`balance-gate.mjs --sentinel`), eşik benim.

**G2 (2026-12-04, İbrahim): nöbetçi kuruldu, check'te.** CEO kararıyla 2. madde uygulandı: `npm run balance:sentinel`
check zincirinde `game:build`'den sonra, 16 koşu, ~20 sn (yükte ~30 sn). Satırlar ve tolerans × 2 bu öneriden;
ölçü listesi `hard` eksi `floorPm` (8 koşuda tohum çiftine göre %9–25 oynuyor, × 2 eşiğe 1 puan; ölçüm ve tablo §7).
Bugün YEŞİL, UYARI 1. 1. madde (gece tam kapı) açık: zamanlanmış iş Producer/Release kararı.

## 12. Açılış seyreği ve ilk halka (H3, 2026-12-08, Bedo)

Cenk: "ilk mesai başlangıçta hiç düşman gözükmüyor tek tük gözüksün en azından yakın olmasada ayrıca ilk gelen halka
düşmanda biraz geniş olsun zaman versin bana".

**Kök neden:** dalga düşmanı her zaman ekran DIŞINDA doğar (`spawnDist`: telefonda dikeyde kenardan ~57, yanda ~234
birim dışarıda), zombi ~17 birim/sn. İlk doğuş 0,6 sn'de ama görünür alana girmesi 4–9 sn. Sabah Toplantısı halkası
(`events.json` t 30, 8 zombi) R 85: telefonda (görüş 268×583) temas ~3,8 sn.

**Değişiklik:** (1) `balance.json enemy.opening` { n 4, at 0,3, gap 0,4, inset 22, vy 0,6, spd 0,7 }: mesai başında
dalgadan ayrı 4 zombi görüş kutusunun İÇİNDE, kenara yakın (yanda kenardan 22 birim içeride, dikeyde yarı yüksekliğin
%60'ı: HUD şeridinin altı), eşit aralıklı açılarla 0,3–1,5 sn'de belirir, %70 hızla yürür. Oyuncuya en yakın ~112
birim (~9 sn yürüme). Eğitim ve Fazla Mesai hariç. Kod: `spawn-ring.ts openDist` (saf, Vitest), `GameScene.spawnOpen`.
(2) Sabah Toplantısı halkası R 85 → 110 (+%29; telefonda yine görüş içinde: yarı genişlik 134). Sonraki Yalaka
Halkaları (90, 85) değişmedi: onlar kasıtlı sıkıştırma.

**Ölçüm** (headless, `?test`, sessiz, tohum 42, 402×874 @2x, manual adım 1/60, bot hareketsiz):

| | önce | sonra |
| --- | --- | --- |
| İlk düşmanın görünür alana girişi (gerçek sn) | Pınar/Mahmut kısa 7,8 · İbrahim tam 9,2 · Serkan tam 3,9 | hepsi 0,3 |
| İlk 5 sn'de görünür düşman (en çok) | 0–1 | 3–4 |
| İlk halka yarıçapı | 85 | 110 |
| İlk halkanın temasa ulaşması (ölçülen, Pınar kısa / Serkan tam) | 3,8 / 4,6 sn | 5,6 / temas yok (silah eritti) |

**Denge** (`npm run balance:gate`, hızlı kip, 144 koşu, aynı makinede önce = origin/main `b60d264`, sonra = bu dal):
ikisi de **YEŞİL, 0 KIRMIZI** (UYARI 28 → 33, satırlar tohum gürültüsüyle yer değiştiriyor). 18 satırın kazanma
ortalaması %52,9 → %54,3; sabah terfi aralığı medyanı satır başına ±1 sn. N=8'de kazanma %12,5 adımla oynar; tek satır
oynamaları (kısa Pzt h1 zayıf %63 → %25, tam Cum h3 zayıf %12 → %38) iki yöne de gidiyor, sistematik kayma yok.
Nöbetçi (check) yeşil.

**Kabul (Engineer/QA):** mesai başında 2 sn içinde ekranda en az 2 düşman; ilk 5 sn'de hiçbir düşman oyuncuya 100
birimden yakın doğmaz; Sabah Toplantısı halkası telefonda tamamen görüş içinde ve temas ≥ 5 sn.

## 13. 12:00 boss kısa kanca (K12, 2026-12-09, Bedo)

**Karar (Cenk, §9/9):** 12:00 boss'u (Hayro Şef) günün ortasında kısa bir tat/tanıtım vuruşu; öğleden sonra boss'u
asıl karşılaşma, değişmez. Karakter tam kalır: giriş kartı + slow-mo, söz, imza saldırıları (tepsi yelpazesi, kepçe;
can %50 altında porsiyon), tepsili sıra. Tehlike, süre kısaldığı için kendiliğinden azalır.

**Hedef (gerekçe):** orta oyuncuda 10–15 sn, güçlüde 8–12 sn. Alt sınırı giriş kalkanı koyar (`boss.gate` 6 sn,
can %50'nin altı ×0,1): kalkan + 1–2 imza saldırısı görülsün diye kanca 6 sn'den kısa olmamalı; üst sınır öğleden sonra
boss'unun (orta 25–35 sn) yarısından az olmalı ki iki karşılaşma süre olarak ayrışsın.

**Kök bulgu:** eski 12:00 TTK'nın ~%75'i yaklaşmaydı, can değil. Boss ekran dışı halkada doğuyor (`spawnDist`), Hayro
yavaş (17); ilk vuruş doğuştan 14–22 sn sonra (orta, kısa Pzt h1, bot izi). Can × 0,4 TTK'yı 27 → 23 sn, × 0,1 bile
yalnız ~20 sn'ye indirdi. Bu yüzden asıl kol giriş yeri:

- `balance.json boss.enter.kuyruk` { inset 30, vy 0,55 }: Hayro görüş kutusunun İÇİNDE, kenara yakın doğar (açılış
  seyreğiyle aynı ölçü, `openDist`). Giriş görünür olur (boss her zaman fark edilir kuralına da yarar). Fazla Mesai hariç.
- `balance.json boss.hpW.kuyruk` 0,8: boss canı tür ağırlığı; tepsili sıranın canı da aynı oranla (sıra ölçekli kalsın).
  Fazla Mesai hariç. Öğleden sonra boss'larının ağırlığı yok (1).
- Kod (küçük): `balance.ts bossHpW`, `GameScene.spawn` (hm), `GameScene.spawnRing(type, near?)`, `bosses.ts spawnBoss`
  ve sıra canı. Birim testi `balance.test.ts` (K12).

**Ödül:** zarf (bir terfi) kalır. Terfi ödülün en küçük birimi; günde bir 12:00 boss'u olduğundan terfi sayısı değişmez
(öğle terfi aralığı medyanı satır başına ±1 sn). Kısa kancanın ödülü "kısa sürede bir terfi": öğle ortasında tempo
vuruşu, ekonomi kayması değil.

**Ölçüm** (`npm run balance:gate`, hızlı kip, 144 koşu, N=2 × 4 persona; önce = origin/main `3e08c04`):

| Satır | 12:00 TTK medyan / min önce | sonra | ös boss medyan önce → sonra | kazanma önce → sonra |
| --- | --- | --- | --- | --- |
| kısa Pzt h1 orta | 27,4 / 19,3 | 11,8 / 7,0 | 24,1 → 26,8 | %88 → %88 |
| kısa Pzt h1 güçlü | 24,0 / 20,5 | 10,2 / 7,0 | 25,8 → 24,5 | %88 → %63 |
| kısa Cum h1 orta | 29,5 / 23,3 | 12,6 / 9,1 | 34,4 → 33,8 | %63 → %50 |
| kısa Cum h1 güçlü | 26,3 / 22,7 | 11,3 / 7,6 | 23,9 → 25,9 | %63 → %75 |
| kısa Cum h3 orta | 34,1 / 25,4 | 16,7 / 8,1 | 44,1 → 29,8 | %63 → %38 |
| kısa Cum h3 güçlü | 27,4 / 21,5 | 12,4 / 10,8 | 28,5 → 27,0 | %63 → %38 |
| tam Pzt h1 orta | 31,1 / 22,6 | 13,7 / 11,6 | 33,9 → 35,9 | %88 → %88 |
| tam Pzt h1 güçlü | 26,0 / 20,2 | 11,9 / 9,1 | 26,8 → 28,6 | %88 → %100 |
| tam Cum h1 orta | 37,1 / 28,2 | 21,1 / 11,3 | 47,3 → 43,3 | %38 → %63 |
| tam Cum h1 güçlü | 29,5 / 24,0 | 14,2 / 8,2 | 37,9 → 35,8 | %75 → %88 |
| tam Cum h3 orta | 50,1 / 28,5 | 25,3 / 11,7 | 58,9 → 60,1 | %25 → %38 |
| tam Cum h3 güçlü | 32,7 / 21,8 | 14,6 / 8,6 | 45,6 → 31,7 | %38 → %63 |

Kazanma (orta + güçlü 12 satır ortalaması) %64,6 → %65,6: kayma yok; tek satır oynamaları N=8'de %12,5 adımla iki
yöne. Zayıf satırlarda 12:00 TTK 36 → 27 sn (kısa Pzt). Öğleden sonra boss'u gürültü içinde aynı.
Kapı önce **YEŞİL · 0 KIRMIZI · UYARI 33**; sonra eski bantla **7 KIRMIZI, hepsi `bossNoonMed`** (bant bu kararla
eskidi); yeni bantla **YEŞİL · 0 KIRMIZI · UYARI 26**.

**Bant (balance.json `targets.metrics.bossNoonMed`):** orta kısa 15–35 → 8–20, tam 18–40 → 10–24, cum3 kısa 15–40 →
10–25, tam 20–50 → 12–32; güçlü kısa 12–30 → 6–16, tam 15–32 → 8–18, cum3 kısa 15–35 → 8–20, tam 18–40 → 10–22.
`bossNoonMin` (≥ 6 sn) aynı: kalkan tabanı. Ara deneme: can × 0,5 + görüş içi giriş güçlüde 7,9 sn (kalkana yapışık,
kanca fazla kısa) → 0,8.

**Kabul (Engineer/QA):** 12:00'de Hayro giriş kartı ve slow-mo'yla görüş içinde, kenara yakın belirir (oyuncuya kepçe
menzilinden uzak); ilk tepsi yelpazesi ve kepçe kanca bitmeden görülebilir; öğleden sonra boss'ları eskisi gibi ekran
dışından gelir; Fazla Mesai Hayro'su değişmez. Telefon hissi (T23): Cenk 12:00'ü "kısa ama Hayro'yu tanıdım" der mi.

## 14. Son Dakika Müdürü ikinci saldırı (F2D, 2026-12-09, Bedo)

**Ne:** `boss-attacks.json bosses.m55[id=rush]` ("son dakika işi": zone, r 24, ry 0,7, dmg 8, tele 900 ms, cd 7,
t0 6) `v2` bayrağından çıkarıldı; global `v2` kapalı kalır (ADR 0018 §7b). Böylece "her boss ≥ 2 saldırı" m55'te de
canlıda sağlanır (önce yalnız `invites` çağırma; m55 oyuncuya kendisi hiç hasar vermiyordu). Sayılar değişmedi.

**Ölçüm** (`npm run balance:gate -- --full`, birer kez, 600 koşu, N=8 × 4 persona; önce = origin/main `9a23f04`,
sonra = aynı + rush açık). m55 sütunları kapı raporu JSON'undan (`ttk` tür = m55, `src.m55` × maxHp, `hr[17].hurt`):

| Satır | kazanma önce → sonra | m55 TTK medyan önce → sonra | m55 hasar HP/koşu | 17:00 hasarındaki pay |
| --- | --- | --- | --- | --- |
| kısa Pzt h1 orta | %97 → %97 | 16,6 → 16,8 | 0 → 5,1 | %6 |
| kısa Pzt h1 güçlü | %91 → %88 | 15,1 → 15,1 | 0 → 5,3 | %7 |
| kısa Cum h1 orta | %53 → %53 | 20,5 → 20,5 | 0 → 4,6 | %4 |
| kısa Cum h1 güçlü | %81 → %78 | 16,0 → 15,5 | 0 → 4,9 | %4 |
| kısa Cum h3 orta | %34 → %34 | 23,8 → 23,8 | 0 → 3,1 | %3 |
| kısa Cum h3 güçlü | %44 → %41 | 18,2 → 20,1 | 0 → 4,3 | %4 |
| tam Pzt h1 orta | %94 → %94 | 19,1 → 19,1 | 0 → 4,6 | %6 |
| tam Pzt h1 güçlü | %100 → %100 | 16,3 → 16,2 | 0 → 5,1 | %8 |
| tam Cum h1 orta | %59 → %56 | 24,4 → 17,5 | 0 → 3,8 | %3 |
| tam Cum h1 güçlü | %72 → %72 | 19,3 → 19,3 | 0 → 6,2 | %6 |
| tam Cum h3 orta | %47 → %44 | 26,2 → 26,2 | 0 → 3,5 | %3 |
| tam Cum h3 güçlü | %66 → %63 | 18,7 → 19,2 | 0 → 6,0 | %5 |

Zayıf satırlar m55'e nadiren varır (0–3 karşılaşma); rush hasarı 0–2,8 HP. Kazanma farkları 0 ya da −1 koşu
(N=32'de ±%16 gürültü içinde). m55 ölü/kaldı sayıları aynı (ör. kısa Cum h3 güçlü 9/11 → 8/12).

**Kapı:** önce KIRMIZI 20 · UYARI 9, sonra KIRMIZI 19 · UYARI 10. Kırmızıların hepsi main'de de var (zayıf satır
kazanma/spread, Fazla Mesai `gapOtMin`, Cum h3 `hurtPm`/`bossPmKill`); m55 kaynaklı yeni kırmızı yok. Tek yön
değiştiren satır `tam Cum h3 güçlü hurtPm` %68 → %74 (UYARI → KIRMIZI); rush bu satırda 17:00 saatine ~6 HP ekler,
öğleden sonra 3 saat ortalamasına etkisi ≈ +1,7 puan, geri kalanı tohum gürültüsü (aynı satırın spread kırmızısı
kalktı). `bossPmMed` satır başına ±0,9 sn.

**Telegraph payı (ADR 0018 §7b, ≤ %40):** rush'ın hasarı 17:00 saatinde alınan toplam hasarın %3–8'i. Rush tek vuruş,
900 ms dolan elips; kaçılabilirlik doğrulayıcıda (`validateAttacks`) yeşil.

**Karar:** açıldı, sayı ayarı gerekmedi. Kabul (QA): 17:55'te m55 3 davet çağırır, ~6 sn sonra oyuncunun yerinde turuncu
(`#ff9f43`) elips 0,9 sn dolar, içinde kalan 8 × çarpan hasar alır, dışarı çıkan almaz; 7 sn'den sık değil.
Birim testi: `boss-attacks.test.ts` "m55 rush canlıda".

### 14.1 Uyarı tabanı Kısa/Tam'a göre değişsin mi? (ADR 0018 açık soru 4) — öneri, karar CEO'da

**Öneri: tek taban 500 ms kalsın (`boss-attacks.json rules.teleMin`), tempoya bağlanmasın.**

- Kısa/Tam mesai oyun saatini sıkıştırır, simülasyonu değil: iki tempoda da boss, mermi ve oyuncu aynı gerçek hızla
  hareket eder (`PACE` yalnız saat ölçeği ve ritim sayıları). Oyuncunun tepki süresi tempo seçiminden bağımsızdır;
  bu yüzden uyarı süresinin gerekçesi (insan tepkisi + kaçış mesafesi) iki tempoda aynı.
- Kaçılabilirlik ölçütü (`spd × tele ≥ kaçış mesafesi`) zaten gerçek ms üzerinden; tempo ayrımı bu ölçüyü ikiye böler,
  doğrulayıcı ve bot kapısı iki tabanı ayrı ayrı korumak zorunda kalır (bakım maliyeti, kazanç yok).
- Zorluk farkı tempoda başka kollarla veriliyor (boss canı, rampa, saat başı yoğunluk; §10.1). Uyarıyı da tempoya
  bağlamak iki kolu karıştırır ve ölçümü bulandırır.
- Vizyondaki 0,6 / 0,7 sn değerleri tabanın üstünde zaten karşılanıyor: bugün en kısa saldırı uyarısı 600 ms, taban
  yalnız alt güvence.
- Erişilebilirlik ayrı soru: gerekiyorsa tempo yerine ayar olarak bir uyarı çarpanı (ör. ×1,0 / ×1,3, yalnız uzatır)
  önerilir; bu yeni mekanik (UX + Engineer) ve ayrı ölçüm ister, bu işe girmez.

Ölçüt (kabul edilirse): `rules.teleMin` tek sayı kalır; ADR 0018 açık soru 4 "tek taban, tempo bağımsız" diye kapanır.

## 15. Faz 2 kapanış kapısı (F2E, 2026-12-09, Bedo)

Taban `origin/main` `03a24fd`, `npm run balance:gate -- --full` (600 koşu, aynı tohumlar; boss lider bayrağı kapalı).
Önce F2D ölçümü (KIRMIZI 19 · UYARI 10), sonra iki tur. Faz 2 kabulü (yol haritası kural 6): orta Cum h1 kısa %50–60,
tam %45–70 → **kısa %56, tam %56** (tuttu).

**Sınıflandırma.** (a) gerçek denge · (b) eskimiş bant/ölçü · (c) gürültü.

| Kırmızı (önce) | Sayı | Sınıf | Gerekçe | Sonuç |
| --- | --- | --- | --- | --- |
| `spread` satır başı | 10 | (b)+(c), içinde (a) | N=8/persona: oran 12,5 puan adımlı, ±%17; eşit güçte 4 personanın beklenen farkı ~%35, bant %15/25 ölçülemez. Persona eşitliği kararı FS3–FS5 (orta Cum h1, N=128). Havuzda (profilin 6 satırı, N=48) gerçek sinyal: zayıf İbrahim %8 / Mahmut %40, orta Mahmut %77 / İbrahim %54 | ölçü profil havuzuna taşındı (≤ %25, gürültü payı ±%15); (a) için İbrahim can 78 → 84, Mahmut `reviveHp` 0,6 → 0,35. Havuz farkı zayıf 32 → 25, orta 23 → 13, güçlü 4 → 10 (OK) |
| `gapOtMin` Fazla Mesai | 2 | (b) | en kısa aralığı saat sonu nefes kartının garanti terfisi veriyordu (tasarım, overtime-mode §3; seviye artmayan ekran). Bant 15, ana gün öğleden sonra bandı 15 → 12 tabana çekilirken güncellenmemişti; 19:00'da sv 7–9 için `promo.gap` tabanı 6–9 sn | ölçü yalnız puan terfisi (`playtest-metrics.ts`), bant ≥ 6. Değer 7,8 / 6,5 sn (OK); medyan 27 / 25 sn değişmedi |
| `ultiFill` kısa | 2 | (a) | kısa mesai medyanı 76–113 sn (hedef 45–90), tam 59–63 sn | `pace.quick.ultiFill` 1 → 1,15: kısa orta/güçlü 58–67 sn |
| `bossPmKill` kısa Cum h3 | 2 | (a) | 3. hafta Cuma boss canı ×1,71; öğleden sonra boss'ların yarıdan çoğu kaldı/çekildi; güçlüde kazanma ve alınan hasar da dışarıda | `week.boss.per` 0,13 → 0,08 (×1,58): orta %39 → %45 (UYARI), güçlü %54 → %55 (KIRMIZI kalır) |
| `hurtPm` Cum h3 | 3 | (a) tam mesai geneli | kısa güçlü %62 → %55 (UYARI), tam güçlü %74 → %68 (UYARI), tam orta %81 → %81 (KIRMIZI kalır; tam Cum h1 orta da %71 UYARI) | denendi, geri alındı: `week.bossDmg.per` 0,06 → 0,03 hurtPm'i oynatmadı (tam orta %81 → %84, gürültü), ölçülmüş etkisi olmayan değişiklik girmedi |

Tur 1 (ulti ×1,15, `week.bossDmg.per` 0,03, İbrahim 84, ölçüler): KIRMIZI 7 · UYARI 7. Tur 2 (`week.bossDmg` geri,
`week.boss.per` 0,08, Mahmut `reviveHp` 0,35): **KIRMIZI 3 · UYARI 6**.

**Kalan 3 KIRMIZI.**
1. **kısa Cum h3 güçlü kazanma %38 (bant 45–80):** (c) ağırlıklı. N=32'de ±%16; aynı satırda orta %47, güçlü havuzu
   %79. Bant gevşetilmedi; sonraki gece kapısında tekrar ederse (a).
2. **kısa Cum h3 güçlü `bossPmKill` %55 (≥ 70):** (a). Boss sayısı ~100/satır, gürültü değil. Canı daha fazla
   indirmek Cenk'in "boss'lar çok kolay" geri bildirimine karşı (güçlü ös boss medyanı 31,5 sn). Sıradaki kol
   `boss.leave.next` (3. haftada 2 → 3) ya da 3. hafta Cuma için ayrı bant (G1 `bossPmMed` cum3 emsali): karar CEO'da.
3. **tam Cum h3 orta `hurtPm` %81 (≤ 70; kırmızı sınırı 80,5):** (a), tam mesai geneli (§5c: iki kat gerçek süre
   temas). Kazanma %44 bantta (25–70). Sıradaki kol `enemy.touchT.full` 350 → 400, tam kazanma bantlarıyla birlikte
   ölçülür.

**Kabul (Engineer/QA):** `npm run balance:gate -- --full` raporunda "Persona yayılımı (profil havuzu)" bölümü 3 satır;
satır tablolarında `spread` yok. `playtest-metrics.test.ts` "saat sonu paketini saymaz" yeşil.

### 15.1 F2F kapı kapanışı (2026-12-09, Bedo)

Taban `origin/main` `ed6c2a5`, tek `npm run balance:gate -- --full` (600 koşu, aynı tohumlar). CEO kararları: güçlü
`bossPmKill` için boss canı inmez, `boss.leave.next` yalnız 3. haftada 2 → 3; tam orta `hurtPm` için
`enemy.touchT.full` 350 → 400 denenir; ayrı gevşek bant yok.

**Uygulama.** `boss.leave.next` tüm haftalarda ortaktı; 3. haftaya sınırlamak için `boss.leave.wk` (`from` 3, `next` 3)
eklendi: `weekScale(w).leaveNext` (not haftası, `gradeWeek` sonrası) → `bossLeaves(…, next)`. 1–2. hafta değişmedi
(2. hafta Cuma boss akışı ve Pzt/Cum h1 satırları aynı kalır).

| Ölçü (satır) | F2E | F2F | Sonuç |
| --- | --- | --- | --- |
| kısa Cum h3 güçlü `bossPmKill` (≥ 70) | %55 KIRMIZI | %60 UYARI | `leave.wk` kalır (orta %45 → %46) |
| tam Cum h3 orta `hurtPm` (≤ 70) | %81 KIRMIZI | %81 KIRMIZI | `touchT.full` 400 oynatmadı (tam güçlü %68 → %68, tam Cum h1 orta %71 → %70): **geri alındı** |
| kısa Cum h3 güçlü kazanma (45–80) | %38 KIRMIZI | %41 UYARI | (c) gürültü tuttu, bant altında kalır (N=32, ±%16) |

Tam kazanma bantları (touchT 400 açıkken): tam Cum h1 orta %63 (45–70), tam Cum h3 orta %38 (25–70), güçlü %69
(40–85), hepsi bantta. Sonuç: **KIRMIZI 1 · UYARI 8** (önce 3 · 6).

**Kalan KIRMIZI: tam Cum h3 orta `hurtPm` %81.** `touchT.full` ±%14 (oyun sonu temas çarpanı −%7) ölçüyü
oynatmadıysa (F2E'de `week.bossDmg.per` de oynatmadı) öğleden sonra hasarının kaynağı sıradan temas da boss vuruşu
da tek başına değil; bir sonraki adım ölçüyü kaynağa ayırmak (temas / boss / mermi payı, `playtest-metrics.ts`,
Engineer) ve sonra kolu seçmek. Kör sayı denemesi durduruldu.

**Kabul (Engineer/QA):** `balance.test.ts` "sıradaki toplantı": `bossLeaveNext(1|2)` 2, `bossLeaveNext(3)` 3, 3. haftada
iki yeni boss gelince eski boss kalır; `weekScale(w).leaveNext` 3. haftadan 3.


### 15.2 F2H tam mesai 3. hafta boss hasarı (2026-12-09, Bedo)

Taban `origin/main` `ff5a536`. F2G dökümü (tam Cum h3 orta `hurtPm` %81): mermi %70 (`gm:mail` %26, `can:grades` %18,
`bedo:ring` %14, `bedo:prompts` %11), `can:band` %21, temas %1. CEO kararı: kol boss saldırı hasarı, temas değil; boss
canı ve telegraph süreleri değişmez; kısa mesai ve 1–2. hafta oynamasın.

**Uygulama.** Veride tempo × hafta kolu yoktu (`week.bossDmg` iki tempoda ortak, `pace.full.bossDmg` tüm haftalarda).
`pace.<tempo>.bossDmgWk` (`from`, `mul`) eklendi; yalnız `pace.full`: `{ from: 3, mul: 0.8 }`. `bossDmgMul(tür, quick,
wsBossDmg, week)` çarpar; `week` = `weekScale(w).week` (not haftası, `gradeWeek` sonrası). Tüm boss saldırıları ve boss
teması (saldırı başına ayar yerine tek çarpan: dört saldırı birlikte payın %91'i).

Satır süzgeci (`GATE_ROWS="tam Cum h3" node game/tools/balance-gate.mjs --full`, N=8 × 4 persona):

| `mul` | orta `hurtPm` (≤ 70) | orta kazanma (25–70) | zayıf kazanma (3–20) | güçlü kazanma (40–85) | Kapı |
| --- | --- | --- | --- | --- | --- |
| 1 (önce) | %81 KIRMIZI | %44 | %16 | %69 | KIRMIZI |
| 0,8 | %74 UYARI | %59 | %22 UYARI | %72 | YEŞİL |
| 0,75 | %67 | %69 | %25 KIRMIZI | %78 | KIRMIZI 2 (zayıf havuz farkı da) |
| 0,7 | %64 | %72 UYARI | %22 UYARI | %81 | KIRMIZI 1 (güçlü havuz farkı) |

Ödünleşim yapısal: boss hasarını indirmek orta `hurtPm`'i düşürürken zayıfın 3. hafta kazanmasını bandın üstüne iter
(zayıf `hurtPm` %108–114, ölür ama kazananı çoğalır). 0,8 kırmızısız tek nokta; orta `hurtPm` UYARI'da kalır.

Tam kapı (`npm run balance:gate -- --full`, 600 koşu): **KIRMIZI 0 · UYARI 9** (önce 1 · 8). Kısa mesai ve tam h1
satırlarına çarpan girmez (`week` ≥ 3, yalnız `pace.full`); farkları tohum gürültüsü. Tam kazanma: Cum h1 orta %56 (45–70), Cum h3 orta %59 (25–70), güçlü %72 (40–85).

**Açık:** tam Cum h3 orta `hurtPm` %74 ve zayıf kazanma %22 UYARI. Daha aşağısı zayıf profilin bandını bozar; ayrıntı
kolu (yalnız `gm:mail`/`can:grades` mermi hasarı, zayıfı daha az etkileyen kaçınılabilir saldırılar) sonraki tur.

**Kabul (Engineer/QA):** `balance.test.ts` "bossDmgMul: tempo-hafta çarpanı": tam mesai 1–2. hafta çarpan yok, 3+ ×`mul`,
kısa mesai hiç; `weekScale(w).week` = w.

## 16. Gerçek son: ilişki şartı (F4G, 2026-12-09, Bedo)

**Sorun.** Gerçek son şartı (c) "ilişki ≥ +3 olan ≥ 3 iş arkadaşı" (`hub.json trueEnd.rel/relN`) oyunda kaynaksızdı:
iş arkadaşı ilişkisini yazan tek yol ziyaretin ilk sahnesi (`HubScene.visit` → `applyHub coworker`), takvimde `d` yoktu.
Hediye, çay ve seçim yalnız eksenleri (Murat, Müdürler, Bedo) değiştirir; iş arkadaşına başka kaynak yok.

**Kaynak (yalnız veri, `hub.json visitors[].d`).** İlk sahne `once` (kayıt boyunca bir kez, `lines.seen` turla
sıfırlanmaz), yani her iş arkadaşı en fazla bir kez `d` verir. Tek dokunuşla +3'e varan dört "sıcak" ziyaret, gerisi
tek başına eşiğe varmaz:

| Gün | Ziyaretçi | `d` | Gerekçe (sahne, plan belgesi) |
| --- | --- | --- | --- |
| H1 Pzt | Mahmut | +2 | yakınma; Pınar'a değil Murat'a dönük |
| H1 Sal | Timur | +2 | ipucu (`h1-sal`) zaten ödül |
| H1 Çar | Hale | **+3** | "bir dakikan var mı": dinlenmek ister |
| H1 Per | Erhan | **+3** | fazla iyi giden günü paylaşır |
| H1 Cum | Serkan | +1 | "çay defteri" yanıltması |
| H2 Pzt | Hüseyin | +2 | ipucu (`h2-pzt`) zaten ödül |
| H2 Sal | İbrahim | **+3** | kaydı ilk kez kapatmaz: güven |
| H2 Çar | Mehmet | **+3** | denetçi denetlenmiş: açılır |
| H2 Per | Nuri | +1 | iltifat kendine |

Tasarım niyeti: şart (b) pano zaten "ipucu veren"e dokunmayı ödüllendirir; (c) ayrı davranış ister, karşılıksız
dinlemek. Yalnız ipucu avcısı (Timur, Hüseyin, İbrahim) 1/3'te kalır. Kaçırılan ilk sahne 2. turda aynı gün yine gelir:
2. tur telafi turudur.

**Eşik kararı: değişmedi (3 kişi / +3).** Aday dört, şart üç: bir ziyareti kaçırmak affedilir, ikisini kaçırıp telafi
etmemek affedilmez. Eşiği 2 kişiye indirmek şartı dekor yapar (p=0,5'te %95); +2'ye indirmek yedi adayı açar, ayırt
edici olmaz.

**Hesap.** p = oyuncunun o günün ocağında ziyaretçiye dokunma olasılığı (Fesih ocakları dahil; tur başına). Bir sıcak
ziyaret iki turda en az bir kez görülür: q = 1 − (1 − p)². Şart: dördün ≥ 3'ü.

| Oyuncu | p | 1 turda (c) | 2 turda (c) | Beklenen +3 kişi |
| --- | --- | --- | --- | --- |
| En iyi (her nesneye dokunur) | 1,0 | %100 (4/3) | %100 | 4 |
| Meraklı | 0,7 | %65 | %96 | 3,6 |
| Tipik | 0,5 | %31 | %74 | 3,0 |
| Aceleci | 0,3 | %8 | %33 | 2,0 |
| En kötü (doğrudan kapıya) | 0 | %0 | %0 | 0 |

Vizyon §11.2 hedefi "2. turu bitirenlerin %40–60'ı gerçek sona": (c) tipik oyuncuda %74, (b) pano ile çarpılınca
hedef aralığa düşer (pano oranı ölçülmedi). 1 turda (c) tamamlanabilir ama (a) tur ≥ 2 kapıyı zaten tutar; 2 tur
şartı (c) için "telafi" anlamına gelir.

**Doğrulama.** `npx vitest run game/src/systems/story-arc.test.ts` ("F4G ilişki kaynağı": en iyi 1 turda 4/3 ama tur
şartı kapalı, 2. turda açık; ilk sahne iki kez saymaz; iki kaçırma + telafi tamam, telafisiz eksik; ipucu avcısı 1/3;
en kötü 0/3). p değerleri varsayım: ilk playtestte ocak telemetrisi (ziyaretçiye dokunma oranı) ile düzeltilir.

**Öneri (kod, Engineer; Cenk/CEO onayı sonra).** (1) 2. turda "yine gelen" kısa satıra +1 (`visitors[].d2`): +2'lik
üç kişi 2. turda eşiğe varır, şart gerçekten iki tura yayılır. (2) Ziyaretçi nesnesine ilk sahne görülmemişse rozet
(`badge: visitNew`); p'yi yükseltir, gerekirse eşik 4 kişiye çıkar. İkisi de yeni metin istemez.

## 17. Terfi ekonomisi kırmızıları (G2, 2026-12-11, Bedo)

Taban `origin/main` `0209b0a`, son ölçüm F6S (kapıdan doğuş) merge'ü sonrası (`0e96e2c`). Hızlı kapı (N=4 × 4
persona) gürültülü olduğu için her kol N=12 × 4 persona (432 koşu, aynı tohumlar) ile ölçüldü; komut
`balance:gate` (`targets.quick.n` geçici 12, `GATE_OUT` geçici klasör). Önce: hızlı kapı KIRMIZI 6 (F6S ile 7).

**Kök 1: `gapNoonMin` formülü ölçüyordu.** Öğle aralıklarının en kısası her satırda öğlenin en düşük seviyesindeki taban
`promo.gap` idi: sv 7 → 6,1 sn, sv 8 → 7,6 sn (`w` bayraklı, tabanda bekleyen terfi). Doğal (tabana değmeyen) en kısa
öğle aralığı 7,3 sn ve üstü. Yani ölçü "oyuncu öğlen terfi yağmuruna tutuluyor mu" sorusunu değil, güvenlik ağının
formülünü sınıyordu. Tasarım sorusu p10 ile ölçülür: 10 öğle aralığından 9'u ≥ 8 sn mi? Ölçüm: N=12 p10 9,1–10,6 sn
(F6S sonrası N=4 9,1–10,6), en kısa yine 6,1. **Karar: kapı ölçüsü `gapNoonP10` (≥ 8)**, `gapNoonMin` rapor için
hesaplanır, kapıya girmez (`playtest-metrics.ts`, `targets.hard`; nöbetçi `hard`'dan türediği için o da p10'a geçti).
Denenen oyun kolu: `promo.gap.per` 1,5 → 2 (öğlen sv 7'de 8 sn) üç `gapNoonMin` kırmızısını kapattı ama öğle puanının
bir kısmı tabanda yandığı için 15:00'te seviye düştü, öğleden sonra eşikler ucuzladı: hızlı kapıda güçlü `gapPmMed`
14,3 ve `bossPmMin` 6,5 / 6,7 **yeni kırmızı**. Geri alındı.

**Kök 2: `floorPm` grupla ilgili değil, tek tempo öğleden sonrasının yapısı.** Gruplar kapalıyken (`waves.on` 0) de
%19–32 (açıkken %19–28): G1'in "%21 → %27" farkı N=12'de gürültü. Taban bekleyen terfiler zincir hâlinde geliyor
(12 sn arayla 3–4 terfi), çoğu 14:00–16:00 arasında (15:00 saatinde %40–50): öğleden sonra gerçek sürenin yarısı boss,
boss arasında gelir eşiği 12 sn'den hızlı geçiyor ve taban tempo tavanı oluyor. Denenen kollar (hepsi `per` 2 ile, N=12,
floorPm satır aralığı): `xp.need.pow` 2,35 (%22–27) · 2,4 (%10–30) · `enemy.gemT` 400 (%12–26; ama sv −1, Cum h1 orta
12:00 boss 25 sn KIRMIZI) · `waves.forms.pack` gevşek (%21–30) · `waves.share` 0,45 (%18–33) · `waves.carry` 0,6
(%20–30). Hiçbiri bandı tutturmadı; puan geliri inince seviye de iner, eşik ucuzlar, oran aynı dengeye döner.
**Karar: bant %20 → %30** (boss arası terfilerin en çok ~1/3'ü tabanda; güvenlik ağı tempo tavanı olarak çalışıyor).
Fark yaratacak kol oyun kodu ister: taban beklerken taşan puanın bir kısmını saklamak (`xp.overflowKeep` > 0 sv'yi
kurtarır ama oranı değiştirmez) ya da boss arasına ayrı tempo; sonraki kart.

**Sonuç (hızlı kapı, F6S sonrası, aynı build ve tohumlar):** KIRMIZI 7 → 2, yeni kırmızı yok.

| Satır · ölçü | Önce | Sonra | Durum |
| --- | --- | --- | --- |
| Pzt h1 orta · öğle aralığı | en kısa 6,1 KIRMIZI | p10 9,9 | OK |
| Pzt h1 güçlü · öğle aralığı | en kısa 6,1 KIRMIZI | p10 9,7 | OK |
| Cum h1 orta · öğle aralığı | en kısa 6,5 KIRMIZI | p10 10,5 | OK |
| Cum h1 güçlü · öğle aralığı | en kısa 6,2 KIRMIZI | p10 9,1 | OK |
| Pzt h1 orta · floorPm | %32 KIRMIZI | %32 | UYARI |
| Cum h1 güçlü · floorPm | %23 UYARI | %23 | OK |
| Pzt h1 güçlü · floorPm | %35 KIRMIZI | %35 | KIRMIZI (sınır %34,5) |
| Pzt h1 güçlü · gapPmMed | 14,8 KIRMIZI | 14,8 | KIRMIZI (sınır 15,3) |

N=12 aynı durum: KIRMIZI 1 (Pzt h1 güçlü `gapPmMed` 15,3, sınırda), floorPm %18–33 (Pzt orta/güçlü UYARI).

**Kalan: Pzt h1 güçlü öğleden sonra terfi temposu.** `gapPmMed` 14,8–15,3 ve `floorPm` %33–35 aynı olgu: güçlü
profil boss arasında 12 sn tavanında terfi ediyor, tabanda yanan puan yüzünden de sv 17'de kalıyor (bant 18). İki bant
birbirine karşı: tempoyu düşüren her kol sv'yi de düşürür. Önerilen tek kol `xp.overflowKeep` (kod hazır, sayı); Cenk'in
telefonda "öğleden sonra terfi fazla mı" hissi bant kararını verir.

**Kabul (Engineer/QA):** `npm run balance:gate` raporunda öğle satırı "terfi aralığı öğle, 10. yüzdelik"; `gapNoonMin`
tabloda yok. `npx vitest run game/tools/gate-judge.test.mjs game/src/systems/playtest-metrics.test.ts` yeşil.

## 18. Kart temposu ve seviye sayacı (T6, 2026-12-12, İbrahim)

Cenk: "terfi seviye atlamalarında bug olmasın … zincirleme terfi silah upgradeler üst üste olmasın, next next kafasına
sokar insanı." Kod `systems/card-pace.ts` (saf, `card-pace.test.ts`), sayılar `pace.card`.

**Hata (kök neden):** ikramiye zarfı (boss ödülü, imza zinciri, Nuri öfkesi) `pickups.ts` içinde yalnız `pendingLv += 1`
yapıyordu. (1) Ekran "TERFİ!" diyordu ama SV artmıyordu; puanla gelen terfiyle aynı ana denk gelince overlay "TOPLU TERFİ
×2" deyip SV'yi bir artırıyordu. (2) Bekleyen kart varken uygulanan `overflowKeep` (0) çubuğu sıfırlıyordu: zarfı
toplayan oyuncunun %90'lık çubuğu kart sonrası %0'dan başlıyordu. (3) Stat basamağı satırı zarf kartında da "+…"
yazıyordu. Düzeltme: zarf **ikramiye kartı** (`grantBonus`, ekran "İKRAMİYE!", SV ve çubuk aynı kalır); puanla gelen
terfi SV +1 ve "TERFİ!". Terfi kartı sayısı = SV artışı, ikramiye kartı sayısı = zarf. Metrikler (puan terfisi = SV
artan ekran) değişmedi.

**Tempo kuralları:**

| Kural | Sayı | Not |
| --- | --- | --- |
| Aynı anda tek seçim ekranı; toplu terfi overlay'i yok | — | bekleyenler sırayla, her biri kendi ekranında; Danışman (R19) aynı ekranda kalır |
| Ekran kapandıktan sonra kart en erken | `pace.card.gap` 2,5 oyun sn | kart, ara sahne, boss girişi, mola, Fazla Mesai nefes kartı ve OT başlangıç paketi |
| Terfi → terfi | `max(gap, promo.gap)` | `promo.gap` 3–12 sn, değişmedi |
| Sıra | terfi > ikramiye | evrim terfi kartının içinde bir seçenek (ayrı ekran değil) |
| Kuyruk tavanı (puanla) | `pace.card.maxPending` 2 | tavandayken puan çubukta (en çok bir tam çubuk); zarf tavana takılmaz |
| Kart beklerken taşan puan | `xp.overflowKeep` (0) | Designer'ın sayısı, değişmedi: bugün tavan fiilen 1; ikramiye beklerken çubuk zarfın geldiği yerde durur (silinmez, birikmez) |
| HUD | "TERFİ ×n" | birden çok kart sıradaysa; yalnız ikramiye bekliyorsa "İKRAMİYE", çubuk gerçek ilerlemeyi gösterir |

**Denenen ve geri alınan:** bekleyen terfi varken de puanın birikmesi (overflowKeep'i yok sayıp tavan 2). Nöbetçi
(`balance:sentinel`, Pzt h1, 16 koşu): sv 16/15 → 21/20, öğleden sonra terfi aralığı medyanı 20,3/18,5 → 13,2/16,5 sn
(bant 18–35). Terfi sıklaşıyor; "sindirme" hedefinin tersi. Taşan puan Designer'ın `overflowKeep` koluyla kalır.

**Ölçüm (son sürüm):** nöbetçi YEŞİL (Pzt h1 orta/güçlü sv 16/16, terfi aralığı medyanı 19/13,2; önce 16/15,
20,3/18,5). Tam kapı (`balance:gate`, 144 koşu, check'e girmez): önce KIRMIZI 1 (Cum h3 güçlü sv 15), sonra KIRMIZI 6:
öğleden sonra terfi aralığı medyanı dört satırda 15 civarı (bant 18–35) ve `floorPm` %36–37 (–%30). Ham koşulardan:
öğleden sonra ekran sayısı +%4 (561 → 585), ortalama aralık 20,5 → 19,0 sn, medyan 19,2 → 15,4 (ekranlar artık toplu
ekranda birleşmiyor, `promo.gap` tabanında 12 sn arayla sıralanıyor; ara sahne/boss girişi sonrası bekleme `floorPm`'i
şişiriyor). Taban/eğri sayısı Designer'da (T1).

**Açık (Designer):** Fazla Mesai'nin saat başı garanti kartı ve başlangıç paketi hâlâ SV artırmayan "TERFİ!" kartı
(`overtime-fx.ts`); ikramiye mi sayılsın, SV mi artırsın kararı Designer'da (artık tek tek ve aralarında `gap`).

## 19. Boss sırasında ve sonrasında yoğunluk (T7, 2026-12-12, İbrahim)

Cenk (2026-12-12): "bosslar gelince düşmanlar çok dağılıyor azalıyor, öldürdükten sonra etrafa düşman gelmesi uzun
sürüyor; adrenalini azaltıyor." Ölçüm: `DENS=1 npm run game:balance` (her 0,25 gerçek sn'de görüş kutusundaki düşman,
boss hariç; `bossEv` doğuş/ölüm anı), orta profil, 4 persona × 2 tohum, sessiz.

**Kök neden.** (1) Lider boss gelince maiyete girmeyen herkes `'x'` kaçıyordu (ekrandakiler dahil); maiyet ilk ~8 sn
kalabalık, sonra dağılıp ölünce ekran boşalıyor, sabah boss'larında dalga çarpanı 0. (2) Boss ölünce maiyet de gidiyor,
grup kasası boss sonrasına taşınıyor ama halka doğuşu telefonda yanda ~234 birim uzakta, doğal dalga yavaş: Hayro'dan
sonraki 3–8. sn ekranda ortalama **5** düşman (sabah normali ~18–21), %90'a dolma 13–17 sn.

**Kollar** (`data/boss-lead.json`, `_density` açıklamalı; `systems/boss-density.ts` saf, sahne `boss-density-fx.ts`):
- `flee.max` 5: ekrandakilerden yalnız oyuncuya en yakın 5 kişi kaçar (balon görünür), kalanı sıradan düşman kalır;
  ekran dışındakiler eskisi gibi gider. Fazla Mesai'de hepsi kaçar (değişmedi).
- `density`: boss yokken görüş yoğunluğunun `tau` 8 sn kayan ortalaması "normal"; boss sırasında `every` 0,5 sn'de
  bir normalin `floor` %75'inin altındaysa eksik kadar (en çok `add` 3) gezgin görüş kenarının `edge` 20 birim dışından
  doğar (böcek yok, puan `xp` ×0,5, hasar `dmg` ×0,6: yalaka kalabalık). Boss ölünce `breath` 1,5 sn nefes (zarf/ödül
  anı; terfi kartı açıkken simülasyon durur, çakışmaz), sonra `ramp` 6 sn'de tek kapı yönünden geri dönüş dalgası:
  sayı ölümdeki yoğunluktan normale doğrusal, adım başı en çok `rampAdd` 5, grup kasasının `fund` payı (1 = hepsi) bu
  dalgada dökülür (toplam doğuş aynı, zamanı öne alınır). Kapalı: `on: false` ya da `?dens=0`. Tutorial ve Fazla Mesai'de
  kapalı.
- Dalga çarpanı `spawnMul` (sabah 0, öğleden sonra ×0,3) değişmedi: taban ikamesi yoğunluğu boss'tan bağımsız tutuyor.

**Ölçüm (önce → sonra, ortalama görüşteki düşman).** Hayro: boss sırası (10. sn–ölüm) 21 → 31, ölüm +3..+8 sn 5 → 18,
+8..+15 sn 4 → 27, %90'a dolma 17 → 4 sn. Performans Md.: giriş öncesi 6 → 29 (Hayro boşluğu kapandı), boss sırası
7 → 28, ölüm +3..+8 4 → 31. Öğleden sonra boss'ları zaten kalabalıktı (Bedo 55 → 54, GM 67 → 95, Son Dakika 79 → 115;
fark kaçmayan ekrandakiler). Grafik ve telefon kareleri CEO notlarında (`t7-density.png`, `t7-before.png`,
`t7-after.png`: Hayro ölümünden 5 sn sonra görüşte 4 → 15 düşman).

**Kabul.** `npx vitest run game/src/systems/boss-density.test.ts game/src/systems/boss-lead-attack.test.ts
game/src/systems/spawn-ring.test.ts` yeşil. Denge kapısı hızlı mod (`GATE_S0` 1 ve 101, 4 persona × 4 tohum × 9 satır):
önce KIRMIZI 1 (Cum h3 güçlü sv 15) + UYARI 21 / YEŞİL + UYARI 26 → sonra YEŞİL + UYARI 21 / YEŞİL + UYARI 25; yeni kırmızı
yok (Cum h3 güçlü sv 15 → 18). Yoğunluk botunda kazanma (8 koşu) 4 → 3, N=2 gürültüsü içinde.

## 20. Güçlü profil seviyesi ve Fazla Mesai süresi (T1, 2026-12-12, Bedo)

**Sonuç (son main, T5 + T6 + T7 + T3b, §20.2):** `pace.quick.xp` 6,5'te kaldı; terfi aralığı ölçüsü ikramiye ekranını
saymıyor (§20.1); Fazla Mesai iş yükü `q1` 150 / `qStep` 0,35, saat başı ve başlangıç kartları ikramiye. 4 tohumlu kapı
havuzda KIRMIZI 0, tohumda 0/0/0/1 (tohum 301 12:00 boss), kazanma %49,0. Aşağıdaki ilk tablo T6/T7 öncesi ara adımdır.

Taban `origin/main` `092d213` (E6b: her odada ikinci kapı, oyuncu duvar çarpışması açık; sonraki `0cccdb3` yalnız
belge). Kapı Survivor akışını koşar (`balance.mjs` `?modes=0`), Hikâye'deki duvar kararı (T5) bu satırları değiştirmez.
Komut: hızlı kapı dört kez, `GATE_S0` = 1, 101, 201, 301 (satır başı 4 tohum × 4 persona × 4 = 64 koşu, toplam 576),
`OFIS_URL` aynı build'in donmuş kopyası. "Kırmızı" iki türlü sayıldı: dört kapının kırmızı toplamı (CEO'nun sayısı) ve
576 koşu tek havuzda yargılanınca.

**Kök: sorun terfi temposu değil, güçlü profilin seviyesi.** Havuzda güçlü `gapPmMed` 19,1–20,3 sn (bant 18–35, içinde);
kırmızıların 3'ü güçlü `sv` 15 (bant 18–30, sınır 15,3), 3'ü tek tohumda (301) 12:00 boss süresi. Güçlü ile orta aynı
seviyede bitiyor (sv 15–16 / 16): ikisi de puan gelirini terfi tabanı yerine eşikle harcıyor (`floorPm` güçlü %13–15).

| Kol (yalnız `balance.json`) | Kırmızı (4 kapı toplamı) | Havuz kırmızı | Kazanma | Güçlü sv (Pzt/Cum1/Cum3) | Güçlü `gapPmMed` | Not |
| --- | --- | --- | --- | --- | --- | --- |
| taban | 6 | 1 | %42,9 | 15 / 16 / 16 | 19,3 / 19,1 / 20,3 | |
| `xp.overflowKeep` 0,5 | 13 | 2 | %43,6 | 17 / 17 / 17 | 14,7 / 14,8 / 15,4 | ös terfi aralığı KIRMIZI |
| `xp.overflowKeep` 1 | 38 | 9 | %43,8 | 17 / 18 / 18 | 13,5 / 13,8 / 16,2 | `floorPm` %34–42, `bossPmMin` 6,6 |
| **`pace.quick.xp` 6,5 → 7** | **3** | **0** | **%42,0** | **16 / 16 / 16** | **18,8 / 18,5 / 19,7** | o gün seçildi; T7 sonrası geri (§20.2) |

`overflowKeep` beklenen kolun tersi çıktı: taşan puanı saklamak tabandan çıkan terfiyi hemen yenisine bağlıyor, öğleden
sonra aralığı 15 sn'nin altına iner (§17'deki "sv'yi kurtarır ama oranı değiştirmez" tahmini sv için doğru, aralık için
değil). Puan çarpanı ise geliri düz artırıyor: sv +1, aralıklar bantta kalıyor, orta (sv 16) ve zayıf (sv 10) değişmedi.

**Kalan (x7, 3 kırmızı, hepsi tek tohumda):** güçlü sv 15 (Pzt, tohum 201) ve 14 (Cum h3, tohum 101); Cum h1 orta
`bossNoonMed` 23,2 (tohum 301; havuzda 18,6, bantta). Güçlü sv bandı (18–30) ile ös terfi aralığı bandı (≥ 18 sn) aynı
gelirle birlikte tutmuyor: sv'yi 18'e çıkaracak gelir ös aralığını ~15 sn'ye indiriyor (overflowKeep satırları). Bant kararı
gerçek oyuncu kaydını bekler (T23); öneri güçlü sv alt ucu 16.

**Fazla Mesai süresi** (`MODE=overtime ENTRY=title`, orta ve güçlü profil, N=8 × 4 persona = 32 koşu/profil, donmuş
build; özet koşu başı `ot.end − ot.hourAt[0]` simülasyon sn = gerçek süre). Hedef ~10 dk ± %15 (8,5–11,5 dk).

| `overtime.json tune` | Orta koşu medyanı | Güçlü koşu medyanı | 6 saat yolu (saat medyanları toplamı) | 24:00'e ulaşan (orta / güçlü) |
| --- | --- | --- | --- | --- |
| `q1` 110, `qStep` 0,25 (önce) | 7,5 dk | 7,5 dk | 8,4 / 7,9 dk | 3/32 / 7/32 |
| **`q1` 150, `qStep` 0,35 (sonra)** | **9,1 dk** | **8,6 dk** | **9,7 / 9,1 dk** | 9/32 / 14/32 |
| `q1` 160, `qStep` 0,4 (denendi) | 9,2 dk | (koşu yük altında zaman aşımı) | 9,9 dk | 9/32 / – |

Saat süreleri 70–99 sn'den 84–103 sn'ye çıktı (§1 bandı 80–120); saat 6 artık saat 1'den kısa değil. Yan etki: büyük iş
yükü daha çok puan, yani daha çok terfi verdiği için 24:00'e ulaşma arttı (orta %9 → %28). Fazla Mesai zorluğu (§9
"medyan saat 21:00–22:30") ayrı kart: `hpStep` / `bossHpStep` ile ölçülerek. Ölüm saati payı s6'da zaten %47–67 (§9 ≤ %40
tutmuyor, öncesinde de tutmuyordu: final kurul duvarı).

**Kabul (Engineer/QA):** `overtime.test.ts` "formüller" testi iş yükünü veriden (`q1`, `qStep`) hesaplar; `npm run check`
yeşil.

### 20.1 T6 sonrası: terfi aralığı ölçüsü ve Fazla Mesai ikramiyesi (2026-12-12)

T6 (`3096247`, §18) zarfı ayrı **ikramiye** ekranına çevirdi ve kartları tek tek, aralarında `promo.gap` (≤ 12 sn) ile
sıraladı. Aynı 4 tohumlu kapı (T6 + `xp` 7, 576 koşu) eski ölçüyle KIRMIZI 3 (havuz), tohum başına 2/5/5/3: öğleden
sonra terfi aralığı medyanı 13,6–16,6 sn, `floorPm` tohumda %35–43.

**Kök: ölçü kartı sayıyordu, terfiyi değil.** Öğleden sonra ekranların %33–36'sı ikramiye (güçlü Pzt 275 ekranın 100'ü).
İkramiye iki terfinin arasına girince bir 27 sn'lik terfi aralığı iki 12–15 sn'lik "aralık" oluyordu; terfi → terfi
medyanı 25,8–28,5 sn (bant 18–35, ortası). Aynı şekilde `floorPm`, ikramiyeden sonra kart temposu yüzünden bekleyen
terfiyi taban beklemesi sayıyordu. Puan geliri ve taban doğru çalışıyor; çubuk yanlış yeri ölçüyordu.

**Karar (ölçü tanımı, bant aynı):** `playtest-metrics.ts` mesai terfi aralığı (`gapAm/Noon/Pm*`) yalnız terfi (SV
artan) ekranları arasını ölçer, ikramiye ekranı aralığı bölmez; `floorPm` yalnız terfi → terfi beklemesini sayar
(ikramiyeden sonraki bekleme `pace.card` temposudur, taban değil). Fazla Mesai aralıkları (`gapOt`) değişmedi: orada
nefes kartı tempo tasarımının parçası. Bantlar (ös 18–35 sn, `floorPm` ≤ %30) aynı kaldı. Kart sıklığı (oyuncunun
gördüğü toplam ekran) ayrıca: öğleden sonra her ~14 sn'de bir ekran, ikisi arası en az `promo.gap`; Cenk'in "next next"
sınırı T6'nın tek ekran + nefes kuralıyla tutuluyor, ölçü bu kuralı ikinci kez cezalandırmamalı.

| Kapı (4 tohum, 576 koşu) | Havuz kırmızı | Tohum kırmızı (1/101/201/301) | Kazanma | Güçlü sv | Güçlü ös terfi aralığı | Güçlü `floorPm` |
| --- | --- | --- | --- | --- | --- | --- |
| T6 + `xp` 6,5 (main), eski ölçü | – | CEO tam kapısı: 6 | – | – | ~15 | %36–37 |
| T6 + `xp` 6,5, yeni ölçü | 0 | 0 / 0 / 0 / 3* | %42,0 | 16 / 16 / 17 | 26,4 / 28,3 / 27,9 | %12–17 |
| T6 + `xp` 7, eski ölçü | 3 | 2 / 5 / 5 / 3 | %42,5 | 16 / 17 / 17 | 13,6 / 16,0 / 14,3 | %28–30 |
| **T6 + `xp` 7, yeni ölçü** | **0** | **0 / 0 / 0 / 1*** | **%42,5** | **16 / 17 / 17** | **25,8 / 26,1 / 26,9** | **%14–17** |

\* tohum 301 12:00 boss süresi (`bossNoonMed`; `xp` 7'de yalnız Cum h1 orta 23,2, havuzda 18,6): T6'dan önce de aynı tohumda
kırmızıydı, tek tohum gürültüsü. `xp` 7, 6,5'e göre bu tohumda 3 → 1.
`xp` 7 güçlü sv'yi T6 ile 16–17'ye taşıdı (sv kırmızısı kalmadı, bant 18–30'un altında UYARI). Ara adım: T7 sonrası §20.2.

**Fazla Mesai ikramiyesi (CEO kararı):** başlangıç paketi (`starter` kart) ve saat başı garanti kart artık
`grantBonus` ile **ikramiye**: ekran "İKRAMİYE!", SV artmaz, bekleyen terfi gibi puan çubuğunu sıfırlamaz
(`overtime-fx.ts`). Ölçüm (`q1` 150, `qStep` 0,35; N=32 × 4 persona = 128 koşu/profil):

| | Orta koşu medyanı | Güçlü koşu medyanı | 6 saat yolu | 24:00 (orta / güçlü) | Son SV medyanı |
| --- | --- | --- | --- | --- | --- |
| önce (terfi sayılan kart, 32 koşu) | 9,1 dk | 8,6 dk | 9,7 / 9,1 dk | %28 / %44 | 20 / 20 |
| **sonra (ikramiye)** | **9,1 dk** | **8,6 dk** | **9,4 / 8,8 dk** | **%26 / %34** | **22 / 22** |

Süre hedefte (~10 dk ± %15 = 8,5–11,5). SV +2: eski kart bekleyen terfi sayıldığı için kart beklerken toplanan puan
`overflowKeep` 0 ile siliniyordu; ikramiye çubuğu tutar. Zorluk kartı (yukarıda) açık.

**Kabul (Engineer/QA):** `npx vitest run game/src/systems/playtest-metrics.test.ts` (ikramiye aralığı bölmez, ikramiye
sonrası bekleme taban sayılmaz) yeşil; Fazla Mesai'de başlangıç ve saat başı kart "İKRAMİYE!" yazar, HUD SV'si artmaz.
Metin: `overtime-ui.ts` nefes kartı etiketi "İkramiye: saat başında 1 kart" (T9, §20.3).

### 20.2 Son kapı: T7 sonrası (main `0e46880` + §20.1, 2026-12-12)

T7 (§19) boss sırasında yoğunluk tabanı (ikame düşman, puan ×0,5) ve ölüm sonrası geri dönüş dalgası getirdi: oyuncu
boss sırasında da puan topluyor. Aynı 4 tohumlu kapı (576 koşu):

| Build | Havuz kırmızı | Tohum kırmızı (1/101/201/301) | Kazanma | Güçlü sv (Pzt/Cum1/Cum3) | Güçlü ös boss en kısa | Güçlü ös terfi aralığı |
| --- | --- | --- | --- | --- | --- | --- |
| T6 + `xp` 7 (T7 öncesi) | 0 | 0 / 0 / 0 / 1 | %42,5 | 16 / 17 / 17 | 9,9 / 7,6 / 12,2 | 25,8 / 26,1 / 26,9 |
| T7 + `xp` 7 | 2 | 1 / 1 / 0 / 1 | %47,9 | 18 / 18 / 19 | **6,4 / 6,7** / 10,9 | 24,2 / 24,5 / 25,1 |
| T7 + `xp` 6,75 | 0 | 1 / 0 / 0 / 0 | %48,4 | 18 / 18 / 19 | 7,1 / 7,0 / 12,1 | 25,4 / 25,3 / 25,0 |
| **T7 + `xp` 6,5 (son)** | **0** | **0 / 0 / 0 / 1** | **%49,0** | **18 / 18 / 19** | **9,7 / 8,1 / 10,1** | **24,8 / 25,7 / 25,8** |

T7'nin ikame puanı güçlü sv'yi 2 basamak taşıdı (bant 18–30 ilk kez içinde); üstüne `xp` 7 öğleden sonra boss'u 6,4 sn'de
eritiyor (`bossPmMin` bant ≥ 8, KIRMIZI). `xp` 6,5'e döndü: kırmızı yok, orta sv 18–19, zayıf sv 11 (önce 10), kazanma
%42,5 → %49,0 (zayıf Pzt %3 → %13). Kalan tek kırmızı tohum 301 Cum h3 orta `bossNoonMed` 29,5 (havuzda 21,0, bantta); bu
tohumun 12:00 boss'u T1 başından beri her ayarda tek başına kırmızı, gürültü.

**Yoğunluk (`boss-lead.json`, T7 kolu):** dokunulmadı. `DENS=1` bot (orta + güçlü, Pzt h1 + Cum h1, 48 koşu/varyant),
görüşteki düşman boss sırası (10. sn–ölüm) / ölüm +3..+8 sn:

| `flee.max` | Kuyruk (sabah) | Can | Bedo | GM | Son Dakika (m55) | Kazanma |
| --- | --- | --- | --- | --- | --- | --- |
| **5 (T7)** | **30 / 18** | **25 / 25** | **44 / 53** | **65 / 78** | **87 / 85** | 35/48 |
| 15 | 25 / 17 | 24 / 23 | 42 / 52 | 62 / 75 | 91 / 104 | 32/48 |
| 99 (eski: hepsi kaçar) | 22 / 15 | 21 / 22 | 41 / 52 | 61 / 71 | 85 / 57 | 35/48 |

GM ve Son Dakika kalabalığı `flee.max`'tan gelmiyor (5 ile 99 arası 61–65 / 85–87): öğleden sonra normal yoğunluğu zaten
yüksek, taban (%75) orada nadiren devreye giriyor. `flee.max` yalnız sabah boss'larını besliyor (Kuyruk 22 → 30). Boğulma
sinyali kapıda yok: öğleden sonra hasar payı (`hurtPm`) ve en düşük can T7 öncesiyle aynı bantta (güçlü Pzt %12 → %12,
Cum h1 %18 → %19), kazanma arttı. Telefon kamerası dar olduğu için ilk aday kol `density.floor` değil, öğleden sonra
dalga büyüklüğü (`pace.quick.waveDiv`); playtest "GM boğuyor" derse oradan, ölçerek.

**Fazla Mesai son main üstünde** (T7 yoğunluğu Fazla Mesai'de kapalı; 64 koşu/profil): koşu medyanı orta **9,1 dk**, güçlü
**8,6 dk** (6 saat yolu 9,4 / 8,9 dk, 24:00'e ulaşan %28 / %38). Hedef bandında (8,5–11,5), `overtime.json` değişmedi.

### 20.3 Fazla Mesai zorluğu: 24:00 oranı (T9, 2026-12-12, Bedo)

T1 iş yükünü büyütüp kartları ikramiyeye çevirince 24:00'e ulaşma orta %26 / güçlü %34'e çıktı (final SV ~21–22).
Hedef (Fazla Mesai "zor mod", `overtime-mode.md` §9): `ENTRY=title`, kapı profilleri (`balance.json targets.profiles`,
orta `DMGX` 2, güçlü `DMGX` 3, ikisi `VAC` 3 `FIGHT`) ile **orta %10–20, güçlü %20–30**; koşu medyanı 8,5–11,5 dk.

Komut (donmuş worktree, Vite 5291): `OFIS_URL=… MODE=overtime ENTRY=title P=pinar,mahmut,ibo,serkan N=12 S0=1|13 K=1
FIGHT=1 VAC=3 DMGX=2|3 TUNE='{"overtime":{"tune":{…}}}' node game/tools/balance.mjs`. Satır başı 48 koşu, seçilen ve
taban 96 koşu (S0 1 + 13). Gürültü: 48 koşuda ±6 puan, 96'da ±4 puan (bir standart sapma).

| `overtime.json tune` | Koşu | 24:00 orta | 24:00 güçlü | Koşu medyanı (orta / güçlü) | 6 saat yolu | Ölüm payı s6 (orta / güçlü) |
| --- | --- | --- | --- | --- | --- | --- |
| taban: `hpStep` 0,30, `bossHpStep` 0,35, `dmgStep` 0,10, `bossDmgStep` 0,10 | 96 | %26 | %34 | 9,1 / 8,5 dk | 9,4 / 8,8 dk | %65 / %68 |
| can 0,40 / boss can 0,45 | 48 | %23 | %38 | 9,4 / 8,5 | 9,5 / 8,8 | %76 / %61 |
| hasar 0,18 / boss hasar 0,18 | 96 | %11 | %24 | 8,5 / **8,3** | 9,3 / 8,7 | %49 / %60 |
| can 0,35 / 0,40, hasar 0,15 / 0,15 | 48 | %10 | %35 | 8,8 / 8,5 | 9,4 / 8,8 | %60 / %67 |
| can 0,40 / 0,45, hasar 0,15 / 0,15 | 96 | %16 | %18 | 9,1 / 8,6 | 9,5 / 8,9 | %63 / %68 |
| **can 0,40 / 0,45, hasar 0,13 / 0,13 (seçilen)** | **96** | **%19** | **%25** | **9,0 / 8,7** | **9,5 / 9,0** | **%60 / %72** |

Okuma: can çarpanı güçlü profili durdurmuyor (DMGX 3 düşmanı yine eritiyor; %34 → %38, gürültü içinde), yalnız saatleri
biraz uzatıyor. Asıl kol temas hasarı: tek başına 0,18 iki bandı tutturuyor ama koşuları kısaltıyor (güçlü 8,3 dk, bandın
altı). Can + hasar birlikte hem oranı bantlara koyuyor hem süreyi koruyor (saat süreleri 82–105 sn, §1 bandı 80–120).
0,15 ile 0,13 arasındaki fark gürültü boyunda; güçlü bandının içinde kalan 0,13 seçildi. Final SV medyanı 21 değişmedi.

Açık kalan (bu kartın dışında): ölümlerin %60–72'si saat 6'da (final kurul duvarı; §9 "tek saat ≤ %40" T1 öncesinden
beri tutmuyor) ve persona yayılımı: Mahmut 96 koşuda 24:00'e 0–1 kez, Pınar güçlüde 15/24. Sonraki kol `boardHp` değil
(duvarı büyütür); Mahmut'un fazla mesai yükü ayrı ölçüm (persona kartı).

**Kabul (Engineer/QA):** `overtime.test.ts` "formüller" testi çarpanları veriden (`hpStep`, `bossHpStep`, `dmgStep`,
`bossDmgStep`) hesaplar; nefes kartı etiketi "İkramiye: saat başında 1 kart"; `npm run check` yeşil.

### 20.4 Fazla Mesai: saat 6 duvarı ve persona yayılımı (T11, 2026-12-12, Bedo)

Taban main `2afce08` (T9 + T10). Komut (donmuş worktree, Vite 5291): `OFIS_URL=… MODE=overtime ENTRY=title
P=pinar,mahmut,ibo,serkan N=24 S0=1|25 K=1 FIGHT=1 VAC=3 DMGX=2|3 TUNE='{"overtime":{"tune":{…}}}' DUMP=… node
game/tools/balance.mjs`; her satır 192 koşu/profil (S0 1 + 25, persona başına 48). Tohum belirlenimci: aynı JSON → aynı
sonuç; seçilen değerlerin TUNE ölçümü ile JSON'a yazılmış hâli (TUNE'suz) 96/96 koşuda birebir aynı.

**Ölçüm aracı düzeltmesi (T11):** `balance.mjs` TUNE'u sahne başladıktan sonra uyguluyordu; sahne başında okunan değerler
(Fazla Mesai 1. saat iş yükü `q1`, persona `p.dtk`) eski kalıyordu. TUNE artık `scene.start` öncesi uygulanır (taban TUNE
= kayıtlı JSON, 96/96 aynı). Ayrıca JSON düzenlendikten sonra Vite yeniden başlatılmalı (HMR yeni modül örneği açıyor, TUNE
eskisine yazıyor). T9'un §20.3 sayıları bu hatayla alındı; ama T9 seçimi JSON'a yazılıp TUNE'suz ölçüldü (taban satırı:
%19 / %27), bantlar o hâliyle geçerli.

**Kök neden (DUMP `hr[saat].by`, can oranı):** hasarın %87–99'u boss saldırısı, horde teması ≤ %1 (kapı profilleri
düşmanı eritiyor). Saat 6: koşu başı 1,0 maxHp, %94'ü kurulun üç GM'sinin güdümlü maili (`atk:gm:mail`, üç üye × saat
6 çarpanı). Saat 4 GM maili (0,67), saat 2 Can bandı + notlar (0,81), saat 5 Son Dakika 0,09 (`rush` bölgesi telgraflı;
×2 hasarda 0,10: hasar çarpanı m55'i tehlikeli yapmıyor, saat 5 finalden önce nefes olarak kaldı). `boardHp` 2,4 → 1,6
ölümleri saat 6'dan almıyor, yalnız 24:00'ü artırıyor. Mahmut: `dmgTaken` 1,5 + en yavaş (52) → güdümlü maili kaçamıyor,
saat 4 GM'de düşüyor; Survivor'da bunu `revive` dengeliyor, Fazla Mesai'de dengelemiyor. `OVR` ile `dmgTaken` 1,0: Mahmut
orta 1 → 2/24, güçlü 0 → 9/24.

**Yeni kollar (yalnız Fazla Mesai, `overtime.json tune`):** `bossDmgBy` (saatin boss'una göre saldırı hasarı ek çarpanı;
`board` = kurul) ve `dtkBy` (persona alınan hasar çarpanı, `persona.json`'un üstüne). Kod: `overtime.ts` `bossDmgOf`,
`otDtk`; `otBossDmg(g, src)` yalnız boss kaynaklı hasarda; `GameScene.recompute` `p.dtk` yalnız `this.ot` iken.

Denemeler (düzeltilmiş araçla, 192 koşu/profil; `bossDmgBy` Can / Bedo / GM / Kurul, `dtkBy` M / P / İ / S):

| Deneme | `q1` | `bossDmgBy` | `dtkBy` | 24:00 orta / güçlü | s6 payı orta / güçlü | Koşu med (dk) |
| --- | --- | --- | --- | --- | --- | --- |
| taban | 150 | – | – | %19 / %27 | %59 / %76 | 8,97 / 8,69 |
| A | 180 | 1,2 / 1,8 / 1,75 / 1 | 0,6 / 1,05 / 0,8 / 0,8 | %14 / %30 (S0 1) | %31 / %56 | **7,75** / 8,78 |
| W1 | 180 | 1,2 / 1,8 / 1,5 / 1 | 0,5 / 1,05 / 0,8 / 0,8 | %24 / %43 | %49 / %64 | 9,24 / 9,01 |
| W2 | 180 | 1,2 / 1,6 / 1,4 / 0,9 | 0,5 / 1,05 / 0,8 / 0,8 | %25 / %49 | %54 / %66 | 9,52 / 9,20 |
| X1 | 150 | 1,2 / 1,8 / 1,6 / 1 | 0,5 / 1,05 / 0,8 / 0,8 | %20 / %36 | %47 / %60 | 8,61 / 8,47 |
| Y1 | 180 | 1,3 / 1,9 / 1,65 / 1,1 | 0,6 / 1,15 / 0,9 / 0,9 | %9 / %18 | %38 / %45 | **8,19** / 8,55 |
| Y2 | 150 | 1,2 / 1,8 / 1,6 / 1 | 0,6 / 1,15 / 0,9 / 0,9 | %14 / %24 | %37 / %52 | **7,94 / 8,36** |
| Z1 | 180 | 1,2 / 1,8 / 1,55 / 1,05 | 0,6 / 1,15 / 0,9 / 0,9 | %12 / %26 | %39 / %49 | **8,42** / 8,67 |
| **Z2 (seçilen)** | **180** | **1,2 / 1,8 / 1,5 / 1** | **0,6 / 1,15 / 0,9 / 0,9** | **%16 / %29** | **%39 / %50** | **8,60 / 8,68** |
| Z3 | 180 | 1,2 / 1,8 / 1,5 / 1 | 0,55 / 1,15 / 0,9 / 0,95 | %15 / %28 | %43 / %47 | 8,80 / 8,66 |

Z3 persona bandını iki profilde de kaçırdı (orta 4 / 9, güçlü 8 / 18): Serkan `dtkBy` adımına duyarlı. Seçilen (Z2),
taban ile:

| | Taban | Sonra |
| --- | --- | --- |
| Ölüm saati orta (s1…s6) | %1 · 6 · 9 · 22 · 3 · **59** | – · 5 · 16 · 39 · 1 · **39** |
| Ölüm saati güçlü | – · 4 · 8 · 11 · 2 · **76** | – · 1 · 11 · 37 · 1 · **50** |
| 24:00 orta / güçlü | %19 / %27 | %16 / %29 |
| Persona 24:00 orta (Pınar / Mahmut / İbrahim / Serkan, /48) | 21 / 2 / 12 / 1 | 6 / 5 / 9 / 11 |
| Persona 24:00 güçlü | 29 / 1 / 12 / 10 | 18 / 15 / 11 / 12 |
| Koşu medyanı orta / güçlü | 8,97 / 8,69 dk | 8,60 / 8,68 dk |
| 6 saat yolu orta / güçlü | 9,4 / 8,9 dk | 9,8 / 9,6 dk |
| Saat süresi med orta (s1…s5, sn) | 107 · 98 · 97 · 91 · 86 | 109 · 103 · 100 · 94 · 90 |

**Persona bandı (yeni):** profil başına en düşük personanın 24:00 oranı ≥ en yüksek olanın yarısı (persona başına ≥ 48
koşu; gürültü payı ±3 koşu, 48 koşuda bir oran ±2,8 koşu sapar). Taban orta 1/21, güçlü 1/29; sonra güçlü 11/18 bantta,
orta 5/11 sınırda (gürültü içinde). Mahmut orta 2 → 5, güçlü 1 → 15.

**Süre:** orta koşu medyanı 8,60 dk, bandın (8,5) hemen üstü; S0 1 tek başına 8,28, S0 25 ile birlikte 8,60. Ölümler
erkene yayıldıkça süre kısalıyor; `q1` 180 bunu dengeliyor. Sonraki ayarda süre ilk kırılacak ölçüt.

**Tek saat ≤ %40:** ortada tutar (s6 %39, s4 %39: duvar ikiye bölündü), güçlüde tutmaz (s6 %76 → %50). Tek tip çarpanla
daha aşağısı yok: güçlü bot boss'ları ortanın ~2/3 sürede eritip erken saatlerde az hasar alıyor; güçlüde erken ölümü
artıran her çarpan ortada daha çok erken ölüm ve 8,5 dk altı koşu getiriyor (Y1, Y2). Öneri: bandı profil başına "orta
≤ %40, güçlü ≤ %50" yapmak (güçlü oyuncunun finalde ölmesi tasarıma uygun) ya da oyuncu gücüne bakan bir kol (Engineer,
ayrı kart: boss canı oyuncunun son saatteki hasar hızına göre).

**Survivor kapısı:** kollar yalnız `g.ot` iken işler (`otDtk`, `otBossDmg` Fazla Mesai dışında 1); `persona.json`, `wd.json`,
`balance.json` değişmedi. Hızlı kapı 4 tohum (GATE_S0 1 / 101 / 201 / 301, 576 koşu): KIRMIZI **0 / 0 / 0 / 1** (seçilen değerlerle), tek kırmızı tohum 301 Cum h3 orta `bossNoonMed` 29,5: §20.2'deki
değerin aynısı (belirlenimci, değişiklikten önce de vardı). Yeni kırmızı yok.

**Kabul (Engineer/QA):** `overtime.test.ts` "boss türü ve persona çarpanı (T11)": `bossDmgOf` tabloda olmayan boss'ta 1,
`otDtk` tabloda olmayan personada 1; `npm run check` yeşil. Oyuncu bunu ayrıca öğrenmez (sayı ayarı); Mahmut Fazla
Mesai'de Survivor'dan dayanıklı hissedilir, playtest notu.

**`gapOt` bandı 30–55 → 30–65 (2026-12-18, Game Designer):** FM artık 18:00 "Kal" ile tam build'le başlıyor (havuz dolu, kart değeri düşük); kapı `--full`, N 8×4: orta 58,4, güçlü 56,5 sn, en kısa 41–48 sn (zincir yok). Kart sıklaştırmak tempo ilkesine (kartlar üst üste zincir yapmasın) ters ve dolu build'e boş seçim ekler; bant ölçülen tempoya göre genişledi, veri değişmedi.

**Mülakat zayıf hedefi (Cenk 2026-12-18, seçenek a):** Yan Haklar'sız zayıf 18:00'e ulaşma hedefi %5–15 → %0–5. Telafi Yan Haklar'dan gelir (tam doluyken zayıf %28–59, "öle öle güçlen"). Run içi simit telafisi (`loot.json` `rules.iv.low`) kodda durur, veride kapalı: 7 ayarın hiçbiri ortayı bantta tutup zayıfı yükseltmedi (survivor-mode.md §2.3). Kapı `ivReach.zayif` [0, 0,25] aynı.

**Mülakat zorluk ayarı, tur 2 (2026-12-19, Game Designer):** yalnız `survivor.json` Mülakat verisi; Hikâye ve FM aynı. Kollar: `diff.hp` öğleden sonra ağırlıklı (600: 3 → 3,4; 750: yeni 4,8; 900: 6 → 7), `diff.dmg` (600: 3,4 → 3,6; 750: 4,2 → 4,6; 900: 5 → 5,6), terfi bütçesi `budget.N` 15 → 13 (tempo yalnız seyrelir: ilk 60 sn en çok 2 kart, seçim ekranı arası en kısa 20,1 sn, art arda ekran 0). Ölçüm: `GATE_ROWS=Mülakat GATE_SKILL=0 GATE_FORM=0 npm run balance:gate` (hızlı, 16 koşu/satır, gürültü ±12 puan), KIRMIZI 0.

| K0 | önce (a07346b9) | sonra | hedef |
| --- | --- | --- | --- |
| zayıf 18:00 | %13 | %6 | %0–5 (kapı 0–25) |
| orta 18:00 | %50 | %56 | %30–45 |
| güçlü 18:00 | %88 | %75 | %50–70 |
| orta / güçlü kart (picks) | 18 / 21 | 16 / 18 | 13–15 |
| orta / güçlü evrim | 0,88 / 1,19 | 1,0 / 0,88 | ~1 / ~2 |
| orta +YH / güçlü +YH 18:00 | %100 / %100 | %100 / %100 | — |

Bulgu: daha dik ikinci deneme (hp 900: 8, dmg 900: 6, N 12) oranları kıpırdatmadı (orta %56, güçlü %75; orta kart 15, orta evrim 0,69), yalnız evrimi düşürdü; geri alındı. Sıradan düşman can/hasar eğrisi Mülakat'ta kazanmayı belirleyen kol değil (temas tavanı `touchCap` 0,6 ölümü sınırlıyor; öğleden sonra hasarın çoğu boss ve temas tavanından). Orta hâlâ bandın üstünde. Açık: sonraki kol boss (`diff.boss`, `bosses.finalHp`) ya da `touchCap.hpPct`; kart sayısının kalan farkı zarf/ikramiye seçimlerinden (ekran 11–13, picks 16–18). Persona bandı (Pınar 4/4, Mahmut 1/4) ayrı iş.

**Mülakat zorluk ayarı, tur 3 (2026-12-19, Game Designer):** yalnız `survivor.json` Mülakat verisi; Hikâye ve FM aynı, kart temposu kuralları aynı. Kollar: boss canı `diff.boss` 3 → 6, mülakatçı `bosses.finalHp` 1,25 → 2, temas tavanı `touchCap.hpPct` 0,6 → 0,66 (tam sarılan kahraman tam candan en erken ~1,5 sn'de düşer; ≥ 1,5 sn şartı korunur). Ölçüm: `GATE_ROWS=Mülakat GATE_SKILL=0 GATE_FORM=0 GATE_YH=0 GATE_N=8 npm run balance:gate` (32 koşu/satır, gürültü ±9 puan), KIRMIZI 0. Ara ölçüm (yalnız boss ×1,5: `diff.boss` 4,5, `finalHp` 1,6) oranları kıpırdatmadı (orta %56, güçlü %72); boss canı tek başına yetmedi, temas tavanıyla birlikte orta banda indi.

| K0 (32 koşu/satır) | önce (tur 2) | sonra | hedef |
| --- | --- | --- | --- |
| zayıf 18:00 | %6 | %3 | %0–5 |
| orta 18:00 | %56 | %44 | %30–45 |
| güçlü 18:00 | %75 | %72 | %50–70 (sınırda, +2) |
| orta / güçlü kart (picks) | 16 / 18 | 14 / 19 | 13–15 |
| orta / güçlü evrim | 1,0 / 0,88 | 0,69 / 0,94 | ~1 / ~2 |
| orta persona (Pınar/Mahmut/İbrahim/Serkan) | Pınar 4/4, Mahmut 1/4 (16 koşu) | 6/8, 3/8, 3/8, 2/8 | — |
| güçlü persona (aynı sıra) | — | 6/8, 7/8, 6/8, 4/8 | — |

**Mülakat persona farkı (2026-12-19, Game Designer; Cenk: "karakter farkı"):** yalnız Mülakat verisi; Hikâye ve FM aynı, imza saldırısı ve kart temposu aynı. Kol: yeni `survivor.json dtkBy` (Mülakat'a özel persona alınan hasar çarpanı, `systems/interview.ts ivDtk`, FM `dtkBy` ile aynı desen; temas tavanından sonra da işler): Pınar 1,2 · Mahmut 1 · İbrahim 1 · Serkan 0,85. Ölçüm aynı komut (`GATE_ROWS=Mülakat GATE_SKILL=0 GATE_FORM=0 GATE_YH=0 GATE_N=8`, persona başına 8 koşu, gürültü ±2/8), KIRMIZI 0. Ara tur (Pınar 1,2 · Mahmut/İbrahim 0,95 · Serkan 0,8): orta 4/4/4/4 ama toplam %50 (hedef üstü); Mahmut ve İbrahim'in dokunuşu geri alındı.

| K0, 18:00'e ulaşma (Pınar/Mahmut/İbrahim/Serkan) | önce (tur 3) | sonra | hedef |
| --- | --- | --- | --- |
| orta persona | 6/8, 3/8, 3/8, 2/8 | 4/8, 3/8, 3/8, 3/8 | her biri %35–55 |
| orta toplam | %44 | %41 | %30–45 |
| güçlü persona | 6/8, 7/8, 6/8, 4/8 | 7/8, 6/8, 6/8, 3/8 | — |
| güçlü toplam | %72 | %69 | %50–70 |
| zayıf toplam | %3 | %3 | %0–5 |

Açık: güçlüde Serkan 3/8 geride kaldı (gürültü payı içinde, tek tur); bir sonraki Mülakat ölçümünde izlenir.

Bulgu: kayıpların yarısı temas, yarısı boss (orta: `can` saldırısı en büyük kaynak); ölüm genelde tam candan tek saat içinde. Açık: güçlü kart 19 (hedef 13–15) ve güçlü evrim 0,94 (~2) bu kollarla düzelmez (kart farkı zarf/ikramiye; evrim modes.json `evoRules`); orta evrim 0,69 bandın alt kıyısında. Persona bandı (orta Pınar 6/8, Serkan 2/8) ayrı iş.

**Mülakat evrim sayısı (2026-12-20, Game Designer; Cenk: "Evet, evrim"):** yalnız Mülakat verisi (`modes.json tierRules.iv`, `ivOnly`); Hikâye ve FM bayt bayt aynı, düşman/boss sayıları ve kart temposu aynı. Kol: evrim için gereken silah kademesi `tierRules.iv.evoLv` 5 → 4 (evrim yine yalnız 12:00 sonrası elit/boss zarfından, `evoRules.zarf` aynı). Neden: koşu dökümünde bot 5 silah yuvasına dağılıyor, silahlar mesai sonunda çoğunlukla 2–4. kademede; darboğaz zarf değil kademe. Ara tur (zarf kolu: `evoP.elite` 0,5 → 1, `evoOwnW` 3 → 5) evrimi kıpırdatmadı (orta 0,66, güçlü 0,78), geri alındı. Ölçüm: `GATE_ROWS=Mülakat GATE_SKILL=0 GATE_FORM=0 GATE_YH=0 GATE_N=8 npm run balance:gate` (32 koşu/satır, gürültü ±9 puan), KIRMIZI 0.

| K0 Mülakat | önce | sonra | hedef |
| --- | --- | --- | --- |
| evrim/run orta · güçlü | 0,63 · 0,97 | 0,94 · 1,41 | orta ~1 (0,7–1,6) · güçlü ~2 (1,3–2,5) |
| 18:00'e ulaşma zayıf · orta · güçlü | %0 · %41 · %63 | %0 · %41 · %69 | %0–5 · %30–45 · %50–70 |
| orta persona (Pınar/Mahmut/İbrahim/Serkan) | 5/8, 2/8, 4/8, 2/8 | 5/8, 2/8, 3/8, 3/8 | her biri %35–55 (±1/8) |
| seçim (picks) orta · güçlü | 17 · 19 | 17 · 19 | — |
| ilk 60 sn en çok kart · ekran arası en kısa · art arda ekran | 2 · 20,1 sn · 0 | 2 · 20,1 sn · 0 | ≤ 3 · ≥ 20 sn · 0 |

Açık: güçlü ~2'ye veriyle ulaşılmadı (1,41): güçlü bot kart seçimi ortayla aynı, fark yalnız hasar; bot değiştirilmedi. Güçlü ulaşma %69 bandın üst kıyısında, evrimi daha erken açmak (`evoRules.zarf.after`) ya da `evoP` 1 onu taşırabilir.

**Mülakat kesme hissi, tur 4 (2026-12-20, Game Designer; Cenk: "12'den sonra normal zombi bile kesilmiyor"):** yalnız `survivor.json` Mülakat verisi; Hikâye ve FM bayt bayt aynı, `dtkBy`/evrim/kırılabilir ve boss canı (`diff.boss` 6, `finalHp` 2) aynı. Zorluk candan sayıya: `diff.hp` 450/600/750/900: 2 · 3,4 · 4,8 · 7 → 1,1 · 1,3 · 1,45 · 1,7 (ortak taban 1 + t/300 ile çarpılır); `diff.xp` canla birlikte (450/600/900: 1,3 · 1,6 · 2,1 → 1,05 · 1,1 · 1,3; kart temposu aynı); öğleden sonra satır `min` +20–40 (canlı tavanı 220 ortak, aşılmaz), `gap` kısaldı, `fill` 0,25 → 0,4; stream/kuşatma/duvar `n` +%20–35 (süpürme `n` aynı: sıra eni telefonda görüşü kapatmasın). Ölçüm: `GATE_ROWS=Mülakat GATE_SKILL=0 GATE_FORM=0 GATE_YH=0 GATE_N=8 npm run balance:gate` (32 koşu/satır, gürültü ±9 puan), KIRMIZI 0. Vuruş sayısı geçici bot sayacıyla (`G.hit` sarmalı, commit edilmedi): öldürülen sıradan düşman başına isabet eden vuruş, üç profil birlikte.

| K0 Mülakat | önce | sonra | hedef |
| --- | --- | --- | --- |
| sıradan düşman başına vuruş 12 · 13 · 14 · 15 · 16:00 | 1,56 · 1,92 · 2,88 · 3,17 · 4,36 | 1,28 · 1,47 · 1,92 · 1,77 · 2,13 | 1–2 |
| zombi başına vuruş 12 · 14 · 16:00 (zombi canı) | 1,26 (37) · 1,65 (85) · 2,62 (197) | 1,16 (25) · 1,16 (40) · 1,27 (62) | 1–2 |
| saat başı devirme, 12:00–17:00 ortalaması | 205 | 281 | daha çok |
| 18:00'e ulaşma zayıf · orta · güçlü | %0 · %34 · %81 | %3 · %38 · %75 | %0–5 · %30–45 · %50–70 |
| 17:00 canlı düşman (medyan) | 219 | 215 | ~220 (tavan) |
| seçim orta · güçlü · ilk 60 sn en çok · ekran arası en kısa | 15 · 18 · 2 · 20,1 sn | 14 · 19 · 2 · 20,1 sn | 10–16 · ≤ 3 · ≥ 20 sn |
| evrim/run orta · güçlü | 1,0 · 1,1 | 0,9 · 1,1 | 0,7–1,6 · 1,3–2,5 |

Açık: güçlü %75 bandın 5 puan üstünde (önce %81); ekrandaki toplanmamış puan (`gemScr`) orta 14 → 25 (UYARI, önce de bant dışı): daha çok devirme daha çok yer puanı; birleştirme ya da mıknatıs ayrı iş. Zayıf bot 15:00 sonrası zombiyi hâlâ 2,5–3 vuruşta keser (DMGX 0,8).
