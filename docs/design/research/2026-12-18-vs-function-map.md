---
title: VS işlev eşlemesi — Survivor (Mülakat Günü) silah, pasif, kural ve düşman ilerlemesi
owner: research-analyst
status: approved
updated: 2026-12-19
---

# VS işlev eşlemesi (Survivor temel ilkesi)

> Durum: §5.2 kararları **onaylı** (Cenk 2026-12-18); §6 Fazlalık **approved, S3'te uygulandı** (Cenk 4'ünü de onayladı; 2026-12-19).

**İlke (Cenk 2026-12-18):** Survivor mantığı VS (Vampire Survivors) ile **birebir aynı işlev**; üstüne OF!İŞ giydirmesi
(karakter, ad, görünüm, mizah, terim). VS'nin adı, karakteri, görseli oyuna **girmez**; bu belgede yalnız işlev
eşlemesi için referans olarak anılır. Örnek: Pınar = büyücü, Latte = büyü asası işlevi.

Belge yalnız eşleme: kod, veri, metin değişmedi; bot koşulmadı. Bizim değerler `wd.json`, `pd.json`, `kits.json`,
`modes.json`, `survivor.json`, `balance.json`, `offer.json`, `ed.json` ve `systems/weapons.ts`, `aim-fire.ts`'ten
okundu (2026-12-18). VS değerleri wiki'den [1–9]. **[D]** = wiki sayfası açılmadı, bilinen davranıştan özet
(doğrulanmalı). **Taslak** = ad ve görünüm fikri; oyuna girmez, Narrative + CEO onayı gerekir (tüzük).

Uyum: **aynı** (işlev ve rol aynı) · **yakın** (rol aynı, nişan/biçim farklı) · **yok**.

---

## 1. Silahlar

### 1.1 Latte = asa: kodda durum

| Ölçü | VS asa [2] | Latte bugün (Survivor) | Fark |
| --- | --- | --- | --- |
| Nişan | ekrandaki **en yakın** düşman | `aims.skill`'de latte **yok** → `auto`: `s.nearest(n, 140)` en yakın n düşman | aynı ilke; bizde **140 px menzil sınırı** |
| Mermi | düz füze, 1 vuruş, duvara takılır | yay çizip hedefe **iner**, sıçrama alanı r14–22 | bizde alan hasarı (yay + iniş) |
| Taban | 10 hasar, 1,2 sn, 1 adet, delme 1 | 12 hasar, 1,1 sn, 1 adet; Mülakat çarpanı hasar ×0,7, bekleme ×2,5 → **8,4 / 2,75 sn** | bizde DPS ~3,1, VS ~8,3 |
| Kademe | 8 sv: +adet (2, 4, 6), bekleme −0,2 (3), +10 hasar (5, 8), +1 delme (7); son: 30 hasar, 4 adet, 1,0 sn | 3 kademe: 12/19/30, 1,1/0,9/0,7, adet 1/2/3 | son kademe hasarı aynı (30); adet 3 vs 4 |
| Evrim | eş: bekleme pasifi → bekleme kalkar (sürekli akış) | Venti: eş **Çift Espresso** (bekleme), 42 hasar, 0,6 sn, 4 adet | eş pasif **aynı işlev** |

**Sonuç:** Latte işlevce **yakın**: en yakına kilit canlı, eş pasif aynı. Asaya birebir için üç fark kalır: menzil
sınırı, yay/alan (asa tek hedef), Mülakat bekleme ×2,5 cezası. Karar 1'e bakın.

### 1.2 Temel set eşlemesi

Seviye özeti VS Lv2–8 artış türleri; sayılar [1][2], diğerleri **[D]**.

| VS silahı | İşlev (nişan · taban · alan/delme) | Lv2–8 özet | Bizde | Uyum | Yeni ise taslak ad · görünüm |
| --- | --- | --- | --- | --- | --- |
| Whip | yatay savuruş, bakış yönü + Lv2'de arka · 10 | +adet, +hasar, +alan [D] | `kart` Yaka Kartı | aynı | — |
| Magic Wand | en yakına füze · 10 · delme 1 | §1.1 | `latte` (Pınar) | yakın | — |
| Knife | bakış yönüne hızlı bıçak · 6,5 | +adet, +hasar, +delme [D] | `atas` Ataş (Survivor `facing`) | aynı (evrimi yok) | — |
| Axe | yukarı atılıp düşen, delen · 20 | +adet, +hasar, +delme [D] | — (Latte yayı en yakına iner) | yok | taslak "Klasör Atışı": yukarı savrulan dosya klasörleri, dönerek düşer |
| Cross | en yakına bumerang · 5 | +adet, +hasar, +alan [D] | `kartvizit` (yalnız Serkan, `sharedOut`) | yakın (ortak havuzda yok) | — |
| King Bible | yörünge, pencereli (açık/kapalı) · 10 | +adet, +hız, +süre, +alan [D] | `postit` Post-it (sürekli) | yakın (evrimi yok) | — |
| Fire Wand | rastgele düşmana ateş topu · 20 | +adet, +hasar [D] | `kase` Kaşe (rastgele, alan + sersem) | yakın (evrimi yok) | — |
| Garlic | aura, itme direncini düşürür · 5 | +alan, +hasar [D] | `cay` Çay | aynı | — |
| Santa Water | oyuncu çevresine birikinti, süreli alan · 10 | +adet, +süre, +alan, +hasar [D] | `legacy` İbrahim'e ait, ayak izi (ortak havuzda yok) | yok (ortak) | taslak "Kaygan Zemin": paspas kovası devrilir, ıslak alan + uyarı tabelası |
| Runetracer | rastgele yöne, kenardan seken, delen · 10 | +adet, +süre, +hız [D] | — (imza önerisinde Tepsi Turu sekmeye geçiyor [S2]) | yok | taslak "Kâğıt Uçak": duvar ve ekran kenarından seken toplantı notu |
| Lightning Ring | rastgele düşmanlara yıldırım · 15 | +adet, +alan, +hasar [D] | `post` Kariyer Postu (kalabalığa gecikmeli alan) | yakın | — |
| Pentagram | ekran temizler, uzun bekleme · hasar yok | −bekleme [D] | ulti kısmen | yok | ulti kalsın (silah açma) |
| Peachone / Ebony Wings | çevrede dönen bombardıman bölgesi, ikisi birleşir · 10 | +adet, +alan [D] | — | yok | P3, birleşim (union) desenine bağlı |
| Laurel | kalkan: arada bir hasarı engeller | −bekleme, +kalkan [D] | — (Mahmut ultisi dokunulmaz) | yok | P3; taslak "Akreditasyon Kartı" |
| Clock Lancet | düşmanı donduran ışın | −bekleme, +süre [D] | — (Kaşe sersemi kısmen) | yok | P3 |
| Song of Mana | dikey sütun alan · 10 | +alan, +hasar, +süre [D] | — | yok | P3; taslak "Havalandırma Üflemesi" |
| Shadow Pinion | yürürken iz bırakır, durunca atış · 10 | +alan, +hasar [D] | `legacy` (iz) | yakın (imza) | — |
| Gatti Amari | serbest dolaşan, temas eden yardımcılar · 10 | +adet, +süre [D] | `kopya` Kopyalar (Mehmet) | yakın (imza) | — |
| Cherry Bomb | seken, patlayan · 10 | karakter silahı [D] | `hallederiz` (en yakın + patlama) | yakın (imza) | — |
| Bone | seken kemik · 5 | karakter silahı, evrim yok (biçim değişimi) [3] | — | yok | gerek yok |
| — (VS'de yok) | zincir / halka itme | — | `excel`, `grup`, `faks`, `sessiz` | özgün | VS'de karşılığı yok; özgün katman olarak kalır |

### 1.3 Evrim eşleri: VS ↔ bizde

| VS silah + eş pasif (pasif işlevi) [3] | Bizde silah + eş | Eş işlevi aynı mı | Öneri |
| --- | --- | --- | --- |
| Whip + Hollow Heart (azami can) | Yaka Kartı + Terfi Hırsı (hasar) | hayır | eşi yeni **azami can** pasifine taşı |
| Magic Wand + Empty Tome (bekleme) | Latte + Çift Espresso | **evet** | kalsın |
| Knife + Bracer (mermi hızı) | Ataş + yok | — | yeni **mermi hızı** pasifi + Ataş evrimi |
| Axe + Candelabrador (alan) | — | — | yeni yay silahı + **Geniş Monitör** (lazerden sonra eşsiz) |
| Cross + Clover (şans) | Kartvizit + Rahat Ayakkabı (hız) | hayır | şans gelirse eşi şansa |
| King Bible + Spellbinder (süre) | Post-it + yok | — | yeni **süre** pasifi + Post-it evrimi |
| Fire Wand + Spinach (hasar) | Kaşe + yok | — | Kaşe evrimi **Terfi Hırsı** ile |
| Garlic + Pummarola (can yenileme) | Çay + Tepsi | **evet** | kalsın |
| Santa Water + Attractorb (toplama) | — | — | yeni zemin silahı + Profesyonel Ağ (Kariyer Postu'nun eşi değişir) |
| Runetracer + Armor (zırh) | — | — | yeni seken silah + yeni **zırh** pasifi |
| Lightning Ring + Duplicator (adet) | Kariyer Postu + Profesyonel Ağ | hayır | yeni **adet** pasifi |
| Pentagram + Crown (XP) | — | — | ulti kalırsa yok |

Kural farkı: VS'de evrim **niteliksel** (sınır kalkar ya da rol değişir) [S1 §1]; bizdeki evrimlerin çoğu sayı artışı.

---

## 2. Pasifler

| VS pasifi | İşlev · seviye başı · tavan [4] | Bizde | Kademe başı (`pd.json num.per`) | Uyum | Eksikse taslak ad |
| --- | --- | --- | --- | --- | --- |
| Spinach | hasar +%10 · sv 5 | `terfi` Terfi Hırsı | +%20 | aynı | — |
| Armor | zırh +1, yansıtma +%10 · 5 | — (persona alınan hasar çarpanı; Yan Haklar kaçınma) | — | yok | taslak "Ergonomik Sandalye" |
| Hollow Heart | azami can +%20 · 5 | — (Mahmut basamağı can +4) | — | yok | taslak "Sağlık Sigortası Kartı" |
| Pummarola | can yenileme +0,2/sn · 5 | `tepsi` Murat Bey'in Tepsisi | +0,5/sn | aynı | — |
| Empty Tome | bekleme −%8 · 5 | `espresso` Çift Espresso | −%13 | aynı | — |
| Candelabrador | alan +%10 · 5 | `monitor` Geniş Monitör | +%20 | aynı | — |
| Bracer | mermi hızı +%10 · 5 | — | — | yok | taslak "Fiber Hat" |
| Spellbinder | süre +%10 · 5 | — | — | yok | taslak "Uzatılmış Toplantı" |
| Duplicator | adet +1 · sv 2 | — | — | yok | taslak "Fotokopi Makinesi" |
| Wings | hız +%10 · 5 | `ayakkabi` Rahat Ayakkabı | +%16,7 | aynı | — |
| Attractorb | toplama menzili · 5 | `linkedin` Profesyonel Ağ | +%58 | aynı | — |
| Clover | şans +%10 · 5 | — (şans stat'ı yok) | — | yok | taslak "Uğur Kalemi" |
| Crown | XP +%8 · 5 | — (run içi yok) | — | yok | taslak "Mentorluk" |
| Stone Mask | altın +%10 · 5 | — (Yan Haklar Hisse Opsiyonu kalıcı ₺) | — | yok (run içi) | taslak "Prim Beklentisi" |
| Skull O'Maniac | lanet +%10 (düşman güç/sayı) · 5 | — (Aday Beyan Formu kalıcı kademe) | — | yok (run içi) | taslak "Gönüllü Fazla Mesai" |
| Tiragisú | diriliş +1 · sv 2 | — (Mahmut kitinde +1 diriliş) | — | yok | taslak "Yedek Personel" |
| — (VS'de yok) | takaslı pasif (artı + eksi) | `mesai`, `acikkapi`, `multitask`, `odak`, `kosu` | — | özgün | kalsın: VS'de karşılığı yok |

**Özet:** 16 VS pasifinin 6'sı bizde aynı işlevle var, 10'u yok. Bizim pasif kademe değeri VS'nin ~1,5–2 katı (3 kademe
vs 5 seviye; tavan toplamı benzer).

---

## 3. Kurallar

| Kural | VS | Bizde (Survivor) | Fark |
| --- | --- | --- | --- |
| Silah kademesi | 8 sv (bazıları 7 ya da 6) [1] | 3 (`maxLv`, T30g Cenk onayı) | **büyük** |
| Pasif kademesi | 5 (Duplicator, Tiragisú 2) [4] | 3 (`pasMaxLv`) | orta |
| Yuva | 6 silah + 6 pasif [4][6] | 4 + 4 (`maxWeapons`, `pasMax`) | **büyük** |
| Kart seçimi | 3, şansla 4 [6] | 3 | şans 4. kartı yok |
| Reroll / skip / banish | kalıcı güçlendirmeyle ya da karakterle; envanter dolunca reroll/skip kapanır [6] | Yan Haklar: Yeniden Değerlendir, Atla, Kapsam Dışı (`offer.json`) | aynı |
| Dolu build | altın ya da tavuk (can) [6] | ₺ / can / puan kartı | aynı |
| Evrim şartı | silah son sv + eş pasif + **10:00 sonrası** boss sandığı [3] | silah kademe 3 + eş + **12:00 sonrası** zarf | aynı; 10:00/30 dk = 12:00 bizde (1/3) |
| Sandık içeriği | 1/3/5 öğe, öğe başına ayrı zar; ör. 50 / 10 / %3 [5]; + altın 100–1000 | zarf 1/3/5 (boss %60/30/10, elit %85/15) + ₺ | aynı |
| Şans | sandık 3/5 olasılığını çarpar, 4. kart, nadir eşya [5][6] | yok | **yok** |
| Sandık sıklığı | Mad Forest 30 dk'da 17 (+2 Arcana) [7] | 7,5 dk'da 8 (3 elit + 5 boss) | ölçekli VS ~17 |
| XP eğrisi | sv başı +10 (sv 20'ye), +13, +16; sv 20/40 ek tümsek [6] | `budget` T 450, N 15 (ekran bütçesi) | farklı model; aynı his hedefi |

---

## 4. Düşman ilerlemesi

**Ölçek:** VS 30 dk ↔ bizim 7,5 dk ⇒ **1 VS dk = 15 gerçek sn = 18 oyun dk**. VS 10:00 → 12:00, VS 20:00 → 15:00,
VS 30:00 (Reaper) → 18:00 (Sizi Ararız).

### 4.1 Mad Forest özeti [7]

| VS dk | En az | Aralık | Tip sayısı | Olay | Boss → sandık |
| --- | --- | --- | --- | --- | --- |
| 0 | 15 | 1,0 | 1 | — | — |
| 1–4 | 30–50 | 0,25–1 | 1–2 | sürü (dk 2 garanti ×3) | dk 1, 3 (L1, dk 1 evrimli) |
| 5 | **10** | 1,0 | 2 | **halka** (30 sn) | elit → L1 |
| 6–9 | 20–100 | 0,5–1,5 | 1–2 | sürü %70–80 | dk 7 (L2), 9 |
| 10 | **10** | 0,5 | 2 | **halka** (60 sn) | büyük boss → L1 + evrim |
| 11 | **300** | 0,1 | 1 | — | (Arcana) |
| 12–16 | 20–150 | 0,1–0,5 | 2–3 | dk 13 hayalet sürüsü ×21, dk 15 halka | dk 12, 14, 15, 16 (evrimli) |
| 17–20 | 20–100 | 0,1–1 | 1–3, **tank** girer | dk 20 sürü ×21 | dk 18, 20 |
| 21–24 | 200–300 | 0,1 | **duvar** (sabit) tipler | — | dk 22, 23 |
| 25 | 100 | 0,1 | 1 | 6 duvar halkası | büyük boss |
| 26–29 | 150–300 | 0,1 | 2 | dk 27, 29 **garanti** sürü | dk 27, 29 |
| 30 | 1 | — | Reaper | ekran temizlenir, dakikada +1 Reaper | — |

Desen: (a) her dakika tip değişir ama aynı anda 1–3 tip; (b) "en az" testere dişi, **halka dakikası dip** (10);
(c) sandıklı boss ~1,7 dk'da bir; (d) geç oyunda tank ve sabit duvar; (e) son dakikalarda garanti sürü.

### 4.2 Yan yana: bugünkü dalga tablomuz ve öneri

| Saat | Gerçek | VS dk | VS o aralıkta | Bizde bugün (`survivor.json rows/events`) | Öneri (işlev VS'ye) |
| --- | --- | --- | --- | --- | --- |
| 09:00 | 0:00 | 0 | 15, tek tip | 12, zombie | aynı |
| 09:18 | 0:15 | 1 | 30, **ilk boss + evrimli sandık** | — | **elit 0** (zarf 1 öğe) 09:18 |
| 09:30–09:36 | 0:25 | 2 | 50, garanti sürü ×3 | 25, zombie+mail, grup ×1 | 09:36 **garanti sürü** (mail, ekranı geçen) |
| 10:00 | 0:50 | 3 | 40, yeni tip, boss | 35, İ1 süpürme, Elit 1 | aynı (elit 1) |
| 10:30 | 1:15 | 5 | **dip 10 + halka** | 50, grup ×2 | **İ2 halkasını 10:30'a**, en az 15 (dip) |
| 11:00 | 1:40 | 6–7 | 20–80, sürü %80, boss L2 | 15 nefes + Boss 1 | aynı (boss = sandık) |
| 11:30 | 2:05 | 8–9 | 100, tek tip | 70, İ2 halka | en az 100, halka yerine sürü |
| 12:00 | 2:30 | 10 | **dip 10 + 60 sn halka + evrimli boss** | 100, İ3 akın, Elit 2, evrim kapısı | **halka + dip + elit evrim zarfı** (ilk evrim anı halkada) |
| 12:18–12:30 | 2:45 | 11 | **300, 0,1 sn** (tek tip sel) | 120, grup ×3 | **tek tip sel**: tavan 220'ye 1 yarım saat |
| 13:00 | 3:20 | 12–13 | 20 → 150, hayalet sürüsü ×21 | 20 nefes + Boss 2 | aynı + 13:00 sonrası sürü |
| 13:30 | 3:45 | 15 | 100, **halka %80** + büyük boss | 150, İ4 süpürme | 13:30 **halka** (İ5'i öne al) |
| 14:00 | 4:10 | 16–17 | **tank girer** (yavaş, can yüksek) | 150, torpilli+kidemli, Elit 3 | aynı (kidemli = tank) |
| 14:30 | 4:35 | 18 | 60, tank + karışık | 25 nefes + Boss 3 | aynı |
| 15:00 | 5:00 | 20 | 100, büyük boss + sürü ×21 | 180, İ5 halka | 15:00 **sürü ×~20** + elit |
| 15:18–16:00 | 5:15 | 21–24 | **200–300, sabit duvar tipleri** | 200, İ6 çift süpürme; 16:00 nefes + Boss 4 | **sabit tip** (`kseg`, can 55, hız 0) duvar olarak; Boss 4 aynı |
| 16:30 | 6:15 | 25 | 6 duvar halkası + büyük boss | 200, grup ×3 | **duvar halkası** + elit |
| 17:00–17:30 | 6:40–7:05 | 27–29 | 300, **garanti sürü** dk 27, 29 | 220 tavan, İ7 + Mülakatçı boss 17:30 | aynı (garanti olay var) |
| 18:00 | 7:30 | 30 | Reaper | Sizi Ararız | **aynı** |

**Zarf sayısı (öneri):** VS ölçekli 17 zarf ≈ 26 sn'de bir. Önerilen: 5 boss + **~8 elit** (her saat başı ve 09:18) =
~13 zarf, çoğu 1 öğe. Evrim zarfı yalnız 12:00 sonrası (kural aynı). Etki: run başına evrim artar (**tahmin**, bot ölçmeli;
`evoRun` bandı yeniden ayar).

**Fark özeti:** (1) bizde ilk zarf 10:00, VS'de ~09:18; (2) VS halka dakikası dip, bizde halka yoğun satırda; (3) VS'de
"tek tip sel" (300) var, bizde yok; (4) sabit duvar tipi kullanılmıyor; (5) zarf yarı sıklıkta.

---

## 5. Cenk'e önizleme

### 5.1 En büyük farklar

| # | Konu | VS | Bizde | Öneri |
| --- | --- | --- | --- | --- |
| 1 | Latte = asa | en yakın, sınırsız menzil, düz füze | en yakın, 140 px, yay + alan, bekleme ×2,5 | menzili kaldır, Mülakat cezasını kaldır (Karar 1) |
| 2 | Silah kademesi | 8 | 3 | Karar 2 |
| 3 | Yuva | 6 + 6 | 4 + 4 | Karar 2 |
| 4 | Eksik ortak silah | yay, zemin, seken | yok | 3 yeni silah (taslak: Klasör Atışı, Kaygan Zemin, Kâğıt Uçak) |
| 5 | Evrimsiz silah | her temel silahın evrimi var | Ataş, Post-it, Kaşe evrimsiz | 3 evrim (eş: mermi hızı, süre, Terfi Hırsı) |
| 6 | Eksik pasif | 16 | 6 aynı, 10 yok | önce adet, azami can, süre, mermi hızı, zırh; sonra şans |
| 7 | Eş uyumsuzluğu | Whip↔can, Cross↔şans | Yaka Kartı↔hasar, Kartvizit↔hız | yeni pasiflerle eşleri düzelt |
| 8 | Şans | sandık + 4. kart | yok | Karar 3 |
| 9 | İlk zarf | ~09:18 eşdeğeri | 10:00 | erken elit |
| 10 | Halka anı | dip + halka | yoğun + halka | halkayı dip satırına al |
| 11 | Zarf sıklığı | ~26 sn (ölçekli) | ~56 sn | ~13 zarf (Karar 4) |
| 12 | Geç oyun tipi | tank + sabit duvar | tank var, duvar yok | `kseg` duvar 15:18–16:30 |

### 5.2 Kararlar (Cenk 2026-12-18, onaylı)

| # | Karar | Sonuç |
| --- | --- | --- |
| 1 | Latte = asa | **VS gibi:** 140 px menzil sınırı ve Mülakat cezası (`banRules.iv` latte/venti `dmg` 0,7, `cd` 2,5) kalkar; yay ve sıçrama yalnız görünüm. Pınar'ın gücü başka yoldan, ölçümle ayarlanır |
| 2 | Kademe ve yuva | **5 kademe, 5 + 5 yuva** (silah ve pasif) |
| 3 | Şans stat'ı | **evet** (zarf kalınlığı + 4. kart) |
| 4 | Zarf sıklığı | **~13** (erken elit dahil); `evoRun` evrim bandı yeniden ölçülür |

Ek (Cenk, aynen): "ayrıca çok fazlalık varsa vs ye göre silah ve yükseltme konusunda onu biraz vs ye ayarlayalım" → §6.

### 5.3 Kod sırası (her biri ayrı küçük sürüm)

| Sürüm | İş | Sahip | Kabul |
| --- | --- | --- | --- |
| S1 | Düşman ilerlemesi: §4.2 öneri sütunu (`survivor.json rows/events/elites`) | Game Designer + Engineer | `balance:gate` Mülakat satırları yeşil; ölüm medyanı bandı korunur |
| S2 | Silah + evrim + Latte: Karar 1, Ataş/Post-it/Kaşe evrimi, zarf ~13 (Karar 4) | Game Designer, Artist, Engineer; adlar Narrative | Pınar %35–55 bandında; `evoRun` bandı yeniden ölçülmüş |
| S3 | Pasif + şans + kademe/yuva + fazlalık: yeni pasifler, şans (Karar 3), 5 kademe ve 5 + 5 (Karar 2), §6 temizliği | Game Designer + Engineer | evrim eşi tablosu §1.3 ile birebir; havuz sayısı §6.2 öneri sütunu |

### 5.4 Aşama eşlemesi (öneri → sürüm)

| Öneri | Sürüm |
| --- | --- |
| §4.2 dalga tablosu, erken elit 09:18, halka dip, `kseg` duvar | S1 |
| Latte menzil + Mülakat cezası kalkar (Karar 1) | S2 |
| Ataş, Post-it, Kaşe evrimi | S2 |
| Zarf ~13 + `evoRun` bandı (Karar 4) | S2 |
| Yeni pasifler (adet, azami can, süre, mermi hızı, zırh) + eş düzeltmesi §1.3 | S3 |
| Şans stat'ı (Karar 3) | S3 |
| 5 kademe, 5 + 5 yuva (Karar 2) | S3 |
| §6 fazlalık: takaslı pasif, persona ayrıcalığı, ortak Tadil gizleme | S3 (kademe 5 ile aynı sürümde; Tadil'in yerini kademe 4–5 alır) |

---

## 6. Fazlalık (approved, S3'te uygulandı)

> S3 (2026-12-19), yalnız Survivor (`modes.json` `tierRules.iv`, `game/src/systems/tiers.ts`): persona ayrıcalık kartı
> gizli, takaslı 5 pasif gizli, Tadil kartı yok (dalı kademe 5'e katlandı), zemin/seken yalnız imzada. 5 kademe, 5 + 5 yuva;
> yeni pasifler Adet, Azami Can, Süre, Mermi Hızı, Zırh, Şans; evrim eşleri §1.3'e göre (Kartvizit+Şans, Yaka Kartı+Azami
> Can, Ataş+Mermi Hızı, Post-it+Süre, Kaşe+Terfi Hırsı, Kariyer Postu+Adet). Sayılar engineer taslağı, Game Designer ayarlar.

**Kapsam:** yalnız Survivor (Mülakat Günü) seviye kartı havuzu; Hikâye ve Fazla Mesai havuzu aynı kalır (gizleme
`banRules.iv` gibi `ivOnly` anahtarıyla). Persona imza silahları ve `../2026-12-18-signature-weapons.md`'deki imza
değişiklikleri korunur. Özlük/Teklif Paketi (`offer.json`, kalıcı güçlendirme = VS PowerUp) ve dolu build kartları (₺/can/puan
= VS altın/tavuk) seviye kartı değil, kapsam dışı. Sayılar veriden okundu (2026-12-18); etki satırları **tahmin**.

### 6.1 Kart → öneri

| Kart (veri) | Neden fazla | Öneri | Etkisi |
| --- | --- | --- | --- |
| Takaslı pasifler: Mesai Uzatma, Açık Kapı, Multitasking, Odak Modu, Plaza Koşusu (`pd.json`) | VS'de yok; her biri bir VS-eşdeğer pasifin (Terfi Hırsı, Profesyonel Ağ, Çift Espresso, Geniş Monitör, Rahat Ayakkabı) eksili ikizi; 4 + 4 yuvada eşli pasifle yarışıp evrimi geciktirir | **Survivor'da gizle** | pasif 11 → 6; yerine S3'te 5 VS-eşdeğer pasif + şans gelir. Evrim eşi daha sık çıkar (tahmin) |
| Persona ayrıcalık kartları, persona başına 3 (`perks.json`) | VS'de karakter bonusu kart değil, sabit stat; bizde kit stat basamağı (`kits.json stat`) zaten var. Bazıları pasifle çakışır (Mahmut "Bizim Zamanımızda" = alan = Geniş Monitör) | **Survivor'da gizle** (kit stat basamağı kalır) | havuz −3; persona kimliği imza silahı + stat basamağında kalır |
| Ortak silah Tadil kartları, dal a/b (`tadil.json`: Ataş, Çay, Kaşe, Yaka Kartı, Excel) | VS'de silah dalı yok; seviye adımları aynı işi görür. 5 kademe ile Tadil terfi kartıyla yarışır | **Birleştir:** en iyi dal kademe 4–5 adımına katlanır (ör. Ataş B seken → Ataş kademe 5), kart olarak Survivor'da gizlenir | Pınar run'ında havuz −8 (Kaşe yasak); karar sayısı azalır, kademe adımı anlamlı olur |
| İmza silahı Tadil'i (a/b + kit c/d; Latte, Faks, Legacy, Kartvizit) | VS'de yok, ama persona kimliği | **Kalsın** (imza korunur) | — |
| Excel Makrosu (`excel`, evrim Pivot) | VS'de zincir yok | **Kalsın:** özgün katman; Erhan'ın Lazer yerine `swap` hedefi | — |
| Sunum Lazeri + Projeksiyon | Survivor'da zaten yasak (`banRules.iv.w`) | **Kalsın** (yasak sürer) | — |
| `banRules.iv` latte/venti `dmg`/`cd` satırları | Karar 1 | **Çıkar** (S2) | Latte DPS VS asaya yaklaşır; Pınar bandı yeniden ölçülür |
| `banRules.iv` legacy/monolit/faks/telgraf çarpanları | imza ayarı, VS işleviyle çakışmıyor | **Kalsın** (imza belgesi sahibi) | — |
| §5.1 #4 üç yeni ortak silah (zemin, seken, yay) | imza belgesi §3: zemin (İbrahim) ve seken (Murat) imza deseni, ortak havuzda tekrarlanmaz | **Daraltılır:** zemin ve seken eklenmez; yay yalnız Bedo ölçüp gerek görürse | silah sayısı şişmez |

### 6.2 Havuz sayısı (Survivor, seviye kartı)

| Kalem | VS temel | Bugün (Pınar run'ı) | Öneri (S3 sonrası) |
| --- | --- | --- | --- |
| Silah (ortak + imza) | ~11 çekirdek ortak (§1.2 ilk 11 satır; açılanlarla çok daha fazla [D]) | 7 (6 ortak + Latte; Lazer yasak, Kaşe persona yasağı) | 7 (yay eklenirse 8) |
| Pasif | 16 [4] | 11 (6 eşdeğer + 5 takaslı) | 12 (6 + adet, azami can, süre, mermi hızı, zırh + şans) |
| Persona ayrıcalığı | 0 | 3 | 0 |
| Tadil (silah dalı) | 0 | 12 (Latte 4 + 4 ortak × 2) | 4 (yalnız imza) |
| **Toplam farklı kart** | **~27** | **33** | **23** |
| Yuva | 6 + 6 | 4 + 4 | 5 + 5 (Karar 2) |

Ölçüm: `balance:gate` Survivor (S3 sonrası) evrim/run ve 18:00 oranı; havuzda kart başına teklif sıklığı (karne
`GameScene.stats`). Hedef: eşli pasifin ilk 3 terfide en az bir kez çıkması (tahmini eşik, Bedo ayarlar).

### 6.3 Önemli çıkarmalar (Cenk'e)

| Kart | Neden fark edilir |
| --- | --- |
| Persona ayrıcalık kartları (30 kart, ör. Pınar "Yayın Açık", Mahmut "Kıdem Tazminatı") | persona sesi taşıyan, onaylı metinli kartlar; Survivor'da görünmez olur |
| Takaslı pasifler (Mesai Uzatma, Plaza Koşusu…) | ofis mizahının "artı + eksi" esprisi; VS'de yok ama bize özgü |
| Ortak Tadil dalları (Ataş seken, Kaşe vb.) | oyuncunun build seçimi; kademeye katlanınca seçim kalkar, etki kalır |
| Latte Mülakat cezası | Pınar Survivor'da belirgin güçlenir; dengesi başka yoldan |
| Zemin ve seken ortak silah önerisi | §5.1 #4 geri çekilir (imza kuralı) |

## Devir

- **Game Designer (AI Ajan Bedo):** §4.2 öneri sütunu ve Karar 2/4 sayıları; §1.3 eş yeniden dağıtımı.
- **Narrative (Ice Latte Pınar):** taslak adlar (`approvals/`'a), oyuncuya görünen hiçbiri bu belgeden alınmaz.
- **Engineer:** Latte menzil (`s.nearest(..., 140)`) ve `modes.json` Mülakat çarpanı yalnız Karar 1 sonrası.

## Kaynaklar (2026-12-18'de okundu)

1. VS Wiki, Weapons (taban hasar, azami seviye): https://vampire.survivors.wiki/w/Weapons
2. VS Wiki, Magic Wand (nişan, Lv2–8, evrim): https://vampire.survivors.wiki/w/Magic_Wand
3. VS Wiki, Evolution (evrim kuralı ve eşler): https://vampire.survivors.wiki/w/Evolution
4. VS Wiki, Passive items (seviye başı, tavan, 6 yuva): https://vampire.survivors.wiki/w/Passive_items
5. VS Wiki, Treasure Chest (1/3/5, şans, altın): https://vampire.survivors.wiki/w/Treasure_Chest
6. VS Wiki, Level up (3–4 seçenek, reroll/skip/banish, XP eğrisi): https://vampire.survivors.wiki/w/Level_up
7. VS Wiki, Mad Forest (dakika dakika dalga): https://vampire.survivors.wiki/w/Mad_Forest

İç kaynaklar: [S1] `research/2026-12-18-survivor-weapon-roles.md` (desen taksonomisi, oyuncu sesi kaynakları orada),
[S2] `../2026-12-18-signature-weapons.md`, `../survivor-mode.md` §2.3, §4, `research/2026-12-18-vs-pc-mobile-comparison.md`.
