---
title: Faz 3 ekran şartnamesi — Hedefler sekmesi, kilitli terfi kartı, tutanak satırı, sözleşme seçici, Günün Vakası satırı (R16, R19, R21)
owner: ux-designer
status: draft
updated: 2026-12-02
---

# Faz 3: Hedefler ve açılan seçenekler

Kaynak: [faz3-systems.md](../design/faz3-systems.md) §4/§6/§7, [Faz 3 planı](../production/2026-12-02-faz3-plan.md) (toplantı kararları 1, 4, 6; K14–K17), kod `ServiceRecordScene`, `UIScene.showOver/showCards`, `ShopScene`, `TitleScene` okunarak yazıldı. **Kod yok.** Önizleme: [playtests/2026-12-02-faz3-goals/](playtests/2026-12-02-faz3-goals/) (`contact-sheet.png`, 12 kare, 402×874 @2x; kaynak `mock.html`, yeniden üretim `node game/tools/playtests/2026-12-02-faz3-goals-render.mjs`). Kareler HTML mock: gerçek font (Rubik, Pixelify, OF Rakam, Tiny5 ₺) ve palet; başlık karesinin üst/alt kısmı gerçek oyundan (`base-title.png`). **Tüm yeni metinler nötr yer tutucu** ("Hedef adı"); metin Pınar'ın. Px **CSS px**; cihaz 402×874 (`sa` üst 47, alt 34), Faz 2 geometrisi (kart `cw` 370, yükseklik 84).

5N1K: **Ne** hedef panosu + beş yüzeyde öğrenme · **Kim** yeni oyuncu (Faz 2 içeriği hedefle açılır), eski oyuncu (açık kalır, hedefler geriye dönük biter) · **Nerede** Sicil, terfi, tutanak, Özlük, başlık · **Ne zaman** run dışında; run içine yalnız kilitli kart girer · **Neden** "sıradaki ne?" sorusu her yüzeyde tek bakışta cevaplansın · **Nasıl** mevcut kabukları ve bileşenleri yeniden kullanarak (yeni bileşen: sekme şeridi, akordeon, alt sayfa).

## Kararlar (özet)

| # | Karar | Gerekçe |
| --- | --- | --- |
| 1 | Sicil'de **mevcut sekme yok** (tek kaydırmalı sayfa; "PERSONEL SİCİL DOSYASI" yalnız süs sekmesi). 44 px yüksekliğinde **iki sekmeli şerit**: KARNE · HEDEFLER | Üç sekmeye bile sığar (191 px/sekme); mevcut içerik "Karne"ye taşınır, değişmez |
| 2 | Hedefler: üstte **Sıradaki 3** (en yüksek `have/need`), altında **6 kategori akordeon** (tek açık) | Kapalıyken tüm sekme **tek ekrana sığar** (669 px kâğıt, ölçüldü); 25 satırlık liste yok |
| 3 | Kilitli kart **bir slotu yemez**: Tadil terfisi her zaman **3 seçilebilir** kart + 1 kilitli şerit | Seçenek sayısı düşmez; terfi "azaldı" hissi yok |
| 4 | Kilitli şerit **dokunulur, seçilemez**; dokununca **baloncuk** (karartma + "nasıl açılır" + sayaç); baloncuk açıkken her dokunuş yalnız kapatır | Yanlış dokunuşla kart seçilmez, parmak devamlılığı korunur |
| 5 | Sözleşme: Özlük'te **tek satır seçici** (52 px, sabit) + **alt sayfa** (4 seçenek). Liste kaydırmaya geçer | 12 kalem + seçici 402×874'e RH ≥ 48 ile sığmaz |
| 6 | Günün Vakası: başlıkta **44 px ikincil düğme**, Kısa/Tam anahtarının altında, Özlük/Sicil/Ayarlar satırının üstünde | Birincil "Mesaiye Başla" hiyerarşisi bozulmaz |

**Sayı notu:** brief "yaklaşık 22" diyor; kategori toplamı **25** (persona 6 + takaslı 3 + Tadil B 4 + Özlük 4 + sözleşme 3 + mühür 5), 6'sı taşınan persona. Tasarım sayıdan bağımsız (n ≤ 40 satıra kadar sığar); Bedo teyit etsin.

## 1. Sicil · Hedefler sekmesi

**Sekme şeridi** (`ServiceRecordScene`, `top = sa.top + 10 = 57`): kâğıdın hemen üstünde 44 px, iki eşit sekme (191 px), 2 px ara. Etkin sekme kâğıt rengi (`#f4f0e6`, ink yazı), etkin olmayan kraft (`#d8cdb2`, yazı `#4d3f27`, 6,5:1). Etiket 13 px 900, harf aralığı 1,5. **HEDEFLER** sekmesinde `n/25` çipi (koyu zemin, beyaz yazı); **KARNE** etkinken HEDEFLER'in yanında kırmızı **`+N`** (görülmemiş biten hedef sayısı; 11 px, beyaz/kırmızı 4,6:1, sayı rengi değil rakamla taşır). Eski süs sekmesi kalkar; kâğıt başlığı ("Sicil Dosyası", GİZLİ damgası) Karne'nin içinde kalır. Kâğıt `top 101 → 770`, Geri düğmesi aynen (`H − sa.bottom − 36` merkez).

**Karne değişikliği:** kilitli persona satırı sayaç çubuğunu kaybeder (koşul artık Hedefler'de, aynı veriden): "Persona adı" + kilit simgesi + tek satır "Koşul ve sayaç: Hedefler sekmesinde ›" (12 px). Satır 62 px, dokununca **Hedefler sekmesi, Persona akordeonu açık** gelir. Böylece persona koşulu iki yerde çift yazılmaz.

**Hedefler gövdesi** (kare 2, 3, 4):

| Parça | Şart |
| --- | --- |
| Başlık | "Hedefler" Pixelify 28 px + sağda `8/25` (22 px); altında 12 px muted tek satır (`goals.sub`, ≤ 40 harf) |
| **Sıradaki 3** | Bölüm etiketi 12 px 900 + 3 satır. Seçim: bitmemiş, kilitsiz hedefler `have/need` azalan; eşitlikte katalog sırası. Satır: 34 px kategori kutusu (kategori simgesi + renk şeridi), başlık 14 px 800, alt satır "Açar: <ad>" 12 px, sağda `212/250`, altında 8 px blue `#3a66d6` çubuk. Satır ≥ 64 px. Dokunulmaz (bilgi); satırın kendisi hedef değil |
| **Akordeon** | "Tüm hedefler" + 6 başlık: 44 px (4 px aralık), kategori kutusu 26 px, ad, `bitti/toplam`, ok. **Tek açık**: yenisi açılınca eskisi kapanır; son açık kategori oturum boyunca hatırlanır. Açık başlık 2 px koyu çerçeve + ▾. Açılınca satırlar 8 px girintili |
| Kategori kimliği | Renk **ve** simge (renk körü güvenli): Persona kişi `#ffb3c8` · Takaslı ⇄ `#c9c1f5` · Tadil B "A/B" `#ffd84d` · Özlük para `#8fb8ff` · Sözleşme belge `#9fe3c0` · Mühür yıldız `#ffa24d` |

**Satır hâlleri** (kare 3 ve 4; renk + simge + metin üçlüsü):

| Hâl | Görünüm | Metin |
| --- | --- | --- |
| **Sürüyor** | kategori kutusu, blue çubuk, `have/need` sağda | "Açar: <ad>" |
| **Yakın** (en yakın 3) | Sürüyor + **2 px koyu çerçeve** (etiket yok: başlık genişliğini yemesin) | aynı; ayrıca üstte "Sıradaki 3"te de görünür |
| **Bitmiş** | açık yeşil zemin `#dfe9d4`, sol 4 px yeşil şerit, **yeşil ✓ kutusu**, çubuk yok, sağda "TAMAM" (yeni biten: koyu "YENİ" çipi) | "Açıldı: <ad>" (`#1d5c37`, 6,4:1) |
| **Kilitli** | 2 px **kesik** `#6b6478` çerçeve, kilit simgesi, başlık soluk, **sayaç yok** | "Önce: <ön koşul adı>" |

Kilitli hedef = ön koşulu eksik hedef (ör. finali görmeden `c_final`, Fazla Mesai'yi görmeden `c_ot`, sözleşme sistemi açılmadan `s_*`): sistemi **spoiler'lamasın**, sayaç ön koşul açılınca başlar. Şema önerisi: `goals[].req?: string` (hedef id'si ya da aşama bayrağı); `req` yoksa hiç kilitli satır çıkmaz (Engineer/Bedo karar verir).

**Satır yüksekliği:** `min 64`, içerik kadar; başlık **en çok 2 satır** (ellipsis yok), böylece 40 harflik hedef adı kesilmez (kare 3, ortadaki satır).

**Davranış:** yalnız başlıklar ve sekmeler dokunulur; kaydırma `ScrollArea` (sürükleme ≠ dokunma, mevcut eşik). Sekme/akordeon animasyonu 120 ms, `backdrop-filter` yok. Sicil açılışında **hedefler hiç yanıp sönmez**; "YENİ" çipi sekmeye bir kez girilince söner, `+N` sıfırlanır. **Başlıktaki Sicil düğmesi** görülmemiş `N` için sağ üstte 20 px kırmızı rozet (kare 11/12, rakam içinde) taşır: oyuncu run'dan çıkınca nereye bakacağını bilir.

**Klavye (PC):** sekme şeridi odaklanır (`←/→` sekme, Enter), akordeon başlıkları `↑/↓` ile gezilir, Enter/Space aç-kapa, `↑/↓` odak dışındayken kaydırır (mevcut `bindKeys`), Esc = Geri (mevcut). Odak çerçevesi mevcut `focusable` (sarı).

**Eski kayıt (K14):** ilk Hedefler girişinde açık olan her şey **bitmiş** görünür (geriye dönük hesap); ama **tutanakta "hedef bitti" satırı çıkmaz**, `YENİ` ve `+N` yanmaz (sel yok). Yalnız migrasyondan sonra biten hedefler bildirim üretir.

## 2. Terfi ekranı · kilitli kart (kare 5, 6, 7)

**Ne zaman:** yalnız **Tadil terfisinde** ve B dalı hedefe kilitliyse. Kilitli takaslı pasif zaten havuza girmez (`faz3-systems.md` §4): onun için ekran değişmez, oyuncu eksikliği görmez; takaslıyı öğrenme yeri tutanak satırı ve Sicil'dir.

**Yerleşim (402×874):** başlık "TERFİ!" ve alt başlık aynı; alt başlık nötr ("Silah SV3: A açık, B kilitli."). Bant 30 px: sol "ATAŞ TABANCASI · TADİL ONAYI", sağ "B kilitli". Sıra: **A kartı** (84, numara 1) → **kilitli şerit** (56 px, 8 px boşluk) → 12 px boşluk → **iki normal kart** (84, numara 2 ve 3, aralık 8). Eylem satırları 14 px altında; renk anahtarı en altta. Ölçülen: son eylem satırı alt kenarı **735** (kullanılabilir 840), anahtar ≈ 760.

**Seçilebilir kart sayısı:** Tadil terfisi **her zaman 3 seçilebilir kart** (A + 2 normal). B kilitliyken `rollOptions` A'ya ek olarak **bir normal kart daha** çeker; B açıkken (A, B, normal) bugünkü gibi. Kilitli şerit havuzdan değil arayüzden eklenir (kart değildir: sayı rozeti, kısayol, ONAY damgası yok). Kısayol tuşları 1–3 yalnız seçilebilir kartlara. **Reroll** (Yeniden değerlendir): A ve şerit sabit, iki normal kart yenilenir. **Kapsam dışı modu:** şerit çıkarılabilir değil; alfa 0,4'te kalır, kesik çerçeve ve damga almaz. **Havuz tükenirse** (normal kart bulunamaz): önce şerit gizlenir, sonra mevcut kurallar.

**Şerit içeriği:** 28 px nötr kilit simgesi (renk atamıyor: "kırmızı = yasak" izlenimi yok); satır 1 "B · Kilitli · 212/250" (14 px 800), satır 2 hedef adı (`goals.<id>.t`, 12 px 600), sağ üstte koyu **"Nasıl?"** çipi (dokunulabilir olduğunu söyler: yalnız ikon değil metin), altta 4 px ilerleme çizgisi. Zemin `#b9b5c7`, 2 px kesik çerçeve, yazı `#1b1724` (8,8:1). Kesik çerçeve + kilit + metin "kilitli"yi renksiz de taşır.

**Baloncuk (kare 6):** şeride dokununca 120 ms'de açılır: tüm ekran `rgba(10,8,20,.62)` karartılır (şerit yukarıda kalır, sarı 3 px çerçeve), şeridin altına **kâğıt balon** (kuyruk şeride bakar): "NASIL AÇILIR" 11 px etiket, hedef adı 15 px 800 (2 satıra sarabilir), "Sicil › Hedefler" + `212/250`, 8 px çubuk, "Dokun: kapat". Kapanış: ekranın **herhangi bir yerine** dokunma, Esc/Enter/Space, ya da 4 sn. **İlk dokunuş balonu kapatır ve başka hiçbir şeye gitmez** (alttaki kart seçilmez). Kapanış sonrası 200 ms dokunma koruması. Balon, dünyayı/saati etkilemez (overlay zaten donuk). Seçili kartın "basılı tutarak seç" sayacı (varsayılan 0,8 sn) şeritte **çalışmaz**; basılı tutma = tek dokunma.

**Kaza koruması:** terfi açıldıktan sonra ilk **450 ms** (mevcut R4.1 solukluğu) şerit de dokunulmaz; oyuncu joystick parmağını kaldırmadan panik dokunuşu baloncuk açmasın.

**Büyük yazı (kare 7):** kart 105 px, şerit 70 px, çip satırında düşen parça kuralı (Faz 2): "Hasar ×2,6 · Delme +2" → "Hasar ×2,6", eksi çip kalır; bant sağ metni tek parça. **Renk anahtarı gizlenir.** Son eylem satırı alt kenarı **825 / 840** (14 px pay). **SE (375×667)** ölçülmedi: şerit 44 px'e iner (tek satır: "B · Kilitli · 212/250 · Nasıl?"), renk anahtarı gizli, eylem satırları tek satıra (Yeniden | Atla | Kapsam) toplanır; Engineer bir SE karesi almalı.

**Ayrıca:** dokunma hedefleri: şerit 56 (≥ 44), baloncuk tüm ekran. Kontrast: `Nasıl?` beyaz/`#15171c` 17,9:1; kart yazıları Faz 2 ile aynı.

## 3. Tutanak · "hedef bitti" satırı (kare 8)

Mevcut kâğıt (`cw` 378, `showOver`) ve sıra: etiket → başlık → metin → istatistik → Prim → Kasa → ödül ızgarası → **[yeni] HEDEF TAMAM** → mevcut **HEDEF** (sonraki hedef) → düğmeler. Ayraç çizgisi `#cfc6ae`.

- **Blok:** üstte "HEDEF TAMAM" 12 px 800 muted + sağda "N yeni" (yeşil `#1d5c37`); altında **en çok 2 satır**, her biri: yeşil ✓ kutusu 30 px, hedef adı 14 px 800, "Açıldı: <ad>" 12 px 600 yeşil `#1d5c37` (6,4:1), zemin `#dfe9d4`, sol 4 px yeşil şerit. 3 ve fazlası: ilk 2 + "+N daha" ve altta "Sicil › Hedefler" (12 px 800 muted; kural: her zaman gösterilir, çünkü öğrenme yeri).
- **Animasyon:** önceki "HEDEF" çubuğu gibi sayım (650 ms) → ✓ kutusu damga gibi basar (120 ms, mevcut `stamp` sesi; yeni ses yok). Düğmeler mevcut 450 ms korumasında.
- **Yükseklik bütçesi (402×874):** panel 684 (2 satır) → `top 96`, alt kenar 780 < 840; 3 satırlık en uzun hâl (2 satır + "+N daha") ≈ 740 → `top 59`, alt 799. Kayıpta (FESİH) de run sonunda biten hedef varsa blok aynı biçimde çıkar, damga rengi değişmez (Açık 2).
- **Sonraki hedef (R4.1):** `Goal.kind: 'goal'` en yüksek `have/need` bitmemiş hedef; mevcut çubuk (blue) ve etiket aynen. "HEDEF TAMAM" ile "HEDEF" aynı anda varsa ikisi de gösterilir (biten, sonra sıradaki).
- **Final tutanağı** (`r.finale`): mevcut `grade.open` satırı öncelikli; hedef bloğu en çok 1 satır.

## 4. Özlük · sözleşme seçici ve alt sayfa (kare 9, 10)

**Seçici satırı:** başlık paragrafının altında (`y ≈ 148`), **sabit** (kaydırılmaz), 52 px, `dark` çerçeve, tam genişlik (370). Sol 24 px belge simgesi; etiket "SÖZLEŞME" 10 px 800 muted (harf 1); değer 16 px 800 "<ad>" + 12 px muted "· 1/4 açık" (açık sözleşme sayısı: kilitli olduğunu söyler); sağ ▸. Tüm satır dokunma hedefi. İlk Özlük girişinde yeni oyuncuda 3 tip kilitli görünür: satır yine gösterilir (**öğretir**: "1/4 açık").

**Liste:** seçici + 12 kalem 402×874'e RH ≥ 48 ile **sığmaz** (hesap: kullanılabilir ≈ 580 px, 12 × 56 = 672). Çözüm: kalem listesi `ScrollArea` (başlık + seçici sabit), RH 52, alt kenarda 32 px solma (kaydırma işareti), "Kapat" düğmesi sabit (793). İlk ekranda 10 tam kalem + 11. yarım. Mevcut "KONTROL · her mesaide kullanılır" ayracı listede kalır. (Faz 3-A'nın RH < 48 SE kuralı aynı.)

**Alt sayfa** (`dark` panel, üst köşe 12 px, `top 372`, alt `sa.bottom` payı dahil): arkada `rgba(10,8,20,.62)` karartma (blur yok), tutamaç 40×4, başlık "Sözleşme Tipi" (Pixelify 26) + sağda **44×44 kapat (×)**, 13 px muted alt satır ("Biri seçili kalır. Geçiş ücretsiz."). 4 seçenek kartı, **84 px**, 8 px aralık: sol radyo (seçili: sarı dolu halka), ad 17 px 800, 13 px tek satır kural, altta **iki çip** (yeşil kazanç / kırmızı bedel, Faz 2 çip dili, ≤ 18 harf). Seçili kart: 2 px **sarı çerçeve + "AKTİF" etiketi**. **Kilitli** kart: kesik çerçeve, kilit simgesi, başlık muted, "KİLİTLİ", "Hedef adı · 3/5" + 6 px çubuk; çip yok (kural spoiler'ı değil, hedef gösterilir).
- **Davranış:** seçeneğe dokunma **anında uygular ve sayfayı 150 ms sonra kapatır** (onay yok; geçiş bedava). Kilitli karta dokunma: 120 ms sarsıntı + alttaki hedef satırı vurgulanır (baloncuk gerekmez, bilgi zaten kartta). Kapatma: ×, karartmaya dokunma, Esc, aşağı çekme. Seçim değişince Özlük seçici satırı güncellenir.
- **Klavye:** seçici Tab sırasında ilk öğe; Enter sayfayı açar; sayfada `↑/↓` seçenek, Enter seç, Esc kapat; açıkken arkadaki liste odak dışı. Kilitli seçeneğe Enter = sarsıntı.
- **Vaka'da zorunlu `belirsiz`:** Vaka koşusu başlatılırken seçici etkilenmez (kayıtlı seçim kalır); Vaka satırının altında ayrı uyarı gerekmez, run başında zaten sabit.

## 5. Başlık · Günün Vakası satırı (kare 11, 12)

**Yer:** Kısa/Tam anahtarı ile Özlük·Sicil·Ayarlar satırı arasında, 44 px **ikincil (`btn2`) düğme**, 8 px boşluk, `x 16…386`. Yalnız **ilk mesai bitince** görünür (karar 6); öncesinde satır yok, düzen bugünkü. Eklenince alttan yığın (portre şeridi, MESAİYE BAŞLA, anahtar) **58 px yukarı** kayar; 402×874'te yukarıdaki kart alanından alınır (Can/Hız satırı ile portre şeridi arasındaki boşluk ≈ 85 → 27 px; ölçüldü). SE'de portre şeridi tek sıra küçük kalır (Engineer SE kontrolü).

**İçerik (tek satır):** takvim simgesi 22 px, "Günün Vakası" 15 px 800 (`daily.menu` ≤ 18 harf), "14 Ara" 12 px muted (yerel tarih); sağda duruma göre: **oynanmadı** "Seri 3" + sarı **"BUGÜN"** çipi (kare 11); **oynandı** "✓ 1.240" yeşil (en iyi skor, kare 12), çip yok. Durum rakam/işaretle de taşınır. Dokunma: Vaka run'ı başlatır (sözleşme ve Özlük kendi). **Sicil düğmesindeki rozet** (kare 11/12) bu satırla ilgisiz; hedef rozetidir.

**Klavye:** Tab sırasında Kısa/Tam'dan sonra, Özlük'ten önce. Enter başlatır.

## 6. Oyuncu bunu nerede öğrenir?

| Mekanik | Öğrenme yeri | Tetik |
| --- | --- | --- |
| Hedefler var, ne açar | (1) tutanak "HEDEF TAMAM" + "HEDEF" satırı (her mesai sonu görünür); (2) başlıkta Sicil düğmesinde rozet; (3) kilitli kartta baloncuk "Sicil › Hedefler" | İlk mesai sonunda tutanak zaten görülür; Sicil'e tek dokunuş |
| Kilitli Tadil B | terfide kilitli şerit + "Nasıl?" baloncuğu | Tadil sv3'te |
| Kilitli takaslı pasif | görünmez (havuzda yok); öğrenme yeri tutanak "Açıldı: <ad>" ve Sicil Takaslı akordeonu | hedef bitince |
| Kapsam / Atla | Özlük kalem kartı + tutanak "Açıldı" | hedef bitince |
| Sözleşme tipi | Özlük seçici "1/4 açık" + alt sayfadaki kilitli kartlar; ilk açılışta tutanak "Açıldı" | Özlük'e girince |
| Günün Vakası | başlık satırı (ilk mesaiden sonra) | başlığa dönünce |
| Persona koşulu | Karne'de kilitli satır → Hedefler (taşındı), karakter carousel'inin mevcut ipucu aynen | Sicil'e girince |

## 7. Metin uzunluk sınırları

Ölçüm: Rubik gerçek font, 402 px; örnek metin ortalama Türkçe (50 harflik denemeden kesilen); **%15 pay bırakıldı**. Hepsi Pınar'ın; kategori adı ve etiketler düz etiket (espri değil).

| Anahtar (öneri) | Yazı | Boş genişlik | Sınır | Ölçü |
| --- | --- | --- | --- | --- |
| `goals.<id>.t` hedef adı | 14 px 800 | 278 (Sıradaki), 270 (akordeon içi) | **≤ 40 teyit** | 40 harf ≈ 264 px (1 satır Sıradaki'nde sığar); en kötü büyük harf/geniş (Ş, M) 341 px: **2 satıra sarar**, satır `min 64` esner; ellipsis yok. Kilitli şeritte 12 px 600: 40 harf 216 px (sığar). |
| `goals.<id>` "Açar: <ad>" açılan seçenek adı | 12 px 400 | ≈ 215 (sayaç düştü) | **≤ 28** (öneki hariç) | 28 harf + "Açar: " = 177 px |
| `goals.done` "Açıldı: <ad>" (tutanak) | 12 px 600 | 280 | **≤ 30** | 30 harf + önek = 202 px |
| `goals.tab` sekme adı | 13 px 900, harf 1,5 | ≈ 95 (çip payı düşülünce) | **≤ 10** | "HEDEFLER" 8 harf |
| `goals.locked` etiket | 14 px 800 | 150 | **≤ 12** | "B · Kilitli" |
| `goals.sub` Sicil alt satırı | 12 px | 346 | **≤ 40** | |
| `goals.cat.<id>` kategori (yeni anahtar, 6) | 14 px 800 | ≈ 190 | **≤ 20** | |
| Tutanak başlığı "HEDEF TAMAM" (`goals.done.title`) | 12 px 800, harf 1 | 200 | **≤ 16** | |
| `contract.<id>.name` | 17 px 800 | ≈ 232 (AKTİF etiketi düşülünce) | **≤ 22** | 22 harf = 186 px |
| `contract.<id>.name` (seçici) | 16 px 800 | ≈ 206 ("· 1/4 açık" düşülünce) | **≤ 22** | aynı anahtar |
| `contract.<id>.desc` | 13 px | 300 | **≤ 40** (sert 44) | 40 harf = 222 px |
| sözleşme çipi | 12 px 800 | 2 çip toplam 272 | **≤ 18 harf/çip** | |
| `daily.menu` | 15 px 800 | ≈ 140 | **≤ 18** | |
| baloncuk satırları | 15 px 800 / 13 px | 300 | hedef adı ≤ 40 (2 satıra sarar) | |

**Yeni düz etiket anahtarları** (Bedo'nun 99'luk listesinde yok, Pınar'a): `goals.cat.<id>` ×6, `goals.sub`, `goals.next` ("Sıradaki 3 hedef"), `goals.all` ("Tüm hedefler"), `goals.opens` ("Açar:"), `goals.req` ("Önce:"), `goals.how` ("Nasıl açılır"), `goals.q` ("Nasıl?"), `goals.link` ("Sicil › Hedefler"), `contract.row` ("SÖZLEŞME"), `contract.sub`. ≈ 16 adet, hepsi nötr.

## 8. Engineer devri (şema ve bileşen)

**Veri:** `goals.json` her hedef için `cat`, `need`, `unlock` zaten var; eklenecek (hepsi isteğe bağlı): `req?` (kilitli hedef ön koşulu), `hint?` (persona hedefinde mevcut ipucu). `SaveData.goals.seen?: string[]` (görülmüş biten hedefler → `+N`/YENİ çipi; migrasyonda mevcut `done` hepsi `seen` doldurulur). Sıradaki 3 saf fonksiyon: `nextGoals(sv, n=3)` (`systems/goals.ts`, birim testli, `Goal.kind: 'goal'` ile aynı kaynak).

**Terfi:** `rollOptions` Tadil + B kilitli iken A + **2** normal döner ve kilit bilgisi (`lockedB: { goalId, have, need }`) ayrı alanda; seçilebilir kart sayısı birim testi (her Tadil terfisinde = 3).

**Bileşenler** (`game/src/ui/`):
- `tabs.ts` iki/üç sekmeli şerit (44 px, odaklanabilir, `←/→`), Sicil ve ileride Hedefler/Karne dışında da kullanılır.
- `accordion.ts` başlık + açılır içerik, tek açık, odak/Enter; `ScrollArea` içinde yükseklik değişince `setContentHeight`.
- `goal-row.ts` satır (4 hâl: sürüyor/yakın/bitmiş/kilitli; `min 64`, 2 satır başlık) + `nextGoalCard` (Sıradaki 3 satırı aynı bileşen).
- `locked-card.ts` Terfi kilitli şeridi (56/44 px, "Nasıl?" çipi) + `tip-balloon.ts` (karartma, kuyruklu kâğıt balon, "ilk dokunuş yalnız kapatır", 200 ms koruma).
- `sheet.ts` alt sayfa (karartma, tutamaç, 44 px kapat, Esc, aşağı çekme); `contract-picker.ts` bunun içinde.
- `ShopScene` seçici satır + `ScrollArea` (başlık/seçici/Kapat sabit); Türkçe `toLocaleUpperCase('tr')` etiketlerde.
- Kategori simgeleri: 6 adet 12×12 pixel simge (`pixelkit`, artist'e kısa iş: persona, takas oku, A/B, para, belge, yıldız); önizlemede SVG yer tutucu.
- Rozet: `ui/theme.ts` yanına küçük `badge(n)` (20 px, kırmızı `#d63a52`, beyaz rakam, 2 px koyu çerçeve).

**Test kancaları** (Serkan): `?test` ile `__ofis` üzerinden Sicil'i Hedefler sekmesinde, terfi kilitli şeritte, tutanak hedef bloğunda açma; eski kayıt (Faz 2 öncesi, Faz 3-B, Fazla Mesai) ile migrasyon karesi.

## Doğrulama ve açık

- **Yapılan:** 12 mock kare 402×874 @2x, sıfır ses; kontrast hesaplandı (liste aşağıda); metin genişlikleri gerçek fontla ölçüldü. **Yapılmadı:** gerçek oyunda (kod yok), 1280×800 PC ve SE (375×667) karesi, Büyük yazı dışındaki erişim kipleri. Mock simge ve Özlük kalem ikonları yer tutucu.
- **Kontrast (≥ 4,5:1 hedefi):** `#5f5873` kâğıt/kutucuk üstü 5,3–5,9:1 (**mevcut Sicil `MUTED #6b6478` kutucuk üstünde 4,42:1: Sicil'in yeni satırlarında `#5f5873` kullan, eskileri de değiştirmek isteyen Engineer'a önerilir**); `#1d5c37`/`#dfe9d4` 6,4; yeşil `#1f8a4c`/kâğıt 3,85 (yalnız 16+ px damga ve prim, büyük yazı eşiği 3:1 yeter); beyaz/`#d63a52` 4,58; çubuk dolgusu/iz 3,15 (metin değil, sayaç yazısı ayrıca var).
- **Açık (Cenk):** (1) kilitli **Tadil B hedefi sayısı** ve Sözleşme/Mühür hedeflerinin ilk oyuncuya görünürlüğü (öneri: Mühür ve `c_final`, `c_ot` ön koşul bekler). (2) Tutanakta kayıp (FESİH) olduğunda biten hedef gösterilsin mi? (öneri: evet, aynı biçim). (3) **Sicil sekmesi:** Karne/Hedefler iki sekme yeni gelir; Cenk "Sicil tek sayfa kalsın" derse yerine Hedefler bölümü Genel'den sonra başlık olarak girer (sığar ama sayfa uzar, öneri değil).
- **Açık (Bedo):** hedef toplamı 25 mi 22 mi; `req` alanı; kilitli hedef kuralı. **Açık (Pınar):** §7 anahtarları ve `goals.seal.<id>`'in nerede görüneceği (kapak mührü bu belgenin kapsamı dışında, ayrı ekran). **Açık (artist):** 6 kategori simgesi + 5 mühür tasarımı.
