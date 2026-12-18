---
title: Survivor (Mülakat) silah rolleri — tür taksonomisi, başlangıç silahı rolü, bizim set matrisi ve persona farkı
owner: research-analyst
status: draft
updated: 2026-12-18
---

# Survivor silah rolleri: tür taksonomisi ve bizim set

Amaç: Mülakat Günü silah setini yeniden tasarlarken karar tablosu. Kaynak oyunlardan **yalnız mekanik** alınır; ad,
karakter, görsel ve seviye kopyalanmaz. Bizim sayılar `game/src/data/wd.json`, `pd.json`, `evos.json`, `kits.json`,
`persona.json`, `modes.json` (`aims.skill`) ve `game/src/systems/weapons.ts`, `projectiles.ts`'ten okundu (2026-12-18).
Kod ve veri değişmedi, bot koşulmadı. **Tahmin** yazan her şey ölçülmemiştir. Önceki iş: `2026-12-17-survivor-mechanics-gap.md` §2.A (nişan).

---

## 1. Tür taksonomisi: 12 desen

Örnekler VS (Vampire Survivors) ana oyun silahlarıdır [1–5]; "Türdeş" sütunu aynı rolün başka oyundaki karşılığı.
"Evrim" sütunu **niteliksel** değişimdir (sayı artışı değil).

| Desen | Görev | Tipik sayılar (VS taban) | Evrimde niteliksel değişim | Türdeş |
| --- | --- | --- | --- | --- |
| Yatay kırbaç | kalabalık (yan hat), savunma | 10 hasar, 1,35 sn, ek vuruş karşı yöne [3] | vuruş **can çalar** ve kritik açar: saldırı silahı savunma aracına döner [2] | HoT kılıçlı karakterin bakış yönü savuruşu [7] |
| Bakış yönü bıçak | tek hedef / hat, **elle nişan** | 6,5 hasar, çok hızlı [1] | **bekleme kalkar**, kesintisiz akış: ritim değil sürek [2] | 20MTD tabancası (elle nişan, şarjör) [9] |
| Yay (balta) | kalabalık (yukarıdan düşen), alanla ölçeklenir | 20 hasar [1] | yay **sarmala** döner, sınırsız deler [2] | — |
| Bumerang | hat, gidiş+dönüş çift vuruş | 5 hasar, en yakına nişan [1] | kritik ve dönüş deseni büyür [2] | HoT bumerang avcısı [7] |
| Yörünge | savunma (yakın bölge), kalabalık | 10 hasar [1] | **kesintisiz yörünge** (aralıksız): pencereli savunma kalıcı kalkana döner [2] | — |
| Aura | savunma + kalabalık, yakın | 5 hasar, itme dirençini düşürür [1] | **iyileşme bağlanır**: iyileştikçe hasar büyür (+1/60 can, tavan +60) [5] | Brotato yakın dövüş sınıfı [8] |
| Rastgele vuruş | kalabalık, uzak, "bedava" hasar | 15 hasar [1] | vuruş **çift** düşer [2] | — |
| Zemin alanı | bölge inkârı, kalabalık | 10 hasar [1] | birikintiler **oyuncuya doğru sürünür ve büyür**: sabit tuzak hareketli kalkana döner (40 hasar, 4 adet, tavan 30) [4] | — |
| Sekme | kalabalık, ekranda dolaşan | 10 hasar, deler ve seker [1] | sekmede **patlar** [2] | atasın Tadil B'si (bizde) |
| En yakın atış | tek hedef, güvenilir başlangıç | 10 hasar, en yakına [1] | **bekleme kalkar** [2] | 20MTD bütün silahları (elle) [9] |
| Delen hat | tek hedef → hat, boss | 20 hasar, rastgele düşmana [1] | dev, delen, yavaş mermi [2] | 20MTD arbalet (şarjla delme) [9] |
| Ekran temizleyen nova | acil durum, kalabalık sıfırlama | "görüş alanındaki her şeyi siler" [1] | toplanan puanları da çeker [2] | bizde ulti bu rolü tutuyor |

**Ders:** VS'de evrim ya **sınırlamayı kaldırır** (bekleme yok, pencere yok, delme sınırı yok) ya da **rol değiştirir**
(saldırı → can çalma, tuzak → hareketli kalkan). Sayı artışı tek başına evrim değildir.

## 2. Başlangıç silahının rolü

| Oyun | Başlangıç silahı | Silah yuvası | Evrim çabası | Persona farkı nereden |
| --- | --- | --- | --- | --- |
| VS | karaktere bağlı tek silah, sonra herkes her silahı alır [1] | 6 | tam kademe (8) + eş pasif + **10:00 sonrası** boss sandığı (bazı aşamalarda istisna) [2] | karakter başına küçük stat bonusu + başlangıç silahı [1] |
| Brotato | karaktere bağlı **seçim listesi** (ör. bir karakter 8 bıçak türünden birini seçer) [10] | 6 (karaktere göre 1–24) [8] | evrim yok; iki aynı silah bir üst kademeye **birleşir** [8] | **sınıf yasağı ve çarpan**: bir karakter yakın dövüş silahı tutamaz, menzilli hasarı artar, canı az büyür [10] |
| Halls of Torment | karaktere **sabit** ana silah; seviye atlama yeni silah vermez, stat/trait verir [7] | ana silah + yetenekler | yetenek iki kez yükselir: T3 ve T6 trait sonrası [11] | silah = karakter; bir karakterin silahı hiç kritik vurmaz, hasarı vurduğu düşmanlara böler [7] |
| 20MTD | run başında karakter + silah **ayrı** seçilir [9] | 1 silah | silah 20. seviyede 3 benzersiz evrimden birini seçtirir [9] | karakter yeteneği; silah ayrı eksen [9] |

**Başlangıç silahının hasar payı (tahmin, ölçülmedi; VS yuva sayısından ve oyuncu sesinden):**

| Dakika (VS 30 dk) | VS | HoT | Bizde karşılığı (10 dk run) |
| --- | --- | --- | --- |
| 1 | ~%100 (tek silah) | ~%100 | 09:00–09:30 |
| 10 | ~%15–35; evrimliyse üst uç | çoğunluk (ana silah) | ~13:30 |
| 20 | ~%10–25 | çoğunluk | ~16:30 |

Oyuncu sesi tahmini destekliyor: aura türü başlangıç silahı "erken iyi, geç kötü", 10 dk sonra düşman gücünün gerisinde
kalıyor [12, 13]; en yakın atışlı başlangıç "başta iyi, ortada dağılır" [13]. Yani türde başlangıç silahı **ilk dakikaların
güvencesi**, run'ı tek başına bitirmez; kimliği karakter statı ve evrim tarifi taşır. Bizde 4 yuva → eşit pay %25.

## 3. Bizim set (lazer çıktıktan sonra)

**Okuma notu:** DPS = hasar × adet / bekleme (persona `cdMul`, stat basamağı, pasif hariç). Alan silahında "düşman başına".
Yörüngede aynı düşmana 0,4 sn kapısı var (tavan = hasar / 0,4). Legacy izi 0,4 sn'de bir vurur ve izler **üst üste biner**.
Nişan Survivor'da `aims.skill` (Ataş, Kartvizit, Latte bakış yönüne; geri kalan `auto`).

### 3.1 Ortak havuz

| Silah | Desen | Hedefleme | DPS kademe 1 | DPS kademe 3 | Evrim (eş pasif) |
| --- | --- | --- | --- | --- | --- |
| Ataş (atas) | bakış yönü bıçak | bakış yönü (auto: en yakın) | 11 tek, delme 1 | 135 (3 ataş), delme 3 | **yok** |
| Çay (cay) | aura r24 | kendisi | 6 / düşman | 20 / düşman, r42 | Semaver 28 + yavaşlatma, r60 (Tepsi) |
| Post-it (postit) | yörünge, 2 not | kendisi | tavan 17,5 / düşman | tavan 40, 5 not | **yok** |
| Kaşe (kase) | rastgele vuruş r14 + 1 sn sersem | ekrandaki rastgele düşman | 7,5 | 79 (3 damga), r24 | **yok** |
| Yaka Kartı (kart) | yatay kırbaç 44 px | bakış yönü | 11 hat | 38, iki yön 62 px | Yönetici Kartı 65, 86 px, sersem (Terfi Hırsı) |
| Kartvizit (kartvizit) | bumerang | bakış yönü (auto: rastgele yön) | 15, delme 2 | 100, delme 3 | Altın Kartvizit 160, sınırsız delme (Rahat Ayakkabı) |
| Excel (excel) | zincir 3 hedef | en yakından | 19 toplam | 117 (7 halka) | Pivot 448 (14 halka) (Çift Espresso) |
| Kariyer Postu (post) | kalabalığa düşen alan r26, 0,8 sn gecikme | en kalabalık | 6,7 | 57 | Viral 69 + çocuk post (Profesyonel Ağ) |

Not: `kits.json sharedOut` Kartvizit'i ortak havuzdan çıkarıyor (Serkan'ın başlangıcı). Pratikte ortak havuz **7 silah**.

### 3.2 İmzalar

| Silah (persona) | Desen | Hedefleme | DPS 1 | DPS 3 | Evrim (eş pasif) |
| --- | --- | --- | --- | --- | --- |
| Latte (Pınar) | yay + iniş buzu (yavaş 0,35) | **bakış yönü 95 px** (auto: en yakın) | 11, r14 | 129 (3 bardak), r22 | Venti 280 (Çift Espresso) |
| Faks (Mahmut) | kendinden halka r40, itme 110 | kendisi | 12 / düşman | 44, r58 | Telgraf 47, r74, itme 170 (Geniş Monitör) |
| Legacy (İbrahim) | zemin izi r18, %45 yavaşlatma | ayak dibi | iz başına 12,5; ~2,7 iz → yerinde ~34 | iz başına 27,5; ~12,5 iz → yerinde **teorik ~340** | Monolit: iz başına 40, ~35 iz (Tepsi = can yenileme) |
| Hallederiz (Serkan) | en yakın atış + patlama r16, %20 boşa | en yakın | 11 (~9 net) | 110 | Hallettik 240, ıska yok (Terfi Hırsı) |
| Sessize Al (Hale) | kendinden dalga r52 + yavaşlatma | kendisi | 8,9 / düşman | 28, r72 | Rahatsız Etmeyin 38, r100 (Geniş Monitör) |
| Gruba Yaz (Hüseyin) | zincir, her halkada +%15 | en yakından | 23 toplam | 192 | Herkese Yanıtla 580 (12 halka) (Profesyonel Ağ) |
| Lodos (Erhan) | delen hat 80×32 + savurma | en yakın (T26: koni) | 17 hat | 54 | Poyraz 77, 150×56 (Rahat Ayakkabı) |
| Kopyalar (Mehmet) | geçici aura kopyalar, r24 | rastgele konum | 15,6 / kopya | 36 / kopya, ~5 eşzamanlı | Ajans 49 / kopya, 5 kopya (Terfi Hırsı) |
| Avuç İçi (Timur) | en yakın atış + %40 sıçrama, sersem | en yakın, boss önce | 17 | 148 | Tek Ders 424 (Tepsi) |
| Gül (Nuri) | en yakın atış + 0,8 sn büyü | en yakın | 5,6 | 57, delme 2 | Buket 200 (Çift Espresso) |
| Tepsi Turu (Murat) | yörünge + itme | kendisi | tavan 20 / düşman | tavan 45 | Çay Ocağı tavan 55, 2 halka (Rahat Ayakkabı) |

### 3.3 Desen kapsaması (Survivor, lazer yok)

| Desen | Ortak havuz | İmza | Durum |
| --- | --- | --- | --- |
| Yatay kırbaç | Yaka Kartı | — | tamam |
| Bakış yönü bıçak | Ataş | — | tamam (evrimi yok) |
| Yay | — | Latte | ortak havuzda **yok** |
| Bumerang | (Kartvizit, yalnız Serkan) | Kartvizit | ortak havuzda fiilen **yok** |
| Yörünge | Post-it | Tepsi Turu | **ikiz** |
| Aura / kendinden halka | Çay | Faks, Sessize Al | **üçüz** (üçü de "etrafa dalga") |
| Rastgele vuruş | Kaşe | (Kopyalar konumu) | tamam (evrimi yok) |
| Zemin alanı | — | Legacy | ortak havuzda **yok** |
| Sekme | — | — | **yok** (yalnız Ataş Tadil B) |
| Zincir | Excel | Gruba Yaz | **ikiz** (aynı hasar ve halka dizileri: 10/14/20, 3/4/7) |
| En yakın atış | (Ataş auto) | Hallederiz, Avuç İçi, Gül, Lodos | **dörtlü**: imzaların yarısı aynı desen |
| Delen hat | — | Lodos | ortak havuzda **yok** (lazer gitti) |
| Kalabalığa alan | Kariyer Postu | — | tamam |
| Ekran temizleyen nova | — | — | silahta yok; ulti kısmen karşılıyor |

### 3.4 Evrim eşleri

| Pasif | Eş silahlar | Not |
| --- | --- | --- |
| Çift Espresso | Excel, Latte, Gül | |
| Tepsi (can yenileme) | Çay, Legacy, Avuç İçi | |
| Terfi Hırsı | Yaka Kartı, Hallederiz, Kopyalar | |
| Rahat Ayakkabı | Kartvizit, Lodos, Tepsi Turu | |
| Profesyonel Ağ | Kariyer Postu, Gruba Yaz | |
| Geniş Monitör | Faks, Sessize Al | lazer çıkınca **ortak havuzda eşi kalmadı** |

Evrimsiz ortak silah: Ataş, Post-it, Kaşe (8'in 3'ü). Survivor hedefi run başına ~1 evrim olduğundan (survivor-mode §4.3)
bu üçü run sonunda sabit kalır. Ayrıca `survivor-mode.md` §4.4 B2 birleşimi lazere bağlı: güncellenmeli. Erhan'ın
`kits.json yakin` listesinde lazer var; Mahmut ve Timur'un `yasak` listesinde de: lazer çıkınca boş kalırlar.

## 4. Persona farkı: neden İbrahim %55–63, Pınar/Mahmut %13–37?

Önce canı ayıralım (etkin can = can / alınan hasar çarpanı):

| Persona | Can | Alınan hasar | Etkin can | Hız | Başlangıç | Basamak | Ulti |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Pınar | 125 | 0,9 | **139** | 62 | Latte (bakış yönüne yay) | hız +%1,7 (tavan %20) | zaman yavaşlar |
| Mahmut | 100 | 1,5 | **67** (+1 diriliş %35) | 52 | Faks (r40 halka) | can +4 (tavan 40) | 3 sn dokunulmaz |
| İbrahim | 84 | 0,9 | **93** | 54 | Legacy (iz) | **bekleme −%1,7 (tavan %20)**, `cdMul` 0,92 | son 5 sn hasarı geri al + donma |

İbrahim Pınar'dan daha kırılgan. Fark canda değil, silahta ve kitte. **Hipotezler (sıralı, ölçülmedi):**

1. **Legacy türün en güçlü savunma deseni:** kovalanan oyunda her düşman ayak izinden geçer. İz 0,4 sn'de bir vurur,
   içindekini ~%45 yavaşlatır (`bugSpeed` 0,55) ve izler üst üste biner. Kovalayanın temas hızı düşer; dar alanda ya da
   dururken hasar katlanır. Latte ise Survivor'da **bakış yönüne** düşer: kaçarken önüne iner, kovalayana değil.
   Faks r40 halka itiyor ama itilen geri gelir; Mahmut en yavaş ve etkin canı en düşük.
2. **Bekleme yığını:** `cdMul` 0,92 × basamak (tavan 0,80) ≈ 0,74. İz sayısı 1/bekleme ile artar: **~%35 daha çok iz**.
   Pınar'ın basamağı hız, Mahmut'unki can: ikisi de hasar çarpanı değil.
3. **Evrim ve yakın silah yolu:** Legacy'nin eşi Tepsi (can yenileme) evrimi kovalarken bile **can verir**. İbrahim'in
   yakın silahları Excel (ortak havuzun en iyi ölçekleneni: 117 → 448) ve Post-it (savunma yörüngesi). Pınar'ın yakınları
   Çay (en zayıf ölçek: 20) ve Kariyer Postu (57, yavaş bekleme).
4. **Ulti:** "Yedekten Dön" son 5 sn hasarı geri alır: run'da ikinci can barı gibi.

**Ayırt edici deney (Bedo/QA, kapı ile):** (a) İbrahim'e Latte, Pınar'a Legacy başlat; (b) İbrahim `cdMul` 1 ve basamak
kapalı; (c) Legacy iz birikimini tavanla (ör. en çok N iz). Hangi değişiklik farkın çoğunu kapatırsa hipotez odur.
Karne E'nin hasar dökümü (`GameScene.stats`) imza payını zaten ölçüyor: bot çıktısına 13:30 ve 18:00 kesiti eklenirse
Bölüm 2'deki tür payıyla doğrudan kıyaslanır.

---

## 5. Bulgular (karar için, 8)

1. **İmzaların yarısı aynı desen.** Hallederiz, Avuç İçi, Gül, Lodos (auto) "en yakına N mermi + küçük etki". Kimlik
   etkide (büyü, sersem, ıska), desende değil. Yeniden tasarımda her imza **farklı bir desen** almalı (P1).
2. **Excel ile Gruba Yaz ikiz:** hasar ve halka dizileri birebir aynı, Gruba Yaz'da +%15 büyüme var. Hüseyin'in imzası
   ortak havuzdaki bir silahın güçlü sürümü; ikisi aynı run'da gelirse kimlik bulanır (P1).
3. **Kendinden halka üçüz:** Çay, Faks, Sessize Al aynı çemberi çiziyor; Post-it ile Tepsi Turu da ikiz yörünge (P2).
4. **Ortak havuzda dört desen yok:** zemin alanı, sekme, delen hat (lazer gidince), yay. Türde zemin alanı ve sekme
   "kalabalık" rolünün ana taşıyıcısı [1, 4]. En az ikisi ortak havuza girmeli (P1); ekran temizleyen nova ulti'de kalsın.
5. **Evrimsiz üç ortak silah ve eşsiz pasif.** Ataş, Post-it, Kaşe'nin evrimi yok; Geniş Monitör ortak havuzda eş
   bulamıyor. 4 yuvalı, ~1 evrimli run'da bu, kartı "ölü seçim" yapar (P1, ucuz: eşleme veride).
6. **Evrimlerimiz çoğunlukla sayı artışı.** Venti, Telgraf, Pivot, Ajans, Tek Ders "daha çok, daha sert". Türde evrim
   ya sınırı kaldırır ya rol değiştirir [2, 4, 5]. İyi örneklerimiz: Altın Kartvizit (bumerang + sınırsız delme),
   Semaver (yavaşlatma), Çay Ocağı (ikinci halka). Kalan evrimlere tek **niteliksel** kural eklenmeli (P2).
7. **İbrahim farkı silahtan:** etkin canı Pınar'dan düşük; Legacy'nin üst üste binen yavaşlatıcı izi + bekleme yığını +
   can yenilemeli evrim eşi. İmzaları "aynı rol bütçesine" çekmeden önce Bölüm 4 deneyi koşulsun (P1, ölçüm).
8. **Başlangıç silahı rolü:** türde imza ilk dakikaları taşır, 10. dakikadan sonra payı ~%15–35'e iner (tahmin);
   kimliği stat + evrim taşır [1, 7, 10]. Bizde hedef: imza payı 09:00–10:30 ≥ %60, 18:00'de %20–40 (tahmin, karne ile ölç).

## 6. Yapmayalım

- Silah yuvasını 6'ya çıkarmak: telefonda efekt kalabalığı (survivor-mode §4.1 kararı).
- HoT gibi "seviye atlama silah vermez": tür sözleşmemiz kart seçimi; yalnız imza kimliğine bu kadar ağırlık vermeyelim.
- 20MTD gibi elle nişan: tek parmak kuralı.

## 7. Açık sorular (Cenk/CEO)

1. Her imza farklı desen mi alsın (Bulgu 1), yoksa etkiyle ayrışmak yeterli mi?
2. Gruba Yaz zincir kalacaksa Excel ortak havuzdan çıksın mı, desen mi değişsin?
3. Ortak havuza hangi iki desen: zemin alanı + sekme önerim; delen hat Lodos'ta kalsın.
4. Persona farkı için hedef bant: her persona 18:00'e %35–55 mi?

## 8. Karakter–imza silahı kimlik bağı

Cenk imzaları açtı (ad, tip, tasarım, çalışma şekli). Bu bölüm yalnız ilke ve uyum durumunu verir. Silah önerisi
Designer'ın işi.

### 8.1 Türden ilkeler

| Oyun | Bağ nereden | Pasif/stat imzayla nasıl çalışıyor |
| --- | --- | --- |
| VS | gevşek: her karakterin "kendine özgü başlangıç silahı ve pasif bonusu" var [14] | bonus çoğu zaman silahtan bağımsız ekonomi: büyücü karakter: değnek + 5 seviyede bir +%10 XP, tavan +%30 [15] |
| HoloCure | **kişilik/şöhret**: ana silah yalnız o karaktere ait, yanında 3 yetenek + özel saldırı [16] | tavanda silah "uyanır": yeni görünüm ve ek özellik [17]; yetenekler ana silahı destekler [18] |
| DRG: Survivor | **meslek/sınıf**: sınıf silah havuzunu belirler, alt sınıf başlangıç silahını ve statı değiştirir (ör. +%10 hız, +20 can) [19] | stat sınıf rolüne bağlı: en çok canlı sınıf yavaş ve zırhlı başlar [19] |
| Halls of Torment | **oynanış rolü**: silah = karakter, seviye atlama silah vermez [7] | silahın bir kuralı karakteri tanımlar: hiç kritik vurmaz, hasarı vurduklarına böler [7] |
| Brotato | **kural**: karakter bir oyun kuralını bozar; yakın dövüş yasağı + menzilli hasar artışı [10]; 40+ karakter "farklı strateji" ister [20] | stat, yasak ve imza aynı yönü gösterir [10] |

**İlkeler (karar için):**

1. **Bağ üç katmanda kurulur:** nesne/meslek (ne taşır), kişilik (nasıl davranır), rol (sahada ne iş görür). Türde en
   akılda kalanlar, silahın **çalışma kuralının** kişiliği anlattığı karakterler (HoT, Brotato) [7, 10]. Yalnız nesne
   bağı (VS) yeterli ama sığ.
2. **İmza yalnız ona ait olmalı** (HoloCure) [16]. Bizde `only` alanı var; dört imza ortak havuzla desen paylaşıyor (Bölüm 3.3).
3. **Stat/pasif imzayla aynı yönü göstermeli** (DRG:S, Brotato) [10, 19]. VS'deki gibi bağımsız bonus işler ama
   kimlik katmaz [15].
4. **Kısıt kimlik yaratır:** yasak silah sınıfı (Brotato) [10]. Bizde `kits.json yasak` var, metni de mizah taşıyor.
5. **Tavan anı karakterin "olgun" hali olmalı:** görünür dönüşüm + yeni özellik (HoloCure) [17]. Evrimlerimiz bunu
   görselde yapıyor; kuralda çoğu yapmıyor (Bulgu 6).

### 8.2 Persona × imza uyumu (mevcut durum)

Kişilik: `story-bible.md` (Kim, İster/Korkar) ve `persona.json` (`txt`). Puan: **G** güçlü · **O** orta · **Z** zayıf.

| Persona | Kişilik (kısa) | İmza deseni | Nesne/meslek | Kişilik | Desen özgünlüğü | Stat imzayla aynı yönde mi | Genel |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Ice Latte Pınar | yeni mezun; görünür olmak ister, sınırı korur, "story"siz günden korkar | yay + iniş buzu | G (elindeki latte) | O ("sınırı buzdan" var, görünürlük yok) | O | Z (hız/XP, silahla ilgisiz) | **O** |
| EYT Mahmut | bilmiş, kaprisli; huzur ve "kimse dokunmasın" ister | kendinden itme halkası | G (kıdem, eski teknoloji) | G (itme = dokunma bana) | **Z** (Sessize Al ile aynı) | O (diriliş kişilikle uyumlu, silahla değil) | **O** |
| Demirbaş İbrahim | demirbaş yazılımcı; sistem ayakta kalsın, kodu kimse ellemesin | ayak izi zemini, yavaşlatır | G | G (geride bırakılan borç herkesi yavaşlatır) | G (havuzda tek) | G (bekleme imzayı büyütür; fazla güçlü, Bölüm 4) | **G** |
| Hallederiz Serkan | kopil danışman; kısa yol ister, iş yapmaktan korkar | en yakına balon, %20 boşa | G (söz, network) | G (söz tutulmaz: ıska kuralı) | **Z** (en yakına at) | O (mıknatıs network'le uyumlu) | **O** |
| Neyse Hale | bıkkın; sessizlik ve 18:00 ister, "bir dakikan var mı"dan korkar | kendinden yavaşlatan dalga | G | G (bildirime ×2) | **Z** (Faks ile aynı) | G (bildirim bağışıklığı) | **O** |
| Kurumsal Hüseyin | tutanak, görünürlük, zincirin son halkası olmak ister | büyüyen zincir | G | G (iletildikçe büyür) | **Z** (Excel ile ikiz) | O (dondurma bağışıklığı) | **O** |
| Lodos Erhan | havaya fısıldar; Cuma deploy'undan korkar, sezer | delen rüzgâr hattı + savurma | G (lakap = silah) | O (sezgi statta, silahta değil) | O (T26 koniyle G) | O (boss +%20, olay sezgisi) | **O** |
| Ajan Mehmet | kayıt ve gizlilik ister, kayıtsız olaydan korkar | geçici kopya auraları | O | O (dublör var, kayıt yok) | G (havuzda tek) | O (eğilip atlatma) | **O** |
| Sensei Timur | acele etmez, sükûnet ister, telaştan korkar | en yakına darbe + sıçrama | O (usta) | **Z** (desen sükûneti anlatmıyor; statta ve Tadil C'de var) | **Z** (en yakına at) | G (dururken +%40) | **Z** |
| Don Juan Nuri | hayranlık, sahne ister, fark edilmemekten korkar | en yakına gül + büyü | G | O (büyü var, "sahne" yok) | **Z** (en yakına at) | G (yalakalar onun için savaşır) | **O** |
| Murat Bey | çaycı mentor; ölçer, görülmekten korkar | yörünge + itme | G (tepsi) | O (her yerde, görünmez: desende yok) | **Z** (Post-it ile ikiz) | G (çay ×2) | **O** |

**Kişilikle bağı zayıf ya da deseni sırıtan imzalar:**
- **Faks ve Sessize Al aynı desen** (kendinden halka). İkisi de kişiliğe uyuyor; sorun ayrışmamaları.
- **Avuç İçi ve Gül sıradan "en yakına at".** Timur'un sükûneti silahta değil statta. Nuri'nin "sahne"si silahta yok. Hallederiz de aynı desende.
- **Gruba Yaz ortak havuzdaki Excel'in ikizi.** Kişilik bağı güçlü, desen ödünç.
- **Tepsi Turu, Post-it'in ikizi.** Murat'ın "görünmeden her yerde" kişiliği desende yok.
- **Pınar'ın stat basamağı imzasıyla ilgisiz** (hız). Görünürlük ve "story" kişiliği silahta yok.
- **İbrahim tek "üç katmanı da tutan" persona.** Aynı zamanda en güçlüsü (Bölüm 4). Kimlik bağı güçlü olunca güç bütçesi ayrıca denetlenmeli.

## Kaynaklar

1. VS Wiki, Weapons (taban hasar, davranış): https://vampire.survivors.wiki/w/Weapons
2. VS Wiki, Evolution (kural, 10:00 eşiği, eşler): https://vampire.survivors.wiki/w/Evolution
3. VS Wiki, Whip: https://vampire.survivors.wiki/w/Whip
4. VS Wiki, La Borra (zemin alanı evrimi): https://vampire.survivors.wiki/w/La_Borra
5. VS Wiki, Soul Eater (aura evrimi): https://vampire.survivors.wiki/w/Soul_Eater
6. VS, oyuncu sesi (başlangıç silahları geç oyunda): https://steamcommunity.com/app/1794680/discussions/0/3201496371571659425/
7. PC Gamer, HoT incelemesi (seviye atlama silah vermez): https://www.pcgamer.com/au/games/action/halls-of-torment-review/ · PC Invasion, HoT karakterleri: https://www.pcinvasion.com/?p=374208 · God is a Geek, HoT: https://www.godisageek.com/reviews/halls-of-torment-review
8. Brotato Wiki, Weapons (kademe, birleşme, yuva): https://brotato.wiki.spellsandguns.com/Weapons
9. 20MTD Wiki, Weapons (silah sayıları, 20. seviye evrim): https://20minutestilldawn.wiki.gg/wiki/Weapons · Revolver: https://20minutestilldawn.wiki.gg/wiki/Revolver
10. Brotato Wiki, Ranger (sınıf yasağı, çarpan): https://brotato.wiki.spellsandguns.com/Ranger · Brotato Tier List (başlangıç seçimi, oyuncu sesi): https://rogueranker.com/brotato-tier-list/
11. Steam, HoT yetenek yükseltmesi (oyuncu sesi, T3/T6): https://steamcommunity.com/app/2218750/discussions/0/4845401032850837651
12. Steamah, VS başlangıç silahı rehberi: https://steamah.com/vampire-survivors-beginners-weapon-guide/
13. Steam, VS silah tartışmaları (oyuncu sesi): https://steamcommunity.com/app/1794680/discussions/0/5287792084469997052 · https://steamcommunity.com/app/1794680/discussions/0/3768984079240981667
14. VS Wiki, Characters: https://vampire.survivors.wiki/w/Characters
15. VS Wiki, büyücü karakter sayfası (başlangıç + bonus sayıları): https://vampire.survivors.wiki/w/Imelda_Belpaese
16. HoloCure Wiki, Weapon (ana silah yalnız o karaktere): https://holocure.wiki.gg/wiki/Weapon · Skill: https://holocure.wiki.gg/wiki/Skill
17. HoloCure Wiki, Awakened: https://holocure.wiki.gg/wiki/Awakened
18. Samurai Gamers, HoloCure karakter tier listesi (oyun tarzı grupları): https://samurai-gamers.com/holocure/best-character-tier-list/ · başlangıç silahı listesi: https://samurai-gamers.com/holocure/character-starter-weapon-list
19. TechRaptor, DRG:S sınıf rehberi: https://techraptor.net/gaming/guides/deep-rock-galactic-survivor-classes-guide · DRG Wiki, Survivor ekipmanı: https://deeprockgalactic.wiki.gg/wiki/Survivor:Equipment · PCGamesN: https://www.pcgamesn.com/deep-rock-galactic-survivor/classes
20. Gamespress, Brotato 1.0 basın bülteni: https://www.gamespress.com/Brotato-10-Release
