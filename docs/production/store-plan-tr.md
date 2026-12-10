---
title: Türkiye App Store + Google Play konumlandırma ve mağaza planı
owner: marketing-lead
status: draft
updated: 2026-12-11
---

Not: tempo seçimi (kısa/tam mesai) 2026-12-10'da kaldırıldı; gün tek tempo, boss hariç 3 dk; Öğle Arası yok. Bu belgedeki "kısa/tam mesai", 5/10 dk ve Öğle Arası ifadeleri tarihîdir; kilit/gelir önerileri (tam mesai kilidi) geçersizdir ve yeniden ele alınmalıdır.

# Türkiye mağaza planı (Kart T6)

Hazırlayan: Marketing & Community (Don Juan Nuri). Bu belgede **mağaza metni yoktur**; yalnız plan ve kararlar. Metin taslağı `docs/production/approvals/2026-12-01-store-copy-tr.md` içinde (gitignore'da), Cenk onayında. Girdi: [ofis mizahı rakip haritası](../design/research/2026-12-01-office-humor-landscape.md) §4, yol haritası R24/R26/R27, `promo/README.md`. Dış bilgiler 2026-12-01'de resmî sayfalardan okundu; kaynaklar §11. "[T]" = tahmin.

## 1. Konumlandırma

**Tek cümle:** OF!İŞ, Türk plazasında geçen, tek parmakla oynanan, 5 dakikalık bir mesaide biten kara ofis mizahı roguelite'ıdır; düşman kişi değil sistemdir.

- Pazar Türkiye, listeleme önce Türkçe; İngilizce sonra (ekip kararı).
- Ayırıcı iki nokta: (1) Türk plaza özgüllüğü (Ataşehir, 24. kat, onay zinciri, çaycı, EYT); (2) 5 dakikalık mesai (09:00–18:00 saat akışı). Rapor: Türk yapımı ofis survivors-like **bulunamadı**; mobil dikey ofis survivors-like **bulunamadı** (rapor §1, §3).
- Ton: deadpan, İngiliz kuruluğu (rapor §4c). Kuru anlatım vaadi, yüksek sesli slapstick değil.

**Rakiplerden ayrışma (rapor §1):** Performance Review: Survivor (AI yönetici), Tech Survivor (IT teması), Doggo on Strike ("mesaiden zamanında çık"), Spreadsheet Survivors (20 dk "mali yıl"). Hepsi yalnız PC. Biz: mobil, dikey, Türkçe, adlı personalar.

**Kaçınılacak tükenmiş dil (rapor §4b):** "zımbayla iş arkadaşı vur", "kapitalizm seni öldürüyor", "mesaiden kaç / zamanında çık", "iş arkadaşlarını yen". Ayrıca "Vampire" ve "Survivaton" (Poncle markaları) mağaza metninde, anahtar kelimede, görselde geçmez; türü anlatmak için "roguelite" ve "survivors" tür kelimesi olarak kalır, hukuki teyit §6'da.

## 2. Mağaza metni: yapı ve kurallar

Taslak: **approvals içinde, Cenk onayında** (`2026-12-01-store-copy-tr.md`; her alanın karakter sayısı yanında).

| Alan | Mağaza | Sınır | Vaat |
| --- | --- | --- | --- |
| Başlık / ad | App Store + Play | ≤30 | Ad: OF!İŞ: Survivors (Cenk 2026-12-02, şimdilik); TR alt başlık "Beyaz yaka paça hayatta kal"; marka taramasına bağlı |
| Alt başlık | App Store | ≤30 | "5 dakikalık mesai" (R24) ya da slogan |
| Kısa açıklama | Play | ≤80 | Mesai + tek parmak + kart seçimi |
| Anahtar kelimeler | App Store | ≤100 | Tür + tema; başlıkta geçenler tekrarlanmaz; markalı ad yok |
| Uzun açıklama | ikisi | ≤4000 | Önce mesai süresi, sonra tek parmak, sonra personalar, sonra ton |
| Ekran görüntüsü yazıları | ikisi | kare başı ≤2 satır | Tek vaat/kare (§3) |

Kurallar: Türkçe, kısa, deadpan; gerçek kişi/marka/platform adı yok; kimlik esprisi yok; slogan "Beyaz yaka paça hayatta kal." Oyunda olmayan özellik vaat edilmez (ör. çevrimiçi, reklamsız ancak gelir modeli kesinleşince). Oyun içi metin Narrative'in; mağaza metni oyun repliklerinden alıntı yapacaksa Narrative'e sorulur.

## 3. Ekran görüntüsü ve video planı

**Ekran görüntüleri:** dikey (iPhone), 6–8 kare; hepsi **gerçek oyun karesi** (mock değil), kare üstü yazı en fazla iki satır. Kare yazıları approvals'ta. Kaynak: `promo/` yakalama hattı (`npm run capture`), kapak `game/src/art/keyart.ts`. Piksel net, tam sayı ölçek.

| # | Kare | Tek vaat |
| --- | --- | --- |
| 1 | Saat akışı (09:00→18:00) + kahraman | 5 dakikalık mesai |
| 2 | Sürükleyen parmak, otomatik saldırı | Tek parmakla oynanır |
| 3 | Seviye atlama, 3 kart | Üç karttan birini seç |
| 4 | Persona seçimi (4 persona) | Adı, silahı, sesi olan personalar |
| 5 | Boss girişi kartı | Müdür geliyor |
| 6 | Kahraman repliği baloncuğu | Kara ofis mizahı |
| 7 | Kapak/slogan | Beyaz yaka paça hayatta kal |

(R24: ilk görsel ve alt başlık 5 dakikalık mesai vaadini taşır; R27 dış sanatçı kapsül/ikon hazır olunca kare 7 değişir. Sıra A/B test edilebilir [T].)

**Tanıtım videosu** (`promo/`, Remotion, 1080×1920, 30 fps, mevcut kurgu 30 sn; mağaza önizlemesi için 15–30 sn kesit yeterli [T]):

| Süre | Sahne | Not |
| --- | --- | --- |
| 0–3 sn | Saat akışı 09:00→18:00 + "5 dakikalık mesai" | R24 kabul ölçütü: ilk 3 sn saat akışı |
| 3–10 sn | Gerçek oynanış: yürü, vur, 3 kart | Tek parmak vaadi |
| 10–18 sn | Persona büstleri, boss girişi | Adı olan personalar, "müdür geliyor" |
| 18–25 sn | Bir kahraman repliği + oynanış | Ton vaadi |
| 25–30 sn | Kapak + slogan + ad | Sessiz izlenir, yazı vurgusu |

Önizlemeler sessiz kabul edilir (mağazada ses açık olmayabilir); ses yalnız render edilen dosyada. App Store/Play önizleme video teknik sınırları (süre, çözünürlük) gönderim öncesi resmî sayfadan doğrulanır; **burada doğrulanmadı**.

## 4. Kategori, yaş derecelendirmesi, hedef kitle

- **Kategori:** Oyunlar > Aksiyon (birincil) + Roguelike/Arcade benzeri etiket varsa; ikincil Macera ya da Casual değerlendirilecek [T]. Resmî kategori listesi gönderimde App Store Connect/Play Console'dan seçilir.
- **Hedef kitle:** 22–40 yaş, plaza/ofis çalışanı ya da onu tanıyan; tür oyuncusu ve kısa seans arayan mobil oyuncu [T]. Çocuklara yönelik değil: Play'de "hedef kitle" olarak 18+ ya da yetişkin beyanı seçilmesi, aile politikalarını (Designed for Families) tetiklemesin diye önerilir [T, Play Console'da doğrulanmalı].
- **App Store yaş derecelendirmesi:** Apple Temmuz 2025'te 13+, 16+, 18+ katmanlarını ekledi, 12+ ve 17+'yı kaldırdı; yeni anketin son teslim tarihi 31 Ocak 2026'ydı; yeni uygulama yeni anketle derecelendirilir [A1]. Bizim içerik: çizgi film/pixel şiddeti (kan yok varsayımı; **oyuncu içeriği QA'dan teyit**), argo yok (kök kural), kumar yok, kullanıcı üretimli içerik yok, reklam/IAP gelir modeline bağlı. Beklenen: düşük katman; kara mizah tek başına yükseltmez ama anket sonucu Cenk onaylar.
- **Google Play:** IARC anketi Play Console'da; derecelendirme otoriteleri sonucu değiştirebilir, değişirse anket yeniden doldurulur [G3]. Türkiye'de film/TV tarafında "derecesiz içerik kabul edilmez" notu var; oyunlarda IARC'ın Türkiye kurumunu ve sınıf eşlemesini **doğrulayamadım**, Play Console sonucu bakılır [G3].

## 5. Mağaza önkoşulları

| Önkoşul | Durum / kural | Kaynak |
| --- | --- | --- |
| **Gizlilik politikası URL'si** | Veri toplamasa bile **gerekli**: App Store Connect'te URL zorunlu; Play'de de tüm uygulamalar (kişisel veriye hiç erişmeyenler dâhil) hem Console'da hem uygulama içinde bağlantı vermeli; herkese açık, coğrafi engelsiz, PDF değil. Yapılacak: GitHub Pages'e sayfa (Release) | [A2][G1] |
| **App Privacy (Apple)** | Veri uygulamalarını App Store Connect'te beyan; "veri toplanmıyor" beyanı mümkün ama oyunun gerçek davranışıyla (analitik, reklam SDK'sı) örtüşmeli | [A2] |
| **Data safety (Google)** | Kapalı/açık/production kanalındaki tüm uygulamalar için zorunlu (yalnız dahili testte değil) | [G1] |
| **Yaş anketleri** | Apple yeni yaş anketi; Play IARC anketi (§4) | [A1][G3] |
| **Geliştirici hesapları** | Aşağıda | |
| **Play kapalı test şartı** | 13 Kasım 2023'ten sonra açılan **kişisel** Play hesabı: production için **en az 12 test kullanıcısı, kesintisiz 14 gün** kapalı test. Kuruluş hesabı muafiyeti üçüncü taraf kaynaklarda var, Google metninden doğrulayamadım | [G2] |
| **Android geliştirici doğrulaması** | Google yeni geliştirici doğrulaması (kimlik, telefon, e-posta, kişisel için cihaz doğrulama) 2026'da açıldı; tam takvim ve Türkiye kapsamı resmî sayfadan Cenk'le teyit edilmeli | [G4] |
| **İkon, ekran görüntüsü, özellik grafiği** | R27 (dış sanatçı) | roadmap |
| **Test sürümleri** | TestFlight (Apple), kapalı test (Play) | |

**Geliştirici hesapları (Cenk'in açık sorusu: bireysel mi şirket mi):**

| | Apple | Google Play |
| --- | --- | --- |
| Ücret | Yıllık 99 USD, kayıtta yerel para birimiyle gösterilir; resmî TRY tablosu yok; Türkiye'de forumlarda 1.029 TRY ödemesi bildiriliyor (anekdot, güncel tutar kayıtta görülür) [A3] | 25 USD, tek seferlik [G4] |
| Bireysel | D-U-N-S gerekmez; satıcı adı olarak **kişisel yasal ad** görünür; şahıs şirketi de bireysel kaydolur | Kapalı test şartı geçerli (12 kişi/14 gün) |
| Kuruluş | D-U-N-S zorunlu (bekleme ~5+2 iş günü), yasal tüzel kişi adı satıcı adı olur, alan adı/web sitesi kuruma ait olmalı; takma ad/ticari ad kabul edilmez [A4] | D-U-N-S ile doğrulama; süre 28 güne kadar sürebilir [G4] |
| Notlar | Türkiye'de ödeme/kayıt sorunları bildiren forum başlıkları var (kart reddi, üyelik beklemede); anekdot [A3] | |

**Ekip önerisi:** Kişisel Apple hesabıyla kişisel adın mağazada satıcı olarak görünmesi ve Play'de 12 test/14 gün şartı sorun; CLAUDE.md "kişisel hesap, şirket hesaplarıyla push yok" ilkesi ve gelir modeli de dikkate alınırsa, **gelir getirecek bir yayın için tüzel kişi (D-U-N-S'li) hesap** teknik olarak daha temiz; ama karar Cenk'te (yayıncı hesabı CLAUDE.md §7 açık sorusu). Hızlı yol: bireysel hesapla başla, 12 test kullanıcısı için topluluk topla.

**Türkiye'ye özgü:** App Store/Play fiyatları yerel para birimiyle; Apple 2020'de Türkiye'de 7,5% dijital hizmet vergisini KDV'ye ek yansıttı (haber, 2020; **güncel oran doğrulanmadı**) [A5]. Google Play'in Türkiye vergi davranışı bulunamadı; Play Console vergi ayarları bakılmalı. Vergi/gelir beyanı muhasebeci konusu: [T] ödeme alan hesapla Türkiye'de vergi yükümlülüğü ayrıca danışılmalı.

## 6. Ön marka taraması

Resmî hukuki tescil kararı **Cenk'te**; bu bir **ön tarama**dır, hukuki görüş değildir.

| Nerede | Sorgu | Sonuç | Link | Tarih |
| --- | --- | --- | --- | --- |
| TÜRKPATENT Marka Araştırma | "OF!İŞ", "Plaza Survivors" | **Sorgulanamadı:** form (Marka Adı: içinde geçen/ile başlayan/eşit, en az 3 karakter) var ama etkileşimli; otomatik okuyucu form sonucu döndüremedi. **Cenk elle bakmalı** (hem "OF!İŞ" hem "OFIS" hem "Plaza Survivors"; sınıf 9 ve 41) | https://www.turkpatent.gov.tr/arastirma-yap | 2026-12-01 |
| App Store (web arama) | "Plaza Survivors" | Aynı adlı uygulama bulunamadı; benzer: Survivor!.io (Habby, 12+), Plague of Z, The Doomsland: Survivors, Survival City | https://apps.apple.com/ng/app/id1528941310 | 2026-12-01 |
| App Store TR (web arama) | "OF!İŞ" / "Of İş" | Aynı adlı oyun bulunamadı; benzer ofis temalı: Office Story, Office Fever (12+), Office Grudge (9+, patrondan kaçış) | https://apps.apple.com/tr/app/id717265204 | 2026-12-01 |
| Google Play (web arama) | "OF!İŞ", "Plaza Survivors", "Office Survivors" | Aynı ad bulunamadı; "OFISI" adlı geliştirici sayfası çıktı (ilişkisi yok varsayımı, **doğrulanmadı**) | https://play.google.com/store/apps/developer?id=OFISI | 2026-12-01 |
| Steam / itch.io / J2ME (rapor) | "Office Survivor(s)" | 3 projede var (Steam'de kalkmış, itch, 2006 J2ME); "Plaza Survivors" tam adıyla yok | rapor §4d [8][15][16] | 2026-12-01 |
| Poncle marka başvurusu (rapor) | VAMPIRE SURVIVORS / Survivaton | Marka başvurusu var; kaçın | https://trademarks.justia.com/owners/poncle-limited-5658516 | 2026-12-01 |

**Sınırlar:** web araması mağazanın canlı arama sonucunu garanti etmez; Play ve App Store içi aramayı Cenk telefondan elle yapmalı (TR depo). "OF!İŞ" ünlem ve İ harfi nedeniyle arama motorlarında bulunması zor; ayırt edicilik zayıf olabilir [T]. "Plaza" yaygın kelime; "Survivors" tür adı, tek başına korunamayabilir ama Poncle'ın başvurusuyla çakışma riski hukukçu teyidi ister.

## 7. Gelir modeli seçenekleri (karar Cenk'te; yol haritası K6)

| Seçenek | Artı | Eksi |
| --- | --- | --- |
| Premium (tek fiyat) | Temiz ton, reklam yok, gizlilik formları basit | Türkiye'de ücretli indirme isteği düşük [T]; keşfedilirlik zor |
| Ücretsiz + tek seferlik kilit açma (tam mesai, personalar) | Düşük sürtünme, ton bozulmaz, reklam SDK'sı yok | Dönüşüm düşük olabilir; IAP kurulumu gerekir |
| Ücretsiz + reklam | Geniş erişim | Ton/deneyim bozulur, veri beyanı ağırlaşır, ofis mizahıyla çelişir; reklamlar "kısa mesai" vaadini böler |

**Ekip önerisi:** ücretsiz indirme + **tek seferlik kilit açma** ("tam mesai" 10 dk ve yeni personalar), reklamsız. Gerekçe: 5 dakikalık kısa run ücretsiz deneme için ideal, ton reklamla bozulmaz, gizlilik beyanı (veri toplamıyor) sade kalır. [T] Fiyat yerel para birimiyle (TRY) belirlenir; rakamı Cenk karar verir.

## 8. Riskler ve önlemler

| Risk | Önlem |
| --- | --- |
| Ad/marka benzerliği (Office Survivor(s), Poncle) | Poncle markaları kullanılmaz; "Vampire/Survivaton" yok; TÜRKPATENT elle sorgu; gerekirse alt başlığı öne çıkar |
| Rakip benzerliği (AI yönetici, IT teması, "mesai bitir") | AI Ajan Bedo ayrımı Narrative'e devredildi; mağaza dili "kişi değil sistem", Türk plazası, 5 dk mesai |
| Gerçek kişi esinli personalar | Yazılı onay mağaza öncesi şart (CLAUDE.md §5); onay yoksa persona adı ve büstü mağaza görselinden çıkar |
| Platform göndermeleri (LinkedIn/WhatsApp tarzı, "in" kartı, yeşil balon) | Hukuki gözden geçirme açık soru; R26 denetimi tamamlanana kadar bu kareler mağaza görseline girmez |
| Kimlik esprisi (Beggar Simulator örneği) | Kök kural; QA mağaza görselinde tarar |
| Mağaza reddi (yaş, gizlilik, veri) | §5 formları gerçek davranışla örtüşecek şekilde doldurulur |
| Play kapalı test gecikmesi (12/14) | Erken başlat; test kullanıcıları topla; tahmini +2 hafta |
| Yetişkin içerik algısı | "Kara mizah" tek başına yaş yükseltmez; anketten sonra metin hizalanır |

## 9. Cenk'in kararları

> **Park edildi (Cenk, 2026-12-01):** bu kararlar şimdilik bekliyor; önce oyun geliştirilecek. Her biri için ekip önerisi ve gerekçe (hesap türü + GVK 20/B istisnası, gelir modeli, marka, persona onayları, gizlilik sayfası): [decision-guide.md](decision-guide.md). Yayına yaklaşınca buradan devam edilir.

1. Başlık/alt başlık seçimi (approvals'taki A/B).
2. TÜRKPATENT "OF!İŞ" sorgusu (ad 2026-12-02'den beri "OF!İŞ: Survivors"): Cenk elle; tescil var/yok kararı.
3. Hesap türü: bireysel mi tüzel kişi mi (Apple satıcı adı; Play 12/14 şartı).
4. Gelir modeli: premium / ücretsiz+kilit açma / reklam (öneri: ücretsiz+kilit açma, reklamsız).
5. Persona yazılı onayları ve platform göndermeleri hukuki gözden geçirme.
6. İngilizce listeleme zamanı ("Turkish office" vurgusu: rapor §5 soru 1).
7. Gizlilik politikası barındırma (öneri: GitHub Pages); kimin adına yayınlanacağı.
8. Kategori ve yaş anketi sonuçlarını onay.

## 10. Devirler

- **Release Engineer:** gizlilik politikası sayfası, TestFlight, Play kapalı test, Data safety/App Privacy formları (oyun gerçek veri toplaması).
- **QA:** mağaza görsellerinde marka/kimlik taraması (R26), oyunda kan/şiddet düzeyinin yaş anketi için teyidi.
- **Artist:** kapsül/ikon (R27), ekran görüntüsü çerçevesi.
- **Narrative:** AI Ajan Bedo'nun rakipten ayrımı; kare üstü yazı revizyonu.
- **Producer:** karar listesini yol haritasına (K6 ve yeni sorular).

## 11. Kaynaklar (2026-12-01'de okundu)

- [A1] Apple, güncellenmiş yaş derecelendirmeleri: https://developer.apple.com/news/?id=ks775ehf · https://developer.apple.com/news/upcoming-requirements?id=07242025a
- [A2] App Store Connect, uygulama gizliliği: https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy
- [A3] Apple Developer Forums, TRY ödeme başlıkları (anekdot): https://developer.apple.com/forums/thread/842153 · https://developer.apple.com/forums/thread/842043 · resmî ücret: https://developer.apple.com/support/fee-waiver/
- [A4] Apple D-U-N-S / kuruluş kaydı: https://developer.apple.com/support/D-U-N-S/ · https://developer.apple.com/help/account/membership/program-enrollment/
- [A5] Türkiye dijital hizmet vergisi (2020 haberi): https://www.teknoblog.com/app-store-turkiye-fiyatlari-dijital-hizmet-vergisi-nedeniyle-artiyor
- [G1] Google Play Data safety: https://support.google.com/googleplay/android-developer/answer/10787469
- [G2] Yeni kişisel hesap test şartı: https://support.google.com/googleplay/android-developer/answer/14151465
- [G3] Play içerik derecelendirme: https://support.google.com/googleplay/answer/6209544 · https://support.google.com/googleplay/android-developer/answer/9859655
- [G4] Play Console kayıt/ücret, Android geliştirici doğrulaması: https://support.google.com/googleplay/android-developer/answer/6112435 · https://developer.android.com/developer-verification/guides/early-access
- Rakip haritası: `docs/design/research/2026-12-01-office-humor-landscape.md`

## Yeni soluk: pazarlama, PR ve hook'lar

Cenk talebi (2026-12-01): tutan formüllerden ve oyunlardan yeni hook'lar. Örnek metinler bu belgede **yok**; `docs/production/approvals/2026-12-01-hook-copy-tr.md` (gitignore'da, Cenk onayında). Bu bölümde yalnız kavram.

### Tutan formüller ve neden tuttukları

| Örnek | Ne işe yaradı | Dersimiz | Kaynak |
| --- | --- | --- | --- |
| Vampire Survivors | Düşük giriş fiyatı (3 USD ile çıktı, sonra 5 USD) + oyunu yayına kolayca ekleyebilen sade döngü; yaratıcı kendisi başarıyı "şanslı" buluyor, planlı bir kampanya anlatmıyor | Fiyat sürtünmesini sıfırlamak; tek başına yetmez (kopya dalgası) | https://howtomarketagame.com/2022/01/31/vampire-survivors-success-an-opportunity-in-the-steam-marketplace/ · https://www.superjumpmagazine.com/vampire-survivors-a-study-of-an-indie-phenomenon/ · https://gamesradar.com/games/roguelike/vampire-survivors-creator-admits-his-success-was-lucky-amid-a-wave-of-cheap-mobile-knock-offs-for-everyone-else-they-have-to-stand-out-among-the-hundreds |
| Balatro | Yayıncı ekip tanıtım filmi yerine "oynayan insanı göstermeyi" seçti; demo, küçük yayıncılardan başlayan sıralı büyüme, topluluk. Arayüz ağırlıklı görsel pazarlamayı zorlaştırdı | Oyunu oynanış üzerinden göstermek; demo/ücretsiz deneme; küçükten başla. (Gif/kısa video biçimine dair kaynak bulamadım; çıkarım [T]) | https://jikguard.com/news/how-balatro-publisher-playstack-delivered-a-marketing-masterclass · https://www.gamesradar.com/games/roguelike/balatro-was-a-pain-in-the-ass-to-market-but-it-started-getting-better-once-players-started-cracking-open-the-demo-so-they-could-play-forever |
| Megabonk | Yayına uygun kaotik, tekrar oynatan döngü; yayıncı ve önceden kurulmuş topluluk; geliştirici paylaşımlarından bir "spagetti" şakası meme'e dönüştü (tek kaynak). Giriş fiyatı 10 euro altı | Topluluk dili ve geliştirici sesi kendiliğinden şakalaşır; ancak hangi TikTok/Shorts klibinin yaydığını doğrulayamadım | https://respawn.outlookindia.com/amp/story/gaming/gaming-news/creativity-over-cost-how-viral-indies-of-2025-succeeded · https://www.dlcompare.com/gaming-news/megabonk-the-indie-sensation-bonking-its-way-to-record-breaking-numbers-63475 · https://finalboss.io/under-eur10-megabonk-is-steams-new-viral-hit |
| Lethal Company | Yakınlık sesli sohbeti ve arkadaşla paylaşılan korku anları; "yayına uygunluk" (çığlık, kaos) tanıtımı kendi yaptı | Paylaşılan ortak an: bizde çok oyunculu yok, ama "tek ekranda gülünecek an" tasarlanabilir | https://pcgamer.com/lethal-company-is-a-viral-hit-in-no-small-part-thanks-to-all-the-intense-shouting · https://primagames.com/featured/how-did-lethal-company-become-so-popular |
| Papers, Please | Tanıtım tonu = oyun tonu: kuru, rahatsız edici bürokrasi; geliştirici "pazarlama yapmayan" biri olarak anlatılıyor, mobil duyuru tek paylaşımla yapılmış; sonradan kısa film teaser'ı | Tonu pazarlamada da korumak (kuru, abartısız) | https://kotaku.com/lucas-pope-the-developer-behind-papers-please-says-h-1829065347 · https://www.pcgamer.com/the-papers-please-short-film-teaser-is-here |
| Türkiye kanalları | İnternet kullanım oranı %92,3 (TÜİK 2026); Instagram ve YouTube en geniş kitle (haber özetinde sırasıyla 62,3 ve ~58 milyon kullanıcı); Türkiye X kullanım oranında dünya üçüncüsü (%56,3, haber); TikTok sayısı blog kaynaklı ve tutarsız (12 milyon), Ekşi Sözlük ve Reels/Shorts için sayı **bulunamadı** | Kısa dikey video + X/Ekşi'de söz; sayılar kesin kabul edilmez, kampanya başlamadan resmî veriyle doğrulanır | https://www.milliyet.com.tr/teknoloji/turkiye-internette-gunde-7-saatten-fazla-zaman-geciriyor-en-buyuk-amac-bilgi-edinmek-7530277 · https://gazeteoksijen.com/turkiye/internet-kullaniminda-zirvede-ama-hizda-dipte-277587 · https://halktv.com.tr/turkiye/turkiyede-neredeyse-kullanmayan-kalmadi-milyonlarca-kez-indirildi-1046989h |

Ortak çıkarım: (1) giriş sürtünmesi düşük (ücretsiz/ucuz); (2) oyun tek bakışta anlaşılır ve kliplenebilir; (3) ton pazarlamada da korunur; (4) topluluk içinden gelen şaka dili. Hiçbiri tek başına garanti değil; Vampire Survivors yaratıcısı bile başarıyı şansa bağlıyor.

### Hook listesi (12)

Ölçüm: mağaza analitiği (ürün sayfası görüntüleme/indirme dönüşümü), kısa video izlenme/paylaşım/kaydetme, oyun içi paylaşım olayı (yalnız onaylı, veri toplamayan biçimde; §5 gizlilik beyanıyla çelişmemeli). Hedef rakam koymadım; ilk ay taban çizgisidir.

| # | Hook (tek cümle) | Format | Neden yayılır | Maliyet | Ölçüm |
| --- | --- | --- | --- | --- | --- |
| H1 | **Mesai sonu tutanağı:** run bitince resmî tutanak görünümlü, paylaşılabilir özet kartı | oyun içi paylaşım | Herkes kendi gününü tanır; kısa, kuru, ekran görüntüsü olarak yapışır | M (Engineer + Artist; ürün kararı §4 altında) | paylaşım düğmesi basma/oturum |
| H2 | **Fesih Bildirimi kartı:** ölünce resmî dilde, soğukkanlı paylaşılabilir kart | oyun içi paylaşım | Kaybetmeyi şakaya çevirir; paylaşırken utanç yok | M | paylaşım/ölüm |
| H3 | **"Hangi plaza tipisin" testi:** 5 soru, sonuç = bir persona | gönderi / mini web sayfası | Sonuç kimlik gibi paylaşılır; personaya götürür, oyunu indirtir | M | test tamamlama, indirme yönlendirmesi |
| H4 | **Pazartesi 09:00 serisi:** her Pazartesi tek cümlelik ofis tespiti + oyun karesi | kısa video / gönderi | Pazartesi ortak dert; haftalık alışkanlık | S | seri izlenme trendi |
| H5 | **Maaş günü:** ayın 15'i ve son iş günü (örnek metin approvals'ta) | gönderi | Herkesin yaşadığı gün; zamanlama kendiliğinden paylaştırır | S | gönderi paylaşım |
| H6 | **Yılbaşı mesaisi:** 31 Aralık'ta oyun içi "boş ofis" etkinliği + gönderi | kısa video + oyun içi etkinlik (ürün kararı) | Mevsimsel; yılsonu ofis hali yaygın mizah | M (etkinlik varsa L) | etkinlik katılımı |
| H7 | **5 dakikalık mola meydan okuması:** çay molası çerçevesi (örnek metin approvals'ta); 5 dk içinde bir run, ekran kaydı | kısa video / meydan okuma | Kısa süre = bitirilebilir, tekrarlanabilir şablon | S | meydan okuma etiketi kullanımı |
| H8 | **Beyaz yaka toplulukları:** onayla, topluluğun dilini bozmayan özgün içerik paketi | iş birliği gönderisi | Kitle zaten ofis mizahı arıyor; güvenilir ses | M (rıza ve zaman) | iş birliğinden gelen indirme |
| H9 | **Tek cümle oynanış gifleri:** bir kare, bir vaat (örnek metin approvals'ta) | kısa video / gif | Oyun bir bakışta anlaşılır (Balatro dersi, çıkarım) | S | izlenme/kaydetme |
| H10 | **Persona replik klipleri:** Narrative onaylı QUIP satırı + oynanış, altyazılı (sessiz izlenir) | kısa video | Karakter sesi kolay alıntılanır | S | paylaşım, yorumda alıntı |
| H11 | **İlk mağaza karesi "09:00 → 18:00":** mağazada ilk gören vaadi anlar | mağaza görseli | Dönüşüm; R24 | S | ürün sayfası dönüşümü (A/B) |
| H12 | **Günün mesaisi (herkese aynı tohum):** her gün aynı mesai, skor karşılaştırma | oyun içi (ürün kararı) | Arkadaşla "ben şu kadar dayandım" konuşması; geri dönüş nedeni | L | günlük aktif oyuncu (varsa) |

### PR planı (Türkiye)

Gerçek kişi hedeflenmez, isim listesi tutulmaz; yalnız kanal türü ve profil tipi.

| Kanal türü | Profil tipi (örnek, kişi değil) | Ne verilir | Not |
| --- | --- | --- | --- |
| Türk oyun basını ve oyun haber siteleri (genel basın) | Mobil/indie bölümü editörleri | Basın kiti, erken sürüm, geliştirici röportajı | Lansmandan 1–2 hafta önce, embargo tarihiyle |
| Mizah/ofis kültürü yazan siteler ve "beyaz yaka" yayınları | Ofis mizahı yazarları | Persona dosyası, tek paragraf konum | Ton uyumu birincil; "kimliğe değil sisteme" notuyla |
| Oyun YouTube/TikTok içerik üreticileri | Mobil oyun, indie keşif, kısa video ofis mizahı üreticileri | Erken sürüm anahtarı (TestFlight/Play kapalı test), kısa yönerge | Rıza ve şeffaf "ürün gönderildi" notu; sipariş edilmiş görüş yok |
| Topluluk sayfaları (ofis dertleri, meme) | Anonim topluluk yöneticileri | Özgün içerik paketi | Önce iletişim, sonra onayla; içeriği onlar şekillendirir |
| Sözlük/forum (ör. Ekşi) ve X | Konu başlığı açan organik kullanıcılar | Yok; yalnız resmî hesapla duyuru | Reklam gibi görünen paylaşım yok; organik bırak |

**Basın kiti içeriği:** tek sayfa özet (konum cümlesi, 3 vaat), geliştirici notu, logo/ikon, 6–8 ekran görüntüsü + 30 sn video + 5 sn döngü gif, 4 persona kartı, mağaza bağlantıları, iletişim, "ne değiliz" notu (gerçek kişi/marka yok, kimlik esprisi yok). Onaylı persona adı yoksa kit'e o persona girmez (§8).

**Lansman sırası:** (1) hukuk/marka/persona onayları (§6, §8); (2) gizlilik sayfası + mağaza formları (§5); (3) TestFlight + Play kapalı test (12/14 gün, §5) ile erken geri bildirim; (4) mağaza sayfası canlı, ilk karede 5 dakikalık mesai; (5) basın kiti ve içerik üreticilerine erken sürüm (lansmandan 1–2 hafta önce) [T]; (6) lansman günü: video + H4/H5 gönderisi; (7) ilk iki hafta: H7 meydan okuması, H9/H10 klipleri; (8) ay sonu: ilk ölçüm ve gelir modeli revizyonu.

### Oyun içine gelebilecek hook'lar: Cenk onayı + yol haritası işi

Ürün kararıdır; Marketing yalnız öneri verir, kod/UX/metin ilgili rollerde.

| İş | Ne | Sahip (öneri) | Not |
| --- | --- | --- | --- |
| Paylaşılabilir tutanak ve Fesih Bildirimi (H1, H2) | Run sonu ekranında "paylaş" kartı | engineer, ux-designer, narrative-designer, artist | Gizlilik: yerel görüntü paylaşımı, veri toplamaz |
| Günün mesaisi (H12) | Günlük ortak tohum | game-designer, engineer | Sunucu gerektirirse veri formları değişir |
| Arkadaş daveti / referans | Davet bağlantısı + ödül | game-designer | Hesap/veri gerektirir, §5 beyanını ağırlaştırır; ilk sürümde önerilmez |
| Yılbaşı etkinliği (H6) | Takvimli oyun içi etkinlik | game-designer, narrative-designer | İçerik planına |

Roadmap'e işlenecek: Producer yeni satırları (R28–R31 gibi) açar; K6 (gelir modeli) kararı bunların kapsamını etkiler.

### Yeni soluk: Cenk'in ek kararları

1. İlk 12 hook'tan hangileri (öneri: H1, H2, H4, H7, H9, H11 başlangıç; hepsi S–M).
2. Oyun içi paylaşım/günlük tohum/arkadaş daveti için yol haritası açılsın mı.
3. İçerik üreticileri ve topluluk sayfalarıyla iletişim kimin adına yürüyecek.
