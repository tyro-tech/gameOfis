---
title: His, sunum, font ve "ulti" — Ar-Ge raporu (Kart T2)
owner: research-analyst
status: draft
updated: 2026-12-01
---

# His, sunum, font ve ulti (Kart T2)

Hazırlayan: Ar-Ge & Pazar Analisti (Kurumsal Hüseyin). Kapsam: vuruş hissi ve sunum, Katana Zero'dan üç şey (yavaşlatma, lafı kesme, ışık), ulti mekaniği, ücretsiz font/asset, grafik yol haritası denetimi. T1 raporundaki fikirler (evrim reçetesi, Tadil Onayı vb.) tekrar edilmez: [2026-12-01-genre-ideas.md](2026-12-01-genre-ideas.md).

Kurallar: köşeli parantezli numara = kaynak (sonda). **[T]** = tahmin. Örnek ad ve satırlar **örnektir, Narrative'e devredilir**; süre/oran gibi sayılar Bedo'nundur, burada yalnız sıra büyüklüğü verilir. Rakip oyunların adı, karakteri ve sanatı kopyalanmaz; yalnız mekanik/teknik uyarlanır.

## 1. Özet: en iyi 3

**#1 Ulti çubuğu, önce tek ortak ulti "Mesai Dışı" (zaman yavaşlar).** Türün manuel "büyük düğme"si kanıtlı: Hades'in God Gauge'u hasar verip alınca dolar, dolunca Call [4]; HoloCure'da her karakterin dolan sayaçlı özel saldırısı var [6]; Brawl Stars "vurdukça dolan Super"i mobilde tek düğmeyle öğretiyor [7]. Katana Zero'nun Chronos'u da sınırlı, dolan bir sayaç ve eleştirmenlerin en sevdiği öğe [1]. Bizde slow-mo kodu zaten var (`GameScene.slowmo`, boss girişinde kullanılıyor), yani ilk sürüm ucuz (M). Kişiye özel 10 ulti ikinci adım. **#2 Katana Zero usulü lafı kesme ve yanıt seçimi** (sabah Murat Bey, müdür, boss öncesi): bugün tüm ara sahneler tek yönlü; Katana Zero'nun en çok övülen tasarım öğelerinden biri bu [1][2]. **#3 Işık katmanının eksik yarısı + rakam/₺ temizliği:** saat tonu, vignette ve monitör ışığı var; eksik olan silah/efekt ışığı, slow-mo renk dili, 18:00 sonrası "fazla mesai" karanlığı ve vurgulu diyalog metni. Ayrıca **₺ işareti Pixelify'da yok** (doğrulandı), prim ve dükkânda sistem fontuna düşüyor: tek satırlık düzeltme.

## 2. Fikir kartları

### 1. Ulti çubuğu: "Mesai Dışı" (ortak ilk ulti)
- **Kanıt:** Hades: God Gauge hasar verip alınca dolar; %25'te Call, tamamı dolunca daha güçlü "Greater Call" [4]. Hades II: Hex, harcanan Magick ile dolar [5]. HoloCure: her karakterde dolan "Ready" sayaçlı özel saldırı, karaktere göre farklı bekleme [6]. Brawl Stars: öğretici metni "hedefe vurmak Super sayacını doldurur" [7]. Katana Zero: Chronos (zaman yavaşlatma) zamanla dolan sayaçla sınırlı; IGN "güçlü ama sınırlı" olduğu için en sevdiği öğe dedi (eleştirmen sesi) [1].
- **Oyuncu sesi:** survivors-like oyuncuları tam otomatiği "rahat oyun" diye savunuyor; manuel girdi "hantal" bulunursa az kullanılıyor [8]. Yani ulti tek ve seyrek olmalı, otomatik ateşin yerini almamalı.
- **Neden tuttu:** Otomatik oyunda oyuncuya tek bir "benim kararım" anı verir: kalabalık sıkıştırınca kurtuluş, boss'ta zamanlama. Dolan çubuk kendi başına gerilim üretir.
- **OF!İŞ uyarlaması:** HUD'da XP çubuğunun altında ince "Mesai Dışı" çubuğu; ticket kapattıkça ve hasar aldıkça dolar (geri dönüş hissi, Hades'teki gibi [4]). Dolunca kahraman balonla haber verir. Kullanınca 3–4 sn dünya yavaşlar, kahraman tam hızda (Chronos mantığı). Görsel: ekran soğuk mavi-gri, saat HUD'da durur gibi titrer, müzik yavaşlar (Katana Zero'da müzik de yavaşlıyor [3]). Örnek balon: "Mesai bitti. Benim için." (örnek, Narrative'e).
- **Kontrol (mobil):** oyun tek parmakla sürükleniyor; ikinci parmakla sağ altta yuvarlak düğme (≥ 56 px, H2'deki 44 px altı sorununu tekrarlamamak için). Alternatif: Ayarlar'da "ulti otomatik" (dolunca kendisi patlar; Questbound'un hibrit ayarı gibi [8]). PC: Space.
- **Kod durumu:** `GameScene.slowmo` (dt ×0,3) var; `bosses.ts:165` boss girişinde 1,6 sn kullanıyor. Kahramanı yavaşlatmanın dışında tutmak yeni iş.
- **Sistem:** `GameScene` (dt/slowmo), `UIScene` HUD, `Audio.music` hız, Ayarlar.
- **Maliyet:** M · **Risk:** (a) tek parmak kontrolü bozulur → otomatik seçenek şart; (b) slow-mo boss zorluğunu ezebilir (Bedo); (c) Kurumsal Hüseyin'e "yavaşlatma işlemez", ulti sırasında bu kural ters işler gibi görünebilir → ona ortak ulti yerine kendi ultisi (Kart 2).
- **Öncelik:** P1 · **Ölçüm:** run başına ulti kullanımı (0 ise ya görünmüyor ya hantal), ulti sonrası 10 sn içinde ölüm oranı, H3 "takılı run" oranında düşüş, playtestte "kendimi kontrol ediyor hissettim" sorusu.

### 2. Persona başına ulti (10 taslak)
- **Kanıt:** HoloCure'un özel saldırıları karakter başına farklı ve karakterin kimliğini taşıyor [6]; Brawl Stars'ta her Brawler'ın Super'i farklı, bazıları farklı yolla doluyor (hasar alarak, yakında durarak) [7].
- **Neden tuttu:** Persona seçimi stat farkından "oyun tarzı" farkına döner; açılacak personalar için güçlü vitrin.
- **OF!İŞ uyarlaması (adlar örnek, Narrative'e; süre/oranlar Bedo'ya):**

| Persona | Örnek ulti | Ne yapar | Mevcut kimlikle bağ |
|---|---|---|---|
| Ice Latte Pınar | Mesai Dışı | Zaman yavaşlar, Pınar tam hız | Hızlı, genç; ortak ultinin "sahibi" |
| EYT Mahmut | Emeklilik Dilekçesi | Kısa dokunulmazlık + iten halka | "Bir kez ölmez" ile aynı damar |
| Demirbaş İbrahim | Rollback | Son birkaç saniyede alınan hasarı geri alır | IT esprisi; dayanıklı |
| Hallederiz Serkan | Toplantıyı Ben Ayarlarım | Düşmanları bir noktaya toplar, sonra patlatır | Mıknatıs (magnet 1.4) |
| Neyse Hale | Uçak Modu | Ekrandaki bildirim düşmanlarını siler, diğerleri kısa susar | Bildirim bağışıklığı |
| Kurumsal Hüseyin | Toplu Duyuru | Ekrandaki herkese bir ileti; zincir hasar | Gruba Yaz. Not: "Herkese Yanıtla" evrim adı, "reply-all" düşman adı olarak zaten var; çakışmasın |
| Lodos Erhan | Fırtına Uyarısı | Ekranı süpüren rüzgâr, mermileri siler | Lodos silahı, boss sezgisi |
| Ajan Mehmet | Gizli Görev | Kısa görünmezlik, düşmanlar kopyalara yönelir | Kopyalar |
| Sensei Timur | Sükûnet | Durduğu sürece zaman durur | "Dururken +%40" |
| Don Juan Nuri | Bir Kahve İçelim | Yakındaki düşmanların bir kısmı kısa süre onun tarafına geçer | Yalakalar onun için savaşır |

- **Sistem:** `persona.json` (ulti alanı), yeni `systems/ulti.ts`, ikon (`ui/icons.ts`), satırlar.
- **Maliyet:** L (10 davranış + ikon + satır + denge) · **Risk:** içerik borcu; denge 10 kat. Önce 4 ana persona.
- **Öncelik:** P2 (Kart 1 telefonda onaylanınca) · **Ölçüm:** persona seçim dağılımı genişler mi; ulti kullanım sayısı personalara göre.

### 3. Lafı kes / yanıt seç (Katana Zero diyaloğu)
- **Kanıt:** Katana Zero'da konuşmalar gerçek zamanlı: yanıtlar süreli, oyuncu NPC'nin lafını her an kesebilir; kesmek Zero'yu kaba gösterir. Playtest'te yanlış seçim çok olunca geliştirici süre bitiminden sonra kısa bir "coyote time" penceresi ekledi. Seçimler ana hikâyeyi değil açıklamanın miktarını, karakterin sesini ve bazı olayları değiştirir; bir boss dövüşü yalnız belirli seçimlerle açılır [1]. Geliştirici: seçenek var ama bedeli var, çünkü insanlar sözünün kesilmesini sevmez [2]. Diyaloğu yeniden yapmaya çalışan geliştiriciler (oyuncu/geliştirici sesi) mekanizmayı ayrıca kopyalanmaya değer buluyor [9].
- **Kod durumu:** OF!İŞ ara sahneleri tek yönlü; seçim yok (`systems/cuts.ts`, `CutScene.ts`).
- **OF!İŞ uyarlaması:** Üç yerde, her seferinde en fazla 2 seçenek + "lafı kes":
  - **Sabah Murat Bey:** dinlersen günün boss'u ya da gündemi hakkında bir fısıltı (ipucu); lafını kesersen Murat Bey alınır, o gün çay ikramı yok ama sabah sahnesi hemen biter (kısa oturum dostu).
  - **Müdür sahnesi:** "Tabii, hallederim" ↔ "Bu benim işim değil" → günün kuralı küçük değişir (ör. daha çok prim / daha az düşman) [örnek, Bedo'ya].
  - **Boss öncesi:** boss konuşurken lafını kesmek → boss sinirli başlar (daha hızlı) ama ilk darbe senden. Dinlemek → boss kendi zayıflığını ağzından kaçırır.
  - Seçimler Sicil'e "tutum" olarak yazılır; 3. haftada tek bir sahne bu tutuma göre değişir.
- **Mobil not:** dokunma penceresi + coyote time şart [1]. "Ara sahneleri geç" ayarı seçimleri varsayılanla geçer.
- **Sistem:** `cuts.ts`, `CutScene.ts`, `morning.json`/`dialog.json`, Sicil.
- **Maliyet:** M (kod) + M (metin) · **Risk:** metin yükü 10 persona × sahne; ara sahneyi uzatıp 5 dk'lık mesai vaadini bozabilir → seçim yalnız 1 satırlık, süre kısa.
- **Öncelik:** P2 · **Ölçüm:** ara sahne atlama oranı düşer mi; "lafı kes" seçilme oranı (çok yüksekse sahneler fazla uzun demektir); boss öncesi seçim dağılımı.

### 4. Vurgulu diyalog metni (renk, titreme, kesilme)
- **Kanıt:** Katana Zero diyaloğu renkli/hareketli metin, bozulma ve ekran sarsıntısıyla vurgular; eleştirmenler sunumu övdü [1].
- **OF!İŞ uyarlaması:** Balon ve ara sahne metninde 3 işaret: kırmızı titrek (boss/öfke), soluk yavaş (Hale'nin "neyse"si), daktilo kesilmesi (lafı kesilince satır yarıda "—" ile kalır). Örnekler Narrative'e.
- **Sistem:** balon/ara sahne metin çizimi, `dialog.json` işaretleri. **Maliyet:** S · **Risk:** okunurluk (H1); titreme ≤ 1 px. **Öncelik:** P2 · **Ölçüm:** playtestte satırların hatırlanması; Cenk onayı.

### 5. Yavaşlatma ve vuruş dili (his paketi)
- **Kanıt:** Dead Cells vuruş geri bildirimini dövüş oyunlarından aldı: partikül, donma kareleri, yavaşlatma [10]. Vlambeer'in "Art of Screenshake" listesinde "sleep" (vuruşta duraklama), kamera tepmesi, yavaşlatma, kalıcılık var [11][12]. Vampire Survivors sandık açılışını kumar makinesi parlaklığıyla yaptı; oyuncular "ışık seli + disko" anını hatırlıyor [13].
- **Kod durumu (doğrulandı):** hit-stop yalnız boss ölünce (140 ms) ve büyük hasar alınca (50 ms); sarsıntı boss ve hasarda, Ayarlar'dan kapatılabilir (iyi); düşmana vuruşta beyaz parlama var; `pick` sesinde art arda yükselen perde var. Yok: sıradan vuruşta ses perde çeşitliliği, ölüm kalıcılığı (yerde kalan kâğıt), evrim/terfi anında "tören".
- **OF!İŞ uyarlaması:** (a) `hit` sesine küçük rastgele perde; (b) ölen düşmandan yerde birkaç saniye kalan kâğıt/kahve lekesi (havuzlu, üst sınırlı); (c) **Evrim töreni:** evrim kartı seçilince 0,5 sn slow-mo + turuncu ışık patlaması + damga sesi "ONAYLANDI" (örnek, Narrative'e). T1'deki "evrim görünür" fikrinin sunum yarısı.
- **Sistem:** `Audio.sfx`, `GameScene` fx, `shatter.ts`. **Maliyet:** S · **Risk:** kalıcı lekeler iPhone'da çizim sayısını artırır → üst sınır ve düşük alfa. **Öncelik:** P1 (c), P2 (a, b) · **Ölçüm:** evrim anı playtestte fark ediliyor mu; FPS (iPhone, `game:phone`) değişmemeli.

### 6. Işık ve renk katmanının eksikleri (Katana Zero c maddesi)
- **Kanıt:** Katana Zero'da neon ışık farklı sanatçıların işini birleştirmek için seçildi (geliştirici kendini "kötü sanatçı" diye anıyor) [1]. Hotline Miami'de çarpıcı ana renk paleti ve bölüm sonunda statik/parazit "çöküş" anı eleştirmenlerin aklında kaldı [14].
- **Kod durumu (doğrulandı):** var: saat tonu (`UIScene` `mood` dikdörtgeni: sabah mavi, 17:00 sonrası turuncu, boss'ta kırmızı), vignette dokusu, monitör ışığı (additive, `office.ts`), VHS mola ekranı.
- **Eksik olan:** (1) silah/efekt ışığı: latte sıçraması, faks halkası, sunum lazeri additive parıltı taşımıyor; (2) slow-mo ve ulti için ayrı renk dili; (3) 18:00 sonrası fazla mesai/akşam twist'inde "ışıklar kapandı" görünümü (yalnız monitör ve koridor ışığı); (4) boss evresi değişince kısa renk kayması/flash; (5) kahramanın çevresinde hafif ışık havuzu (karanlık sahnede okunurluk).
- **Sistem:** `UIScene` mood, `office.ts`, silah çizimleri, `frames.ts` (glow dokusu). **Maliyet:** S–M · **Risk:** additive katman sayısı iPhone'da doldurma oranını (fill-rate) yer [T] → doku tabanlı, shader yok (yol haritasının kendi kuralı). **Öncelik:** P1 (1, 2), P2 (3–5) · **Ölçüm:** ekran görüntüsü karşılaştırması (Hale), iPhone FPS.

### 7. Rakam ve ₺ okunurluğu (H1'in kalanı)
- **Kanıt (doğrulandı):** Pixelify Sans ve diğer 8 Google pixel fontu **₺ (U+20BA) içermiyor**; Tiny5, VT323 ve Handjet içeriyor (font dosyalarının cmap tablosu tarandı, §3). Oyunda `OF Rakam` yalnız `U+0030-003A` kapsıyor (`main.ts`); `+₺520` gibi metinlerde ₺ Pixelify'da bulunmadığı için `monospace` sistem fontuna düşer → piksel olmayan bir ₺ [canlıda göz kontrolü önerilir].
- **OF!İŞ uyarlaması:** `OF Rakam` unicode-range'ine `U+20BA` (ve gerekirse `+`, `-`, `%`) eklenir: Tiny5'te var. Sonra yol haritasındaki G6 (BitmapText HUD).
- **Sistem:** `game/src/main.ts`. **Maliyet:** S · **Risk:** yok denecek kadar az. **Öncelik:** P1 · **Ölçüm:** HUD/tutanak/dükkân ekran görüntüsü.

### 8. Balatro tarzı arayüz canlılığı (kalan kısım)
- **Kanıt:** Balatro'da sunum ürünün kendisi sayılıyor: her puan ve çarpan katmanlı animasyon ve sesle anlatılıyor, CRT dili menüden mola ekranına kadar tutarlı [15]. Geliştirici oyunun "rahatlatıcı, düşük riskli" hissettirmesini istediğini söylüyor [16].
- **Kod durumu:** kartlar `Back.Out` ile zıplayarak giriyor, tutanakta sayan rakamlar var (G4). Yok: seçili kartın eğilip büyümesi, seçimde kısa "damga" sesi + rakamın sekmesi, kart üstünde parlama geçişi.
- **OF!İŞ uyarlaması:** terfi kartına dokununca 2–3° eğilme + büyüme, seçilince "ONAY" damgası (Sicil'deki evrak dili). Ek iş değil, yol haritası madde 5'in kalanı.
- **Maliyet:** S · **Risk:** level-up açılışında takılma yasağı (kök CLAUDE.md §5) → tween sayısı az. **Öncelik:** P2 · **Ölçüm:** kart seçim süresi, Cenk telefonda his onayı.

## 3. Ücretsiz font ve asset tablosu

Türkçe sütunu: font dosyasının karakter tablosu (cmap) tarandı, `ğüşıİöçĞÜŞÖÇ` ve `₺` arandı (2026-12-01, Google Fonts'un sunduğu TTF). Lisanslar Fontsource API ve proje sayfasından doğrulandı [17][18][19][20][21].

| Ad | Lisans | Link | Nerede kullanılır | Türkçe / ₺ |
|---|---|---|---|---|
| Pixelify Sans (mevcut) | OFL 1.1 | fonts.google.com/specimen/Pixelify+Sans | Başlık, HUD harfleri | Türkçe tam · **₺ yok** |
| Tiny5 (mevcut, "OF Rakam") | OFL 1.1 | fonts.google.com/specimen/Tiny5 | Rakamlar; **₺ da buradan alınmalı** | Tam + ₺ var |
| VT323 | OFL 1.1 | fonts.google.com/specimen/VT323 | VHS mola, "sistem/terminal" satırları (Bedo, yükleme ekranı) | Tam + ₺ var |
| Handjet | OFL 1.1 | fonts.google.com/specimen/Handjet | Dar alan rozetleri, LED/tabela dili (metrobüs ekranı) | Tam + ₺ var |
| Jersey 10 / 15 | OFL 1.1 | fonts.google.com/specimen/Jersey+10 | Büyük başlık, boss intro kartı | Türkçe tam · ₺ yok |
| Micro 5 | OFL 1.1 | fonts.google.com/specimen/Micro+5 | Çok küçük etiket (yalnız masaüstü) | Türkçe tam · ₺ yok |
| Bytesized | OFL 1.1 | fonts.google.com/specimen/Bytesized | Mini etiket | Türkçe tam · ₺ yok |
| Press Start 2P | OFL 1.1 | fonts.google.com/specimen/Press+Start+2P | Önerilmez: çok geniş, "retro klişe" | Türkçe tam · ₺ yok |
| Silkscreen | OFL 1.1 | fonts.google.com/specimen/Silkscreen | **Kullanma** | **ğ ş ı İ yok** |
| DotGothic16 / Sixtyfour | OFL 1.1 | fonts.google.com | **Kullanma** | **ğ ş İ yok** |
| Departure Mono | OFL (font), site MIT | github.com/rektdeckard/departure-mono | Sicil/tutanak "dosya" dili; 11 px katları [18] | Doğrulanmadı (zip içinde) |
| monogram | CC0 | datagoblin.itch.io/monogram | Gövde pixel yazısı adayı | Sayfa Türkçeyi listelemiyor; doğrulanmadı [19] |
| Ark Pixel / Fusion Pixel | OFL 1.1 + MIT | github.com/TakWolf/ark-pixel-font | Yedek (10/12 px; 16 px kaldırıldı) [20] | Doğrulanmadı |
| Kenney Particle Pack | CC0 | kenney.nl/assets/particle-pack | Işık/duman/kıvılcım dokusu (80 dosya, 512 px; küçültüp palete indirilmeli) [21] | — |
| Phaser 3.60+ FX (Glow, Vignette, Bloom) | Phaser MIT | docs.phaser.io/phaser/concepts/fx | Yalnız boss/evrim anında kısa Glow | Yalnız WebGL; Bloom pahalı, cihazda ölçülmeli [22]. Phaser 4'te bazıları kaldırıldı [22] |

Rakam okunurluğu (H1): 5/S sorunu Tiny5 ile çözüldü (kod yorumunda kayıtlı); kalan iş ₺ ve BitmapText. Pixelify yalnız ızgarasına oturan boyutlarda (16/24/32) kalmalı (H1 önerisi, hâlâ geçerli).

**Görsel referans önerisi:** (1) **Katana Zero:** ışıkla birleştirme ve diyalog sunumu; kanıtlı ve bizim "kodla çizilen + paket" karışımımıza birebir derman [1]. (2) **Balatro:** arayüz canlılığı ve tek doku dili [15]. (3) **Papers, Please** (yol haritasında zaten var): evrak/damga dili. Hotline Miami yalnız kapsül/afiş için.

## 4. Hale'ye: yol haritası bulguları

Kaynak: kod taraması (2026-12-01, `game/src`). Canlıda göz kontrolü önerilenler "[göz]" işaretli.

**Yapılmış (kanıtıyla):**
- G1 palet + palete indirme, ölümde piksel dağılması (`systems/shatter.ts`).
- G2 16×16 ikonlar (`ui/icons.ts`), emoji yok.
- G3 9-slice çerçeveler (`ui/frames.ts`, WebGL'de NineSlice, Canvas'ta düz dikdörtgen).
- G4 saat tonu (`UIScene` `mood`: sabah mavi, 17:00+ turuncu, boss kırmızı), vignette dokusu, monitör ışığı (additive, `systems/office.ts`), sayan rakamlar (`countUp`), VHS mola.
- Hit-stop (boss ölümü 140 ms, büyük hasar 50 ms), vuruş beyaz parlaması, sarsıntı (Ayarlar'dan kapanır), kart girişinde zıplama, boss ekran dışı ok + mesafe.
- Rakam fontu: Tiny5 "OF Rakam" (5/S, 2/Z çözüldü); kalın C/Ç ayrı kuralla düzeltilmiş.

**Kalan:**
- **₺ işareti** Pixelify'da yok → sistem fontu [göz]. Engineer'a: `OF Rakam` aralığına `U+20BA`.
- G5 LimeZu dekor + Künye/credit ekranı: kodda `LimeZu` izi yok; `THIRD_PARTY_NOTICES.md` yok.
- G6 BitmapText: kodda hiç `BitmapText` yok.
- Phaser partikül: `add.particles` hiç kullanılmıyor; efektler el yapımı (`pop`, `arc`). Kâğıt uçuşması/kahve damlası yok.
- FX glow/bloom: `preFX/postFX` kullanımı yok (bilinçli olabilir; boss/evrim anı için açık).
- Silah ışığı (additive) yok; yalnız monitörler parlıyor.
- Kahramana persona renginde 1 px dış çizgi (yönergede var): kodda bulunamadı [göz].
- Kart eğilme/hover (madde 5'in yarısı) yok.
- Ölüm kalıcılığı (yerde kalan kâğıt) yok.
- Marka riski (madde 9: "in" logolu kart, yeşil balon çizimleri): bu turda kontrol edilmedi.
- G7 kapsül/key art ve G8 sanatçı: açık (bütçe kararı).

**Sıradaki seviye önerisi (v2 için):**
1. **"Işık 2":** silah ve efekt ışıkları (additive doku), slow-mo/ulti renk dili, 18:00 sonrası karanlık mod. Shader yok.
2. **"Yazı 2":** ₺ düzeltmesi → BitmapText HUD → diyalog vurgu işaretleri (Kart 4).
3. **"An 2":** evrim töreni ve ulti anı için tek kısa Glow (preFX) + Kenney partikül dokusundan 2–3 palete indirilmiş parça; iPhone'da `game:phone` ile FPS ölçümü kabul şartı.
4. Ondan sonra G5 dekor ve Künye.

## 5. Yapmayalım

- **Tam ekran bloom/CRT shader sürekli açık:** Phaser FX yalnız WebGL ve bloom pahalı [22]; iPhone kare bütçesi. Yalnız kısa anlarda.
- **Normal-map ışık (Light2D):** yol haritası zaten eledi; kodla çizilen sprite'larda maliyetli.
- **Kamera geri tepmesi otomatik ateşte:** yol haritası bilinçli kaldırdı (baş döndürür); Vlambeer tekniği [11] manuel ateş içindir. Ulti anında tek seferlik olabilir.
- **Birden fazla aktif düğme:** tür tam otomatiği "rahatlık" için seviyor; manuel girdi hantalsa kullanılmıyor [8]. Tek ulti, gerekirse otomatik seçenek.
- **Uzun dallanan diyaloglar:** 5 dakikalık mesai vaadini (T1 #14) bozar; seçim tek satır.
- **Silkscreen, DotGothic16, Sixtyfour:** Türkçe harf eksik (doğrulandı).
- **Press Start 2P:** ucuz "retro" klişesi, geniş; mobilde satır sığmaz [T].
- **Ulti adı "Reply-All"/"Herkese Yanıtla":** oyunda düşman ve evrim adı olarak var; karışır.

## 6. Açık sorular (Cenk)

1. Ulti: önce herkese ortak "Mesai Dışı" mı, yoksa doğrudan persona ultisi mi?
2. Mobilde ulti: ikinci parmak düğmesi mi, otomatik mi, ikisi de (Ayarlar) mı?
3. Diyalog seçimi hikâyeyi (3. hafta) değiştirsin mi, yoksa yalnız o günü mü?
4. Lafı kesmek "kaba" sayılıp bedel ödetsin mi (Katana Zero gibi), yoksa yalnız kısayol mu?
5. Fazla mesai/karanlık mod hikâye anı mı (akşam twist'i), yoksa her günün 18:00 sonrası mı?

## 7. Karar tablosu

| # | Fikir | Öncelik | Maliyet | Bir cümle |
|---|---|---|---|---|
| 1 | Ulti çubuğu: "Mesai Dışı" | P1 | M | Ticket kapattıkça dolan çubuk; dolunca 3–4 sn zaman yavaşlar, kahraman tam hızda. |
| 2 | Persona ultileri (10 taslak) | P2 | L | Her personaya kimliğine bağlı tek ulti; önce 4 ana persona. |
| 3 | Lafı kes / yanıt seç | P2 | M | Murat Bey, müdür ve boss öncesi sahnede 2 seçenek + lafı kes; Sicil'e tutum yazılır. |
| 4 | Vurgulu diyalog metni | P2 | S | Renkli/titrek/yarıda kesilen satır; balon ve ara sahnede. |
| 5 | Yavaşlatma ve vuruş dili | P1/P2 | S | Evrim töreni (P1), hit sesinde perde, yerde kalan kâğıt (P2). |
| 6 | Işık katmanının eksikleri | P1/P2 | S–M | Silah ışığı ve slow-mo rengi (P1); fazla mesai karanlığı, boss flash, kahraman ışık havuzu (P2). |
| 7 | ₺ ve rakam temizliği | P1 | S | `OF Rakam`a U+20BA ekle; sonra BitmapText HUD. |
| 8 | Kart eğilme ve damga | P2 | S | Seçili kart eğilir/büyür, seçilince "ONAY" damgası. |

## 8. Kaynakça

1. Katana Zero, Wikipedia (Chronos sayacı; gerçek zamanlı diyalog, lafı kesme, coyote time; seçimlerin etkisi; neon ışık ve VHS; satış: ilk hafta 100 bin+, bir yılda 500 bin): https://en.wikipedia.org/wiki/Katana_Zero
2. Red Bull, Justin Stander röportajı (lafı kesmenin bedeli): https://www.redbull.com/int-en/katana-zero-developer-justin-stander-interview (sayfa gövdesi otomatik okunamadı; arama özetinden)
3. GameRevolution, Katana Zero röportajı (yavaşlatmada müziğin de yavaşlaması): https://www.gamerevolution.com/features/520685-katana-zero-interview
4. Hades God Gauge / Call: https://www.gamepressure.com/hades/call-how-does-it-work/z3ec5f · https://primagames.com/gaming/hades-guide-call-aid-super-god-gauge
5. Hades II Hex: https://maxroll.gg/hades-2/guides/hades-2-hex-guide
6. HoloCure özel saldırı ve bekleme: https://gamertweak.com/use-special-attacks-holocure · https://holocure.wiki.gg/wiki/Idol_Costume
7. Brawl Stars Super sayacı (öğretici metni, dolma yolları): https://new.tcrf.net/Brawl_Stars · https://www.pocketgamer.com/brawl-stars/brawl-stars-tips-and-tricks-a-guide-for-the-beginner-brawler/
8. Oyuncu sesi, otomatik/manuel: https://itch.io/post/8864788 · https://itch.io/post/8864793 · hibrit otomatik ulti: https://playrix.helpshift.com/hc/en/27-questbound/faq/14873-what-does-the-auto-battle-button-do-in-battle
9. Katana Zero diyaloğunu yeniden yapma tartışması (r/godot): https://lr.in.psf.lt/r/godot/comments/1kql9t7/help_recreating_katana_zero_dialogue_system/mt6nngc/
10. Dead Cells, dövüş oyunu geri bildirimi (Sébastien Bénard): https://www.pcgamer.com/dead-cells-combat-evolved-from-tower-defense-games-and-team-fortress-2 · https://80.lv/articles/dead-cells-hidden-tricks-that-make-the-game-feel-fair
11. Vlambeer, daha iyi aksiyon oyunları: https://gamedeveloper.com/design/vlambeer-co-founder-shares-advice-on-building-better-action-games
12. "Art of Screenshake" teknik dökümü: https://dkliao.itch.io/the-art-of-screenshake-recreation/devlog/451576/quick-breakdown-of-all-the-effects
13. Vampire Survivors sandık sunumu ve kumar makinesi geçmişi: https://www.wikiwand.com/en/articles/Vampire_Survivors · https://pcgamer.com/vampire-survivors-saved-its-creator-from-working-on-mobile-gambling-games
14. Hotline Miami sunumu (palet, bölüm sonu parazit): https://www.gameskinny.com/?p=14299 · https://gamesradar.com/hotline-miami-review
15. Balatro sunum analizi (ikincil kaynak): https://blakecrosley.com/guides/design/balatro
16. LocalThunk röportajı: https://rogueliker.com/balatro-interview/
17. Fontsource API (OFL-1.1 ve alt kümeler; Pixelify Sans, Tiny5, Silkscreen, Jersey 10, Micro 5, Handjet, VT323, Press Start 2P, Bytesized): https://api.fontsource.org/v1/fonts/ · glif taraması: Google Fonts TTF, cmap (yerel betik)
18. Departure Mono README (SIL OFL, 11 px katları): https://github.com/rektdeckard/departure-mono
19. monogram (CC0): https://datagoblin.itch.io/monogram
20. Ark Pixel Font (OFL-1.1 + MIT; 16 px kaldırıldı): https://github.com/TakWolf/ark-pixel-font
21. Kenney Particle Pack (CC0, 80 dosya): https://kenney.nl/assets/particle-pack
22. Phaser FX (yalnız WebGL; bloom pahalı; Phaser 4'te bazı FX kaldırıldı): https://docs.phaser.io/phaser/concepts/fx · https://github.com/phaserjs/phaser/blob/v3.60.0/changelog/3.60/FX.md

Bulunamayanlar (iddia edilmedi): Soulstone Survivors ve DRG: Survivor'da ulti çubuğu için doğrulanmış kaynak; Balatro'nun shader/sarsıntı ayarına dair geliştirici beyanı; ulti üzerine doğrudan oyuncu anketi.

## Devir

- **Bedo (game-designer):** Kart 1 tasarımı (dolma hızı, süre, boss etkisi), Kart 2 sırası, Kart 3 sonuçları.
- **Ice Latte Pınar (narrative):** ulti adları ve balonları, diyalog seçenek metinleri, vurgu işaretleri. Hepsi örnek.
- **Demirbaş İbrahim (engineer):** ₺ düzeltmesi (S), slow-mo'dan kahramanı ayırma.
- **Neyse Hale (artist):** §4 ile yol haritası v2.
- **Lodos Erhan (UX):** mobilde ulti düğmesi yeri ve otomatik seçenek; diyalog dokunma penceresi.
