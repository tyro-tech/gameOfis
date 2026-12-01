---
title: Ulti düğmesi, otomatik ulti ve diyalog seçimi — UX
owner: ux-designer
status: draft
updated: 2026-12-01
---

# Ulti ve diyalog seçimi (Kart T3)

Kaynak: Ar-Ge raporu [kart 1, 3, 8](../design/research/2026-12-01-feel-and-presentation.md). Karar (Cenk): persona başına ulti, ticket kapattıkça dolan çubuk; telefonda ekran düğmesi, PC'de tuş, Ayarlar'da "Otomatik ulti". Kod yok; px değerleri **CSS px** (UIScene/CutScene `uiCamera` DPR ile yakınlaştırır, yerleşim CSS pikselidir). Referans ekranlar: 402×874 telefon (`?sa=47,34`), 1280×800 PC. İlke: ilk 3 saniyede anlaşılır, tek parmak yürümeyi bozmaz.

## 1. Ulti çubuğu (HUD)
- Şimdi: `HUD_H = 90`; satır 1 portre/ad/saat (y 7–47), satır 2 can (y 54), satır 3 SV + TERFİ (y 72–86). Boşluk 4 px: sığmaz. **`HUD_H` 90 → 98** (+8; `hudBottom` ondan türediği için balon/gündem rozeti kendiliğinden iner).
- Satır 4: `y4 = 88`, çubuk `xb`'den (x=60, TERFİ çubuğuyla hizalı) `W−M−2`'ye, **8 px yüksek**, 1 px çerçeve, doluluk `COL.blue` (0x8fb8ff; slow-mo/soğuk ton, sarı TERFİ ve kırmızı canla karışmaz). Boş kısım `0x000` %70, TERFİ ile aynı dil.
- Sol sütun (x 10–56): etiket "ULTİ" Pixelify 10 px (≈26 px; `hpTxt` ile aynı boyut). PC'de solunda 12×12 tuş kapağı "E" (x 10–22, etiket x 25'ten); dokunmatikte kapak yok, etiket x 10.
- Dolum: genişlik her karede hedefe doğru lerp (tween yok, ticket başına tween açılmaz). Kazanımda çubuk 1 karelik açık mavi parlama (`xpGlow` kalıbı, 8→12 px, alfa 0,35). Sayı yazılmaz.
- **Hazır:** çubuk tam, açık mavi + beyaza 1,2 Hz nabız (yalnız renk/alfa, ölçek yok); etiket "HAZIR" (≈32 px sığar); `xpGlow` benzeri +3 px halo alfa 0,3↔0,8. Bir kez: hafif titreşim (`Haptic`), kısa "ding", kahraman balonu (Narrative). İlk hazırda ipucu `Save.data.tips` `'ulti'` (terfi ipucu kalıbı): "Çubuk doldu. Düğmeye bas." (PC: "E'ye bas.")
- Otomatik ulti açıkken etiket "OTO" (soluk); hazır nabzı yok, çünkü anında patlar.
- Ulti sürerken çubuk soldan boşalır (süre = kalan ulti), etiket "ULTİ".

## 2. Ekran düğmesi (telefon + PC fare)
- **Konum:** sağ alt. Merkez `x = sağKolon − 16 − sa.right − 32`, `y = H − sa.bottom − 20 − 32`. 402×874'te (`sa.bottom` 34): merkez (354, 788); dokunma alanı 80×80: x 314–394, y 748–828. Çubuk gibi **oyun kolonuna** bağlı: `sağKolon = W/2 + min(W,480)/2` (PC 1280'de merkez x=832; pencerenin ucuna kaçmaz).
- **Boyut:** görsel Ø **64** (en düşük 56 şartının üstü; ortada kör vuruş), **dokunma alanı 80×80** (görselden her yanda 8 px taşar; küçük ekranda alanlar üst üste binmesin diye `H<700`'de 72). İkon 24×24 (persona ulti ikonu, `ui/icons.ts`; Artist). Etrafında 4 px ilerleme halkası (saat yönü, 12'den). Derinlik 8: HUD üstü, balon/banner (10) altı; kart, mola, ara sahne, mesai sonu açıkken gizli.
- **Dolu değil:** alfa 0,55, ikon gri, halka dolum kadar mavi. Dokununca: 2 karelik 3 px yatay titreme + alçak tık sesi + halka 1 kare kırmızı; ulti harcanmaz. **Dolu:** alfa 1, halka tam + dış halka alfa nabzı (ölçek değil: keskinlik), ikon renkli. **Basınca** `pointerdown` ile tetiklenir (`pointerup` ~80 ms geç; savaşta kör dokunuş), basış 0,94 ölçek yok, 1 karelik parlama.
- **Joystick çakışması (bugünkü kod yetmez):** `GameScene` `pointerdown`/`pointermove`/`pointerup` parmak kimliğine bakmıyor (satır 578–590): herhangi bir parmak kalkınca yürüme bitiyor, ikinci parmak joystick'in `x,y`'sini eziyor. Kural: `joy.id = e.id`; `pointermove`/`pointerup` yalnız `e.id === joy.id` için; `pointerdown` düğme alanındaysa (`insideUlti(e.x/DPR, e.y/DPR)`) joystick **başlamaz**; o parmak sonradan alandan çıksa da joystick olmaz. Yürüyen parmak düğmenin üstünden geçerse hiçbir şey olmaz (yalnız yeni `pointerdown` tetikler). `activePointers: 2` (main.ts) iki parmağa yeter; `addPointer` gerekmez. 3. parmak (avuç) yok sayılır. Düğme alanı 80×80 joystick için ölü bölge (kayıp: 1 yüzük).
- **Otomatik ulti açık:** düğme **gizli** (basılacak an yok; ölü bölge de kalkar); çubuk ve "OTO" etiketi kalır.
- Düğmenin altına girmemesi gerekenler: `bannerBox` (alt kenar `H−18−sa.bottom`, 3,4 sn) alt kenarı `H−sa.bottom−96`'ya (≥ düğme üstü 748 + pay) yükselir; boss ok/mesafe `mB` payı düğme alanını örtmez (ok orada kırpılır, sağ alt 80×80 köşe boş). Sol-elli ayna (sol alt) açık soru, ilk sürümde yok.

## 3. PC tuşu ve ipucu
Şimdiki tüm tuş bağları: **Enter/Space** onay (`keys.ts` `confirm`, `onConfirm`: odaktaki öğe ya da son görünür sarı düğme); **Oklar** gezinme, **Tab/Shift+Tab** (`keys.ts`); **Esc/Backspace** geri (`onBack`, modalda kapalı); **Esc** Ayarlar kapatır; **W A S D + oklar** yürüme, **Esc/P** mola (`GameScene`); **1 2 3** terfi kartı (`UIScene`); **oklar, PageUp/Down, Home/End** kaydırma alanı; Gündem: oklar + **1–9**.
- **Seçim: E** (`e.code === 'KeyE'`, tekrar yok `!e.repeat`). Neden Space değil: Space `keys.ts`'te evrensel onay; terfi kartı/mesai sonu tam savaşın ortasında çıkar, ulti için basılan Space odaktaki kartı seçer (`armAt` yalnız kısa pencereyi korur). E hiçbir bağla çakışmaz, WASD'ın hemen yanında sol elin işaret/orta parmağında; oklarla oynayan sağ el boşta kalır. Q/R/F de serbest, ama E'nin tuş kapağı harfi "E" ulti ikonuna en kolay okunur.
- Tuş yalnız `GameScene` canlıyken (kart, mola, ara sahne, boss intro, mesai sonu açıkken yok sayılır, tampon yok). Hazır değilken E: düğmedeki hazır-değil geri bildirimi.
- İpucu: HUD'da "E" kapağı (§1) + düğmenin sol üstünde 14×14 "E" kapağı (yalnız `!device.input.touch`; dokunmatikte yok). Fare kullanan PC oyuncusu düğmeye tıklar.

## 4. Ayarlar satırı
- Metin: **"Otomatik ulti"**, ipucu "çubuk dolunca kendiliğinden", pixel anahtar (diğer açık/kapalı satırlar gibi). Varsayılan **kapalı**; `Access`'e `ultiAuto` (`of_ultiauto`).
- Başlık Ayarlar'ı (`title-settings.ts`): **Oyun** sekmesi (Ara sahneler, Yolda oyna, **Otomatik ulti**, Pil = 4 satır; sekme başına 4 sınırı korunur). Mola Ayarlar'ı (`UIScene`, sekmeler yalnız Ses/Erişim): **Erişim** sekmesine 4. satır (Büyük yazı, Sarsıntı, Pil, Otomatik ulti). Mola içinden de açılabilmesi şart: parmağı yormuyor diye oyun ortasında geçiş istenir.
- Ulti sırasında kapatma/açma anında etkili; ulti kuyruğa alınmaz.

## 5. Diyalog seçimi (CutScene)
Mevcut: `CW×CH` 160×90 resim `top = sa.top + …`, 402×874'te resim 373×210 (ölçek 7/3), meta y 422, gövde y 448, `Devam` düğmesi merkez `H−70−sa.bottom` (h 50), noktalar `H−112−sa.bottom`.
- **Seçim paneli yığını** (alttan, `cw = min(380, W−32)`; 402'de 370): alt kenar `H − sa.bottom − 20` = 820. **Seçenek B** y 768–820, **Seçenek A** y 706–758 (h **52**, aralık 10; 2 satır ya da Büyük yazıda h 68), **Lafı kes** y 654–698 (h 44, ikincil koyu stil `button(..., false)`), süre çubuğu y 676 civarı Lafı kes yerine geçer (aşağıya bak). Noktalar ve `Devam` bu panelde gizli. Gövde sınırı `H−112−sa.bottom−14`'ten **yığının üstü − 12**'ye iner (402×874: 642); sığmazsa önce resim ölçeği bir kademe (7/3 → 2) küçülür, sonra mevcut 17 → 15 px yazı düşüşü işler. 1280×800'de aynı yığın (alt kenar 780: B 728–780, A 666–718, Lafı kes 614–658), resim ölçeği 3 → 2 (320×180).
- **Akış (yer sabit, düğme yer değiştirmez):** NPC konuşurken yalnız **Lafı kes** görünür (A/B gizli). Satır bitince (ya da dokunup hızlandırınca) Lafı kes söner (80 ms), A ve B belirir (alfa 0→1, 120 ms), **250 ms giriş kilidi** (kazara dokunuş: aynı parmak Lafı kes'e basıyor olabilir), süre çubuğu başlar.
- **Süre çubuğu:** 370×6, Lafı kes'in olduğu yer (y 676–682), sağdan sola boşalır; mavi → son %40 amber → son 1 sn kırmızı, kırmızıda en çok 2 Hz yanıp söner (≤3 Hz kuralı). Sayı yok. Süre **5 sn** (Ayarlar > Erişim > "Seçim süresi": 5 sn / 10 sn / Sınırsız, Sınırsız'da çubuk yok). Süre bitince **coyote 600 ms**: çubuk 0'da kalır, düğmeler hâlâ basılır (görünmez; Ar-Ge kart 3). Sonra: seçim yapılmamış = varsayılan sonuç (Bedo: "sessizlik", bedelsiz), balon yok.
- **Lafı kes:** yalnız NPC konuşurken; basınca satır o harfte "—" ile kalır, 200 ms bekler, sonuç (Bedo'nun bedeli). Dokunma 44 px üstü (h 44, w 370). "Ara sahneler: kapalı" ya da `Ara sahneleri geç`: seçim panelsiz, varsayılan sonuç.
- **Klavye:** **1 / 2** seçenek A/B, **K** lafı kes; düğmelerde PC'de tuş kapağı ("1", "2", "K"; dokunmatikte yok). Oklar/Tab odağı sırayla A, B (Lafı kes görünüyorsa o); Enter odaktakini seçer. **Space/Enter** yalnız konuşmayı hızlandırır (mevcut `next()`), seçim görünürken **seçim yapmaz** (kazara onay yok; seçenekler `primary` değil). Esc mevcut gibi sahneyi geçer = varsayılan sonuç. Lafı kes'in Space almaması için ikincil stil şart.
- Resim dokunuşu (mevcut `next`) yalnız hızlandırır; seçim yapmaz. Vurgu işaretleri (kırmızı titrek vb.) ≤1 px titreme, Büyük yazıda `Access.fs`.

## 6. Kart eğilme ve ONAY damgası (level-up, Kart 8)
Bugün: kart `bg` açısı ±0,8°, odakta ölçek 1,03 (tween yok), girişte alfa + y `Back.Out` 260 ms (kart başına 1 tween). Kart aralığı 96−84 = **12 px**.
- **Eğilme sınırı:** odak/basış hâlinde `bg` açısı en çok **±2°** (idle ±0,8° ile aynı yön), ölçek en çok **1,04**: 370 px kartta köşe kayması 6,6 px + komşunun 2,6 px + büyüme 1,7 px = 10,9 px < 12; kartlar birbirine değmez. Yalnız `bg` döner; **metin ve ikon dik** (bulanıklık yok, bugünkü kalıp). Odakta anında atama (`setAngle/setScale`), **tween yok**; dokunmatikte basış 0,97 ölçek (`pressable`).
- **Seçilince:** 1 tween (açı→2°, ölçek→1,06, 120 ms, `Quad.Out`), diğer kartlar alfa 0,35 anında (tween yok). Aynı anda **en çok 2 tween**. **ONAY damgası:** kırmızı (`0xd63a52`) 96×36 çerçeve + "ONAY" Pixelify 24 px, kartın sağ-orta (x `cw/2−62`), açı sabit **−8° önceden döndürülmüş doku** (çalışma anında döndürme yok: keskin), ölçek 2 → 1 / 90 ms (1 tween), alfa 1; **ilk açılışta oluşturulmaz, sahne `create`'inde bir kez hazır doku**. Ses: kısa "damga" (`pick` ailesi). Toplam dokunuştan sahne kapanışına **≤ 450 ms**; bu sürede ikinci dokunuş/1-2-3 yok sayılır (kilit), oyun dondurulmuş kalır.
- **Yasaklar (takılma yok kuralı):** parçacık, `preFX/postFX`, `backdrop-filter`, her karede yeniden çizilen `Graphics`, yeni doku üretimi seçim anında. Gerekirse düş: **Sarsıntı kapalıysa** (`Access.shake === false`) eğilme ve damga animasyonsuz, damga 150 ms sabit görünür. `game:phone` FPS ölçümü kabul şartı.

## Açık sorular
1. Hazır ulti süresiz mi bekler, yoksa boss/can düşünce otomatik mi (Bedo)? 2. Sol-elli ayna Ayarlar satırı ilk sürümde mi? (Öneri: hayır.) 3. Seçim süresi satırı Erişim'i 5 satıra çıkarır (+54 px; 667 yükseklikte 442 px sığar), kabul mü? 4. Süre dolunca varsayılan "sessizlik" mi, ilk seçenek mi (Bedo/Narrative)?

## Devir
- **Engineer:** joystick parmak kimliği + ölü bölge (§2, bugünkü hata), `HUD_H` 98, düğme/çubuk, `Access.ultiAuto`, Ayarlar satırları, `KeyE`, CutScene seçim yığını.
- **Artist:** ulti ikonu 24×24 (persona başına), 64 px daire düğme ve halka, "ONAY" damga dokusu (−8°), tuş kapağı 12/14 px.
- **Bedo / Narrative:** dolum hızı, süre, bedel; seçenek ve balon metinleri (≤34 karakter).
