---
title: Vampire Survivors (PC + mobil) ile Mülakat Günü karşılaştırması — loot ekonomisi, UX, tekrar oynanma
owner: research-analyst
status: draft
updated: 2026-12-18
---

# VS (PC + mobil) ve Mülakat Günü: eksen eksen karşılaştırma

Cenk'in isteği (2026-12-18): VS'yi PC ve mobilde derinlemesine incele, Survivor ile madde madde kıyasla, yükseltme öner.
Özellikle şu üç soru var: kırılabilir eşyalar nasıl düşürüyor, her düşman loot bırakıyor mu, özel eşya düşüyor mu?

**Tekrar edilmeyen yerler:** silah ve nişan konusu [2026-12-17-survivor-mechanics-gap.md](2026-12-17-survivor-mechanics-gap.md) (A–G) ve
[2026-12-18-survivor-weapon-roles.md](2026-12-18-survivor-weapon-roles.md) belgelerinde. VS meta fiyatları, aşamalar, Mad Forest tablosu ve
Reaper [2026-12-17-survivor-meta.md](2026-12-17-survivor-meta.md) belgesinde. Planlananlar [survivor-mode.md](../survivor-mode.md) §5, §7–9'da.
Bu belge yalnız yeni bulguları ve kıyası içerir. Rakibin adı, karakteri ve sanatı kullanılmaz; yalnız mekanik uyarlanır.
**[T]** tahmin, **[D]** doğrulanamadı demektir.

Oyun durumu `game/src/data/` (loot.json, modes.json, survivor.json, envelope.json, offer.json, goals.json, balance.json `drop`, gold.json) ve
`systems/pickups.ts`, `gem-drop.ts`, `bullion.ts` okunarak çıkarıldı (2026-12-18).

---

## Cenk'in üç sorusuna kısa cevap

| Soru | VS | Bizde (Mülakat) |
| --- | --- | --- |
| Kırılabilir nasıl düşürür? | Ekranın hemen dışında sürekli doğar (Mad Forest'ta en çok 10). Her kırılış **tek** eşya verir. Tablo ağırlıklı: altın para 50, kese 10, tavuk 12. Güçlü eşyalar nadirdir ve **oyuncu seviyesine kilitlidir**: Orologion sv 4, Rosary sv 8, Vacuum sv 12 [1][2]. | Harita bloklarında sabit nokta (p 0,3), 90 sn'de yeniden doğar. Tablo: simit %40, Ortak Klasör, Tümünü Sil, Sistem Bakımda %20'şer. **Her kırılış büyük ödül**: ₺ ya da "boş" küçük ödül yok, seviye kilidi yok. |
| Her düşman loot bırakır mı? | Her düşmanın bir XP değeri var. Eşya yalnız kırılabilirden çıkar, sandık bosstan [2][3][4]. Sıradan düşmanın eşya bıraktığına dair kayıt bulamadım; wiki'nin eşya kaynak listesinden çıkarım **[D]**. Yerde 400 gem'i aşan XP tek kırmızı gem'de birikir [5]. | Gem şansla düşer (xp 1 için ~%78); düşmeyen puan kasada birikir ve ara sıra altın büyük gem olur. Toplam puan korunur. 300 gem'den fazlası kasaya gider. **Sıradan düşman eşya da bırakır**: çay %0,7, simit %0,3, Ortak Klasör %0,3, gram altın %0,12. |
| Özel eşya düşer mi? | Evet, dört yoldan: (a) kırılabilirden nadir eşya, (b) bosstan sandık, (c) haritada **sabit yerde** pasif ya da kilit nesnesi (tabutu bir düşman halkası korur), (d) koşula bağlı özel düşüş (örneğin belirli bir eşyadan sonra Golden Egg) [2][6][7]. | (a) var, (b) zarf var, (c) **yok** (§5'te "gizli öğe" planda ama mekaniği yazılmadı), (d) yok. |

**Ana fark:** VS ödülü katmanlar. Sık gelen ödül küçüktür (para, XP), büyük ödül nadirdir ve geç açılır. Bizde her kırılış büyük ödül veriyor, sıradan düşman da eşya düşürüyor. Bu yüzden "nadir eşya" anı sulanıyor **[T]**.

---

## 1. Loot ekonomisi

### 1a. XP gem'i, birleşme, tavan

**VS'de nasıl.** Renk değere göre: mavi ≤ 2, yeşil ≤ 9, üstü kırmızı [5]. Yerde 400 gem'den fazlası olunca yenisi düşmez,
fazla XP "tek bir kırmızı gem'de birikir" [5]. Çekim alanı pasif ve PowerUp ile büyür, toplu çekim ise nadir bir eşyadır (Vacuum) [2].

**Bizde durum: var (farklı).** Renk kademesi var (mavi/yeşil/altın). Düşme şansı ve kasa sistemi var: puan korunur, ekranda %30 daha az gem
olur (Cenk 2026-12-13). 300 tavanı var. Ortak Klasör, Vacuum'un karşılığı.

**Öneri.** Korunsun. Tek fark var: VS'de taşan XP **görünür** bir kırmızı gem'e dolar, bizde tavanı aşan gem sessizce kasaya gidiyor.
Kasanın büyük gem'i oyuncunun yakınında çıksın (görülsün). Boyutu küçük (S), etkisi düşük; ilk 10'a girmedi.

### 1b. Kırılabilir ışık kaynakları ve zemin eşyaları

**VS'de nasıl.** Saniyede bir doğma denemesi yapılır. Şans = sahne tabanı × Şans (Luck) statı (Mad Forest'ta %10 taban, %50 tavan, en çok 10 nesne) [1].
Kırılabilirler oyuncunun etrafında, "hemen ekran dışında" doğar [1]. Ağırlıklı tablo [1][2]:
para 50 · kese 10 · tavuk 12 · Orologion 2 (sv 4+) · zengin kese 1 (sv 5+) · Rosary 1 (sv 8+) · Vacuum 2 (sv 12+) · yonca 1.
Şans statı nadir eşya payını büyütür: "Gold Coin ve Coin Bag dışındaki" eşyaların şansını artırır [1]. 20 ışık kaynağı kırmak bir silah açar [1].
Geliştiricinin ilk SSS'si de şansın "mangallardan iyi eşya" çıkarma şansını artırdığını söylüyor [8].

**Bizde durum: kısmen.** Kırılabilirler (Su Sebili, Yazıcı, Arşiv Kolisi) ve dört eşya var (loot.json `iv`). Kırılabilir sabit blok noktasında duruyor
(oyuncunun etrafında doğmuyor), 90 sn sonra yeniden doğuyor. Tabloda küçük ödül, seviye kilidi ve şans statı yok.

**Öneri (P1).**
1. **Küçük ödül katmanı.** Tablonun ~%60'ı küçük ödül olsun: **bozuk ₺** (karne ₺'sine eklenen küçük tutar; adı Narrative'in) ve az miktarda puan. Simit ~%15 kalsın.
   Tümünü Sil, Ortak Klasör ve Sistem Bakımda toplam ~%10–15'e insin.
2. **Seviye ya da saat kilidi.** Güçlü eşyalar 11:00 ya da terfi 4'ten önce düşmesin (VS sv 4/8/12 deseni). İlk dakikalar sakin, öğle sonrası
   "ekranı temizle" anları gelir. Tempo kararıyla uyumlu (adrenalin, sindirme payı).
3. **Sıklık.** Ekranda çoğu an 0–1 kırılabilir var (p 0,3). Küçük ödül gelince sıklık artabilir. Hedef: dakikada ~2–3 kırılış **[T]**, Game Designer ölçer.
4. **Başarım kancası.** "Bir run'da 20 ofis eşyası kır" başarımı bir şey açsın (VS'de 20 ışık bir silah açıyor). `goals.json survivor` içine S boyutunda bir satır.

Ölçüm: run başına kırılış sayısı, kırılışın ödül dağılımı (bot logu), "Tümünü Sil" kullanım saati.

### 1c. Sıradan düşmandan düşüş

**VS'de nasıl.** Sıradan düşman XP bırakır. Eşya kaynağı olarak wiki kırılabilirleri ve "bazı düşmanları" sayar; sandık "bosstan, ışık kaynağından değil" [2][4].
Steam yorum özetinde açılışın "yavaş" olduğu şikâyeti ilk sırada [9]. Ödül kıtlığı hem gerilim hem grind yaratıyor.

**Bizde durum: var (VS'den cömert).** Her sıradan ölümde çay, simit ve Ortak Klasör zarı atılıyor (`pickups.ts` DROP). Toplam ~%1,3, artı gram altın.

**Öneri (P2).** Survivor'da sıradan düşman **yalnız puan ve gram altın** bıraksın. Çay, simit ve Ortak Klasör kırılabilirlere ve elite taşınsın.
Böylece "eşya = ofis eşyasını kır" kuralı öğrenilir ve tek bir yerden okunur. Çay Murat Bey'de kalır (özgün katman).
Hikâye modu bugünkü gibi kalır (`swap` mantığıyla aynı mod profili). Risk: ilk dakikalarda iyileşme azalır. Ölüm saati medyanıyla ölçülür (`ivDeathMed`).

### 1d. Zarf (sandık) ve evrim

**VS'de nasıl.** Sandık bosstan düşer ve oyuncuya çekilmez, yürüyüp almak gerekir [4]. 1, 3 ya da 5 öğe çıkar; şans yalnız kaliteyi
etkiler [4]. Evrimli sandık genelde 10:00 sonrası gelir. Sandık **altın da verir**: 1 öğede 100–200, 3'te 300–600, 5'te 500–1.000 [4].
Ses katmanlıdır: önce "hazine bulundu" jingle'ı, sonra öğe sayısına göre A/B/C jingle'ı [4]. Her şey dolunca öğeler para kesesine döner [4].
Galante'nin kumar uygulaması geçmişinin "yalnız sandık açılışlarını" etkilediği aktarılıyor [10][11]. 2022'de bir App Store yorumcusu, sandıktan
sonra hareketin takıldığını yazmış [12].

**Bizde durum: kısmen.** Zarf 12:00 sonrası elit ve bosstan geliyor, 3'lü şans ve "GELEN EVRAK" kaşe anı var (envelope.json). Zarfla ₺ gelmiyor.
Ses kademesi ve "her şey doluysa" yedeği belirsiz **[D]**. Zarf ek ekran açmıyor; bu, VS mobilin takılma şikâyetine karşı bir avantaj.

**Öneri (P1).**
1. **Zarfta ₺.** 1'li zarf küçük, 3'lü büyük tutar versin. Karnede "zarflardan" diye ayrı satır olsun. Run'ın ₺ hedefi (orta oyuncu ~₺100) korunur; pay oradan kesilir.
2. **İki kademeli ses.** Önce "evrak geldi", sonra 1'li ya da 3'lü için ayrı vuruş (Audio). 3'lü daha uzun ve daha parlak olsun. Bunu kumar hissi değil, kaşe/onay ritmi diye tasarlayın.
3. **Dolu build yedeği.** Silah ve pasifler doluysa zarf ₺ ve simite dönsün; boş zarf açılmasın.

### 1e. Altın (₺) ve harcama

**VS'de nasıl.** Altın kırılabilir ve sandıktan gelir; sahne bitirme 500 altın verir (meta [2] belgesi). Run içi harcama da var: Merchant
run başına bir kez açılır, yumurta (kalıcı küçük stat) ve run'lık silah satar [13]. Arcana'lardan biri altını cana çevirir [14].

**Bizde durum: kısmen.** ₺ karne ödemesinden gelir. Gram altın şansla düşer (`gold.json`; `goldOn` yalnız `day` kuralında açık, Survivor'da da açık
görünüyor, Engineer teyit etsin). Teklif Paketi meta harcamanın yeri. Run içinde harcama yok (Murat Bey çayı bedava).

**Öneri (P3).** Run içi dükkân şimdilik yapılmasın: kart temposu (T39/T40) ve "ek ekran yok" ilkesiyle çatışıyor. İleride bir mekân kuralı olabilir;
örneğin Yemekhane'de kasada ₺ ile simit alınır.

---

## 2. Düşman dalgaları ve özel olaylar

**VS'de nasıl.** Sahne olayları sabit saniyelerde tetiklenir, bu yüzden öğrenilebilir [3]. Örnekler: yarasa sürüsü, çiçek duvarı halkası, hayalet sürüsü [6].
Tavan: 300 canlı düşmanda periyodik doğuş durur, olay ve boss 500'e kadar doğar [3]. Boss kaybolmaz, ekrana geri ışınlanır [3].
Bazı sahnelerde basınç plakası tuzakları "kaçınılmaz rastgele olay" tetikler [3].

**Bizde durum: var.** İmza olaylar, süpürme, kuşatma, nefes satırları ve tavan 220/260 var (survivor.json, survivor-mode §2.3).

**Öneri.** Yeni olay türü eklemeye gerek yok. Tek fark: VS olayları **şansa bağlı tekrar** da edebiliyor (örneğin %80 şansla) [6]. Bunu Aday Beyan
Formu'nun üst kademelerinde "imza olay tekrarı" maddesi olarak kullanmak ucuz bir varyasyon olur (P3, Game Designer).

---

## 3. Haritalar ve mekânlar

**VS'de nasıl.** Haritada **sabit yerde** pasifler durur (başlangıçtan belli yönde ve mesafede), gizli halkalar ancak bir relic'le görünür [6].
Tabutu açmak için etrafında beliren düşman halkası temizlenir, sonra karakter açılır [7]. Kırılabilir doğma kuralı sahneye göre değişir:
kimi sahnede sabit noktalar, kimide en çok 25 nesne [1].

**Bizde durum: kısmen (planda).** 8 mekân, her birinde "gizli öğe → sistem açar" planlandı (§5). Ancak öğenin nasıl bulunduğu ve korunduğu tanımlı değil.

**Öneri (P1, planda + ek).**
1. **Kilitli dolap olayı.** Her mekânın gizli öğesi kilitli bir dolapta olsun (ad Narrative'in). Yaklaşınca küçük bir kuşatma halkası doğar,
   temizlenince dolap açılır. Mevcut kuşatma formasyonu kullanılır. Yer tohumdan değil **sabittir** ve tekrar oynayınca öğrenilir.
2. **Sabit pasif noktası.** Açık Ofis'te bir ya da iki sabit noktada pasif kademe eşyası dursun (örneğin "unutulmuş zimmet"). Keşfe yürüme sebebi olur.
3. **Mekâna özgü kırılabilir.** Arşiv Kolisi zaten var. Her mekâna bir kırılabilir ve kendi tablosu (Yemekhane'de simit ağırlığı ×2, §5 kuralıyla uyumlu).

Ölçüm: gizli öğeyi bulan run oranı (hedef: ilk 5 run'da %30+ **[T]**), dolap halkasında ölüm payı.

---

## 4. Meta ilerleme: PowerUp, Arcana, sırlar, açılım zinciri

**VS'de nasıl.** PowerUp formülü, iade ve aç/kapa meta belgesinde [2]. Arcana run başına en çok 3 tanedir: biri başta seçilir, diğerleri 11:00 ve 21:00'deki
özel boss'un sandığından gelir. Kuralı değiştirirler; örneğin gem'ler patlayan mermiye döner ya da altın can yeniler [14].
Açılım zinciri: relic bir menüyü açar, karakter seviye 50'ye ya da 31:00'e ulaşınca yeni Arcana açılır [14]. Yorum özetinde kötü yanlar: evrim ve sırların
"wiki olmadan zor öğrenilmesi", açılışın yavaş olması ve kilitlerin başarıma bağlanması [9].

**Bizde durum: var / planda.** Teklif Paketi (VS formülü, iade) **var**. İlk 20 başarım **var**. Gizli tarif ve karnede ipucu **var**
(envelope `hidden`). "Kurumsal Değerler" (Arcana) planda (P3).

**Öneri.**
- Arcana P3'te kalsın. Geldiğinde VS gibi **boss zarfından** gelsin ama tek bir tane olsun (yalın).
- "Wiki'siz öğrenilmez" şikâyetine cevabımız zaten var: tarif ipucu karnede. Bunu bir **"?" koleksiyon ızgarasıyla** görünür kılın (meta K4; S).

---

## 5. Run sonu ekranı

**VS'de nasıl.** Run sonunda silah başına hasar dökümü gösteriliyor; oyuncular buna bakarak hangi silahın iş gördüğünü konuşuyor [15][16].
Pause ekranında hasar dökümü bulunmadığı söyleniyor [16] **[D: düzen doğrulanmadı]**.

**Bizde durum: var.** Karne `iv`: en verimli 3 kalem, hasar payı, çıkış sebebi (modes.json `karneRules`). Mülakat Değerlendirme Formu,
Tekrar başvur ve Paylaş planda (§9.5).

**Öneri.** "Zarflardan ₺" ve "kırılan eşya" satırları eklensin (1b ve 1d ile birlikte). Ayrı iş değil.

---

## 6. Zorluk modları

**VS'de nasıl.** Hyper, Hurry, Inverse ve Curse meta belgesinde [2]. Kolaylık şikâyeti yorumlarda geçiyor: açılımlar bitince "meydan okuma azalıyor" [9].

**Bizde durum: planda.** Aday Beyan Formu K1–K10 (§8). K2 "Masa Başında Öğle" çay/simit düşüşünü yarıya indiriyor. 1c uygulanırsa K2'nin etkisi
kırılabilir tablosuna bağlansın.

**Öneri.** Yeni bir şey gerekmez. 1b/1c sonrasında K2'nin tanımı güncellenmeli (Game Designer).

---

## 7. Mobile özgü UX

**VS'de nasıl.**
- **Gelir modeli:** ücretsiz, reklam isteğe bağlı. Poncle'ın sözü: oyunu "asla bölmeyecek şekilde" tasarlandı [17]. Reklam "izle" düğmeleriyle oyuncunun kontrolünde [17][18].
  Ödüller: uzun run'da ikinci can, ölünce daha fazla altın [18]. DLC ayrıca satılıyor (App Store'da £0,89–2,99) [12]. Poncle mobil sürümü kendisi yaptı, çünkü
  "yağmacı olmayan" bir mobil ortak bulamadı [19].
- **Kontrol:** dokunmatik çubuk, iki çubuk tipi, 4 yönlendirme seçeneği (dikey varsayılan) [20]. App Store 4,7 puan (733 oy) [12]. Şikâyetler:
  "nişan almak için düşmana yürümen" gerekiyor (2024), dokunmatik zor ve sandıktan sonra hareket takılıyor (2022) [12]. PocketGamer
  dokunmatiği "en tepkili değil" buluyor [21].
- **Performans:** kalabalıkta kare hızı düşüyor [21]. Bir App Store yorumcusu 15–30 dk'da ısınma bildiriyor [22].
- **Kayıt:** bulut kaydı (Game Center / Google Play) 2023'te geldi ama yalnız genel ilerlemeyi saklıyor. **Run ortası kayıt yok**; uygulama kapanınca run ve
  altın gidiyor (oyuncu şikâyeti) [22][23].
- **Oturum:** 30 dk run mobilde uzun. Medyan oturum ~5–6 dk (meta belgesi §4).

**Bizde durum.**
- Tek parmak, dikey: **var**. Joystick tarafı ayarı ve otomatik ulti: **var**. Pil tasarrufu (30 fps): **var**.
- 10 dk run: **var**. Saat başı devam et: **planda** (§9.7, yalnız yerel). VS'nin en net mobil açığı tam burası.
- Yoğunluk ve FPS: **var** (F ölçüldü, tavan 220/260).
- Reklam ve gelir: **yok**, karar Cenk'te.
- Nişan: yön silahları hareket yönüne bağlı (aim `skill`). VS'deki "düşmana yürü" şikâyeti bizde de doğabilir **[T]**.

**Öneri.**
- **Devam et (P1, planda).** Önceliği yükseltin. VS'nin mobil şikâyetini doğrudan karşılıyor ve metro senaryomuzla örtüşüyor.
- **Yön göstergesi (P2, S).** Yön silahı taşıyan karakterin ayağında son hareket yönünü gösteren ince bir ok olsun. Oyuncu silahın nereye
  ateşleyeceğini görür (UX, Lodos Erhan).
- **Gelir notu (karar Cenk'te).** Reklam olacaksa VS deseni örnek alınmalı: yalnız oyuncunun bastığı düğme, karnede "₺'yi ikiye katla"
  ya da run başına tek dirilme; run ortasında reklam yok. Mizah ve marka kuralları reklam ağı içeriğini de bağlar.

---

## 8. PC'ye özgü UX

**VS'de nasıl.** Ayarlarda hasar sayıları, yanıp sönen efektler, kan ve silah ekran sarsıntısı ayrı ayrı açılıp kapanıyor; ayrıca klasik ya da
alternatif ses paketi seçilebiliyor [20]. Pause tuşu doğrudan ayarlara gidiyor [20]. Kanepe co-op var (1–4) [12]. Steam yorum özetinde olumlu yanlar
zayıf donanımda ve Steam Deck'te iyi çalışması; olumsuz yanlar **görsel kalabalık** (25 anma) ve co-op hataları (23 anma) [9].
Oyuncu sesi: bir saydamlık ayarı "çok, çok gerekli" deniyor [24].

**Bizde durum: kısmen.** Ekran sarsıntısı, büyük yazı, tam ekran, titreşim, tuş ipuçları ve kayıt yedeği var (title-settings.ts). Hasar sayısı,
yanıp sönme ve efekt saydamlığı ayarı yok.

**Öneri (P2, S).** Üç ayar eklensin: **Hasar sayıları** (aç/kapa), **Yanıp sönme azalt** (erişilebilirlik; ışığa duyarlı oyuncu için), **Efekt saydamlığı**
(%100 / %60 / %30). Kahraman her zaman efektlerin üstünde ve çerçeveli çizilsin. Co-op yapılmasın (bakınız Yapmayalım).

---

## 9. Ses ve juice

**VS'de nasıl.** Sandıkta iki aşamalı jingle var, öğe sayısına göre değişiyor [4]. Para sesinin perdesi bir güncellemede ayarlandı [25].
Geç oyunda efekt yağmuru keyif veriyor; PC Gamer bunu "DPS tekilliği" diye anlatıyor (meta [21]). Aynı yağmur yorumlarda kalabalık şikâyetine dönüşüyor [9].

**Bizde durum: kısmen.** Kaşe animasyonu, toplama sesi, altın gem parlaması var. Zarf kademesine özel ses yok **[D]**.

**Öneri.** 1d'deki iki kademeli zarf sesi. Ek olarak kırılabilir için kısa bir "kırılma + düşüş" sesi ve **arka arkaya toplanan puanın perdesinin yükselmesi**
(birleşen gem'ler için, S). Ses ayarı ve `?test` sessizliği korunur.

---

## 10. Tekrar oynanma kancaları

**VS'de nasıl.** Yorumlardaki en büyük olumlu tema bağımlılık yapan döngü (44 anma) ve içerik bolluğu [9]. Kancalar: başarım → açılım, gizli tarif, harita
sırları, tabut ile karakter açma, Arcana, mod düğmeleri [2][7][14]. Kötü yanlar: yavaş açılış (30 anma) ve sonradan gelen kolaylık [9].

**Bizde durum: var / planda.** İlk 20 başarım, gizli tarif, 8 mekân, Aday Beyan Formu ve Vaka kodu var ya da planda.

**Öneri.** İlk run'ın ilk 3 dakikasında **en az bir kırılabilir ve bir küçük ödül** garanti olsun (yavaş açılış şikâyetine karşı; S).
Kilitli dolap olayı (3) mekân başına bir "sır" verir. VS'nin sabit harita sırlarının karşılığı budur.

---

## Öncelikli öneriler (en çok 10)

| # | Öneri | Eksen | Efor | Etki | Durum | Sahip |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Kırılabilir tablosunu katmanlamak: ~%60 bozuk ₺ ve puan, simit ~%15, güçlü eşya ~%10–15 ve **11:00 / terfi 4 öncesi kilitli** | 1b | S | Yüksek | yeni | Game Designer (loot.json) |
| 2 | Saat başı **Devam et**: önceliği yükselt (VS mobilin en net açığı) | 7 | M | Yüksek | planda (§9.7) | Engineer |
| 3 | Zarfa ₺ eklemek (1'li < 3'lü), iki kademeli ses, dolu build'de ₺/simit yedeği | 1d, 9 | S | Yüksek | yeni | Game Designer + Engineer (Audio) |
| 4 | Mekân gizli öğesi = **kilitli dolap + kuşatma halkası**, sabit yer; Açık Ofis'te 1–2 sabit pasif noktası | 3, 10 | M | Yüksek | planda (§5 gizli öğe) + ek | Game Designer, Artist |
| 5 | Sıradan düşman yalnız puan ve gram altın bıraksın; çay, simit ve Ortak Klasör kırılabilir ve elitten gelsin (yalnız Survivor) | 1c | S | Orta | yeni | Game Designer |
| 6 | Erişilebilirlik ve PC ayarları: hasar sayıları, yanıp sönme azalt, efekt saydamlığı; kahraman hep üstte | 8 | S | Orta | yeni | UX + Engineer |
| 7 | İlk run garantisi: ilk 3 dakikada en az bir kırılabilir ve küçük ödül | 10 | S | Orta | yeni | Game Designer |
| 8 | "Bir run'da 20 ofis eşyası kır" başarımı bir açılım versin | 1b, 4 | S | Orta | yeni | Game Designer (goals.json) |
| 9 | Yön silahları için ayakta son hareket yönü oku (mobil nişan şikâyeti) | 7 | S | Orta | yeni | UX |
| 10 | Kasanın büyük gem'i görünür olsun ve oyuncunun yakınında çıksın; birleşen toplamada perde yükselsin | 1a, 9 | S | Düşük | yeni | Engineer |

Not: Aday Beyan Formu K2 tanımı 1/5 ile birlikte güncellenmeli. Kurumsal Değerler (Arcana) P3'te kalsın.

## Yapmayalım

- **Run içi dükkân (Merchant).** T39/T40 ve "ek ekran yok" ilkesiyle çatışıyor; ₺ zaten meta harcamada [13].
- **Co-op.** VS'de en çok anılan teknik şikâyetlerden biri (23 anma) [9]; tek parmak dikey tasarımımıza uymuyor.
- **Şans statını yeni bir sistem olarak eklemek.** Etkisi kırılabilir ve zarf oranlarına dağılıyor. Gerekirse ileride Teklif Paketi kalemi olabilir, şimdi değil.
- **Run ortasında zorunlu reklam.** Poncle bile bunu reddetti [17]; yorumlarda mobil türün en sık şikâyeti reklam (meta belgesi [40]).
- **Sırlar menüsü ve hile kodları.** Vaka kodu sosyal paylaşımla aynı işi görüyor; kod listesi ayrıca içerik yükü getirir.

## Açık sorular (Cenk)

1. Kırılabilirden **bozuk ₺** düşsün mü? Yoksa küçük ödül yalnız puan mı olsun (₺ yalnız karnede kalsın)?
2. Sıradan düşmanın eşya düşürmesi Survivor'da kalksın mı (öneri 5)? Hikâye'ye dokunulmaz.
3. Gelir modeli: VS gibi "ücretsiz + isteğe bağlı reklam düğmesi" mi, ücretli mi? (Reklam olursa ödülü: karnede ₺ ×2 ya da tek dirilme.)

## Devir

- **Game Designer (Bedo):** öneri 1, 3, 4, 5, 7, 8 ve K2 tanımı. Sayılar ve tablolar loot.json / goals.json / survivor-mode.md'de.
- **Engineer (İbrahim):** 2 (Devam et), 3 (zarf ₺ ve ses), 10; `goldOn`'un Survivor'da açık olduğunu teyit.
- **UX (Lodos Erhan):** 6 ve 9.
- **Narrative (Pınar):** bozuk ₺ adı, kilitli dolap adı ve sözleri, başarım metni (taslak `approvals/`'a).

---

## Kaynaklar (2026-12-18'de okundu)

1. VS Wiki, Light source (doğma, tavan, düşüş tablosu, Şans, 20 kırılış açılımı): https://vampire.survivors.wiki/w/Light_source
2. VS Wiki, Pickups (eşya listesi, ağırlık ve seviye kilidi, düşman düşüşleri): https://vampire.survivors.wiki/w/Pickups
3. VS Wiki, Enemies (XP, doğuş tavanı 300/500, boss ışınlanması, olaylar): https://vampire.survivors.wiki/w/Enemies
4. VS Wiki, Treasure Chest (boss kaynağı, 1/3/5, altın, jingle, dolu build): https://vampire.survivors.wiki/w/Treasure_Chest
5. VS Wiki, Experience Gem (renk eşikleri, 400 tavanı, kırmızı gem): https://vampire.survivors.wiki/w/Experience_Gem
6. VS Wiki, Mad Forest (sabit eşyalar, tabut, olay saatleri, sandıklı bosslar): https://vampire.survivors.wiki/w/Mad_Forest
7. VS Wiki, Coffin (düşman halkası, karakter açma): https://vampire.survivors.wiki/w/Coffin
8. Steam, geliştirici SSS (2021, mangal ve şans notu): https://steamcommunity.com/app/1794680/discussions/0/3201493834358639726
9. Vaporlens, VS Steam yorum özeti (üçüncü taraf; %93 olumlu, tema anma sayıları): https://vaporlens.app/app/1794680/vampire_survivors
10. Game Developer, Galante röportajı aktarımı (sandık açılışı): https://gamedeveloper.com/design/vampire-survivors-development-sounds-like-an-open-source-fueled-fever-dream
11. Wikipedia, Vampire Survivors (kumar geçmişi ve sandık animasyonu): https://en.wikipedia.org/wiki/Vampire_Survivors
12. App Store (GB), VS (4,7 / 733 oy, DLC fiyatları, kullanıcı yorumları): https://apps.apple.com/gb/app/id6444525702
13. VS Wiki, Merchant: https://vampire.survivors.wiki/w/Merchant
14. VS Wiki, Arcanas: https://vampire.survivors.wiki/w/Arcanas
15. Steam, silah hasar istatistiği tartışması: https://steamcommunity.com/app/1794680/discussions/0/3436829654718934026
16. Straight Dope forumu, VS oyuncu dizisi (run sonu hasar, pause ekranı): https://boards.straightdope.com/t/vampire-survivors-fun-indie-rogue-lite-game-with-72-000-overwhelmingly-positive-reviews-on-steam-costs-3/962791?page=16
17. PocketGamer.biz, poncle mobil para kazanma yaklaşımı: http://www.pocketgamer.biz/vampire-survivors-developer-takes-new-approach-to-monetisation/
18. Kotaku, VS mobil ücretsiz (reklam ödülleri): https://kotaku.com/vampire-survivors-free-iphone-steam-mobile-smartphone-1849955308
19. PC Gamer, "yağmacı olmayan" mobil ortak: https://www.pcgamer.com/vampire-survivors-studio-says-it-couldnt-find-a-non-predatory-mobile-developer-so-it-did-the-job-itself
20. VS Wiki, Options (hasar sayıları, yanıp sönme, kan, sarsıntı, çubuk, yönlendirme, ses paketi): https://vampire.survivors.wiki/w/Options
21. PocketGamer, VS mobil incelemesi (dokunmatik, kare hızı): https://www.pocketgamer.com/vampire-survivors/review
22. App Store yorumları (ısınma, run kaybı; arama özeti): https://apps.apple.com/au/app/id6444525702 · https://apps.apple.com/sg/app/id6444525702
23. TouchArcade, bulut kaydı güncellemesi (2023): https://toucharcade.com/2023/03/06/vampire-survivors-mobile-cloud-saves-icloud-google-play-android-download-push-notifications-update/ · AppGamer, run kaydı: https://www.appgamer.com/vampire-survivors/how-can-you-save-your-run-progress-to-start-again-later
24. Steam, görsel kalabalık ve saydamlık isteği: https://steamcommunity.com/app/1794680/discussions/0/4631482569784862180
25. VS Wiki, Gold Coin (para sesi perdesi güncellemesi): https://vampire.survivors.wiki/w/Gold_Coin

Not: 22 ve 23 numaralı kaynaklar arama özetinden alındı, sayfa tam okunmadı **[D]**. TouchArcade'in mobil inceleme sayfası 403 verdi. Google Play yorum
sayfası okunmadı; mobil oyuncu sesi App Store ve PocketGamer'dan geliyor.
