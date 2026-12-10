---
title: Türden fikirler — build derinliği, evrim, meta, "bir daha" kancası
owner: research-analyst
status: draft
updated: 2026-12-01
---

Not: tempo seçimi (kısa/tam mesai) 2026-12-10'da kaldırıldı; gün tek tempo, boss hariç 3 dk. Bu rapor tarihî kayıttır.

# Türden fikirler (Kart T1)

Hazırlayan: Ar-Ge & Pazar Analisti (Kurumsal Hüseyin). Odak: toplantıda Bedo ve Erhan'ın saydığı 6 zayıf nokta (build dar, evrim görünmez, meta yalnız stat, run sonu kancası zayıf, onboarding/okunurluk, orta oyun ve uzun vade). Kaynakları bölüm sonunda numaralı. "[T]" = tahmin, kaynak yok. Örnek ad ve satırlar **örnektir, Narrative'e devredilir**; denge sayısı Bedo'nundur.

## 1. Özet: en iyi 3 fikir

**#1 Evrim reçetesi görünür olsun** (kartta "evrime 1 adım" rozeti, molada reçete ekranı, keşfedilen evrimler Sicil'de): türün lideri tarifleri gizledi ve oyuncuyu wiki'ye mahkûm etti; yeni oyunlar (Ball x Pit, Vampire Crawlers) tarifi oyun içine aldı. Maliyeti S, %1,5'lik evrim görme oranına doğrudan dokunur. **#2 Silah tadilatı (Tadil Onayı):** DRG: Survivor'ın overclock'u gibi, silah belli seviyeye gelince davranışını değiştiren 2 seçenekten biri; kısa run'da garantili "doruk anı", orta oyun boşluğunu da doldurur. **#3 Yıllık Hedefler panosu:** Megabonk (240 görev), Halls of Torment (500 görev) ve Balatro'nun kilit koşulları, meta ilerlemeyi stat yerine *seçenek* açan somut hedeflere bağlıyor; tutanaktaki "sonraki hedef" boşluğunu da bu doldurur.

## 2. Fikir kartları

### 1. Evrim reçetesi görünür
- **Kanıt:** VS'de evrim tarifleri oyunda anlatılmıyor, oyuncular wiki'ye ve topluluk çizelgelerine gidiyor [1][2]; Steam yorum özeti "wiki bağımlılığı" şikâyetini öne çıkarıyor (oyuncu sesi) [3]. Vampire Crawlers keşfedilen tarifleri duraklat menüsünde gösteren bir eşya ekledi [4]; Ball x Pit evrimleri "A + B" tarifi olarak listeliyor [5].
- **Neden tuttu:** Hedef görünür olunca rastgele kart seçimi plana dönüşür; doruk an "şans"tan "hak edilmiş"e geçer.
- **OF!İŞ uyarlaması:** Terfi kartında silahın yanında küçük eş-pasif ikonu ve "⤴ evrime 1 adım" rozeti (revizyon B1-c ile aynı yön, burada kanıtı). Mola ekranında taşıdığın silahların evrim satırı: "Ataş Tabancası ● ● ● ○ ○ + Çift Espresso ✓". Bir evrimi bir kez görünce Sicil'de "Onaylı Prosedürler" sayfasına düşer (örnek ad, Narrative'e).
- **Sistem:** terfi kartı UI, mola ekranı, Sicil (`dossier.json`), `evos.json` okuma.
- **Maliyet:** S · **Risk:** keşif sürprizi azalır (VS'nin bilinçli tercihi) → ilk keşfe kadar tarif "?" kalır, yalnız eş-pasif ikonu görünür.
- **Öncelik:** P1 · **Ölçüm:** rastgele bot değil, gerçek oyuncu telemetrisi/playtest: kısa mesaide evrim görme oranı (bugün %1,5; hedef Bedo belirler), evrim pasifinin seçilme oranı.

### 2. Tadil Onayı (silah davranış dalı)
- **Kanıt:** DRG: Survivor'da silah 6/12/18. seviyede overclock seçiliyor, silahın nasıl çalıştığını değiştiriyor [6][7]; Steam yorum özeti overclock'u en sevilenler arasında sayıyor (oyuncu sesi) [8]. Halls of Torment yeteneklerde seviye eşiğinde "yükseltme" dalı açıyor [9].
- **Neden tuttu:** Sayı değil davranış değişir; her run'da en az bir kez "silahım başka bir şeye dönüştü" anı garanti.
- **OF!İŞ uyarlaması:** Silah 3. seviyeye gelince sıradaki terfi kartı özel "Tadil Onayı" kartı olur: iki yoldan biri. Örnek (Narrative'e/Bedo'ya): Kaşe Damgası → "Toplu Onay" (alan büyür, sersemletme kısalır) ya da "Islak İmza Şart" (tek hedef, uzun sersemletme). Evrim sonra yine mümkün; tadil evrimi kilitlemez.
- **Sistem:** silah verisi (`wd.json`), terfi kartı havuzu, silah davranış kodu.
- **Maliyet:** M (11 silah × 2 dal = 22 davranış; önce 4 silahla başlanabilir) · **Risk:** denge yükü; dal sayısı içerik borcu yaratır.
- **Öncelik:** P1 · **Ölçüm:** 3.–6. dk arası seçim süresi ve terk oranı (orta oyun boşluğu A3), iki dalın seçilme dengesi (%35–65 arası makul [T]).

### 3. Departman etiketleri ve takım bonusu
- **Kanıt:** Soulstone Survivors'ta her yeteneğin tipi var; aynı tipten ikisi "zincir" yükseltmesini açıyor [10]. Brotato'da statlar gizli etiket olarak dükkân teklifini karaktere göre yönlendiriyor [11]. 20 Minutes Till Dawn oyuncuları "şuna yatırım yapınca şu ölçekleniyor" sinerji avını döngünün özü sayıyor (oyuncu sesi) [12][13].
- **Neden tuttu:** Az içerikle kombinasyon sayısı katlanır; kart seçimi "+%12" değil "setimi tamamlıyorum" kararına döner.
- **OF!İŞ uyarlaması:** Her silaha 1–2 etiket: Kırtasiye (Ataş, Kaşe, Post-it), Dijital (Excel, Sunum Lazeri, Kariyer Postu), İkram (Çay), Ağ (Kartvizit, Ajanda). Aynı etiketten 2 silah → küçük "departman bonusu" kartı teklif havuzuna girer (ör. Kırtasiye: "Zımbalı Dosya", mermiler bir kez sekip döner). Etiketler kartta renkli şerit.
- **Sistem:** `wd.json` etiket alanı, teklif ağırlıkları, kart UI.
- **Maliyet:** M · **Risk:** 11 silahla etiket dağılımı dengesiz olabilir (Soulstone bir etiketin "aşırı kalabalık" olduğunu yamayla düzeltti [14]).
- **Öncelik:** P1 · **Ölçüm:** run başına farklı build arketipi sayısı (silah seti kümelemesi), oyuncu anketinde "seçim anlamlı mı".

### 4. Artı-eksi takaslı pasifler
- **Kanıt:** Brotato'da eşyaların çoğu takaslı (bir stat artar, biri düşer) [11][15]; oyuncu yorumları çeşitliliği övüyor ama "eşya çok, anlamlı seçim az" diye de eleştiriyor (oyuncu sesi) [16]. 20MTD'de sinerjiler bedelli: "Stand Your Ground" mermi verir, hız alır [13].
- **Neden tuttu:** Takaslı seçim kimlik yaratır; düz yüzde artışı her zaman doğru cevap olduğu için karar değildir.
- **OF!İŞ uyarlaması:** 6 pasif kalır; yanına 4–6 takaslı pasif (örnek, Narrative/Bedo'ya): "Fazla Mesai" (hasar +, can yenileme −), "Açık Kapı Politikası" (toplama alanı ++, alınan hasar +), "Sessize Al" (mesaj/mail düşmanı yavaş, sen de yavaş). Kartta artı yeşil, eksi kırmızı satır.
- **Sistem:** `pd.json`, kart UI.
- **Maliyet:** S–M · **Risk:** ekside kalan satır mobilde okunmazsa tuzak kart olur → sayı kartta yazılı olmalı (Kart 11).
- **Öncelik:** P1 · **Ölçüm:** takaslı kart seçilme oranı (hiç seçilmiyorsa eksi fazla; hep seçiliyorsa bedava).

### 5. Özlük Hakları seçenek açsın
- **Kanıt:** VS meta dükkânında yalnız stat değil Reroll/Skip/Banish ve run öncesi yasaklama (Seal) var [17][18]. Hades'in Aynası her yuvada iki alternatif yetenek sunuyor; oyuncular hangisinin daha iyi olduğunu tartışıyor, yani seçim gerçek (oyuncu sesi) [19][20].
- **Neden tuttu:** Kalıcı ilerleme oyuncuya güç değil *kontrol* verince run'lar farklılaşır, ekonomi de anlam kazanır.
- **OF!İŞ uyarlaması:** Yeni kalemler: "Kapsam Dışı" (kartı run boyunca havuzdan çıkar; GDD'de var, kodda yok), "Atla" (kart almadan küçük puan), "Başlangıç Zimmeti" (ilk silahın yanına bir pasif seç). Mevcut stat kalemlerine Hades tarzı ikiz: Kıdem ↔ "Esnek Kadro" (hasar azaltma yerine kaçınma) — ikisinden biri aktif.
- **Sistem:** `upg.json`, Özlük ekranı, terfi kartı akışı.
- **Maliyet:** M · **Risk:** Kapsam Dışı + reçete görünürlüğü birlikte build'i fazla kolaylaştırabilir [T].
- **Öncelik:** P1 · **Ölçüm:** prim harcama dağılımı (stat dışı kalemlere pay), C2 "prim boş" şikâyetinde azalma.

### 6. Yıllık Hedefler (görev panosu)
- **Kanıt:** Megabonk ~240 görevle karakter/silah açıyor; 1 milyon satışa iki haftada ulaştı [21][22]; Steam yorumlarında en sık övgü "bir run daha" ve görevler (oyuncu sesi) [23]. Halls of Torment mağazasında 500 görev; oyuncular görevlerin açtığı içerikleri güçlü motivasyon sayıyor [24][25]. Balatro'da 150 jokerin 45'i belirli koşulla açılıyor [26].
- **Neden tuttu:** Her run bir hedefe sayılır; kaybedilen run bile ilerletir. "Ne açarım?" sorusunun cevabı ekranda durur.
- **OF!İŞ uyarlaması:** Sicil'e "Yıllık Hedefler" sekmesi (örnek ad): 30–40 hedef, her biri bir *seçenek* açar (takaslı pasif, tadil dalı, sözleşme tipi, kozmetik masa süsü). Örnek hedefler: "Kaşe Damgası ile 500 Onay Bekleyen'i sersemlet", "Çaysız Mesai'yi Cuma kazan". Kilitli içerik kartında "nasıl açılır" yazar.
- **Sistem:** yeni `goals.json`, Sicil UI, istatistik sayaçları.
- **Maliyet:** M · **Risk:** grind hissi; Megabonk'ta "slot ve silah sıkıcı başarımlara kilitli" şikâyeti var [23], HoT'ta "angarya görev" [25] → temel silah/slot asla görevle kilitlenmez, hedefler 1–3 run'da biter.
- **Öncelik:** P1 · **Ölçüm:** run başına ortalama tamamlanan hedef, D1/D7 dönüş (mağaza sonrası), "sonraki hedef" ekranından yeniden başlama oranı.

### 7. Tutanakta "sonraki hedef" + tek dokunuşla tekrar
- **Kanıt:** Megabonk'ta "hızlı yeniden başlat" ayarı var (ölüm ekranında R) [27]; oyun içi reset eksikliği Steam yorumlarında şikâyet (oyuncu sesi) [23]. Balatro'da kayıp ekranından "Yeni Run" kısayoluna ulaşılamaması forumda şikâyet [28]. Hades'in ilkesi "her run sayılır" [29][30].
- **Neden tuttu:** "Bir daha" kararı saniyeler içinde verilir; menü atlamak o pencereyi kapatır.
- **OF!İŞ uyarlaması:** Fesih/mesai sonu tutanağına tek satır "En yakın hedef: Kartvizit evrimine 1 pasif kaldı" ya da "Lodos Erhan kilidine 2 mesai" + büyük "Aynı Gün Tekrar" düğmesi (≥44 px). Lose satırları (`lose.json`) zaten neyin öldürdüğünü söylüyor; hedef satırı onun altına.
- **Sistem:** UIScene tutanak, hedef sorgusu (Kart 6 olmadan da kilit/evrim/Sicil'den beslenir).
- **Maliyet:** S · **Risk:** "aynı gün tekrar" kararı açık soru (kaybedince gün ilerlesin mi) ile bağlantılı.
- **Öncelik:** P1 · **Ölçüm:** tutanaktan 10 sn içinde yeni run başlatma oranı.

### 8. Sözleşme Tipi (run başı kural değiştirici)
- **Kanıt:** Balatro'nun 15 destesi güç değil kural değiştirir (ör. bir joker yuvası fazla, bir el eksik) [31]. Brotato'da tek kollu karakter: tek silah, iki katı hasar çarpanı; kimliği bu kısıttan doğuyor [32]. VS oyuncuları kendine kısıt koymayı eğlenceli buluyor (oyuncu sesi) [33].
- **Neden tuttu:** Az içerikle "yeni oyun" hissi; personalar aynı kalırken run'ın sorusu değişir.
- **OF!İŞ uyarlaması:** Sabah lanet seçiminden önce (ya da Özlük'te) "Sözleşme Tipi": Belirsiz Süreli (normal), "Proje Bazlı" (tek silah, hasar ++), "Yarı Zamanlı" (mesai kısa, terfi hızlı, can az), "Danışman" (her terfide 2 kart, prim yok). Hedeflerle açılır. Lanetten farkı: lanet risk/prim, sözleşme oyun kuralı.
- **Sistem:** run başlangıç akışı, kural bayrakları.
- **Maliyet:** M · **Risk:** lanet + gündem + sözleşme = sabah ekranı kalabalık → sözleşme Özlük'te kalıcı ayar olsun [T].
- **Öncelik:** P2 · **Ölçüm:** sözleşme tipleri arası kullanım dağılımı; tek tipe yığılma = denge sorunu.

### 9. Performans Notu merdiveni (uzun vade)
- **Kanıt:** Hades'in Ceza Ahdi: her şart ısıyı 1–2 artırır, bir sonraki ödül için önceki seviyeyi bitirmek gerekir [34]; geliştirici Slay the Spire'ın Ascension'ından esinlendiğini söylüyor [35]. Balatro'da 8 bahis birikimli; deste × bahis ızgarası kısa run'ı uzun oyuna çeviriyor [31]. Oyuncu sesi: Balatro'da bahisin deste başına sıfırlanması şikâyet [36]; Brotato mobilde tehlike seviyesi ilerlemesinin kaybolması ve sıçramalar şikâyet [37].
- **Neden tuttu:** Hikâye bittikten sonra "neden oynayayım" sorusuna net cevap.
- **OF!İŞ uyarlaması:** Final sonrası açılır: Not 1–5 ("Beklentiyi Karşılıyor" → "Üstün Başarı", örnek ad). Her not bir öncekinin şartlarını tutar + mevcut bir lanet/gündemi zorunlu kılar (yeni içerik gerekmez). Not hesap geneli, persona başına rozet (sıfırlama yok, Balatro şikâyeti).
- **Sistem:** meta kayıt, `agenda.json` lanetlerini zorunlu modda kullanma, Sicil rozeti.
- **Maliyet:** M · **Risk:** mobilde zorluk sıçraması (Brotato örneği) → kademe başına tek eksen.
- **Öncelik:** P2 · **Ölçüm:** final sonrası haftalık aktif oyuncu payı, not başına deneme sayısı.

### 10. Öğle Arası (orta oyun molası)
- **Kanıt:** Brotato 20 kısa dalgalı (20–60 sn), her dalga sonunda dükkân [38][39]; oyuncular kısa run'ı ve kısa oturuma uygunluğu övüyor (oyuncu sesi) [16][40]. VS'de oyuncular eğlencenin ~15. dk'da başladığını, girişin yavaş olduğunu söylüyor [3].
- **Neden tuttu:** Ritmi bölen sabit bir karar anı, düz akan dakikaları "bölümlere" ayırır.
- **OF!İŞ uyarlaması:** 12:30'da (kısa mesaide ~2,3. dk) 1 ekran "Öğle Arası": run içi puanla 3 tekliften biri (pasif, evrim parçası, iyileşme) ya da "yemekhaneye inme" (biriktir). Terfi düşüşünün başladığı 3. dk öncesine denk gelir (revizyon A3).
- **Sistem:** GameScene akışı, mevcut mola/kart UI tekrar kullanılır.
- **Maliyet:** M · **Risk:** 5 dk'lık run'da ek duraklama tempoyu bozabilir [T] → tek ekran, zaman sayacı durur, 1 dokunuşla geç.
- **Öncelik:** P2 · **Ölçüm:** 3.–5. dk terfi/kart sayısı, molada geçen süre (medyan < 6 sn hedef [T]).

### 11. Kademeli öğretim ve sayılı kartlar
- **Kanıt:** Steam yorumları: Megabonk'ta "erken oyun dik, mekanikler oyunda anlatılmıyor" [23]; Halls of Torment'te derin build sistemi rehbersiz yeni oyuncuyu bunaltıyor [25]; VS'de yavaş başlangıç [3] (üçü de oyuncu sesi). Brotato mobil yorumu: "dik öğrenme eğrisi yok, kısa oturuma dost" [40].
- **Neden tuttu:** Sistem ilk göründüğü anda tek cümleyle anlatılırsa öğretici ekranı gerekmez.
- **OF!İŞ uyarlaması:** Her sistemin ilk karşılaşmasında tek satır, tek sefer (ilk evrim adayı, ilk lanet, ilk gündem, ilk boss halkası). Kartlarda sayı her zaman yazılı ("Hasar +%12 → toplam +%36"). Emoji ızgarası yerine etiketli envanter şeridi (revizyon H5/H6 ile aynı yön). Mobil HUD: 20MTD incelemesi yoğun anda yavaşlama ve oturum uzunluğu sorunu kaydetti [12] → HUD öğeleri az, büyük.
- **Sistem:** UIScene, kart bileşeni, ilk-kez bayrakları (kayıt).
- **Maliyet:** S–M · **Risk:** düşük; metin yükü Narrative'e.
- **Öncelik:** P1 · **Ölçüm:** ilk 3 mesaide terk oranı, playtest'te "bu ne?" sorusu sayısı.

### 12. Boss'a günlük madde (boss değiştirici)
- **Kanıt:** Balatro'nun boss kör bahisleri: 23 düzenli + 5 final boss, her ante'de rastgele, her biri bir kural (ör. yüz kartları etkisiz) [41][42]; Edge, boss'un üçlü yapıyı tamamlamak için eklendiğini yazıyor [43]. Oyuncular tek tek boss etkilerini sıralayıp tartışıyor, yani akılda kalıyor (oyuncu sesi) [44].
- **Neden tuttu:** Aynı boss'a tek kural eklemek yeni boss çizmekten ucuz ve run'ı farklılaştırır.
- **OF!İŞ uyarlaması:** 5 boss aynı kalır; intro kartında bir "gündem maddesi" (örnek, Narrative'e): "Kamera açık: boss her 10 sn'de görünmez olur", "Katılımcı listesi uzun: 2 kopya", "Toplantı uzatıldı: canı yarıda dolar". Havuz 6–8 madde, gün kuralı ve gündemle çakışmayan.
- **Sistem:** boss sistemi, `bossc.json`, intro kartı.
- **Maliyet:** M · **Risk:** gündemin boss canı/saati eksenine çakışma → gündem boss eksenini kullanıyorsa madde gelmez.
- **Öncelik:** P2 · **Ölçüm:** boss başına ölüm/öldürme süresi varyansı, "boss'lar aynı" şikâyeti (E1).

### 13. Günün Vakası (tohumlu günlük mesai)
- **Kanıt:** Balatro tohumlu run sunuyor; oyuncular paylaşılan tohumlarla kıyaslıyor, yalnız tohumsuz run kilit açıyor [45][46]. Survivor.io'nun gelirini sürdüren şeyin sık sınırlı süreli etkinlikler olduğu belirtiliyor [47]; Naavik ise aynı oyunda ilerleme duvarı ve zayıf D30'u eleştiriyor [48].
- **Neden tuttu:** Günlük dönüş nedeni, canlı operasyon maliyeti olmadan.
- **OF!İŞ uyarlaması:** Her gün tarihten türeyen sabit tohum: aynı gündem, lanet, persona, kart sırası. Çevrimdışı; kendi en iyi puanınla kıyas. Kilit açmaz (Balatro kuralı), yalnız Sicil'de seri sayacı.
- **Sistem:** RNG tohumlama, başlık menüsü.
- **Maliyet:** M (RNG'nin tek kaynaktan tohumlanması gerekir; bilmiyorum, Engineer doğrular) · **Risk:** liderlik tablosu istenirse sunucu ve hile konusu açılır.
- **Öncelik:** P3 · **Ölçüm:** günlük vakayı oynayan aktif oyuncu oranı, seri uzunluğu.

### 14. Mağaza sunumu: "5 dakikalık mesai"
- **Kanıt:** 20 Minutes Till Dawn'ın iPhone incelemesi hızlı modun bile mobil için uzun olduğunu, 5 dk'lık modun yakışacağını yazıyor [12]. Naavik, Survivor.io'nun 15 dk'lık turunun oyunu orta-çekirdek oyuncuya ittiğini söylüyor [48]. Brotato mobil yorumları kısa oturuma uygunluğu övüyor [40]; VS ve HoT'ta 30 dk sabit run yorgunluk şikâyeti [3][25].
- **Neden tuttu:** Türde kısa run az; bizim 5 dk varsayılanımız zaten farklılaştırıcı, ama vitrinde söylenmiyor.
- **OF!İŞ uyarlaması:** İlk mağaza görseli ve alt başlık: "Bir mesai 5 dakika" + saat 09:00→18:00 görseli. Tanıtım videosunun ilk 3 sn'si saatin akışı. (Metin ve görsel Marketing'e.)
- **Sistem:** mağaza sayfası, promo (Marketing).
- **Maliyet:** S · **Risk:** yok denecek kadar az.
- **Öncelik:** P2 · **Ölçüm:** mağaza sayfası dönüşüm oranı (A/B, mağaza çıkınca).

## 3. Yapmayalım

- **Enerji/stamina ve gacha ekipman meta'sı:** Naavik, Survivor.io'da rogue-like tasarımla güç ilerlemesinin çatıştığını, erken güç patlamasından sonra duvara çarpıldığını ve D30'un zayıf kaldığını yazıyor [48]. Bizim tonumuz ve 5 dk'lık run'ımızla da uyuşmaz.
- **30 dakikalık sabit run:** VS ve HoT yorumlarında yorgunluk ve "eğlence 15. dk'da başlıyor" şikâyeti [3][25]. Tam mesai 10 dk tavan kalsın.
- **Temel silah/yuva kilidini görevlere bağlamak:** Megabonk'un en sık eleştirilerinden [23]. Görevler seçenek açar, temel güç açmaz.
- **Sırları wiki'ye bırakmak:** VS'nin bilinçli tercihi ama mobilde ikinci ekran yok [3]. Sır kalabilir, tarif kalmamalı.
- **Erken Endless mod:** Brotato oyuncuları endless'ı "yarım ve tekrar eden" buluyor [16]. Önce merdiven (Kart 9).
- **Zorluk ilerlemesini persona başına sıfırlamak:** Balatro'da şikâyet konusu [36]. Hesap geneli tut.
- **Meme/rastgele absürt mizah:** Megabonk incelemesi "meme'leştirme herkese göre değil" diyor [22]. Bizim çıtamız kuru, deadpan.
- **Online co-op:** türde sık istek [8][16] ama mobil, tek geliştirici ve 5 dk'lık run için maliyeti yüksek [T].

## 4. Açık sorular (Cenk)

1. Evrim tarifleri baştan mı açık olsun, ilk keşiften sonra mı (Kart 1)?
2. Özlük'e "Kapsam Dışı" ve ikiz kalemler gelirse eski stat kalemleri kalsın mı, sıfırlansın mı (Kart 5)?
3. Yıllık Hedefler ne açsın: yalnız seçenek ve kozmetik mi, yoksa personalar da mı (kilit koşulları C1 ile birleşir)?
4. Öğle Arası 5 dk'lık mesaide de olsun mu, yalnız tam mesaide mi (Kart 10)?
5. Final sonrası uzun vade: merdiven (Kart 9) mi, günlük vaka (Kart 13) mı, ikisi mi?
6. Mağazada "5 dakikalık mesai" ana vaat olsun mu (gelir modeli kararıyla bağlantılı)?

## 5. Karar tablosu

| # | Fikir | Öncelik | Maliyet | Bir cümle |
| --- | --- | --- | --- | --- |
| 1 | Evrim reçetesi görünür | P1 | S | Kartta "evrime 1 adım", molada reçete, Sicil'de keşfedilenler. |
| 2 | Tadil Onayı | P1 | M | Silah sv3'te davranışını değiştiren 2 daldan biri; garantili doruk an. |
| 3 | Departman etiketleri | P1 | M | Silahlara etiket; aynı etiketten 2 silah takım bonusu kartı açar. |
| 4 | Takaslı pasifler | P1 | S–M | Artı ve eksisi olan 4–6 yeni pasif; seçimi karara çevirir. |
| 5 | Özlük seçenek açsın | P1 | M | Kapsam Dışı, Atla, Başlangıç Zimmeti ve ikiz kalemler. |
| 6 | Yıllık Hedefler | P1 | M | 30–40 hedef; her biri stat değil seçenek açar. |
| 7 | Tutanak: sonraki hedef + tekrar | P1 | S | Tek satır en yakın hedef ve büyük "Aynı Gün Tekrar". |
| 8 | Sözleşme Tipi | P2 | M | Run başı kural değiştirici (tek silah, yarı zamanlı…). |
| 9 | Performans Notu merdiveni | P2 | M | Final sonrası birikimli zorluk kademeleri, hesap geneli. |
| 10 | Öğle Arası | P2 | M | 12:30'da tek ekranlık ara karar; orta oyun boşluğunu böler. |
| 11 | Kademeli öğretim + sayılı kart | P1 | S–M | Her sistem ilk göründüğünde tek satır; kartta sayı yazılı. |
| 12 | Boss'a gündem maddesi | P2 | M | Aynı 5 boss'a intro kartında görünen rastgele tek kural. |
| 13 | Günün Vakası | P3 | M | Tarihten tohumlu, çevrimdışı günlük mesai ve seri sayacı. |
| 14 | Mağazada "5 dakikalık mesai" | P2 | S | Kısa run'ı vitrinin ana vaadi yap. |

## 6. Kaynakça

1. Attack of the Fanboy, VS evrim çizelgesi: https://attackofthefanboy.com/guides/vampire-survivors-evolution-chart/
2. PC Gamer, VS evrim rehberi: https://pcgamer.com/vampire-survivors-evolve-weapons-evolutions-guide
3. Vaporlens, VS Steam yorum özeti: https://vaporlens.app/app/1794680/vampire_survivors.md
4. Escapist, Vampire Crawlers evrimleri: https://www.escapistmagazine.com/news-all-vampire-crawlers-evolutions/ · games.gg: https://games.gg/hi/vampire-crawlers-the-turbo-wildcard-from-vampire-survivors/guides/vampire-crawlers-evolutions-recipes-unlocks/
5. Pro Game Guides, Ball x Pit evrimleri: https://progameguides.com/ball-x-pit/all-ball-x-pit-evolutions/
6. Prima Games, DRG: Survivor overclock: https://primagames.com/gaming/how-to-get-and-use-overclock-weapons-in-deep-rock-galactic-survivor
7. GINX, DRG: Survivor incelemesi: https://www.ginx.tv/en/survivor-review
8. Vaporlens, DRG: Survivor Steam yorum özeti: https://vaporlens.app/app/2321470/deep_rock_galactic_survivor.md
9. Gamertweak, Halls of Torment yetenek yükseltmeleri: https://gamertweak.com/all-ability-upgrades-halls-of-torment
10. Soulstone Survivors Wiki, Skill Types: https://soulstone-survivors.fandom.com/wiki/Skill_Types
11. Brotato Wiki, Stats: https://brotato.wiki.spellsandguns.com/Stats
12. TapSmart, 20 Minutes Till Dawn iPhone incelemesi: https://www.tapsmart.com/games/review-20-minutes-till-dawn/
13. Mobile Gaming Hub, 20MTD ipuçları: https://mobilegaminghub.com/20-minutes-till-dawn-tips-to-become-a-pro/ · Backloggd kullanıcı yorumu: https://backloggd.com/u/HGRezende/review/894117/
14. Soulstone Survivors yama notu (SteamDB): https://steamdb.info/patchnotes/12633152
15. Brotato eşya listesi: https://brotato-builds.com/items
16. Vaporlens, Brotato Steam yorum özeti: https://vaporlens.app/app/1942280/brotato.md
17. Prima Games, VS Banish: https://primagames.com/tips/how-banish-works-in-vampire-survivors-explained
18. Prima Games, VS Seal: https://primagames.com/tips/how-to-unlock-seal-in-vampire-survivors
19. Prima Games, Hades Aynası: https://primagames.com/gaming/hades-guide-mirror-of-night-upgrades-fated-list-of-prophecies
20. Steam tartışması, Hades Aynası: https://steamcommunity.com/app/1145360/discussions/0/3728449612307289209
21. GamingBolt, Megabonk 1 milyon: https://gamingbolt.com/megabonk-sells-1-million-units-in-two-weeks
22. PC Gamer, Megabonk incelemesi: https://pcgamer.com/games/roguelike/megabonk-review · Rogueliker: https://rogueliker.com/megabonk-review/
23. Vaporlens, Megabonk Steam yorum özeti: https://vaporlens.app/app/3405340/megabonk.md
24. Steam mağazası, Halls of Torment: https://store.steampowered.com/app/2218750
25. Vaporlens, Halls of Torment Steam yorum özeti: https://vaporlens.app/app/2218750/halls_of_torment.md
26. dood.gg, Balatro kilit rehberi: https://dood.gg/pl/balatro/guides/unlock-guide
27. GamerBlurb, Megabonk hızlı reset: https://gamerblurb.com/articles/megabonk-quick-reset-guide
28. Steam tartışması, Balatro Yeni Run düğmesi: https://steamcommunity.com/app/2379780/discussions/0/596265621109362087
29. Inlander, Kasavin röportajı: https://inlander.com/culture/hades-writer-greg-kasavin-on-how-he-made-video-game-deaths-drive-a-feel-good-story-22725237
30. GameSpot, Hades ve roguelike: https://gamespot.com/articles/hades-changes-what-it-means-to-be-a-roguelike/1100-6483420/
31. Game Mechanics (saschb2b), Balatro deste ve bahisler: https://saschb2b.github.io/game-mechanics/games/balatro/decks-and-stakes
32. Brotato Wiki, One Armed: https://brotato.wiki.spellsandguns.com/One_Armed
33. Steam tartışması, VS arcana: https://steamcommunity.com/app/1794680/discussions/0/4924132112043865258
34. Kotaku, Hades oyun sonu: https://kotaku.com/everything-you-need-to-know-about-hades-endgame-1845239105
35. Tom's Guide, Supergiant röportajı: https://www.tomsguide.com/features/hades-exclusive-interview-supergiant
36. Steam tartışması, Balatro bahisleri: https://steamcommunity.com/app/2379780/discussions/0/4356744017096288611
37. SplitMetrics, Brotato Premium mağaza yorumları: https://splitmetrics.com/apps/brotato-premium/id1668755109
38. Brotato Wiki, Waves: https://brotato.wiki.spellsandguns.com/Waves
39. Brotato Wiki, Shop: https://brotato.wiki.spellsandguns.com/Shop
40. 148Apps, Brotato mobil incelemesi: https://148apps.com/reviews/brotato-review
41. Dot Esports, Balatro ante ve kör bahisler: https://dotesports.com/indies/news/balatro-antes-blinds-explained
42. Game Mechanics (saschb2b), Balatro boss'lar: https://saschb2b.github.io/game-mechanics/games/balatro/blinds-and-bosses
43. GamesRadar, Balatro ve yaratıcısı (Edge alıntısı): https://www.gamesradar.com/exploring-balatros-hype-its-ingenious-twists-on-poker-and-its-mysterious-creator
44. Comicbook, en zor Balatro boss'ları: https://comicbook.com/gaming/news/balatro-boss-blinds-toughest
45. Destructoid, Balatro tohumları: https://www.destructoid.com/best-balatro-seeds/
46. Steam tartışması, Balatro tohumlu run: https://steamcommunity.com/app/2379780/discussions/0/4357869219921885359
47. Global Games Forum, Survivor.io gelir: https://www.globalgamesforum.com/news/how-survivor.io-continues-to-pull-in-5-million-a-month-three-years-later
48. Naavik, Survivor.io derin inceleme: https://naavik.co/deep-dives/survivorio-archeros-footsteps/

Notlar: Vaporlens kaynakları Steam yorumlarının otomatik özetidir (oyuncu sesi, ama ikinci el). Topluluk wiki'leri ve rehberler güncel sürümle farklı olabilir. Satış ve oyuncu sayıları haber kaynağındaki rakamlardır; doğrudan doğrulanmadı. Reddit'e doğrudan erişim olmadı; oyuncu sesi Steam tartışmaları, mağaza yorumları ve yorum özetlerinden.

## Devir

- **Game Designer (Bedo):** Kart 1–5, 8–10, 12 tasarım ve sayılar.
- **UX (Erhan):** Kart 1, 7, 11 ekran ve dokunma hedefleri.
- **Narrative:** tüm örnek adlar ve satırlar (Tadil dalları, hedef metinleri, boss maddeleri).
- **Engineer:** Kart 13 için RNG tohumlama durumu.
- **Marketing:** Kart 14.
