---
title: Denge şartnamesi (güç eğrisi, terfi ritmi, boss, zorluk)
owner: game-designer
status: draft
updated: 2026-12-02
---

# Denge şartnamesi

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

## 2. Ölçüm (bugün, origin/main `7af8a95`)

Bot `game/tools/balance.mjs` (dalda yeni kipler: `DMGX`, `DAY`, `VAC`, `TUNE`, `TRACE`, koşu başı saat kaydı). Kısa ve
tam mesai, Pzt h1 (`DAY=0`) ve Cum h3 (`DAY=14`), N = 8 tohum × 4 ana persona = 32 koşu/satır (gürültü: kazanma ±12
puan, iki satır farkı ±16). Sabah 09–12, öğle 12–15 (12:00 Hayro), öğleden sonra 15–18 (15:00, 16:30, 17:30, 17:55
boss'ları). Süreler gerçek sn (kısa mesaide oyun saati 33 sn, tamda 67 sn).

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

Kural: hedef profil × tempo × gün için; dışında kalırsa §7 kapısı uyarır. "Öğleden sonra" 15:00–18:00.

Gerekçe sütunu tek cümle; sayılar §2 tabanı ve §5 prototipinden. Ölçü birimi gerçek sn (oyuncunun hissettiği).

| Ölçü | Profil | Kısa mesai | Tam mesai | Gerekçe |
| --- | --- | --- | --- | --- |
| Terfi aralığı, sabah (09–12) | orta, güçlü | med 8–20 · en kısa ≥ 3 | med 12–30 · en kısa ≥ 3 | açılışta hızlı terfi kancası kalır |
| Terfi aralığı, öğle (12–15) | orta, güçlü | med 12–25 · en kısa ≥ 8 | aynı | geçiş: kurgu oturuyor |
| Terfi aralığı, öğleden sonra | orta, güçlü | med 18–35 · en kısa ≥ 15 | aynı | Cenk: 2–3 sn'de bir terfi akışı kesiyor; her kart anlamlı |
| Terfi aralığı, Fazla Mesai | hepsi | med 18–35 · en kısa ≥ 15 (18:00 açılış paketi hariç) | aynı | aynı kural |
| Saat başı terfi, öğleden sonra | orta, güçlü | ≤ 2 | ≤ 4 | aralık kuralının sonucu (oyun saati kısada 33 sn) |
| sv 18:00 | zayıf / orta / güçlü | ≥ 8 / 15–25 / 18–30 | ≥ 8 / 18–30 / 22–35 | güçlenme hissi kalır, 60 basamağın hepsi dolmaz |
| Boss ölüm süresi 12:00 (med / en kısa) | güçlü | 8–20 / ≥ 6 | 10–25 / ≥ 6 | giriş kalkanı tabanı korunur |
| Boss ölüm süresi öğleden sonra | güçlü | 12–30 / ≥ 6 | 15–35 / ≥ 6 | Cenk: öğleden sonraki boss sabahkinden belirgin güçlü |
| Boss ölüm süresi öğleden sonra | orta | 15–45 | 20–60 | boss bir sahne, saniyelik olay değil |
| Öğleden sonra boss devirme oranı | orta / güçlü | ≥ %50 / ≥ %70 | aynı | ödül çoğunlukla alınır; çekilen boss ödülsüz |
| Gün sonu kilidi (kayıpların 17:55 sonrası payı) | zayıf | ≤ %25 | ≤ %25 | saat durunca ölüm haksız hisseder |
| Kazanma Pzt h1 | zayıf / orta / güçlü | %35–55 / %85–100 / ≥ %95 | %10–30 / %80–100 / ≥ %90 | ilk hafta öğretir, zayıf yarı yarıya |
| Kazanma Cum h3 | zayıf / orta / güçlü | %15–35 / %70–95 / ≥ %90 | %5–20 / %65–90 / ≥ %85 | hafta rampası hissedilir |
| Öğleden sonra saat başı alınan hasar (maxHp) | orta / güçlü | %15–40 / %10–30 | %20–45 / %15–35 | tehdit var, ölüm değil |
| Öğleden sonra en düşük can p10 | orta / güçlü | 0,05–0,40 / 0,20–0,60 | aynı | en az bir "az kaldı" anı |
| Hasar kaynağı: tek boss payı | orta | ≤ %50 | ≤ %50 | bugün Performans Müdürü %64–80; tehdit tek kaynaktan gelmesin |
| Canlı sıradan düşman (ortalama) sabah / öğle / ös | hepsi | 10–60 / 100–220 / tavan | aynı | ekran boş kalmasın; tavan 220 tasarım |

Persona yayılımı (aynı satırda personalar arası kazanma farkı) ≤ 15 puan; Fazla Mesai için `overtime-mode.md` §9
bantları geçerli (medyan saat 21:00–22:30 zayıfta), bu belge yalnız terfi aralığını ekler.

## 5. İki istek: önerilen sayılar ve prototip ölçümü

Dört kol, birlikte (biri tek başına dengeyi bozuyor; ölçüm sırası aşağıda). Hepsi veride, Fazla Mesai'nin kendi
saat çarpanları ayrı kalır (terfi aralığı Fazla Mesai'ye de işler).

| Kol | Veri (prototip) | Sayı | Ne yapar |
| --- | --- | --- | --- |
| A. Terfi aralığı tabanı | `promogap.json` | `min 3 · from 3 · per 2 · max 18` | ekran kapanınca sonraki terfi en erken max(3, min(18, (sv − 3) × 2)) sn; arada dolan puan bekleyen terfi olur (bugünkü `pendingLv` kuyruğu, taşan puan yarım seviyede kesilir) |
| B. Boss saat rampası | `bossramp.json` | `t0 300 · T 600 · max 3 · w { gm 0,25, m55 0 }` | 12:00 değişmez; 15:00 ×1,5, 16:30 ×1,75, 17:30 GM ×1,2; Son Dakika Müdürü değişmez |
| C. Sıradaki toplantı | `bossramp.json leave` | `next: true · skip [gm, m55]` | sonra doğan başka türden boss gelince önceki ödülsüz çekilir; boss'lar üst üste binmez (GM ve Son Dakika Müdürü günü kapatır, çekilmez) |
| D. Kalabalık tehdidi | `bossramp.json edmgT` | `300` | sıradan düşman temas hasarı × (1 + t/300): 09:00 ×1, 12:00 ×2, 18:00 ×4 |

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

**Engineer kabulü (İbrahim):** (1) Sayılar §6 `balance.json`'a (`promo.gap`, `boss.ramp`, `boss.leave`, `enemy.touchT`);
saf fonksiyonlar `promoGap(sv)`, `bossRamp(t, tür)`, `leaveNow(boss, bosslar, tempo, rt)`, `touchRamp(t)` + Vitest
(prototipte yazıldı: `systems/promo-gap.ts`, `systems/boss-ramp.ts`). (2) Uygulama yerleri: `GameScene.finishPick`
(`lvlReady`), `GameScene.spawn` (boss canı; Fazla Mesai hariç), `bossAI` başı (çekilme; Fazla Mesai ve segment hariç),
temas hasarı satırı (Fazla Mesai hariç). (3) Çekilen boss karneye işlenmez, ödül düşmez (Kısa Toplantı ile aynı yol).
(4) Görünürlük: çekilmede başlık + alt satır (bugün Kısa Toplantı'nın onaylı alt satırı; başlık metni Narrative'e),
terfi bekleme göstergesi (UX, Erhan: bar dolu + kısa geri sayım ya da nabız). (5) Bot: §7 hızlı kapı yeşil.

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
varsa çıkış kodu 1. Hedefler `game/tools/balance-targets.json` (Bedo'nun; §4 ile aynı sayılar). Çıktının sonunda
satır sayısı, N ve gürültü payı.

**Nasıl kurulur (Engineer).** (1) `balance.mjs`'in dalda eklenen kipleri (`DMGX`, `DAY`, `VAC`, `TUNE`, `TRACE`, saat
başı kayıt, terfi anları, boss doğuş saati) main'e girer. (2) `game/tools/balance-gate.mjs`: satır listesi + hedefler,
`balance.mjs`'i `DUMP` ile en çok 4 paralel çağırır (makinede başka bot varsa bekler), sonuçları değerlendirir. (3)
`vite preview` (derlenmiş sürüm) üstünde koşar; `TUNE` yalnız geliştirme sunucusunda (varyant denemesi), kapıda yok.

**Maliyet ve yeri.**

| Kip | Satır | Koşu | Süre (4 paralel, bu makine) | Ne zaman |
| --- | --- | --- | --- | --- |
| `balance:gate` (hızlı) | 3 profil × 2 tempo × 2 gün = 12 | N=2 × 4 persona = 96 | ~12–15 dk | denge/veri değişikliği merge'ünden önce (CEO) |
| `balance:gate --full` | aynı 12 + Fazla Mesai 2 | N=8 × 4 = 384 + 24 | ~60–75 dk | haftalık ya da büyük denge işinde |

Hızlı kipte kazanma oranı gürültüsü ±30 puan: orada yalnız sağlam ölçüler kırmızı verir (terfi aralığı en kısa ve
medyan, boss süresi en kısa ve medyan, sv); kazanma oranı yalnız uyarı. `--full`'da hepsi. **`npm run check`'e
girmez:** check bugün birkaç dakika, kapı en az 12 dk ve tohum gürültüsü taşır; check'i kırmızıya boyayan gürültü
herkesin işini durdurur. Kural: `data/` altındaki denge JSON'una ya da §6 kod yerlerine dokunan iş, merge'den önce
hızlı kapıyı yeşil gösterir (raporda satır).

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
6. Telefonda his kontrolü: Cenk kısa ve tam mesaiyi prototip dalında oynar (`design/difficulty`).
