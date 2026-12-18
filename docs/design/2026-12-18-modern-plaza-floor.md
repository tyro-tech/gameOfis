---
title: Modern plaza katı (Mülakat): daha açık alan, cam bölme, kolon ızgarası, kuşbakışı önizleme
owner: ux-designer
status: draft
updated: 2026-12-18
---

# Modern plaza katı (Survivor / Mülakat)

İstek (Cenk): "ofiste biraz daha açık alan olabilir. ve daha modern bir plaza katı tasarlayabiliriz. rahat görmek için oyun oynarken. yine eşyalar engel olarak olsun odalar olsun ama açık alan yoğunluğunu biraz arttıralım".
Bu belge **önizleme ve öneridir; oyun kodu ve veri değişmedi.** Kaynaklar: `game/src/data/office-rooms.json` + `systems/floor-plan.ts` (bugünkü kat), `docs/design/survivor-mode.md` §5 (mekânlar), `docs/ux/2026-12-17-survivor-camera.md` (z3 görüş).
Kare: `docs/generated/modern-floor/before-after.png` (gitignore'da; üretim `npx vite-node game/tools/playtests/2026-12-18-modern-floor-plan.mjs`). Sol: bugünkü gerçek plan (tohum 7, 3×3 blok, merkez lobi). Sağ: öneri aynı pencerede. Kırmızı çerçeve: iPhone 390×844 görüşü (z3).

## 1. Bugünkü kat (ölçüm)

Yöntem: 960×960 birimlik 3×3 blok penceresi, 4 birimlik ızgara. Bugün 300 pencere (12 tohum × 25 merkez), öneri 600 rastgele-kurallı pencere. "Serbest" = duvar, cam ve eşya kutusu dışı. **Bugün eşya çarpışmasız** (`game/CLAUDE.md` "Mobilya çarpışmasız"; yalnız duvar/cam oyuncuyu tutar); "eşya engel" sütunu Cenk'in istediği durumu ölçer.

| Ölçüt | Bugün | Öneri |
| --- | --- | --- |
| Duvar + cam (yürünemez) | %5,4 | %2,0 |
| Görüşü kapatan düz duvar (cam hariç) | %3,8 | %0,4 |
| Eşya alanı (engel varsayımı) | %7,2 | %5,7 |
| **Serbest alan (duvar + eşya dışı)** | **%87,4** | **%92,2** |
| Serbest alan, eşya geçilebilir (bugünkü gerçek) | %94,6 | %98,0 |
| Oda sayısı / 9 blok | 7,3 | 4,7 |
| Eşya sayısı / 9 blok | 116 | 95 |
| Ort. serbest genişlik (en yakın engele uzaklığın 2 katı, tavan 192 birim) | 74 | 78 |
| Engele < 12 birim yakın serbest alan (dar nokta) | %14,0 | %9,3 |
| Koridor (blok arası, sabit) | 32 | 32; omurgada 320 |

Okuma: bugünkü kat zaten %87–95 boş; "kalabalık" hissi **sayıdan değil dağılımdan**: 116 küçük eşya her yere serpilmiş (kimse bitişik boşluk görmüyor), 7 küçük opak oda (wc, depo) görüşü kesiyor, ve eşyalar engel olursa her biri tek tek yolu böler. Telefon görüşü (390×844) 1,2 × 2,6 blok.

## 2. Öneri

**Hedef:** serbest alan %87 → **≥ %92** (eşya engelken), oda 7,3 → **≤ 5** / 9 blok, eşya sayısı 116 → **≤ 100**, opak duvar %3,8 → **< %1** (cam). Eşyalar kümelenir (ada, kanepe öbeği) ve bitişik boşluk bırakır; masa/raf/kolon engel kalır.

Modern plaza öğeleri (sağdaki kare):

| Öğe | Nasıl | Neden |
| --- | --- | --- |
| **Omurga (atrium)** | `bi mod 3 = 0` blok sütunu hep atrium: boş, 4 kolon (ızgara 144: 72/216), 1 uzun jardiniyer, 2 puf. 320 birim genişlik = telefon görüşünün %82'si | "Rahat görmek": ekranda her zaman geniş, yönü belli bir yol; merkez lobi omurgada |
| **Cam bölme odalar** | toplantı, yönetici ofisleri, telefon kabini `glass` (geçilmez, görüş açık); düz duvar yalnız servis (wc/sunucu/depo birleşik) | Oda kalır, oyuncu içeriyi ve kapıya yaklaşan grubu görür |
| **Açık çalışma adaları** | 2 × `island4` tek şeritte, yanında 168 birim boş şerit | Bugünkü `island6` ×2 + `island4` yerine |
| **Lounge / kafe** | 2 kanepe + puf + langırt tek köşede kümelenir | Dağınık poufların yerine bir "durak" |
| **Kolon ızgarası** | yalnız omurgada; diğer varyantlar kolonsuz | Yön duygusu, ama yan bloklarda boşluk korunur |

Bölge ağırlıkları (omurga dışı): islands 34, lounge 18, meeting 16, service 8, exec 7, nook 7; aynı tip yan yana gelmez (bugünkü kural). Mutfak ve sunucu bu ilk sürümde yok (kural kırılması gerektiren mekânlar için sonra; §4).

**Kapılar (oda duvarları gerçek fizik, odaya yalnız kapıdan girilir).** Her oda ayrı kenarlarda iki kapı (bugünkü kural; ikincisi `spawn: false` kaçış kapısı), ağız 16 birim (Cenk 2026-12-11; oyuncu kutusu 10 birim). Planda sarı:

| Varyant | Oda (x,y,w,h oda içi) | Kapı 1 | Kapı 2 (kaçış) |
| --- | --- | --- | --- |
| meeting (cam) | 64,32,160,96 | güney, ortada | batı, ortada |
| exec (2 cam ofis) | 16,16,96,80 ve 176,16,96,80 | güney (A ortada, B %30) | A doğu, B batı (aradaki 64 birimlik boşluğa açılır) |
| service (duvar) | 16,16,112,96 | güney %30 | doğu %80 |
| islands (telefon kabini, cam) | 224,208,48,48 | batı | kuzey |

Kapının önü her zaman boş bırakıldı (eşya kapı ağzından en az 10 birim içeride); doğrulama `floor-plan.test` iki yoldan çıkış kuralı ile yapılır (veriye geçince).

## 3. Telefonda ne değişir

- iPhone z3 görüş 390×844: öneride omurgada ekran neredeyse boş (4 kolon + jardiniyer + 2 puf), yan blokta 1–2 eşya kümesi (kareyi kırmızı çerçeveyle karşılaştır).
- Güvenli alan/HUD etkilenmez (dünya çizimi). Cam odaların içi okunur: düşman grubu odanın dışında kalan kapıdan gelir, oyuncu odaya girerken duvar arkasında sürpriz yok (kapı sarı çerçeve, `door_*_1` açık kare mevcut).
- Parmak devamlılığı: eşya engel olunca joystick'te "yaslan ve kay" (`walls.ts slide`) aynı şekilde çalışmalı; takılma ölçütü: bot `wallHit` ≤ %0,1 adım (bugünkü ölçü).

## 4. Hikâye ve mekân ilişkisi, veri önerisi

- **Hikâye haritasını değiştirmez.** `collide.off: [story, tutorial]` zaten mod bazlı; harita da mod bazlı olur.
- Veri: `modes.json` `survivor` kaydına `"map": "modern"` (yoksa `"classic"` = bugünkü; kural `_*Rules` gibi tek satır). `office-rooms.json`'a `maps.modern` (spine: `{ axis: "bi", every: 3, zone: "atrium" }`, `fillMax: 0.12`, bölge ağırlıkları, varyantlar). Varyantlar motorun kendi biçiminde yazıldı (önizleme betiği `expandVariant`'ı olduğu gibi çağırır), yani JSON'a taşımak kopyalamadır.
- Kod devri (Engineer): `planBlock/zoneAt` harita parametresi + omurga kuralı; eşya katılığı için `WallGrid`'e `solid` eşya kutuları (yalnız oyuncu, §5 karar 2); `fillMax`/`pocket` testi harita başına; `loot.ts spotOf` zaten eşya dışı seçer. Art (Artist): `column`, `sofa`, `planter` kareleri (bugün yok; önizlemede düz renk blok).
- **Mekânlarla ilişki:** survivor-mode §5'te "Açık Ofis" = bugünkü kat, "yok (temel)". Önerim: **modern kat Açık Ofis'in yerine geçer** (Mülakat'ın temel mekânı); bugünkü kat `classic` olarak Hikâye'de ve diğer modlarda kalır. Diğer 7 mekân kendi şablon setini aynı `maps` mekanizmasıyla alır; Yemekhane/Sunucu varyantları modern dilde sonra.

## 5. Ölçüm ve risk

Hedefli denetim yeter, tam oynanış gerekmez; ama **simülasyon değişir** (eşya katı, düşman akışı, kapı seçimi): `balance:gate` Survivor satırları + `tests/walls.mjs` senaryoları kod gelince koşulur (bu belgede ağır koşu yok). Kare denetimi kod gelince 402×874 ve 1280×800, `?test` sessiz.

## 6. Cenk'e açık kararlar (en fazla 4)

1. **Modern kat Açık Ofis'in yerine mi (önerim), yoksa seçilebilir 9. mekân mı?**
2. **Eşyalar oyuncuya engel olsun mu?** Bugün hiçbiri engel değil. Önerim: yalnız masa/raf/kolon/kanepe/langırt katı; bitki, puf, koli, sandalye geçilir (takılma ve kıstırma riski düşük kalır).
3. **Düşman da duvar ve katı eşyadan etkilensin mi ("gerçek fizik")?** Bugün düşman duvardan geçer (E6 ölçümü: kayan düşman oyuncuyu odada kapana kısıp hasarı +%67 oynatıyordu). Önerim: oyuncu için gerçek, düşman için aynı kalsın; istersen düşman yalnız cam/duvarda yavaşlasın (ayrı ölçüm).
4. **Kapı ağzı 16 birimde mi kalsın?** Cenk 2026-12-11 kararı "genişletilmez". Modern cam odalarda 32 birim (iki hücre) daha rahat ve daha plaza gibi; kazanma oranı E6b ölçümünde değişmemişti. Önerim: kalsın, sorun çıkarsa 32.
