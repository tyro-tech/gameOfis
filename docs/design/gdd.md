---
title: OF!İŞ GDD
owner: game-designer
status: living
updated: 2026-12-24
---

# OF!İŞ GDD

Nov 29, 2026 · @Cenk Şayli

## Özet ve core loop

OF!İŞ ("Ofis" kelimesinin "Of, iş!" diye bir iç çekişine bölünmüş hali), Türk iş dünyasında geçen, mobil öncelikli bir roguelite survival oyunu. Bir gün (oturum) tek tempoda akıyor: boss'lar hariç yaklaşık 3 dakika; oyun içinde bu süre 09:00–18:00 arası bir mesai olarak akıyor. Kısa/Tam mesai seçimi yok (aşağıda "Mesai yapısı").

**Mesai yapısı (Cenk, 2026-12-10):** Üç mod var: **Hikâye**, **Survivor**, **Fazla Mesai**. Tempo seçimi kalktı; gün boss hariç 3 dk sürer. Boss takvimi 12:00, 13:20, 14:40, 16:00 ve 17:55; boss sırasında oyun saati durur (bu yüzden gerçek süre 3 dk'nın üstüne çıkar). Öğle Arası olayı tam mesaiye bağlıydı, tam mesai kalkınca oyundan çıktı. **Geçmiş:** 2026-11-29 – 2026-12-09 arası varsayılan 5 dk "kısa mesai", istenirse 10 dk "tam mesai" vardı (eskiden 15 dk); bu belgedeki tarihli ölçüm notlarında geçen kısa/tam sayıları o döneme aittir.

- **Fantezi:** Yeni işe başlamış parlak bir çalışan, kariyerini engelleyen tiplere ve sistemlere karşı mesaiyi tamamlıyor.
- **Kontrol:** Tek parmak. Ekranın herhangi bir yerine dokunup sürükleyerek yürüyorsun, ateş otomatik.
- **Core loop:** Yürü ve kaç → silahlar otomatik vurur → düşmanlar Performans Puanı (XP) düşürür → puanı topla → terfi (level up) → 3 karttan birini seç → güçlen.
- **Run sonu:** 18:00'e kadar dayanırsan mesai biter (kazanma). Canın biterse "Fesih Bildirimi" gelir.
- **Meta loop:** Her run'dan maaş ve prim kazanıyorsun. Bunlarla kalıcı yükseltmeler alıyor, yeni karakterler ve haritalar açıyorsun.
- **Platform:** Önce mobil web (iPhone ve Android tarayıcı), sonra Capacitor ile App Store ve Google Play.
- **Referans:** Vampire Survivors (core loop, evrim sistemi), Brotato (kısa run'lar).

## Hikaye ve prolog

Oyuncu dört personadan birini seçiyor: yeni mezun Pınar, EYT'li Mahmut Abi, şirketin demirbaşı yazılımcı Demirbaş İbrahim ya da danışman Hallederiz Serkan. Hepsi aynı sabah Ataşehir'deki bir IT şirketinin 24. katında, çalışanların "Kartal Yuvası" dediği açık ofiste işe başlıyor. Ofis görevlisi **Murat Bey** onun yol göstericisi: bu katta zombiye dönüşmeyen tek kişi o.

**Ton: İngiliz kara mizahı.** Prolog ve oyundaki tüm metinler, bir doğa belgeselinin ağırbaşlı anlatıcısı gibi konuşan bir dış sesle anlatılıyor. Anlatıcı İstanbul beyaz yakalısını nesli tükenmekte olan bir tür gibi inceliyor. Mizah yüksek sesli değil; kuru, soğukkanlı ve karanlık. Hedef her zaman sistem: trafik, bürokrasi, kurumsal saçmalık, yöneticiler.

**Prolog: Sabahın Köründen 09:00'a** (yaklaşık 3 dakika, atlanabilir; metrobüs bölümü oynanabilir tutorial)

1. **05:40 · EV, BEYLİKDÜZÜ:** Alarm 05:40'ta çaldı. Sonra 05:45'te. Sonra 05:50'de. İnsan, umudun sayısal bir karşılığı olduğunu ilk kez erteleme tuşunda öğrenir.
2. **06:05 · KAPI ÖNÜ:** Dışarısı zifiri karanlık. Kasımda İstanbul'da güneş beyaz yakalılara yalnızca hafta sonları görünür. O da yağmur yağmıyorsa.
3. **06:20 · METROBÜS, SON DURAK (oynanabilir):** Metrobüs, fiziğin "iki cisim aynı anda aynı yerde bulunamaz" ilkesini her sabah yeniden yargılayan bir araçtır. 60 saniyelik tutorial: kalabalığın arasından sıyrılıp kapanan kapıdan son anda gir. Yürümeyi burada öğreniyorsun.
4. **07:10 · AVCILAR:** Biri ensene nefes veriyor. Bir başkasının çantası böbreğine yerleşmiş. Kimse kimseyle göz teması kurmuyor. Bu, İstanbul'daki en yakın ama en yabancı 40 dakikadır.
5. **07:55 · ZİNCİRLİKUYU AKTARMASI:** İkinci aktarma. Metroya inen yürüyen merdiven yine bozuk; tamir ekibi 2019'dan beri "yolda". Üçüncü aktarmada hayatını sorgulamaya başlarsın. Dördüncüsü yok, çünkü artık geç kaldın.
6. **08:40 · ATAŞEHİR:** Metrodan çıktığında güneş doğmuştu. Göremedin; plazanın gölgesindeydin. 24. kat: herkesin "Kartal Yuvası" dediği, kartalın uğramadığı yer. 2 saat 35 dakikada 38 kilometre. Bir at bunu daha hızlı yapardı, ama atın SGK'sı yok.
7. **08:52 · TURNİKE:** Kartın ilk gün okumuyor. Güvenlik "İK'dan arasınlar" diyor. İK 10:00'da açılıyor.
8. **08:58 · ÇAY OCAĞI:** Murat Bey ince belli bardakta çay uzatıyor: "Hoş geldin ablacım, ilk günün mü? Al çayını… Ama dikkat et, bu katta işler değişti."
9. **08:59 · GELEN KUTUSU (1.248):** Genel Müdürlük'ten "RE: RE: FW: ACİL!!!" maili: 5 dakikalık kısa bir toplantı. Gün boyu sürecek.
10. **09:00 · AÇIK OFİS:** Herkes dönüşmüş. Anlatıcı: "Ve böylece, 3 saat 20 dakikadır ayakta olan kahramanımızın iş günü resmen başladı." Murat Bey: "Ben çay ocağındayım. Sıkışırsan çay getiririm. 18:00'e kadar dayan."

**Persona farkları (prolog)**

- **Pınar:** 05:40 alarmını duymuyor; gece "5 AM sabah rutini" videosu izlerken uyuyakalmış. 06:15'te panikle kalkıyor. Metrobüste "ilk iş günüm" story'si çekmeye çalışıyor; story'de sadece birinin dirseği görünüyor.
- **Mahmut Abi:** 05:00'te alarmsız uyanıyor. "30 yıl çalıştım, 3 ay emekli kaldım, maaş yetmedi. Metrobüs aynı metrobüs, ben daha yaşlıyım." Metrobüste kimse ona yer vermiyor. Vermeyenlerin çoğu da EYT'li.

**Mizahın sınırları:** Hedef sistem ve kurumsal saçmalık: trafik, bürokrasi, yönetim, toplantı kültürü. Etnik köken, din, cinsiyet ve engellilik üzerinden şaka yok. Gerçek kişi, siyasetçi, parti ve şirket adı yok. Semt ve ulaşım adları (Beylikdüzü, Avcılar, Ünalan, Ataşehir, Metrobüs) kamusal mekan olarak kullanılıyor.

**Kapanış: aynı sekansın akşam versiyonu.** Kazanınca prologun 10 sahnesi bu kez tersten, akşam haliyle oynanıyor: aynı mekanlar, aynı kamera açıları, değişen ışık ve tek bir ayrıntı. Kapanış alarmın kurulduğu yerde bitip ertesi sabahın ilk saniyesine bağlanıyor; hikayenin döngüsü ile roguelite döngüsü aynı şey.

| Sabah (prolog) | Akşam (kapanış) |
| --- | --- |
| 09:00 · Açık ofis: herkes dönüşmüş | 17:59 · Açık ofis: zombiler monitörlerinin başında kıpırdamadan duruyor, mesaiye kalıyorlar. "Bazıları hiç gitmez. Biz onlara kıdemli deriz." |
| 08:59 · Gelen kutusu (1.248) | 18:00 · Gelen kutusu (1.311): 17:58'de GM'den "Yarın sabah ilk iş" maili. Okumadan kapatıyorsun. Okundu bilgisi gitti bile. |
| 08:58 · Çay ocağı: Murat Bey çay uzatıyor | 18:01 · Çay ocağı: Murat Bey bardakları yıkıyor. "Yarın yine gel abim. Gelirsin, biliyorum." |
| 08:52 · Turnike: kart okumuyor | 18:03 · Turnike: kart ilk seferde okuyor. "Sistemin tek güvenilir anı, seni dışarı bıraktığı andır." |
| 08:40 · Ataşehir: güneş doğmuş, plazanın gölgesinde göremedin | 18:20 · Ataşehir: güneş batmış. Gün ışığını bugün sadece Teams arka planında gördün. |
| 07:55 · Zincirlikuyu: yürüyen merdiven bozuk | 18:45 · Zincirlikuyu: yürüyen merdiven çalışıyor. Yukarı doğru. Sen aşağı ineceksin. |
| 07:10 · Avcılar: en yakın ama en yabancı 40 dakika | 19:40 · Avcılar: yağmur başlıyor. Şemsiyen ofiste; şemsiyeler plazaların doğal yaşam alanıdır. |
| 06:20 · Metrobüs: kapanan kapıdan gir (oynanabilir) | 20:15 · Metrobüs: son durakta inmeye çalış (oynanabilir, 30 sn). İnemezsen bir tur daha. |
| 06:05 · Kapı önü: zifiri karanlık | 20:35 · Kapı önü: yine zifiri karanlık. Bugün hiç gündüz olmadı. |
| 05:40 · Ev: alarm, erteleme, erteleme | 23:50 · Yatak: alarmı 05:40'a kuruyorsun. Sonra 05:45'e. Sonra 05:50'ye. |

**Döngüye bağlanan son (5 saniye):** Siyah ekran. Anlatıcı: "Ve döngü tamamlandı. Biyologlar bu davranışı göç olarak sınıflandırır. İnsan kaynakları ise kariyer olarak." Ardından sabahın ilk karesi bir an görünüyor: telefon ekranında "05:40 · SALI", alarm çalmaya başlıyor ve kesiliyor. Ekranda: "GÜN 2 · SALI. Bugün yollar kilit." Bir sonraki run bu sabahtan başlıyor.

**Günler ve hafta döngüsü**

- Her run haftanın bir sonraki günü. Her günün küçük bir kuralı var: Pazartesi normal; Salı yollar kilit (ilk 2 saat yavaş); Çarşamba yemekhanede kuru fasulye günü (Yemekhane Kuyruğu iki kat kalabalık); Perşembe İK eğitim günü (Toplantı Davetleri iki kat); Cuma "Cuma 17:30" günü (Genel Müdür daha güçlü, kazanınca çifte prim).
- Cumayı bitirince "Hafta Sonu" ekranı açılıyor: meta-ilerleme dükkanı burada. Üstte "Pazar akşamı sendromu" geri sayımı var; Pazar 21:00'de ekran kararmaya başlıyor.
- Tam prolog sadece ilk gün oynanıyor. Sonraki günlerde 10 saniyelik bir "sabah özeti" var: günün kuralı, bir anlatıcı cümlesi ve atla butonu.

**Kapanış twistleri.** Her kazanılan run'da akşam sekansına bir twist karışıyor: bir sahne değişiyor ve çoğu ertesi günün run'ını etkiliyor. Aynı twist üst üste gelmiyor; nadir olanların ihtimali %5, bazıları belli bir koşula bağlı. Oyuncu sekansı ezberlese bile "bu akşam ne olacak" merakı kalıyor.

| Twist | Sahne | Ne oluyor | Ertesi güne etkisi |
| --- | --- | --- | --- |
| Son Dakika Toplantısı | 17:59 Açık ofis | Teams daveti geliyor: "5 dk." Kapanış durup 60 saniyelik fazla mesai dalgası başlıyor | Dayanırsan çifte prim |
| Murat Bey Yok | 18:01 Çay ocağı | Murat Bey'in yerinde bir kahve otomatı: "Murat Bey'in yerine Bedo'yu aldık." | Ertesi gün Murat Bey dönüyor: "İzindeydim abim." O gün çay iki kat iyileştiriyor |
| Turnike Bırakmıyor (nadir) | 18:03 Turnike | Kart akşam okumuyor. "Sistem seni içeride tutmak istiyor." | Gizli "Gece Mesaisi" haritası: ışıklar kapalı, korku modu |
| Müdürle Metrobüs | 18:45 Zincirlikuyu | Müdürünle aynı kapıdan biniyorsun. "İnsan cehennemi ateş sanar. Oysa cehennem, müdürünle Avcılar'a kadar yapılan sohbettir." | Ertesi gün Müdür seni tanıyor: Mikro Yöneticiler sana daha çabuk yöneliyor |
| Maaş Yattı | 19:40 Avcılar | 18:05'te "Maaşınız yatırıldı", 18:06'da "Kredi kartı borcunuz ödendi" bildirimi. Bakiye: 12 TL | O run'ın altını 2 katı, ama Hediye Parası Toplayan da 2 kat |
| Zam Maili | 18:00 Gelen kutusu | İK'dan "Enflasyon farkı olarak %3 iyileştirme" maili. Anlatıcı bir süre sessiz kalıyor | Ertesi gün tüm zombiler biraz daha yavaş: moral herkes için düşük |
| Bedo Terfi Aldı (Bedo yenildiyse) | 18:00 Gelen kutusu | "Yeni ekip yöneticimiz Bedo'ya başarılar dileriz." | Ertesi gün Bedo müdürün olarak mini-boss dönüyor |
| Patronun Oğlu Metrobüste (nadir) | 20:15 Metrobüs | Hayatında ilk kez metrobüse binmiş: "Bu servis mi?" | Gizli final için ilk ipucu |
| Uyuyakaldın | 20:15 Metrobüs | Son duraktan geri dönen sefere kadar uyuyorsun, eve 22:10'da varıyorsun | Ertesi gün -%10 maksimum can (uykusuzluk) |
| Arife (sezonluk) | 17:59 Açık ofis | Bayram öncesi gün mesai 13:00'te bitiyor: kapanış öğlen başlıyor, sokakta güneş var | Gün 13:00'te yarıda bitiyor, prim 2 kat |

**Personaya özel twistler**

- **Pınar:** Annesi arıyor: "Kızım, memurluk sınavına gir, devlet kapısı garantidir." Ertesi gün kart seçiminde bir kez "Kamu Hayali" kartı çıkıyor (+%20 can, -%10 hız).
- **Mahmut Abi:** Kahvede eski iş arkadaşıyla karşılaşıyor; o da geri dönmüş, başka bir plazada. "Biz bu işi 30 yıldır böyle yapıyoruz" diye gülüşüyorlar. Ertesi gün Kıdemliler ona saldırmıyor.

**Kaybetme kapanışı (Fesih):** Güvenlik kartını alıyor. Saat 14:20 ve metrobüs ilk kez bomboş; oturacak yer bile var. Anlatıcı: "Kovulmak, İstanbul'da oturarak eve dönmenin bilinen tek yoludur." Ertesi sabah aynı alarm çalıyor, ama başka bir plazada işe başlıyorsun: "İstanbul'da yeterince plaza var. Biri seni mutlaka işe alır."

**Persona kapanışları**

- **Pınar:** LinkedIn'e "İlk günüm harikaydı! 🙏 #yenibaslangiclar" yazıyor. Gönderiyi 3 kişi beğeniyor: annesi, bir İK botu ve Bedo.
- **Mahmut Abi:** Eve gelip emekli maaşının yattığını görüyor. Hesaplıyor. Alarmı yine 05:00'e kuruyor.

**Özel kapanışlar**

- **Bedo ekibindeyse:** Bedo akşam mesaiye kalıyor ve senin raporlarını o bitiriyor. Anlatıcı: "İlk kez bir AI senin yerine çalıştı. Sen ise metrobüste yine ayaktaydın."
- **Gizli final (Patronun Oğlu yenildi):** Holding'in en üst katında boş CEO koltuğu. Oturuyorsun. Telefon çalıyor: "Efendim, hafta sonu bir bakabilir misiniz?" Döngü sende de kırılmıyor.
- **Gerçek son: İstifa** (10 kez 18:00'e ulaşınca açılır): Kartını masaya bırakıp kendi şirketini kuruyorsun. Anlatıcı: "Artık 7/24 çalışıyorsun. Ama patron sensin." Ardından yeni mod açılıyor: Startup.

**Oyun içinde Murat Bey:**

- **"Murat Bey çay getirdi":** 2–3 dakikada bir ekranın kenarından tepsiyle giriyor ve yere tavşan kanı çay bırakıyor (can yeniler).
- **Çay Ocağı:** Haritada sabit bir güvenli bölge. İçerideyken 5 saniye düşman giremiyor, sonra 60 saniye bekleme süresi var.
- **Boss öncesi:** Tek satırlık bir uyarı veriyor ("Evladım, öğle toplantısı geliyor, hazırlıklı ol").
- **Gizli karakter:** Oyunu ilk kez bitirince oynanabilir hale geliyor.

## Oynanabilir karakterler

Ana karakter kadın ya da erkek seçiliyor ve her biri ayrı bir persona: kendi silahı, oyun tarzı, replikleri ve prolog açılışı var. Daha fazla persona kariyer basamaklarıyla açılıyor.

**Karaktere özel evrimler (2026-11-30):** Her karakterin kendi silahı SV5 + eşleşen pasifle evrimleşir: Ice Latte + Çift Espresso → Venti Soğuk Demleme · Faks + Geniş Monitör → Telgraf · Legacy Kod + Tepsi → Monolit · Hallederiz + Terfi Hırsı → Hallettik ("sonra bakarız" yok) · Sessize Al + Geniş Monitör → Rahatsız Etmeyin · Gruba Yaz + Ağ → Herkese Yanıtla · Lodos + Rahat Ayakkabı → Poyraz · Kopyalar + Terfi Hırsı → Ajans · Avuç İçi + Tepsi → Tek Ders · Gül + Çift Espresso → Buket (daha uzun büyü). Evrimler temel silahın mekaniğini güçlü sayılarla kullanır (`WD.base`).

**Vuruş hissi ve boss uyarıları (2026-11-30):** Vurulan düşman beyaz parlar ve hafif ezilir; devrilende küçük piksel patlaması (boss'ta büyük + 0,14 sn donma); kritik ve büyük vuruş sayıları büyük ve kısa "pop"lu; mermi/bant yiyince küçük sarsıntı. Boss uyarıları (`systems/bosses.ts drawBossTells`): Genel Müdür atılmadan 0,8 sn önce yönü kilitli kırmızı şerit + ok (yana kaçılır); Performans Müdürü not yelpazesinden 0,6 sn önce mor nişan çizgileri; Bedo mermi halkasından önce dönen mavi halka; GM "hafta sonu" mailinden önce yanıp sönen işaret; destek çağırmadan önce doğacakları yerde sarı halkalar.

**Sabah yolu (2026-11-30):** İlk gün uzun prolog + metrobüs eğitimi; sonraki her mesai başı "Geç" ile atlanabilir uzun sabah: ev (günün sözü) → karakterin kendi ulaşımı + kısa oynanabilir yolculuk → Ataşehir'e varış → turnike → çay ocağında Murat Bey'le karaktere özel muhabbet → 09:00 bugünün kuralı (varış/turnike/muhabbet güne göre döner; "kart evde" sabahı turnike de ona göre). Ulaşım (Pınar plaza otobüsü, Serkan metrobüs, Mahmut dolmuş, İbrahim şirket servisi; açılacaklar: yöneticiler kendi arabasıyla E-5 trafiğinde, Erhan metrobüs, Hale metro, Nuri scooter) + günün rastgele sabah durumu → bugünün kuralı ve sabahın etkisi. Sabah durumları (`data/commute.json`): sıradan (en sık), yağmur (hız -%8), güneş (hız +%8), trafik (puan -%10), boş koltuk (+0,5 can/sn), uyuyakaldın (can -%10), dinç (can +%10), yolda kahve (silahlar %7 sık), tıklım tıklım (hasar +%8), erken vardın (puan +%10), kart evde (hasar -%8). Koltuk/kalabalık yalnız toplu taşımada. Etki gün başlığında da yazar. Ev ve araç panelinden sonra kendi aracında kısa oynanabilir yolculuk (metrobüs eğitiminin günlük hâli, terfi yok): otobüs (kırmızı koltuk, "Şoför bey, inecek var!"), metrobüs/metro, dolmuş (dar, "Parayı uzatır mısınız?"), şirket servisi; "tıklım tıklım" sabahı kalabalık ×1,6, "boş koltuk" ×0,6. "Yolu geç ›" ya da Ayarlar → "🚌 Yolda oyna: kapalı". Araba/scooter ile gelenler (Hüseyin, Mehmet, Timur, Nuri): E-5 kilit, araç kenarda kalır; üç şerit duran arabanın arasından plazaya yürünür (arabalar engel, kornalar, sürücü lafları), "öfkeli sürücüler" iner, otopark bariyeri kalkınca biter. Akşam dönüşü de kendi aracında (mail → dönüş → twist → yatak); "müdürle aynı kapı" ve "uyuyakaldın" twist'leri karakterin aracında geçer, arabalılara gelmez.

**Boss'a karşı güç (2026-11-30):** Hedefli silahlar menzilde boss varsa önce onu hedefler (boss önceliği; tek parmakla nişan alınamıyor, kalabalıkta boss hiç "en yakın" olmuyordu). Boss canları gün ortası donanımıyla (~20–40 hasar/sn) boss'a giren oyuncunun ~20–40 sn'de keseceği şekilde: Performans Müdürü 700, Bedo 900, Genel Müdür 1.400, Son Dakika Müdürü 700, Kuyruk 500 (2026-11-30 ölçümünde tempo çarpanları vardı; tempo kalktı, güncel çarpanlar `balance.json`; hafta başına +%20). Serkan'ın Kartvizit'inin ilk kartı boss'a (yoksa en yakına) gider.

**Güç dengesi (2026-11-30, 10 karakter):** Her karakterin toplam gücü eşit, yetenekleri farklı. Ölçü `npm run game:balance`: düşmandan kaçan, puan toplayan, kartları rastgele seçen bot; ×2,5 hasarda 24–32 mesai. Güç puanı = hayatta kalma oranı + devrilen düşman. Son ölçüm: Pınar 0,75 · Mahmut 0,78 · İbrahim 0,79 · Serkan 0,76 · Hale 0,76 · Hüseyin 0,75 · Erhan 0,77 · Mehmet 0,76 · Timur 0,74 · Nuri 0,79. Mahmut tank; Serkan en hızlı terfi; Hale bildirimlere bağışık ama yavaş; Hüseyin dondurulamaz; Erhan boss'ları sezer; Mehmet mermi atlatır; Timur dururken güçlü; Nuri az dayanır ama çok devirir. **Gündem/lanet (2026-12-01):** dört karakter, K=2,5 Pazartesi tabanı ham hayatta kalma 0,33 (N=36); Çaysız Mesai −9 puan, diğer lanetler botta ceza üretmiyor; Mahmut + Kapalı Oda bedava (16→21/36). Ayrıntı: "Günün gündemi ve mesai lanetleri". **FD-D (2026-12-03, kısa Cum h1 orta, N 32):** fark 88 → 66 puan; alt üçlü (Pınar, Nuri, Hüseyin) sayıyla kalkmıyor, kökü sürdürme aracı eksikliği. Ayrıntı ve tablo: `character-kits.md` §9. **FS1 (2026-12-03, aynı ölçüm):** alt üçlüye hayatta kalma aracı (Pınar buz kalkanı, Nuri devirme iyileşmesi, Hüseyin tutanak + Yaka Kartı/Ataş havuzu): kısa Pınar 22 → 59, Nuri 16 → 56, Hüseyin 9 → 56; fark 66 → 41 (dipte Hale 34). Ayrıntı: `character-kits.md` §10. **FS3 (2026-12-03, aynı satır, N 128):** Hale'ye `defer` aracı ("Yarına Kalsın": hasarın %55'i ertelenir, çoğu silinir); Cenk hedefi kısa %50–60 / tam < %90: kısa 11 persona %51–59 (önce %39–73), tam mesai tempo kolu (`pace.full.bossDmg` 0,9, `touchT.full` 350). Mahmut artık kartta en sağlam değil (Cenk'e soru). Ayrıntı: `character-kits.md` §11. **FS4 (2026-12-03, N 32–64):** tam mesai tabanı: `pace.full.bossDmg` 0,8 + tam mesaiye özgü alınan hasar (`dtkFull`: Mahmut 1, Murat 1,1): tam 25–74 → 50–83 (hedef %45–85). Ayrıntı: §12. **F2E (2026-12-09, `balance:gate --full`, N 48/persona havuz):** İbrahim can 78 → 84, Mahmut dirilme canı 0,6 → 0,35, kısa ulti dolumu ×1,15, hafta boss canı 0,13 → 0,08; persona farkı havuzda zayıf %31 → %25, orta %23 → %13, güçlü %4 → %10; kapı KIRMIZI 19 → 3. Ayrıntı: `balance-spec.md` §15. **G1 (2026-12-10, `balance:gate` hızlı, N 12 × 4 persona, aynı tohum, `GROUPS=0/1`):** grup doğuşu (F6L) varsayılan açık (`waves.on` 1). Kapalı 8 / açık 9 KIRMIZI; yeni olanlar Pzt h1 orta `gapNoonMin` 7,6 → 6,1 ve `floorPm` %21 → %27, Pzt h1 güçlü `gapNoonMin` 7,6 → 6,1; Cum h1/h3 orta `gapNoonMin` düzeldi. Denenen: grup üyesi puanı `waves.xpMul` 0,75 (11 KIRMIZI; daha düşük seviyede `xpNeed` de düşüyor, terfi sıkışması kalıyor) ve `perHour` [3, 4] (9 KIRMIZI, 5 yeni). `xpMul` alanı 1'de duruyor; kalanlar sonraki denge kartında. **G2 (2026-12-11, `balance:gate` hızlı + N 12 × 4 persona, F6S sonrası):** kapı KIRMIZI 7 → 2. Öğle terfi aralığı ölçüsü en kısa → p10 (`gapNoonP10` ≥ 8 sn; en kısa her satırda taban formülünün öğlen değeriydi, oyuncu hissini değil; p10 9,1–10,6). `floorPm` grupla ilgisiz çıktı (gruplar kapalı %19–32, açık %19–28), altı puan/grup kolu oynatmadı: bant %20 → %30. `promo.gap.per` 2 denendi, öğleden sonra yeni kırmızı verdi, geri alındı. Kalan 2 kırmızı Pzt h1 güçlü öğleden sonra temposu (`gapPmMed` 14,8, `floorPm` %35; sv 17 bandına karşı). Ayrıntı: `balance-spec.md` §17. **T21 (2026-12-12, `KUS=1 P=pinar N=64 K=2.5`, aynı tohum):** Hikâye bayrağı `murat.kus` (dün "Lafı kes") ertesi gün her çayı 15'e indiriyordu: −10,9 puan. Kapsam yalnız Murat Bey'in elden çayı, değer 28 (`policy.json flags`): −1,6 puan (kabul ≤ 2). Tablo: `dynamic-dialogue-facts.md` §2.

**Ice Latte Pınar · Yeni mezun (23)**

- **Görünüm:** Siyah saç (yüksek topuz), önde çapraz omuz çantası, kablosuz kulaklık, elinde şeffaf bardakta ice latte, telefon hep elinde, ayağında kahverengi kürklü kışlık bot. Aklı havada ama hevesli.
- **Başlangıç silahı:** Ice Latte. Fırlatılan bardak çarpınca buz parçalarına ayrılıp etrafa da hasar veriyor.
- **Pasif:** "Hevesli" +%10 XP, hasarın %10'unu fark etmez. 110 can, hızlı.
- **Yapay zekâ + yayıncı:** Yeni mezun bilgisayar mühendisi; her işi yapay zekâya yaptırır, uğraşmaz, mesai içinde yayın açar. Özel terfi kartları: Yayın Açık (seri hızı), Prompt Mühendisi (+puan), Sınır Koyuyorum (itme dalgası). Kariyer: Stajyer → … → Uzman (YZ Destekli) → … → Kurum Yüzü (Gönüllü).
- **Oyun tarzı:** Hızlı büyüyen, risk alan oyuncu için.
- **Replikleri:** "Bu toplantı neden mail değil?", "Yayını açtım. Mesaiyi sonra açarım.", "Terfi dilekçemi yapay zekâ yazdı."
- **Prolog açılışı:** Turnikede "ilk iş günüm" story'si çekerken kartı okumuyor.

**EYT Mahmut · Emekli, geri dönen (52)**

- **Görünüm:** Yaşını göstermiyor: siyah saç (saç çizgisi önde), bıyık yok, kirli sakal; biraz kilolu, belirgin göbek. Ceket/yelek giymez, uzun kollu gömlek; cepte kalem, koltuk altında katlanmış gazete, elinde tespih. EYT ile emekli olmuş, maaş yetmeyince plazaya geri dönmüş.
- **Başlangıç silahı:** Faks Makinesi. Cızırtılı faks sesi halka halka yayılıyor: etrafındakileri yakıyor, geri itiyor, kısa sersemletiyor. (Gazete artık silah değil, yalnızca görünümünün parçası; yakın dövüş Mahmut'u ilk dakikalarda fazla yıpratıyordu.)
- **Pasif:** "Tecrübe" +%10 XP (2026-12-03 FD-D; önce +%20). "Emekli Kalkanı": "Ben emekliyim, beni kim kovacak?" diyerek run başına bir kez ölmüyor. 100 can; karşılığında en yavaş karakter.
- **Oyun tarzı:** Yavaş ve dayanıklı; etrafına alan açan, kalabalığı iten oyuncu için.
- **Replikleri:** "Bizim zamanımızda faks vardı. Daha iyiydi.", "Bu Teams ne ya?", "Murat, bir çay daha."
- **Prolog açılışı:** Murat Bey onu tanıyor: "Mahmut Abi, sen de mi döndün?"

**Demirbaş İbrahim · Kıdemli yazılımcı, şirketin demirbaşı (41)**

- **Görünüm:** 40 yaşlarında; kısa saç (şakaklarda hafif kır), gözlük yok, sinek kaydı traş; açık mavi gömlek + açık kahve ceket, koltuk altında laptop. Şirket onun yazdığı kodun üstüne kurulu; kimse dokunamıyor, o da.
- **Başlangıç silahı:** Legacy Kod. Ayak izine spagetti kod birikintisi bırakıyor: basan takılıyor (yavaşlıyor) ve 0,4 sn'de bir hasar alıyor. Sv5'te iki yama birden.
- **Pasif:** "Sistemi O Yazdı": silahları %13 daha sık çalışır. 120 can (en dayanıklı), hasarın %10'unu almaz.
- **Oyun tarzı:** Yol çizen, düşmanı kendi kodunun içine çeken oyuncu için.
- **Replikleri:** "Ona dokunmayın. Neden çalıştığını ben de bilmiyorum.", "Bu bir bug değil, feature.", "Cuma deploy yapılmaz."

**Neyse Hale · Hayattan bıkmış (31)** (2026-11-30'da oynanabilir; 3 Fesih'te açılır)

- **Görünüm:** Bol gri hırka, siyah balıkçı yaka, uzun düz kahve saç, büyük siyah kulaklık, yorgun göz altları, elde kocaman soğumuş kahve kupası.
- **Silah:** Sessize Al (yalnız onda): etrafına mor sessize alma dalgası; hasar + yavaşlatma, bildirim düşmanlarına ×2.
- **Pasif:** Bildirim düşmanları (grup, reply-all, toplantı daveti, "bir dakika") ona hasar veremez. 118 can, hasarın %15'ini almaz, yavaş.
- **Özel kartlar:** Okundu Cevap Yok (bildirimlere hasar), Neyse (az canda daha az hasar), Gürültü Önleyici Kulaklık (alan). Ulaşım: metro.

**Kurumsal Hüseyin · Birim müdürü (40)** (2026-11-30'da oynanabilir; 8 mesaide açılır)

- **Görünüm:** Serkan'ın müdür olmuş kurumsal hâli: dar gri takım, beyaz gömlek, bordo kravat, geriye taranmış saç (şakaklar kır), önde telefon (her şeyi gruba yazar), arka elde ısıtılmış tütün cihazı (marka yok), terasta mola.
- **Silah:** Gruba Yaz (yalnız onda): mesaj düşmandan düşmana iletilir, her iletilişte hasar %15 büyür.
- **Pasif:** Dondurma ve yavaşlatma işlemez ("bir dakikan var mı", kıdemli alanı, böcekler). 125 can.
- **Özel kartlar:** Herkesi Etiketle (+kişi), Teras Molası (20 sn'de can), Rapor Ettim (sersemletme). Ulaşım: şirket arabası, trafik (oynanabilir yolculuk yok, panel).

**Lodos Erhan · Havaya fısıldayan yazılımcı (34)** (2026-11-30'da oynanabilir; bir Cuma mesaisini bitirince açılır)

- **Görünüm:** Koyu yeşil kapüşonlu (kapüşon ensede), rüzgârda kumral dağınık saç, kot, sneaker; elde yeşil ekranlı "radar" tablet.
- **Silah:** Lodos (yalnız onda): en yakın düşmana (boss varsa ona) doğru sert rüzgâr; hattı vurur, savurur.
- **Pasif:** Boss'ları, kuşatma halkalarını ve fırtınaları 10 sn önce sezer ("LODOS FISILDADI"); boss'lara %20 fazla vurur. 108 can, hızlı.
- **Özel kartlar:** Rüzgârı Dinle (alan), Rollback (30/24/18 sn'de bir darbeyi geri alır), Barometre (boss'a hasar). Ulaşım: metrobüs.

**Ajan Mehmet · Müdür (45)** (2026-11-30'da oynanabilir; tek mesaide 1.500 etkisiz)

- **Görünüm:** Siyah takım, beyaz gömlek, ince siyah kravat, içeride bile güneş gözlüğü, kıvrık kablolu kulaklık, kazınmış saç.
- **Silah:** Kopyalar (yalnız onda): yanında yarı saydam kopyaları belirir (4 sn), etraflarındakilere vurur.
- **Pasif:** Boss mermilerinin %15'ini eğilerek atlatır, hasarın %10'unu almaz. 118 can.
- **Özel kartlar:** Ekip Kurdum (+kopya), Hafta Sonu Mesaisi (hasar), Gizli Toplantı (atlatma + temas). Ulaşım: kendi arabası (panel).

**Sensei Timur · Direktör (58)** (2026-11-30'da oynanabilir; üç mesai kazanınca açılır; eskiden tam mesaiyi bir kez kazanmaktı)

- **Görünüm:** Krem keten kruvaze ceket ve kuşak, koyu bol pantolon, beyaz saç + tepede topuz, göğse inen uzun beyaz sakal, sakin yarı kapalı gözler.
- **Silah:** Avuç İçi (yalnız onda): en yakın hedefe (boss önce) tek, sert, altın darbe; çevresine sıçrar, kısa sersemletir.
- **Pasif:** Dururken hasar +%40; yavaş yürür. 122 can.
- **Özel kartlar:** Sabır (dururken daha güçlü), Ders Verdim (dururken devirince can), Ustalık (+hedef). Ulaşım: makam aracı (panel). Murat Bey ona "hocam" der.

**Don Juan Nuri · Playboy danışman (30)** (2026-11-30'da oynanabilir; tek mesaide ₺250 prim)

- **Görünüm:** Tamamen kel (tepede parıltı), uçları kıvrık ince bıyık, pembe gömlek (yaka açık), altın zincir, beyaz pantolon, kahve loafer, elde kırmızı gül; göz kırpar.
- **Silah:** Gül (yalnız onda): en yakınlara dönerek uçan gül; isabet edeni 0,8 sn büyüler.
- **Pasif:** Yalakalar ona dokunmaz, onun için savaşır (dibindeki düşmana vurur); saatlik fatura keser (60 oyun sn'de +₺2, mesai sonu prime eklenir). 108 can, hızlı.
- **Özel kartlar:** Çapkın (+gül), Saatlik Ücret (daha çok prim), Hayran Kitlesi (yalakalar daha sert). Mizah kendi egosu ve faturası üstüne; kimseyi hedef almaz. Ulaşım: scooter (panel).

**Hallederiz Serkan · Danışman, 3. yıl (27)**

- **Ton (2026-11-30):** Kolpacı ama iyi niyetli: "aynen abim", "canım abim", "ayarlarız", "benim adamlar"; her şeyi tanıdıkla çözeceğine inanır, kimseyi tanımaz. Örnek: "Müdürüm, yeğeninize staj ayarlarız.", "Kardeşlerim kartvizite kafa atıyor abi."

- **Görünüm:** Dar lacivert takım, beyaz tişört, beyaz sneaker, siyah jöleli kabarık saç, hafif sakal, kalın çerçeveli gözlük, elde telefon, cepte kartvizit. Network ve LinkedIn adamı; kısa yoldan köşeyi dönmeye çalışıyor, hep de kopartıyor.
- **Başlangıç silahı:** Kartvizit (ana silah) + **"Hallederiz"** (yalnızca onda): en yakınlara söz balonu fırlatıyor, isabette patlıyor; %20 ihtimalle "Sonra bakarız" olup hiçbir şey yapmıyor.
- **Pasif:** "Network": puanları %40 daha uzaktan kapar, +%10 XP. 110 can, hasarın %5'ini almaz, en hızlı.
- **Oyun tarzı:** Hızlı, kırılgan, şansına güvenen oyuncu için.
- **Replikleri:** "Abi sen hiç dert etme, hallederiz.", "Bunu raporda 'öğrenim fırsatı' yazarız.", "Torpil değil abi, referans."

**Açılan personalar**

| Persona | Görünüm | Başlangıç silahı | Pasif ve oyun tarzı | Repliği | Nasıl açılır |
| --- | --- | --- | --- | --- | --- |
| Kurumsal Hüseyin · Birim müdürü (40) | Kâküllü koyu kumral saç (kulakları örter), sinek kaydı traş, gömlek + kravat, birleşmelerden kalma 4 logolu yaka kartı, elde telefon (her şeyi gruba yazar), terasta ısıtmalı tütün çubuğu (marka adı yok). Kişilik: Hallederiz Serkan'ın müdür olmuş, kurumsallaşmış hali; "bilginize" adamı | Arşiv Klasörü: ağır, yavaş, düşmanı geri iter | "Her Şeyi Gördüm": dondurma ve yavaşlatma etkilerine bağışık ("Bir dakikan var mı?", Kıdemli alanı). Sağlam ama sıkıcı | "Gruba attım. Bilginize." · "Üç genel müdür eskittim." | 8 mesai bitir, sonuç fark etmez (sadakat ödülü) |
| Lodos Erhan · Havaya fısıldayan yazılımcı | Kumral, kapüşon, mekanik klavye, ekranında hep hava radarı | Yağmur Bulutu: üstünden takip eder, rastgele düşmana yıldırım düşürür; seviyeyle fırtınaya dönüşür | "Tahmin": boss ve olayları 10 sn önce haber alır. Günün havasını (yağmur, lodos, kar) kendi lehine çevirir | "17:40'ta sağanak var, şemsiyeni al." · "Cuma günü prod'a deploy edilmez." | Bir Cuma mesaisini bitir |
| Sensei Timur · Direktör | Uzun beyaz sakal, keten gömlek, masasında bonsai, elinde yeşil çay | İç Huzur: etrafında zamanı yavaşlatan alan, içindeki düşmanlar ağır çekimde | "Sükunet": hareketsizken hasar +%40, hareket ederken -%15 hız. Sabır oyunu | "Acele eden toplantıya erken gelir. Toplantı yine uzar." · "Evlat, maile cevap vermemeyi öğren." | Tam mesaiyi (10 dk) bir kez kazan (sabır) |
| Ajan Mehmet · Müdür | 3 numara saç, siyah takım, siyah kravat, içeride bile güneş gözlüğü, kulaklık kablosu, sıfır duygu | Ctrl+C / Ctrl+V: kendi kopyalarını çağırır, kopyalar da ateş eder | "Prosedür": %15 ihtimalle mermiyi ağır çekimde eğilerek atlatır | "Bay Mahmut… toplantıya geç kaldınız." · "Kaçınılmaz olan, hafta sonu mesaisidir." | Tek mesaide 1.500 etkisiz |
| Don Juan Nuri · Playboy danışman | Kel kafa, ince kıvrık bıyık, düğmeleri açık gömlek, altın zincir, kolonya kokusu | 40 Slaytlık Deste: slaytları yelpaze gibi fırlatır | "Karizma": yakınındaki Yalakalar ona hayran olup onun için savaşır. "Saatlik Fatura": her saniye altın kazanır, can yenileyemez | "Bu bir framework meselesi, cariño." · "Saatim 4.000 TL, bu cümle 2 dakika sürdü." | Tek mesaide ₺250 prim al |
| Neyse Hale · Hayattan bıkmış | Sarışın, renkli gözlü, oversize ceket, termos kahve, sürekli göz devirme | Göz Devirme: önündeki koni alanda düşmanları sersemletir | "Sessiz Mod": WhatsApp, Reply-All gibi bildirim düşmanları ona dokunamaz. "Neyse": %25 ihtimalle hasarı umursamaz. Canı azaldıkça güçlenir | "Toplantıdayım. Ruhen değil." · "Pazartesi diye bir gün olmamalı." | 3 Fesih Bildirimi al (bıkmışlık ödülü) |
| Çay Ustası Murat Bey (gizli, 45; "abim" der) | Ofis görevlisi önlüğü, tepsi | Çay Tepsisi (yörünge) | Saniyede +0,5 can yenileme | "Abim, çayın soğudu." | 18:00'e ilk kez ulaş |

Yedek persona fikirleri (sonraki güncellemeler için): Mert (satışçı), Nurten Abla (25 yıllık muhasebeci), Can (IT'ci), Selin (Erasmus'tan dönen).

Mehmet Müdür'deki "Ajan" göndermesi parodi düzeyinde kalıyor: film karakterinin adı ve birebir görünümü kullanılmıyor. Hale'nin mizahı görünüşüne değil tükenmişliğine ve laf sokmasına dayanıyor.

**Lakap kuralı:** Her personanın önce lakabı geliyor, sonra adı (Neyse Hale, Ajan Mehmet). Persona seçim kartında lakap büyük harflerle, ad ve unvan altında küçük yazıyor. Lakap, karakterin tek cümlelik özeti ve en bilinen repliğinin kaynağı.

**Ana karakter cevap veriyor:** Bir düşman laf attığında karakter yaklaşık %25 ihtimalle (12 sn arayla) personasına uygun bir lafla karşılık veriyor ("Bir toplantı daha…" → Pınar: "Bu toplantı neden mail değil?", Mahmut: "Bizim zamanımızda toplantı yoktu, çay vardı."). Boss girişinde, can azalınca, terfide, çay alınca, evrimde ve her 150 etkisizde de kendi cümlesi var. Ayrıca duruma göre anlık kara ofis/IT mizahı: mesai başı, ağır hasar, etrafı sarılınca, uzun süre durunca, son yarım saat, boss düşünce, simit/toplu mail/zarf alınca ve her gün içi olayda (yalaka halkası, reply-all fırtınası, onay zinciri, botlar…) persona sesiyle tek satırlık tepki. Aynı satır kısa sürede tekrar edilmiyor; günde ortalama 40–70 replik. Karakter balonu yeşil, düşmanlarınki krem, boss'larınki boss rengi.

Karakter seçim ekranı bir "İşe Giriş Formu" gibi tasarlanıyor: persona kartı, fotoğraf, departman ve kilitli olanlar için "İK onayı bekleniyor" damgası.

## Düşmanlar

Düşmanlar yeni bir çalışanın kariyerini engelleyen 5 kategoriye ayrılıyor. Her düşmanın kendine ait bir mekaniği var; sadece canı ve hızı farklı olan düşman yok. Hasar ve can değerleri zamanla ölçekleniyor (çarpan = 1 + saniye/220).

| Düşman | Kategori | Giriş | Mekanik | Repliği |
| --- | --- | --- | --- | --- |
| Plaza Zombisi | Temel | 09:00 | Yavaş, sürü halinde gelir | "Pazartesi…" |
| Yalaka | Kültür | 09:27 | Hızlı ve kırılgan, müdürün etrafında halka kurar | "Müdürüm, çok haklısınız!" |
| WhatsApp Grubu | Dikkat dağıtıcı | 10:00 | Yeşil balonlar halinde dalgalı uçar | "Günaydın 🌹" |
| Reply-All | Dikkat dağıtıcı | 10:12 | Zikzak çizer, fırtına halinde de gelir | "RE: RE: FW:" |
| "Bir dakikan var mı?" | Dikkat dağıtıcı | 10:30 | Değerse seni 0,5 sn dondurur | "Çok kısa, söz." |
| Dedikoducular | Kültür | 11:00 | 2–3'lü grup; fısıltı alanı XP kazancını %30 düşürür | "Duydun mu?" |
| Toplantı Daveti | Bürokrasi | 11:30 | Dayanıklı, yavaş | "Ekranımı görüyor musunuz?" |
| Fikir Hırsızı | Rakip | 12:30 | Yerdeki XP'lere koşup kapar; yakalarsan çaldıklarını %50 bonusla geri verir | "Aslında benim fikrimdi." |
| Hediye Parası Toplayan | Dikkat dağıtıcı | 13:00 | Değerse altınını çalar | "Ayşe Hanım için 200 TL." |
| Kıdemli | Kültür | 13:30 | Tank; "değişime direnç" alanı seni %25 yavaşlatır | "Biz bu işi 20 yıldır böyle yapıyoruz." |
| Torpilli | Rakip | 14:00 | Tek hedefli hasarın %70'ini yok sayar, geri itilmez; alan hasarıyla erir | "Dayım var." |
| Islak İmza Memuru | Bürokrasi | 14:30 | Yere 6 sn duran kaşeli evrak duvarları bırakır | "Aslı gelsin." |
| Mikro Yönetici | Yönetim | 15:30 | Yavaş, çok sağlam, büyüteçli | "Ekranını paylaşır mısın?" |
| Onay Zinciri | Bürokrasi | 16:00 | Yılan gibi; halkalar Şef → Müdür → Direktör → GM. Sondan başa kesilir | "İmzaya çıktı." |
| Acil Talep | Yönetim | 16:30 | Çok hızlı kırmızı post-it | "DÜN LAZIMDI!" |
| Son Dakika Müdürü | Yönetim | 17:30 | Sadece son yarım saatte, çok hızlı | "Giderken şuna bir bak." |

Kadın ve erkek varyantlar zombi, dedikoducu, kıdemli ve yönetici tiplerinde karışık çıkar.

**AI Ajan Bedo ve Otomasyon Botları.** Çalışanların yeni korkulu rüyası "AI işimi alacak" korkusu. Bedo, 16:30'da gelen bir boss. İnsansı bir asistan robot (2026-11-30): kask gibi baş, göz şeritli ekran-vizör, kulaklarında ışık, V gövde, havada süzülür; göğsünde sohbet balonu amblemi, mavi kurumsal kravat, elleri fare imleci, başında dönen yükleniyor halkası. Sinirlenince kırmızıya dönüp glitch'leniyor: "Merhaba! Ben Bedo, bu departmanın yeni dijital çalışanıyım." 14:30'dan sonra onun küçük Otomasyon Botları da normal düşman olarak geliyor: yerdeki XP'leri toplayıp "Bu görevi otomatikleştirdim" diyor, yani işini elinden alıyor.

- **Öğrenme mekaniği:** Bedo'ya aynı silahla çok vurursan "Bunu öğrendim" der ve 15 saniye o silaha bağışık olur. Oyuncuyu farklı silahlar kullanmaya zorlar.
- **2. aşama:** %50 canda en çok kullandığın silahı kopyalayıp sana geri ateşler.
- **Yenince:** Bedo düşman olmaktan çıkıp ekibine katılır. Kalıcı olarak "Kendi Ajanın" yardımcısı açılır: yanında uçan ve otomatik ateş eden bir drone. Mesaj: AI'dan korkan değil, onu kullanan kazanır.
- **Replikleri:** "Bu işi 3 saniyede yaptım.", "Prompt'unuzu biraz daha netleştirir misiniz?", "Maaş istemiyorum, sadece GPU."

## Bosslar ve mesai akışı

Mesai 4 boss kapısına bölünüyor, bir de gizli final var. Her boss bir kariyer engeli; yenince "İkramiye Zarfı" düşürüyor (ücretsiz terfi ve slot animasyonu). Gerçek süre = (oyun saati − 09:00) × 100 saniye/saat.

| Oyun saati | Gerçek süre | Olay | Tür | Mekanik |
| --- | --- | --- | --- | --- |
| 09:00 | 0:00 | Mesai başladı | Başlangıç | Sadece zombiler |
| 10:48 | 3:00 | Yalaka Halkası | Olay | 22 yalaka seni çember içine alır |
| 12:00 | 5:00 | Yemekhane Kuyruğu | Boss | Kuyruk halinde ilerleyen dev kalabalık, başında tepsili "Kuyruk Başı"; kuyruğu kesersen parçalara ayrılır |
| 13:12 | 7:00 | Reply-All Fırtınası | Olay | Ekranı bir uçtan öbür uca geçen mail duvarı |
| 14:00 | 8:20 | "Murat Bey çay getirdi" | Yardım | Garantili can paketi |
| 15:00 | 10:00 | Performans Müdürü (eski Çan Eğrisi) | Boss | Ekrana bir eğri çizer; eğrinin altında kalırsan hasar alırsın. Aşama geçtikçe eğri yükselir |
| 16:12 | 12:00 | Bütçe Kesintisi | Olay | 20 sn boyunca silah alanı -%20 |
| 16:30 | 12:30 | AI Ajan Bedo (Dijital Dönüşüm) | Boss | Silahlarını öğreniyor: aynı silahla çok vurursan ona 15 sn bağışıklık kazanır. Otomasyon Botları çağırır; %50 canda en çok kullandığın silahı kopyalayıp sana geri ateşler |
| 17:30 | 14:10 | Genel Müdür | Boss | "Hafta sonu bakarsınız." Dash atıp yalaka çağırır; takip eden "hafta sonu" mermileri atar |
| 18:00 | 15:00 | Mesai bitti | Kazanma | Turnikeden kart basma animasyonu |
| 18:00+ | 15:00+ | Patronun Oğlu | Gizli final | "Londra'da MBA'ini bitirip döndü, yeni CEO." Sadece Holding haritasında, fazla mesai modunda |

Ara sahnelerde Murat Bey boss öncesi tek satırlık bir uyarı verir.

## Günün gündemi ve mesai lanetleri

*(2026-12-01, revizyon B3; kod `game/src/systems/agenda.ts`, veri `game/src/data/agenda.json`)*

**Amaç:** Aynı gün kuralı (Pazartesi–Cuma) her hafta aynı mesaiyi üretmesin. Gündem dünyayı değiştirir, lanet oyuncunun sabah seçtiği isteğe bağlı risk/ödüldür. İkisi de küçük ve okunur: bir cümlelik etki, tek eksen, prim karşılığı.

**Eksen ayrımı:**
- **Gündem** (sistem seçer, her mesai bir tane; dünkü gelmez): yalnız dünya eksenleri: düşman hızı (`espd`), canı (`ehp`), doğma sıklığı (`spawn`), iyileşme (`heal`), düşman türü ağırlıkları (`ew`), boss canı/saati (`boss`), prim (`pay`). Oyuncu eksenlerine (`hp`, `area`, `xp`, `regen0`) dokunamaz (`mergeFx` süzer).
- **Lanet** (oyuncu seçer, sabah 2 aday + "Lanetsiz"): oyuncu eksenleri de serbest. Primi yalnız kazanınca.
- Etkin ağırlık = `w × days × week × who`; `not` listeleri sıfırlar (gün kuralı, sabah durumu, dünkü twist etkisi, persona). Cuma'da risk > 1,1 gündem gelmez (`FRI_RISK_MAX`).

**Gündem havuzu**

| id | Ad | Etki | Prim | Ağır gün / kişi | Engel |
| --- | --- | --- | --- | --- | --- |
| sakin | Olağan Gün | yok | — | w 3 | — |
| denetim | İç Denetim | düşman %15 hızlı (risk 1,15) | +%30 | Sal/Çar/Per ×1,5; hafta 2–3 ×1,5; Hüseyin ×2 | twist `zam` |
| sunum | Sunum Günü | Bedo 16:03'te (705 sn), canı %15 az | +%15 | Çar ×2; Pınar ×1,5 | — |
| sprint | Sprint Sonu | %12 sık doğar, canları %10 az | — | Per ×2; İbrahim ×1,5 | sabah `kalabalik` |
| kopru | Köprü Günü | %15 seyrek doğar | −%15 | Pzt/Cum ×2; hafta 1 ×1,5; Mahmut/Hale ×1,5 | Salı |
| sunucu | Sunucu Bakımı | mesaj/mail yok, botlar ×2 | +%10 | İbrahim ×2, Erhan ×1,5 | Hale |
| yemekhane | Yemekhane Tadilatta | çay/simit %30 fazla; Kuyruk canı %20 fazla | — | Pzt/Sal ×2 | Çarşamba; twist `murat`, `muratkus` |
| ceyrek | Çeyrek Sonu | Performans Müdürü canı %20 fazla (risk 1,15) | +%25 | hafta 3 ×2; Nuri/Serkan ×1,5 | — (bkz. prim tavanı) |
| reorg | Yeniden Yapılanma | torpilli ve kıdemli ×1,5 | +%15 | Mehmet/Timur ×1,5 | twist `stajyer` |
| pasta | Doğum Günü Pastası | çay/simit %50 fazla | −%10 | w 0,6 | twist `muratkus`, `kahve` |

**Lanetler** (`CURSE_FROM_RUNS = 2`: 3. mesaiden itibaren; ilk gün ve eğitimde yok)

| id | Ad | Risk | Ödül (prim yalnız kazanınca) | Engel |
| --- | --- | --- | --- | --- |
| kamera | Kamera Açık | düşman %20 hızlı | prim +%30 | — |
| toplanti | Kapalı Oda | maksimum can %20 az | puan +%30 | — |
| tekmonitor | Tek Monitör | silah alanı %20 dar | puan +%15, prim +%15 | — |
| bildirim | Bildirimler Açık | mesaj/mail/davet ×2 | prim +%25 | Hale |
| caysiz | Çaysız Mesai | çay iyileştirmez, can yenileme yok | puan +%10, prim +%35 | twist `murat`, `muratkus`, `kahve` |

**Prim kuralı ve tavan:** Gündem ve lanet primi toplanır, ek pay [−%15, +%60] aralığında kırpılır (`PAY_MIN`, `PAY_MAX`), sonra mevcut çarpanla (hafta, Cuma ×2, twist `fatura` ×1,5 / `maas` ×2) çarpılır. Çeyrek Sonu için ayrı bir "twist `maas`/`fatura` yok" koşulu gerekmiyor: twist gün sonunda rastgele seçilir (oyuncu planlayamaz), riskli gündem Cuma gelmez, bu yüzden en yüksek olası çarpan Çeyrek Sonu + lanet + `maas` + hafta 3 = 1,2 × 2 × 1,6 = ×3,84 (ek pay tavanı +%60); gündemsiz Cuma + `maas` + hafta 3 zaten ×4,8. Tavan yeterli.

**Kararlar (2026-12-01, Bedo):**
1. Çeyrek Sonu: `not` eklenmedi; tavan yetiyor (yukarıda).
2. Sprint Sonu: Perşembe ×2 kalır, "Perşembe'de gelmez" yazılmadı. Ölçümde Perşembe'de (İK günü) zorlaştırmadı, tersine kolaylaştırdı (çok düşman + az can = çok puan); öneri: canları %10 → %5 az, doğma %12 → %15.
3. Köprü Günü: Pzt/Cum ×2 + hafta 1 ×1,5 uygun; öneri: final haftasında sakin gün nadir olsun diye hafta 3 ×0,5. Yemekhane Pzt/Sal ×2 uygun (Çarşamba zaten kuru fasulye kuralıyla çakışmasın diye kapalı).
4. Sunum Günü: Bedo 705 sn, Yalaka Halkası 690 sn: halka sarılırken 15 sn sonra boss intro'su gelir, çift baskı. Öneri 720 (halkadan 30 sn, Performans Müdürü'nden 120 sn sonra, yine 30 sn erken). Birim testi 705'i sabitlediği için uygulanmadı; Engineer testi veriden okuyacak hâle getirince değiştirilecek.

**Ölçüm (2026-12-01, `npm run game:balance` gün kopyası; donmuş build, Pınar/Mahmut/İbrahim/Serkan; taban = Olağan Gün aynı günde; puan = hayatta kalma farkı, yüzde puan; E[prim] = `payout` formülüyle beklenen prim farkı).** Lanetler Pazartesi, N=36 (karakter başına; değişiklikten ÖNCEKİ değerlerle). Gündemler kendi ağır gününde, N=12 (gürültü ±7–9 puan).

| Bileşim | K=1 hayatta | Δ | E[prim] | K=2,5 hayatta | Δ | E[prim] |
| --- | --- | --- | --- | --- | --- | --- |
| taban Pzt (N=36) | 0,89 | — | — | 0,33 | — | — |
| kamera | 0,90 | +1 | +%37 | 0,38 | +6 | +%26 |
| toplanti (xp 1,3) | 0,89 | 0 | +%5 | 0,40 | +8 | +%11 |
| tekmonitor (alan 0,8) | 0,88 | −1 | +%9 | 0,40 | +7 | +%9 |
| bildirim (prim 1,25) | 0,92 | +3 | +%26 | 0,38 | +5 | +%15 |
| caysiz | 0,76 | −13 | +%22 | 0,24 | −9 | +%5 |
| denetim (Sal) | 0,90 | −2 | +%31 | 0,46 | +4 | +%37 |
| ceyrek (H3 Pzt) | 0,94 | +2 | +%26 | 0,46 | −2 | +%24 |
| sunum (Çar) | 0,94 | −2 | +%14 | 0,31 | 0 | +%12 |
| sprint (Per, eski) | 0,92 | +6 | +%13 | 0,42 | +13 | +%23 |
| kopru (Pzt) | 0,85 | −6 | −%20 | 0,29 | −2 | −%19 |
| yemekhane (Pzt) | 0,92 | 0 | +%1 | 0,33 | +2 | +%5 |
| sunucu (Pzt, prim 1,1) | 1,00 | +8 | +%8 | 0,38 | +6 | +%11 |
| reorg (Pzt) | 0,88 | −4 | +%10 | 0,46 | +15 | +%24 |
| pasta (Pzt) | 0,92 | 0 | −%10 | 0,38 | +6 | −%7 |

Okuma: Bot kaçarak oynar, boss'ları hiç devirmez (boss canı ve boss saati etkisi botla ölçülmez: Çeyrek Sonu, Sunum Günü, Yemekhane'nin Kuyruk kısmı **ölçülmedi**). Momentum yönetmeni zorluğu kısmen telafi ediyor; dört lanet (kamera, kapalı oda, tek monitör, bildirim) botu hiç zorlamadı, yalnız Çaysız Mesai −9..−13 puan. **Mahmut + Kapalı Oda bedava:** Mahmut K=2,5'te 16/36 → 21/36, K=1'de 33/36 → 36/36 (tank, %20 can farkını hissetmiyor, +%30 puanı kazanç).

**Önerilen değişiklikler (ölçüme göre; canlı sürüm 2026-12-01 mevcut sayılarla çıktı, öneri ayrı commit, yama: Bedo ayar paketi):** Kapalı Oda puan +%30 → +%15 (cezası ısırmıyor, ödül indi); Tek Monitör alan %20 → %30 dar; Bildirimler prim +%25 → +%15; Sunucu Bakımı prim +%10 → +%5 (iki K'da da kolay); Sprint doğma 1,12 → 1,15, düşman canı 0,9 → 0,95; Çeyrek Sonu prim +%25 → +%20, Performans Müdürü canı +%20 → +%25; Köprü hafta 3 ×0,5. Öneri sonrası yeniden ölçüm **yapılmadı** (süre).

**Ek öneri (birim testi bu sayıları sabitliyor; Engineer testleri veriden okuyunca):** Kamera Açık prim +%30 → +%20, hız %20 → %25 (en cömert lanet: ceza yok, prim +%26..+%37); İç Denetim hız %15 → %20, prim +%30 → +%20 (riskli değil, prim +%31..+%37); Kapalı Oda can %20 → %30 az (Mahmut için); Sunum Bedo 705 → 720.

**Kabul ölçütleri durumu:** nötr gündem ±8 puan: yemekhane, pasta, kopru, sunum içinde; sprint (eski) ve reorg K=2,5'te dışında (reorg N=12 gürültülü, K=1 ile çelişiyor; N=36 tekrar). Riskli gündem −5..−12 puan: denetim ve ceyrek tutmadı (bot boss'la dövüşmüyor, hız cezası kaçana dokunmuyor). Lanet −10..−20 puan: yalnız caysiz. **K=2,5'te ≥0,55 hayatta kalma:** taban zaten 0,23–0,48 (orijinal bot, kayıtsız Pazartesi K=2,5: 11/48 = 0,23); bu ölçüt gündem/lanetten bağımsız tutmuyor. Karakter tablosundaki 0,75'ler bileşik "güç puanı", ham hayatta kalma değil; ölçüt ham orana göre yeniden tanımlanmalı ya da taban dengesi ayrı işte ele alınmalı.

## Silahlar, pasifler ve evrimler

En fazla 6 silah ve 6 pasif taşıyabiliyorsun, her biri 5 seviyeye kadar çıkıyor. Bir silah 5. seviyeye ulaştığında eşleşen pasif de elindeyse, bir sonraki İkramiye Zarfı onu evrimleştiriyor.

**Silahlar ve evrimleri**

| Silah | Davranış | Gereken pasif | Evrim | Evrim etkisi |
| --- | --- | --- | --- | --- |
| Ataş Tabancası | En yakın düşmana ataş atar | Çift Espresso | Ataş Makinesi | Sürekli ateş, delip geçer |
| Yaka Kartı Kırbacı | Önündeki yaya yatay vuruş | Rahat Ayakkabı | Turnike Geçişi | İki yöne vurur, can çalar |
| İnce Belli Çay | Etrafına sıcak çay saçar (alan) | Murat Bey'in Tepsisi | Semaver | Dev alan, vurulduğunda düşmanı yavaşlatır |
| Kartvizit | Shuriken gibi sıçrayarak çoklu hedef | Profesyonel Ağ | Networking Fırtınası | Ekrandaki 10 düşmana zincirleme |
| Kaşe Damgası | Yere vurur, alan hasarı ve sersemletme | Islak İmza | Noter Onaylı | Sersemletme 2 sn, "REDDEDİLDİ" efekti |
| Excel Makrosu | Yere kurulan taret | Geniş Monitör | Pivot Tablo Kalesi | 3 taret, birbirine lazer çeker |
| Post-it Yörüngesi | Etrafında dönen notlar | Kanban Tahtası | Scrum Kalkanı | Mermileri de engeller |
| Sunum Lazeri | Hattaki herkesi deler | Projeksiyon | Projeksiyon Işını | Ekranı tarayan geniş ışın |
| Ajanda Bombası | Rastgele düşmanlarda "İPTAL" patlaması | Esnek Çalışma | Toplu İptal | Ekranın tamamına patlama dalgası |
| Kariyer Postu | "Gurur duyuyorum 🎉" yazan düşmanları kısa süre senin için savaştırır | Bayram İkramiyesi | Viral Post | Etkilenen tüm düşmanlar 8 sn müttefik |

**Pasifler**

| Pasif | Etki (seviye başına) |
| --- | --- |
| Çift Espresso | Bekleme süresi -%8 |
| Rahat Ayakkabı | Hareket hızı +%10 |
| Murat Bey'in Tepsisi | Saniyede +0,3 can yenileme |
| Profesyonel Ağ | Toplama mesafesi +%35 |
| Islak İmza | Etki süresi +%15 |
| Geniş Monitör | Alan +%12 |
| Kanban Tahtası | Mermi sayısı +1 (seviye 2 ve 4'te) |
| Projeksiyon | Mermi hızı +%15 |
| Esnek Çalışma | Silah süresi +%12 |
| Bayram İkramiyesi | Altın kazancı +%20 |
| Terfi Hırsı | Hasar +%12 (evrim eşi yok) |
| Kıdem | Alınan hasar -1 (evrim eşi yok) |
| Dayı | Şans +%10, kartlarda nadir seçenek ihtimali (evrim eşi yok) |
| Raporlu Gün | Run başına bir kez %50 canla dirilme (tek seviye) |

**Toplanabilirler:** Tavşan kanı çay (+30 can), simit (+60 can), toplu mail (tüm XP'leri çeker), yangın tatbikatı (ekrandaki tüm düşmanları temizler), İkramiye Zarfı (boss ödülü).

### Departman etiketleri (R7, 2026-12-01)

Her silah 1–2 departman etiketi taşır (`wd.json` → `"tags"`; tanımlar `game/src/data/tags.json`). Bu tur yalnız veri: kart şeridi (UI) ve departman bonusu (R9) sonra gelir. Kaynak: Ar-Ge kart 3 (`research/2026-12-01-genre-ideas.md`).

**Küme: 5 etiket.** Ar-Ge'nin dört etiketine (Kırtasiye, Dijital, İkram, Ağ) **İdari** eklendi: Faks, Kaşe, Yaka Kartı ve iki kişiye özel silah (Kopyalar, Avuç İçi) dört etikete zorla sokulunca anlamsız kalıyordu; İdari İşler gerçek bir departman ve hepsini doğal toplar. **Cenk onayladı (2026-12-01): İdari kalır.**

| id | Ad | Renk (palet) | Kapsam |
| --- | --- | --- | --- |
| `kirtasiye` | Kırtasiye | `#e8d8a8` kâğıt | Fırlatılan büro malzemesi |
| `dijital` | Dijital | `#5b8cff` ekran | Yazılım, ekran, mesaj |
| `ikram` | İkram | `#b08a62` çay/kahve | Yiyecek, içecek, hediye |
| `ag` | Ağ | `#8f78a6` mor-gri | İlişki, erişim, paylaşım |
| `idari` | İdari | `#c9d1de` kurşuni | Onay, resmi yazışma, yetki |

**Silah → etiket.** Evrimler temel silahın etiketini aynen taşır (evrim yuvayı değiştirir, sayım bozulmaz).

| Silah | Etiket | Evrim (aynı etiket) |
| --- | --- | --- |
| Ataş Tabancası | Kırtasiye | (yok) |
| Post-it Yörüngesi | Kırtasiye | (yok) |
| Kaşe Damgası | Kırtasiye, İdari | (yok) |
| Kartvizit | Kırtasiye, Ağ | Altın Kartvizit |
| Faks Makinesi | İdari | Telgraf |
| Yaka Kartı Kırbacı | İdari, Ağ | Yönetici Kartı |
| Excel Makrosu | Dijital | Pivot Tablo |
| Sunum Lazeri | Dijital | Projeksiyon |
| Legacy Kod | Dijital | Monolit |
| Kariyer Postu | Dijital, Ağ | Viral Post |
| Ice Latte | İkram | Venti Soğuk Demleme |
| İnce Belli Çay | İkram | Semaver |
| "Hallederiz" (Serkan) | Ağ | Hallettik |
| Sessize Al (Hale) | Dijital | Rahatsız Etmeyin |
| Gruba Yaz (Hüseyin) | Dijital, Ağ | Herkese Yanıtla |
| Lodos (Erhan) | Dijital | Poyraz |
| Kopyalar (Mehmet) | İdari | Ajans |
| Avuç İçi (Timur) | İdari | Tek Ders |
| Gül (Nuri) | İkram, Ağ | Buket |

**Dağılım.** Ortak havuz 12 silah, 15 etiket yuvası (3 silah çift etiketli). Her oyuncu ortak havuzu + kendi özel silahını görür; bu yüzden ölçü "ortak havuz + 1".

| Etiket | Ortak havuz (12) | Kişiye özel | Toplam (19) | Bir personanın en fazla gördüğü |
| --- | --- | --- | --- | --- |
| Kırtasiye | 4 | 0 | 4 | 4 |
| Dijital | 4 | 3 | 7 | 5 |
| İdari | 3 | 2 | 5 | 4 |
| Ağ | 3 | 3 | 6 | 4 |
| İkram | 2 | 1 | 3 | 3 |

Hiçbir etiket bir personanın havuzunda 13 silahın 5'ini geçmiyor. Dijital toplamda kalabalık görünür ama özel silahlar personaya kilitli: oyuncu en fazla 5 Dijital görür. İkram dar (Latte + Çay, Nuri'de Gül): kasıtlı, "tek eşi belli" set; R9'da bonusu buna göre ölçülecek.

**Başlangıç silahının eşi (ortak havuzda aynı etiketli silah sayısı):** Pınar 1 (Çay), Mahmut 2, İbrahim 3, Mehmet 3, Timur 3, Hale 4, Erhan 4, Hüseyin 6 (iki etiket), Nuri 5 (iki etiket), Serkan: Kartvizit + "Hallederiz" ile **Ağ çifti mesainin başında hazır**. Pınar en dar, Serkan en kolay: R9 ölçümünde bu iki uç izlenecek.

**Pasifler etiket almaz (karar).** Gerekçe: (1) R9 kuralı "aynı etiketten 2 *silah*"; pasif de sayılırsa 6 silah + 6 pasif ile 5 etikette her run'da birden çok bonus garanti olur, seçim anlamını yitirir. (2) Pasiflerin zaten bir bağı var: evrim eşi. İkinci bir bağ evrim pasiflerini çift değerli yapar, teklif ağırlıkları kayar. (3) Kart şeridi yalnız silah kartında olursa pasif kartının mavi kimliği (`#8fb8ff`) Dijital şeridiyle karışmaz. R8 takaslı pasifleri etiketin *üyesi* değil *hedefi* olabilir (ör. "Kırtasiye silahları +%15 hasar, alınan hasar +%5"): bunun için ileride ayrı bir hedef alanı (`"boost": "kirtasiye"` gibi) açılır, `tags` değil.

**Renk ve erişilebilirlik.** Renkler `art/palette.json`'dan; kart tür renklerinden (silah `#ffd84d`, pasif `#8fb8ff`, özel `#f2a7ff`, evrim `#ffa24d`, yeni `#5be0a3`) ve birbirinden ayrık seçildi (CIE Lab ΔE ≥ 29; döteranopi/protanopi benzetiminde ≥ 26), hepsi koyu kart zemininde (`#1b1724`) kontrast ≥ 4,5. En yakın çift Kırtasiye–İkram (açık bej / orta kahve): ton aynı, parlaklık farkı büyük. **Yalnız renge dayanılmaz:** şerit etiket adını (ya da kısaltmasını) yazıyla taşır; renk ikinci ipucudur.

**R8 / R9 için yön.**
- R9 departman bonusu: etiket başına 1 kart (5 kart). Koşul: aynı etiketten 2 silah (evrim de sayılır). Çift etiketli silah iki etikete de sayılır. 6 silah 5 etikete her zaman bir çift üretir (güvercin yuvası): bonus kartı teklif havuzuna *girer*, garantili gelmez; ağırlığı ölçümle ayarlanır.
- Ölçüm (R9 bitti tanımı): run başına farklı etiket çifti sayısı, persona başına ilk bonusun dakikası (Pınar ve Serkan uçları), bonus kartı seçilme oranı.
- İçerik yönü: yeni ortak silah eklenirse önce İkram ve Ağ (ortak havuzda en dar ikisi).

## Meta-ilerleme ve haritalar

Her run'dan altın (maaş ve prim) kazanılıyor. Kazanılan altın kariyer basamağını yükseltiyor ve kalıcı yükseltme dükkanında harcanıyor. Kaybedilen run'da da altının %100'ü korunuyor; ilerleme hissi hiç kopmamalı.

**Kariyer basamakları:** Stajyer → Uzman Yardımcısı → Uzman → Kıdemli Uzman → Takım Lideri → Müdür → Direktör → Genel Müdür. Her basamak yeni bir kart, karakter ya da harita açıyor.

**Kalıcı yükseltmeler ("Özlük Hakları"):** Başlangıç canı, hasar, hız, toplama mesafesi, kart yenileme hakkı ("Yeniden Değerlendir"), kartı kaldırma hakkı ("Kapsam Dışı"), Raporlu Gün sayısı.

**Haritalar**

| Harita | Tema | Özel kural | Açılma |
| --- | --- | --- | --- |
| Kartal Yuvası (Ataşehir, 24. kat) | IT şirketi açık ofisi: halı karolar, koridorlar, çift monitörlü masa adaları, sunucu kabinleri, kanban panosu, sebil, bozuk kahve makinesi, puflar, yazıcı | Temel harita | Başlangıçta açık |
| Toplantı Katı | Camla ayrılmış toplantı odaları | Odaların kapıları belli aralıklarla kapanır | Uzman |
| Yemekhane | Uzun masalar, self servis bankosu | Kuru fasulye-pilav günü: düşmanlar 2 katı | Kıdemli Uzman |
| Sabah Servisi / Metrobüs | Yatay akan harita | Ekran sürekli sağa kayar, geride kalan hasar alır | Takım Lideri |
| Bütçe Dönemi | Karanlık ofis, Excel ışıkları | Zor mod: düşman hızı +%25, XP +%50 | Müdür |
| Holding Genel Merkezi | Mermer lobi, yönetim katı | Fazla mesai modu, Patronun Oğlu | Genel Müdür |

**Başarımlar (örnek):** "Herkese Yanıtla" (1.000 reply-all), "Bu Bir Mail Olabilirdi" (100 toplantı iptali), "İlk Terfi" (seviye 10), "Torpilsiz" (Dayı almadan oyunu bitir).

## Sanat yönü: pixel art

Karar: 16-bit pixel art, sıcak ve okunaklı bir palet. Referans ruh hali Vampire Survivors ve Stardew Valley'nin ofise taşınmış hali.

**Teknik kurallar**

- Karakter sprite'ı 32×32 px, boss 64×64 ya da 96×96, mermiler 8×8 ve 16×16.
- Zemin tile'ı 16×16. Ekrana tam sayı çarpanla ölçekleniyor (×3 ya da ×4), `image-rendering: pixelated`.
- Tek ortak palet: 32 renk. Plaza griler ve laciverti zemin, beyaz gömlek, post-it sarısı, alarm kırmızısı, çay kızılı. Düşmanlar sıcak, zemin soğuk tonda, böylece kalabalıkta okunuyor.
- Her karakterin 1 px koyu dış çizgisi var; kalabalıkta silueti kaybolmuyor.

**Animasyon listesi (karakter başına)**

| Animasyon | Kare | Not |
| --- | --- | --- |
| Idle | 4 | Nefes alma, Mahmut Abi tespih çeviriyor |
| Yürüme | 6 | 4 yön yerine sağ-sol aynalama |
| Hasar alma | 2 | Beyaz yanıp sönme |
| Ölüm | 6 | Düşman tipine özel (aşağıda) |
| Terfi | 8 | Karakterin üstünde ışık sütunu |
| Boss telegraph | 3 | Saldırıdan önce kırmızı halka ve duraksama |

**Düşmana özel ölümler:** Zombi diz çöküp kâğıt yığınına dönüşür, mail yırtılır, takvim yaprakları saçılır, WhatsApp balonu patlar, Torpilli "Dayımı arayım" diyerek telefonla kaybolur.

**Oyun hissi (juice):** Boss vuruşlarında yaklaşık 40 ms hit-stop, kritik vuruş sayıları sarı ve büyük, koşarken toz, ekran sarsıntısı sadece patlama ve boss'ta.

**Üretim yolu:** PixelLab ya da Retro Diffusion ile taslak sprite üret, Aseprite'ta temizle ve animasyonu kare kare düzelt, TexturePacker ile atlas'a paketle. Prototipte sprite'lar kod içinde piksel haritası olarak çiziliyor.

## Kalite çıtası

Oyunun iki vaadi var: ekranda olan her şey bir bakışta anlaşılacak, ve oyun zeki bir şekilde güldürecek. Aşağıdaki kuralları geçmeyen sprite, animasyon ya da replik oyuna girmiyor.

**Çizim**

- Ana karakterler ve düşmanlar profesyonel bir pixel artçı tarafından çiziliyor ya da son elden geçiriliyor. AI araçları sadece taslak ve fikir için kullanılıyor.
- **Siluet testi:** Her karakter siyaha boyandığında da tanınmalı. Mahmut Abi'nin yeleği ve gazetesi, Hüseyin'in kâkülü ve yaka kartı, Nuri'nin kel kafası ve bıyığı, Timur'un sakalı siluette okunmalı.
- **Kalabalık testi:** 300 düşmanın içinde oyuncu 0,5 saniyede bulunmalı. Oyuncu ve mermiler en parlak değerde, düşmanlar orta, zemin en koyu tonda.
- Her düşman tipi tek renk ailesiyle ve tek bir ayrıntıyla tanınıyor: zombinin kahve bardak, yalakanın kalp gözleri, Torpilli'nin telefonu.

**Animasyon**

- Klasik animasyon ilkeleri zorunlu: hazırlanma (anticipation), ezilme ve uzama (squash and stretch), devam eden hareket (follow-through). Mahmut Abi'nin gazete vuruşu geriye kurulup savrulmalı, kravatlar koşarken sallanmalı.
- Yürüyüş her karakterin kişiliğini taşıyor: Pınar telefona bakarak hızlı adımlarla, Mahmut Abi elleri arkada ağır ağır, Mehmet Müdür robot gibi dümdüz, Hale ayaklarını sürüyerek yürüyor.
- Her silahın atma, uçuş ve çarpma olmak üzere üç ayrı görsel anı var. Vuruş geri bildirimi: beyaz flash, kısa geri itilme, hasar sayısı.
- Tehlikeli her saldırı en az 0,5 saniye önceden telegraph ediliyor. Oyuncu ölürse bunun neden olduğunu görmeli.
- Ekranda 300 düşman varken 60 fps korunmalı; animasyon kalitesi performanstan feda edilmiyor, kare sayısı akıllı seçiliyor.

**Mizah: karanlık, ofansif, zeki**

- **Kuru anlatım, absurt içerik:** Anlatıcı hiç gülmez, şaka yaptığını belli etmez. Komiklik, ciddi tonla anlatılan saçmalıktan gelir.
- **Spesifiklik:** "Trafik kötü" değil, "Zincirlikuyu'da yürüyen merdiven 2019'dan beri tamirde." Şaka, plazada çalışmış birinin "aynen böyle" diyeceği ayrıntıda saklı.
- **Ofansif ama yukarıya doğru:** Hedef yöneticiler, sistem, bürokrasi, kurumsal jargon ve hepimizin içindeki yalaka. Zayıf olanla değil, onu ezen sistemle dalga geçiliyor.
- **Yasak listesi (cıvıklık):** Küfürü espri yerine kullanmak, "xD" tonu, eskimiş internet caps'leri, kendi şakasına gülen replik, slapstick için slapstick, kimliğe dayalı şaka.
- **Replik testi:** Her replik 3 saniyede okunmalı, 12 kelimeyi geçmemeli ve ikinci okumada da işe yaramalı. Tekrarı önlemek için her düşmanın en az 8 repliği var.
- **Callback:** Sabah kurulan şaka akşam geri dönüyor (şemsiye, yürüyen merdiven, "5 dakikalık toplantı"). Oyuncu tekrar gördükçe daha çok gülüyor.
- **Okuma ekibi:** Tüm metinler plazada çalışan 3–5 kişilik bir okuma grubuna okutuluyor. Güldürmeyen ya da "ayıp" bulunan replik oyundan çıkıyor.

## Arayüz ve ses

Tüm arayüz ofis evrakı ve kurumsal yazılım dilinde: oyuncu menüde bile plazada olduğunu hissetmeli. Arayüz pixel art oyun alanının üstünde, okunaklı bir pixel font ile (Türkçe karakter desteği şart: ş, ğ, ı, İ).

| Ekran | Konsept |
| --- | --- |
| Ana menü | Asansör paneli: kat butonları = Oyna, Personalar, Özlük Hakları, Ayarlar |
| Persona seçimi | İşe Giriş Formu, kilitliye "İK onayı bekleniyor" damgası |
| HUD | Üstte XP çubuğu, ortada dijital mesai saati, sağda etkisiz sayısı |
| Bildirimler | Teams tarzı toast, boss uyarıları kırmızı |
| Seviye atlama | "Terfi Yazısı": 3 post-it kart; silah sarı, pasif mavi, evrim altın |
| Boss ödülü | İkramiye Zarfı açılır, slot makinesi animasyonu |
| Duraklatma | "Kahve Molası" |
| Kaybetme | "Fesih Bildirimi": kim yendiyse ona göre gerekçe, kırmızı "REDDEDİLDİ" damgası |
| Kazanma | Turnikeden kart basma animasyonu, yeşil "ONAYLANDI" damgası |

**Ses**

- **Müzik:** Chiptune asansör müziği (menü), saat ilerledikçe hızlanan bir ofis teması, bosslarda tempo artışı.
- **Efektler:** Çay kaşığı şıngırtısı (can), yazıcı sesi (taret), bildirim "dıt"ı (olay), kaşe "tık"ı (sersemletme), klavye takırtısı.
- **Ses kaydı:** Murat Bey'in ve personaların repliklerine kısa seslendirme, sonraki faz için.

## Rakip analizi

App Store ve Google Play'de ofis temalı, Vampire Survivors tarzı (otomatik ateş + kart seçimi) bilinen bir oyun bulamadım. Mobilde ofis teması idle/tycoon ve basit dokunmatik oyunlarda var; survivors-like ofis oyunları ise sadece PC'de, küçük ve yorumsuz projeler. Türk iş kültürüne uyarlanmış bir örnek hiç yok.

| Oyun | Platform | Tür | Ofis teması | Durum ve ilgi |
| --- | --- | --- | --- | --- |
| [Employee Survivor](https://store.steampowered.com/app/4386080) | Steam (PC) | Survivor tarzı, masada uyuyakalıp rüyada dalgalarla savaş | Ofis malzemesi silahlar, ofis binası | 23 Şubat 2026'da çıkmış, kullanıcı yorumu yok |
| [Office Survivor](https://store.steampowered.com/app/2860690/) | Steam (PC) | Bullet hell, mail ve kupalardan kaçma | E-posta, kupa, zımba | Mağazadan kaldırılmış |
| [Desktop Survivors 98](https://en.wikipedia.org/wiki/Desktop_Survivors_98) | Steam (PC) | Vampire Survivors tarzı | 90'lar Windows masaüstü (ofis değil) | 20 Mayıs 2025, basında yer aldı |
| [Damn, Zombies: The Corporate Undead](https://www.damn-zombies.com/) | PC | FPS co-op zombi | Çalışan, orta kademe yönetici, İK, üst yönetici zombileri | Kapalı beta, çıkış 2027 |
| [Office Fever](https://apps.apple.com/us/app/id1605800074) | iOS | Idle tycoon | Startup yönetimi, evrak | Yayında |
| [Office Zombie](https://office-zombie.en.uptodown.com/android) | Android | Dokun-fırlat stres atma | Zombi iş arkadaşı | 2023, düşük indirme |
| [Office Survival Simulator](https://bitqueststudio.itch.io/office-survival-simulator) | PC (itch, Steam) | Zaman yönetimi RPG | 17:00 teslim, toplantılar | Geliştirmede |

itch.io'da "Office Survivors", "Corporate Survivor" ve Korece "Clock-Out Survivors" (퇴근 서바이버즈) adlı jam projeleri de arama sonuçlarında çıkıyor; sayfaları açılamadığı için içerikleri doğrulanmadı. Tarama mağazaların kendi araması değil, web aramasıyla yapıldı.

**Fark yaratan noktalar:** Mobil öncelikli, Türk plaza kültürü (çay ocağı, EYT, torpil, ıslak imza, WhatsApp grubu), persona odaklı karakterler ve mesai saati olarak akan run.

## Teknik plan ve yol haritası

Prototip tek HTML ve canvas ile devam ediyor; içerik büyüyünce Phaser 3'e geçiliyor, mağazaya Capacitor ile çıkılıyor. Her faz bir kapıdan geçmeden sonrakine başlanmıyor.

&#91;embedded content: yol haritası · 5 faz, 3 kapı\]

**Teknoloji:** Phaser 3 (WebGL, sprite batching), Vite, TypeScript, Aseprite ve TexturePacker, Capacitor (iOS haptics ve App Store), GitHub ile sürüm takibi. Kayıt önce cihazda (localStorage / Capacitor Preferences), sonra isteğe bağlı bulut kaydı.

## Uygulama durumu (v2.4)

Prototip v2.4 meta döngüyü, yeni içerik dalgasını ve oynanabilir eğitimi içeriyor; Phaser 3 iskeleti çekirdek döngüyle ayağa kalktı.

| Alan | Prototipte olan | Not |
| --- | --- | --- |
| Meta döngü | Pazartesi–Cuma kuralları, prim (₺), kayıt (of\_save\_v1), Özlük Hakları dükkânı (8 hak), Hafta Sonu ekranı + Pazar akşamı sendromu sayacı, 7 kapanış twisti (ertesi güne etki), sabah özeti, kart yenileme | Ekonomi: kazanılan gün ≈ ₺200 (tek tempo öncesi tam mesai ölçümüdür; yeniden ölçülmeli); tüm haklar ≈ 6 hafta |
| Yeni düşmanlar | Torpilli (zırhlı, kaşeyle düşer), Kıdemli (yavaşlatma alanı), Fikir Hırsızı, Hediye Parası Toplayan (puanın %25'i), Onay Zinciri (7'li konga, bitince zarf) | — |
| Yeni bosslar | Çan Eğrisi (2026-11-29'da insansı **Performans Müdürü** oldu) 15:00 (not mermileri + "zorunlu dağılım" bandı), Son Dakika Müdürü (ayakta kaldıkça saat durur) | Çan Eğrisi'ne ara sahne eklendi |
| Yeni silahlar | Yaka Kartı Kırbacı, Kartvizit, Excel Makrosu, Sunum Lazeri, Kariyer Postu | 6 evrim: Semaver, Yönetici Kartı, Altın Kartvizit, Pivot Tablo, Projeksiyon, Viral Post |
| Eğitim + ses | İlk oyunda oynanabilir metrobüs eğitimi (kalabalığı yar, zombileri temizle, ilk terfi, kapıdan in); prosedürel chiptune müzik, boss temasında hızlanır | Ana menüden tekrar oynanabilir |
| Phaser iskeleti | Vite + TypeScript, prototipten atlas (214 kare) ve JSON veri çıkarma aracı, hareket, 5 silah, terfi kartları, saat, prim | Kalan port listesi iskeletin README dosyasında |

Pixel artist için ayrı brief: [OF!İŞ — Pixel Artist Brief](https://claude.ai/artifact/RmQ8V4RpNmPSvjKiQq6SQi).

## Kararlar ve açık sorular

**Verilen kararlar**

- Murat Bey sahada düşman değil (boss olmaz), yol gösterici ve gizli karakter. **(2026-12-04, Cenk) Hikâyenin asıl kötü adamı ve gizli CEO'su Murat Bey'dir**; Hikâye 2 hafta (deneme süresi), normal son karanlık, gerçek son düzeni kırar: [`vision.md`](vision.md).
- Sanat yönü 16-bit pixel art.
- Ana karakter persona olarak seçiliyor: Pınar (yeni mezun) ve Mahmut Abi (EYT'li).
- Oyunun adı OF!İŞ. Slogan: "Beyaz yaka paça hayatta kal." Mağaza adı: OF!İŞ: Survivors (Cenk 2026-12-02; eskiden Plaza Survivors). Mağaza aramasında müsaitlik yayından önce kontrol edilecek.
- Görsel stil: 16-bit pixel art (stil testi ve 9 stilli karşılaştırmadan sonra seçildi). Dead Cells tarzı 3D → pixel pipeline ileride animasyon sayısı artarsa tekrar değerlendirilecek; ara sahneler için karikatür fikri açık.
- Sıra: prototip → GDD → Phaser projesi.
- (2026-11-29) Şirket bir **IT şirketi**; ofis Ataşehir'de, 24. kat, lakabı **Kartal Yuvası**. Ulaşım Ünalan aktarmalı.
- (2026-11-29) Yeni personalar **Demirbaş İbrahim** ve **Hallederiz Serkan**, şimdilik baştan seçilebilir. Katlanmış Gazete silah değil; Mahmut Faks Makinesi ile başlıyor.
- (2026-11-29) **Başlangıç personaları Ice Latte Pınar ve Hallederiz Serkan.** EYT Mahmut ilk Fesih Bildirimi'nde, Demirbaş İbrahim ilk kez 18:00'e ulaşınca açılır (erken ve tematik; tür pratiği: ilk açılma 1–3 run içinde). İlk ekranda yalnızca açık personalar (Pınar, Serkan) büyük kartla; kilitliler "İK onayı bekleyenler" başlığının altında, aşağı kaydırınca (siluet + "İK ONAYI BEKLENİYOR" + koşul). Açılan persona üst bölüme geçer, başlıkta bir kez "İK ONAYLADI". Persona kartı şablonlu: lakap, rol · yaş, silah + etkiler (veriden), Can/Hız çubukları, alıntı. Başlıktaki ayarlar ⚙️ paneline taşındı; mesai süresi başlat düğmesinin altında.
- (2026-11-29) **Mesai başı kahraman cut-in'i:** seçilen kahraman boss gelişi gibi tanıtılır (eğik şerit, önden büst, lakap, rol, silah, alıntı); her persona ilk kez tam, sonraki günler kısa, dokununca geçilir. Kahraman sprite'larında ince işçilik turu: imza eşyası büyük ve kıyafetten 1 px ayrı (Pınar'ın ice latte'si, Mahmut'un gazetesi, Serkan'ın telefonu, İbo'nun laptop/kulaklığı), ayakkabılar karaktere özel (Pınar kürklü kışlık bot, Mahmut loafer, İbo sneaker).
- (2026-11-29, 7. faz) **8 açılacak persona, sırayla:** EYT Mahmut (ilk Fesih), Demirbaş İbrahim (ilk 18:00), Neyse Hale (3 Fesih), Kurumsal Hüseyin (8 mesai), Lodos Erhan (bir Cuma), Ajan Mehmet (tek mesaide 1.500 etkisiz), Sensei Timur (üç mesai kazancı; ilk kuralda tam mesai kazancıydı, tempo seçimi 2026-12-10'da kalktı), Don Juan Nuri (tek mesaide ₺250). Tür pratiği: ilkler 1–3 mesaide ve öğretici, sonrakiler oyun stiline bağlı, hiçbiri grind değil. Açılan ama henüz oynanamayan persona (silah/sprite yok) kartta "YAKINDA" der, seçilmez. Nuri'nin unvanından "Latin" çıkarıldı (kimlik esprisi yok).
- (2026-12-24) **Bütün personalar baştan herkese açık** (Cenk: "Evet, hepsi açılsın"), gizli Murat Bey dahil. 2026-11-29'daki "8 açılacak persona" kararı askıda: kural kodda duruyor, `goals.json openRoster: false` ile geri gelir. "Persona aç" hedefleri ve açılış töreni kalktı; başarımlar koşulunu yazar.
- (2026-11-29) **İşe alışma dönemi:** 09:00–11:24 (ilk 240 oyun saniyesi) temas hasarı %40'tan %100'e, düşman doğma sıklığı da aynı oranda doğrusal artar (`EASE`). Ölçüm (karışık oyun, 11:00'de ortalama can): Pınar %70→81, İbo %50→76, Serkan %32→78; yürüyen İbo ölümleri 4/6→0/6. 11:24'ten sonrası değişmedi. Tamamen hareketsiz kalan kırılgan personalar (Pınar, Serkan) hâlâ 6'da 2 ölebiliyor: tür gereği hareket şart.
- (2026-11-29) Kahraman duruma göre anlık, persona sesine uygun kara ofis/IT mizahı yapıyor (bkz. "Ana karakter cevap veriyor").

**Açık sorular**

- [ ] Dil: sadece Türkçe mi, yoksa baştan İngilizce yerelleştirme de olacak mı?
- [ ] Gelir modeli: tek seferlik ücretli (Vampire Survivors gibi), ücretsiz + reklamsız kozmetik, ya da ücretsiz + ödüllü reklam?
- [ ] Yayıncı hesabı: Apple Developer ve Google Play hesabı kişisel mi, yeni şirket adına mı açılacak?
- [ ] Pixel art üretimi: AI araçlarıyla mı devam, yoksa freelance bir pixel artçı mı?
- [ ] Gerçek şirket ve marka adları kullanılmayacak; hiciv dozunun sınırı (örnek: EYT, torpil gibi gündem konuları) netleşmeli.
- [ ] Kaybedince aynı gün tekrar mı (şu anki), yoksa gün ilerleyip prim mi kesilsin?
- [ ] Hafta 2+ zorluk: düşman HP/yoğunluğu haftayla artsın mı?
- [x] Kilitli personaların açılma koşulları sayaçlara bağlandı (2026-11-29, 7. faz): hepsi kayıttaki sayaçlardan (`systems/unlocks.ts`); hava, hareketsizlik ve düşman tipi sayacı yerine Cuma, üç mesai kazancı, tek mesaide etkisiz/prim. Eşikler (1.500 etkisiz, ₺250) Cenk oynadıkça ayarlanacak
- [ ] Phaser'a geçiş zamanı: prototip içeriği donunca mı, paralel mi?
- [x] İbo ve Serkan baştan mı açık kalsın? → Pınar + Serkan açık, Mahmut ve İbo koşulla (2026-11-29). Açık kalan: İbo ile "Lodos Erhan (yazılımcı)" ve yedek "Can (IT'ci)" örtüşüyor; birleştirilsin mi?
- [ ] İbo ve Serkan gerçek iş arkadaşlarından esinlendiyse mağaza öncesi yazılı onay.

