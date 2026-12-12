---
title: XP eğrisi, terfi temposu, silah kademesi, drop oranı ve terfi ekranı teması (Kart T30a)
owner: research-analyst
status: draft
updated: 2026-12-12
---

# XP eğrisi ve terfi temposu (Kart T30a)

Hazırlayan: Ar-Ge & Pazar Analisti (Kurumsal Hüseyin). Soru (Cenk): terfi "tak tak tak" geliyor; daha az ama daha
anlamlı terfi, silahta 5 yerine 3 kademe, her ölüm loot düşürmesin, **zorluk artmadan**. Parametrik formül ve
türdeki en iyi uygulama. Ek kapsam (CEO): terfi ekranını işle ilgili bir temayla tasarlamak.

Kurallar: köşeli numara = kaynak (sonda). **[T]** = tahmin, kaynak yok. Sayı önerisi yok; sayılar Bedo'nun
(`balance.json`), burada yalnız biçim ve yön. Oyun ve geliştirici adları yalnız bu raporda geçer, oyuna girmez.

## Özet (slayt 1)

1. **Kart yağmurunun kaynağı eğri değil, eğrinin başı.** Eşik formülümüz karesel ve türle uyumlu, ama erken indirim
   (`xp.need.early`, ilk seviyeler ×0,55'ten başlıyor) ve `promo.gap` tabanının sv 3–5'te 3 sn olması açılışta
   3, 13, 29 puanlık terfiler üretiyor. Hedef tablomuz da sabah için "en kısa ≥ 3 sn" diyor. Rakiplerin hiçbiri
   ilk dakikayı bu kadar sık bölmüyor (aşağıdaki tablo).
2. **Türün en temiz çözümü kuyruğu doğal molaya bağlamak.** Brotato seviyeyi dalga içinde sayar ama seçimi dalga
   sonunda, dükkândan önce toplu yaptırır [4][5]; Hades ödülü odayı temizledikten sonra verir [11]. Biz bunun
   yarısını T6'da yaptık (tek ekran, kuyruk); kalan adım "ne zaman" sorusu.
3. **Az seviye = seviye başına büyük etki.** Silahı 3 belirgin kademeye indirmek türde var (Brotato 4 kademe ve
   birleştirme [6], DRG: Survivor'da 18 seviye ama hissedilen yalnız 6/12/18'deki overclock [12], 20 Minutes Till
   Dawn'da 3 katmanlı ağaç [9]). Zorluğu sabit tutmanın şartı: toplam güç bütçesi aynı kalsın, daha az parçaya
   bölünsün (bir geliştiricinin kendi itirafı: yavaş seviye için upgrade güçlenmeli [15]).
4. **"Her ölüm düşürmesin" türde var ve değer korunarak yapılıyor.** Brotato dalga 5'ten sonra drop şansını
   düşürür ama toplanmayan malzemeyi çantaya koyup sonraki drop'a ekler [5]; VS ekranda 400 gem'i aşınca yenisini
   tek kırmızı gem'de toplar [3]; 20MTD'de küçük düşman 1 XP, elit 36 XP'lik sandık, boss 0 XP [8].

## 1. Oyun × tempo tablosu

| Oyun | XP eşiği (seviye L → L+1) | Run başı seçim, erken sıklık | Silah seviyesi ve etki | Evrim / birleşme | Drop |
| --- | --- | --- | --- | --- | --- |
| **Vampire Survivors** (30 dk) | Parçalı doğrusal: L1 5; L2–20 `10L−5`; L21–40 ≈ `266,5+13(L−21)`; L41+ `648+16(L−41)`. L20'de +600, L40'ta +2400 "duvar" (o seviyede Growth +%100) [1] | Yüzlerce seviye mümkün [2]; ilk dakikada birkaç seviye [T]. Her seviye oyunu durdurur, 3–4 seçenek [1]. Ayarlarda rastgele/otomatik seviye seçeneği var (ekranı atlar) [2] | Silah 8 seviye; adımlar küçük: +1 mermi, −0,2 sn bekleme, +10 hasar, +1 delme [13] | Silah max seviye + eş pasif + sandık (çoğunlukla 10. dk sonrası boss'tan) [14] | Gem "düşebilir" (oran yok); mavi ≤2, yeşil ≤9, kırmızı 10+; yerde >400 gem → yeni XP tek kırmızı gem'e [3] |
| **Brotato** (20 dalga, 20–90 sn) | Karesel: `(L+3)²`; L10 toplam 805, L20 4310 [4] | Seviye dalga içinde birikir, **seçim dalga sonunda**, sırayla: sandık → seviye kartları → dükkân [5][16]. 4 seçenek; 5, 10, 15, 20'de garanti üst kademe [17] | Seviye silahı değil statı yükseltir; silah 4 kademe [6] | İki aynı kademeli silah → bir üst kademe [6] | Dalga 5'e kadar %100, sonra dalga başına −%1,5 (en az %50; horde ×0,65). Toplanmayan → "çanta", sonraki drop'a eklenir; yerde en çok 50 yığın, fazlası var olana eklenir [7] |
| **20 Minutes Till Dawn** (20 dk) | Parçalı doğrusal: L1–19 `10L−5`, L21–39 `13L−6`, L40–59 `16L−8`, 60+ `L²` [8] | Her seviye bir ağaç düğümü [9] [T: sıklık VS'ye yakın] | 25 ağaç × 4 upgrade; katman 1 → 2 (seçmeli) → 3 [9] | "Sinerji": iki belirli upgrade birleşince ek etki [9] | Küçük düşman her zaman 1 XP; elit 36 XP sandık + karakter upgrade'i; boss XP vermez [8] |
| **Halls of Torment** | Kamuya açık formül bulunamadı | Her seviye bir trait; ability'ler elit drop'u altın parşömenle [18][19] | Ability, Tier III ve Tier VI trait'ten sonra yükseltilir (oyuncu notu) [19] | Mastery: ability'ye özel eşik (ör. hasar toplamı) [19] | Parşömen yalnız elitten [18]. 2025 güncellemesi "manuel seviye atlama" ekledi; ayrıntı doğrulanamadı [20] |
| **DRG: Survivor** | Bulunamadı | Seviye başına upgrade seçimi [12] | Silah 18 seviyeye kadar; overclock yalnız 6, 12, 18'de [12] | Overclock = kademe anı | XP hem düşmandan hem kazıdan (mavi küp küçük, pembe yıldız büyük) [12] |
| **Soulstone Survivors** | Bulunamadı | Aktif skill ve pasif seçimleri dönüşümlü [21] | Skill seviyesi bazı kartlarla +1 [21] | — | XP yerden toplanır, mıknatıs pasifi var [21] |
| **Hades** (oda bazlı) | XP yok | Ödül oda sonunda, kapıda görünür [11]; oyuncu anlatımı: ikinci boss'a kadar 9–12 boon [22] | Boon seviyesi ayrı ödülle (Pom) [T] | Duo boon: iki tanrının belirli boon'ları [T] | Her odada tek, görünür ödül; elit oda daha nadir ödül [11] |
| **OF!İŞ (bugün)** | Karesel+: `(5 + 12(L−1) + (L−1)^2,3) × min(1, 0,55 + 0,15(L−1))` → 3, 13, 29, 54, 77, 106… (L1–6) | Hedef sv 18:00 orta 18–30, güçlü 22–35; run ~5–6 dk → dakikada ~4–5 kart [T]; sabah hedefi "aralık med 8–20 sn, en kısa ≥ 3 sn" | Silah 5 seviye (`MAX_LV`), 4 yuva | Evrim: silah sv 3 + eş pasif (`promo.evoLv`) | **Her ölüm gem** (değer saatle ölçekli); >300 gem → en eski bankaya; çay/simit/mail %0,7/%1/%1,3; boss → zarf (ikramiye kartı) |

Okuma: türün büyükleri ya **doğrusal eğri + seyrek ödül anları** (VS duvarları, DRG overclock) ya da **seçimi
savaştan ayırma** (Brotato dalga sonu, Hades oda sonu) kullanıyor. Bizde ikisi de yarım: eğri karesel ama başı
indirimli; kuyruk var ama savaşın ortasında açılıyor.

## 2. Kart yağmurunu önleme teknikleri

| Teknik | Kim, kanıt | Bizde durum | Uyum |
| --- | --- | --- | --- |
| Gem birleştirme | VS 400 gem → kırmızı [3]; Brotato 50 yığın tavanı [7] | 300 gem → bankaya (benzer) | Var; mobil performans için iyi. Görsel "büyük gem" eklenebilir |
| Drop şansı | Brotato %100 → %50, değer çantada korunur [7]; 20MTD elit/boss ayrımı [8] | Her ölüm düşürüyor | **P1.** Toplam puanı koruyan biçimde (aşağıda) |
| Toplama yarıçapı | Tüm oyunlarda pasif/stat [2][21] | magnet 26 + çarpanlar | Yarıçap tempoyu oyuncu becerisine bağlar (bot "VAC" farkı: sv 9 → 31 [10]). Dokunma |
| Seviye başına ödül büyütme | DRG 6/12/18 [12]; Brotato kademe ve garanti tier [6][17]; geliştirici notu [15] | Silah 5 küçük adım | **P1.** 3 kademe, her kademe görünür değişim |
| Erken bilinçli yavaşlatma | VS eğrisi L1'den doğrusal, indirim yok [1]; oyuncu ve geliştirici notları erken hızı şikâyet ediyor [15] | `early.from 0,55` erken terfiyi ucuzlatıyor | **P1.** İndirimi kaldır ya da yalnız ilk kartla sınırla |
| Kuyruğu tek seferde/sırayla göstermek | Brotato dalga sonu, sırayla [5]; Hades oda sonu [11]; VS otomatik seçim ayarı [2]; oyuncu: tam ekran kart akışı bölüyor [23] | Tek ekran + kuyruk (T6), ama savaş içinde | **P2.** Doğal molaya (boss sonrası değil; aşağıya bkz.) bağlamayı ölç |

## 3. Mevcut durumumuz (kısa)

- **XP eğrisi:** `need(l) = round((5 + 12(l−1) + (l−1)^2,3) × min(1, 0,55 + 0,15(l−1)))`; ilk 6 eşik 3, 13, 29, 54,
  77, 106; sv 10: 270, sv 20: 1106. Puan çarpanı `pace.quick.xp` 6,5; maaş (`xp.salary`) terfi beklenmezken barı
  ~75 sn'de bir doldurur. Kaynak: `game/src/data/balance.json` `xp`, `pace.quick`.
- **Kuyruk (T6):** `card-pace.ts`; tek ekran, `maxPending` 2, ekranlar arası `pace.card.gap` 2,5 sn, terfi→terfi
  `promo.gap` = max(3, min(12, (sv−3)×1,5)) → sv 3–5'te taban 3 sn. Bekleyen terfi varken puan birikmez
  (`overflowKeep` 0).
- **Silah:** 5 seviye (`progression.ts` `MAX_LV`), evrim sv 3 + eş pasif, 4 yuva.
- **Drop:** her devrilen düşman gem bırakır (`GameScene` kill → `addGem`); değer saatle ölçekli ve doğma hızına
  bölünür (`enemy.gemT`, `gemNorm`); yerde 300'ü aşınca en eski gem bankaya. Diğer pickup'lar zarla (%0,7–1,3).

## 4. Bizim için çıkarımlar (Bedo'ya devir)

1. **Eğriyi "seçim bütçesinden" geriye kur (parametrik formül).** Önce 3 sayı seç: run başı terfi kartı N, ilk kartın
   zamanı t₁, son saatteki aralık Δ. Beklenen puan gelirinden (bot ölçüyor) `need(l)`'i türet; formülün biçimi bugünkü
   gibi kalabilir, yalnız erken indirim (`early`) kaldırılır ya da yalnız ilk karta uygulanır. VS'nin L20/L40 duvarı
   gibi 1–2 "duvar" seviye (ör. öğle, boss sonrası) tempoyu sürpriz yerine ritme çevirir [1]. **Ölçüm:** ilk 60 sn
   kart sayısı, sabah aralık medyanı, run başı kart; `balance:gate`'e satır.
2. **Silah 5 → 3 kademe, kademe = görünür olay.** Toplam güç aynı kalır, 3 parçaya bölünür; her kademe yeni davranış
   (mermi sayısı, alan, delme) taşır, evrim koşulu "max kademe + eş pasif" olur (bugün sv 3 zaten). Kanıt [6][9][12][15].
   **Risk:** az kart = build çeşitliliği hissi düşebilir; bunu kart başına seçenek kalitesiyle (garanti kademe, Brotato
   [17]) dengele. **Ölçüm:** evrim görme oranı (hedef ≥ %25 korunur), boss süresi profillerde değişmez.
3. **Drop şansı, değer korunarak.** Ölümlerin bir kısmı gem düşürmez, düşmeyenin değeri bankaya ya da sonraki gem'e
   eklenir (Brotato çantası [7]); arada nadir büyük gem (elit/rollü düşman, 20MTD sandığı [8]). Toplam puan aynı →
   zorluk aynı; ekran sakinleşir, telefonda nesne sayısı düşer. **Ölçüm:** toplanan puan/dk değişmemeli (±%5), FPS.
4. **Kartı savaştan ayırmayı dene, ama adrenalin kuralına uyarak.** Kuyruğu saat başında (10:00, 11:00…) ya da dalga
   arasında toplu açmak Brotato'nun yolu [5]; ancak "boss sonrası boşluk yok" kuralımız var. Öneri: önce yalnız
   1. ve 4. maddeyi uygula, ardından "bekleyen terfi rozeti + oyuncu dokununca aç" varyantını playtest et (HoT manuel
   seviye [20], VS otomatik seçim [2] aynı ihtiyaca işaret ediyor). **Ölçüm:** kart başına karar süresi (~10 sn normu),
   hasar alma oranı kart sonrası 3 sn.
5. **Zorluk sabit kalsın diye tek kapı:** değişiklikler `balance:gate`'in kazanma, boss medyanı ve sv hedeflerini
   korumalı; sv hedefleri (18–30) yeni N'ye göre yeniden yazılır, kazanma ve boss süresi yazılmaz.

## 5. Terfi ekranını temalandırma (ek kapsam)

### Türde ve yakın türde nasıl yapılıyor

| Örnek | Biçim | Okunurluk/hız nasıl korunuyor | Kaynak |
| --- | --- | --- | --- |
| Vampire Survivors | Düz liste kart + slot makinesi sandık animasyonu | Seçenek 3–4, tek satır açıklama; animasyon atlanabilir/otomatik seçim | [2][24] |
| Brotato | Kart + dükkân masası, dalga sonunda | Seçim savaş dışında; kademe rengi (I–IV) | [5][17] |
| 20 Minutes Till Dawn | Ağaç (katman 1→2→3), sinerji | Seçim yine 3 kart; ağaç yalnız "nerede olduğunu" gösterir | [9] |
| Hades | Tanrı portresi + seslendirme + boon kartları; her menü konusuna göre tasarlanmış | Kart düzeni sabit, tema çerçevede; nadirlik rengi | [25][11] |
| Nova Drift | Mod ağacı, her ilk seçim yeni dal açar | Oyuncu şikâyeti: ekran saniyelerce oyundan koparıyor | [26] |
| Dead Space | Diegetic UI (can sırtta) | Eleştiri: diegetic, düz HUD kadar hızlı okunmaz; işe yarıyor çünkü bakış noktasında | [27][28] |
| Papers, Please (mobil) | Masa ve evrak | Telefona taşırken geliştirici okunurluğu düzenlemeye tercih etti: masa yerine karusel + raf | [29] |

Ders: başarılı örneklerde **tema çerçevede, karar düzeni sabit**: 3 kart, büyük ikon, tek satır. Ağaç/masa gibi
"mekânsal" düzenler telefon dikeyde yer ve süre yiyor [26][29]. Tema ekranın kabuğuna, kart içeriği sade kalmalı.

### OF!İŞ için konsept fikirleri (her biri tek satır; metin ve ad Narrative'e)

| Konsept | Artı | Risk (okunurluk · hız · mobil) | Mizah potansiyeli |
| --- | --- | --- | --- |
| **Performans değerlendirme formu** (3 kart = formdaki 3 "hedef" kutusu, seçilen kutu damgalanır) | Kart düzeni aynı kalır, yalnız kabuk değişir; "terfi" diliyle birebir | Düşük · hızlı · dikeyde rahat | Yüksek: puanlama ölçeği, "beklentiyi karşılıyor" damgası |
| **Organizasyon şeması** (kademe = kutuda bir üst kat; silah kademesi şemada yükselir) | 3 kademeli silahı görselleştirir; "nerede olduğunu" gösterir | Orta · ağaç büyürse yavaş · ancak özet/duraklat ekranında | Orta-yüksek: boş kutular, "vekâleten" unvanlar |
| **Onay zinciri ve imza dolaşımı** (kart seçilince ıslak imza; evrim = zincir tamamlandı) | Mevcut "Yedi imza/ONAYLANDI" mekaniğiyle tutarlı; evrime ritüel verir | Düşük kart ekranında; imza animasyonu ≤ 0,5 sn olmalı | Yüksek: sistem mizahı, kimlik değil |
| **Staj defteri / kariyer karnesi** (run sonunda doldurulmuş sayfa; seçim ekranı değil özet) | Build'i run sonunda okunur kılar, paylaşılabilir ekran | Seçim anında kullanılırsa yavaş; özet için ideal | Orta: hoca/amir notu satırları |
| **Yeni pozisyon ilanı** (seçenekler "iç ilan" kartı: gereksinim + yan haklar) | Kart = ilan, kademe = "kıdemli/lider" unvanı; terfi diline uygun | Metin uzarsa okunurluk düşer; tek satır şart | Yüksek: ilan jargonu, "dinamik ortam" |
| **Zimmet formu** (yeni silah = zimmete geçen demirbaş) | Silah alımına özgü; yuva sınırı (4) "zimmet listesi" olur | Düşük; ama yalnız silah kartına uyar, pasife değil | Orta: seri numarası, "iade ederken hasarsız" |
| **Kendi önerim: Dönem sonu "kalibrasyon toplantısı"** (kuyruktaki terfiler saat başı tek ekranda, sırayla) | 4. çıkarımla birleşir: toplu kuyruğa bağlam verir | Orta · toplu ekran uzarsa ritmi böler; ölç | Yüksek: kalibrasyon, çan eğrisi (Murat Bey fısıltısı) |

Önerim: **Performans formu** kart kabuğu (P1, ucuz), **org şeması** duraklat/özet ekranında silah kademesi için (P2),
**imza dolaşımı** evrim anı için (P2). Ağaç ya da masa ana seçim düzeni olmasın [26][29].

## Yapmayalım

- **Ana seçimi tam ağaç/masa ekranına taşımak:** telefonda yavaş ve okunaksız [26][29].
- **Yarıçapı küçülterek tempoyu kısmak:** beceri farkını büyütür (toplayan/toplamayan iki rejim; [10]).
- **Drop'u değer kaybıyla kesmek:** toplam puan düşer = gizli zorluk artışı; Cenk "zorluk artmasın" dedi.
- **VS'nin yüzlerce seviyesi:** 30 dk run içindir; 5–6 dk run'da seviye sayısı değil kademe anı önemli [T].

## Açık sorular (Cenk)

1. Run başı hedef terfi kartı kaç olsun (bugün ~18–30)? Öneri yönü: belirgin biçimde az [T].
2. Kuyruk savaş içinde mi kalsın, yoksa saat başı toplu "kalibrasyon" mu denensin (adrenalin kuralıyla çatışabilir)?
3. Silah 3 kademe kabul mü? Kabulse pasifler de 3'e mi iner?
4. Terfi ekranı kabuğu: performans formu mu, başka konsept mi?

## Kaynaklar

1. Vampire Survivors Wiki, Level up: https://vampire.survivors.wiki/w/Level_up
2. Steam tartışması (VS, rastgele/otomatik seviye ayarı, oyuncu sesi): https://steamcommunity.com/app/1794680/discussions/0/3549427890066531343
3. Vampire Survivors Wiki, Experience Gem: https://vampire.survivors.wiki/w/Experience_Gem
4. Brotato Wiki, Experience: https://brotato.wiki.spellsandguns.com/Experience
5. Brotato Wiki, Waves: https://brotato.wiki.spellsandguns.com/Waves
6. Brotato Wiki, Weapons: https://brotato.wiki.spellsandguns.com/Weapons
7. Brotato Wiki, Materials: https://brotato.wiki.spellsandguns.com/Materials
8. 20 Minutes Till Dawn Wiki, XP: https://20minutestilldawn.wiki.gg/wiki/XP
9. 20 Minutes Till Dawn Wiki (fandom), Upgrades/Synergies: https://20-minutes-till-dawn.fandom.com/wiki/Upgrades · https://20-minutes-till-dawn.fandom.com/wiki/Synergies
10. İç kaynak: `docs/design/balance-spec.md` (bot ölçümleri, hedef tablosu), `game/src/data/balance.json`, `game/src/systems/card-pace.ts`
11. Hades Wiki, Chambers and Encounters: https://hades.fandom.com/wiki/Chambers_and_Encounters
12. Destructoid, DRG: Survivor weapon level: https://destructoid.com/deep-rock-galactic-survivor-weapon-level-explained · TechRaptor rehberi: https://techraptor.net/gaming/guides/deep-rock-galactic-survivor-guide
13. Vampire Survivors Wiki, Magic Wand: https://vampire.survivors.wiki/w/Magic_Wand
14. Vampire Survivors Wiki, Evolution: https://vampire.survivors.wiki/w/Evolution
15. Geliştirici yanıtı (Wave Warden, itch.io; erken seviye hızlı, yavaşlatınca upgrade güçlenmeli): https://itch.io/post/15088226
16. Brotato rehberi (seçim savaştan sonra): https://bloxodes.com/wiki/brotato/upgrades
17. Brotato Wiki, Upgrades: https://brotato.wiki.spellsandguns.com/Upgrades
18. Gamezebo, HoT ability upgrades: https://www.gamezebo.com/walkthroughs/halls-of-torment-ability-upgrades/
19. Steam tartışması (HoT, ability Tier III/VI) ve Gamer Tweak: https://steamcommunity.com/app/2218750/discussions/0/3803903751086779801 · https://gamertweak.com/all-ability-upgrades-halls-of-torment
20. GamingOnLinux, HoT DLC + manuel seviye: https://www.gamingonlinux.com/2025/09/the-excellent-survivor-like-halls-of-torment-is-getting-a-big-dlc-and-free-update/page=1/
21. Gamezebo / TheGamer, Soulstone Survivors: https://www.gamezebo.com/walkthroughs/soulstone-survivors-skills/ · https://www.thegamer.com/soulstone-survivors-beginner-tips/
22. Steam tartışması (Hades, run başı boon sayısı, oyuncu anlatımı): https://steamcommunity.com/app/1145360/discussions/0/1736636051407699807
23. itch.io oyuncu yorumu (tam ekran seviye ekranı akışı bölüyor): https://itch.io/post/5671708
24. Wikipedia, Vampire Survivors (sandık animasyonu): https://en.wikipedia.org/wiki/Vampire_Survivors
25. WhatCulture, Hades detayları (menüler konusuna göre): https://whatculture.com/gaming/hades-14-awesome-details-you-totally-missed?page=5
26. GameGrin, Nova Drift önizleme (mod dalları) ve itch yorumları: https://gamegrin.com/previews/nova-drift-preview · https://pixeljam.itch.io/nova-drift/comments
27. GDC Vault, Dead Space UI: https://gdcvault.com/play/1018819/Crafting-Destruction-The-Evolution-of
28. Game Developer, Dead Space arayüzü: https://gamedeveloper.com/design/video-designing-i-dead-space-i-s-immersive-user-interface
29. Lucas Pope devlog, Papers Please mobil: https://dukope.com/devlogs/papers-please/mobile

Not: [23], [26] arama özetinden; sayfa içeriği tek tek okunmadı, zayıf kanıt sayılmalı. HoT ve Soulstone için resmî
XP formülü bulunamadı (wiki erişimi kapalı).
