---
title: Boss tehdit dili — duruş, göz, renk, giriş
owner: artist
status: draft
updated: 2026-12-01
---

# Boss tehdit dili

Cenk (2026-12-01): "Boss korkutur." Hedef: boss ekrana girince oyuncu bir an "eyvah" desin; sonra deadpan replik
o gerilimi deler. Ton kuralı: **görünüm ciddi tehdit, söz kuru ofis cümlesi** — komedi bu zıtlıktan doğar. Korku
gerçekçi şiddete kaymaz: kan, silah, yara yok; tehdit ofis eşyasıyla (kepçe, kalem, mail, saat) ve bakışla.

## Ortak dil (5 boss)

| Öğe | Kural |
| --- | --- |
| Duruş | Öne eğik, baş omuzlara gömülü; büstte **aşağıdan bakış**: geniş omuz/çene, dar alın, burun delikleri görünür, şapka/saç yukarıda daralır. |
| Siluet | Omuzlar kareyi taşar; ana eşya (kepçe, form, telefon) silah gibi çapraz ya da öne uzatılmış, siluete çıkıntı verir. |
| Gözler | Kaş/siper/gözlük gölgesinde göz çukuru; içinde ince, açık yarık + 1 parlak piksel (giriş parıltısı `eyes` noktasına oturur). Kaş çatık V. Ağız sıkılı diş ya da somurtma. |
| Renk | Boss rengi (`data/bossc.json`) yalnız **arka ışık** (`Pix.render(rim)`) ve küçük vurgu; geri kalan ton bir kademe koyu. Kırmızı öfke damarı (anime işareti) tek vurgu. |
| Mizah dokunuşu | Her büstte 1 kuru gag: göğüste çorba lekesi, arkada korkmuş tepsili sıra, vb. Tehdidi bozmaz, deler. |
| Saha sprite'ı | Gölgede parlayan göz pikseli, V kaş, baş 1 px öne/aşağı; idle'da eşya hafif sallanır ya da damlar (kare sayısı aynı, yeni anim yok). Sağa bakan 3/4 önden. |
| Boyut | Boss saha sprite'ı **doğal boyutta büyük** çizilir (insanın ~1,6 katı), `ED.sc` kesirli büyütme yerine 1 (tam sayı ölçek, insanlarla aynı piksel yoğunluğu). Ayak altında koyu gölge elipsi sprite'ın içinde. |

## Boss başına

- **Hayro Şef (`kuyruk`, sarı) — pilot, yapıldı (2 tur).** Büst: siper gölgesi, parlayan göz, V kaş, sıkılı diş, şakakta damar; kepçe göğüs önünde çapraz, iki elle; çanaktan çorba damlar; arkadaki sıra korkuyla bakar. Saha (2. tur, CEO): doğal boyut 46×44 → **66×62** (insan 40×34'ün ~1,6–1,8 katı), geniş kambur omuz, baş öne-aşağı, şapka gölgesi yüzün üst yarısında, gölgede **sarı parlayan gözler** (1–2 px), çatık kaş, sıkılı diş, şakakta damar, ayak altında koyu gölge elipsi; kepçe büyük, öne uzatılmış, çorbadan buhar + damla. Komiklik önlükteki çorba lekesinde ve kepçede.
- **Performans Müdürü (`can`, mor) — yapıldı.** Büst: alnın gölgesi, gözlük camları beyaz-mor parlar (bakış okunmaz), kırmızı kalem hançer gibi yukarıda, form kalkan gibi önde, mor arka ışık. Saha 56×56: kambur mor blazer, parlayan camlar, altın zincir, ruj sırıtışı, arka elde kalkan form, ön elde kaldırılmış kırmızı kalem.
- **AI Ajan Bedo (`bedo`, camgöbeği) — yapıldı.** Kanon korunur (insansı android, lacivert takım, mavi kravat, balon rozeti). Büst: göz yarığı tek satıra incelir (tarama), alın plakası gölgeli, rozette "yazıyor" noktaları, camgöbeği arka ışık. Saha 56×56: iri takım, metal kafatası, incelmiş yarık, avucu öne açık (durdurma), rozette kareye göre yanan noktalar; `bedoA` öfke: kırmızı yarık + bozulma çizgileri.
- **Genel Müdür (`gm`, kırmızı) — yapıldı.** Büst: çatık kaş gözlüğün üstünde, camın ardında kırmızı parlayan gözler, telefon ışığı çeneye, kırmızı arka ışık. Saha 56×56: siyah takım, altın kravat, öne uzatılmış telefonda hafta sonu maili.
- **Son Dakika Müdürü (`m55`, turuncu) — yapıldı.** Büst: ter yok, gözlük camları dizüstünün turuncu ışığıyla parlar, yüz alttan aydınlanır, turuncu arka ışık. Saha 56×56: beyaz gömlek, gevşek kırmızı kravat, öne dönük dev altın kol saati, göbek önünde dizüstü (turuncu ışık sızar). Not: büstte mavi gömlek/turuncu kravat, sahada beyaz gömlek/kırmızı kravat (eskiden de böyleydi; birleştirilsin mi, açık soru).
- **Yönetim Kurulu (Fazla Mesai finali, `docs/design/overtime-mode.md` A).** GM'nin 3 varyantı: `gmk1` bordo takım + gümüş kravat + altın yaka iğnesi · `gmk2` füme takım + papyon + bembeyaz saç · `gmk3` lacivert takım + kırmızı fular + koyu saç. Saha kareleri `gmk1_0..5` vb. (56×56), büstler `bossBust('gmk1'..'gmk3')`.

## Engineer devri: saha boyutu ve bağlama

Boss kareleri artık doğal boyutta iri: `kuyruk*` 66×62, `gm`/`m55`/`can`/`bedo`/`bedoA`/`gmk1..3` 56×56; hepsi `big` (taban h−3; Bedo eskiden alt tabanlıydı). Kesirli `sc` büyütmesi yerine tam sayı ölçek:

| boss | şimdiki `ed.json` sc / r | öneri sc / r |
| --- | --- | --- |
| kuyruk | 1,5 / 11 | **1 / 16** |
| gm | 1,6 / 11 | **1 / 14** |
| m55 | 1,3 / 8 | **1 / 13** |
| can | 1,2 / 14 | **1 / 14** |
| bedo | 1,25 / 13 | **1 / 14** |

- `sc` 1 olmazsa ekranda 1,2–1,6 kat daha büyür (GM ~85 px). Zemin gölgesi/halka `sc` ve `r`'ye bağlı (`GameScene.drawFx`).
- Sprite'ların kendi koyu gölge elipsi var; vuruş flaşında (beyaz kare) o da beyazlar. Rahatsız ederse gölge `drawFx`'e taşınabilir (bana dönün).
- Yönetim Kurulu: atlas `gmk1/2/3_0..5`, büst `bossBust('gmk1'..)`; `ed.json`/`bossc.json` girişleri ve animasyon kaydı Engineer'da.
- Ara sahneler (`game/src/art/cutscenes.js`, artist): `yemek2`, `bedoArr`, `gmElev`, `perf` boss kareleri artık doğal boyutta çiziliyor (eskiden sabit hedef boyuta esniyordu).

## Anime tarzı giriş (öneri — UX/Engineer)

Mevcut `UIScene.showBossIntro` (eğik şerit, hız çizgileri, büst kayarak girer, 520 ms'de flaş + sarsıntı, ad Back.Out)
korunur; süre ve "dokun → geç" aynı kalır. Önerilen sıra (≈ ilk 600 ms, toplam süre değişmez):

1. 0–160 ms: ekran kararır (mevcut `dim`), **büst siyah siluet** (tint 0x000000) + yalnız göz noktalarında parıltı.
2. 160–420 ms: siluet aşağıdan yukarı hafif yaklaşır (scale 1.08 → 1, y +8 → 0): kamera yakın plan, aşağıdan.
3. 420 ms: tint kalkar (renk "yanar"), hız çizgileri boss renginin koyusu + kırmızı karışık, kısa sarsıntı (mevcut `shakeCss`).
4. 520 ms: ad **çakılır**: scale 1.6 → 1, 80 ms, Cubic.In (Back.Out yerine), ardından 2 px sarsıntı.
5. Sonra replik balonu (mevcut daktilo) — deadpan söz gerilimi deler.

Performans: shader/backdrop-filter yok; tint + tween + mevcut Graphics hız çizgileri. Ek doku yok (büst canvas'ı aynı).
Oyun dünyası giriş kilidinde donuk kaldığı için 60 fps'e etkisi ihmal edilebilir.

**UX (Lodos Erhan) notu:** okunurluk için ad ve balon zamanlaması değişmez; siluet aşaması dokunmayla atlanabilir olmalı;
ışık hassasiyeti için flaş alfası ≤ 0,6 (mevcut) kalsın, "azaltılmış hareket" ayarı varsa siluet/yaklaşma kapanır.

## Dosyalar

- Büst: `game/src/ui/bossArt.ts` `kuyruk()` · Saha: `game/tools/persona-looks.mjs` `hayroH` → `npm run game:export`.
- Önce/sonra: `docs/art/hayro-menace-preview.png` (üst: büst önce → sonra; orta: saha önce; alt: saha sonra; ×4/×6).

## Açık sorular

- Diğer 4 boss'a geçmeden Cenk pilotu telefonda görsün (büst giriş ölçeğinde, ≥ ×3).
- Azaltılmış hareket ayarı var mı? (UX)
