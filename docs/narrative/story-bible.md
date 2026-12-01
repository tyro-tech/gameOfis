---
title: Hikâye kitabı — dünya, karakterler, yay
owner: narrative-designer
status: living
updated: 2026-12-01
---

# Hikâye kitabı (story bible)

Dünya, karakter ve hikâye kanonu. Burada yazan, Cenk'in verdiği karardır; değiştirmek için önce Cenk'e sor. Ton ve replik yazım kuralları: `.claude/skills/gameOffice-dialogue/SKILL.md` (ses kitabı, punch-up) ve [`../design/content-plan-v3.md`](../design/content-plan-v3.md) §1–2 (mizah anayasası, persona mizaçları). Satırların kendisi `game/src/data/*.json`'da.

## Dünya

- **Oyun:** OF!İŞ ("Of, iş!"), slogan *Beyaz yaka paça hayatta kal.* Uluslararası ad *OF!İŞ: Plaza Survivors*.
- **Şirket:** bir IT şirketi; Ataşehir'de bir plaza, 24. kat, lakabı **"Kartal Yuvası"** (ADR 0008). Ofis dekoru, replikler ve yeni içerik bu konsepte göre.
- **Bir run = bir mesai:** oyun içinde 09:00–18:00. Kısa mesai 5 dk (varsayılan), tam mesai 10 dk.
- **Hafta:** Pazartesi–Cuma + hafta sonu dükkânı (Özlük Hakları). Kaybedince aynı gün tekrar (açık soru).
- **Döngü:** prolog = sabah 05:40 → metrobüs → plaza; kapanış = aynı yolun akşam versiyonu + farklı twist'ler; döngü başa bağlanır.
- **Ton:** kara, kuru, İngiliz usulü, zeki ofis mizahı; ucuz/cıvık değil. Hedef sistem ve kurum (toplantı, onay zinciri, performans eğrisi, torpil), kimlik asla. Gerçek kişi, politikacı, parti, şirket ya da marka yok.

## Kahramanlar (personalar)

Adlandırma: **lakap + isim** ("Ice Latte Pınar", "EYT Mahmut"; "Buzlu" değil). Kahraman duruma göre persona sesiyle kara ofis/IT mizahı yapar (`QUIP` durumları + `REPLY`, %40 şans, 7 sn cooldown); aynı satırı kısa sürede tekrar etmez.

| Persona | Kim | Görünüm | Silah |
| --- | --- | --- | --- |
| **Ice Latte Pınar** | yeni mezun | siyah saç, pembe telefon, kahverengi kürklü bot, elinde belirgin ice latte | Ice Latte |
| **EYT Mahmut** | bilmiş, kaprisli; perdeleri inince kedi gibi; "evladım" demez | siyah saç, saç çizgisi önde, bıyık yok, kirli sakal, kilolu ve göbekli, ceket/yelek yok, uzun kollu gömlek, gazete (yalnız görünüm). **Yaşlı görünmemeli**: yaş esprisi yok, kıdem esprisi var | Faks Makinesi |
| **Demirbaş İbrahim** (İbo) | şirketin demirbaşı yazılımcı, ~40 | kısa saç, gözlük yok, açık mavi gömlek + açık kahve ceket | Legacy Kod |
| **Hallederiz Serkan** | kopil danışman, network/LinkedIn adamı | siyah saç, hafif sakal, gözlüklü | Kartvizit + kendine özel "Hallederiz" |

Açılacak personalar: Kurumsal Hüseyin, Lodos Erhan, Sensei Timur, Ajan Mehmet, Don Juan Nuri, Neyse Hale. Açılma koşulları: `game/src/systems/unlocks.ts`; künyeler `game/src/data/roster.json`; karakter dosyaları (konuşkanlık, baş belası, zaaf) `game/src/data/dossier.json`.

> Personalar gerçek iş arkadaşlarından esinlenmiş olabilir → mağazaya çıkmadan önce yazılı onay.

## Yan karakterler

- **Murat Bey** — mentor, gizli karakter, çaycı (45). "Abim" der, "evladım" demez. Serkan'la sevgi-nefret; kulağa dedikodu fısıldar. Hitabı: Pınar/Hale "ablacım", Timur "hocam", diğerleri "abim".
- **AI Ajan Bedo** — korkulan yapay zekâ; insansı android (Cenk, 2026-12-01: "insana benzeyen robot, kafası robota benzesin"). İnsan bedeni, lacivert takım + mavi kurumsal kravat + yakada konuşma balonu rozeti; kafa açıkça makine: saçsız metal kafatası, panel ek yerleri, koyu göz bandında camgöbeği ışık yarıkları, hoparlör ızgarası ağız, kulak diskleri, halkalı boyun. Yürür. Özgün tasarım; film/çizgi roman karakterine benzetilmez.

## Bosslar

Yemekhane Kuyruğu, Performans Müdürü (eski Çan Eğrisi), AI Ajan Bedo, Genel Müdür, Son Dakika Müdürü (17:55; saati durdurur). Boss giriş sözleri `game/src/data/bossq.json`.

## Hikâye yayı (3 hafta)

- 1. hafta: ilk karşılaşmalar; Bedo, Performans, Kuyruk ve GM sahneleri tam hâliyle, sonraki günlerde kısa "tekrar" sürümü.
- 2. hafta: Bedo ekip yöneticisi olur; Murat Bey çay ocağının kapanacağını fısıldar.
- 3. hafta: Bedo her toplantıdadır; Murat Bey dilekçesini verir. 3. hafta Cuma kazancında final: tutanakta **KAL · HAFTA 4** / **İSTİFA ET**; istifada personaya özel kapanış + jenerik (`game/src/data/final.json`).

Sahne seçimi kodda: `game/src/systems/cuts.ts` (`midFor`).
