---
title: Pixel Artist Brief
owner: artist
status: living
updated: 2026-12-22
---

# OF!İŞ — Pixel Artist Brief

Canlı doküman: https://claude.ai/artifact/RmQ8V4RpNmPSvjKiQq6SQi (bu dosya 29 Kasım 2026 kopyasıdır)

## Proje ve ton

OF!İŞ, Türk plaza hayatında geçen Vampire Survivors tarzı bir mobil roguelite: tek parmakla yürürsün, saldırı otomatik, 09:00–18:00 mesaisini (5–10 dk) sağ bitirmeye çalışırsın. Hedef cihaz iPhone (dikey ekran); tüm sprite'lar küçük ekranda, kalabalık sahnede, bir bakışta okunmalı.

- **Mizah çizgisi:** kara, kuru, İngiliz usulü; hedef sistem ve kurum (toplantı, onay zinciri, performans eğrisi), kimlik değil. Ucuz/cıvık değil, zeki.
- **Kırmızı çizgiler:** gerçek kişi, politikacı, parti veya marka yok; etnik/dini/cinsiyet esprisi yok. Personalar gerçek iş arkadaşlarından esinlendiyse mağaza öncesi yazılı onay gerekiyor.
- **Mevcut durum:** tüm görseller şu an kodla üretilmiş yer tutucu pixel art. Prototip: `legacy/prototype-v2/index.html` · stil karşılaştırması: `legacy/style-study.html` (seçilen: 1. Pixel art) · sprite motoru: `sprite-engine/index.html`.
- **Referanslar:** Vampire Survivors (okunabilirlik, efekt yoğunluğu), Stardew Valley (sıcak karakter yüzleri), Papers, Please (kurumsal kasvet + kuru mizah), Enter the Gungeon (silah efektleri).

## Teknik kurallar

Oyun düşük çözünürlüklü bir dünyayı tam sayı ölçekle büyütür (ekran yüksekliği ≈ 370 dünya pikseli); bu yüzden ölçüler kesindir.

| Kalem | Kural |
| --- | --- |
| Ana karakter / insan düşman kanvası | 40×34 px, ayak tabanı alttan 3 px yukarıda, yüz sağa bakar (oyun aynalar) |
| Küçük düşman (mail, WhatsApp, takvim) | 16×15 ile 18×19 arası |
| Boss | 40×34 (insan bosslar) – 41×38 (Bedo); oyunda ×1,2–×1,6 büyütülür |
| Mermi / pickup | 5×5 ile 13×9 arası |
| Outline | 1 px koyu kontur, renk #15171c; iç detayda outline yok |
| Işık | Sol üstten; gölge tonu aynı rengin koyusu (1 kademe) |
| Palet | Karakter başına ≤ 16 renk; arka plan karo #29233a / #2d2738 üzerinde kontrast test edilmeli |
| Hit flaşı | Ayrı çizim gerekmez: oyun beyaz siluet ve siyah siluet üretir |
| Dosya | Her animasyon karesi ayrı PNG veya Aseprite (.ase) katman/etiket ile; şeffaf arka plan |
| Adlandırma | `<karakter>_<anim>_<kare>` (ör. `pinar_walk_3`), tek kareli spritelar `<ad>_<kare>` (ör. `bedo_2`) |

Teslim edilen kareler aynı adlarla atlasa paketlenir; oyun kodu değişmeden yeni çizimler yerine oturur.

### D2 tekniği (Pınar, T23, 2026-12-12)

Ice Latte Pınar'ın saha kareleri (idle 4, walk 6, attack 7, hit 3, death 7) D2 tekniğiyle yeniden çizildi:
- Dış kontur **lacivert `#1b1e34`** (eski kuraldaki `#15171c` değil); iç detayda yine outline yok.
- Her malzeme **3 ton**: ışık, ana renk, gölge. Işık yine sol üstten gelir.
- Siyah saç: ana `#1c1c22`, gölge `#121216`, parlama `#3a3d48`.
- Karede gölge yok; oyun ayağın altına kendi gölge elipsini çizer.

Kaynak kareler `game/src/art/sprites/pinar/<kare>.png` (dosya adı = atlas anahtarı). `npm run game:export` atlası prototipten yeniden kurduktan sonra bu kareleri geri koyar, D2 ezilmez. **Diğer karakterler şimdilik eski kuralda kalır** (`#15171c` kontur, yukarıdaki tablo). Bir karakter D2'ye geçerse kareleri aynı klasör düzeniyle eklenir.

## Ana karakterler

İki oynanabilir persona ve mentor Murat Bey ilk teslimin önceliğidir; oyuncu en çok bunları görür.

| Karakter | Görünüm | Kişilik ipucu |
| --- | --- | --- |
| Ice Latte Pınar (23, yeni mezun) | Siyah saç, pembe telefon, elinde buzlu latte, spor ayakkabı, oversize ceket | Hevesli, LinkedIn diliyle düşünen, kırılgan ama hızlı |
| EYT Mahmut (52, emeklilikten dönen) | Siyah saç (yaşlı görünmemeli), bıyık, göbek, yelek, koltuk altında katlanmış gazete | Sakin, "bizim zamanımızda" tavrı, yavaş ama sağlam |
| Murat Bey (ofis görevlisi, mentor) | Lacivert ceket, beyaz önlük, kır saç, bıyık, elinde ince belli çay tepsisi | Sessiz otorite; gizli karakter olarak da açılacak |

**Animasyon listesi (her persona için):**

| Animasyon | Kare | Süre/kare | Not |
| --- | --- | --- | --- |
| idle | 4 | 160 ms | Nefes alma, Pınar telefona bakar, Mahmut gazeteyi düzeltir |
| walk | 6 | 100 ms | Okunur adım döngüsü, 1 px zıplama |
| attack | 4 | 60 ms | Silah fırlatma/savurma; 2. karede vuruş anı |
| hit | 2 | 80 ms | Geri sekme, yüz ifadesi |
| death | 6 | 90 ms | Yere yığılma (komik, kansız) |
| win poz | 1 | — | 18:00 kutlaması, ara sahnede de kullanılır |

Murat Bey için walk (6) + çay bırakma (4) yeterli.

## Düşmanlar ve bosslar

Her düşman tipi, 30 düşmanın aynı anda ekranda olduğu sahnede silueti ve tek bir renk vurgusuyla ayırt edilmeli. Varsayılan anim: walk 4–6 kare + death 4–6 kare; boss: walk/hover 4 + özel saldırı 4 + öfke varyantı.

| Düşman | Konsept | Okunabilirlik anahtarı |
| --- | --- | --- |
| Ofis zombisi | Gri takım, yeşil ten, kahve bardaklı | Temel düşman, en sade |
| Yalaka | Ellerini ovuşturan, kalpler saçan | Pembe kalp efekti |
| WhatsApp grubu / Reply-all maili / Toplantı daveti | Canlı ikon-yaratıklar | Küçük, tek renkli, ikon gibi |
| "Bir dakikan var mı?" | Not kağıdıyla yaklaşan meslektaş | Elinde sarı post-it |
| Torpilli | Mor takım, güneş gözlüğü, kulağında telefon ("dayım") | Altın pırıltı |
| Kıdemli | Kahverengi hırka, gri saç, gözlük, kupası | Etrafında kesikli halka |
| Fikir Hırsızı | Elinde ampul tutan, kızıl saçlı | Ampul tepede parlar |
| Hediye Parası Toplayan | Pembe hırka, topuz, elinde zarf | Zarf ve kalp |
| Onay Zinciri | Ayaklı dosyalar, kırmızı mühür yüz | Konga sırası gibi ardışık |
| Otomasyon botu | Küçük robot | Mavi LED |
| **Boss — Yemekhane Kuyruğu** (12:00) | Boneli, tepsili kuyruk başı + yılan gibi sıra | Sarı halka |
| **Boss — Performans Müdürü** (15:00) | İK'dan değerlendirici: topuz, ince çerçeveli zincirli gözlük, mor blazer, elinde 1–5 puan formu ve kırmızı kalem (eski adı Çan Eğrisi) | Mor halka |
| **Boss — AI Ajan Bedo** (16:30) | Konuşma balonu gövde, ekran yüz, yükleniyor halesi, imleç eller; öfkede kırmızı | Camgöbeği halka |
| **Boss — Genel Müdür** (17:30) | Siyah takım, güneş gözlüğü, kır saç, altın kravat | Kırmızı halka |
| **Boss — Son Dakika Müdürü** | Kısa kollu gömlek, kel, bıyık, elinde laptop | Turuncu halka; saati durdurur |

Bossların yüzü ve silueti küçültülünce de tanınmalı.

### Boss portreleri (geliş ekranı)

Boss gelince tam ekran bir "geliş" anı açılır: koyu zemin, boss renginde ışık, ortada büyük portre, altında ad ve sözü (~2,5 sn). Her boss için **bir portre** isteniyor; korkutucu, sinematik, ama oyunun kara mizahına uygun (kan/vahşet yok, tehdit ofis gerilimi).

- Boyut: **64×64 px** (göğüsten yukarı ya da tam siluet; yüz ve gözler okunur olmalı). Oyunda tam sayı ölçekle büyütülür (iPhone'da ×5–6).
- Işık: alttan/arkadan boss renginde sert ışık, yüzde gölge; gözler ya da gözlük camı parlayabilir. 1 px dış çizgi kuralı geçerli.
- Kare adı: `portrait_<boss>` → `portrait_kuyruk`, `portrait_can`, `portrait_bedo`, `portrait_gm`, `portrait_m55`. Atlas'a bu adla eklenince oyun kendi ürettiği geçici portre yerine otomatik onu kullanır.
- Şu anki geçici portreler figürün koyulaştırılmış, kırmızı ışıklı büyütülmüş hâli (`game/src/ui/portrait.ts`); referans olarak bakılabilir.

### Boss giriş sahnesi (2026-12-22; yedi boss'un hepsinde)

Motor ortak (`game/src/ui/boss-entrance.ts`), boss başına yalnız çizim ve poz verisi (`EntranceArt`, `game/src/art/entrance-art.ts`). Tabloda satırı olmayan boss eski büstlü VS kartıyla çalışır. Yeni boss için:

1. `game/src/art/<boss>-entrance.ts`: 120×140 kare (ayak tabanı y=134, ortadaki 96 sütun telefonda görünür), çizim `art/cel.ts`. Saha sprite'ı büyütülmez; aynı palet ve kimlikle yeniden çizilir, figür sola (kahramana) bakar.
2. Kareler: 2 hazırlık, 2 savuruş, 3 donan poz (kumaş ve ışık oynar), 4 VS duruşu (iki konuşma, dinleme, göz kırpma). VS'te üst gövde kalır, sol yan ad plakasınındır: orada uzuv olmasın.
3. `move` (kare + ms), `hitAt` (~575), `glint` (parıltı ve göz kesiti kutusu), `burst` (ışığın çıktığı nokta), `main` (donan pozda yüz + ana aksesuar kutusu: vuruş yakınlaşması onu ekrandan taşırmaz, öndeki saçılan nesne örtmez), `vs.at` (64×72 büst kutusunun kare içindeki yeri: yüz kutunun ortasında), isterse `prop` (saçılan nesne).
   - VS'te elde nesne varsa `vs.keep` (x, y, w, h): VS damgası ondan kaçar. Nesne kare sütunu 91'i geçmesin (telefonda ekranın sağ kenarı), alt ucu y≈66'nın üstünde kalsın (altı şimşek ve damga).
   - Donan pozda nesne ve el kare sütunu 12–103 arasında kalsın (motor pozu 3–5 px sağa kaydırır).
   - İsterse `sound`: `glint` (parıltı), `draw` (savuruş, `hitAt`'e kadar biter), `hit` (donan poz). Notalar veri olarak yazılır, dosya yok (`game/src/systems/cue.ts`: osilatör ya da süzülmüş gürültü); toplam ≤ 0,6 sn; tepe ve gürlük her anda Mute Bey'inkini aşmaz (`cue.test.ts` ölçer, `LEVELS=1` yazdırır). Ses kapalıyken ve testte kurulmaz; hareketi azaltta yalnız `hit`, yarı düzeyde. Bilinen bir efekt ya da şarkı taklit edilmez.
4. `game/src/art/boss-entrances.ts ENTRANCES`'a tek satır. İnce piksel sürüm (240×280, birim başına 2 piksel) `art/<boss>-ink-*.ts`'te çizilir, `npm run game:bosses` ile PNG sayfaya gömülür; ölçüler aynı birimde kalır. İmza hareketi 1,05 sn'de biter (`systems/entrance-plan.ts`); hareketi azalt modunda yalnız ilk ve donan poz görünür, ikisi tek başına da okunmalı.

Kareler: `node game/tools/playtests/2026-12-22-boss-entrance-shots.mjs <klasör> phone,small,pc,phone-short,phone-calm`.

## Silahlar, efektler, pickup'lar

Silah efektleri en çok tekrarlanan görsellerdir; az kareyle net olmalı ve düşman renkleriyle karışmamalı.

| Silah | Mermi / efekt | Evrim |
| --- | --- | --- |
| Ice Latte | Bardak (5×8) + buz/süt sıçraması 4 kare | — |
| Katlanmış Gazete | Beyaz yay izi 3 kare | — |
| Ataş Tabancası | Ataş (7×4), 8 yön | — |
| İnce Belli Çay | Buhar + kırmızı halka | Semaver (dev buhar alanı) |
| Post-it Yörüngesi | Sarı post-it (8×8) | — |
| Kaşe Damgası | Kırmızı "RED" damga 3 kare | — |
| Yaka Kartı Kırbacı | Mavi ip + kart (6×8) | Yönetici Kartı (siyah-altın) |
| Kartvizit | Dönen kart: kare 15×11, yüz 13×9, 4 kare (yüz, 3/4, kenar 5 px, arka yüz); açık mavi `#8fb8ff` (ışık `#bcd6f0`, gölge `#5b8cff`, lacivert yazı `#2c3e66`), isabet çizgisi mavi | Altın Kartvizit (bumerang): aynı ölçü, altın `#ffd84d` (beyaz ışık kenarı, gölge `#e3bf55`, yazı `#8a6d00`), isabet altın + beyaz parıltı |
| Excel Makrosu | Yeşil hücre zinciri | Pivot Tablo |
| Sunum Lazeri | Kırmızı ışın + nokta | Projeksiyon (3 geniş ışın) |
| Kariyer Postu | Mavi kariyer kartı düşer, beğeni patlaması | Viral Post |

**Pickup'lar:** XP pulu (3 renk: mavi/yeşil/turuncu), çay bardağı, simit, ikramiye zarfı, toplu mail.

**UI ikonları (32×32):** 11 silah + 6 pasif (Çift Espresso, Rahat Ayakkabı, Murat Bey'in Tepsisi, Profesyonel Ağ, Geniş Monitör, Terfi Hırsı) + 8 Özlük Hakkı. Şu an emoji kullanılıyor; pixel ikonlar emojinin yerini alacak.

## Ara sahneler, kilitli personalar, teslim

**Ara sahneler** 160×90 px panellerdir (16:9), her biri 1–2 hareketli öğe içerir: ev 05:40 (alarm), karanlık sokak, metrobüs (sıkışık, sallanan kalabalık), bozuk yürüyen merdiven, Levent gündoğumu, turnike, çay ocağı, gelen kutusu, açık ofis, yemekhane, performans toplantı odası, asansör (GM). Akşam sürümleri aynı panellerin karanlık/turuncu tonlu varyantıdır.

**Kilitli personalar** (ikinci faz; önce konsept eskiz): Kurumsal Hüseyin (plaza veteranı), Lodos Erhan (hava durumu büyücüsü developer), Sensei Timur (uzun beyaz sakallı direktör), Ajan Mehmet (müdür; siyah takımlı ajan: beyaz gömlek, ince siyah kravat ve gümüş iğnesi, içeride de çıkmayan dar siyah gözlük, kulağından yakasına inen kablo, kısa koyu saç, sıfır duygu), Don Juan Nuri (kel Latin playboy danışman, ince kıvrık bıyık), Neyse Hale (hayattan bıkmış, flörtöz sarışın).

**Teslim sırası:**

1. Stil kareleri: Pınar + zombi + 1 ofis karosu (onay için)
2. Pınar, Mahmut, Murat Bey tüm animasyonlar
3. 10 normal düşman (walk + death)
4. 5 boss + tanıtım kartı portreleri
5. Silah efektleri, pickup'lar, UI ikonları
6. Ara sahne panelleri
7. Kilitli personalar

**Açık sorular:**

- [ ] Bütçe ve takvim (freelance mi, stüdyo mu?)
- [ ] Aseprite kaynak dosyaları teslimin parçası mı?
- [ ] Personaların esinlendiği kişilerden onay alındı mı?
