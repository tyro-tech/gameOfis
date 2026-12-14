---
title: Parametrik terfi temposu, 3 kademe ve gem şansı (Kart T30b)
owner: game-designer
status: draft
updated: 2026-12-14
---

# Parametrik terfi temposu (Kart T30b)

Bu belge bir öneri ve ölçüm. Oyunda bir şey değişmedi. Uygulama Cenk onayından sonra yapılacak (Engineer). Girdi:
`docs/design/research/2026-12-12-xp-and-level-pacing.md` (T30a). Prototip yalnız yerel worktree'de duruyor
(`design/t30-pace`, push yok). Yama: `t30b-prototype.patch` (CEO'nun notlar klasöründe).

**Sonuç tek cümlede:** ilk 60 sn'de 3 kart, mesai başına 12–13 kart (bugün 20–21), ekrandaki gem %55–60 az; ölüm
oranı her profil × günde bugünün ±5 puanı içinde, öğlen boss'u bugünden %10–25 kısa (64 koşu/satır, 6. tur).

![Kart ve güç eğrisi, önce/sonra](2026-12-12-parametric-progression/t30-curves.png)

## 1. Formül: seçim bütçesinden eşik

Tasarımcı üç sayı seçer, eşik bunlardan geriye hesaplanır. Bugünkü `base + lin + quad·(l−1)^pow` eğrisinin yerini alır.
Erken indirim (`xp.need.early`) kalkar; ilk kartı artık `t1` belirler.

- **Kart anları** (gerçek sn): ilk E kart `early` aralıklarıyla gelir (öneri 16, 18, 22 → τ 16, 34, 56). Kalan N − E
  kartın aralıkları g₂'den `gLate`'e doğrusal ilerler, τ_N = `T`. Buradan g₂ = 2(T − ΣE)/(N − E) − gLate çıkar.
  N'den sonraki her kart `gLate` aralıkla gelir. `early` yoksa tek eleman `[t1]` sayılır.
- **Gelir modeli** (botla ölçülür): I(τ) = a + b·τ, birimi puan/gerçek sn. Devirme puanını sayar, maaşı saymaz.
- **Eşik:** `need(l) = round( ∫[τ_{l−1}, τ_l] I dτ / (1 − s·g_l) × wall[l] )`.
  - s = `xp.salary.frac / xp.salary.T`: maaş, saniye başına bar oranı olarak. İlk kartta maaş sayılmaz.
  - g_l: l. kartın aralığı.
  - Paydadaki terim maaşın o aralıkta dolduracağı payı düşer (en az 0,35).

Kod (prototip): `game/src/data/index.ts` `budgetNeed()`; `budget.on` 1 iken `xpNeed` onu kullanır. Metrobüs eğitimi
eski eğride kalır.

### Düğmeler (`balance.json` → `xp.budget`)

| Düğme | Önerilen | Anlamı |
| --- | --- | --- |
| `on` | 1 | 0: eski eğri (geri dönüş) |
| `N` | 9 | Hedef terfi kartı sayısı (`T` anına kadar). Boss zarfları buna eklenir (~3–4) |
| `early` | [16, 18, 22] | İlk kartların aralıkları, gerçek sn. Cenk: "ilk 60 saniyede kart 2-3 olabilir" |
| `t1` | 35 | Yalnız `early` yoksa kullanılır |
| `gLate` | 40 | N. karttaki aralık, gerçek sn. Aralarda zarf kartı da çıktığı için oyuncunun gördüğü aralık daha kısa |
| `T` | 320 | N. kartın anı: mesainin ortalama gerçek süresi (boss dahil ~5–5,5 dk) |
| `inc.a`, `inc.b` | 1,85 · 0,052 | Gelir modeli. Ekonomi değişince botla yeniden ölçülür (§5) |
| `walls` | `{}` | Seviye → eşik çarpanı (ör. `{"6": 1.5}`). Bu turda kapalı, ölçülmedi |

Kısıt: hızlı kartlardan sonra aralık birden açılır (g₂ 48 sn). `gLate`, g₂'den çok küçük olursa eşik seviyeyle azalabilir
(N 9, gLate 36 ile 1315 → 1281 çıktı). Birim testi monotonluğu yakalamalı (§7).

Önerilen düğmelerle eşikler: 36, 75, 130, 801, 1030, 1206, 1337, 1432, 1496, 1674… Bugünkü eşikler 3, 13, 29, 54, 77,
106… 270 (sv 10)… 1106 (sv 20). 3. karttan sonraki sıçrama bilerek: "ilk kartlar hızlı, sonra tempo yavaşlar".

## 2. Kademe: silah ve pasif 3 kademe

- **Silah:** 5 seviye 3 kademeye iner. Kademe dizileri bugünkü sv 1, 3 ve 5 değerleri. Son kademe bugünkü sv 5 ile
  aynı, yani toplam güç değişmez; her yükseltme iki eski adıma denk gelir. `promo.maxLv` 3.
- **Pasif:** son kademe bugünkü sv 5'e eşitlenir (`promo.pasMaxLv` 3):
  - Doğrusal pasiflerde artış ×5/3: Hız 10 → 16,7 %, Toplama 35 → 58 %, Alan ve Hasar 12 → 20 %, Can yenileme 0,3 → 0,5 /sn.
  - Bekleme (çarpımsal) −8 → −13 %.
- **Evrim:** `promo.evoLv` 3 olarak kalıyor, artık "son kademe + eş pasif" demek. Yükseltme sayısı aynı (2). Yalnız
  kart azaldığı için evrim seyrekleşiyor; telafi için `promo.evoOwnW` 4 → 8. Kapı hedefi `evoRun` 0,8 → 0,5
  (CEO kararı): evrim daha nadir, daha anlamlı.
- **Karakter kiti stat basamağı** her terfide işliyor (`kits.json` `stat.per`). Terfi azalınca bu güç fark edilmeden
  düşüyordu. `per` ×1,7 yapıldı, `cap` değişmedi (CEO onaylı).

## 3. Drop: gem şansı, değer korunur (`balance.json` → `drop`)

- Düşme şansı p = min(1, `p0` + `pXp`·(xp − 1)). xp, `ed.json`'daki tip değeri. Önerilen `p0` 0,4 ve `pXp` 0,2:
  - zombi, yalaka, sinek (xp 1): %40
  - mail, bot (2): %60
  - fikir, dakika (3): %80
  - xp 4 ve üstü: %100
  - Boss her zaman düşürür.
- Düşmeyen puan kasaya girer. Sonraki gem kendi değerine ek olarak kasadan en çok `take`·v (0,8) alır. Kasa
  `bigAt`·v'yi (8) geçince bütün kasa tek bir **büyük gem** olur (turuncu, ×`bigScale` 1,6). Toplam puan korunur; yalnız
  mesai bitince kasada kalan kısım kaybolur.
- Ayrı RNG akışı kullanılıyor (`streamRng(seed,'drop')`): kart ve olay zarlarını kaydırmıyor.

## 4. Önce / sonra (6. tur, son)

Komut: `SVMAX=3 node game/tools/balance-gate.mjs --full`, `targets.full.n` 16 ve `ot.n` 6: profil × gün başına 64 koşu
(16 tohum × 4 persona), Fazla Mesai 24 koşu. İki worktree'de aynı tohumlar:

- Önce: `origin/main` 5176412.
- Sonra: öneri (6. tur): §1–3 + `boss.hpW.kuyruk` 0,6 + `pace.quick.bossHp` 1,35 + `pace.quick.bossDmg` 0,85 +
  `enemy.hpT` 300.

Botun döküm alanları yerel olarak eklendi: kart anları, gem sayısı (`G.onScreen`), 5 sn'de bir toplam hasar.
Gürültü: 64 koşuda ölüm oranının standart hatası ±5–6 puan.

| Satır | İlk 60 sn kart (med/maks) | Kart/dk ilk 3 dk | Kart/dk genel | Kart/run | İlk evrim dk (oran) | Ölüm | Öğlen boss sn | Güç sonu (hasar/sn) | Ekrandaki gem ort. (p90) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Pzt orta | **5/7 → 3/3** | 3,95 → 2,10 | 3,61 → 2,17 | 21 → 12 | 3,0 (84 %) → 3,8 (53 %) | 14 → 19 % | 16,9 → 13,6 | 1029 → 708 | 13,3 (19) → 6,0 (9) |
| Pzt güçlü | **5,5/7 → 3/3** | 4,04 → 2,18 | 3,72 → 2,27 | 20 → 12 | 3,1 (84 %) → 3,2 (53 %) | 12 → 17 % | 13,2 → 11,1 | 1216 → 1028 | 14,0 (22,5) → 5,8 (8,5) |
| Cum h1 orta | **6/7 → 3/3** | 4,02 → 2,12 | 3,50 → 2,12 | 21 → 13 | 2,6 (77 %) → 3,3 (48 %) | 27 → 31 % | 20,7 → 17,5 | 1138 → 857 | 12,7 (16) → 5,7 (7) |
| Cum h1 güçlü | **6/7 → 3/3** | 4,10 → 2,16 | 3,65 → 2,29 | 21 → 13 | 2,6 (78 %) → 3,6 (55 %) | 22 → 20 % | 14,9 → 13,2 | 1416 → 1050 | 13,8 (18) → 6,0 (8,5) |
| Cum h3 orta | **6/7 → 3/3** | 4,10 → 2,07 | 3,55 → 2,03 | 20,5 → 12 | 2,4 (75 %) → 3,7 (48 %) | 52 → 55 % | 24,3 → 17,9 | 1421 → 1062 | 13,4 (18) → 5,2 (7) |
| Cum h3 güçlü | **6/7 → 3/3** | 4,31 → 2,08 | 3,80 → 2,13 | 21 → 13 | 1,9 (72 %) → 3,3 (47 %) | 38 → 33 % | 18,7 → 14,1 | 1681 → 1217 | 15,3 (19,5) → 6,4 (8) |
| Zayıf (Pzt / Cum h1 / Cum h3) | 5/5/4 → 2/2/2 | 3,2 → 1,7 | 2,9 → 1,6 | 9–11 → 5–6 | az örnek | 97/100/100 → 86/95/97 % | 40/39/58 → 28/36/54 | – | 11,5 → 5,1 |
| **Fazla Mesai orta** | 8/9 → 6/6 | 4,67 → 3,17 | 3,48 → 2,55 | 26 → 24,5 | 1,8 → 2,5 | saat medyanı 4 → 6; 24:00 0 → 0 | – | ölçülmedi | 8,0 (12,5) → 7,0 (12) |
| **Fazla Mesai güçlü** | 9/9 → 6/6 | 4,78 → 3,22 | 3,58 → 2,64 | 28,5 → 24 | 1,7 → 3,7 | saat medyanı 4,5 → 6; 24:00 0 → 0 | – | ölçülmedi | 8,4 (13) → 7,6 (15,5) |

**Hedefler:**
- İlk 60 sn'de 2–3 kart: tuttu (orta/güçlü medyan 3, en çok 3).
- Kart/run ~13: 12–13, bugünün %60'ı.
- Zorluk nötr: Pzt orta +5, güçlü +5 (sınırda, ±5); Cuma h1 +4 / −2, h3 +3 / −5 (±8). Tuttu.
- Öğlen boss'u en çok +%15: bütün satırlarda kısaldı (−%11 … −%26).
- `evoRun` ≥ 0,5: orta/güçlü 0,53–0,61. Tuttu.

**Saat 6 duvarı (Fazla Mesai):** saat 6'ya ulaşan koşu orta 8/24 → 13/24, güçlü 11/24 → 17/24; 24:00'e yine kimse
çıkmıyor. Duvar yerinde, ama ona daha çok koşu varıyor: Fazla Mesai biraz kolaylaştı. Fazla Mesai'de ilk 60 sn'de 6 kart
geliyor (gelir daha yüksek); bu modun kendi bütçesi açık kaldı (§6).

**Öğleden sonra boss'u** yerinde: Pzt orta 18,3 → 18,7 sn, Cum h3 orta 23,1 → 23,9 sn.

**Güç ölçüsü karışık:** düşman canı da düştüğü için (`enemy.hpT` 220 → 300) "verilen hasar/sn" kısmen hedef arzını
ölçüyor. Run sonu güç %70–85; zorluk ölüm oranıyla nötr.

### Turlar (aynı komut, aynı tohum)

| Tur | Değişiklik | Kart/run orta Pzt | İlk 60 sn | Ölüm orta Pzt / Cum h1 / Cum h3 |
| --- | --- | --- | --- | --- |
| Önce (N 16) | – | 21 | 5 | 14 / 27 / 52 % |
| 1–3 (N 8) | N, gelir, `hpT`, `bossHp`, `evoOwnW` denemeleri | 11–15,5 | 1 | 25–38 / 44–56 / 53–75 % |
| 4 (N 8) | t1 35, kit `stat.per` ×1,7, `bossDmg` 0,85 | 13 | 1 | 28 / 34 / 47 % |
| 5 (N 16) | 1. → 2. terfi ≥ 30 sn, `hpW.kuyruk` 0,6 | 13 | 1 | 25 / 41 / 53 %; öğlen boss +%25 |
| 6a (N 16) | `early` [16, 18, 22], `gLate` 40, 30 sn kuralı kalktı, ilk terfide garanti kademe, `bossHp` 1,2 | 13 | 3 | 16 / 20 / 30 %: fazla kolay |
| **6 (öneri)** | 6a'dan garanti kademe kalktı, `bossHp` 1,35 | 12 | 3 | 19 / 31 / 55 % |

İlk terfide garanti silah kademesi ve "1. → 2. terfi ≥ 30 sn" kuralı ölçüldü, öneride yok: ilk üç hızlı kart öğlen
boss'unu zaten hızlandırıyor, kural da 2–3 kart hedefiyle çelişiyordu.

## 5. Gelir modelinin bakımı

`inc.a` ve `inc.b` şu ölçümle bulunur: kapının orta ve güçlü Pzt satırlarında, gerçek süreye göre birikimli puan
(seviyeden eşik toplamıyla) eksi maaş, doğrusal fit. Ekonomi değişirse (`pace.xp`, `enemy.gemT`, dalga) yeniden ölçülür.

Bugün maaş dahil toplam gelir yaklaşık 2,2 + 0,064·τ puan/sn. Maaş hariç ilk tahmin 1,6 + 0,045 idi. 1. turda
gerçekleşen seviye N'yi %15 aştı; bekleyen kart azalınca puan kaybı da azaldığı için. Bu yüzden ×1,15 düzeltildi.

## 6. Açık kalanlar

1. **Fazla Mesai bütçesi (T38, 2026-12-13, uygulandı):** `balance.json` → `xp.budget.ot` yalnız yazılan alanlarla
   ana bütçeyi ezer (kod `xp-budget.ts` `otNeed` / `otNoSalary`; `GameScene` `need`, `xpNext` ve maaş satırı).
   Kök neden: başlıktan girişte ilk 3 kart başlangıç paketi (`overtime.json` `starter` 3, 0–5. sn), üstüne gün
   bütçesinin 16 / 34 / 56 sn terfileri = 60 sn'de 6 kart. Başlangıç paketi kalır (ilk dakikanın 3 kartı o); ilk
   terfi 60. sn'den sonra.

   | Kol | Değer | Neden |
   | --- | --- | --- |
   | `ot.early` | 64, 22, 26 | ilk terfi 60 sn dışında, sonra gündeki gibi kısa aralık. N 9 ve T 320 aynı: N sonrası eşikler gün bütçesiyle aynı (mesai sonundan giriş ve geç oyun gücü değişmez) |
   | `ot.walls` | `{ "1": 1,6 }` | yalnız 1. seviye eşiği 225 → 360; Fazla Mesai'nin ilk dakikası maaşsız ~4–9 puan/sn |
   | `ot.noSalary` | 60 | Fazla Mesai'nin ilk 60 gerçek sn'sinde maaş yok. Maaş eşikle orantılı (`frac × xpNext / T`), duvarı boşa çıkarıyordu: 2,7 duvar maaşla ilk terfiyi ancak 48–72. sn'ye itti. 60 sn'den sonra maaş güvenlik ağı geri gelir (1. terfiye kadar maaşsız denemede en geç ilk terfi 541 sn, orta saat 204) |
   | `overtime.json` `dmgStep` | 0,36 → 0,34 | az kartın güç açığına önden telafi (yalnız Fazla Mesai, T35 kolu) |

   Ölçüm (`balance.mjs MODE=overtime ENTRY=title N=6` × 4 persona, S0 1 ve 101, 48 koşu/satır; saat = 18:00'den
   dakika medyanı):

   | Satır | Önce (9afc752) | Sonra (T38) |
   | --- | --- | --- |
   | orta saat medyanı (S0 1 / 101 / hepsi) | 240 / 229 / 230 | 230 / 240 / 235 |
   | güçlü saat medyanı | 349,5 / 240 / 278 | 240 / 235 / 240 |
   | 24:00'e varan, orta / güçlü (48'de) | 7 / 14 | 8 / 7 |
   | pick60 medyan (en çok) | 6 (6) | 3 (4) |
   | koşu başı kart, orta / güçlü | 18 / 21,5 | 18,5 / 18 |
   | ilk terfi (gerçek sn) en az / p10 / medyan / en geç | 21 / – / 26 / 36 | 59,65 / 67,7 / 78,9 / 117 |

   Kabul edilen iki sınır (CEO 2026-12-13): 96 koşunun 2'sinde 4. kart 59,65. sn'de (60 sınırının 0,35 sn içi);
   ilk terfi p90 ~100 sn, en geç 117 sn (15 / 96 koşu > 100 sn; başlangıç paketi ilk 5 sn'de 3 kart verir). İkisi
   birbirine karşı: duvar ya da `noSalary` büyürse geç uç uzar. Gün / hikâye temposu değişmedi (`xpNeed` `ot`
   okumaz; birim testi `xp-budget.test.ts`).
2. **Pzt ölüm +5 puan** hedefin tam sınırındaydı. Üretim kapısında (T30g) +10'a çıktı; `pace.quick.bossDmg` kolu
   (0,85 → 0,8 → 0,75) çözmedi. T30h kolu ve ölçümü: §6.5.
3. **Kapı hedefleri (T30g, `balance.json` → `targets`; ed6701c).** N'ye ve 3 kademeye göre güncellendi:

   | Ölçü | Satır | Eski | Yeni |
   | --- | --- | --- | --- |
   | `full.n` / `full.ot.n` | --full | 8 / 3 | 16 / 6 |
   | `sv` | zayıf / orta / güçlü | ≥ 8 / 15–25 / 18–30 | ≥ 5 / 9–14 / 10–16 |
   | `sv5` → `svMax` (son kademedeki silah) | orta, güçlü | ≥ 1 | ≥ 1 |
   | `evoRun` | orta | ≥ 0,8 | ≥ 0,5 |
   | `gapAmMed` | orta, güçlü | 8–20 | 14–26 |
   | `gapNoonMed` | orta, güçlü | 12–25 | 25–50 |
   | `gapNoonP10` | orta, güçlü | ≥ 8 | ≥ 12 |
   | `gapPmMed` | orta, güçlü | 18–35 | 20–40 |
   | `gapPmMin` (taban (sv − 3) × 1,5) | orta, güçlü | ≥ 12 | ≥ 6 |
   | `gapOtMin` (Fazla Mesai) | orta, güçlü | ≥ 6 | ≥ 3 |
   | `pick60` (yeni: ilk 60 sn kart) | orta, güçlü | – | 2–3 |
   | `picks` (yeni: mesai başı kart) | orta, güçlü | – | 10–16 |
   | `gemScr` (yeni: ekrandaki gem, bugünün ~%70'i) | orta, güçlü; Cum h3 | – | 7,5–11; 9,5–15 |

4. Ölçülmedi:
   - FPS ve telefondaki gerçek nesne sayısı. Bot yalnız gem sayıyor; gem sayısı %55–60 düşüyor.
   - Kuyruk rozeti varyantı (bu turun dışında).
   - Tadil (`faz2.mod.lv` 3 artık son kademe) ve imza değiştiricisi açılış seviyeleri.
   - Duvar seviyeleri (`walls`). Hikâye'nin 3. hafta finali.

### 6.5 T30h: Pazartesi kolu (2026-12-13)

**Kök neden.** T30g sonrası Pzt orta kayıplarının hepsi öğleden sonra boss sahadayken (t 433 / 567 / 700) ve
çoğu 13:00 **Performans Müdürü** (`can`) altında: Mahmut 10–12, İbo 3–6 kayıp (T30g öncesi İbo 0). Kart azalınca
13:00'te sv 5–8'le boss devrilemiyor, saat duruyor, hasar birikiyor. bossShare'in anahtarı da `can` (%57–59). GM
mail mermisi öğleden sonra hasarının çoğu ama öldürmüyor. Düz `bossDmg` kolu (0,85 → 0,75) zayıf kaldı: boss tüm
günlerde aynı oranda yumuşuyor, Pzt orta yalnız 1–2 puan.

**Kol (yalnız `balance.json`, kod yok):**

| Düğme | Önce | Sonra | Etki |
| --- | --- | --- | --- |
| `pace.quick.bossDmg` / `day.bossDmg` | 0,8 / 0,04 | 0,64 / 0,1125 | Pzt boss hasarı −%20, Cuma aynı (0,928) |
| `pace.quick.bossHp` / `day.boss` | 1,35 / 0,09 | 1,15 / 0,1491 | Pzt boss canı −%15, Cuma aynı (1,836) |
| `boss.dmgW.can` | 0,85 | 0,6 | Performans Müdürü hasarı −%29 (her gün) |
| `pace.quick.bossDmgWk` | yok | 3. haftadan ×1,15 | `can` kesintisinin Cum h3'teki fazlasını geri alır |

Salı–Perşembe ara değerler biraz yumuşadı (Çar boss hasarı 0,864 → 0,784); kapı bu günleri ölçmüyor. Kart temposu ve
gem payı değişmedi (`picks` 12–13, `pick60` 3, `gemScr` 8,2–10,3).

**Ölçüm** (`balance:gate --full`, N 16 × 4 persona = 64 koşu/satır, iki tohum seti `GATE_S0` 1 ve 101; ölüm = 1 −
kazanma, iki tohumun ortalaması; gürültü satır başı ±5–6 puan). "T30g öncesi" b6dd24c, "önce" ed6701c (canlı). Cum h3
"sonra" `bossDmgWk` dahil ayrı koşu (aynı tohumlar); diğer satırlarda `bossDmgWk` etkisiz (1. hafta).

| Satır | T30g öncesi ölüm | Önce (ed6701c) | Sonra (T30h) | Sonra − T30g öncesi |
| --- | --- | --- | --- | --- |
| Pzt zayıf | %93,6 | %81,3 | %56,2 | −37,4 |
| **Pzt orta** | **%14,6** | **%24,8 (+10,2)** | **%12,5** | **−2,1** |
| Pzt güçlü | %15,4 | %12,5 | %5,5 | −9,9 |
| Cum h1 zayıf | %99,2 | %94,7 | %93,8 | −5,5 |
| Cum h1 orta | %31,9 | %30,4 | %31,3 | −0,7 |
| Cum h1 güçlü | %24,8 | %21,0 | %22,7 | −2,1 |
| Cum h3 zayıf | %100 | %98,5 | %98,4 | −1,6 |
| Cum h3 orta | %54,0 | %49,0 | %46,9 | −7,2 |
| Cum h3 güçlü | %39,4 | %32,7 | %39,1 | −0,4 |

Pzt orta bossShare %59 / %57 → %42 / %43 (hedef ≤ %50). Ara adaylar (yalnız Pzt orta, iki tohum, ölüm): yalnız hasar
eğrisi %19,5; yalnız can eğrisi %21,1; ikisi %18,0; hasar 0,56 %19,6; ikisi + `can` 0,7 %13,3 (bossShare %53);
ikisi + `can` 0,6 %12,5 (seçilen). Cum h3 telafisi: `bossDmgWk` yok −12,6 / ×1,15 −7,2 / ×1,25 −6,3 (orta).

**Yan etkiler, açık:**
- Pzt zayıf kazanma %17–20 → %44 (hedef %30–60, KIRMIZI'dan çıktı); Pzt güçlü %94 (hedef 75–100). İkisi bantta ama
  T30g öncesine göre belirgin kolay: Pazartesi öğretici gün, bilinçli.
- Pzt orta kazanma %86–89, bandın (60–85) hemen üstü (UYARI); T30g öncesi de %83–88'di.
- Pzt boss süresi kısaldı: orta `bossPmMed` 17,8–19,8 (alt sınır 18, UYARI), güçlü `bossPmMin` 7,2 (alt 8, UYARI).
- Mahmut hâlâ kayıpların çoğu (Pzt orta 5–7 / 16): persona düzeyinde ayrı iş.
- Ölçülmedi: 2. hafta ve 3. haftanın Pzt–Per günleri (`bossDmgWk` 3. haftanın her gününe uygulanır).

### 6.6 T35: ekonomi uyumu ve Fazla Mesai bütçesi (2026-12-13)

T30g'de koşu başı kart 20–21 → 12–13 oldu; mesai sonu seviyesi ~21,5 → ~13,5 (×0,63). Seviyeye bağlı iki ekonomi
kolu aynı oranla ölçeklendi; Fazla Mesai ayrı bütçe yerine düşman kolu ile T30g öncesi saat medyanına döndü.

| Kol | Önce | Sonra | Gerekçe |
| --- | --- | --- | --- |
| `career.json` `at` | 1, 3, 6, 10, 15, 20 | 1, 2, 4, 6, 9, 13 | × 0,63, yuvarlak; son unvan yine mesai sonunda |
| `meta.ts` `PAY_PER_LV` (gün sonu primi, seviye başı) | 1,5 | 2,4 | 21,5 × 1,5 ≈ 13,5 × 2,4 ≈ 32 ₺ taban; haftalık kazanç aynı |
| `kits.json` Mahmut `stat.per` (can) | 3,4 | 4 (tavan 40) | küsurat yok ("Can +4"); tavana sv 11'de varır |
| `overtime.json` `hpStep` / `dmgStep` | 0,4 / 0,13 | 0,7 / 0,36 | saat başı düşman canı ve temas hasarı |
| `overtime.json` `bossHpStep` / `bossDmgStep` | 0,45 / 0,13 | 0,65 / 0,22 | saat başı boss canı ve hasarı |
| `overtime.json` `bossDmgBy.gm` | 1,5 | 1,8 | 22:00 Genel Müdür eleği (dağılım iki tepeli: 22:00 ya da 24:00) |

**Neden düşman kolu, xp değil:** Fazla Mesai'ye özel eşik çarpanı `GameScene` (`need`) kodu ister; o dosya bu turda
başka oturumda. Kart temposu (ilk 60 sn 3 başlangıç + 3 terfi = 6 kart, koşu başı ~24) değişmedi; §6.1 ayrı bütçe
açık kalır (Engineer: `xp.budget.ot` çarpanı, `need` içinde `g.ot` iken).

**Ölçüm** (`balance.mjs` doğrudan, `MODE=overtime ENTRY=title N=6` × 4 persona = 24 koşu/satır; saat = 18:00'den
dakika, medyan; gürültü yüksek: dağılım 229–240 ile 349–360 arasında iki tepeli, medyan tek koşuyla sıçrar).

| Satır | T30g öncesi | Önce (2f72077) | Sonra S0 1 | Sonra S0 101 | ≤ 22:00 (48 koşu) | 24:00'e varan (hedef T9) |
| --- | --- | --- | --- | --- | --- | --- |
| Fazla Mesai orta | ~240 | 350 | 240 | 229 | 31 / 48 | %15 (%10–20) |
| Fazla Mesai güçlü | ~350 | 350 | 350 | 240 | 24 / 48 | %29 (%20–30) |

Ara adaylar (S0 1, orta medyan): `hpStep`/`dmgStep` 0,5/0,22 → 350; + boss 0,6/0,2 → 349; 0,8/0,4 + boss 0,7/0,25 →
235 ama güçlü 240 (fazla); 0,7/0,36 + boss 0,65/0,22 (gm 1,5) → orta 240/349 sınırda (12/24); 0,75/0,38 → 350
(gürültü); seçilen gm 1,8 eklemesi.

**Gün satırları** (`balance:gate --full`, S0 1, 64 koşu/satır; yalnız Mahmut can basamağı gün içi değişikliği; ölüm
oranları §6.5 "sonra" ile gürültü içinde): Pzt orta %10,9 (Mahmut 5 / 16, önce 5–7), Pzt güçlü %9,4, Cum h1 orta
%32,8, Cum h3 orta %48,4, Cum h3 güçlü %39,1. Kart temposu ve gem bozulmadı: `picks` 12–13, `pick60` 3, `gemScr`
8,2–10,4. Kapının kalan KIRMIZI'ları (`enemyNoon`, `hurtPm`, havuz `spread`, Pzt orta kazanma %89) bu turdan önce de
vardı; Mahmut havuz payı hâlâ en düşük (orta 14 / 48): persona düzeyinde ayrı iş.

Açık: Fazla Mesai güçlü medyanı iki tepenin sınırında (240 / 350); `gapOt` 27–28 sn bantta. Ölçülmedi: Fazla Mesai'ye
mesai sonundan (`ENTRY=stay`) giriş.

## 7. Uygulama: dosyalar (Engineer) ve kabul ölçütü

Veri (Game Designer):
- `balance.json`: `xp.budget` (`early` dahil), `drop`, `boss.hpW.kuyruk` 0,6, `promo.maxLv`, `promo.pasMaxLv`, `promo.evoOwnW`, `pace.quick.bossHp` ve
  `pace.quick.bossDmg`, `enemy.hpT`, `targets`.
- `wd.json`: 5'lik diziler [1, 3, 5] kademeleri.
- `pd.json`: `num.per`.
- `kits.json`: `stat.per` (kits.json Bedo listesinde değil, sahibi onaylamalı).

Kod (Engineer):
- `data/index.ts`: `budgetNeed` (`early` dizisi).
- `systems/balance.ts`: tipler ve şema listesi; `xp.need.early` kalkınca şema testi.
- `systems/progression.ts`: `MAX_LV` ve `PAS_MAX_LV` veriden; silah ağırlığı `2.2 + 0.9·lv` 3 kademe için yeniden.
- `systems/kits.ts`: `imzaLv` sabit 5 yerine `MAX_LV`.
- `GameScene.ts` `dropGem`.
- `systems/playtest-metrics.ts`: `sv5` → `svMax`.
- `tools/balance.mjs`: döküm alanları `pickT`, `gem`, `dmgS`, `evoRt`. Kalıcı olsun, sonraki denge turları kullanır.

UI ve metin:
- Kart ekranında kademe "Sv 2/5" yerine "Kademe II/III". UX ve Narrative bakar.
- Pasif yüzdeleri `card-num.ts` üzerinden kendiliğinden güncellenir.
- Büyük gem için yeni metin yok.

Kabul ölçütleri:
- `budgetNeed` birim testi:
  - Eşik monoton artar.
  - `on` 0 iken eski eğri birebir döner.
  - Varsayılan düğmelerle τ = 16, 34, 56 ve τ_N = T.
- `dropGem` birim testi: 10 000 sahte ölümde toplanan puan + kasa = toplam puan (±0); büyük gem `bigAt` eşiğinde çıkar.
- `npm run balance:gate -- --full`, yeni hedeflerle:
  - Orta ve güçlü satırlarda ilk 60 sn'de medyan 2–3 kart, en çok 3.
  - Kart/run, bugünün %60–65'i.
  - Ölüm oranı Pzt orta/güçlü bugünkü ±5, Cuma h1/h3 ±8 puan.
  - Öğlen boss süresi bugünkünün en çok %115'i; `evoRun` orta ≥ 0,5.
  - Fazla Mesai saat medyanı ≥ bugünkü.
  - Ekrandaki gem ortalaması ≤ bugünkünün %50'si.
- Oyuncu kademeyi kart ekranında öğrenir: kademe atlayan kart yeni davranışı (mermi, alan, delme) tek satırda gösterir.
  Metin Narrative'den gelir, yalnız anahtar.

## 8. Riskler

- **Az kart, az çeşit hissi:** kart başına seçenek kalitesi (garanti kademe, evrim önceliği) şart; yoksa run'lar
  birbirine benzer.
- **Gelir modeli kırılgan:** ekonomiyi değiştiren her iş (puan çarpanı, dalga, mıknatıs) N'yi kaydırır. Kapıya "kart/run"
  satırı eklenmeli.
- **Sabah sonrası boşluk:** ilk 3 kart 1 dakikada, 4. kart ~1:45'te (g₂ 48 sn). Bu boşluk "yavaşladı" hissini verir,
  ama "bir şey olmuyor" hissine dönmemeli. Cenk telefonda oynayıp onaylamalı (playtest gerekli; bot his ölçmez).
- **Değişen kollar:** zorluk tarafındaki kollar (`bossHp`, `bossDmg`, `hpT`) güç eğrisiyle birlikte değişiyor. Bunlar
  CEO'nun izin verdiği kollar, ama Hikâye'nin 3. hafta finalinde de ölçülmeli (ölçülmedi).

## 9. T39: tek kapı kart temposu (2026-12-14)

Cenk (2026-12-14): terfi, ikramiye ve evrim üst üste olmasın; çubuk dolunca ekran açılsın; çubuk 20–25 sn'den önce,
oyuncu ne yaparsa yapsın, dolmasın; ilk 60 sn en çok 3 seçim, sonrası seviyeye göre. §1 bütçesi ve §6.1 Fazla Mesai
bütçesi (a2d70d7) korundu; tavan üstüne eklendi.

**Kurallar (kod `systems/card-pace.ts` `floorGap`, `barCap`, `capBar`, `extraUse`; veri `balance.json` `pace.card`):**

1. **Tek kapı.** Seçim ekranını yalnız terfi çubuğu açar. Zarf, boss ödülü (zarf) ve Fazla Mesai saat kartı kendi
   ekranını açmaz, çubuğu da hızlandırmaz. Her biri `extraPicks`'e +1 yazar; sonraki terfi ekranında **aynı kartlardan
   ek seçim** olur (`İKRAMİYE · +1 SEÇİM`, `1/2` → `2/2`; Danışman'ın mevcut ikinci seçim yolu). Ekran başına en çok
   `extra.max` 1, toplam seçim `PICK_CAP` 3; ilk `extra.after` 60 gerçek sn'de kullanılmaz, birikir, kaybolmaz.
   Evrim ayrı pencere değil: terfi ekranında ilk seçenek, altın kutu (değişmedi).
2. **Hız tavanı.** Önceki terfi ekranı kapandıktan sonra çubuk en çok `geçen gerçek sn / floor(sv)` oranında dolar;
   fazlası (toplu mail, kalabalık, boss puanı, maaş) çubuğa girmez. Bekletme değil: çubuk görünür dolar, dolunca ekran
   açılır.

   `floor(sv) = min(max, base + per × max(0, sv − from))`, `base` 20, `per` 2, `from` 3, `max` 50
   → sv 1–3: 20 sn, sv 6: 26, sv 10: 34, sv 18+: 50.

   §1 bütçesinin doğal aralığı sv 4'ten sonra 40–48 sn; tavan çoğunlukla yalnız patlamada bağlar. Bekleyen terfi
   varken de sonraki ekran kapanıştan en erken `floor(sv)` sonra (ardışık ekran yok).
3. **İlk 60 sn.** sv 1–3 tavanı 20 sn: ekranlar en erken 20, 40, 60. sn'de. Bot ölçümünde üçüncü ekran 60. sn'yi
   hep az farkla geçiyor: ilk dakikada 2 ekran, 2 seçim. Fazla Mesai başlıktan girişte başlangıç paketi
   (`overtime.json` `starter` 3) **tek ekran, 3 seçim** (1/3, 2/3, 3/3); ilk terfi §6.1 bütçesiyle 60. sn'den sonra.
   Ayrı bir istisna kuralı gerekmedi.
4. **Boss.** Ekran yalnız `choosing`, ara sahne ve boss girişi kartı kapalıyken açılır (değişmedi).

**Kapı (`balance.json` `targets`, `hard` listesinde, nöbetçide de):** `scrGapMin` ekranlar arası en kısa ≥ 20 sn,
`scrBurst` (≤ 3 sn arayla iki ekran) 0, `pick60Max` ilk 60 sn seçim ≤ 3. Profiller: zayıf, orta, güçlü; mesai ve Fazla
Mesai. Ölçü kodu `playtest-metrics.ts` `screenPace`: tüm ekranlar, aynı ekrandaki 2/2 tek ekran. Ekran sırasında
simülasyon durur; açılış − önceki açılış = kapanıştan beri oynanış. `gapOt` hedefi 18–35 → 30–55 sn: saat kartı
artık ayrı ekran değil, aralık terfi aralığına döndü.

**Önce / sonra.** Komut: `balance-gate.mjs`. Önce ve ara ölçüm `GATE_ROWS=orta`, N 4 × 4 persona; Fazla Mesai
`--full`, N 6. Son ölçüm `--full`, N 16, S0 1. Ölüm = 1 − kazanma.

| Satır (orta) | Ölüm önce | Ölüm ara | Ölüm son (N 16) | İlk 60 sn ekran / seçim | Ekran/koşu | Seçim/koşu | Aralık medyan / en kısa (sn) | Ardışık (≤ 3 sn) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Pzt h1 | %19 | %19 | %12 | 3 / 3 → 2 / 2 | 13 → 9 | 13 → 12 | 24,5 / 3,7 → 37,4 / 20,1 | 0 → 0 |
| Cum h1 | %31 | %44 | %34 | 3 / 3 → 2 / 2 | 13 → 9 | 13 → 12 | 26,8 / 3,1 → 37,5 / 20,1 | 0 → 0 |
| Cum h3 | %56 | %44 | %47 | 3 / 3 → 2 / 2 | 12 → 9 | 12 → 12 | 26,6 / 3,1 → 36,1 / 20,1 | 0 → 0 |
| Fazla Mesai | saat 240 | 230 | 230 | 3 / 3 → 1 / 3 | 18 → 10 | 18 → 16 | 22,6 / 2,6 → 47,5 / 20,5 | 48 → 0 |

Önce ve ara N 4 (gürültü ±12 puan); son N 16, §6.5/§6.6 N 16 referansıyla (Pzt %12,5 / Cum h1 %31,3 / Cum h3 %46,9,
Fazla Mesai ~235) gürültü içinde. Güç açığı yok sayıldı: seçim/koşu 12–13 → 12 (ikramiye ek seçim olarak geri geliyor),
ölüm bandı aynı; telafi gerekmedi, kart gücü ve zarf ödülü değişmedi. Güçlü (son): ölüm Pzt %12, Cum h1 %28, Cum h3
%39, Fazla Mesai saat 350 (§6.6 ile aynı). Yeni kurallar 11 satırın hepsinde OK (`scrGapMin` 20,1–20,9, `scrBurst` 0,
`pick60Max` ≤ 3).

**Açık:**
- Zayıf profil: seçim/koşu Pzt 11 → 9 (N 4 önce), kazanma Pzt %38 → %33 (bantta, %30–60). Zayıfın terfisi seyrek,
  ekran başına 1 ek seçim tavanı ikramiyeyi biriktiriyor; mesai sonunda kullanılmayan ek seçim kayboluyor. Aday:
  `extra.max` 2 (ölçülmedi).
- `evoRun` orta 0,44–0,58 (önce 0,44–0,56): ek seçim evrimi yeniden çekmiyor; ekran sayısı düştüğü için izlenmeli.
- Kapının bu işten önce de KIRMIZI olan ölçüleri (`enemyNoon`, `hurtPm`, havuz `spread`, Cum zayıf kazanma) aynı
  değerlerde; bu iş dokunmadı.
- His: ilk dakikada 2 seçim (önce 3). Cenk telefonda oynayıp onaylamalı; bot his ölçmez.

## 10. T40: ek seçim kaybı ve boss girişi sakin payı (2026-12-14)

**Karar (CEO, tam yetki; seçenek c).** Boss sahadayken seçim ekranı serbest (Cenk'in onayladığı oynanış). Yalnız boss
giriş kartı / VS açıkken ve boss girişinden sonraki `pace.card.bossCalm` = 5 gerçek sn içinde ekran açılmaz. Giriş anı,
boss doğuşu ile giriş kartının son açık karesinden hangisi sonsa odur. O an dolan terfi bekler, sakin pay bitince hemen
açılır; `floorGap` (≥ 20 sn) kuralı aynen geçerli. Kod: `inBossCalm` (`systems/card-pace.ts`), GameScene `bossIntroAt`,
`revealing` kuralından ayrı satır.

**Ek seçim kaybı.** T39'da ekran başına 1 ek seçim tavanı, zayıf profilin ikramiyelerini mesai sonuna kadar biriktirip
yakıyordu. `pace.card.extra.max` 1 → 2 (CEO onaylı). İlk 60 sn kuralı (`extra.after`, `PICK_CAP` 3) değişmedi.

**Kapı.** Yeni sert kural `scrBossIntro` = 0 (boss girişinden sonraki 5 sn içinde açılan ekran, tüm koşular). `scrBoss`
(boss sahadayken açılan ekran) yalnız bilgi ölçüsü, hedefsiz. Bot `promo[]` kaydına `b` ve `bi` bayrakları eklendi.

**Ölçüm (tek koşu).** `GATE_ROWS=zayıf` ve `GATE_ROWS=orta`, N 4 × 4 persona, S0 1; `GATE_ROWS="Fazla Mesai orta"`
`--full`, N 6. Referans T39 (3201ab4), aynı komut ve tohum. Ölüm = 1 − kazanma.

| Satır | Ölüm T39 → T40 | Seçim/koşu | Ekran/koşu | Aralık en kısa (sn) | Ardışık | Boss sahada açılan | Girişte (5 sn) açılan |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Pzt zayıf | %62 → %56 | 9 → 9 | 7 → 9 | 20,1 → 20,1 | 0 | 69 → 78 | – → 0 |
| Cum h1 zayıf | %94 → %94 | 6 → 6 | 6 → 6 | 20,2 → 20,2 | 0 | 60 → 58 | – → 0 |
| Cum h3 zayıf | %100 → %100 | 5 → 5 | 5 → 5 | 20,7 → 20,7 | 0 | 50 → 50 | – → 0 |
| Pzt orta | %19 → %6 | 12 → 12 | 9 → 9 | 20,1 → 20,1 | 0 | 72 → 75 | – → 0 |
| Cum h1 orta | %44 → %44 | 11 → 12 | 9 → 9 | 20,2 → 20,2 | 0 | 69 → 70 | – → 0 |
| Cum h3 orta | %44 → %44 | 12 → 12 | 10 → 9 | 20,1 → 20,1 | 0 | 71 → 69 | – → 0 |
| Fazla Mesai orta | saat 230 → 240 | 16 → 18 | 10 → 10 | 20,5 → 20,5 | 0 | 58 → 61 | – → 0 |

N 4'te gürültü ±12 puan; ölüm bandı T39 ile aynı gürültüde, Pzt orta %6 iyi yönde ve gürültü sınırında. Zayıfın seçimi
eşit, Pzt'de ekran sayısı 7 → 9: ek seçim artık yanmıyor, ama zayıf terfide ekran zaten tek seçimlik kalıyordu.
`pick60Max` ≤ 3, `scrGapMin` ≥ 20, `scrBurst` 0, `scrBossIntro` 0 tüm satırlarda.

**Açık:** Cum zayıf kazanma (%6 / %0) T39 öncesinden beri bandın altında; bu iş dokunmadı. Sakin payın his kontrolü
(boss girişinden sonra dolu çubuğun 5 sn beklemesi) Cenk'in telefon oyununa kalır.
