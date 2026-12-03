---
title: Hikâye kitabı — dünya, karakterler, yay
owner: narrative-designer
status: living
updated: 2026-12-04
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

- **Murat Bey** — görünüşte çaycı ve mentor (45); gerçekte şirketin gizli sahibi ve asıl CEO'su (Cenk 2026-12-04; ayrıntı aşağıda [Murat Bey: perdenin arkasındaki el](#murat-bey-perdenin-arkasındaki-el)). "Abim" der, "evladım" demez. Serkan'la sevgi-nefret; kulağa dedikodu fısıldar. Hitabı: Pınar/Hale "ablacım", Timur "hocam", diğerleri "abim". Murat Bey ilişkisi +10'a ulaşınca oynanabilir gizli karakter olarak açılır (Cenk 2026-12-03; hediye `choices.json` `murat10`, metin taslağı `approvals/2026-12-03-murat-unlock.md`).
- **AI Ajan Bedo** — korkulan yapay zekâ; insansı android (Cenk, 2026-12-01: "insana benzeyen robot, kafası robota benzesin"). İnsan bedeni, lacivert takım + mavi kurumsal kravat + yakada konuşma balonu rozeti; kafa açıkça makine: saçsız metal kafatası, panel ek yerleri, koyu göz bandında camgöbeği ışık yarıkları, hoparlör ızgarası ağız, kulak diskleri, halkalı boyun. Yürür. Özgün tasarım; film/çizgi roman karakterine benzetilmez.

## Murat Bey: perdenin arkasındaki el

### Kanon (Cenk, 2026-12-04)

> "oyunun gerçek villian çayçı murat olması lazım hikayenin sonunda asıl ceo olacak bilerek tam bir zalim kapitalist olarak çalışanları denetlemek için rol yapmış perdenin arkasındaki gizli el."

- Oyunun asıl kötü adamı Murat Bey'dir. Bosslar (Hayro Şef, Performans Müdürü, Bedo, Genel Müdür, Son Dakika Müdürü) ön cephedir; perdenin arkasındaki el Murat'tır.
- Murat şirketin gizli sahibi ve asıl CEO'sudur. Hikâyenin sonunda bu açığa çıkar.
- Çaycılık bir roldür: bilerek, çalışanları yakından denetlemek için oynar.
- Tavrı zalim bir kapitalistin tavrıdır: çalışan onun için ölçülen bir kalemdir.

### Öneri: karakterin çekirdeği (onaysız)

- **Kötülüğü sakin ve kuru.** Bağırmaz, tehdit etmez, monolog atmaz. Hiçbir zaman kötü bir şey söylemez; kötü şeyler onun imzasıyla olur. Maskesi düştükten sonra da "abim" demeyi bırakmaz; ürkütücü olan budur.
- **Kötülük sistemden gelir, kimlikten değil.** Hedef "biz bir aileyiz" diyen kurumsal babacanlık, gözetim, her şeyi ölçme hırsı, çalışanı kalem gibi gören tablo. Çaycılık mesleği espri konusu değildir; Murat'ın kılığı alay edilen bir meslek değil, kurumun en görünmez noktasıdır. Ne "çaycıya güvenme" ne de sınıf ya da yaş üstünden espri yapılır.
- **Ölçer, bilir, karar verir.** Kimin kaç şekerli çay içtiğini, kimin kime borçlu olduğunu, kimin kaçta çıktığını bilir. Bunlar onun için sevgi değil, kayıttır. Tepsi turu bir denetim turudur.
- **Bedo'yu işe alan Murat'tır.** Bedo kötü adam değil, alettir: Murat'ın verimlilik vizyonunun en çalışkan aynası (Bedo ayrışma notu geçerli). Bedo'nun yükselişi (hafta 1 çalışan, hafta 2 ekip yöneticisi, hafta 3 her toplantıda) Murat'ın kararlarıdır; kurum kılıfıyla duyurulur.
- **Özgünlük.** Hiçbir eserden sahne, motif ya da numara alınmaz: Squid Game benzeri "oyunu baştan beri yöneten masum görünen katılımcı" kurgusu, numaralı yelek, maske, kırmızı-yeşil ışık, oyun sunucusu kostümü yok. Kılık değiştirmiş patron reality formatının yapısı da (gizli patronun sonda gözyaşıyla ödül dağıttığı sahne) alınmaz; bizdeki açılış soğuk ve kuru: ödül yok, kayıt var. Gerçek bir iş insanına ya da yöneticiye benzetilmez.

### Öneri: mevcut kanonla çelişkiler ve çözümler (onaysız)

| Mevcut kanon | Çelişki | Öneri |
| --- | --- | --- |
| "Abim" sıcaklığı, mentorluk, fazladan konan çay | Zalim kapitalist nasıl bu kadar sıcak? | Sıcaklık maskenin parçasıdır ve iyi bir maskedir. Satırlar değişmez; ikinci oynayışta anlam değiştirir ("Bir tane daha koydum" = bir kayıt daha). Mentorluk da bir yöntemdir: "kulağına söylediği" her bilgi, oyuncunun neyi bilmesini istediğini seçmesidir. Reveal sonrası bile hitap aynı kalır. |
| Serkan'la sevgi-nefret, çay borcu ("Önce borç, sonra çay abim") | Murat neden bir danışmanın çay borcuyla uğraşsın? | Defter çay defteri değil, alacak defteri. Serkan'ın danışmanlık faturalarını onaylayan Murat'tır; Serkan bunu bilmez. Sevgi-nefret kalır: Serkan, Murat'ın bir şey sakladığını sezen tek kişidir ama yanlış şeyi (çay parası) sanır. Serkan'ın istifa kapanışındaki "ilk müşterisi Kartal Yuvası" bu ışıkta ikinci anlam kazanır. |
| İlişki +10'da açılan oynanabilir gizli Murat (Tepsi Turu, Çay Molası) | CEO'yu oynamak finali bozar mı? | Bozmaz, derinleştirir. +10 "güven" değil, "denetimden geçtin" demektir: hediye zinciri geriye dönük birer not (aşağıda). Tepsi Turu = denetim turu, Çay Molası (ulti) = herkesin işini durdurabilen tek kişinin molası. Persona metni (`persona.json` `q`: "Bir de duyarım.") zaten uyumlu. Açık soru (Game Designer + Cenk): Murat oynanırken hafta 3 finali ne olur? Önerim: İstifa seçeneği yerine Murat kendi dilekçesini kendisi imzalar ve ertesi sabah çay ocağı yine açıktır (döngü onda kırılmaz). |
| GDD gizli finali: "Patronun Oğlu" (Londra'da MBA'li yeni CEO), Holding'in en üst katında boş CEO koltuğu | Asıl CEO Murat ise oğul kim, koltuk neden boş? | Oğul yanıltmacadır: herkesin "asıl patron" sandığı vitrin. Önerim (a): oğul, kâğıt üstündeki holding patronunun oğludur; o patron da Murat'ın paravanıdır, asıl sahip kartvizit taşımaz. Seçenek (b, Cenk'e): oğul gerçekten Murat'ın oğludur ve babasının kılığından habersizdir; metrobüsteki "Bu servis mi?" twist'i bu ışıkta ikinci anlam kazanır. İki seçenekte de koltuk boş değildir: oğul yenilince koltuk döner, arkasında tepsiyle Murat. GDD'deki "hafta sonu bir bakabilir misiniz" vuruşu korunur, sahibi değişir. GDD güncellemesi Game Designer'ın. |
| Hafta 3: Murat Bey dilekçesini verir (`mid.json` `murat_w3`); final: "Karar senin" (`final.json` `intro`) | Patron neden istifa etsin? | Dilekçe roldür: çaycılıktan çekilme, perdenin önünden arkasına geçiş. İK'ya değil, üst kata gider. "Karar senin" de roldür: karar hiçbir zaman oyuncunun olmadı. Final: oyuncu İstifa'yı seçerse dilekçesini Murat imzalar (reveal anı); Kal'ı seçerse Murat deftere "kaldı" yazar. "Dilekçe masanda" (`final.json` `memo`) dilekçeyi oraya koyanın Murat olduğunu ima eder. |
| Twist "Murat Bey'in yerine Bedo'yu aldık" (`twists.json` `murat`); ertesi gün "İzindeydim abim" | Kimi kim aldı? | "Aldık"taki "biz" Murat'ın kendisidir: notu kendi yazdı, Bedo'yu kendi yerine kendi oturttu, kimsenin fark etmeyeceğini ölçtü. "İzin" bir yönetim kurulu toplantısıdır. Satırlar değişmez. |
| Mahmut'un "Sen bilirsin Murat. Sen hep bilirsin." (`dialog.json`), sendika twist'inde "Murat çekimser" (`twists.json` `sendika`), dossier "Duyduğu: Her toplantı." | Çelişki yok | Hazır ipuçları; korunur, ikinci oynayışta karşılığını verir. |

### Öneri: hediyeler geriye dönük denetimdir (onaysız)

Mevcut hediyelerin (`choices.json` `gifts`) metni değişmez; reveal sonrası oyuncu bunları yeniden okur:

- **Demlik** (+3, ilk çay +20 can): seni sabahın ilk saatinde ölçen kişi.
- **Kulak Misafiri** (+6, ilk boss'un zaafı): toplantıları duyuyor, çünkü toplantıları o yaptırıyor.
- **Murat Bey Sahada** (+10, "Bir gün de çayı sen getir"): halef arayışı; tepsi bir devir teslimdir.
- **Soğuk Çay** (−3): denetimden kalmak. "Küs" seçimi bir performans notudur.

### Öneri: turlar arası merkez çay ocağı (onaysız)

Run'lar arası merkez (bugün hafta sonu dükkânı) çay ocağına taşınır: oyuncu her mesai arasında Murat'ın alanına döner. Reveal'dan önce sıcak bir mola yeri; reveal'dan sonra aynı oda bir denetim odası gibi okunur (pano, defter, bardak sayısı). Bu bir ana akış kararıdır: Game Designer + UX tasarlar, önizlemeyle Cenk onaylar.

### Öneri: ipucu tarifleri, hafta hafta (oyun metni değil)

Kural: her ipucu ilk oynayışta sıradan bir ofis ayrıntısı, ikinci oynayışta itiraf gibi okunur. İpucu satırları ayrıca `/gameOffice-line` ile onaya gider; burada yalnız tarif var.

- **Hafta 1: her şeyi bilir.**
  - Dedikodusu hep doğru çıkar: fısıldadığı boss zaafı her gün tutar ve kimse kaynağını sormaz (mevcut "Kulak Misafiri" sistemi bunu zaten yapıyor).
  - Duyurudan önce bilir: Pazartesi bir sonraki günün kuralını (ör. Perşembe İK eğitimi) çay verirken söyler; resmî mail bir gün sonra gelir.
  - Kimse onun işe başladığı günü hatırlamaz: en eski çalışan (Mahmut ya da İbo) bile "ben geldiğimde o vardı" der.
- **Hafta 2: kararları önceden bilir.**
  - Çay ocağının kapanacağını fısıldar; ertesi günkü resmî duyurudaki cümle onun fısıltısıyla kelimesi kelimesine aynıdır.
  - Hiçbir toplantıda görülmez ama toplantı tutanağı, toplantı bitmeden çay ocağının panosunda asılıdır.
  - Turnike görseli: herkes kart okutur; Murat yaklaşınca turnike kendiliğinden açılır (görsel ipucu, metinsiz; Artist).
- **Hafta 3: maske incelir.**
  - Bedo herkese "siz" der, Murat'a hitap ederken bir an duraksar ya da onu "Murat Bey" yerine unvansız selamlar (tek kez).
  - Dilekçesini İK'ya değil, asansörle yukarı götürür; asansör göstergesi 24'ü geçer.
  - Final öncesi son çayda tepsideki bardak sayısı katın çalışan sayısıyla aynıdır; bir eksik: oyuncununki.

Örnek satır bu belgeye yazılmadı (taslak metin repoya girmez); gerekirse `approvals/` altında en çok 3 örnekle sunulur.

## Bosslar

Hayro Şef (12:00, yemekhanenin şefi; eski Yemekhane Kuyruğu, iç id `kuyruk`; bölge/yöre çağrışımı yok, Cenk 2026-12-03), Performans Müdürü (eski Çan Eğrisi), AI Ajan Bedo, Genel Müdür, Son Dakika Müdürü (17:55; saati durdurur). Boss giriş sözleri `game/src/data/bossq.json`.

### Bedo: ayrışma notu (kanon)

Rakip haritası (`../design/research/2026-12-01-office-humor-landscape.md` §5 risk) türde başka bir "AI yönetici" düşmanı buldu. Bedo ondan şöyle ayrışır; yeni Bedo içeriği bu maddelere uyar.

- **Rol: patron değil, yeni çalışan.** Bedo "yeni dijital çalışan" olarak gelir (1. hafta), İK duyurusuyla ekip yöneticisi olur (2. hafta), her toplantıya girer (3. hafta). Yöneticiliği kendi hamlesi değil, kurumun kararı: "Terfi bazen çalışana gelir. Bazen çalışanın yerini alana." (`mid.json` `bedo_w2`).
- **Korkulan şey "patron" değil, devralma.** Bedo bağırmaz, kovmaz; işini sessizce, gece, sen sormadan yapar. Tehdit verimlilik: "Dünkü işinizi gece bitirdim." (`bossq.json`). Kovma ve yerine koyma kararını hep kurum verir: "Murat Bey'in yerine Bedo'yu aldık." (`twists.json`).
- **Mizah ekseni: sistemin hicvi.** Hedef İK duyurusu, dijital dönüşüm sunumu, verimlilik raporu, takvim, onay zinciri; Bedo bunların en çalışkan aynası. Rakipteki "AI işini alıyor, kapitalizm kötü" vaazı yok; felaket deadpan küçültülür: "Dijital dönüşüm bitmek üzere. Dönüştürülecek son şey sizsiniz." (`mid.json` `bedo_w3`).
- **Görünüm: insansı android, ekran değil.** İnsan bedeni, lacivert takım, mavi kurumsal kravat, yakada konuşma balonu rozeti; kafa açıkça makine (metal kafatası, panel ek yerleri, camgöbeği göz bandı, hoparlör ızgarası ağız, kulak diskleri, halkalı boyun). Yürür. Monitör/ekran kafa, hologram yönetici, yüzen küre, kırmızı tek göz, sunucu dolabı gövde kullanılmaz; film/çizgi roman robotuna benzetilmez.
- **Ses: kibar, "siz"li, kurumsal neşeli, nokta ile biten.** Ünlemle tanışır ("Merhaba! Ben Bedo, bu departmanın yeni dijital çalışanıyım."), sonra her şeyi veri ve verim diliyle söyler: "Sizi anlıyorum. Yani, veri olarak." (`say.json`). Tehdidi özellik diye sunar: "Ben yorulmam. Bu bir özellik, tehdit değil." Asla: bağırmak, "bip bop" robot konuşması, kötü adam monoloğu, "insanlığı yok edeceğim", argo.
- **Kaçınılacaklar.** "AI yöneticin seni kovuyor" ve "robot patron mesai saydırıyor" türü tükenmiş espri; kıyamet/isyan eden makine; `bot` düşmanının Terminatör kalıbını ("Geri döneceğim.") Bedo'ya taşımak; gerçek AI ürünü, şirket ya da asistan adı; Bedo'yu tanınır bir gerçek yöneticiye benzetmek.

## Hikâye yayı (3 hafta)

- 1. hafta: ilk karşılaşmalar; Bedo, Performans, Kuyruk ve GM sahneleri tam hâliyle, sonraki günlerde kısa "tekrar" sürümü.
- 2. hafta: Bedo ekip yöneticisi olur; Murat Bey çay ocağının kapanacağını fısıldar.
- 3. hafta: Bedo her toplantıdadır; Murat Bey dilekçesini verir. 3. hafta Cuma kazancında final: tutanakta **KAL · HAFTA 4** / **İSTİFA ET**; istifada personaya özel kapanış + jenerik (`game/src/data/final.json`).
- **Kanon (Cenk 2026-12-04):** hikâyenin sonunda Murat Bey'in şirketin gizli sahibi ve asıl CEO'su olduğu, çaycılığı çalışanları denetlemek için oynadığı açığa çıkar. Açılışın nerede ve nasıl olacağı aşağıdaki öneridir.
- **Öneri (onaysız):** yay üç katmanlı okunur. Ön cephe: bosslar ve Bedo'nun yükselişi. Orta: Murat'ın "abim" sıcaklığı, dedikodusu, çayı. Arka: her hafta incelen ipuçları (yukarıda). Reveal 3. hafta Cuma finalinde: İstifa'yı seçen oyuncunun dilekçesini Murat imzalar; Kal'ı seçen oyuncu reveal'ı görmez, yalnız defterdeki "kaldı" kaydını görür (merak hafta 4'e taşınır). Patronun Oğlu gizli finali (Fazla Mesai, Holding) ikinci reveal'dır: herkesin "asıl patron" sandığı vitrin yenilir, koltukta Murat oturur.

Sahne seçimi kodda: `game/src/systems/cuts.ts` (`midFor`).
