---
title: Karar rehberi — Cenk'in bekleyen kararları
owner: producer
status: draft
updated: 2026-12-11
---

Not: tempo seçimi (kısa/tam mesai) 2026-12-10'da kaldırıldı; gün tek tempo, boss hariç 3 dk; Öğle Arası yok. Bu belgedeki "kısa/tam mesai", 5/10 dk ve Öğle Arası ifadeleri tarihîdir; kilit/gelir önerileri (tam mesai kilidi) geçersizdir ve yeniden ele alınmalıdır.

# Karar rehberi (CEO notu, Cenk için)

> **Park edildi (Cenk, 2026-12-01):** yayın ve iş kararları şimdilik bekliyor; önce oyun geliştirilecek. Mağaza politikasının parçası olarak burada duruyor, sonra ayrıntılı ele alınacak.

Cenk'in bekleyen ~24 kararı tek yerde: her biri için **önerim**, **neden**, **senin yapacağın**. Kaynaklar: [store-plan-tr.md](store-plan-tr.md) §9, [roadmap.md](roadmap.md) §7. "[T]" = tahmin. Bu hukuki/mali danışmanlık değildir; mali kısım için bir kez muhasebeciye danışmak öneriliyor (aşağıda).

## 1. Önce bunlar (yayın yolunu belirleyen 5 karar)

### 1.1 Hesap türü: bireysel mi şirket mi → **Öneri: bireysel başla**

Ekip önceki planda şirket hesabını "teknik olarak temiz" bulmuştu. Vergi tarafına bakınca öneri değişti:

- **Türkiye'de mobil uygulama geliştiricisine özel bir vergi istisnası var** (GVK mükerrer 20/B). Uygulamasını App Store / Google Play üzerinden satan **gerçek kişi** için: vergi dairesinden istisna belgesi alınır, gelir bankada açılan **özel hesaba** gelir, banka %15 stopaj keser ve iş biter (yıllık sınır var; 2026 için 4. gelir dilimi, kaynaklarda ~5,3 milyon TL, GİB'den teyit edilmeli). **Şirketler bu istisnadan yararlanamaz.** [V1][V2]
- Yani bireysel hesap = şirket kurmadan, muhasebe yükü olmadan yasal ve basit gelir. Şirket hesabı = D-U-N-S, şirket kuruluşu, aylık muhasebe, ama istisna yok.
- **Bedeli:** Apple'da satıcı adı olarak gerçek adın görünür. Play'de kişisel hesapla yayına çıkmak için 12 test kullanıcısı × 14 gün kapalı test gerekir (arkadaş/iş arkadaşı çevresiyle yapılır).
- Oyun büyürse ileride şirkete geçilebilir; Apple uygulama transferine izin veriyor [T: koşulları o gün kontrol edilir].

**Senin yapacağın:** (1) Bir muhasebeciye tek seferlik danış: "20/B istisna belgesi ve özel hesap" (yarım saatlik iş). (2) Apple Developer (yıllık 99 USD) ve Google Play Console (25 USD, bir kez) hesaplarını **kendi adınla, kişisel e-postanla** aç (şirket hesabı/e-postası değil). (3) 12 test kullanıcısının listesini başlat.

### 1.2 Gelir modeli → **Öneri: ücretsiz indir + tek seferlik "Kadroya Geç" kilidi, reklamsız**

- Ücretsiz kısmı: kısa mesai (5 dk) ve ilk haftalar. Kilit: tam mesai (10 dk) + tüm personalar + sonraki haftalar [T: sınırı Bedo ile çizeriz].
- Neden: 5 dakikalık run doğal bir demo; reklam ofis mizahının tonunu ve "kısa mesai" vaadini bozar; reklam SDK'sı olmadığı için gizlilik formları "veri toplamıyor" kalır.
- Komisyon: Apple Small Business Program ve Google Play'de yıllık ilk 1 milyon USD için %15 [V3][V4] (Apple'da programa ayrıca başvurulur).
- Fiyat şimdi gerekmez; kapalı testte birkaç kişiye "ne öderdin" diye sorarız.

**Senin yapacağın:** "Evet" ya da "premium olsun" de. Fiyatı sonra konuşuruz.

### 1.3 Marka → **Öneri: TÜRKPATENT'te bak, temizse yayından önce "OF!İŞ" için başvur (sınıf 9 + 41)**

- Ön taramada mağazalarda aynı ad yok. TÜRKPATENT'i otomatik sorgulayamadık.
- Maliyet: 2026 tarifesinde tek sınıf başvuru 2.820 TL; ikinci sınıf ve tescil ücreti ikincil kaynaklarda (ikinci sınıf ~2.820 TL, tescil ~7.010 TL) → toplam kabaca 12–13 bin TL [V5][V6, teyit edilmeli]. Marka vekiliyle ek ücret.
- **Güncel (Cenk 2026-12-02):** ad "OF!İŞ: Survivors" (şimdilik); "Plaza" düştü. Eski not: "Plaza Survivors" alt başlık kalır, tescile gerek yok [T]; "Survivors" tür adı, "Vampire"/"Survivaton" kullanılmıyor.

**Senin yapacağın:** turkpatent.gov.tr → Marka Araştırma → "OFİŞ", "OF İŞ", "OFIS" yaz, sınıf 9 ve 41'e bak (10 dk). Sonucu bana söyle; istersen tarayıcıda birlikte yaparız.

### 1.4 Gerçek kişilerden esinlenen personalar → **Öneri: esinlenilen herkesten kısa yazılı onay; onay yoksa o personayı görünüm/adla ayrıştır**

- Kök kural zaten bu (CLAUDE.md §5). Mağaza öncesi şart.
- Basit bir "muvafakatname" yeterli: kişi, oyunda kendisinden esinlenen karakterin (lakap + görünüm) ticari bir oyunda kullanılmasına izin verir; ücret yok; istediğinde geri çekebilir ve karakter değiştirilir [T: metni bir hukukçuya bir kez gösterelim].
- LinkedIn/WhatsApp tarzı göndermeler: logo, ad, renk kopyası yok (R26 denetimi). Genel "network sitesi", "yeşil mesaj balonu" yeterli.

**Senin yapacağın:** hangi personanın kimden esinlendiğini bana (ya da ekibe) bir liste olarak ver (repo public: liste ve imzalı onaylar repoya girmez, `approvals/` ya da senin arşivinde kalır); onay metnini Nuri hazırlasın.

### 1.5 Gizlilik politikası → **Öneri: GitHub Pages'te tek sayfa, senin adınla**

- Veri toplamasak bile iki mağaza da URL istiyor. Oyun yalnız cihazda kayıt tutuyor [T: Release teyit eder] → kısa ve basit bir sayfa.
- Bireysel hesapta "yayıncı" sensin, sayfa senin adınla olur.

**Senin yapacağın:** "Tamam" de; Mahmut (release) sayfayı hazırlar.

## 2. Mağaza kararları (öneri hazır, "evet" yeter)

| # | Karar | Öneri |
| --- | --- | --- |
| M1 | Başlık / alt başlık | "OF!İŞ: Survivors" (Cenk 2026-12-02) + "5 dakikalık mesai, 1 hayat" (approvals taslağı; Nuri'nin önerisi) |
| M2 | İngilizce listeleme | TR yayından ~1–2 ay sonra, ilk yorumlar ve elde tutma ölçülünce |
| M3 | Kategori / yaş | App Store: Oyun › Aksiyon; Play: Aksiyon. Yaş anketi QA şiddet teyidinden sonra (karikatür şiddet, kan yok → düşük yaş beklenir [T]) |
| M4 | Başlangıç hook'ları | H1 tutanak kartı, H4 Pazartesi serisi, H7 mola meydan okuması, H11 ilk mağaza karesi (az, ucuz, tona uygun) |
| M5 | Oyun içi paylaşım / günlük tohum / davet | Paylaşılabilir tutanak kartı evet (yol haritasına); davet sistemi sonra |
| M6 | İçerik üretici iletişimi kimin adına | Bireysel hesapla tutarlı: oyunun kendi e-postası (ör. oyun adına açılmış kişisel posta) [T] |

## 3. Oyun kararları (roadmap K1–K13)

| K | Öneri | Kısa neden |
| --- | --- | --- |
| K1 Evrim tarifi | İlk keşfe kadar "?", eş-pasif ikonu görünür | Hem keşif hem plan |
| K2 Özlük ikizleri | Eski kalemler kalır, ödenen prim iade edilmez ama yeni kalemler eklenir | Oyuncu kaybı yaşamasın |
| K3 Yıllık Hedefler | Seçenek + kozmetik + 3 gizli persona | Persona açmak en güçlü motivasyon |
| K4 Öğle Arası | Yalnız tam mesaide | 5 dk'da araya karar sokmak akışı keser |
| K5 Final sonrası | Önce Performans Notu (ucuz), Günün Vakası sonra | Maliyet S–M, içerik mevcut |
| K6 "5 dk mesai" ana vaat | Evet | Ayırıcı nokta, rakiplerde yok |
| K7 Işıklar kapandı | Yalnız akşam twist'i/hikâye anı | Her gün olursa sıradanlaşır |
| K8 VT323 | Hayır (şimdilik) | Tiny5 rakam sorununu çözdü |
| K9 LimeZu ~$7 | Evet | Ucuz, dekor kalitesi artar (credit şart) |
| K10 Kapsül/key art | Yayından 1 ay önce, $150–300; G8 hayır | Mağazada ilk izlenim |
| K11 Aynı Gün Tekrar | Evet, varsayılan | Kaybedince aynı gün tekrar zaten kanon |
| K12 Kapsam Dışı sınırı | Bedo ölçümüyle | Sayı ölçmeden sabitlenmez |
| K13 His paketi beklensin mi | Bekle; R1, R6, R7, R11 hemen başlayabilir | Aynı UI dosyaları |

## 4. Kısa yol (önerdiğim sıra)

1. Bu hafta: TÜRKPATENT araması (10 dk) + muhasebeci (20/B) + Apple/Play hesap başvurusu.
2. Persona esin listesi → onay metinleri.
3. Gelir modeli "evet" → Bedo kilit sınırını çizer.
4. Mahmut: gizlilik sayfası + TestFlight + Play kapalı test (12 kişi, 14 gün).
5. Marka başvurusu (temizse) ve kapsül sanatı.

İstersen bu tabloya "evet / hayır / değiştir" yaz; kalanını ekip yürütür.

## Kaynaklar (2026-12-01)

- [V1] Mobil uygulama gelirleri nasıl vergilendirilir? (Muhasebenews): https://www.muhasebenews.com/muhasebenews-haber-43436/
- [V2] GVK mük. 20/B sosyal içerik üreticiliği ve mobil uygulama istisnası: https://www.fatiharas.com/gvk-mukerrer-madde-20-b-sosyal-icerik-ureticiligi-istisnasi/ · GİB özelgesi (Lexpera): https://www.lexpera.com.tr/mevzuat/ozelgeler/e-31435689-120-48570-sayili-ozelge-1
- [V3] Apple App Store Small Business Program: https://developer.apple.com/app-store/small-business-program/
- [V4] Google Play %15 ilk 1 milyon USD (2021 duyurusu, güncel tablo Play Console'dan teyit): https://www.macrumors.com/2021/03/16/google-to-lower-play-store-commission
- [V5] TÜRKPATENT marka ücretleri: https://www.turkpatent.gov.tr/en/trademark-fees
- [V6] Marka tescil adımları 2026 (ikincil): https://kobitime.com/marka-tescili-nasil-yapilir-2026/
