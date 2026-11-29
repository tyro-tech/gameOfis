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

- [ ] **Zombiler** (`art/zombies.ts`, `art/roster.ts`): elde eşya (kahve, dosya, rozet) 1 px ayrık; ayakkabı; IT rolleri ayırt edilir.
- [x] **Yalaka:** alkışlayan eller gövdeden ayrı, alkışta kıvılcım; kalp gözde parıltı; yaka, altın düğme, pembe cep mendili, kravat düğümü; jöle ve ayakkabı parlaması.
- [ ] **Boss büstleri** (`ui/bossArt.ts`) ve boss saha sprite'ları: imza eşyası (Genel Müdür'ün mail'i, Performans Müdürü'nün formu, 17:55'in saati) kıyafetten ayrı.
- [x] **Bedo** (saha sprite'ı): insansı asistan robot (Cenk): kask baş, göz şeritli vizör + cam yansıması, kulak ışıkları, V gövde ve omuz başlıkları, uzun ince kollar ve imleç eller, göğüste konuşma balonu amblemi, mavi kravat, süzülen alt gövde + itici ışık; öfkede kırmızı. **Boss büstü (`ui/bossArt.ts`) hâlâ eski balon gövdeli tasarım, uyumlanmalı.**
- [ ] **Ofis böcekleri** (`art/bugs.ts`): bacak ve anten okunuşu, kabuk parıltısı.
- [ ] **Silah mermileri ve evrimler:** latte bardağı, kartvizit, faks kâğıdı, ataş, post-it, kaşe izi; fırlatılan eşya elde görünenle aynı.
- [ ] **Yerdeki eşyalar:** çay (ince belli bardak), simit (susam), zarf, toplu mail; parlama halkası.
- [ ] **Ofis dekoru** (`systems/office.ts`): masa, monitör ışığı, bitki, su sebili, yazıcı; Kartal Yuvası tabelası.
- [ ] **Ara sahneler** (`shared/cutscenes.js`): metrobüs, turnike, çay ocağı panellerinde aynı ölçü.
- [ ] **Arayüz ikonları:** terfi kartı ikonları, Özlük Hakları ikonları, HUD saat ve XP çubuğu.
- [ ] **Kapak ve ikonlar:** her tur sonunda `npm run game:icons`, kapakta yeni sprite'lar.
