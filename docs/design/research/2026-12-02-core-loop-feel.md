---
title: Çekirdek döngü ve his revizyonu — Ar-Ge raporu (Cenk'in 7 maddesi)
owner: research-analyst
status: draft
updated: 2026-12-02
---

Not: tempo seçimi (kısa/tam mesai) 2026-12-10'da kaldırıldı; gün tek tempo, boss hariç 3 dk. Bu rapor tarihî kayıttır.

# Çekirdek döngü ve his revizyonu

Hazırlayan: Ar-Ge & Pazar Analisti (Kurumsal Hüseyin). Toplantı girdisi: Cenk'in yedi maddesi (karakter başı silah/güç, terfinin karakteri etkilemesi, pixel efekt, ulti kaçırılmasın, iki kitleye hitap eden terfi ekranı, seçimlerin oyunu etkilemesi, Hades ilhamı) ve iki şikâyet (boss saniyede ölüyor, terfi barı saniye başı doluyor).

Kurallar: köşeli parantez = kaynak (sonda). **[T]** = tahmin/kanıtı zayıf. Sayılar Bedo'nundur (burada yalnız yön ve sıra büyüklüğü); örnek adlar Narrative'e devredilir. Rakip oyunların adı, karakteri, sanatı, tanrı/mitoloji teması kopyalanmaz; yalnız mekanik ve his dersi. Daha önce önerilenler tekrar edilmez: ulti çubuğu ve persona ultileri [2026-12-01-feel-and-presentation.md](2026-12-01-feel-and-presentation.md), evrim/Tadil [2026-12-01-genre-ideas.md](2026-12-01-genre-ideas.md). Oyunda zaten olanlar (bu rapor üstüne kurar): `hitStop`, ulti çubuğu + otomatik ulti ayarı, terfi yenileme (`rerolls`), Kapsam Dışı (çıkar) + Atla, departman etiketleri ve bonusu, diyalog seçimi.

## 1. Özet: en iyi 3

**#1 Terfi temposu: karesel eğri + "toplu terfi" kuyruğu.** Brotato seviye ihtiyacını karesel büyütür (`(seviye+3)²`) ve kazanılan seviyelerin seçimini dalga sonuna erteler [B1]; Vampire Survivors'ta ise birikmiş XP tek seferde 10–20 seviye patlatabilir ve oyuncular "bitmeyen seviye döngüsü"nden şikâyet eder, çözüm olarak seçimi otomatiğe bağlayan ayar önerilir [V2][V3]. Bizde "saniye başı dolan bar" bu iki sorunun birleşimi: erken eğriyi dikleştir, art arda gelen terfileri tek ekranda "×3" sayaçlı topla. **#2 Boss canını oyuncunun gücüne doğduğu anda sabitle, evrelerle uzat.** Vampire Survivors'ta bazı düşmanların canı doğduğu andaki oyuncu seviyesiyle çarpılır [V1]; Risk of Rain 2'de boss canı seviye başına artar ve zorluk zamanla tırmanır [R1][R2]; Hades boss'ları can eşiğinde evre değiştirir [H6]. Halls of Torment oyuncuları "en zayıf hissettiren boss" diye yazıyor [HT1]: güçlü build'e karşı sabit canlı boss saniyede erir. **#3 Terfi kartına "kaynak kimliği" ve iki katmanlı bilgi.** Hades'te her seçenek bir tanrının rengini/yüzünü, nadirlik ise ayrı renk basamağını (beyaz-mavi-mor-kırmızı) taşır [H1]; ikili (duo) teklifte iki karakter birlikte konuşur, oyuncu sinerjiyi kulakla da anlar [H3]. 20 Minutes Till Dawn'da sinerjiler seçim ekranında değil yalnız duraklatmada görünüyor ve rehberler bunu ayrıca not ediyor [M2]. Bizde departman etiketi zaten var: kartta departman rengi + rozeti, nadirlik çerçevesi ve "eş kart" işareti casual'a yeter; uzun basınca açılan sayı/sinerji paneli "premium gamer"a.

## 2. Cenk'in maddeleri → bu rapordaki kart

| Cenk maddesi | Kart |
|---|---|
| 1 Karakter başı silah/güç, dengeli | 6 |
| 2 Terfiler karakteri doğrudan etkilesin | 6 (+2) |
| 3 Havalı pixel efekt | 1 |
| 4 Ulti dolduğu kaçırılmasın | 5 |
| 5 Terfi ekranı casual + premium | 2 |
| 6 Ara konuşmalar/seçimler oyunu etkilesin | 7 |
| 7 Hades ilhamı | 2, 4, 5, 7 |
| Boss saniyede ölmesin | 4 |
| Terfi barı saniye başı dolmasın | 3 |

## 3. Fikir kartları

### 1. Vuruş hissi: "ağırlık sınıfı"na göre katmanlı geri bildirim
- **Kanıt:** Nijman'ın "Art of Screenshake" konuşması (INDIGO 2013) aynı nişancıya katman katman geri bildirim ekleyerek hissin nasıl değiştiğini gösterir; hit pause, sarsıntı, parçacık, geri tepme bu katmanlardandır [F1][F2]. Dead Cells tasarımcısı Bénard, dövüş oyunlarından "çok parçacık, durma kareleri, yavaşlatma" aldıklarını söylüyor [F3]. Hades için üçüncü taraf UX analizi "her vuruşun ayrı geri bildirimi" olmasını ve okunur animasyonu adil his kaynağı sayıyor [H7] (geliştirici sözü değil).
- **Neden tuttu:** Hasar sayısal değil, duyusal okunur; oyuncu "güçlendim"i ekranda görür.
- **Tür farkı (önemli) [T]:** Survivors-like'ta saniyede yüzlerce vuruş var; her vuruşa hit-stop ve sarsıntı konursa ekran takılır ve okunmaz. Bu yüzden geri bildirim *ağırlığa* göre kademelenmeli.
- **OF!İŞ uyarlaması:** Üç sınıf: *hafif* (sürü vuruşu: yalnız 1–2 kare beyaz parlama + küçük kıvılcım, sayı yok ya da birleşik sayı), *ağır* (kritik, evrimli silah, elit: kısa sarsıntı + büyük sayı + silaha özgü kıvılcım şekli: Faks kâğıt parçası, Kartvizit kart kırpıntısı, Legacy Kod yeşil karakter yağmuru), *olay* (boss evre geçişi, boss devrilmesi, ulti: hit-stop + slow-mo + ekran flaşı). Mevcut `hitStop` yalnız üçüncü sınıfa ayrılır. Hasar sayıları aynı hedefte 0,3 sn içinde birleşir (kalabalıkta okunurluk) [T]. Ayarlar'da "ekran sarsıntısı" kısma (erişilebilirlik).
- **Sistem:** `GameScene` (floats, hitStop, kamera), `systems/ulti-fx.ts`, silah verisi (`fxClass` alanı), Ayarlar. Pixel efekt çizimi Artist.
- **Maliyet:** M · **Risk:** telefonda parçacık maliyeti (FPS tavanı) · **Öncelik:** P1
- **Ölçüm:** `game:phone`'da 10:00 ve 17:00 kalabalığında FPS; playtest sorusu "hangi silahın vurduğunu ekrandan anlıyor musun?"; sarsıntı kısma ayarının açılma oranı.

### 2. Terfi kartı: kaynak kimliği, nadirlik, eş kart, iki katmanlı bilgi
- **Kanıt:** Hades nadirlik basamakları: Common beyaz, Rare mavi, Epic mor, Heroic kırmızı; Duo ve Legendary ayrı "özel" tür [H1][H2]. Duo teklifi ikonla değil, iki tanrının birlikte konuşmasıyla anlaşılıyor; oyuncu rehberleri "ikondan anlaşılmaz" diyor [H3] (oyuncu sesi: bu bir eksik olarak not ediliyor). Hades II modu "Improved Boon Info UI" topluluğun daha fazla bilgi istediğini gösteriyor [H4]. 20MTD: sinerji yalnız duraklatmada görünür, seçerken görünmez [M2].
- **Seçim kararlılığı:** Hades'te yenileme (Fated Persuasion, 4 kademe) meta ilerlemeyle kazanılır [H5]; Brotato'da yenilemeler ortak ve artan fiyatlı [B2]; Halls of Torment'te yenileme/çıkarma iksirle bulunur, erken oyunda "kilit/yenileme yok, çok şans var" deniyor [HT2].
- **Neden tuttu:** Renk ve yüz, okumadan önce "kimden ve ne kadar değerli" bilgisini verir; ikili kart, iki ayrı yatırımın kesiştiğini kutlar. Sınırlı yenileme kararları ağırlaştırır, sınırsız yenileme kararı öldürür.
- **OF!İŞ uyarlaması:** (a) Kartın üst şeridi departman rengi + piksel rozet (IT, İK, Finans, Satış… mevcut etiketler); (b) çerçeve rengi nadirlik; (c) iki departmanın kesişen kartı "Ortak Proje" çerçevesi: iki rozet yan yana, açılışta iki departmanın sesinden kısa bir satır (Narrative). Ön koşulu tamamlanınca kartın köşesinde küçük işaret yanar; 20MTD hatasını tekrarlamamak için sinerji seçim anında görünür. (d) Casual katman: tek satır etki + büyük ikon (mevcut etki rozetleri). Premium katman: karta uzun bas → sayısal panel (önce/sonra değer, hangi kartla sinerji). (e) Kararlılık: mevcut yenileme + Kapsam Dışı + Atla korunur; yeni olarak "Kilit" (bir kartı sonraki terfiye taşı), hakları Sicil/dükkândan sınırlı artar [T].
- **Sistem:** `ui/choice-panel.ts`, `systems/choices-fx.ts`, `data/tags.json`, `progression.ts` (kilit), UX (Erhan) ekran düzeni.
- **Maliyet:** M · **Risk:** dikey telefonda 3 kart + şerit + çerçeve kalabalık; renk körlüğü için renk + şekil birlikte · **Öncelik:** P1
- **Ölçüm:** kart seçme süresi (casual'da düşmeli), uzun bas açılma oranı (premium kitlenin var olduğu sinyali), Ortak Proje kartının teklif/seçim oranı (`card-metrics` botu).

### 3. Terfi temposu: karesel eğri + toplu terfi
- **Kanıt:** Brotato: seviye ihtiyacı `(seviye+3)²`, seviyeler dalga sonunda uygulanır [B1]. Vampire Survivors: yerde 400 elmas sınırı aşılınca XP tek kırmızı elmasta birikir [V3]; topluluk "bir anda 10–20 seviye" diye anlatıyor [V2]; Steam'de "bitmeyen seviye atlama döngüsü" şikâyetine verilen cevap seçimi otomatiğe/rastgeleye bağlamak [V4] (oyuncu sesi). VS eğrisinin biçimi forumda tartışmalı (doğrusal mı karesel mi) [V5] [T].
- **Neden tuttu:** Erken hızlı seviye öğretir ve heyecan verir; eğri dikleşince her terfi "olay" olur. Seçimi ertelemek ya da toplamak akışı her 5 saniyede bölmez.
- **OF!İŞ uyarlaması:** (a) İlk 2–3 terfi hızlı (öğretim), sonra karesel tırmanış; hedef ortalama aralık Bedo ölçer (yön: run'ın ikinci yarısında terfi aralığı ilk yarının 2–3 katı) [T]. (b) Aynı anda biriken terfiler tek "Toplu Terfi" ekranında: rozet "×3", her seçimden sonra kart seti yerinde değişir, overlay kapanıp açılmaz. (c) İsteğe bağlı mod: terfiler saat başında "Performans Görüşmesi" olarak toplanır (Brotato'nun dalga sonu mantığı; bizim saat yapımıza oturur) [T]. Mobilde varsayılan (b), (c) Ayarlar'da deneme.
- **Sistem:** `xpNeed` (progression), `GameScene` seviye akışı, `ui/choice-panel.ts`.
- **Maliyet:** S (eğri) + M (toplu ekran) · **Risk:** eğri dikleşince güç eğrisi düşer → boss süresi uzar (Kart 4 ile birlikte ayarlanmalı) · **Öncelik:** P1
- **Ölçüm:** dakika başı overlay açılışı, iki terfi arası medyan süre (erken/geç), playtest "akış bölündü mü" sorusu.

### 4. Boss: doğuşta güce göre can, evreler, kalabalık kontrol direnci
- **Kanıt:** Vampire Survivors'ta "HP x Level" etiketli düşmanların canı doğduğu andaki oyuncu seviyesiyle çarpılır ve sonra değişmez [V1]. Risk of Rain 2: Stone Titan canı seviye başına artar (2100 +630/seviye), zorluk zamanla ve bölümle tırmanır, ileride boss tek gelmez [R1][R2][R3]. Hades: Theseus belli can eşiğinde arabası patlayıp evre değiştirir; Asterius yarı canda şok dalgası ekler [H6]. 20MTD: boss'lar dondurmadan yalnız 0,3 sn etkilenir [M3]. Oyuncu sesi: Halls of Torment'te ilk boss "en zayıf hissettiren dövüş" [HT1]; bir başka oyuncu geç kasada boss'un beklenenden çok hızlı öldüğünü yazıyor [HT1b].
- **Neden tuttu:** Can doğuşta sabitlenince güçlü oyuncu da emek verir, ama boss sonsuz sünger olmaz (oyuncu sonra güçlenirse kısalır). Evre, sayı yerine olay üretir: oyuncu "ilerliyorum"u canın değil davranışın değişmesinden anlar.
- **OF!İŞ uyarlaması:** (a) Boss canı = taban × oyuncu gücü göstergesi (seviye, ya da son 30 sn DPS örneği) doğuşta sabitlenir [T: hangisi Bedo]. (b) 2–3 evre: eşikte kısa dokunulmazlık + replik + saldırı seti değişir (mevcut F5b giriş kalkanı evre geçişine genişler). (c) Yavaşlatma/dondurma boss'ta kısa. (d) Can barı evre çizgileriyle bölünmüş; eşik geçişi Kart 1'in "olay" sınıfı. (e) Hedef: "en güçlü build bile boss'u en az N saniyede devirir" alt sınırı Bedo'nun bot ölçümüyle.
- **Sistem:** `bosses.ts`, boss verisi, `game:balance` botu.
- **Maliyet:** M · **Risk:** zayıf oyuncuda boss uzayıp sıkıcılaşır → seviye çarpanına tavan · **Öncelik:** P1
- **Ölçüm:** boss öldürme süresi dağılımı (p10 alt sınırın üstünde, p90 tavanın altında), boss sırasında ölüm oranı.

### 5. Ulti hazır: çok kanallı, tekrar eden duyuru
- **Kanıt:** Hades God Gauge can barının altında, dilimli; dilim dolunca Call, tamamı dolunca daha güçlü sürüm [H8]. HoloCure: sayaç karakter ikonunun altında; dolunca kol titrer (ayardan kapanır); bekleme 10–100 sn, çoğu 45–90 sn [HC1]. Her karakterin ayrı özel saldırısı ve başlangıç silahı var [HC2]. Dolum anının ses/flaş ayrıntısı için Hades kaynağı bulunamadı [T].
- **Neden tuttu:** Göz kalabalıkta; dolu sayaç tek kanalla (renk) kaçar. Titreşim ve ses gözü serbest bırakır.
- **OF!İŞ uyarlaması:** `ultiReady` anında aynı karede dört kanal: (1) düğme nabız halkası + ikon parlaması, (2) kahraman balonu (persona sesinde kısa satır, Narrative), (3) telefon titreşimi (Capacitor Haptics; ayardan kapanır), (4) kısa ses işareti (sessiz modda yok). Dolu kalırsa 8–10 sn'de bir hafif nabız tekrar [T]. Dolum %75'te düğme hafif parlar (Hades dilim mantığı: "yaklaşıyor" bilgisi).
- **Sistem:** `ui/ulti-place.ts`, `ui/ulti-art.ts`, `UIScene`, platform (haptics), Ayarlar.
- **Maliyet:** S · **Risk:** sürekli nabız rahatsız eder → tekrar aralığı uzun · **Öncelik:** P1
- **Ölçüm:** "dolu bekleme süresi" (doldu → basıldı arası medyan), run başına ulti sayısı, otomatik ulti ayarının açılma oranı.

### 6. Persona kimliği: imza silah + kural bükücü pasif + persona'ya bağlı terfi
- **Kanıt:** HoloCure: her karakterin kendine özel başlangıç silahı, üç yeteneği ve özel saldırısı var; bazı silahlar başka karakterle kullanılamaz [HC2][HC3]. Brotato: karakterler kuralı büker (Baby stat yerine silah yuvası alır, Captain seviye başına iki kat stat, Mutant çok daha az XP ister) ve karaktere göre başlangıç silah seti var [B3][B4]. Hades: nimetler yeni silah eklemez, oyuncunun mevcut saldırı/özel/büyü/atılma yuvalarını değiştirir [H2] (oyuncunun "aynı silah, bambaşka his" deneyimi).
- **Neden tuttu:** Karakter seçimi stat farkı değil oynayış farkı olur; terfi "yeni eşya" değil "benim silahım değişti" hissi verir (Cenk madde 2).
- **OF!İŞ uyarlaması:** Her personada (a) yalnız ona açık imza silah (mevcut başlangıç silahları buna en yakın; başkasının havuzuna girmesin), (b) bir kural bükücü pasif (ör. biri terfide 4 kart görür ama yenileyemez; biri az XP ister ama kartları zayıf) [T: örnekler Bedo'ya], (c) terfi havuzunda imza silahı/ultiyi *değiştiren* 3–4 "yuva kartı" (atış biçimi, alan, ulti dolum yolu). Günler/haftalar/boss dengesi için her persona bot ölçümünden geçer (`game:balance`).
- **Sistem:** `data/personas`, silah verisi, `progression.ts` (persona kartı `PERK_CHANCE` zaten var), `game:balance`.
- **Maliyet:** L (10 persona × içerik) · **Risk:** denge yükü; önce 4 ana persona · **Öncelik:** P2
- **Ölçüm:** persona başına kazanma oranı farkı (bot), persona seçim dağılımı, playtest "bu karakteri öbüründen ayıran ne?" sorusu.

### 7. Seçimin sonucunu görünür kılmak: ilişki, küçük hediye, iz
- **Kanıt:** Hades'te Nektar hediyesi ilişki sayacını ilerletir ve hemen oynanışta kullanılan bir "hatıra" (keepsake) verir; tutarlı hediye yeni olaylar açar [H9][H10]. Kasavin hedefi "oyunun oyuncuya dikkat ettiği anlar" olarak anlatıyor (reaktivite) ve ilişkilerin oynayışı biçimlendirmesini Pyre'dan taşıdıklarını söylüyor [H10][H11].
- **Neden tuttu:** Anlatı kararı somut bir oyun nesnesine döner; oyuncu "konuşma = ödül" öğrenir, metni atlamaz.
- **OF!İŞ uyarlaması:** (a) Mevcut diyalog seçiminde her yanıtın yanında küçük etki etiketi ("bugün: +mıknatıs") ya da bilinçli olarak "?" (gizli sonuç; ama sonuç gün içinde balonla açıklanır). (b) Murat Bey'e/iş arkadaşına sabah küçük ikram (dükkân parası) → ilişki seviyesi → o personanın verdiği bir "masa eşyası" (run'a takılan küçük pasif) [T: dükkânla çakışma Bedo]. (c) Gün sonu raporunda "Kararın sonucu" satırı: hangi seçim neyi değiştirdi. Murat Bey'in "abim" sesi ve dedikodu rolü bu sistemin doğal taşıyıcısı.
- **Sistem:** diyalog verisi, `Save`, gün sonu ekranı, dükkân; metin Narrative.
- **Maliyet:** M · **Risk:** hediye ekonomisi dükkânla yarışır; kopya riski: hediye/ilişki genel mekanik, ama "Nektar/hatıra" adları ve tanrı teması kullanılmaz · **Öncelik:** P2
- **Ölçüm:** diyalog atlama oranı (düşmeli), yanıt dağılımı (tek yanıta yığılma = etki dengesiz), gün sonu "kararın sonucu" satırına dokunma.

## 4. Yapmayalım

- **Her vuruşa hit-stop/sarsıntı:** sürüde ekran takılır, telefonda okunmaz [T, Kart 1]. Ağırlık sınıfı şart.
- **VS usulü sınırsız XP birikimi + tek tek overlay:** "10–20 seviye bir anda" ve "bitmeyen döngü" şikâyeti [V2][V4].
- **Sinerjiyi yalnız duraklatma menüsünde göstermek** (20MTD) [M2].
- **Sabit canlı boss:** güçlü build'de saniyede erir, oyuncu "boss zayıf" der [HT1].
- **Ofiste Hades usulü yoğun manuel dövüş (atılma, yakın dövüş komboları):** tek parmak + otomatik saldırı kimliğimize ters; ilham yalnız seçim ekranı, ilişki ve evre tasarımında [T].
- **Sınırsız/parasal yenileme:** kararı anlamsızlaştırır; gelir modeli Cenk'in kararı, varsayılan "oyunla kazanılan sınırlı hak".
- **Kopya riski:** tanrı/mitoloji çerçevesi, Nektar/hatıra adları, nimet ikon dili, HoloCure karakter isim/kostümleri kullanılmaz; bizde departman + ofis eşyası.

## 5. Açık sorular (Cenk)

1. Terfi kuyruğu: toplu ekran mı (öneri), yoksa saat başı "Performans Görüşmesi" mi, ya da ikisi ayardan?
2. Premium katman: uzun basınca açılan sayı paneli varsayılan kapalı mı, Ayarlar'da "ayrıntılı kartlar" mı?
3. Boss alt süre hedefi (ör. kısa mesaide en güçlü build bile ≥ X sn) Bedo ölçsün mü?
4. "Kilit" ve ek yenileme hakları Sicil/dükkândan mı gelsin? (Gelir modeliyle ilişkili.)
5. Telefon titreşimi (haptics) varsayılan açık mı?
6. Hediye/ilişki sistemi kapsamda mı, yoksa yalnız mevcut diyalog seçimine etki etiketi mi (daha ucuz)?

## 6. Devir

- **Game Designer (Bedo):** Kart 3 eğri ve kuyruk sayıları, Kart 4 boss can çarpanı/evre eşikleri/alt süre, Kart 6 pasif örnekleri, Kart 2 kilit hakları.
- **UX (Erhan):** Kart 2 kart düzeni (dikey, renk + şekil), uzun bas paneli; Kart 5 duyuru kanalları.
- **Artist (Hale):** Kart 1 silah başı kıvılcım şekilleri, departman rozetleri, Ortak Proje çerçevesi.
- **Narrative (Pınar):** ulti hazır balonları, Ortak Proje ikili satırları, diyalog etki etiketleri (taslak `approvals/`).
- **Engineer (İbrahim):** Kart 1 hasar sayısı birleştirme, haptics, toplu terfi ekranı.

## Kaynaklar

- [H1] Fextralife Hades Wiki, Boons: https://hades.wiki.fextralife.com/Boons · DBLTap, Hades Boon Rarity: https://www.dbltap.com/posts/hades-boon-rarity-guide-to-standard-and-special-boons-01ek30qqebzt
- [H2] Prima Games, Hades: Heroic, Legendary, Duo boons: https://primagames.com/gaming/hades-guide-legendary-heroic-duo-boons · PC Invasion, Hades boons basics: https://www.pcinvasion.com/hades-guide-olympian-god-boons-skills/2/
- [H3] Twinfinite, Hades duo boons list: https://twinfinite.net/guides/hades-duo-boons-list-how-work/ · Steam, Hades boon rarity tartışması: https://steamcommunity.com/app/1145360/discussions/0/3194739612553386561
- [H4] Thunderstore, Improved Boon Info UI (Hades II mod): https://thunderstore.io/c/hades-ii/p/SMarBe/Improved_Boon_Info_UI/v/1.2.0/
- [H5] Fextralife Hades Wiki, Mirror of Night: https://hades.wiki.fextralife.com/Mirror+of+Night
- [H6] Gamepressure, Theseus and Asterius: https://www.gamepressure.com/hades/theseus-and-asterius/zeebbe · GameSkinny: https://www.gameskinny.com/fppcw/how-to-beat-theseus-and-the-minotaur-in-hades
- [H7] N. Rowley, How Hades Creates a Responsive Underworld (UX analizi): https://medium.com/@Nat.Rowley/how-hades-creates-a-responsive-underworld-915715a7c2a
- [H8] Gamepressure, Hades Call: https://www.gamepressure.com/hades/call-how-does-it-work/z3ec5f · Prima, Call Aid: https://primagames.com/gaming/hades-guide-call-aid-super-god-gauge
- [H9] S. Parker, GDC 2021 Narrative Review (PDF): https://media.gdcvault.com/GDC+2021/Scott+Parker+GDC+Narrative+Review+2021.pdf
- [H10] Game Developer, How Supergiant weaves narrative rewards into Hades: https://gamedeveloper.com/design/how-supergiant-weaves-narrative-rewards-into-i-hades-i-cycle-of-perpetual-death
- [H11] GDC Podcast ep. 16, Greg Kasavin: https://gdconf.com/news/roguelikes-and-narrative-design-hades-creative-director-greg-kasavin-gdc-podcast-ep-16
- [V1] Cyberpost, Death HP (HP × seviye): https://cyberpost.co/how-much-health-does-death-have-in-vampire-survivors/ · VS Wiki: https://vampire-survivors.fandom.com/wiki/Debuff_resistance
- [V2] TV Tropes, Vampire Survivors: https://www.tvtropes.org/pmwiki/pmwiki.php/Videogame/VampireSurvivors
- [V3] Steam, VS kırmızı elmas/XP birikimi: https://steamcommunity.com/app/1794680/discussions/0/4650551739541818271
- [V4] Steam, VS bitmeyen seviye döngüsü: https://steamcommunity.com/app/1794680/discussions/0/3549427890066531343
- [V5] Steam, VS XP eğrisi tartışması: https://steamcommunity.com/app/1794680/discussions/0/3717188244455231479/?ctp=3
- [B1] Brotato Wiki, Experience: https://brotato.wiki.spellsandguns.com/Experience
- [B2] Bloxodes, Brotato upgrades (yenileme fiyatı): https://bloxodes.com/wiki/brotato/upgrades
- [B3] Bloxodes, Brotato characters: https://bloxodes.com/wiki/brotato/characters
- [B4] Epic Games Store, Brotato karakter rehberi: https://store.epicgames.com/news/our-brotato-guide-highlights-the-best-spuds-to-take-into-battle
- [HC1] HoloCure Wiki, Special Attack: https://holocure.wiki.gg/wiki/Special_Attack
- [HC2] HoloCure Wiki, Weapon: https://holocure.wiki.gg/wiki/Weapon · Gamezebo, characters: https://www.gamezebo.com/walkthroughs/holocure-characters/
- [HC3] HoloCure Wiki, Devil Assault Rifle (karaktere özel silah): https://holocure.wiki.gg/wiki/Devil_Assault_Rifle
- [M2] 20MTD Wiki, Synergies: https://20-minutes-till-dawn.fandom.com/wiki/Synergies · Screen Rant: https://screenrant.com/20-minutes-till-dawn-synergies-upgrade-combos-guide/
- [M3] 20MTD Wiki, Upgrades (boss dondurma 0,3 sn): https://20-minutes-till-dawn.fandom.com/wiki/Upgrades
- [HT1] Steam, Halls of Torment ilk boss: https://steamcommunity.com/app/2218750/discussions/0/4344355442320728556 · [HT1b] Steam, kasa boss'u: https://steamcommunity.com/app/2218750/discussions/0/7015010673774196135
- [HT2] Pocket Gamer, Halls of Torment builds: https://www.pocketgamer.com/halls-of-torment/builds/ · PC Invasion yama notu: https://www.pcinvasion.com/?p=374105
- [R1] Risk of Rain 2 Wiki, Difficulty: https://riskofrain2.wiki.gg/wiki/Difficulty
- [R2] Risk of Rain 2 Wiki, Stone Titan: https://riskofrain2.wiki.gg/wiki/Stone_Titan
- [R3] Risk of Rain 2 Wiki, Shrine of the Mountain: https://riskofrain2.wiki.gg/wiki/Shrine_of_the_Mountain
- [F1] Game Developer, Vlambeer co-founder on action games (Art of Screenshake): https://gamedeveloper.com/design/vlambeer-co-founder-shares-advice-on-building-better-action-games
- [F2] DK Liao, Art of Screenshake yeniden yapımı, efekt dökümü: https://dkliao.itch.io/the-art-of-screenshake-recreation/devlog/451576/quick-breakdown-of-all-the-effects
- [F3] Game Developer, Sébastien Bénard breaks down Dead Cells design: https://gamedeveloper.com/design/sebastien-benard-breaks-down-the-fine-details-of-i-dead-cells-i-design
