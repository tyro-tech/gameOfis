---
title: Ofis böcekleri — özellikler ve replik tetikleri
owner: game-designer
status: draft
updated: 2026-12-01
---

# Ofis böcekleri

Kaynak: `content-plan-v3.md` §5, kod `game/src/systems/bugs.ts`, veri `ed.json`. Cenk (2026-12-01): böcekler **insansı ofis çalışanı**, Fitne Fücur **Şahmeran gibi insan gövdeli yılan kadın**; her birinin adı, özelliği, kendi replikleri olsun. Mizah davranışta ve kurumda (kadro, dedikodu, ticket, onay zinciri); **kimlikte değil**: Fitne'nin satırları cinsiyete hiç değinmez, dedikodu her iki cinste de var (Murat Bey de fısıldar).

## 1. Kadro

| Yaratık (sicil adı) | Görünüm (artist'e) | Mekanik (mevcut → öneri) | Sayılar |
|---|---|---|---|
| **Kadrolu Hamamböceği** · "Sicil No: 0007" | Kahverengi kabuklu, iki ayak üstünde; kravat, yaka kartı, kolunun altında klasör; uzun antenler. | Sıçrayarak koşar, yavaşlatmaya bağışık, bir kez %50 canla kalkar (korunur). **Yeni:** kalkınca "Kadro güvencesi": geri itilmez, 0,5 sn parlar. Masa kenarından 2'li grup çıkar. | hp 60, spd 15, dmg 9; diriliş %50; aynı anda ≤ 4 |
| **Fitne Fücur** · yılan kadın | Belden yukarısı insan (bluz, yaka kartı, telefon elinde), belden aşağısı mor-yeşil yılan kuyruğu; S çizerek süzülür. Şahmeran esinli, özgün. | S çizer, 3 sn'lik dedikodu izi (×0,75 yavaşlatır) korunur. **+%25 hız aurası yerine iki görünür fitne** (§2). | hp 24, spd 17, dmg 5; aynı anda ≤ 2 |
| **Ticket Kenesi** · "#4471" | Yuvarlak gövde, minik kulaklık mikrofonu, göğsünde ticket numarası; 6 bacakla koşar. | Yapışır (≤ 3), yapışan başına ×0,85 hız + 2 hasar/sn, tek vuruşta düşer (korunur). **Yeni "Eskalasyon":** 6 sn yapışık kalırsa öncelik yükselir: o kene 3 hasar/sn, kırmızı "!" ikonu. | hp 5, spd 30; eskalasyon 6 sn → 3/sn; aynı anda ≤ 8 |
| **Onay Salyangozu** *(yeni)* | Kabuğu üst üste dosya klasörü; ıslak ıslak imza mührü taşır, göz antenlerinde okuma gözlüğü. | Çok yavaş, kalın. Arkasında 5 sn'lik "ONAY BEKLİYOR" izi: izin üstüne düşen XP taşları **mühürlenir**, salyangoz ölene ya da iz sönene kadar toplanamaz (gri). Önce onu vur. | hp 80, spd 7, dmg 6, xp 6; iz 5 sn; ≤ 1 |
| **Reply-All Sivrisinekleri** *(yeni)* | Gömlekli, gözlüklü minik sinekler; her birinin üstünde "CC" etiketi. | 5'li sürü, zikzak uçar. Biri sana değerse sürünün kalanı 2 sn ×1,4 hız ("TÜMÜNE YANITLA"). Dağınık vuruşa zayıf. | hp 4, spd 26, dmg 3, xp 1; sürü 5; ekranda ≤ 1 sürü |

## 2. Fitne mekaniği (iki yönlü)

- **Fısıltı (düşmana fitne):** her 4 sn, 60 px içindeki en yakın boss olmayan düşmana fısıldar (mor "…" çizgisi). O düşman 4 sn **ÖFKELİ**: +%30 hız, +%20 temas hasarı, başında kırmızı "!" (telefonda okunur). Bir Fitne'nin aynı anda en çok 3 öfkelisi olur. Fitne ölünce öfke 1 sn'de söner.
- **Laf sokma (kahramana):** kahraman 45 px içindeyse, 8 sn bekleme ile: üstünde "LAF YEDİN" + 3 sn **Moral bozuk**: silah bekleme süresi ×1,15 (etki rozeti çipi). Hasar yok. Kahraman %40 şansla persona sesiyle cevap verir (mevcut `REPLY`); cevap verirse debuff 1,5 sn'ye iner (cevap yapıştırmak işe yarar).
- **Sıra:** aynı adımda ikisi birden olmaz; laf sokma önceliklidir (oyuncu görür).

## 3. Ne zaman doğar

Mevcut saatler korunur (`spawner.ts`): 11:00 kene, 12:30 Fitne, 14:00 hamamböceği; hafta 2+ ağırlık ×2. Öneri: **ilk tanıtım gün gün**, her biri ilk kez çıktığında ilk-kez ipucu.

| Yaratık | Hafta 1 | Hafta 2+ | Saat (oyun saati) |
|---|---|---|---|
| Ticket Kenesi | Salı'dan | her gün | 11:00 → |
| Fitne Fücur | Çarşamba'dan | her gün | 12:30 → |
| Kadrolu Hamamböceği | Perşembe'den | her gün | 14:00 → |
| Onay Salyangozu | yok | Salı, Perşembe | 15:00 → |
| Reply-All Sivrisinekleri | yok | Pazartesi, Cuma (mail günü) | 10:00 → (sürü başına 45 sn ara) |

Boss sahnesindeyken yeni böcek doğmaz (boss fark edilir kalsın).

## 4. Replik tetikleri ve sıklık

Genel sınır: ekranda aynı anda **en çok 1 böcek balonu**; böcekler arası 6 sn ortak bekleme; boss konuşurken susar. Aynı satır 60 sn içinde tekrar etmez (mevcut `speech`).

| Tetik | Kim | Şans | Tip başı bekleme |
|---|---|---|---|
| Doğunca | hepsi | %30 | 12 sn |
| Kahramana yakın (≤ 60 px) | hepsi | %25 | 15 sn |
| Laf sokma | Fitne | %100 (balon = mekanik) | 8 sn (mekanikle aynı) |
| Fısıltı | Fitne | %40 (küçük "…" balon) | 10 sn |
| Yapışınca / eskalasyon | Kene | %50 / %100 | 8 sn |
| Dirilince | Hamam | %100 | — (bir kez) |
| Mühürleyince | Salyangoz | %50 | 12 sn |
| Tümüne yanıtla | Sivrisinek | %100 | sürü başına 1 |
| Ölünce | hepsi | %25 | 8 sn |

## 5. Murat Bey ile

- **Fısıltı düellosu:** Murat Bey sahnedeyken Fitne 80 px'ine girerse ikisi durur, birer satır karşılıklı (Fitne dedikodu, Murat karşı dedikodu). Murat kazanır: Fitne 3 sn **"Kafası karıştı"**: durur, fitne yapamaz (kolay hedef). Günde 1 kez.
- **Kulağa fısıltı:** Murat çay bıraktığında %50 kahramana "Abim, Fitne şu tarafta." der; en yakın Fitne'ye 5 sn ekran dışı ok.
- Murat, "abim" der, "evladım" demez (kanon).

## 6. Kabul ölçütleri (Engineer)

1. Sayılar `ed.json`'da (yeni alanlar: `fitneT`, `lafCd`, `eskT`, `sealT`, `swarm`); kodda sabit yok.
2. ÖFKELİ, LAF YEDİN, ONAY BEKLİYOR, TÜMÜNE YANITLA iPhone dikeyde okunur (BitmapText HUD boyu).
3. Mühürlü XP taşı gri ve dokunulmaz; iz sönünce ya da salyangoz ölünce normale döner.
4. Tetik ve bekleme tablosu (§4) birim testli; balon sınırı 1.
5. Bot ölçümü: `npm run game:balance` (P=pinar, N=32) önce/sonra; hafta 1 ölüm oranı farkı ≤ 5 puan, yoksa sayı turu.

## 7. Metin anahtarları (Narrative Designer'a)

`say.json` (satır sayısı = istenen; parantezde mevcut): `hamam` 6 (6), `hamam_spawn` 3, `hamam_revive` 4 (şimdi kodda tek satır), `hamam_death` 3 · `fitne` 6 (6, yakın), `fitne_spawn` 3, `fitne_laf` 8, `fitne_whisper` 5, `fitne_death` 3 · `kene` 6 (6), `kene_spawn` 3, `kene_latch` 4, `kene_escalate` 3, `kene_death` 3 · `salyangoz` 5, `salyangoz_spawn` 3, `salyangoz_seal` 4, `salyangoz_death` 3 · `sinek` 4, `sinek_replyall` 4, `sinek_death` 2.
`dialog.json`: `murat_fitne` 4 çift (Fitne / Murat); `murat_hint` 3; persona başına `reply_fitne` 2 (10 × 2 = 20); persona başına öldürme satırı `salyangoz`, `sinek` 1'er (20). `lose.json`: `salyangoz`, `sinek` 1'er. Kodeks adı + 1 satır künye: 5 yaratık. Yüzen yazılar: ÖFKELİ, LAF YEDİN, ONAY BEKLİYOR, TÜMÜNE YANITLA, KAFASI KARIŞTI, ÖNCELİK: YÜKSEK.
