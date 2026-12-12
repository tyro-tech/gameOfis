---
title: Parametrik terfi temposu, 3 kademe ve gem şansı (Kart T30b)
owner: game-designer
status: draft
updated: 2026-12-13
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

1. **Fazla Mesai bütçesi:** ilk 60 sn'de 6 kart, saat 6'ya daha çok koşu varıyor. Öneri: `xp.budget` mod başına
   (`ot.early`, `ot.T`); ayrı ölçüm turu.
2. **Pzt ölüm +5 puan** hedefin tam sınırında (gürültü ±5–6). Uygulamadan sonra kapı yine N 16 ile koşulmalı; kayarsa kol
   `pace.quick.bossDmg` (0,85 → 0,8).
3. Kapı hedefleri yeni N'ye göre güncellenmeli:
   - Seviye: orta [9, 14], güçlü [10, 16], zayıf ≥ 5. `evoRun` orta ≥ 0,5.
   - Terfi aralığı (sn): sabah medyanı ve en kısa yeni `early` ile yeniden (sabah artık 16–22 sn aralıklı başlıyor).
   - `sv5` → `svMax`. Yeni satır: ilk 60 sn kart [2, 3].
4. Ölçülmedi:
   - FPS ve telefondaki gerçek nesne sayısı. Bot yalnız gem sayıyor; gem sayısı %55–60 düşüyor.
   - Kuyruk rozeti varyantı (bu turun dışında).
   - Tadil (`faz2.mod.lv` 3 artık son kademe) ve imza değiştiricisi açılış seviyeleri.
   - Duvar seviyeleri (`walls`). Hikâye'nin 3. hafta finali.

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
