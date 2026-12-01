---
title: Faz 2 ekran şartnamesi — takaslı pasif, departman, Tadil dalı, Özlük 10 kalem, Öğle Arası, boss gündem maddesi, BitmapText HUD (R8–R14)
owner: ux-designer
status: draft
updated: 2026-12-01
---

# Faz 2: kart türleri, Özlük, Öğle Arası, boss maddesi

Kaynak: [faz2-systems.md](../design/faz2-systems.md) (Bedo) ve [faz1-cards-hints-retry.md](faz1-cards-hints-retry.md); kod `UIScene.showCards/showBossIntro/kitGrid`, `ShopScene.render`, `Access.fs` okunarak yazıldı, kod yok. Px **CSS px**; cihazlar **402×874** (`sa` üst 47, alt 34) ve **1280×800** (`sa` 0). Kart `cw` 370 / 380, adım 100 (Büyük yazı 116), yükseklik 84; PC'de yalnız dikey boşluk fazla, yatay düzen aynı. **Ortak kurallar (hepsi):** yeni kart türleri Faz 1 kabuğunu kullanır (84 px, sayı çipi 20 px, ONAY damgası sağ sütun, PC tuş numarası sol üst); çip metni ≤ 34 harf (≈ 218 px, 12,5 px), sığmayan parça düşer; her anlam **işaret/rakamla** da taşınır (yalnız renk değil); metinler Pınar'ın, aşağıdaki sığma şartları benim. Teklif sırası Bedo'nun: evrim > Tadil > departman > persona > havuz, terfide en çok 1 özel karar.

## R8 Takaslı pasif kartı
| Parça | Şart |
|---|---|
| Çip satırı | Tek satırda **iki çip**, 4 px aralık: solda **artı** (yeşil `#5be0a3`, "+%15 Hasar"), sağda **eksi** (kırmızı `#ff6b7d`, "−%8 Can"; koyu çipte 6,5:1). Sıra hep artı → eksi, işaret `+` / `−` (U+2212): renk körlüğünde de ayrışır. Her çip ≤ 104 px (2 × 104 + 4 = 212 ≤ `cw−152`). SV ≥ 1 ise çip **toplamı** yazar ("+%30 Hasar"), sığmazsa adım değeri; bir çip hiç sığmazsa eksi çip **asla** düşmez, artı kısalır ("+%15"). Eksiyi gizlemek yasak. |
| Rozet | **"⇄ TAKAS"** 10 px lavanta `#c9c1f5` (turuncu yalnız evrim); başlık alanı < 110 px'te yalnız **"⇄"**. Kart zemini pasif mavisi kalır; ayrım iki çiptir. |
| Açıklama | 1 satır, 13 px: eşin adını değil takasın **anlamını** söyler (Pınar), ≤ 40 harf. |
| Envanter/mola | Şerit ve ızgarada normal pasif gibi (ikon + SV, mavi şerit). Karar: eksi için ek işaret konmaz (gürültü); takas bilgisi kartta yaşar. |

## R9 Departman bonusu kartı (`kind: 'dept'`)
- **Zemin** `tags.json` etiket rengi (R7 şeridi kartın alt 4 px'inde kalır). **İkon:** eşleşen iki silahın ikonu 26 px, çapraz (−9,−8) ve (+9,+8), sol sütun merkezi −cw/2+34. **Rozet** "DEPARTMAN" 10 px; **ad** bonus adı (17 px).
- **Açıklama** (benim şablon, veriden): "Elindeki: Ataş · Zımba" en çok 2 ad, sonra "+1". **Çip** tek, yeşil: "Hasar +%20 · %10 sersemlet", "Hasar +%15 · %20 yavaş", "Devrilen +0,5 can", "Devrilen XP +%25", "Hasar +%15 · boss +%25" (hepsi ≤ 28 harf, sığar).
- Mola: reçete bloğundan sonra **"DEPARTMAN"** tek satır, 24 px: alınan bonusların etiket rengi 10×10 kare + ad (12 px). Dikey bütçe: mola 402'de ≈ 640 + 30 < 793.
- İlk-kez ipucu (R3.1 tek satır, o ekranda): "Aynı departmandan iki silah: küçük bonus." Metin Pınar'ın; slot: kart `+36` payı.

## R10 Tadil dalı kartı (A/B)
| Parça | Şart |
|---|---|
| Grup | İki dal kartı **aynı silahın**; kartların üstünde 24 px **bant** (y0−66…y0−42): "ATAŞ · TADİL ONAYI" 11 px 800 silah etiket renginde şerit + sağda "A / B". Bant dolayı ipucu payını alır: o terfide R3.1 overlay ipucu sonraya kalır. Kart 3 (normal) 10 px ek aralıkla ayrılır (y0+210). Başlık **"TERFİ!"** kalır, evrim yok. En düşük hâlde son kart alt kenarı: 402'de y0 341 → 617 < 793; Büyük yazı ≈ 679 < 840. |
| Dal kartı | Zemin silah etiket rengi; ikon silahın ikonu 34 px, sol altında **14×14 harf rozeti** "A"/"B" (koyu çip, 10 px; sayı rozeti sol üstte, çakışmaz). Başlık dal adı 17 px; açıklama 1 satır davranış (≤ 34 harf). **İki çip:** yeşil kazanç ("2,6× hasar"), kırmızı bedel ("tek mermi"); bedel yoksa "bedel yok" gri çip değil, tek yeşil. |
| Beklerken | Bekleyen Tadil'li silahın envanter ikonunun sağ üstünde 8×8 **beyaz elmas**; son hakta (3. terfi) banta "SON HAK" eklenir. Normal kart seçilince elmas kalır. Mola ızgarasında seçilmiş dal: hücre sol üstte 12×12 koyu "A"/"B". |
| Seçim | Aynı ONAY damgası; 0,4 sn envanter şeridinde silah ikonu çerçeve parlar. Seremoni evrim gibi dünyayı durdurmaz. Veri açığı: `mods.*.num {up, down}` (≤ 14 harf) — Bedo/Pınar. |

## R11 Özlük 8 → 10 kalem + run içi düğmeler
**Özlük ekranı:** 8 stat kalemi sonra **18 px ayraç** "KONTROL · her mesaide kullanılır" (10 px 800 muted, ls 1) ve yeni 2 kalem. `RH = ⌊(btnTop−8−rows.y−18)/10⌋`: 402 normal ≈ 56 (tight değil), Hafta sonu ≈ 50 (tight; düğme 34, dokunma alanı +8 ile 50); PC 1280×800 normal ≈ 57, tek sütun cw 400. **RH < 48** çıkarsa (SE) başlık sabit, satırlar `ScrollArea`, RH 54. Açıklama 1 satır ≤ 42 harf (cw−130). Kutucuk sayısı veriden (`max` 3→2/4 olsa sığar: 4 × 9 px).
**Terfi kartı ekranı (run içi), eylem satırları** son kartın altında, her düğme **44 px**, ikincil koyu `btn2`, 8 px aralık; yalnız hakkı olan (Özlük sv ≥ 1) görünür, kalan 0 ise alfa 0,45 "(0)". Satır 1: "Yeniden değerlendir (n)" + "Atla (n)"; satır 2: "Kapsam dışı (n)" (tam genişlik 370). 402'de satır merkezleri 619 ve 671, renk anahtarı 709 (< 840); Tadil'li terfide +34, Büyük yazıda ≈ +62. PC: kartlar 1–3, Tab kartlardan sonra düğmelere; **kısayol yok** (yanlış tuş kart kaybettirmesin).
- **Atla:** kart almadan kapanır, oyuncu üstünde "+%3 prim" (sarı) 1 sn; 450 ms soluk (kaza koruması, R4.1 gibi); tutanak prim dökümüne satır "Atla (2×) +%6".
- **Kapsam dışı modu:** başlık "KAPSAM DIŞI", altında 13 px "Birine dokun: bu mesai bir daha gelmez." Uygun kartlara 2 px beyaz **kesik** çerçeve; evrim, Tadil, departman, can kartları alfa 0,4 ve damga sütununda **"ÇIKARILAMAZ"** 10 px (renksiz). Dokununca kırmızı damga "KAPSAM DIŞI", 200 ms sonra kart yenisiyle değişir (reroll animasyonu), hak −1. Düğme etiketi "Vazgeç"e döner; Esc/geri de çıkar; mod açıkken Yeniden/Atla gizli. İlk kullanımda R3.1 tek satır ipucu.

## R12 Öğle Arası (tek ekran, yalnız tam mesai)
Terfi kartı kabuğu aynen: başlık **"ÖĞLE ARASI"** (46 px), altında 13 px "12:30 · Zaman durdu. Birini seç ya da yemekhaneye in." (Pınar). Kart zemini **`#9fe3c0`** (silah/pasif/özel/evrim renklerinden ayrı; renk anahtarı bu ekranda gösterilmez). Kartlar: **Tabldot** (çip "Can tam · maks +%10"), **Masa Sohbeti** (başlık "Masa Sohbeti", açıklama o anki pasifin adı, çip R2'nin sayı çipi; hiç pasif yoksa kart gizlenir, 2 kartla kalır), **Tatlı** (çip "60 sn XP ×1,4"). Altta **44 px ikincil düğme tam genişlik "Yemekhaneye in · prim +%15"** (402: merkez 619); birincil sarı yok, çünkü asıl iş kartlardır. Özlük düğmeleri (Yeniden/Kapsam/Atla) bu ekranda **yok**. PC: 1–3, Tab düğmeye, **Esc = yemekhaneye in** (450 ms koruma). Hedef: medyan < 6 sn; ekran VHS/mola değil, `backdrop-filter` yok, dünya donuk.
**Tatlı sayacı (HUD):** TERFİ çubuğunun (y 72, yükseklik 14) sağ ucuna yaslı 12 px yüksek koyu çip "×1,4 · 42" (10 px, sarı); çubuğu kısaltmaz; son 5 sn nabız yok, yalnız soluklaşır.

## R13 Boss intro kartında gündem maddesi
Boss `buildBossIntro` akışı bozulmaz: tag, ad, büst, balon, ipucu, "Dokun · mesaiye dön". **Gündem plakası** ipucu satırının altına, `y = tipAlt + 12`, genişlik `bubW` (360/370), yükseklik **58**: `paper` çerçevesi (krem, mürekkep yazı) + sol 4 px boss rengi şerit; üstte "GÜNDEM MADDESİ" 10 px 800 muted, altında madde adı 17 px (Pixelify), sağda tek satır 13 px etki (≤ 34 harf: "10 sn'de bir 2 sn hedeflenemez"). 402'de 2 satır söz + 2 satır ipucu: plaka 677–735, "Dokun" 806'da (boşluk ≥ 60); en uzun hâlde 713–771 hâlâ sığar. PC 800'de 623–681 (yazı Büyük yazıda ×1,25: plaka 66, yine sığar). Girişte balon bitince 180 ms alttan kayar, `stamp` sesi bir kez; **intro süresi uzamaz**, dokunma kapatır. Madde yoksa plaka hiç yok (boşluk bırakma). Oyunda: etki başlayınca boss üstünde 1,5 sn madde adı (`floatText`, 10 px, boss rengi); boss halkası/ok/slow-mo aynen.

## R14 BitmapText HUD ve hasar sayıları
Kapsam: saat (30), SV rozeti (11), öldürme sayısı (15), can sayısı (10), Tatlı çipi, hasar sayıları (boss'ta büyük boy), Özlük fiyatı (16). **Web fontta kalır:** Rubik gövde, Pixelify başlıklar ve Türkçe harf içerenler ("TERFİ", "ULTİ"; İ/Ğ/Ş atlasa R23'te). Atlas glifleri: `0-9 : / % + − × . , ₺ ★ x`, "SV". **Okunurluk şartı:** 3 px siyah kontur glifin içine pişirilir (BitmapText stroke bilmez); renk `setTint` (hasar `#8fb8ff`, kritik/boss tint ile). **Keskinlik:** yalnız 4 boy (10, 15, 20, 30), her biri tam sayı ölçek × DPR, `NEAREST`; ara ölçek yok (hasar `s` 1,1 → 15 px, boss 1,3 → 20 px; 20 px dördüncü boy). **Büyük yazı** HUD'u bugün olduğu gibi etkilemez (`Access.fs` yalnız balon/kart). Kabul: aynı yerde ±1 px, önce/sonra ekran görüntüsü 402 ve 1280, kontrast gerilemez, `game:phone` FPS eşit ya da yüksek.

## Doğrulama ve açık
Ekran görüntüsüz şartname; uygulanınca 402×874 ve 1280×800'de önce/sonra, Büyük yazı açık, `?test` sessiz. Açık: (engineer) `pd.json trade` iki çip için `numLine` uzantısı, `mods.*.num`, `rollOptions` banlı küme, `Option` türleri `cardInfo`'da, Atla sayacı; (Pınar) tüm adlar/etki satırları, 3 ipucu; (Cenk) Esc = yemekhaneye in ve Özlük ayraç metni; (artist) BitmapText atlası + ₺.
