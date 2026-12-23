---
title: Survivor kamera, zoom ve ölçek (cihaz ölçümü, hedefler, zoom tablosu)
owner: ux-designer
status: draft
updated: 2026-12-23
---

# Survivor kamera, zoom ve ölçek

İstek (Cenk): "rahat oynanabilirlik için zoom ve ölçekleri de düzgün ayarla survivor için vs ve diğer oyunlara göre".
Bu belge ölçüm ve öneridir. **Oyun kodu değişmedi.** Yön Cenk onayına bağlı. Game Designer'ın `docs/design/survivor-mode.md`
"Kamera, zoom ve ölçek" bölümü buraya bağlanır. Rakip ölçümü: `docs/design/research/2026-12-17-survivor-meta.md` §2.8.

## 1. Karar özeti

| # | Karar | Durum |
| --- | --- | --- |
| A | Telefon/tablet dünya zoom'u "200 bin birim² görüş" yerine **iki ölçütle** seçilir (§4): karakter ≥ 30 css px ve kısa eksen yarı görüşü ≥ 190 birim. iPhone 390×844 ve 402×874'te **z 4 → 3**. SE, 320, yatay telefon, PC değişmez. | Öneri, Cenk onayı bekler |
| B | Doğuş halkası dikeyde de "görüş kutusu + 56" kuralına geçer (Research seçenek 1). Yandan gelen düşman ekran dışında 12–16 sn yerine ~3 sn yürür. **Simülasyon değişir**, `balance:gate` ister. A'dan bağımsız ikinci adım. | Öneri, Designer + QA kapısı |
| C | **Dinamik zoom-out yok** (§6). | Karar |
| D | Hızlı tipleri yandan yavaşlatmak (Research seçenek 3) **reddedildi**: tip hızı kimliktir ve yöne göre değişen hız okunmaz. | Karar |
| E | Yan kenar uyarısı (seçenek 2) şimdilik gereksiz: grup rozeti zaten var, A ile hızlı tipte uyarı süresi 2 sn'ye çıkar. B sonrası yeniden bakılır. | Ertelendi |

## 2. Yöntem

- Betik: `game/tools/survivor-zoom-shots.mjs` (dev sunucu açıkken; `MODE=measure` yalnız ölçüm). Görüş, HUD ve doğuş sayıları
  `layout.ts`, `hud-v2.ts`, `notice-strip.ts`, `spawn-ring.ts` saf fonksiyonlarından, kamera ve düşman sayıları gerçek sahneden.
- Tanımlar: karakter boyu = 34 birim (Pınar'ın görünür boyu 34; zombi 30; 40×34 karenin yüksekliği). Hız = `ed.json` `spd` × 1,13
  (doğuşta 1,02–1,24 arası). Oyuncu hızı 60 (persona 52–66). "Yürüyerek karşılaşma" = kenar uzaklığı ÷ (düşman + oyuncu hızı).
  Zombi 16 = yavaş, yalaka 24 = orta, mail 31 = hızlı. "HUD dolu" = boss çubuğu + 2 satır bildirim kartı + çipler görünür.
- Saf hesap gerçek kameradan doğrulandı (iPhone z4: 292,5×633 birim, kamera `zoom 4`). Bilinen sınır: kareler ve crowd koşusu erken gün (02:30, ~25 düşman). Geç gün kalabalığı ölçülmedi.
- "Önerilen zoom" kameraya `setZoom` + `setFollowOffset` ile bellekte uygulanır (`fitZoom`'un yaptığı). Kalıcı değişiklik yok.
  Sahne: tohum 7, Pınar, `G.t = 200`, aynı dünya yerleşimi (70 dağınık + 14 yalaka kümesi + 18 zombi yayı), yalnız zoom değişir.

## 3. Bugünkü değerler (ölçüm)

| Cihaz (css, DPR) | Zoom | Görüş (birim) | Karakter / ekran yük. | Karakter css px | Yarı görüş yatay / dikey (karakter boyu) |
| --- | --- | --- | --- | --- | --- |
| iPhone 390×844, 3 | 4 | 292,5×633 | %5,4 | 45 | ±4,3 / ±9,3 |
| iPhone 17 402×874, 3 | 4 | 301,5×655,5 | %5,2 | 45 | ±4,4 / ±9,6 |
| SE 375×667, 2 | 2 | 375×667 | %5,1 | 34 | ±5,5 / ±9,8 |
| 320×568, 2 | 2 | 320×568 | %6,0 | 34 | ±4,7 / ±8,4 |
| Telefon yatay 844×390, 3 | 3 | 844×390 | %8,7 | 34 | ±12,4 / ±5,7 |
| PC 1920×1080, 1 | 2 | 960×540 | %6,3 | 68 | ±14,1 / ±7,9 |
| PC 1366×768, 1 | 1 | 1366×768 | %4,4 | 34 | ±20,1 / ±11,3 |
| iPad 820×1180, 2 (ek) | 4 | 410×590 | %5,8 | 68 | ±6,0 / ±8,7 |

Rakip bandı (Research §2.8, ±%15): karakter %4,2–6,5; yatay ±13–21; dikey ±7,5–12. PC bandın içinde. **Telefon yatayda dar**
(±4,3–5,5); dikey yeterli.

### 3.1 Düşman ekranda belirdikten sonra (saniye)

| Cihaz (zoom) | Duran oyuncu, yandan: zombi / yalaka / mail | Yürüyerek karşılaşma, yandan, mail | Duran, üstten: zombi | Ekran dışı yürüyüş zombi: yan / üst |
| --- | --- | --- | --- | --- |
| iPhone 390 (z4) | 8,1 / 5,4 / **4,2** | **1,54** | 17,5 | 12,5 / 3,1 |
| iPhone 402 (z4) | 8,3 / 5,6 / 4,3 | 1,59 | 18,1 | 12,9 / 3,2 |
| SE (z2) | 10,4 / 6,9 / 5,4 | 1,97 | 18,4 | 12,1 / 4,0 |
| 320 (z2) | 8,8 / 5,9 / 4,6 | **1,68** | 15,7 | 10,5 / 3,6 |
| Telefon yatay (z3) | 23,3 / 15,6 / 12,0 (üstten 10,8 / 7,2 / 5,6) | 4,44 (üstten 2,05) | 10,8 | 3,1 / 3,1 |
| PC 1080p (z2) | 26,5 / 17,7 / 13,7 | 5,05 | 14,9 | 3,1 / 3,1 |
| PC 1366 (z1) | 37,8 / 25,2 / 19,5 | 7,19 | 21,2 | 3,1 / 3,1 |

Research'ün kod okuması doğrulandı (iPhone 402: yandan zombi ~8 sn, mail ~4,3 sn). PC'de doğuş halkası eşit (3,1 sn her yönde);
**yalnız dikey telefonda** yan ekran dışı yürüyüş üstten 4 kat uzun.

### 3.2 HUD ve dokunma bölgeleri (mantıksal px, `layout.ts` + `hud-v2.ts`)

| Cihaz | HUD normal / en dolu (ekranın %) | En dolu halde oyuncunun üstünde net görüş (karakter) | Ulti dokunma alanı | Başparmak bölgesi |
| --- | --- | --- | --- | --- |
| iPhone 390 (z4 → z3) | %20 / %29 | 3,8 → **5,1** | 80×80 sol alt | alt %30 = 253 px |
| iPhone 402 (z4 → z3) | %21 / %30 | 3,9 → 5,2 | 80×80 | 262 px |
| SE | %20 / %30 | 3,7 | 72×72 | 200 px |
| 320 | %23 / %36 | **2,2** | 72×72 | 170 px |
| Telefon yatay | %13 / %28 | **0,6** (bildirim kartı oyuncuya dayanıyor) | 72×72 | 117 px |
| PC 1080p | %15 / %20 | 4,1 | 72 (fare) | n/a |
| PC 1366 | %7 / %13 | 7,4 | 72 | n/a |

"En dolu": boss çubuğu + iki satırlık bildirim kartı (58 px) + çipler. Joystick tabanı Ø128 mantıksal, ulti'nin karşı alt köşesinde
(`game/CLAUDE.md` F5S). Bunlar zoom'dan bağımsız (mantıksal px); zoom değişince dünya birimi karşılığı değişir.

### 3.3 Sürü ve grup okunurluğu

- **Kalabalık yoğunluğu** (ekranda 220 düşman varsa, düşman başına görüş alanı ÷ sprite ayak izi 20×30; 1 = ayak izleri ekranı tam
  doldurur, ≥ 2 = en çok yarısı dolu): iPhone z4 **1,40**, iPhone z3 **2,49**, SE 1,89, 320 **1,38**, PC 1080p 3,93, PC 1366 7,95.
  Bu bir üst sınır senaryosu (hepsi görüşte); gerçek dağılım halka boyunca.
- **Grup cephesi / görüşün dik boyutu** (`waves.json` yaylar): pack 0,05–0,23, stream 0,02–0,08, **spread kapı üstte/altta 1,01**
  (iPhone, SE 0,83, PC yan kapıdan 0,83). Yani gevşek cephe dikey telefonda tam ekran genişliği kadar; sığıyor ama köşeler
  kenara değiyor. Oran görüş en/boy oranından gelir, **zoom'dan bağımsız**: z3 bunu düzeltmez ya da bozmaz.
- **Silah menzili / yarı yatay görüş** (otomatik hedef 130–200, Lazer 190 + 20): iPhone z4 **1,03 (150) ve 1,44 (210)** yani silah
  ekran dışındaki düşmana vuruyor; z3 0,77 ve 1,08; SE 0,80 / 1,12; PC 0,31 / 0,44.
- Canlı koşu (duran oyuncu, 20 sn, tohum 7, erken gün): görünür düşman tepe 28–30, ortalama 10–14. Bu veri kalabalık hedefini
  kanıtlamaya yetmez (gün erken, ~25 düşman); z3'te ortalama düşük çıkması (9,5 / 14,1) ilk 20 sn'de halka 372 → 489 birime
  büyüdüğü için düşmanın daha geç varmasıdır, kalıcı yoğunluk farkı değil. **Geç gün kalabalığı ve boss'lu an ölçülmedi.**

## 4. Hedefler (Survivor, telefon dikey; PC tabloda)

| Ölçüt | Hedef | Gerekçe |
| --- | --- | --- |
| Karakter boyu | ≥ 30 css px ve ekran yüksekliğinin ≥ %3,8'i; üstü %6,5 | rakip bandı %4,2–6,5; 30 px altında yüz ve silah okunmaz |
| Kısa eksen yarı görüşü | ≥ 190 birim (≥ 5,6 karakter) | hızlı tip + oyuncu 60 hızla karşılaşınca ≥ 2,0 sn uyarı; en uzun silah (210) görüşe sığar |
| Fark etme süresi | duran oyuncu, yandan, hızlı tip ≥ 5 sn; yürüyerek ≥ 2,0 sn | VS/Brotato oyuncusu yan kenarda bu payı PC'de alır (PC 5–7 sn) |
| HUD altı net görüş | en dolu halde oyuncunun üstünde ≥ 5 karakter | boss + bildirim varken de kaçacak yer görünsün |
| Sürü okunurluğu | tavanda (220) düşman başına alan ≥ 2 ayak izi | üst üste binme en çok yarım ekran |
| Doğuş dengesi | yan ve üst ekran dışı yürüyüş farkı ≤ 1,5× | bugün 4× (B adımı) |
| Zoom | tam sayı, yumuşatma yok | pixel art kuralı |

Bugünkü durum: iPhone z4 karakter ✓, yarı görüş ✗ (146), yürüyerek 1,54 ✗, duran 4,2 ✗, HUD altı 3,8 ✗, yoğunluk 1,40 ✗,
doğuş dengesi ✗ (4×). PC 1080p: hepsi ✓ (yatay ±14, dikey ±7,9 sınırda).

### Kural önerisi (`worldZoom`, yalnız PHONE ve TABLET profili; PC `deskK` kalır)

```
zMin = ⌈ 30 × DPR / 34 ⌉          karakter ≥ 30 css px
zMax = ⌊ kısa_kenar_cihaz_px / 380 ⌋  kısa eksen yarı görüşü ≥ 190 birim
z    = max(zMin, zMax, 1)          çakışırsa karakter okunurluğu kazanır
```

Bu, "200 bin birim²" aramasının yerini alır. Alan ölçütü ekran oranına göre aldatıyordu (uzun telefonda yatay görüşü kısıp dikeyi şişiriyordu).

## 5. Cihaz zoom tablosu (bugün → önerilen)

| Cihaz | Bugün | Önerilen | Görüş (birim) | ± yatay / dikey (kar.) | Karakter %, css px | Yürüyerek mail (yan) | HUD altı net | Not |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| iPhone 390×844 @3 | 4 | **3** | 390×844 | ±5,7 / ±12,4 | %4,0, 34 | 2,05 ✓ | 5,1 ✓ | alan 185 → 329 bin |
| iPhone 17 402×874 @3 | 4 | **3** | 402×874 | ±5,9 / ±12,9 | %3,9, 34 | 2,12 ✓ | 5,2 ✓ | |
| SE 375×667 @2 | 2 | 2 | 375×667 | ±5,5 / ±9,8 | %5,1, 34 | 1,97 ≈ | 3,7 ✗ | z3 karakter büyütür ama ±3,7'ye düşürür: kalır |
| 320×568 @2 | 2 | 2 | 320×568 | ±4,7 / ±8,4 | %6,0, 34 | 1,68 ✗ | 2,2 ✗ | z1 karakteri 17 px yapar: kalır; telafi B + HUD |
| Telefon yatay 844×390 @3 | 3 | 3 | 844×390 | ±12,4 / ±5,7 | %8,7, 34 | 2,05 (dikey) | 0,6 ✗ | z2 karakteri 23 px yapar: kalır; bildirim kartı oyuncuya dayanıyor (Engineer/UX HUD notu) |
| PC 1920×1080 @1 | 2 | 2 | 960×540 | ±14,1 / ±7,9 | %6,3, 68 | 5,05 ✓ | 4,1 ≈ | rakip bandında |
| PC 1366×768 @1 | 1 | 1 | 1366×768 | ±20,1 / ±11,3 | %4,4, 34 | 7,19 ✓ | 7,4 ✓ | z2 ±10/±5,6'ya düşer: kalır |
| iPad 820×1180 @2 (ek) | 4 | 4 | 410×590 | ±6,0 / ±8,7 | %5,8, 68 | 2,16 ✓ | 4,4 ≈ | kural aynı sonucu verir |

Kural, ölçülmeyen cihazlar için hesapla (kare yok): iPhone 15/16 393×852 @3 → 3; 15 Pro Max 430×932 @3 → 3; iPhone mini 375×812 @3
→ 3 (yarı görüş 187,5); Android 360×800 @3 → 3 (180); 412×915 @2,625 → 3 (180). Bugünkü zoom bu cihazlarda **ölçülmedi**.
MacBook (`deskK` 3, 960×600) Research ve layout-system'de var, burada yeniden ölçülmedi.

### z = 3'ün bedeli (iPhone)

- Karakter 45 → 34 css px (%5,4 → %4,0). Rakip bandının alt kenarı (Brotato %4,5, 20MTD %4,2). Parmak altında kalmaz (karakter ortada, parmak alt %30).
- Görüş alanı %78 büyür: aynı tohumda ekranda daha az üst üste biner. Yoğunluk 1,40 → 2,49.
- Doğuş halkası görüşten hesaplanır: 372 → 489 birim. **Yandan gelen düşman ekran dışında 12,5 → 16,3 sn yürür** (üstten 3,1 → 3,7).
  Bu, B adımı olmadan boşluk hissini artırır. A'yı B ile birlikte vermek daha doğru.
- Denge: ekranda aynı anda görünen düşman erken oyunda azalabilir (ilk 20 sn ölçüsü). `balance:gate` koşulmadı: **ölçülmedi**.
- Efekt ölçeği (`fxUp`): stepUp(3)=4 → 1,33, ekranda 4 cihaz px/sanat px; z4'te 1,25 × 4 = 5. Mermiler ve halkalar ~%20 küçük çizilir.
- Balon/plaka yazısı: `worldFont` katsayısı z/(4/3) = 0,75 ama taban 12 css px; karede balon kontrol edilmedi: **ölçülmedi**.

## 6. Dinamik zoom-out kararı: gerekmez

1. **Rakiplerde yok** (Research §2.8: altı oyunda bulunamadı).
2. **Menzil görüşe sığıyor**: en uzun otomatik menzil 210 (Lazer/Projeksiyon 190 + 20) ve alan silahları (Faks 58, Kart Turnike 62 × 1,6 = 99, Gece Yaması 28 × 3,2 ≈ 90) iPhone z3'te yarı yatay görüşün (195) içinde; PC'de 0,31–0,44'ü. Build büyüdükçe sınır
   alan perk'leridir; bir silah yarı görüşü aşarsa çözüm zoom değil **otomatik hedeflemeyi görünür dikdörtgenle sınırlamak** (Designer kararı; oyuncu görmediğine vurmasın).
3. **Telefonda zaten tek adım payı var**: iPhone'da z3'ün altı z2 = 23 css px karakter (< 30). Yani zoom-out yapılacak yer kalmıyor. PC'de z2 → z1 teknik olarak mümkün (34 px) ama görüş ±28 karakter olur, düşman 34 px'e iner: okunmaz.
4. **Pixel art**: ara değer yok; her adım %33–50'lik sıçrama, oyuncu görür.

Yine de istenirse (ör. çok geniş görüş isteyen erişilebilirlik talebi): yalnız **terfi kartı açıkken** (dünya zaten donuk, `backdrop-filter` yok) tek adım `z → z−1`, karakter ≥ 30 css px kalıyorsa; yeniden açılışta 0,25 sn siyaha sönüp açılma ve doğuş halkası aynı kareden yeniden hesap (`viewR` görüşten hesaplanıyor, kendiliğinden uyar). Oyuncu ayarı ("Görüş: Normal / Geniş") olarak değerlendirilir, otomatik değil. iPhone'da seçenek yok.

## 7. Kenar durumları

- **SE (375×667)**: z2 kalır. Yürüyerek karşılaşma 1,97 sn (hedefin %1,5 altı, kabul). Asıl sorun HUD: boss + bildirim varken oyuncunun üstü 3,7 karakter.
- **320**: hedefleri tutturamıyor (1,68 sn, 2,2 karakter). z1 karakteri 17 px yapar, z3 görüşü 107 birime düşürür; z2 en az kötü. Çare B (halka) + HUD (bildirim kartı en çok 1 satır < 360 px).
- **Telefon yatay**: z3 kalır. Dikey ±5,7 (hedef 7,5 altı) kabul: ekran kısa, karakter 34 px alt sınır. Bildirim kartı ekranın %30–40'ında ve oyuncuya dayanıyor (kare: `land844-z3-bugun.png`); bu zoom'dan değil `noticeBox`'tan: Engineer.
- **PC 1366**: z1 kalır; bantta. Daha geniş değil, daha yakın isteyen (z2: ±10 / ±5,6) için ek hesap gerekir, öneri yok.
- **Boş an**: B olmadan A, yan doğuş bekleyişini 12,5 → 16,3 sn yapar (Cenk: "boss sonrası boşluk yok"). Bu yüzden A ve B birlikte onaylanmalı.

## 8. Kareler

Klasör: `docs/generated/survivor-zoom/` (gitignore'da, commit edilmez). Aynı dünya yerleşimi, yalnız zoom değişir.

| Cihaz | Bugün | Önerilen / seçenek | Yan yana |
| --- | --- | --- | --- |
| iPhone 390×844 | `iphone390-z4-bugun.png` | `iphone390-z3-onerilen.png` | `iphone390-karsilastirma.png` |
| iPhone 17 402×874 | `iphone402-z4-bugun.png` | `iphone402-z3-onerilen.png` | |
| SE 375×667 | `se375-z2-bugun.png` | değişmez | |
| 320×568 | `w320-z2-bugun.png` | değişmez | |
| Telefon yatay 844×390 | `land844-z3-bugun.png` | değişmez | |
| PC 1920×1080 | `pc1920-z2-bugun.png` | değişmez | |
| PC 1366×768 | `pc1366-z1-bugun.png` | değişmez | |
| iPad 820×1180 | `ipad820-z4-bugun.png` | `ipad820-z3-genis.png` (z3, hedef dışı: yalnız kıyas) | `ipad820-karsilastirma.png` |

Ölçümler: `docs/generated/survivor-zoom/metrics.json` (tüm zoom 1–6 için her cihaz). Yeniden üretim: `npm run game:dev`, sonra
`node game/tools/survivor-zoom-shots.mjs [cihaz…]` (`MODE=measure` kare üretmez; `SEED`, `OUT`, `BASE`).

Karelerde görülen (iPhone): oyunun kendi Yalaka Halkası (yarıçap ~80 birim) iki zoom'da da sığıyor, kenara payı 65 → 114 birim; sağdaki sıkı
küme (170 birim) z4'te ekran dışında, z3'te kenarda görünür. Karakter z3'te belirgin biçimde küçük ama yüz ve silah okunuyor; ekran
üstündeki HUD ve bildirim kartları aynı boyda (mantıksal px).

## 9. Kabul ölçütleri

A adımı (zoom) kabul:
1. `layout.test.ts` ve `hud-v2-place.test.ts`: iPhone 390×844 ve 402×874 `world.zoom === 3`; SE, 320, yatay, PC 1920/1366 aynı; kural tablosu §5 ile birebir (kural fonksiyonu için yeni birim test).
2. Her cihazda karakter ≥ 30 css px ve ≥ %3,8; zoom tam sayı (`snapDev` titremesi yok: `bubble-jitter.mjs` geçer).
3. iPhone kareleri `survivor-zoom-shots.mjs` ile yeniden üretilince §3.1 değerleri ±%5 içinde: yürüyerek mail ≥ 2,0 sn, HUD altı ≥ 5 karakter, yoğunluk ≥ 2,0.
4. Cenk telefonda (`npm run game:phone`) 3 mesai oynar ve onaylar. Boss girişi (VS kartı değişmez), balon ve ulti düğmesi okunur.
5. `npm run check` yeşil; `balance:gate` Pzt h1 ve Cum h3 orta/güçlü satırlar aynı bantta (zoom doğuş halkasını büyütür: simülasyon etkilenir).

B adımı (halka) kabul: dikeyde de `spawnDist` görüş kutusu + 56; yan/üst ekran dışı yürüyüş farkı ≤ 1,5×; `balance:gate --full` yeşil;
`day.mjs` boss/banner sayıları yeni tohum tablosuyla güncellenir (simülasyon bilerek değişir).

## 10. Devir ve açık sorular

- **Engineer**: `worldZoom` kuralı (§4), `layout.test.ts` beklentileri; B için `spawn-ring.ts`; landscape `noticeBox` bildirim kartı.
- **Game Designer**: B'nin denge etkisi, kapı eşikleri; otomatik hedeflemenin görünür dikdörtgenle sınırlanması (menzil > yarı görüş).
- **QA**: gate koşuları, geç gün + boss'lu kalabalıkta kare ve ölçüm.
- **Research**: rakip ulaşma süresi hâlâ ölçülmedi (video karesi).
- **Cenk'e**: (1) iPhone'da karakter %25 küçülür, görüş %78 büyür: onay? (2) A ile B birlikte mi?
- Ölçülmedi: geç gün kalabalığı, boss'lu an, Android ve diğer iPhone'lar (yalnız hesap), gerçek cihazda parmak deneyimi, `fxUp` ve balon yazısı z3 kareleri, dfx.espd zorluk çarpanı (1 varsayıldı).

## Ek: ara uzaklık (2026-12-23, varsayılan)

Cenk: "pınar sprite küçülmeli mi … sanki bir tık büyük gibi", bir basamak uzak kareye (z2) "kamera çok uzak gibi biraz azaltalım", ara uzaklık önerisine "Evet, aç". Yoğun ekranlı telefonda (DPR ≥ 2,5) z3 → z2,5: karakter 34 → 28 css px, yatay görüş ±5,9 → ±7,1 karakter. Bütün modlarda aynı; kural `modes.json cameras.wide.halfStepPx` (yarım basamakta karakter en az 26 px).

- **Yarım basamak kuralı:** sanat pikseli sırayla 2 ve 3 cihaz pikseli çizilir. Dünya kamerası cihaz piksel ızgarasında kaldığı için dizi nesneyle kayar: boş zeminde 1 piksellik adımlarda fark 0 (titreme yok). Boss ve mermi 3 piksele yuvarlanır. "Tam sayı ölçek" kuralının tek istisnası.
- **Küçük telefon (DPR 2: SE, 320), iPad 2× ve PC:** aynı kalır.
- **Zorluk (denge kapısı, 64 koşu, 18:00'e ulaşma, eski → yeni kamera):** zayıf %0 → %2, orta %44 → %42, güçlü %70 → %67; Yan Haklar doluyken %22 → %33, %81 → %89, %95 → %98. Yan Haklar'sız fark ölçüm hatasının (± 12 puan) içinde: düşman ayarı değişmedi.
