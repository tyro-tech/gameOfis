---
title: Hikâye kitabı — dünya, karakterler, yay
owner: narrative-designer
status: living
updated: 2026-12-14
---

# Hikâye kitabı (story bible)

Dünya, karakter ve hikâye kanonu. Burada yazan, Cenk'in verdiği karardır; değiştirmek için önce Cenk'e sor. **Öneri** etiketli bloklar kanon değildir: Narrative'in önerisidir, Cenk onaylayınca kanona taşınır. Ton ve replik yazım kuralları: `.claude/skills/gameOffice-dialogue/SKILL.md` (ses kitabı, punch-up) ve [`../design/content-plan-v3.md`](../design/content-plan-v3.md) §1–2 (mizah anayasası, persona mizaçları). Satırların kendisi `game/src/data/*.json`'da.

## Dünya

- **Oyun:** OF!İŞ ("Of, iş!"), slogan *Beyaz yaka paça hayatta kal.* Mağaza adı *OF!İŞ: Survivors* (2026-12-02).
- **Şirket:** bir IT şirketi; Ataşehir'de bir plaza, 24. kat, lakabı **"Kartal Yuvası"** (ADR 0008). Ofis dekoru, replikler ve yeni içerik bu konsepte göre.
- **Bir run = bir mesai:** oyun içinde 09:00–18:00. Kısa mesai 5 dk (varsayılan), tam mesai 10 dk.
- **Hafta:** Pazartesi–Cuma + hafta sonu dükkânı (Özlük Hakları). Kaybedince aynı gün tekrar (açık soru).
- **Döngü:** prolog = sabah 05:40 → metrobüs → plaza; kapanış = aynı yolun akşam versiyonu + farklı twist'ler; döngü başa bağlanır.
- **Ton:** kara, kuru, İngiliz usulü, zeki ofis mizahı; ucuz/cıvık değil. Hedef sistem ve kurum (toplantı, onay zinciri, performans eğrisi, torpil), kimlik asla. Gerçek kişi, politikacı, parti, şirket ya da marka yok.

## Kahramanlar (personalar)

Adlandırma: **lakap + isim** ("Ice Latte Pınar", "EYT Mahmut"; "Buzlu" değil). Kahraman duruma göre persona sesiyle kara ofis/IT mizahı yapar (`QUIP` durumları + `REPLY`, %40 şans, 7 sn cooldown); aynı satırı kısa sürede tekrar etmez.

| Persona | Kim | Görünüm | Silah |
| --- | --- | --- | --- |
| **Ice Latte Pınar** | yeni mezun | siyah uzun saç ve topuz, önü açık oversize açık mavi çizgili gömlek, altında beyaz tişört, koyu kot, kahverengi kürklü bot, çapraz kahve mini çanta kayışı, pembe telefon, elinde belirgin ice latte; büstte (ikon/portre) pembe kafaüstü kulaklık ve pembe oje, saha sprite'ında kulaklık yok | Ice Latte |
| **EYT Mahmut** | bilmiş, kaprisli; perdeleri inince kedi gibi; "evladım" demez | siyah saç, saç çizgisi önde, bıyık yok, kirli sakal, kilolu ve göbekli, ceket/yelek yok, uzun kollu gömlek, gazete (yalnız görünüm). **Yaşlı görünmemeli**: yaş esprisi yok, kıdem esprisi var | Faks Makinesi |
| **Demirbaş İbrahim** (İbo) | şirketin demirbaşı yazılımcı, ~40 | kısa saç, gözlük yok, açık mavi gömlek + açık kahve ceket | Legacy Kod |
| **Hallederiz Serkan** | kopil danışman, network/LinkedIn adamı | siyah saç, hafif sakal, gözlüklü | Kartvizit + kendine özel "Hallederiz" |

Açılacak personalar: Kurumsal Hüseyin, Lodos Erhan, Sensei Timur, Ajan Mehmet, Don Juan Nuri, Neyse Hale. Açılma koşulları: `game/src/systems/unlocks.ts`; künyeler `game/src/data/roster.json`; karakter dosyaları (konuşkanlık, baş belası, zaaf) `game/src/data/dossier.json`.

> Personalar gerçek iş arkadaşlarından esinlenmiş olabilir → mağazaya çıkmadan önce yazılı onay.

## Yan karakterler

- **Murat Bey** — görünüşte çaycı ve mentor (45); gerçekte şirketin gizli sahibi ve asıl CEO'su, oyunun asıl kötü adamı (Cenk 2026-12-04; ayrıntı aşağıda [Murat Bey: perdenin arkasındaki el](#murat-bey-perdenin-arkasındaki-el)). "Abim" der, "evladım" demez. Serkan'la sevgi-nefret; kulağa dedikodu fısıldar. Hitabı: Pınar/Hale "ablacım" (bilinçli istisna; Pınar için Cenk 2026-12-12 teyit), Timur "hocam", diğerleri "abim". Murat Bey ilişkisi +10'a ulaşınca oynanabilir gizli karakter olarak açılır (Cenk 2026-12-03; hediye `choices.json` `murat10`, metin taslağı `approvals/2026-12-03-murat-unlock.md`).
- **BEDO AI** (eski AI Ajan Bedo; boss adı Cenk 2026-12-13) — korkulan yapay zekâ; insansı android (Cenk, 2026-12-01: "insana benzeyen robot, kafası robota benzesin"). İnsan bedeni, lacivert takım + mavi kurumsal kravat + yakada konuşma balonu rozeti; kafa açıkça makine: saçsız metal kafatası, panel ek yerleri, koyu göz bandında camgöbeği ışık yarıkları, hoparlör ızgarası ağız, kulak diskleri, halkalı boyun. Yürür. Özgün tasarım; film/çizgi roman karakterine benzetilmez.
- **Pınar'ın kedisi** (Cenk 2026-12-12, T26; onaylı, canlıda) — Pınar'ın evdeki kedisi; **adsız** (ad gerekirse Cenk'e sorulur). Görünüm: **tekir** (Cenk seçti; gri ve siyah-beyaz yalnız kodda yedek), küçük ve hafif tombul ev kedisi (uyurken ~20 px, Pınar'ın kafasından biraz büyük), büyük yuvarlak kafa, küçük üçgen kulaklar, sırtta 2 yumuşak bant, alında küçük M, halkalı kuyruk, krem göğüs ve patiler, pembe burun ve kulak içi, uyurken yay gözler, uyanıkken iri parlak gözler ve hafif allık; D2 tekniği, lacivert kontur. Gerçekçi ev kedisi; bilinen çizgi film ya da marka kedisine benzemez, kıyafet, aksesuar, konuşma yok. Davranış: geceleri Pınar'ın yorganının üstünde, bacak/göğüs hizasında kıvrılıp uyur, nefesle sırtı inip kalkar. Sabah alarmında önce kedi uyanır (kafa kalkar, gerinir, yere atlar, "pof" diye basık iner, oturup kuyruk sallayarak Pınar'a bakar), Pınar alarmı uyuyarak dinler, sonra gözünü açıp doğrulur. Akşam Pınar telefondayken kedi yine yorganda uyur. Yalnız Pınar'ın ev sahnesinde (`home`) görünür; kod `game/src/art/cat.ts`.
- **Açık Rıza** (Cenk 2026-12-14, T15b; ad onaylı) — plaza lobisindeki danışma bankosunun resepsiyonisti; erkek, ~35. Görünüm: kısa koyu kıvırcık saç, temiz traş, koyu yeşil hırka + beyaz gömlek, boynunda kartlık şeridi ve üst üste üç yaka kartı; bankoda kablolu telefon ve ziyaretçi defteri. Oyundaki rolü: lobide Ayarlar, Sicil, Personel El Kitabı ve Hakkımızda menüsünü sunar. Ad kökeni: KVKK "açık rıza metni": herkes imzalar, kimse okumaz. Ses: kibar, bürokratik, deadpan. Onaylı örnek satır: "Buyurun. Hangi konuda bekletebilirim?" Oyun satırları T15c'de (onay dosyası + CEO ikinci göz), bu belgede yok.

## Murat Bey: perdenin arkasındaki el

### Kanon (Cenk, 2026-12-04)

> "oyunun gerçek villian çayçı murat olması lazım hikayenin sonunda asıl ceo olacak bilerek tam bir zalim kapitalist olarak çalışanları denetlemek için rol yapmış perdenin arkasındaki gizli el."

Aynı gün Cenk, Narrative'in önerilerini kanona aldı (CEO aktardı). Aşağıdaki maddeler kanondur; yalnız **Öneri** etiketli ayrıntılar açıktır.

- **Asıl kötü adam Murat Bey'dir.** Bosslar (Hayro Şef, İK, BEDO AI, CEO, Kilitçioğlu) ön cephedir; perdenin arkasındaki el Murat'tır. Şirketin gizli sahibi ve asıl CEO'sudur (sahadaki CEO boss'u vitrindir); hikâyenin sonunda açığa çıkar.
- **Çaycılık bir roldür:** bilerek, çalışanları yakından denetlemek için oynar. Tepsi turu bir denetim turudur. Kimin kaç şekerli çay içtiğini, kimin kime borçlu olduğunu, kimin kaçta çıktığını bilir; bunlar onun için sevgi değil, kayıttır.
- **Kötülüğü sakin, kuru ve sistemseldir.** Bağırmaz, tehdit etmez, monolog atmaz. Hiçbir zaman kötü bir şey söylemez; kötü şeyler onun imzasıyla olur. Maskesi düştükten sonra da "abim" demeyi bırakmaz; ürkütücü olan budur.
- **Hedef sistem, kimlik değil.** Hedef "biz bir aileyiz" diyen kurumsal babacanlık, gözetim, her şeyi ölçme hırsı, çalışanı kalem gibi gören tablo. Çaycılık mesleği espri konusu değildir; Murat'ın kılığı alay edilen bir meslek değil, kurumun en görünmez noktasıdır. "Çaycıya güvenme" ya da sınıf veya yaş üstünden espri yok.
- **Bedo, Murat'ın aletidir.** Bedo'yu işe alan Murat'tır. Bedo kötü adam değil, Murat'ın verimlilik vizyonunun en çalışkan aynasıdır (Bedo ayrışma notu geçerli). Bedo'nun yükselişi Murat'ın kararıdır; kurum kılıfıyla duyurulur.
- **İpuçları baştan vardır.** Her şeyi bilir, dedikodusu hep doğru çıkar, hiçbir toplantıda görülmez ama kararları önceden bilir. Her ipucu ilk oynayışta sıradan bir ofis ayrıntısı, ikinci oynayışta itiraf gibi okunur.
- **Patronun Oğlu yanıltmacadır** (GDD gizli finali): herkesin "asıl patron" sandığı vitrin. Oğul, kâğıt üstündeki holding patronunun oğludur; o patron da Murat'ın paravanıdır, asıl sahip kartvizit taşımaz (Cenk 2026-12-04, seçenek a). Yenilince Holding'in en üst katındaki koltuk boş değildir: koltuk döner, arkasında tepsiyle Murat.
- **Murat Bey kurgusal bir karakterdir.** Ad yaygın bir addır; gerçek bir kişiye dayanmaz, yazılı onay gerekmez (Cenk 2026-12-04).
- **İlişki hediyeleri geriye dönük birer denetimdir** (aşağıda).
- **Turlar arası merkez çay ocağıdır:** oyuncu her mesai arasında Murat'ın alanına döner. Reveal'dan önce sıcak bir mola yeri; sonra aynı oda bir denetim odası gibi okunur (pano, defter, bardak sayısı).
- **Özgünlük:** hiçbir eserden sahne, motif ya da numara alınmaz: Squid Game benzeri "oyunu baştan beri yöneten masum görünen katılımcı" kurgusu, numaralı yelek, maske, kırmızı-yeşil ışık, oyun sunucusu kostümü yok. Kılık değiştirmiş patron reality formatının yapısı da (gizli patronun sonda gözyaşıyla ödül dağıttığı sahne) alınmaz; bizdeki açılış soğuk ve kuru: ödül yok, kayıt var. Gerçek bir iş insanına ya da yöneticiye benzetilmez.

### Mevcut kanonla çelişkiler ve çözümleri

Çözümler kanondur; **Öneri** etiketli alt sorular açıktır. Mevcut oyun satırları değişmez, ikinci oynayışta anlam değiştirir.

| Mevcut kanon | Çelişki | Çözüm |
| --- | --- | --- |
| "Abim" sıcaklığı, mentorluk, fazladan konan çay | Zalim kapitalist nasıl bu kadar sıcak? | Sıcaklık maskenin parçasıdır ve iyi bir maskedir. "Bir tane daha koydum" = bir kayıt daha. Mentorluk da bir yöntemdir: kulağa söylediği her bilgi, oyuncunun neyi bilmesini istediğinin seçimidir. Reveal sonrası bile hitap aynı kalır. |
| Serkan'la sevgi-nefret, çay borcu ("Önce borç, sonra çay abim") | Murat neden bir danışmanın çay borcuyla uğraşsın? | Defter çay defteri değil, alacak defteri. Serkan'ın danışmanlık faturalarını onaylayan Murat'tır; Serkan bunu bilmez. Sevgi-nefret kalır: Serkan, Murat'ın bir şey sakladığını sezen tek kişidir ama yanlış şeyi (çay parası) sanır. |
| İlişki +10'da açılan oynanabilir gizli Murat (Tepsi Turu, Çay Molası) | CEO'yu oynamak finali bozar mı? | Bozmaz, derinleştirir. +10 "güven" değil, "denetimden geçtin" demektir. Tepsi Turu = denetim turu; Çay Molası (ulti) = herkesin işini durdurabilen tek kişinin molası. Persona metni (`persona.json` `q`: "Bir de duyarım.") zaten uyumlu. **Öneri:** Murat oynanırken final seçimi yoktur; deneme süresi sonunda Murat kendi dosyasına "devam" yazar, ertesi sabah çay ocağı yine açıktır (döngü onda kırılmaz). |
| GDD gizli finali: "Patronun Oğlu" (Londra'da MBA'li yeni CEO), boş CEO koltuğu | Asıl CEO Murat ise oğul kim, koltuk neden boş? | Oğul yanıltmacadır, koltuk boş değildir. Oğul, kâğıt üstündeki holding patronunun oğludur; o patron da Murat'ın paravanıdır (Cenk 2026-12-04: a). Oğlun Murat'ın oğlu olduğu seçenek (b) elendi. GDD'deki "hafta sonu bir bakabilir misiniz" vuruşu korunur, sahibi değişir. |
| Murat Bey dilekçesini verir (`mid.json` `murat_w3`); final: "Karar senin" (`final.json` `intro`) | Patron neden istifa etsin? | Dilekçe roldür: çaycılıktan çekilme, perdenin önünden arkasına geçiş; İK'ya değil, üst kata gider. "Karar senin" de roldür: karar hiçbir zaman oyuncunun olmadı. "Dilekçe masanda" (`final.json` `memo`) dilekçeyi oraya koyanın Murat olduğunu ima eder. Normal sonun sahnesi (Defter): aşağıda Hikâye yayı. |
| Twist "Murat Bey'in yerine Bedo'yu aldık" (`twists.json` `murat`); ertesi gün "İzindeydim abim" | Kimi kim aldı? | "Aldık"taki "biz" Murat'ın kendisidir: notu kendi yazdı, Bedo'yu kendi yerine kendi oturttu, kimsenin fark etmeyeceğini ölçtü. "İzin" bir yönetim kurulu toplantısıdır. |
| Mahmut'un "Sen bilirsin Murat. Sen hep bilirsin." (`dialog.json`), sendika twist'inde "Murat çekimser" (`twists.json` `sendika`), dossier "Duyduğu: Her toplantı." | Çelişki yok | Hazır ipuçları; korunur. |

### Hediyeler geriye dönük denetimdir

Mevcut hediyelerin (`choices.json` `gifts`) metni değişmez; reveal sonrası oyuncu bunları yeniden okur:

- **Demlik** (+3, ilk çay +20 can): seni sabahın ilk saatinde ölçen kişi.
- **Kulak Misafiri** (+6, ilk boss'un zaafı): toplantıları duyuyor, çünkü toplantıları o yaptırıyor.
- **Murat Bey Sahada** (+10, "Bir gün de çayı sen getir"): halef arayışı. Normal sonda teklif gerçekleşir ama tepsi değil kalem devredilir (Defter, aşağıda Hikâye yayı): devir teslim çay değil, kayıttır.
- **Soğuk Çay** (−3): denetimden kalmak. "Küs" seçimi bir performans notudur.

### İpucu tarifleri, hafta hafta (oyun metni değil)

İki haftalık deneme süresine dağılır. İpucu satırları ayrıca `/gameOffice-line` ile onaya gider; burada yalnız tarif var.

- **Hafta 1: her şeyi bilir.**
  - Dedikodusu hep doğru çıkar: fısıldadığı boss zaafı her gün tutar, kimse kaynağını sormaz (mevcut "Kulak Misafiri" sistemi bunu zaten yapıyor).
  - Duyurudan önce bilir: bir sonraki günün kuralını (ör. Perşembe İK eğitimi) çay verirken söyler; resmî mail ertesi gün gelir.
  - Kimse onun işe başladığı günü hatırlamaz: en eski çalışan (Mahmut ya da İbo) bile "ben geldiğimde o vardı" der.
- **Hafta 2: maske incelir.**
  - Çay ocağının kapanacağını fısıldar; ertesi günkü resmî duyurudaki cümle onun fısıltısıyla kelimesi kelimesine aynıdır.
  - Hiçbir toplantıda görülmez ama tutanak, toplantı bitmeden çay ocağının panosunda asılıdır.
  - Bedo herkese "siz" der; Murat'a hitap ederken bir kez duraksar.
  - Dilekçesini İK'ya değil, asansörle yukarı götürür; asansör göstergesi 24'ü geçer (görsel, metinsiz; Artist).

Örnek satır bu belgeye yazılmaz (taslak metin repoya girmez); gerekirse `approvals/` altında en çok 3 örnekle sunulur.

## Karakterler: istek, korku, Hikâye'deki sahne

Kanon (Cenk 2026-12-04): her karakterin bir isteği, bir korkusu ve Hikâye'de kendi sahnesi var. İstek ve korku ses kitabından (`.claude/skills/gameOffice-dialogue/SKILL.md` §3, §3b); **sahne sütunu öneridir** (onaysız; sahne metni ayrıca onaya gider). Her sahne bir Murat ipucunu o karakterin kendi diliyle açar.

| Karakter | İster | Korkar | Hikâye'deki sahnesi (öneri) |
| --- | --- | --- | --- |
| Ice Latte Pınar | Görünür olmak, sınırlarının korunması | Sıradan olmak, "story"siz bir gün | "Plazada bir günüm" videosunun bir karesinde Murat'ın asansörde en üst kata bastığı görünür; Pınar bunu fark eden ilk izleyicidir. |
| EYT Mahmut | Huzur, çay, kimsenin dokunmaması | Yeniden emekli olamamak | Faks arşivinde şirketin kuruluş evrakı: altındaki imza, çay fişlerindeki parafla aynı. "Ben söylemiştim" der; kimse sormamıştır. |
| Demirbaş İbrahim | Canlı sistem ayakta kalsın, kimse kodu ellemesin | Dokümantasyon istenmesi | Kayıtlarda çay ocağındaki eski bilgisayardan en yüksek yetkiyle girişler. İlk kez bir hatayı kapatmaz, kaydı saklar. |
| Hallederiz Serkan | Fatura, bağlantı, kısa yol | Gerçekten iş yapmak | Faturasının onay zincirinin son halkasında tek harflik bir paraf: "M." Hallederiz der; bu kez halledemez. |
| Neyse Hale | Sessizlik, 18:00, kimsenin bir şey istememesi | "Bir dakikan var mı?" | Herkesi sessize alır; sessize alamadığı tek kişi Murat'tır, çünkü sistemde hesabı yoktur. Çaycı diye bile kayıtlı değildir. |
| Kurumsal Hüseyin | Tutanak, görünürlük, zincirin son halkası olmak | Bilgilendirilmemek | Onay zincirinin en üstüne çıktığını sanar; son mailin gizli kopyasında tanımadığı bir adres vardır. |
| Lodos Erhan | Cuma deploy'u olmasın, sistem ayakta kalsın | Fazla yeşil monitör | Barometresi gibi okur: Murat'ın çay saatleri her büyük karardan bir gün önce değişir. Kimse dinlemez. |
| Ajan Mehmet | Her şeyin kaydı, gizlilik | Kayıtsız bir olay | Herkesin dosyasını tutar; kendi dosyasını çay ocağının dolabında bulur. Denetçi denetlenmiştir. |
| Sensei Timur | Acele etmemek, sükûnet | Telaş | Murat'la sessiz çay (mevcut `sessizcay` twist'i). Timur bilir ve susar; usta ustayı tanır. Gerçek sonda tek cümlelik yardımı onundur. |
| Don Juan Nuri | Hayranlık, iltifat, sahne | Fark edilmemek | Murat'ın onu hiç izlemediğini sanır; fazladan şeker (mevcut `ikram` twist'i) bir nottu ve en kalın dosya onunkidir. |
| Murat Bey | Her şeyin ölçülmesi; düzenin sürmesi | Görülmek; ölçülemeyen bir şey | Final: normal sonun sahnesi, Defter (Hikâye yayı). |
| BEDO AI | Verim; işin gece, sessizce bitmesi | Gereksiz bulunmak | Hafta 2'de Murat'a hitap ederken tek duraksaması; aletin sahibini tanıdığı an. |

## Bosslar

Boss adları (Cenk 2026-12-13): Hayro Şef, İK, BEDO AI, CEO, Kilitçioğlu; iç id'ler kuyruk, can, bedo, gm, m55.

- **Hayro Şef** (`kuyruk`, 12:00): yemekhanenin şefi; eski Yemekhane Kuyruğu; bölge/yöre çağrışımı yok (Cenk 2026-12-03).
- **İK** (`can`): eski Performans Müdürü, daha eski Çan Eğrisi. Şirkette tek bir İK vardır, o da bu boss'tur: oyundaki "İK'dan duyuru", İK imzalı fesih kartı ve finaldeki "Arkasında İK" aynı figür (T11 ad uyumu, CEO ikinci göz).
- **BEDO AI** (`bedo`): eski AI Ajan Bedo. Başlık, kart ve çubukta "BEDO AI"; diyalogda kısa "Bedo" doğal kalır.
- **CEO** (`gm`): eski Genel Müdür. Vitrindeki CEO'dur; asıl CEO Murat Bey'dir (aşağıda "Asıl kötü adam"). Kariyer unvanı "Genel Müdür Yardımcısı" ayrı bir şeydir, kalır.
- **Kilitçioğlu** (`m55`, 17:55): eski Son Dakika Müdürü; ayakta kaldıkça saati durdurur (ad buradan: saati kilitler).

Boss giriş sözleri `game/src/data/bossq.json`.

### Bedo: ayrışma notu (kanon)

Rakip haritası (`../design/research/2026-12-01-office-humor-landscape.md` §5 risk) türde başka bir "AI yönetici" düşmanı buldu. Bedo ondan şöyle ayrışır; yeni Bedo içeriği bu maddelere uyar.

- **Rol: patron değil, yeni çalışan.** Bedo "yeni dijital çalışan" olarak gelir (1. hafta), İK duyurusuyla ekip yöneticisi olur ve kısa sürede her toplantıya girer (2. hafta; 2026-12-04'te hikâye 2 haftaya indi). Yöneticiliği kendi hamlesi değil, kurumun kararı (perdenin arkasında Murat'ın): "Terfi bazen çalışana gelir. Bazen çalışanın yerini alana." (`mid.json` `bedo_w2`).
- **Korkulan şey "patron" değil, devralma.** Bedo bağırmaz, kovmaz; işini sessizce, gece, sen sormadan yapar. Tehdit verimlilik: "Dünkü işinizi gece bitirdim." (`bossq.json`). Kovma ve yerine koyma kararını hep kurum verir: "Murat Bey'in yerine Bedo'yu aldık." (`twists.json`).
- **Mizah ekseni: sistemin hicvi.** Hedef İK duyurusu, dijital dönüşüm sunumu, verimlilik raporu, takvim, onay zinciri; Bedo bunların en çalışkan aynası. Rakipteki "AI işini alıyor, kapitalizm kötü" vaazı yok; felaket deadpan küçültülür: "Dijital dönüşüm bitmek üzere. Dönüştürülecek son şey sizsiniz." (`mid.json` `bedo_w3`).
- **Görünüm: insansı android, ekran değil.** İnsan bedeni, lacivert takım, mavi kurumsal kravat, yakada konuşma balonu rozeti; kafa açıkça makine (metal kafatası, panel ek yerleri, camgöbeği göz bandı, hoparlör ızgarası ağız, kulak diskleri, halkalı boyun). Yürür. Monitör/ekran kafa, hologram yönetici, yüzen küre, kırmızı tek göz, sunucu dolabı gövde kullanılmaz; film/çizgi roman robotuna benzetilmez.
- **Ses: kibar, "siz"li, kurumsal neşeli, nokta ile biten.** Ünlemle tanışır ("Merhaba! Ben Bedo, bu departmanın yeni dijital çalışanıyım."), sonra her şeyi veri ve verim diliyle söyler: "Sizi anlıyorum. Yani, veri olarak." (`say.json`). Tehdidi özellik diye sunar: "Ben yorulmam. Bu bir özellik, tehdit değil." Asla: bağırmak, "bip bop" robot konuşması, kötü adam monoloğu, "insanlığı yok edeceğim", argo.
- **Kaçınılacaklar.** "AI yöneticin seni kovuyor" ve "robot patron mesai saydırıyor" türü tükenmiş espri; kıyamet/isyan eden makine; `bot` düşmanının Terminatör kalıbını ("Geri döneceğim.") Bedo'ya taşımak; gerçek AI ürünü, şirket ya da asistan adı; Bedo'yu tanınır bir gerçek yöneticiye benzetmek.

## Hikâye yayı (2 hafta: deneme süresi)

### Kanon (Cenk, 2026-12-04)

> "pınar kazanırsa o da kurumsal hayatın karanlık tarafına geçer mücadele ederken. Burada mesajımızı da güçlü veririz. Savaştığı tarafa geçmiş olur"

- **Hikâye 2 haftadır: deneme süresi** (eskiden 3 hafta). Pınar yeni mezun; iki haftalık deneme süresinin sonunda kadroya alınıp alınmayacağı belli olur.
- **Hafta 1:** ilk karşılaşmalar; Bedo "yeni dijital çalışan" olarak gelir; Bedo, Performans, Kuyruk ve GM sahneleri tam hâliyle, sonraki günlerde kısa "tekrar" sürümü. Murat'ın ilk ipuçları.
- **Hafta 2:** Bedo ekip yöneticisi olur ve her toplantıya girer; Murat çay ocağının kapanacağını fısıldar, sonra dilekçesini verir; maske incelir.
- **Normal son (karanlık):** deneme süresi geçilir, Pınar kadroya alınır ve Murat'ın tarafına geçer. Savaştığı tarafa geçmiş olur.
- **Gerçek son:** ilişki, ipucu ve tur şartlarıyla açılır; Pınar düzeni kırar. Bugünkü İstifa sonu (`final.json` `istifa`, persona kapanışları + jenerik) bu sonun zeminidir.
- **Kanca:** yeni oyunda yeni bir junior gelir; Pınar artık boss'lardan biridir. v1 kapsamı aşağıda (İkinci tur).

### CEO kararları (gece yetkisi, Cenk sabah teyit; 2026-12-04)

Cenk 2026-12-04 gecesi kararı CEO'ya bıraktı ("Vizyonumu anladın o vizyon doğrultusunda kararları ver ve uygula"). Bu bölüm o yetkiyle kanondur; Cenk sabah teyit eder. Seçenek dökümü (A İmza, B Defter, C Asansör): `docs/production/approvals/2026-12-04-normal-ending-options.md` (gitignore).

#### Normal son: Defter

- **Kurulum:** Hafta 2 Cuma 17:55, çay ocağı. Murat, iki hafta boyunca tezgâhta duran defteri (çay defteri sanılan alacak defteri) Pınar'ın önüne koyar. Son sayfa Pınar'dır: kaç şeker, kaçta çıktı, kime ne dedi.
- **Vuruş:** Murat tepsiyi değil kalemi uzatır; defteri bundan sonra Pınar tutacaktır. Pınar kalemi alır. Kadro tek cümleyle ve kalemle gelir; imza yok, çünkü artık gerekmez. Savaştığı tarafa geçmek bir kâğıt değil, Pınar'ın kendi eylemidir.
- **Son görüntü:** Pazartesi 08:55, yeni junior gelir; deftere ilk satırı Pınar yazar, kendi diliyle (onun "sınır"ı artık başkası için tutulan bir kayıttır). v1'de junior'un yüzü görünmez (yaka kartı, masa, sırt); kimliği v2'de.
- **Jenerikten sonra tek kare (metinsiz):** asansör göstergesi 24'ü geçer. Hafta 2 ipucunun (Murat dilekçesini yukarı götürür) aynası; kabinde defteri tutan el görünür, yüz görünmez.
- **İmza sahnesi düştü.** Gerekçe: Pınar edilgen kalıyordu, tepsi devri çaycılığı ceza gibi okutuyordu, Kadrolu Pınar'ın imza ekseni `onay` düşmanıyla çakışıyordu. Defterde tepsi Pınar'a geçmez; çaycılık hiçbir yerde ceza değildir.
- **Ton:** sakin, ödülsüz; Murat "abim" der, kötü bir şey söylemez. Sahne ≤ 60 sn, dokununca geçer; son ekranında gerçek son ilerlemesi görünür. Panel ve Murat satırları ayrıca `/gameOffice-line` ile onaya gider; bu belgeye satır yazılmaz.

#### Defterin iki haftada kurulması

Defter ayrı bir ipucu değildir, ipuçlarının taşıyıcısıdır. Pano ipucu tablosu (`../design/vision.md` §3) aynen kalır; defter o günlerin sahnesine nesne olarak girer. Kural: her hafta en az iki görünüş, hiçbiri tek başına çözdürmez.

| Gün | Pano ipucu (vision §3) | Defter nerede, nasıl |
| --- | --- | --- |
| H1 Pzt | 10:30 dedikodusu doğru çıkar | Çay ocağı tezgâhında ilk kez görünür; Murat bir şey yazar ve kapatır. Metinsiz nesne. |
| H1 Çar | Fesih sayını bilir | Sayıyı söylemeden önce deftere bakar: defterle oyuncu arasındaki ilk bağ. |
| H1 Cum | Patronun Oğlu metrobüste | Serkan deftere "çay defteri" der (mevcut çay borcu ekseni). Yanıltmanın ilk katı. |
| H2 Pzt | İşe alım evrakında okunmaz imza | Evraktaki paraf, defterdeki el yazısıyla aynı (görsel, metinsiz; Artist). |
| H2 Sal | "Murat Bey Yok" günü | Murat izinde, ama defter tezgâhta açık ve bugünün sayfası dolu. Dokununca yalnız tarih ve sayı sütunu görünür. |
| H2 Per | Bedo her toplantıda; tek girmediği oda çay ocağı | Bedo'nun şarj köşesi defterin yanındadır; Bedo deftere dokunmaz. |
| H2 Cum | Dilekçe; çay ocağının ışığı söner | Final: defter Pınar'ın önüne konur. |

H2'de dedikodu panosunda defterden bir fotokopi sayfası belirir (pano görseli; Artist + Engineer). Defter sayfalarının metni ayrıca onaya gider.

#### Kadrolu Pınar boss'u: "kayıt" ekseni (öneri; mekanik ve sayılar Game Designer'ın)

Kadrolu Pınar, defteri tutan Pınar'dır: oyuncuyu yenmeye değil, kaydetmeye çalışır. Telefonu artık story değil kayıt cihazıdır. Ice latte buz alanı kalır (vision §4), ama nereye düşeceğini oyuncunun geçmişi belirler: birkaç saniye önce durduğun yer işaretlenir ve buz oraya düşer; aynı yolu iki kez yürüyen kendi kaydına basar. İkinci saldırı defter satırlarıdır: ekranı yatay şeritlerle tarayan telegraph, altında kalan "kayda geçer" (kısa yavaşlama, hasar değil). Mizah ekseni gözetimin kendisidir: Pınar'ın sınır ve story dili, başkasının sınırını ölçen kurum diline döner; artık kendini değil, başkasını içerik yapar. Kaçınılacaklar: imza/onay saldırısı (`onay` düşmanının alanı), Pınar'ı gaddar göstermek (Murat gibi sakin ve kibar kalır), kadın ya da yaş kimliği üzerinden espri, başka eserden "kötü ikiz" motifi (ayna, maske, renk değiştiren kostüm). Hedef: kayıt tutan düzenin kendini yeni bir elle sürdürmesi.

#### İkinci tur (v1)

- Hikâye 2. tur normal sondan sonra açılır. Oyuncu **yine Pınar'ı** oynar; aynı iki hafta "bilinen" sürümüyle döner (vision §4). Döngü kanonla uyumlu: Pınar sabah 05:40'ta yine metrobüstedir.
- Bir boss yuvası (vision önerisi 12:00 ya da 15:00) **Kadrolu Pınar** olur: oyuncu, kazanırsa olacağı kişiyle karşılaşır.
- **Yeni junior v2'ye kalır** (yeni persona, sprite, büst, kit, ses). v1'de junior yalnız normal sonun son karesinde, yüzsüz görünür.
- Mesai Sözleşmesi (çalışma adı) 2. turda açıktır (vision §6); nihai ad onayda.

#### Gerçek son şartı

- (a) Hikâye en az bir kez normal sonla bitmiş (2. tur).
- (b) Dedikodu panosunda **≥ 8/10 ipucu ve her haftadan en az 3**; tek hafta tekrarlanarak toplanamaz.
- (c) En az 3 iş arkadaşıyla ilişki ≥ +3 (vision §4). Murat ilişkisi sayılmaz: tek başına seni onun adayı yapar, normal sona iter.
- Üçü Sicil'de ilerleme çubuğu olarak görünür; gizli şart yok, sürpriz içerik var.
- **Eşikler playtest'le ayarlanır** (N ≥ 5; hedef: 2. turu bitirenlerin %40–60'ı gerçek sona ulaşır). Sayılar Game Designer'ın.

### Öneri: gerçek sonun sahnelenmesi (onaysız)

- **Gerçek sonda imza da kalem de yoktur.** Normal sonun aynası, aynı defter: Pınar kalemi almaz. İki haftada topladığı ipuçlarını (defter sayfaları, tutanak, faks, kayıt) kendi bildiği tek dille, içerik olarak tüm şirkete "herkese yanıtla" gönderir; Murat ilk kez ölçemediği bir şeyle karşılaşır. Ardından bugünkü İstifa kapanışları (Pınar'ın kahve dükkânı vb.) ve jenerik. Hedef gözetim düzenidir; bir kişiyi teşhir etmek değil, kaydın kendisini görünür kılmak.
- **Gerçek sondan sonra** yeni oyunda Pınar boss değildir; yeni junior'un masasında yalnız bir ice latte halkası kalır (v2).
- **Diğer personalar:** aynı iki hafta "yeniden yapılanma deneme süresi" olarak okunur (kurum herkesi yeniden değerlendirir). Normal sonda her persona kendi biçimiyle düzene katılır, gerçek sonda bugünkü persona istifa kapanışları kullanılır.

Sahne seçimi kodda: `game/src/systems/cuts.ts` (`midFor`).
