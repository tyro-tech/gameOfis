---
title: Hikâye kitabı — dünya, karakterler, yay
owner: narrative-designer
status: living
updated: 2026-12-03
---

# Hikâye kitabı (story bible)

Dünya, karakter ve hikâye kanonu. Burada yazan, Cenk'in verdiği karardır; değiştirmek için önce Cenk'e sor. Ton ve replik yazım kuralları: `.claude/skills/gameOffice-dialogue/SKILL.md` (ses kitabı, punch-up) ve [`../design/content-plan-v3.md`](../design/content-plan-v3.md) §1–2 (mizah anayasası, persona mizaçları). Satırların kendisi `game/src/data/*.json`'da.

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

- **Murat Bey** — mentor, gizli karakter, çaycı (45). "Abim" der, "evladım" demez. Serkan'la sevgi-nefret; kulağa dedikodu fısıldar. Hitabı: Pınar/Hale "ablacım", Timur "hocam", diğerleri "abim". Murat Bey ilişkisi +10'a ulaşınca oynanabilir gizli karakter olarak açılır (Cenk 2026-12-03; hediye `choices.json` `murat10`, metin taslağı `approvals/2026-12-03-murat-unlock.md`).
- **AI Ajan Bedo** — korkulan yapay zekâ; insansı android (Cenk, 2026-12-01: "insana benzeyen robot, kafası robota benzesin"). İnsan bedeni, lacivert takım + mavi kurumsal kravat + yakada konuşma balonu rozeti; kafa açıkça makine: saçsız metal kafatası, panel ek yerleri, koyu göz bandında camgöbeği ışık yarıkları, hoparlör ızgarası ağız, kulak diskleri, halkalı boyun. Yürür. Özgün tasarım; film/çizgi roman karakterine benzetilmez.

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

Sahne seçimi kodda: `game/src/systems/cuts.ts` (`midFor`).
