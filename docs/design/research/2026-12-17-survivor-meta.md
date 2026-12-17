---
title: Survivor modu — zorluk, meta ilerleme ve tekrar oynatma (VS ve türdeşleri)
owner: research-analyst
status: draft
updated: 2026-12-17
---

# Survivor modu: zorluk, meta ilerleme ve tekrar oynatma

Hazırlayan: Ar-Ge (Kurumsal Hüseyin). İsteyen: CEO, Cenk'in iki sorusu için:
"Survivor modunu VS gibi zorlu ve sürükleyici nasıl yaparız, insanlar gelip tekrar oynasın diye" ve
"VS'de süre yok mu, gidebildiğin kadar mı gidiyorsun? Ölünce build kasıyorsun, satın alıyorsun filan...?"
Sonradan eklenen iki soru: "VS'de son boss'u yenebiliyor musun?" (§3) ve "düşmanların gelişi davranışı run, build vs ye
benzetelim" (§2, VS'nin kendisi).
Bu raporu Game Designer (Bedo) tasarım belgesine çevirecek.

Kurallar: köşeli numara kaynağı gösterir (liste sonda, hepsi 2026-12-17'de okundu). **[T]** tahmindir. **[D]** doğrulanmadı
demektir: kaynak tek, eski ya da çelişkili. Önceki raporlarda olanı tekrar etmiyorum, onlara atıf veriyorum:
`2026-12-04-hades-vs-lessons.md` (Pact, VS modları, Adventures, mobil indirme), `2026-12-01-waves-and-modes.md` (endless
kanıtı, Fazla Mesai, Survivor.io), `2026-12-12-xp-and-level-pacing.md` (XP eğrileri, Brotato drop, evrim temposu),
`2026-12-01-office-humor-landscape.md` (rakip haritası). Oyun ve marka adları yalnız bu raporda geçer, oyuna girmez. Sayı
önerisi vermiyorum. Bizdeki sayılar `balance.json`'dan aynen alındı, tasarım kararı Bedo'nun.

## OF!İŞ için 8 çıkarım

1. **VS'de süre var ve süre bitiş çizgisidir.** Sahne 30:00'da (bazı sahnelerde 15 ya da 20 dk) biter. O anda Ölüm gelir,
   ekrandaki her şeyi siler ve tek vuruşta öldürür. Her dakika bir tane daha gelir. Bu kaçınılmaz son bir kayıp sayılmaz,
   sahneyi bitirmenin töreni gibi işler: oyuncu 500 altın alır, ardından bir sonraki açılım gelir [1][2]. Sonsuz oyun ayrı
   bir düğmedir (Endless), sahneyi bitirmekle açılır [2]. Bizdeki karşılığı: 18:00 bitiş çizgisi olarak kalır. "Gidebildiğin
   kadar git" isteyen oyuncuya Fazla Mesai zaten var.
2. **"Ölünce build kasma" var ama sınırlı.** VS'de run içi build ölünce sıfırlanır. Kalan tek şey altındır, altın da
   PowerUp'a gider. PowerUp'ların hepsi küçük yüzdelerdir (Might rütbe başına +%5, en çok +%25) ve fiyatı her alımda artar.
   Bütün PowerUp'lar bir kez tıkla tam iade edilir, en üst rütbedeki PowerUp kapatılabilir [3]. Ders: kalıcı güç az olmalı,
   fiyatı tırmanmalı, geri alınabilir olmalı. Böylece grind bir zorunluluk olmaktan çıkar, oyuncunun kendi seçtiği bir
   yardım olur.
3. **Asıl tekrar oynatma motoru güç değil, açılımdır.** VS'nin ana oyununda 243 başarım var, her biri bir karakter, silah,
   sahne ya da mod açar. Koleksiyon dolmak için bekler (ör. Banish için 60 koleksiyon girdisi gerekiyor, oyuncuların ~%29'u
   bunu açmış) [4]. Brotato'da her karakteri her Danger kademesinde kazanmak ayrı bir hedeftir [5][6]. Bizdeki karşılığı:
   "bu run'da ne açılacak" sorusunun her run sonunda bir cevabı olsun.
4. **Zorluk merdiveni = opt-in düğmeler + ödül.** VS'de Hyper (+%50 altın), Inverse (+%200 altın, düşman canı +%200),
   Curse PowerUp'ı ve Arcana var [2][3]. Brotato'da Danger 0–5 var, her kademe bir öncekini kazanınca açılır [6][7]. Hades'te
   Heat var, ödülü silah başına ve Heat başına bir kez verilir [8]. 20MTD'de Darkness 0–15 var [9]. Bizdeki karşılığı: Mesai
   Sözleşmesi tasarımı (`2026-12-09-mesai-sozlesmesi.md`) Survivor'a merdiven olarak bağlansın. Ödül gücü artırmasın; açılım
   ya da prim çarpanı versin.
5. **Run dakikası el yazısı bir senaryodur, tek bir eğri değil.** VS Mad Forest'ta 30 dakikanın her biri ayrı bir satırdır:
   düşman tipi, en az sayı (15'ten 300'e) ve doğma aralığı (1 sn'den 0,1 sn'ye) dakikadan dakikaya değişir. Ayrıca belli
   saniyelerde sürü olayları gelir ve 30 dakikada 17 sandıklı boss çıkar [10]. Bizde dalga büyüklüğü tek bir formülle
   büyüyor (`waveSize`), grup biçimi de tipten geliyor (`waves.form`). Tasarım belgesi için soru: günün 9 saatine bir
   "saat senaryosu" tablosu mu gelsin? (§2.5)
6. **Cenk'in "grup grup, belli yerlerden" isteği VS'nin temel akışına değil, VS'nin olaylarına uyuyor.** VS'de sıradan
   doğuş dağınıktır: ekranın hemen dışında, dört yönden gelir [10][11]. Gruplu, yönlü ve öngörülebilir olan kısım map
   event'lerdir: yarasa sürüsü ekranı tek yönden düz çizgi hâlinde süpürür, çiçek duvarı oyuncunun etrafında halka kurar.
   Bunlar her seferinde aynı saniyede gelir [11]. Bizim kapı + grup sistemimiz (`waves.ts`) bu "olay" katmanına zaten
   yakın. Bizde eksik olan, olayın dakikaya yazılmış imza anı olması.
7. **Mobilde 15 dk varsayılan için fazla, isteğe bağlı mod olarak uygun.** Mobil oyunlarda medyan oturum 5–6 dk, en iyi
   çeyrekte 8–9 dk [12]. 20MTD mobilde 10 dk Quickplay sunuyor ve mağazada kendini "10–20 dk" diye anlatıyor [9]. VS
   oyuncuları 30 dk'yı yorucu bulup Hurry'ye (15 dk) geçiyor [13]. Bizim ~5–6 dk'lık mesai günümüz tam bu banttadır.
   15 dk olacaksa ancak Fazla Mesai ya da "haftayı tek oturumda" gibi seçmeli bir yol olsun, run ortası kayıtla birlikte
   (DRG:S bunu sonradan ekledi, bkz. `2026-12-01-waves-and-modes.md` [15]).
8. **Grind şikâyeti türün en sık eleştirisi, meta güç de oyunu kolaylaştırıyor.** HoT'ta sabit 30 dk run, görev angaryası
   ve "etkisiz meta" eleştirisi var [14]. DRG:S için "insanı yoran grind" yorumu yapılmış [15]. VS'de oyuncular "Charm ve
   Curse kapalıyken çok kolay, hep kazanıyorum" diyor ve gücü kendileri kapatıyor [16]. Ders: meta güç tavanı düşük olsun,
   zorluk merdiveni meta gücü dengelesin (VS'de Curse zaten bir PowerUp olarak satılıyor [3]).

## 1. Oyun oyun döküm

### 1.1 Vampire Survivors (VS)

| Başlık | Kanıt |
| --- | --- |
| **Run yapısı** | Sahne 30:00, bazı sahneler 15:00 ya da 20:00 [1][2]. Bitiş zamanında Ölüm (Reaper) gelir, ayrıntısı §3'te. Endless açıkken Ölüm gelmez. Dalgalar "döngü" olarak baştan başlar, ilk döngü sahneyi bitirilmiş sayar. Her döngüde düşman canı tabanın +%100'ü kadar artar, doğuş sıklığı ve sayısı +%50, düşman hasarı +%25 olur, oyuncunun hasar tavanı da 1 düşer [2]. Endless'ı Seventh Trumpet relic'i açar [2]. |
| **Meta ilerleme** | Ölünce run içi build gider, altın kalır. Sahne bitirmek 500 altın verir, kullanılmamış her dirilme +100 [2]. PowerUp: 28 kalem, çoğu 2–5 rütbe [3]. **Fiyat formülü** [3]: rütbe fiyatı = başlangıç fiyatı × (1 + o PowerUp'tan alınan rütbe) + ücret. Ücret = floor(20 × 1,1^(toplam alınan rütbe)). Örnek: Might başlangıcı 200, ikinci rütbe 200×2+22 = 422. Ücret tablosu: 1 alımda 22, 5'te 32, 10'da 51. Hepsinin toplamı 42.965.380 altın, bunun 39,7 milyonu ücret, yani geç rütbeler bilerek pahalı. Örnek başlangıç fiyatları: Might 200 (+%5/rütbe, en çok +%25), Armor 600, Amount 5.000 (tek rütbe), Revival 10.000 (tek rütbe), Curse 1.666 (+%10 düşman gücü/rütbe, ödülü artırır). **İade:** tek düğmeyle hepsi geri alınır, tek tek alınmaz. **Aç/kapa:** en üst rütbedeki PowerUp kapatılabilir [3]. |
| **Açılımlar** | 243 başarım (ana oyun) [4]. Başarımlar karakter, silah, sahne açar. Mod düğmeleri relic ile açılır (Hurry: Sorceress' Tears, Inverse: Gracia's Mirror) [2]. Hyper bir sahnenin 25:00 boss'unu yenince açılır [2]. Gizli içerik ayrı bir Secrets menüsündedir [17]. İlk saatte kaç şey açıldığına dair kaynak bulamadım **[D]**. Bir rehber "birkaç saatte epey başarım açılıyor" diyor [4]. Koleksiyon ekranı kilitli girdileri boş kutu olarak gösteriyor, bu oyuncu bilgisi, kaynaklı değil **[D]**. |
| **Zorluk merdiveni** | Mod düğmeleri birleştirilebilir [2]. Hyper: oyuncu ve düşman hızı +%65–75, altın +%50. Hurry: saat ×2, XP +%25. Inverse: altın +%200, şans +%20, düşman canı +%200, her dakika +%5 can ve +0,5 hız. Curse PowerUp'ı rütbe başına +%10, düşman canını, hızını ve doğuş sıklığını artırır [2][3][11]. Ödül her zaman altın ya da şanstır, yani daha zor oynamak daha hızlı meta demektir. |
| **Evrim ve build** | Silah en çok 8. seviyeye çıkar (örnek Whip) [18]. Evrim için silah tam seviye olmalı, eş pasif (çoğu zaman o da tam seviye) elde olmalı ve sandık genelde 10:00 ve sonrasında gelen bir boss'tan düşmeli [19]. Ana oyunda ~30 evrim satırı var **[T: sayım yaklaşık]**. Union: birkaç silah birleşip yuva boşaltır [19]. Sandıkta 1, 3 ya da 5 öğe çıkar, olasılık boss'a göre değişir. Örnek: 9:00 Silver Bat sandığında 5 öğe %3, 3 öğe %10, 1 öğe %50 [20]. Arcana: run başına 3'e kadar (Inverse'te 4), ilki run başında seçilir, diğerleri belli dakikalarda gelen boss sandıklarından düşer [2]. Tarif gizlidir, oyuncu keşfeder. |
| **Oyuncu sesi** | Tekrar oynatan şey güç patlaması: "son 5–10 dakika yeni gücün için bol hedef" [21]. Bıktıran şey build tamamlanınca run'ın uzaması: "her şey dolunca 30 dk fazla, 20 olsun" [22]. Bir uzun Steam yorumu sorunun süre değil, o sürede yapılan iş olduğunu söylüyor: menü ve sandık animasyonu run'ı uzatıyor [13]. Kolaylık: meta açıkken "hep kazanıyorum", oyuncular gücü kendi kapatıyor [16]. Başarım listesinin sürekli büyümesi %100 avcılarını kızdırıyor [4]. |

### 1.2 Brotato

| Başlık | Kanıt |
| --- | --- |
| **Run yapısı** | 20 dalga. Dalga 1 20 sn sürer, her dalga +5 sn eklenir, 60 sn'de sabitlenir. Dalga 20 90 sn'dir [7]. Hesabım: savaş süresi ≈ 17,5 dk, dükkânlarla birlikte bir rehberin tahmini ~30 dk **[T]** [6]. Dalga 20'de boss (Danger 5'te iki boss, %25 daha az canla) gelir. Boss'u yenmek dalgayı ve run'ı kazandırır [6][7]. Endless 20. dalgadan sonra devam eder, sonsuz dalgada dalga 20 60 sn sürer [6]. |
| **Meta ilerleme** | Kalıcı stat yükseltmesi yok. İlerleme karakter, silah ve eşya açılımıyla olur **[T: kendi oyun bilgim; ayrı kaynakla doğrulanmadı]**. `2026-12-04` raporu Brotato'nun hikâyesiz olduğunu ve buna rağmen çok önerildiğini not etmişti. |
| **Açılımlar** | Danger 1 bir run kazanınca açılır, sonraki her kademe bir öncekini kazanınca [6]. Her karakter × her Danger kazancı takip edilir. Bir rehberin tahmini: 44 karakterin hepsini D5'te bitirmek ~22–25 saat **[T]** [6]. |
| **Zorluk merdiveni** | D0 değiştirici yok. D1 yeni düşmanlar ekler. D2: 11–12. dalgada 1 elit ya da horde. D3: aynısı, düşman hasarı ve canı +%12. D4: 3 elit/horde dalgası, +%26. D5: +%40, dalga 20'de iki boss [7]. D2'den itibaren elit, en üst kademe eşya sandığı düşürür [7]. Ödül: başarım ve karakter kazanç rozeti. |
| **Evrim ve build** | Silah 4 kademelidir, iki aynı kademe birleşip bir üst kademe olur (bkz. `2026-12-12-xp-and-level-pacing.md`). Her dalga sonunda dükkân var. |
| **Oyuncu sesi** | "Kısa seanslarda iyi, endless sıkıcı". "20 dalgaya göre dengeli, endless kolaylaştı". "Bir kez kazanmak değil, tutarlı kazanmak önemli". "Her karakteri D5'te bitirdiysen paranın karşılığını almışsındır" [23]. |

### 1.3 Halls of Torment (HoT)

| Başlık | Kanıt |
| --- | --- |
| **Run yapısı** | Her salonda 30 dk sayaç var, sonunda salonun final boss'u (Lord) gelir [24][25]. Boss yenilebilir. Bir eleştirmen düşük seviyeyle boss'u 20 dk'dan uzun sürede yendiğini yazıyor [24]. |
| **Meta ilerleme** | Run'da toplanan altın Blessings tapınağında harcanır [26]. Mağaza sayfası 20–25 blessing ve 300–500 görev sayıyor, sürüme göre değişiyor [27]. Blessing rütbe fiyatları için kaynak bulamadım **[D]** (wiki otomatik okumaya kapalı). |
| **Açılımlar** | Görev listesi (300–500) karakter, eşya ve salon açar [27]. |
| **Zorluk merdiveni** | Agony: o salonun Lord'unu yenince açılır, aç/kapa yapılabilir. Zorluk oyuncunun performansına göre yükselir. Sarı çerçeveli Champion elitleri ve yeşil "Uncommon" eşya varyantları ekler [25][28]. Bir 2023 forum iletisine göre Agony seviyesi en erken 4/8/12/16/20. dakikalarda yükseliyor ve ölünce 1 düşüyor **[D: 1.0 öncesi]** [29]. |
| **Oyuncu sesi** | Toplayıcı özetine göre run'lar tekrara binince keyif düşüyor. Sabit 30 dk run, görev ve başarım angaryası, hantal menüler ve "yavan/etkisiz meta" eleştiriliyor **[D: üçüncü taraf özet]** [14]. Eleştirmen tarafı övgü dolu (90 ve 9/10) [14][30]. Bir itch yorumcusu VS'nin 30 dk'sını "rahat" bulup 10 dk formatını tercih ediyor [13]. |

### 1.4 Deep Rock Galactic: Survivor (DRG:S)

| Başlık | Kanıt |
| --- | --- |
| **Run yapısı** | Dalış birkaç aşamadan oluşur (eleştirmenlere göre 5 seviye), sonunda büyük bir boss (Dreadnought) çıkar. Her aşamanın sonunda drop pod'a binmek gerekir, binemezsen oyun biter [31][32]. 1.0'da görev tipleri "5 sektör + kapı" yapısına geçti [33]. Endless ve run ortası kayıt sonradan geldi (`2026-12-01-waves-and-modes.md` [14][15]). |
| **Meta ilerleme** | Altın ve nitra madenden çıkar, kalıcı paylaşımlı stat yükseltmeleri ve sınıf açılımları bunlarla alınır. Run'da bulunan "tech" ekipmanı kalıcıdır [31][32]. Fiyat eğrisi için kaynak bulamadım **[D]**. |
| **Açılımlar** | 4 sınıf, 12 alt sınıf, ikisi oynayarak açılır [31]. Hazard seviyeleri oyuncu seviyesiyle açılır [33]. |
| **Zorluk merdiveni** | Hazard 1–5, biyom başına [33]. Bir yama, yeni biyoma yer açmak için açılım şartını değiştirdi ve bazı oyuncular üst Hazard'ları kaybetti [33]. |
| **Oyuncu sesi** | "Acımasız grind, özellikle başta" ve "çılgınca grindy" diyenler var. "Grind isteğe bağlı, yalnız en zor kademe için" diyenler de var [32]. Başta meta puan yatırmadan bazı sınıflar hantal kalıyor [32]. Eleştirmen notları 85–90 [32]. |

### 1.5 Hades

| Başlık | Kanıt |
| --- | --- |
| **Run yapısı** | Kaçış denemesinin sonunda final boss var ve yenilebilir. Hikâyenin gerçek sonu için 10 başarılı kaçış gerekiyor, epilog daha fazla run istiyor [34]. |
| **Meta ilerleme** | Mirror of Night yeteneklerine Darkness harcanır. Tüm Darkness 1 Chthonic Key karşılığında iade edilir, iade birkaç denemeden sonra açılır. Her yeteneğin iki alternatifi var, biri seçilir [35]. Diğer ayrıntılar `2026-12-04` raporunda. |
| **Zorluk merdiveni** | Pact of Punishment, ilk kaçıştan sonra açılır. Boss'un nadir ödülü (Titan Blood, Diamond, Ambrosia) yalnız o silahla o Heat'te ilk kez verilir, sonra Darkness'a döner [8]. Bu merdiveni silah çeşitliliğine bağlar: aynı silahla grind yapılamaz. Pact'in bir maddesi Mirror'dan yetenek kapatır, yani merdiven meta gücü kendi siliyor [35]. |
| **Oyuncu sesi** | Övgü ve "sonu grind'a dönüyor" eleştirisi `2026-12-04` raporunda [12][13]. |

### 1.6 Kısa ek: 20 Minutes Till Dawn ve HoloCure

- **20MTD:** 20 dk Standard, 10 dk Quickplay ve Endless modu var. Darkness 0–15, her kademe bir öncekini Standard'da bitirince
  açılır. Başarım ve yeni Darkness yalnız Standard'da açılır, Quickplay'de açılmaz [9]. Mağaza metni "10–20 dk'lık hızlı
  seanslar" der [9]. Ders: kısa mod ilerlemeyi beslemezse oyuncu uzun moda itilir. Bu bizim için bir uyarı.
- **HoloCure:** Final boss 20:00'da gelir, onu yenmek sahneyi bitirir ve sonrakini açar [36]. Kalıcı yükseltme fiyatı katlanır.
  Örnek Haste Up: 400 / 1.000 / 2.400 / 5.500 / 12.000 coin. Tüm yükseltmeler **ücretsiz ve tam** iade edilir [36] **[D:
  0.6 dönemi rehber]**. Karakterler gacha ile açılır (oyun ücretsiz fan yapımı).

## 2. VS'nin kendisi: düşman gelişi, davranış, run ve build (bizimle yan yana)

### 2.1 Düşman gelişi: Mad Forest dakika tablosu (özet) [10]

Doğuş tipi "Standard", yani dört yönden gelir. Başlangıçta 10 düşman vardır (Hyper'da 15).

| Dk | Tipler (kısa) | En az sayı | Aralık (sn) | Boss / sandık | Olay |
| --- | --- | --- | --- | --- | --- |
| 0 | yarasa | 15 | 1,0 | — | — |
| 1 | zombi, yarasa | 30 | 1,0 | küçük boss, evrimli sandık | — |
| 2 | yarasalar | 50 | 0,5 | — | Yarasa sürüsü (%100, ×3) |
| 3 | iskelet | 40 | 0,25 | boss, sandık | sürü %10 |
| 5 | mudman | 10 | 1,0 | Mantichana, sandık | (çiçek duvarı 30 sn) |
| 7 | yarasa, mudman | 80 | 0,5 | boss, Lv2 sandık | Yarasa sürüsü %80 ×6 |
| 8 | zombi | 100 | 1,5 | dev yarasa | sürü ×3 |
| 10 | mudman | 10 | 0,5 | dev boss, **evrim açık sandık** | **Çiçek duvarı 60 sn** |
| 11 | iskelet | **300** | **0,1** | Arcana sandığı | sürü (50'şer) |
| 13 | kurt adam, hayalet | 150 | 0,5 | — | Hayalet sürüsü ×21 |
| 15 | kurt adam, dev yarasa, mudman | 100 | 0,1 | dev kurt adam, sandık | çiçek duvarı %80 |
| 17 | büyük mumya | 20 | 1,0 | — | — (nefes) |
| 20 | mumya, mudman, dev yarasa | 100 | 0,1 | dev mumya, sandık | Yarasa sürüsü ×21 + ×21 |
| 21–24 | çiçek duvarı, venus, mumya | 200–300 | 0,1 | Arcana, boss'lar | — |
| 25 | venus | 100 | 0,1 | dev venus (yenince **Hyper açılır**) | Çiçek duvarı ×6 |
| 27 | mumya, mudman | 300 | 0,1 | boss, sandık | Hayalet sürüsü garanti ×20 |
| 29 | yarasalar | 300 | 0,1 | boss, sandık | Yarasa sürüsü garanti ×20 |
| 30+ | **Ölüm** | 1 | 60 | — | Ekranı temizler, her dk +1 |

Okuma (tablodan sayım):
- **30 dakikada ~21 boss doğuşu var, 17'si sandık düşürür.** Yani ortalama 1,5–2 dakikada bir. Evrim açık sandık ancak 10.
  dakikadan sonra gelir [10][19].
- **Tempo düz çıkmıyor, testere dişi çiziyor.** En az sayı 15 → 50 → 10 → 80 → 100 → 10 → **300** → 20 → 150 diye gidip
  geliyor. 5., 10. ve 17. dakikalarda bilerek düşük sayı (10–20) var: bunlar nefes dakikaları ve hemen öncesinde ya da
  aynı dakikada büyük bir boss var.
- **Son 10 dakika tavanda.** 21. dakikadan sonra en az sayı 100–300, aralık 0,1 sn. Ekranın dolu olması amaçlanmış.
- **Tavan:** canlı düşman 300 ve üstündeyse periyodik doğuş durur, yalnız boss ve olay doğar. 500'de hiçbir şey doğmaz [11].
- **Ekran dışından doğuş:** düşmanlar ekranın hemen dışında belirir. Uzaklaşırsan sıradan düşman silinir, boss silinmez,
  ekrana geri ışınlanır [11].
- **Olaylar hep aynı saniyede gelir** (bazılarının bir olasılığı var, şans bunu düşürür). Oyuncu bu yüzden olayı ezberleyip
  bekleyebilir [11].

**Bizde (yan yana):**

| Konu | VS (Mad Forest) | OF!İŞ şu an (`balance.json`, `waves.ts`) |
| --- | --- | --- |
| Süre | 30 dk gerçek (Hurry'de 15) | Oyun saati 900 sn, `pace.quick.scale` 5 → 180 gerçek sn + boss süresi (~5–6 dk) |
| Senaryo birimi | Dakika satırı: tip, en az sayı, aralık, olay | Tek formül: `waveSize` = 1 + floor(t / `waveDiv` 170), aralık max(0,16, 1 − t × 0,001) |
| Tavan | 300 periyodik, 500 mutlak | `enemy.cap` 220 dalga, `enCap` 260 toplam |
| Gruplar | Olay: sürü (tek yönden geçiş), halka (çiçek duvarı), aynı saniyede | Bütçenin `share` 0,6'sı grup. Run başına 3–4 sanal kapı. Oyun saati başına 2–3 grup, saat başı 6 sn mola, boss'tan 6 sn önce grup yok. Biçimler `pack`/`spread`/`stream`, uyarı rozeti 1,2 sn önce |
| Boss / sandık | ~21 boss, 17 sandık, 1,5–2 dk'da bir | Günde 5 boss (12:00, 13:20, 14:40, 16:00, 17:55) |
| Nefes | Düşük sayılı dakikalar (5, 10, 17) | Saat başı 6 sn `rest` |

### 2.2 Düşman davranışı

- VS wiki'sine göre varsayılan hareket "oyuncuya sürekli yönelme"dir. Ayrı hareketler: **Fixed Direction** (düz çizgide
  geçer) ve **Floaty** (dalgalı) [11]. "Sürü" ve "çember" ayrı bir hareket türü değil, map event'in dizilişidir [11].
- Çiçek duvarı çok yavaş (hız 20) ya da hareketsiz bir halka düşmanıdır, geri itmeye dirençlidir. Mad Forest'ta 5:00'da 30 sn,
  10:00'da 60 sn, 25:10'dan itibaren 10'ar sn × 5 kez kurulur [37].
- Oran: Mad Forest'ta sıradan tiplerin neredeyse hepsi takip eder. Özel hareket yalnız olaylarda görülür **[T: tablodan
  çıkarım, wiki yüzde vermiyor]**.
- **Okunurluk nasıl korunuyor:** (1) Olaylar hep aynı saniyede gelir, öğrenilebilir [11]. (2) Halka düşmanı yavaş ya da
  durgun olduğu için yarılabilir bir duvar gibi okunur [37]. (3) Sürü düz çizgide geçer, oyuncunun önüne düşmez. (4) Tavanın
  üstünde yalnız boss ve olay doğar, kalabalık sonsuza büyümez [11]. Görsel okunurluk (renk, siluet) için kaynak bulamadım **[D]**.

### 2.3 Cenk'in "grup grup, belli yerlerden" isteği VS'ye uyuyor mu?

- **Temel akış uymuyor:** VS'de sıradan doğuş dağınıktır, ekranın hemen dışında ve dört yönden gelir [10][11].
- **Olay katmanı uyuyor:** sürü bir yönden, tek bir formasyonla gelir. Halka oyuncuyu kuşatır. İkisi de belli bir anda gelir
  ve tekrarlanabilir [10][11]. VS'de "grup grup" hissini veren şey bu olay katmanıdır.
- Bizim kapı + grup sistemimiz VS'nin temel akışından çok olay katmanına benziyor ve Cenk'in isteğine VS'den daha yakın. VS'den
  alınabilecek eksik parça grubun **zamana yazılı imza anı** olmasıdır ("bu saatte bu sürü gelir"). Bizde grup sayısı
  `perHour` [2, 3] aralığında rastgele. İkinci eksik **halka (kuşatma)** biçimi: bizdeki `pack/spread/stream` biçimlerinin
  hepsi tek kapıdan çıkıyor **[T]**.
- Not: VS'de "Standard" dışında doğuş tipleri de var (wiki tabloda tip alanı tutuyor). Hangi sahnede hangi tip olduğu
  doğrulanmadı **[D]**.

### 2.4 Run: dakika eğrisi ve 15 dk'ya ölçek

- 30 dk yapısının üç bölümü var: açılış 0–10 (en az sayı 15–100, aralık 1–0,25, evrim yok). Orta 10–20 (evrim açılır, aralık
  0,1'e iner, 11. dakikada 300'lük ilk duvar). Final 20–30 (tavanda, garanti sürüler, son dakikalarda boss) [10].
- **15 dk'ya ölçek için kanıt:** Hurry modu saati ×2 yapar. Olaylar oyun saatindeki yerinde kalır, gerçek zamanda iki kat
  erken gelir. XP +%25 [2]. VS, kısa run'ı yeni bir senaryo yazarak değil, **aynı senaryoyu hızlandırıp XP'yi artırarak**
  çözüyor. Bizim `pace.quick.scale` 5 ve `xp` 6,5 aynı yöntem. Bedelini de oyuncu sesi söylüyor: Hurry'de "evrim için zaman
  yetmiyor" (`2026-12-01-waves-and-modes.md` [3]). Ayrıca VS'nin 15 dk'lık sahneleri (Il Molise, Moongolow, Carlo Cart,
  Hectic Highway) evrimi zamandan bağımsız açıyor (Il Molise) ya da sandık başına 5 evrime izin veriyor [1][19] **[T: kısa
  sahnede evrim kapısının gevşetildiği çıkarımı]**.
- **Bizim günle oranı:** VS'nin 1 dakikası bizim 3 dk'lık günde ~6 gerçek sn'ye denk geliyor **[T: 180/30]**. Dakika başına
  satır yazmak bizde "oyun saati başına 3–4 satır" demek. Saat başına bir imza olay olursa günde ~9 olay **[T]**.

### 2.5 Build: VS ve biz

| Konu | VS | OF!İŞ şu an |
| --- | --- | --- |
| Yuva | 6 silah + 6 pasif **[D: level-up sayfası "6 farklı" diyor, ayrım net değil]** [38] | `promo.maxWeapons` 4 silah, pasif kademe 3 (`pasMaxLv`) |
| Silah seviyesi | 8 (Whip) [18] | 3 kademe (`maxLv` 3) |
| Evrim şartı | Silah tam seviye + eş pasif (çoğu zaman tam) + 10:00 sonrası boss sandığı [19] | `evoLv` 3 + eş pasif, ağırlık ×8 (`evoOwnW`) |
| Sandık | 1/3/5 öğe, olasılık boss başına, şans çarpar [20] | Zarf ve boss ödülü sonraki terfi ekranına ek seçim (T39 tek kapı) |
| Seçim | 3 seçenek, şansla 4 [38] | Terfi kartı (3 seçenek) |
| Reroll / Skip / Banish | PowerUp ile 5 rütbe, rütbe başına +2 (en çok 10'ar). Varsayılan değer için kaynak yok **[D]** [3] | Özlük Hakları'nda "Yeniden Değerlendir" ve "Kapsam Dışı" (`gdd.md`) |
| XP eğrisi | L1→2 5 XP, L20'ye kadar her seviye +10, L21–40 +13, L41+ +16. L20'de ek 600, L40'ta ek 2.400 (o seviyede Growth +%100). Toplam: L20 1.805, L40 9.886 [38] | Bütçe: 320 gerçek sn'de N = 9 terfi kartı (`xp.budget`), mesai sonu seviyesi ~13,5 (`career.json` notu) |
| Tipik seviye (30 dk) | Kaynak yok. Anekdot: "30. dakikada ~54. seviyede Ölüm'e yakalandım", "96'ya nasıl çıktın?" **[D]** [39] | ~13 |

Fark: VS 30 dk'da onlarca seviye ve 12 yuva kullanıyor. Biz 3 dk'da ~9–13 terfi ve 4 silah. Bizim yoğunluk (dakika başına
seçim) VS'ye yakın ya da üstünde **[T]**. VS'yi "derin" yapan seviye sayısı değil, sandıklarla gelen **evrim anlarının sıklığı**
(10. dakikadan sonra 1,5–2 dk'da bir). Bunu Bedo'nun ölçmesi için bıraktım.

### 2.6 Aşamalar (stage): sayı, açılış, fark

**Sayı.** Wiki'ye göre ana oyunda 20 birincil aşama var: 5 Normal, 7 Bonus, 9 Challenge, 2 Special, 1 Hidden. Ama sayfanın
kendi listesinde 25 giriş var, iki sayı birbiriyle uyuşmuyor **[D]**. DLC'lerle birlikte toplam 81 aşama (34 birincil, 47
Adventure) [2].

**Açılış zinciri (Normal):** Mad Forest başta açık. Inlaid Library, Mad Forest'ta 20. seviyeye çıkınca açılır. Dairy Plant,
Library'de 40. seviyede. Gallo Tower, Dairy Plant'te 60. seviyede. Cappella Magna, Gallo Tower'da 80. seviyede [2][41]. Diğer
aşamaların açılış şartı çeşitli. **Bonus** aşamalar Hyper sayısına (1 ya da 4 aşamada Hyper açmak) ya da toplama hedefine bağlı
(20 Orologion, 50 Vacuum, 500 tavuk). **Challenge** aşamaları Hyper açmaya (2, 3 ya da 5 aşama) ya da Inverse modda belli bir
aşamada 80. seviyeye bağlı [2]. Bu yapıda **açılım şartının kendisi bir sonraki run'ın hedefi oluyor**: "bu haritada 40'a çık",
"20 saat topla".

**Fark nereden geliyor** (Normal aşamalar) [2][41]:

| Aşama | Düzen | Kural / fark | Gizli öğe / relic |
| --- | --- | --- | --- |
| Mad Forest | Açık, sonsuz, az engel | 10:00 öncesi sandık da evrim verebilir | Gizli karakter, tabut |
| Inlaid Library | Yatay koridor: sağa sola sonsuz, yukarı aşağı yok | — | Grim Grimoire (bulunan evrimleri gösterir) |
| Dairy Plant | Engelli, "sanayi tipi orman" | 10:00 öncesi evrim | Milky Way Map, Ars Gouda |
| Gallo Tower | Dikey koridor: yukarı aşağı sonsuz | Tuzak plakaları olay tetikler [11] | Randomazzo (Arcana), Sorceress' Tears (Hurry) |
| Cappella Magna | Belirtilmemiş | 10:00 öncesi evrim | Great Gospel |

Bonus ve Challenge aşamalarındaki kural farkları daha uç [2]:
- 15 dk ve düşman hareket etmiyor (Il Molise).
- Harita her dakika büyüyor (The Coop).
- Durmak yasak, harita kendi kayıyor (Carlo Cart).
- Eşya düşmüyor, düşman güçleniyor (Bone Zone).
- XP −%75 (Bat Country).
- Labirent (Mazerella).
- Normal aşamalardan rastgele dalgalar (Green Acres).
- Boss yoğun (Boss Rash).
- 2 dk sınır (Holy Forbidden).

**Ders.** VS'de harita farkı üç kaldıraçtan geliyor:
1. **Hareket ekseni:** açık, yatay ya da dikey koridor. Aynı silah başka davranıyor: bir oyuncu kaynağına göre Library dar
   olduğu için grind'a en uygun harita [42].
2. **Tek bir kural kırılması:** büyüyen harita, duramamak, eşya yok.
3. **Gizli relic:** her harita bir sistemi açıyor. Arcana, Hurry, Endless ve Inverse'in hepsi bir haritada bulunan relic'le
   açılıyor [2][41].

Harita, sistem açılımının taşıyıcısı olduğu için tekrar oynamaya doğrudan katkı veriyor.

**Oyuncu ve basın sesi:** Eleştirmenler tekrar oynanabilirliği genel olarak övüyor ("bitmeyen tekrar oynanabilirlik") [43].
Harita bazında eleştiri daha çok görsel: Dairy Plant'in sanat stili "oyunun geri kalanından kopuk" bulunmuş [43]. Haritaların
tekrar oynatmaya katkısını doğrudan ölçen bir oyuncu tartışması bulamadım **[D]**.

**Kıyas:**
- **Brotato:** tek arena (Crash Zone). DLC (Abyssal Terrors) ikinci arenayı ekledi: 20 yeni dalga, yeni düşman ve boss. Her
  karakter iki haritada da oynanabiliyor. Eleştiri: yeni harita "çok daha fazla şans istiyor" ve düşman çeşidi yeterince ilgi
  çekici değil [44]. Brotato'nun tekrar oynatması haritadan değil karakter × Danger'dan geliyor.
- **HoT:** 5 salon var. Oyuncu ilk run'da tek karakterle (Swordsman) tek salona (Haunted Caverns) zorlanıyor, salonlar ve
  sınıflar görevlerle açılıyor [24][45]. Bir oyuncu incelemesi "yalnız 5 salon var, tekrar sebebi karakter ve görevler" diyor
  [24]. Salonların açılış sırası doğrulanmadı **[D]**.

**Bizde:** `gdd.md` "Haritalar" tablosu bu kaldıraçların ikisini zaten taşıyor: kapıları kapanan Toplantı Katı ve yatay akan
Metrobüs (kural kırılması + hareket ekseni). Survivor modu tanımında (`modes.json`) harita alanı yok, bugün tek harita **[T]**.

### 2.7 Run girişi: hikâye, prolog, yoksa doğrudan oyun mu?

| Oyun | Giriş | Kanıt |
| --- | --- | --- |
| VS | Prolog yok. Karakter seçimi → aşama seçimi → oyun. Hikâye "ince, aşamaları bağlayan gevşek bir ip", örtük. Hikâye ayrı modda (Adventures) | [46]; Adventures için `2026-12-04-hades-vs-lessons.md` [17] |
| Brotato | Karakter → silah → Danger → oyun. Hikâye yok | `2026-12-04` raporu [27] |
| HoT | İlk run'da seçim yok: tek sınıf, tek salon. Sonrası menüden seçim. Lore ve anlatı var ama run'a girmeden önce değil **[T]** | [45][46] |
| Hades | Anlatılı merkez, her ölüm merkeze döner. Hikâye run aralarında akar | `2026-12-04` raporu §1 |
| 20MTD | Karakter, silah ve Rune seçimi → oyun **[T: kendi bilgim, ayrı kaynak yok]** | — |

**Okuma:** Survivors-like türünde varsayılan giriş "seç → oyna", 2–3 dokunuşla oluyor. Hikâye ya ayrı bir moda (VS
Adventures) ya da run arasına (Hades) konuyor. Run'ın önüne bir prolog konmuyor. Bizde Hikâye modunda prolog (05:40 metrobüs)
var. Survivor modunda `modes.json` `cuts.morning: true` açık, yani her gün sabah sahnesi var. Bu konu Survivor'ın "hemen
oyna" vaadiyle çelişir mi, ölçülmeli: sabah sahnesini atlama oranı (`2026-12-04` raporu öneri 1'deki ölçüm) burada da geçerli
**[T]**.

### 2.8 Kamera, zoom ve ölçek

Cenk'in istediği: "rahat oynanabilirlik için zoom ve ölçekleri de düzgün ayarla survivor için vs ve diğer oyunlara göre".
Bu bölüm yalnız ölçümdür, ayar kararı UX (Erhan) ve Bedo'nun.

**Yöntem [T]:** Her oyunun Steam mağazasındaki resmî ekran görüntülerinden birini tarayıcıda 800 px genişliğe ölçekleyerek
açtım [47]. Oyuncu karakterinin boyunu (baştan ayağa, can çubuğu hariç) kare büyütmeyle saydım ve oyun alanının yüksekliğine
böldüm. "Görüş" sütunu, oyuncudan ekran kenarına kadar kaç karakter boyu sığdığını gösterir (yarım genişlik ya da yarım
yükseklik ÷ karakter boyu). Her oyun için tek kare ölçtüm, hata payı ±%15 civarı. Mağaza kareleri farklı çözünürlükte
(1280×800, 1360×768, 1920×1080), ama oran çözünürlükten bağımsızdır.

| Oyun (platform) | Karakter / ekran yüksekliği | Görüş: yatay ± / dikey ± (karakter boyu) | Not |
| --- | --- | --- | --- |
| VS (PC, 16:10 kare) | ~%6 | ±13 / ±8 | Açık harita, kamera oyuncuyu ortalar |
| Brotato (PC) | ~%4,5 (patates gövdesi, silahlar hariç) | ±20 / ±11 | Sınırlı arena, sol kenarda arena duvarı görünüyor |
| HoT (PC) | ~%4,5 | ±15 / ±11 | Yan panel HUD'lar oyun alanını ~%75 genişliğe indiriyor |
| 20MTD (PC) | ~%4,2 | ±21 / ±12 | En geniş görüş |
| DRG:S (PC, 3D eğik kamera) | ~%6,5 | ±13 / ±7,5 | Köşede mini harita var |
| Magic Survival (mobil) | ölçülemedi | — | Steam'de yok, mağaza karesine ulaşamadım **[D]** |
| **OF!İŞ telefon** (iPhone 17, 402×874 css, z = 4) | **%5,2** (tüm ekran); üst HUD şeridi hariç ~%6,4 | **±4,4 / ±7,9** | Kod ve veriden hesap (aşağıda), ölçüm değil |
| **OF!İŞ PC** (1080p, k = 2) | **%6,3** | **±14 / ±7,9** | `layout.ts` `deskK` |

**Bizim sayıların kaynağı (kod, [T] değil):**
- Telefon dünya zoom'u görüş alanını ~200 bin birim² hedefler (`ui/layout.ts` `worldZoom`, `VIEW_AREA`; `docs/ux/layout-system.md`
  §8). iPhone 17'de z = 4 olur, görüş 301×655 birim.
- PC'de `deskK` kullanılıyor, 1080p'de k = 2, görüş 960×540.
- Karakter karesi 40×34 (kök `CLAUDE.md` §5).
- Telefonda üst HUD şeridi ~120 birimlik yer kaplıyor (layout-system §8: "HUD 112 + çentik ≈ 160 px").

**Düşman ekranda belirdikten kaç sn sonra oyuncuya ulaşıyor?** Bizde (formül: kenara uzaklık ÷ hız):
- Doğuş uzaklığı:
  - Telefonda görüş köşegeninin yarısı + 24 = ~385 birim.
  - PC'de görüş kutusunun kenarı + 56 (`systems/spawn-ring.ts`).
- Hız: düşman `spd` × 1,02–1,24 (`GameScene` doğuşu). Zombi 16 → ort. ~18 birim/sn. Mail 31 → ~35. Hediye 40 → ~45
  (`ed.json`).
- **Telefon, yandan gelen zombi:** görüş kenarı oyuncuya 151 birim uzakta, yani **~8 sn**. Doğuştan oyuncuya ~21 sn
  (kenara gelmeden 13 sn ekran dışında yürüyor).
- **Telefon, yandan gelen mail:** ~4,3 sn.
- **Telefon, üstten ya da alttan gelen zombi:** ~18 sn (HUD şeridi üstte bunu kısaltır).
- **PC, yandan gelen zombi:** 480 birim, **~26 sn**. Üstten gelen: ~15 sn.
- Oyuncu hızı 52–66 birim/sn (`persona.json`). Telefonda oyuncu ekranın yarı genişliğini ~2,5 sn'de geçer.

**Rakiplerin ulaşma süresi ölçülemedi [D].** VS'de düşman hızı göreli bir değer: Zombie "Speed 100", oyuncu taban hızı
"%100". Bunu ekran birimine çeviren bir kaynak bulamadım [48]. Bu sayı ancak video karesi sayılarak ölçülebilir. Gerekirse QA
(Serkan) bir oyun videosundan ölçebilir.

**Mobil dikey ve PC farkı:**
- **VS mobil:** telefonda varsayılan yön dikey, tablette yatay. Seçeneklerden yön değiştirilebiliyor [49]. Bir eleştirmen dikeyi
  tek başparmakla oynamak için tercih ediyor, yatayı ise ancak takılan kontrolcüyle değerli buluyor [49]. Dikeyde görüş
  alanının ya da zoom'un PC'den farkını anlatan bir kaynak bulamadım **[D]**. Ayrı bir zoom ayarı da bulamadım [50].
- **Biz:** telefonda yatay görüş ±4,4 karakter boyu, yani PC rakiplerinin (±13–21) üçte biri ile beşte biri arası. Dikey görüş
  ise (±7,9) VS ve DRG:S ile aynı bantta. Dikey telefon ekranında **yandan gelen tehdit en kısa sürede ulaşıyor** (zombide 8 sn,
  mailde 4 sn). Bu, PC'deki 26 sn'nin yaklaşık üçte biri ile altıda biri arası.
- Bizim doğuş halkası dikeyde her yöne eşit (köşegen yarısı + 24). Bu yüzden yandan gelen düşman ekran dışında ~13 sn,
  üstten gelen ~3 sn yürüyor (`spawn-ring.ts` yorumu: yanda ~234, dikeyde ~57 birim ekran dışı). Düşman yan kenarda geç ama
  hızlı belirir, üst kenarda erken belirir.

**Build büyüdükçe dinamik zoom-out yapan oyun var mı?**
- İncelenen altı oyunda bulamadım **[D]**.
- DRG:S ayarlarına kamera sarsıntısı kaydırıcısı eklenmiş, zoom eklenmemiş [51].
- Türde yalnız küçük bir bağımsız prototipin devlog'u "puan kazandıkça görüş açılıyor" diyor [52].
- Bir geliştirici forumunda düşman doğuşunun kameraya bağlı olduğu, zoom açılırsa doğuş halkasının da birlikte büyümesi
  gerektiği notu var [53]. Bizde `viewR` ve `spawnDist` görüşten hesaplandığı için bu kural kendiliğinden sağlanıyor.

**Okuma (öneri değil):**
1. Rakiplerde karakter ekran boyunun %4–7'si. Biz %5–6,5 ile bandın içindeyiz.
2. Asıl fark yatay görüş. Dikey telefon kaçınılmaz olarak dar, VS de telefonda dikey oynanıyor.
3. Telafi seçenekleri UX/Bedo'nun:
   - doğuş halkasını yanda daralt,
   - yan kenar uyarısı ekle (zaten grup rozeti var: `waves.warn` 1,2 sn),
   - yandan gelen hızlı tipleri yavaşlat,
   - ya da z'yi bir kademe düşür (iPhone 17'de z = 3 olursa görüş 402×874 olur, yatay ± 5,9).

## 3. Son boss ya da bitiş: VS ve diğerleri

**VS'nin Ölüm'ü (Cenk'in sorusu: "son boss'u yenebiliyor musun?")** [1]:
- **Tek vuruşta mı öldürüyor?** Evet. Her Ölüm 65.535 hasar verir, run tek temasta biter. Dirilme hakkın varsa devam edersin.
- **Her dakika bir tane daha mı geliyor?** Evet. Süre bittikten sonra dakikada bir ek Ölüm doğar (Endless açıksa hiç gelmez).
  Geldiğinde ekrandaki tüm düşmanları siler [10].
- **Ölsen de kazanmış sayılıyor musun?** Süreyi tamamlamak sahne bitirme ödülünü (500 altın) verir [2]. Temmuz 2022 düzeltmesine
  göre 31:00'den önce ölmek "31 dk hayatta kaldın" sayılır [1]. Yani Ölüm bir kayıp değil, bitiş töreni. "Zafer ekranı"nın
  tam ifadesini doğrulayamadım **[D]**.
- **Öldürülebiliyor mu?** Evet, ama aşırı bir build ister. Canı 655.350 × gelişindeki oyuncu seviyesi. Ana yöntem (v0.6.1'den
  beri) Crimson Shroud + Infinite Corridor: biri gelen hasarı vuruş başına 10'la sınırlar ve geri yansıtır, öbürü düşman canını
  yarılar. Diğer yollar dondurma, yerinde tutma ve dirilmeyle dayanmak. 0.6.1 öncesinde 200. seviye bir Toastie de onu
  yenebiliyordu [1].
- **Easter egg var mı?** Var. İlk öldürüşte **Mask of the Red Death** oynanabilir karakter olarak açılır. Belli yöntemle
  öldürülünce 5 Golden Egg düşer ve "White Hand" adlı ikinci bitiş olayı gelir [1]. Basın da Ölüm'ü yenmeyi bir doruk anı
  olarak anlatıyor ("bir zamanlar yenilmez görünen Ölüm'e savaş açmak") [21].

**Diğerleriyle kıyas:**

| Oyun | Bitiş | Yenilebilir mi | Ödül |
| --- | --- | --- | --- |
| VS | 30:00'da Ölüm | Normalde kaçınılmaz son, aşırı build'le yenilir | Sahne bitirme + açılım. Ölüm'ü yenmek gizli karakter açar [1][2] |
| Brotato | Dalga 20 boss'u (D5'te iki boss) | Evet, yenince run kazanılır | Sonraki Danger + karakter rozeti [6][7] |
| HoT | 30 dk sonra salonun Lord'u | Evet | O salonda Agony açılır [24][25] |
| DRG:S | Son aşamada Dreadnought | Evet. Sonra drop pod'a yetişmek gerekir, yetişemezsen kaybedersin [31][32] | Hazard ilerlemesi, meta para |
| Hades | Final boss | Evet. Gerçek son 10 kaçış ister [34] | Hikâye + Heat açılımı |
| HoloCure | 20:00 final boss | Evet, sahneyi bitirir [36] | Sonraki sahne |

**Oyuncu tepkisi:** Kaçınılmaz son (VS) iki şekilde karşılanıyor. Bir taraf onu net bir bitiş olarak seviyor: "30 dk tavanı
fazla oynamamı engelliyor" [22]. Öbür taraf, build dolduktan sonraki dakikaları sıkıcı buluyor [22]. Ölüm'ü yenmek ise
topluluğun en çok konuşulan doruk anı [21]. Yenilebilir final (Brotato, HoT) "kazandım" duygusu veriyor ve merdiveni
besliyor. Brotato oyuncuları asıl ölçüyü tek galibiyetle değil, kademe ve tutarlılıkla koyuyor [23]. Bu konuda iki taraflı
bir anket ya da sayı bulamadım **[D]**.

**OF!İŞ notu (öneri değil, gözlem):** Bizim 17:55 boss'u (Kilitçioğlu) zaten yenilebilir bir final. VS'nin numarası finali
"kaçınılmaz ama aşılabilir" yapmasıydı: 18:00'den sonra gelen, normalde aşılamayan, aşırı build'le yenilince gizli açılım
veren bir son. Fazla Mesai bunun bir versiyonu olabilir. Karar Bedo'nun ve Cenk'in.

## 4. Mobil ve kısa oturum notu

- Mobil oyunlarda medyan oturum ~5–6 dk, en iyi çeyrekte 8–9 dk. Q1 2024 özetinde küresel medyan 4,45 dk. Midcore oyunlar
  günde 6–7 oturum yapıyor [12]. Survivor türüne özel oturum verisi bulamadım **[D]**.
- 20MTD mobilde 10 dk Quickplay sunuyor ve kendini "10–20 dk'lık seans" diye anlatıyor. Ama Quickplay'de başarım ve Darkness
  açılmıyor [9].
- VS oyuncusu 30 dk'yı "yorucu, çok vakit alıyor" bulup Hurry'ye (15 dk) geçiyor [13]. Survivor.io 15 dk'lık bölüm turuyla
  orta-çekirdeğe kayıyor (`2026-12-01-waves-and-modes.md` [20]). Mobil oyuncunun en sık şikâyeti süreden çok enerji sistemi
  ve reklam [40].
- **Sonuç:** 15 dk tek bir run olarak mobilde fazla. Medyanın 2–3 katı, ayrıca bölünme riski var (telefon çalar, metroya
  inersin). Bizim ~5–6 dk'lık gün medyanla örtüşüyor **[T]**. 15 dk ancak (a) Fazla Mesai gibi seçmeli bir modda, (b) run
  ortası kayıtla olur. Kısa mod da ilerlemeyi beslemeli, 20MTD tuzağına düşmemeli [9].

## 5. Fikir kartları

Her kartta etkilediği sistem, maliyet, risk, öncelik ve ölçüm var. Ad ve metin Narrative'in. Aşağıdaki adlar çalışma etiketi.

### K1. Hafta = bir "sahne", Cuma 18:00 = bitiş töreni (P1, M)
- **Kanıt:** VS'de sahne bitirmek ödül ve açılım veriyor, sonsuz oyun ayrı bir düğme [1][2]. HoloCure ve HoT'ta final boss
  sonraki sahneyi açıyor [24][36].
- **Uyarlama:** Survivor'ın 3 haftası şimdiden bir takvim (`modes.json` `calendar.weeks` 3). Her haftanın sonu kalıcı bir
  açılım versin (persona, silah, harita ya da mod düğmesi). Ölünce aynı gün tekrar eder (mevcut kural), bitirilen hafta
  açılımı kalır.
- **Sistem:** `modes.json`, kayıt (`saveScope: profile`), açılım tablosu. **Risk:** ilk hafta uzun gelebilir. **Ölçüm:** 1.
  haftayı bitirme oranı, bitirince 2. haftaya geçiş oranı.

### K2. Özlük Hakları'na VS kuralları: tırmanan fiyat, tam iade, aç/kapa (P1, S)
- **Kanıt:** VS fiyat formülü ve iade [3]. HoloCure'da iade tam ve ücretsiz [36]. Hades'te iade 1 anahtar [35]. Oyuncular meta
  gücü kendi kapatıyor [16].
- **Uyarlama:** Mevcut 8 hak için fiyat her rütbede artsın, toplam alım sayısı da bir ücret eklesin. "Hakları iade et" düğmesi
  olsun. Tam rütbedeki hak kapatılabilsin (zorluk isteyene).
- **Sistem:** Hafta sonu dükkânı, `gdd.md` "Özlük Hakları". **Risk:** düşük. **Ölçüm:** iade kullanım oranı, kapatılan hak
  oranı.

### K3. Kademe merdiveni: Mesai Sözleşmesi'ni Survivor'a bağla (P1, M)
- **Kanıt:** Brotato D0–5 (her biri öncekini kazanınca açılır) [6][7]. 20MTD Darkness 0–15 [9]. Hades'te ödül silah ve Heat
  başına bir kez [8]. HoT Agony salon başına [25].
- **Uyarlama:** Survivor'ı bitirince "Sözleşme 1" açılır, her kademe bir öncekini bitirince açılır. Persona × kademe tablosu
  tutulur (Brotato'daki karakter rozetleri gibi). Ödül güç değil: açılım, prim çarpanı, Sicil rozeti.
- **Sistem:** `contract.json`, `2026-12-09-mesai-sozlesmesi.md`. **Risk:** grind (HoT ve DRG:S eleştirisi [14][32]), tavan
  düşük tutulmalı. **Ölçüm:** kademe 1'i açan oyuncu oranı, persona × kademe doluluğu.

### K4. Görünür koleksiyon ve "?" siluet (P2, S)
- **Kanıt:** VS'de 243 başarım ve koleksiyon şartlı açılım var [4]. HoT'ta 300–500 görev var ama angarya diye eleştiriliyor [14].
- **Uyarlama:** Kilitli persona, silah ve evrimler siluet olarak görünsün, şartın bir ipucu verilsin. Liste az ve anlamlı
  olsun, "100 düşman öldür" türü angarya olmasın.
- **Sistem:** menü, kayıt. **Risk:** sürekli büyüyen liste %100 avcısını kızdırır [4]. **Ölçüm:** koleksiyon ekranı açılma
  sayısı, açılım başına run sayısı.

### K5. Saat senaryosu: her oyun saatine bir imza olay (P1, M)
- **Kanıt:** VS'nin dakika tablosu ve aynı saniyede gelen olaylar [10][11]. Cenk'in "grup grup" isteği (§2.3).
- **Uyarlama:** 9 oyun saatinin her biri için bir satır: ana tip, yoğunluk, bir imza grup (ör. bir saatte kuşatma halkası, bir
  saatte tek yönden geçen sürü). Nefes saatleri bilerek düşük yoğunlukta olsun. Rastgelelik `perHour`'da değil satırın içinde
  kalsın.
- **Sistem:** `waves.ts`, `balance.json waves`, `days.json`. **Risk:** her gün aynı senaryo tekrar hissi verir. Gün kuralı ve
  lanet zaten çeşitlendiriyor. **Ölçüm:** playtest'te "ne zaman ne geleceğini biliyorum" yanıtı, ölüm saatlerinin dağılımı.

### K6. Kaçınılmaz son + gizli yenilme (P2, M)
- **Kanıt:** VS Ölüm'ü ve Mask of the Red Death [1]. Topluluğun en çok konuştuğu an [21].
- **Uyarlama:** Survivor'ın son gününde 18:00'den sonra normalde aşılamayan bir "son" gelsin. Aşırı build'le yenen oyuncu gizli
  bir açılım alsın (ör. bir persona varyantı ya da Fazla Mesai'de bir düğme). Murat Bey'in gizli personası zaten ilişkiyle
  açılıyor, bu ona çakışmamalı.
- **Sistem:** boss, final, açılım. **Risk:** final boss'u (Kilitçioğlu) gölgeleyebilir, mizah ve ton Narrative'in. **Ölçüm:**
  "son"a ulaşan ve onu yenen oranı.

### K7. Hızlandırılmış hafta (Hurry benzeri) kısa yol değil, uzun yol (P3, S)
- **Kanıt:** Hurry'de saat ×2 ve XP +%25 [2]. Bizim tek tempo zaten hızlandırılmış.
- **Uyarlama:** Tersine, ~10–15 dk'lık "tam mesai" seçmeli bir mod olarak dönebilir. Run ortası kayıt şart (DRG:S kanıtı).
  İlerlemeyi de beslemeli (20MTD tuzağı [9]).
- **Risk:** Cenk 2026-12-10'da tempo seçimini kaldırdı. Bu kart ancak ayrı bir mod olarak konuşulur. **Ölçüm:** mod seçim oranı,
  yarıda bırakma oranı.

## 6. Yapmayalım

- **Kalıcı gücü zorunlu kılan grind.** DRG:S'te "başta acımasız", HoT'ta "etkisiz meta" eleştirisi var [14][32]. Kalıcı güç
  küçük yüzdelerle sınırlı kalsın (VS: Might en çok +%25 [3]).
- **Sürekli büyüyen başarım listesi ve görev angaryası.** HoT'taki 500 görev [14][27], VS'de %100 avcılarının kızgınlığı [4].
- **İlerlemeyi beslemeyen kısa mod.** 20MTD'de Quickplay başarım açmıyor [9].
- **Build tamamlandıktan sonra uzayan run.** "Her şey dolunca 30 dk fazla" [22]. Bizim 3 dk'lık gün bu riski taşımıyor,
  15 dk'ya çıkarsa taşır.
- **Enerji sistemi ya da run başına bekleme.** Mobil survivor'larda en sık şikâyet bu [40]. Gelir modeli kararı Cenk'te.
- **Kopya:** Ölüm/Reaper figürü, "?" koleksiyon görünümü ya da sahne adları alınmaz. Yalnız mekanik fikir uyarlanır.

## 7. Açık sorular (Cenk)

1. Survivor'da "bitiş" ne olsun: 3. haftanın Cuma'sı yenilebilir bir final mi (şimdiki), yoksa VS gibi kaçınılmaz ama gizlice
   aşılabilir bir son mu (K6)?
2. Kalıcı güç (Özlük Hakları) için tavan ne olsun, iade ücretsiz mi?
3. Kademe merdiveni Survivor'ı bitirince mi açılsın, yoksa ilk haftadan sonra mı?
4. 15 dk'lık seçmeli bir mod olacak mı (tempo seçimi kalktığı için ayrı mod olarak)?

## Devir

- **Game Designer (Bedo):** K1–K7 ve §2'deki yan yana tablolar. Sayılar (fiyat eğrisi, kademe çarpanları, saat senaryosu) sende.
- **Narrative (Pınar):** K6'daki "son" ve açılım metinleri, çalışma etiketleri `approvals/`'a.
- **UX (Erhan):** K4 koleksiyon ekranı, K2 iade düğmesi.

## Kaynaklar (hepsi 2026-12-17'de okundu)

1. VS Wiki, The Reaper: https://vampire.survivors.wiki/w/The_Reaper
2. VS Wiki, Stages (süreler, Hyper/Hurry/Inverse/Endless, Arcana, ödüller): https://vampire.survivors.wiki/w/Stages
3. VS Wiki, PowerUps (fiyat formülü, iade, aç/kapa): https://vampire.survivors.wiki/w/PowerUps
4. Epic Games Store, VS başarımları: https://store.epicgames.com/achievements/vampire-survivors-f699a1 · Gameranx başarım rehberi: https://gameranx.com/features/id/287875/article/vampire-survivors-all-achievements · Prima Games (başarım ekleme tepkisi): https://primagames.com/tips/vampire-survivors-legacy-of-the-moonspell-dlc-all-achievements-listed
5. Brotato Wiki, Dangers: https://brotato.wiki.spellsandguns.com/Dangers
6. TrueAchievements, Brotato rehberi: https://www.trueachievements.com/game/Brotato/walkthrough · Brotato Wiki, Endless Mode: https://brotato.wiki.spellsandguns.com/Endless_Mode
7. Brotato Wiki, Waves: https://brotato.wiki.spellsandguns.com/Waves
8. RPG Site, Hades Pact of Punishment: https://rpgsite.net/feature/10287-hades-pact-of-punishment-heat-modifiers-and-how-to-maximize-your-rewards · PC Invasion, Hades eşyalar: https://pcinvasion.com/hades-items-guide-nectars-keys-ambrosia-titan-blood-and-more/2
9. 20MTD Wiki, Modes: https://20minutestilldawn.wiki.gg/wiki/Modes · Darkness: https://20minutestilldawn.wiki.gg/wiki/Darkness · App Store: https://apps.apple.com/us/app/20-minutes-till-dawn-endless/id1635123906
10. VS Wiki, Mad Forest (dakika tablosu): https://vampire.survivors.wiki/w/Mad_Forest
11. VS Wiki, Enemies (doğuş, tavan, olaylar, hareket): https://vampire.survivors.wiki/w/Enemies
12. GameAnalytics Mobile Benchmarks Q1 2024: https://gameanalytics.com/reports/mobile-games-benchmarks-q1-2024 · 2025 özeti: https://gamedevreports.substack.com/p/gameanalytics-mobile-gaming-benchmarks
13. Steam, VS Hurry modu tartışması (oyuncu sesi): https://steamcommunity.com/app/1794680/discussions/0/596263586302545669 · itch.io yorumu: https://itch.io/post/5798151
14. Vaporlens, HoT yorum özeti (üçüncü taraf): https://vaporlens.app/app/2218750/halls_of_torment · God is a Geek incelemesi: https://www.godisageek.com/reviews/halls-of-torment-review
15. Twinfinite, DRG:S incelemesi: https://twinfinite.net/reviews/deep-rock-galactic-survivor-review/
16. Steam, VS "çok kolay" tartışmaları (oyuncu sesi): https://steamcommunity.com/app/1794680/discussions/0/3194744685909787726 · https://steamcommunity.com/app/1794680/discussions/0/4365754151472423826
17. Pocket Gamer, VS Secrets: https://www.pocketgamer.com/vampire-survivors/secrets
18. VS Wiki, Whip: https://vampire.survivors.wiki/w/Whip
19. VS Wiki, Evolution: https://vampire.survivors.wiki/w/Evolution
20. VS Wiki, Treasure Chest: https://vampire.survivors.wiki/w/Treasure_Chest
21. PC Gamer, "DPS singularity": https://www.pcgamer.com/great-moments-in-pc-gaming-reaching-the-dps-singularity-in-vampire-survivors
22. Steam, VS 30 dk sonu tartışması: https://steamcommunity.com/app/1794680/discussions/0/3473981814925100952 · Tampere PlayLab: https://www.tuni.fi/playlab/objective-survive-vampire-survivors
23. Steam, Brotato "Endless haters" (oyuncu sesi): https://steamcommunity.com/app/1942280/discussions/0/6330466705288033847
24. Antares, HoT incelemesi: https://antares.neocities.org/blog/review-halls-of-torment
25. Prima Games, HoT Agony: https://primagames.com/gaming/halls-of-torment-what-is-agony-mode
26. FullCleared, HoT incelemesi: https://fullcleared.com/reviews/halls-of-torment-review/
27. Steam, HoT mağaza sayfası: https://store.steampowered.com/app/2218750
28. FullCleared, HoT güncellemesi: https://fullcleared.com/news/halls-of-torment-update-adds-two-new-characters-and-more/
29. Steam, HoT Agony tartışması (2023): https://steamcommunity.com/app/2218750/discussions/0/3816292165308187402
30. PC Gamer, HoT incelemesi: https://www.pcgamer.com/au/games/action/halls-of-torment-review/
31. Rogueliker, DRG:S incelemesi: https://rogueliker.com/deep-rock-galactic-survivor-review/
32. GamingBolt, DRG:S: https://gamingbolt.com/deep-rock-galactic-survivor-review-rock-and-stone · Game8: https://game8.co/articles/reviews/deep-rock-galactic-survivor-review · Gamesear: https://www.gamesear.com/reviews/deep-rock-galactic-survivor-review-version1-is-it-worth-playing · PC Gamer: https://www.pcgamer.com/games/roguelike/deep-rock-galactic-survivor-review
33. TechRaptor, DRG:S biyom rehberi: https://techraptor.net/gaming/guides/deep-rock-galactic-survivor-biomes-guide · PCGamesN 1.0: https://www.pcgamesn.com/deep-rock-galactic-survivor/1-0-launch · SteamDB yama notu: https://steamdb.info/patchnotes/16205377
34. Fextralife, Hades Endings: https://hades.wiki.fextralife.com/Endings · TrueAchievements: https://www.trueachievements.com/game/Hades/walkthrough/5
35. GameSkinny, Mirror of Night iadesi: https://www.gameskinny.com/tips/how-to-reset-the-mirror-of-night-in-hades/ · Prima Games, Mirror: https://primagames.com/gaming/hades-guide-mirror-of-night-upgrades-fated-list-of-prophecies
36. HoloCure Wiki, Stage: https://holocure.wiki.gg/wiki/Stage · HoloCoin: https://holocure.wiki.gg/wiki/HoloCoin · Samurai Gamers yükseltme listesi (0.6): https://samurai-gamers.com/holocure/upgrade-list-2/
37. VS Wiki, Flower Wall: https://vampire.survivors.wiki/w/Flower_Wall
38. VS Wiki, Level up: https://vampire.survivors.wiki/w/Level_up
39. itch.io, VS yorumları (seviye anekdotu): https://itch.io/post/5320326 · https://poncle.itch.io/vampire-survivors/comments
40. Game Brain, Survivor.io kullanıcı yorumları: https://gamebrain.co/game/survivor-io
41. Destructoid, VS tüm aşamalar ve açılışları: https://www.destructoid.com/all-stages-and-how-to-unlock-them-in-vampire-survivors/ · BlueStacks aşama rehberi: https://www.bluestacks.com/blog/game-guides/vampire-survivors/vps-stages-guide-en.html
42. TV Tropes, VS YMMV (Library grind notu): https://tvtropes.org/pmwiki/pmwiki.php/YMMV/VampireSurvivors
43. Wireframe, VS incelemesi: https://wireframe.raspberrypi.com/articles/vampire-survivors-review-an-almost-perfect-action-rpg-with-endless · The Outer Haven: https://www.theouterhaven.net/2022/10/vampire-survivors-review/
44. PlayStation Country, Brotato: Abyssal Terrors: https://www.playstationcountry.com/brotato-abyssal-terrors-dlc-ps5-review/ · PCGamesN: https://www.pcgamesn.com/brotato/coop-update-dlc
45. GameSpew, HoT incelemesi: https://www.gamespew.com/2025/10/halls-of-torment-review/
46. Hardcore Gamer, VS incelemesi (hikâye): https://hardcoregamer.com/reviews/review-vampire-survivors/428995/ · God is a Geek, VS: https://www.godisageek.com/reviews/vampire-survivors-review/
47. Steam mağaza ekran görüntüleri (ölçüm kareleri, appdetails API ile listelendi): VS https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1794680/ss_6c55afe36be2a7784bf18cb9b3218321ae2d10e5.1920x1080.jpg · Brotato https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1942280/ss_79be0eea0299da76bc50cef160fb669509f74e0b.1920x1080.jpg · HoT https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2218750/ss_75fc37b9c2a3b30c01c03d2f3cb86cf6a754ccc2.1920x1080.jpg · 20MTD https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1966900/ss_0ee0797519f432d01614ff20027ccbf4568255b7.1920x1080.jpg · DRG:S https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2321470/ss_7580f5af5c21da17f7b19b92ca6c6acf8ffb4776.1920x1080.jpg
48. VS Wiki, Zombie: https://vampire.survivors.wiki/w/Zombie · Move Speed: https://vampire.survivors.wiki/w/Move_Speed
49. AppGamer, VS yatay görünüm: https://www.appgamer.com/vampire-survivors/can-you-play-this-game-in-landscape-view · TouchArcade, VS mobil incelemesi: https://toucharcade.com/2022/12/09/vampire-survivors-mobile-review-controller-cloud-save-sync-dlc-unlock-iphone-ipad-pro/ · App Store: https://apps.apple.com/gb/app/id6444525702
50. Gamereactor, VS dokunmatik kontroller: https://www.gamereactor.eu/vampire-survivors-now-has-touch-controls-1221203/
51. Bleeding Cool, DRG:S Masteries güncellemesi (ayarlar): https://bleedingcool.com/games/deep-rock-galactic-survivor-releases-new-masteries-update · PatchTracker: https://patchtracker.gg/deep-rock-galactic-survivor/update-03-masteries
52. Checkers devlog (bağımsız prototip, dinamik zoom): https://will9371.itch.io/checker/devlog/450766/more-dynamic-progression
53. GDevelop forumu, ekran dışı doğuş: https://forum.gdevelop.io/t/make-an-object-spawn-outside-the-screen/38634

Not: Fandom VS wiki'si ve HoT wiki'si otomatik okumaya kapalıydı (402/401). VS için güncel topluluk wiki'si (vampire.survivors.wiki)
kullanıldı. HoT blessing fiyatları ve DRG:S yükseltme fiyatları bu yüzden doğrulanmadı.
