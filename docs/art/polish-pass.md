---
title: Pixel art ince işçilik turu
owner: artist
status: living
updated: 2026-12-01
---

# Pixel art ince işçilik turu

Cenk (2026-11-30): "Ana karakterlere yaptığın ince işçilikleri çok sevdim; bunu düşmanlara, bosslara, Murat'a, herkese ve sonra oyunun geneline yayalım."

## İlkeler (Pınar'da oturan ölçü)

1. **İmza eşyası büyük ve okunur.** En az 3×5 piksel, kendi rengiyle; karakteri tek bakışta tanıtan şey o.
2. **Eşya kıyafetten 1 px ayrı.** Arada boşluk bırak, dış çizgi (`#15171c` / `C.ol`) araya girsin. Eşya kıyafetle aynı tonda olmasın.
3. **Malzeme hissi.** Şeffaf plastik, metal tepsi, kâğıt, cam: sol üstte 1 px parıltı, alt/sağ kenar bir ton koyu.
4. **Ayakkabı karaktere özel.** Bot, loafer, sneaker, topuklu; burunda ışık pikseli, taban ayrı renk.
5. **Yüzde tek ayrıntı.** Gözlük, sakal (seyrek dama, blok değil), bıyık, kâkül: siluette de okunmalı.
6. **Tüm animasyonlarda aynı.** idle, walk, attack, hit, death; eşya saldırıda fırlatılıyorsa yalnızca bırakma karesinden sonra yok.
7. **Marka ve kimlik yok.** "Kürklü kışlık bot", "ısıtmalı tütün çubuğu", "grup" diye yazılır.

## Nerede yapılır

- **Atlas sprite'ları** (kahramanlar, özel düşmanlar, Murat Bey): `game/tools/persona-looks.mjs`. `npm run game:export` donmuş prototip sayfasında çizimleri değiştirip kareleri yeniden kurar; kare adları ve boyutları değişmez. Sonra `npm run game:icons`.
- **Kodla çizilen büstler:** `game/src/ui/heroArt.ts` (kahraman cut-in'i), `game/src/ui/rosterArt.ts` (açılacak personalar), `game/src/ui/bossArt.ts` (boss büstleri).
- **Parametrik zombiler:** `game/src/art/zombies.ts`, `game/src/art/roster.ts` (IT kadrosu).
- Pixel artist çizimi gelirse aynı kare adlarıyla atlasa girer ve bunların hepsini geçersiz kılar.

## Yapılanlar

- [x] Ice Latte Pınar: kürklü kışlık bot; şeffaf bardakta ice latte (kapak, yeşil pipet, espresso, buz, süt); çanta önde çapraz.
- [x] Hallederiz Serkan: siyah saç, hafif sakal, kalın çerçeveli gözlük, parlak ekranlı telefon, cepte kartvizit.
- [x] EYT Mahmut: uzun kollu gömlek, kilolu ve göbekli, kirli sakal (bıyık yok), saç çizgisi önde; elde gazete; loafer.
- [x] Demirbaş İbrahim: ~40, kısa saç (şakaklarda kır), gözlük yok; açık mavi gömlek, açık kahve ceket; laptop; sneaker.
- [x] Kahraman cut-in büstleri (64×72) ve açılacak 6 personanın büstleri (32×32).
- [x] Murat Bey: koyu saç, şakaklarda kır, tepside ince belli çay bardakları (tabaklı).
- [x] Özel düşmanlar (ortak `pers()` çizimi):
  - Dakika ve Performans Müdürü: post-it.
  - Kuyruk: çay tepsisi.
  - Torpilli: telefon.
  - Kıdemli: buharı tüten kupa.
  - Fikir hırsızı: parlayan ampul.
  - Hediye parası: kalp mühürlü zarf.
  - 17:55 Müdürü: alarm veren laptop.
  - Genel Müdür ve Güvenlik: kravat düğümü, ışık alan ayakkabı.

## Sıradakiler

- [x] **Zombiler** (`art/zombies.ts` → bütün IT kadrosu görünümleri): elde eşya büyük ve elin önünde (kapaklı, bantlı karton kahve; ekranı yanan telefon; sekmeli, kâğıdı taşan dosya; açık laptop), ayakkabı parlaması, sakal seyrek.
- [x] **Yalaka:** alkışlayan eller gövdeden ayrı, alkışta kıvılcım; kalp gözde parıltı; yaka, altın düğme, pembe cep mendili, kravat düğümü; jöle ve ayakkabı parlaması.
- [x] **Boss büstleri** (`ui/bossArt.ts`): Bedo insansı asistan robot olarak yeniden çizildi (saha sprite'ıyla aynı); Genel Müdür'ün elinde hafta sonu maili bildirimli telefon. Kuyruk, Performans Müdürü ve 17:55 Müdürü zaten imza eşyalı (kepçe, form, laptop).
- [x] **Bedo** (saha sprite'ı): insansı asistan robot (Cenk): kask baş, göz şeritli vizör + cam yansıması, kulak ışıkları, V gövde ve omuz başlıkları, uzun ince kollar ve imleç eller, göğüste konuşma balonu amblemi, mavi kravat, süzülen alt gövde + itici ışık; öfkede kırmızı. **Boss büstü (`ui/bossArt.ts`) hâlâ eski balon gövdeli tasarım, uyumlanmalı.**
- [x] **Ofis böcekleri** (`art/bugs.ts`): hamamböceğinde kordonlu altın kadro kartı ve kabuk parlaması, kenenin sırtında okunur "#" bilet, yılanın başında parlama.
- [x] **Ice Latte mermisi:** Pınar'ın elindeki şeffaf bardağın aynısı.
- [ ] **Diğer mermiler ve evrimler:** kartvizit, faks kâğıdı, ataş, post-it, kaşe izi zaten okunur; evrim sürümleri (Altın Kartvizit, Pivot Tablo vb.) için ayrı bir tur.
- [ ] **Marka göndermeleri (Cenk'in kararı):** LinkedIn silahının mermisi (`lipost`) gerçek markanın "in" logosu, WhatsApp düşmanının ikonu (`wa`) markanın yeşil balonu. Mağaza öncesi hukuki gözden geçirme açık sorusuyla birlikte değerlendirilmeli; marka dışı bir "profil" / "grup" ikonuna çevrilebilir.
- [x] **Yerdeki eşyalar** gözden geçirildi: çay (ince belli bardak, tabak), simit (susam), zarf, toplu mail zaten okunur; değişiklik gerekmedi.
- [x] **Ofis dekoru sprite'ları** gözden geçirildi: monitörlü masa, sunucu dolabı, su sebili, pano, Kartal Yuvası tabelası, saksı, kahve makinesi, yazıcı, puf zaten ayrıntılı; değişiklik gerekmedi. Yerleşim (`systems/office.ts`) ana oturumda.
- [ ] **Ara sahneler** (`game/src/art/cutscenes.js`): artık yalnız oyunun (ADR 0011); prototip kendi kopyasını derler. Ana oturumla birlikte planlanmalı.
- [ ] **Arayüz ikonları:** terfi kartı ve Özlük Hakları ikonları şu an emoji (`WD[...].icon`); pixel ikona çevirmek `UIScene` işi (ana oturumda). HUD saat ve XP çubuğu da orada.
- [x] **Kapak ve ikonlar:** kapak atlas sprite'larını kullandığı için kendiliğinden güncel; `npm run game:icons` bu turda da çalıştırıldı. Her işçilik turundan sonra tekrarla.
