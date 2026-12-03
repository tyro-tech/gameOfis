---
title: Cenk geri bildirimi şartnamesi — etki rozetleri, terfi seçili hâli, basılı tutarak seçme, okunur font
owner: ux-designer
status: draft
updated: 2026-12-03
---

# Cenk geri bildirimi (Faz 2'den önce)

Kod yok, şartname. Okunan kod: `UIScene.effectBadges/buildAgendaBadge/todaySecs/showCards/stampMark`, `ui/keys.ts draw`, `ui/theme.ts`, `main.ts`. Px **CSS px**; cihaz **402×874** (`sa` üst 47, alt 34) ve **1280×800**; sayılar hepsinde aynı, PC'de yalnız dikey boşluk fazla. Yazılı kararlar benim; ★ = Cenk'in kararı.

## (a) Sol üst etki rozetleri: ad + kısa etki, dokun/hover, molada liste

**Bugün:** `effectBadges` yalnız `eff.split(':')[0]` yazıyor ("Uykusuzsun"), 11 px, etki görünmüyor; gündem yalnız not simgesi; **dünkü twist (`g.mod`) mola listesinde hiç yok** (`todaySecs` yalnız GÜNDEM/LANET/SABAH).
**Sonra:** HUD altında (`y = hudBottom + 6`, `x = 10`) sol hizalı **tek satırlık çip** yığını, adım 32 px. Sıra yukarıdan: LANET, GÜNDEM, DÜN (`g.mod`), SABAH (`g.morn`). En çok **3 satır**; 4. varsa 3. satır "+2 etki" çipi olur (soluk, dokunca mola). Eğitimde/yolculukta yok (şimdiki gibi).
- **Çip:** 28 px yüksek, 13 px Rubik, genişlik içeriğe göre, en çok `W − 20` (aşan etki "…" ile biter). Zemin `#0e0c16` %88, 1 px `#15171c` dış çizgi + 1 px ton kenarı. Sol 8 px işaret: **▲ sarı `#ffd84d` (ödül), ▼ kırmızı `#ff8f9c` (zarar)** (`agenda-art` TONE ile aynı; yeşil bırakılır, yalnız renk taşımasın). İçerik: `ad` (800, `#f5f1ff`) + boşluk + etki parçaları (700, ton rengi). Karma etkide (lanet) iki parça yan yana: `▼ hız +%20  ▲ prim +%30`.
- **Davranış:** 6. sn'den sonra çip %72 saydam (içerik kalır). Dokun → mevcut `g.banner(ad, tam metin)`; **PC hover** → 260 px geniş balon (Rubik 13/1,4, çipin sağında, 120 ms gecikme). Dokunma alanı çipin tamamı + 6 px, **yükseklik 32 px (44 değil: bilgi çipi, birincil eylem değil; bilinçli muafiyet)**; yanlış basmaya karşı yığının tamamı zaten mola listesine açılıyor.
- **Mola:** "Bugün" bloğuna 4. bölüm **DÜN** (`NEXTFX[g.mod]`); satırlar 14 px (şimdi 12–13). Sıra çiplerle aynı.
- **Metin üretimi (veriden, yeni cümle yok):**
  - SABAH `MORN[g.morn].eff`, DÜN `NEXTFX[g.mod]` ("Ad: etki."): `ad` = `:` öncesi, `etki` = sonrası, sondaki `.` düşer, `-%` → `−%`. Ton: SABAH `MORN.good`, DÜN `GOOD_FX` (şimdiki). Çıkan en uzun çip "Uykusuz ama keskin · silahlar %15 sık, can −%10" = 47 karakter ≈ 300 px: 402'ye sığar.
  - GÜNDEM `agendaOf(id)`, LANET `curseOf(id)`: `ad` = `.t`; etki `fx`'ten sayısal üretilir, en çok 2 parça: `%(|v−1|×100)` + işaret. Anahtar → etiket: `espd` "düşman hızı", `ehp` "düşman canı", `spawn` "düşman sıklığı", `heal` "iyileştirme", `pay` "prim", `hp` "can", `area` "saldırı alanı", `xp` "terfi hızı", `regen0` "can yenileme yok". Ton: `espd/ehp/spawn` ↑ zarar; `heal/pay/hp/area/xp` ↑ ödül; `regen0` zarar. Lanette `risk` parçası önce.
  - `fx`'i boş/sayısızsa (Sunucu Göçü, Bildirim Fırtınası, Yeni Org Şeması) `effParts(eff)[0].s` (şimdiki kod), yoksa "Ek etki yok" çipi hiç çizilmez.
  - **Yeni kullanıcı metni:** `+N etki` (çip) ve 9 etiket (yukarıdaki liste, yeni cümle değil, kalıp sözcük). Pınar'ın gözü yeterli, mizah satırı yok.
- Kod önerisi: saf `ui/effect-chips.ts` `chipsOf(g)` (birim testli: 9 gündem, 5 lanet, 15 `nextfx`, 10 `morn`; hiçbir çip 47 karakteri aşmaz).

## (b) Terfi kartı seçili hâli, ONAY damgası

**Bugün:** `keys.ts draw` her odaklanabilirin etrafına 2 px sarı + siyah kutu + köşe karoları çiziyor (kartın kendi çerçevesine yabancı) ve kart ayrıca eğilip büyüyor.
**Sonra:** kartlarda sarı kutu **yok** (`focusable(..., { ring: false })`). Seçili (hover/odak/basılı) kart: (1) 4 px **iç kenar**, rengi kart renginin %35 koyusu (`shade(info.color, −0.35)`; evrim kartında beyaz 4 px); (2) `y −3`, açı ±1,3°, ölçek 1,02 (şimdiki, 90 ms Quad.Out); (3) gölge: kart altında `#0e0c16` %55, ofset (0, 5). Komşu aralığı 16 px → ≥ 9 px kalır. Odak değişince önceki kart 90 ms'de söner. PC'de 1/2/3 ve oklar aynı seçili hâli verir. Diğer butonlarda sarı kutu kalır.
**ONAY damgası:** çakılma 110 ms (şimdiki, 2,2→1 ölçek), sonra **0,65 sn görünür kalır**, ardından `choose()` çağrılır; diğer iki kart damga anında %35 saydam olur; kapanışta tüm katman 120 ms solar (şimdi 230 ms bekleyip anında kapanıyor). Toplam damgadan sonra ≈ 0,77 sn. Ses/haptic çakılırken (şimdiki). Damga sağ sütunda (`STAMP_COL` 136), metni örtmez.

## (c) Mobilde yanlışlıkla seçme: basılı tut

**Kök neden (Cenk'in önerisinden önce):** kart `pointerup` ile seçiliyor; oyuncu parmağı joystick'teyken kartlar açılıyor, parmağı kaldırdığı an kartın üstündeyse **basmadan** seçim oluyor. Süre bunu çözmez, kural çözer.
**Kurallar (hepsi dokunmatik; kod: `showCards`):**
1. **Açılıştan sonra 0,5 sn** kart dokunuşları yok sayılır (`armAt`; kart girişi 380 ms'de biter).
2. Seçim **`pointerdown` kartın üstünde başlamadıysa** hiç sayılmaz (joystick bırakma tuzağı kapanır). Bir parmak sayılır, ikincisi yok sayılır.
3. **Basılı tut:** `pointerdown` → kart seçili hâle geçer, **kartın iç kenarı boyunca 4 px koyu halka** (`#1b1724`, sol üstten saat yönünde, çevre ≈ 930 px) `HOLD_MS`'de dolar; hâlâ basılıysa ONAY. Halka kartın kenarında olduğu için parmak örtmez; etiket şeridi (alt 4 px) ile çakışmaz (halka iç kenarda, şerit 38–42'de, halka 2–6 px iç).
4. **İptal:** bırakma, parmağın kartın dışına çıkması ya da 16 px'ten fazla kayması: halka 120 ms'de geri söner, seçim olmaz (kaydırarak başka karta geçmek serbest, halka sıfırdan).
5. Dokunuşta kısa haptic (`Haptic.select`), dolunca ONAY'la birlikte ikincisi. "Yeniden değerlendir" düğmesi basılı tutma istemez ama 1 ve 2. kurala uyar.
6. **PC:** fare tıkı, Enter, 1/2/3 **anında** (basılı tutma yok); yalnız açılıştan sonraki ilk 0,35 sn kilitli.
7. İpucu: ilk 3 terfide kart başlığının altında 12 px muted "Seçmek için kartı basılı tut." (yeni metin; Pınar/Cenk onayı). Halka zaten öğretir.
**Süre ★ varsayılan: 0,8 sn.** Cenk'in 2–3 sn'si ayarlarda **"Çok uzun 2,5 sn"** olarak durur. Gerekçe: 2–3 sn mesai başına ≈ 10 seçimde 25–30 sn ölü bekleme (mesaiin ~%9'u) ve her yanlış karttan vazgeçişte yeniden; yanlış seçimi asıl kural 1–2 önlüyor, 0,8 sn kasıtlı bırakma için yeter (iOS uzun basma 0,5 sn).
**Ayarlar (Erişim sekmesi) gerekli: evet** (motor erişilebilirlik, tek elle oynayan): satır **"Kart seçimi (dokunmatik)"**, ◀ ▶ 44×44 adımlı: `Dokun (hemen)` · `Kısa 0,5 sn` · **`Normal 0,8 sn`** · `Uzun 1,5 sn` · `Çok uzun 2,5 sn`. Dokun modunda kural 1–2 yine geçerli. Anahtar `of_hold` (ms; 0 = dokun), `Access.hold`. Test `?test` bot: hold 0 (anında).

## (d) Font: okunur gövde, pixel yalnız ızgarada

**Bulgu:** Rubik zaten pakette (`@fontsource/rubik` 400/600/800, `FONT_BODY`, `BootScene` önyüklüyor); kart açıklaması Rubik. Okunmayanlar **boyut**: kodda 10 px Rubik ×9, 11 px ×12, pixel 10 px ×5 (gün etiketi, boss adı/mesafe, HP sayısı), balon 11 px. 12 px altı kalmayacak.
**Kural:** Rubik = okunacak her cümle; Pixelify/Tiny5 (`FONT_PIX`) = yalnız büyük başlık, rakam, kısa etiket ve yalnız **16 / 24 / 32 (48)** px. Pixel font ızgaraya oturmuyorsa (10, 13, 15 px) ya Rubik 800'e ya 16'ya gider. Telefonda **gövde ≥ 14 px, ikincil/etiket ≥ 12 px, mutlak alt sınır 12**. Büyük yazı (`Access.fs`) çipleri, ipucunu, mola ve Özlük açıklamalarını da ×1,25 yapar (şimdi yalnız balon, ara sahne, kart).
| Metin | Font | Boyut (şimdi → sonra) |
|---|---|---|
| Kart açıklaması | Rubik 400/600 | 13–13,5 → **14** (sığmazsa en çok 12,5'e iner) |
| Kart başlık rozeti (YENİ/SV/ÖZEL), etiket adı | Rubik 800 | 10 → **12** |
| Etki çipi (ad / etki) | Rubik 800 / 700 | 11 → **13** |
| İlk-kez ipucu, mola/bugün satırı, bildirim gövdesi | Rubik 400 | 12–13,5 → **14** |
| Bildirim üst satırı ("OF!İŞ · BİLDİRİM", saat) | Rubik 800 | 10 → **12** |
| Diyalog seçenekleri (`choice-panel`) | Rubik 600 | 13 → **15** (44 px düğme) |
| Menü/Özlük/Ayarlar açıklaması | Rubik 400 | 11–13 → **14** (etiket 12) |
| Balonlar (düşman, kahraman, boss) | ~~Rubik 600~~ → **Pixelify** (istisna, aşağıda) | 11 → 13 → yazı pikseli = dünya pikseli (FB6) → **bir basamak iri** (FB7) |
| Boss adı (dünyada) | ~~Rubik 800 + kontur~~ → **Pixelify**, plakada kısa ad (istisna, aşağıda) | yazı pikseli = dünya pikseli (FB6) → **bir basamak iri** (FB7) |
| Gün etiketi "PZT · 24. KAT", TERFİ etiketi | Rubik 800 | pixel 10 → **12** |
| HUD rakamları (saat, SV, HP, mesafe) | OF Rakam (Tiny5) | 10–15 → **16** (saat 32); HP çubuğu 12 → 16 px |
| Karakter lakabı (HUD), ekran başlıkları, damga | Pixelify 700 | 15 → **16**; başlık 24 / 32 |
**Sürüm kontrolü:** Rubik 700 yüklü değil (400/600/800); kodda `'700'` isteyen Rubik metinleri 800'e düşer, tutarlı olsun diye 800 yazılsın; `−` (U+2212) Rubik latin alt kümesindedir, ekran görüntüsünde doğrulansın.

**İstisna (FB6, Cenk 2026-12-03, "A · Piksel balon" seçimiyle onay):** Dünya üstü konuşma balonu ve boss plakası: Pixelify, yazı pikseli = dünya pikseli (telefonda ~10,7 CSS px; taban 4/3 CSS px yazı pikseli, PC 1080p'de 16 CSS px), Büyük yazı ayarında +1 px (telefonda 13,3 CSS px). **FB7 (Cenk 2026-12-04, "konuşma balonları bir tık büyüt"):** yazı pikseli dünya pikselinden bir basamak iri (`stepUp`: 4 → 5, 3 → 4, 2 → 3 cihaz px): telefonda em ~13,3 CSS px, PC 1080p'de 24 CSS px; Büyük yazıda +1 px daha (telefonda 16 CSS px). Büyük yazıda uzun satır güvenli alana sığmazsa o balon FB6 tabanına kadar küçülür (`fitArt`); boss balonu kendi plakasını örtmez (plaka HUD'a dayanırsa yanına geçer). Ölçü ve çizim kuralı: `game/src/ui/bubble-art.ts` (`artPx`). Diğer metinlerde yukarıdaki kural geçerli.

## Önce/sonra ekran görüntüleri (uygulamadan sonra; `?test`, `of_mute=1`; 402×874 ve 1280×800)
Klasör `docs/ux/playtests/2026-12-01-cenk-feedback/`; önceki hâli şimdiki `main`'den alın.
1. HUD, dört etkili gün (Uykusuz + dünkü twist + gündem + lanet) → 3 satır + "+2 etki", normal ve Büyük yazı. 2. Aynı HUD, tek etki. 3. Çip dokunuşu (bildirim) ve PC hover balonu. 4. Mola "Bugün": DÜN bölümü dahil.
5. Terfi kartları açılış (0,2 sn). 6. Seçili kart (hover/odak), PC klavye odağı: sarı kutu yok. 7. Basılı tutma %0 / %50 / %100 halkası (touch emülasyonu). 8. ONAY damgası t = 0,3 / 0,7 sn ve kapanış. 9. Evrim kartı seçili.
10. Ayarlar > Erişim "Kart seçimi" adımlayıcısı. 11. Font: HUD, balon, ipucu, kart, diyalog seçenekleri, Özlük, Title, Ayarlar (her biri telefonda).
**Sınama:** joystickle sürükleyip kartlar açılırken bırak: seçim olmamalı; 0,5 sn içinde dokun: yok sayılmalı; 0,8 sn basılı: ONAY; `npm run check` yeşil.

## Devir
**engineer:** `ui/effect-chips.ts` + `UIScene` çipleri/mola DÜN/kart seçili hâli/damga süresi/basılı tutma, `Access.hold`, `settings-panel` adımlayıcı, `keys.ts` `ring:false`, font boyutları. **qa-engineer:** gün/twist kombinasyonları ve basılı tutma senaryoları. **Cenk:** ★ varsayılan 0,8 mi 2,5 mi; ipucu cümlesi onayı.
