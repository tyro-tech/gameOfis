# OF!İŞ: Revizyon Tasarım Dokümanı v1

> Tarih: 2026-11-30 · Kapsam: `game/` (üretim, 10 persona açık, commit `405fe50`)
> Kaynak: baştan sona playtest. Üç bağımsız denetim + kendi incelemem:
> **(1) İçerik ve hikâye**: bütün JSON metinleri script ile sayıldı.
> **(2) Arayüz/UX**: iPhone 15 Pro (393×852) ve SE (375×667) boyutlarında ~60 ekran görüntüsü.
> **(3) Oynanış ölçümü**: 840 bot run'ı ve WebKit performans ölçümü.
> Hepsi sessiz yapıldı (`?test&silent`, `--mute-audio`, `of_mute=1`).

Bu doküman "ne bozuk, ne eksik, neyi büyütürsek oyun iyileşir" sorusuna cevap verir. Her madde şu yapıda: **kanıt → öneri → öncelik**. Öncelikler:

- **P0** oyunu bozuyor ya da mağazayı engelliyor.
- **P1** deneyimi belirgin iyileştirir.
- **P2** cila / büyüme.

Sonda fazlara bölünmüş bir yol haritası var.

---

## 0. Yönetici özeti

Oyunun çekirdeği sağlam:
- 10 karakter oynanabilir.
- Geç oyunda ~220 düşmanla WebKit'te 60 fps (p95 18 ms). 840 run'da konsol hatası sıfır.
- Ton ve dünya tutarlı.
- Boss girişleri, terfi kartlarının renk sistemi ve Sicil dosyası güçlü.

En büyük beş sorun:

1. **Son Dakika Müdürü kilidi (P0).** Run'ların %12,5'i 17:55'te kilitleniyor. Kazanılan bir "5 dk" mesai gerçekte medyan 5:42, en uzun 9:32 sürüyor. Boss'un çağırdığı düşmanlar 220'lik tavanı deliyor (976'ya kadar).
2. **Rakamlar okunmuyor (P0).** Pixel fontta 5 "S", C "O" gibi okunuyor: "IOE LATTE", "07:0S", "₺S20". Bu sorun saati, primi ve sayaçları, yani bütün sayıları etkiliyor.
3. **Evrimlere ulaşılamıyor (P1).** Rastgele kart seçen oyuncu kısa mesaide evrimi %1,5 ihtimalle görüyor. Oyunun en tatmin edici anı neredeyse hiç yaşanmıyor.
4. **Yeni 6 karakter içerik olarak yarım (P1).** Geçmişe dönük replikleri (callback) ve karaktere özel akşam twist'leri sıfır. 15 olayın 6'sında susuyorlar. Esprili cevap (REPLY) her durum için 1–2 satırda kalıyor.
5. **Hafta ve hikâye düz (P1).** Her gün aynı olaylar ve aynı 5 boss geliyor. Bir final yok. Bedo'nun tanıtım sahnesi her gün "ilk kez" gibi oynuyor.

---

## 1. Sınıflandırma

Örnek kategoriler oyunun katmanlarına göre şöyle yeniden düzenlendi:

| # | Kategori | Kapsar |
|---|---|---|
| A | **Oynanış ve denge** | Tempo, XP eğrisi, boss tehdidi, kilitlenmeler, zorluk eğrisi |
| B | **Build ve tekrar oynanabilirlik** | Silah/pasif/evrim çeşitliliği, kart ekonomisi, run'lar arası fark |
| C | **İlerleme ve meta** | Prim ekonomisi, dükkân, karakter kilitleri, Sicil, hafta yapısı |
| D | **Karakterler (personalar)** | Persona dengesi, kimlik, mekanik özgünlük |
| E | **Düşmanlar ve boss'lar** | Rol çeşitliliği, boss tehdidi, telegraph, tekrar eden boss'lar |
| F | **Hikâye ve anlatı yapısı** | Prolog, gün/hafta yayı, final, Murat yayı, karakter girişleri |
| G | **Yaratıcı içerik ve replikler** | QUIP/REPLY/SAY/callback havuzları, tekrarlar, ses kitabı |
| H | **Arayüz ve UX** | HUD, menüler, dokunma alanları, okunurluk, onboarding |
| I | **Görsel ve sanat** | Font, ikonlar, sprite/portre, efektler, ara sahne çizimleri |
| J | **Ses** | Müzik, efekt, karakter sesleri |
| K | **Teknik ve performans** | FPS, bellek, kayıt, test aracı |
| L | **Erişilebilirlik ve yerelleştirme** | Yazı boyutu, renk körlüğü, ekran sarsıntısı, dil |
| M | **Uyum ve mağaza hazırlığı** | Marka adları, hassas içerik, onaylar, mağaza varlıkları |

---

## A. Oynanış ve denge

### A1. Son Dakika Müdürü kilidi: **P0**
- **Kanıt:** 200 kısa mesai run'ının %12,5'i 17:55'te 300 sn içinde bitmedi: Mahmut 9/20, Hüseyin 8/20, Hale 6/20. m55, 5 sn'de bir toplantı daveti çağırıyor ve bu davetler otomatik hedeflemeyi emiyor. Faks'ın 34 px menzili boss'a yetişmiyor.
- **Kanıt:** Boss çağrıları (`bosses.ts:115`) `GameScene.ts:1126`'daki 220 tavanını kontrol etmiyor. Düşman sayısı 976'ya, tam mesaide 1322'ye çıkıyor.
- **Öneri:**
  - (a) m55'e süre sınırı: 35 gerçek saniye sonra "Toplantıya girdi" balonuyla sahneden çıksın. Gün kazanılır, boss karnesine "kaçtı" yazılır.
  - (b) Tavanı tek bir `spawn()` noktasına taşı; boss çağrıları da dahil, en çok ~260.
  - (c) Hedeflemede boss önceliği zaten var. Menzil dışındaki boss için davet hedeflerini "ikincil" say.
- **Ölçüt:** Takılı run %0. Kısa mesainin p90 süresi ≤ 6 dk.

### A2. Mesai süresi vaadi tutmuyor: **P1**
- **Kanıt:** "5 dk" mesai medyan 342 sn, p90 411 sn. m55'in saati durdurması ve GM fazla mesaisi mesaiye medyan 58 sn ekliyor.
- **Öneri:** A1 bunun çoğunu çözer. Kalan saat durdurma toplam 30 sn'yi geçmesin. Başlıktaki "Kısa · 5 dk" etiketi "≈6 dk" olsun.

### A3. Terfi temposu öğleden sonra çöküyor: **P1**
- **Kanıt:** İlk 30 sn'de 2,5 terfi, 3. dakikadan sonra 30 sn'de ~0,5 terfi. Medyan terfi aralığı 18 sn, en uzunu 100 sn.
- **Öneri:** `xpNeed` üssünü 2,25'ten 2,0'a indir ya da 14:00 sonrası ticket değerini ×1,3 yap. Hedef: oyun boyunca ~20–25 sn'de bir terfi.

### A4. Tehdidin tamamı tek kaynaktan geliyor: **P1**
- **Kanıt:** Alınan hasarın %34–40'ı Performans Müdürü'nün (can) 22 hasarlık bandından. Kuyruk, Bedo, GM ve m55 bota medyan 0 hasar veriyor. K=2.5'taki ölümlerin 13'ü can, 10'u zombie, 5'i GM.
- **Öneri:**
  - Bandı 22'den ~16'ya indir ve uyarısını belirginleştir.
  - Diğer boss'lara birer gerçek saldırı ekle: Kuyruk sıra dalgası, Bedo "otomatik yanıt" mermi yelpazesi, GM'nin zaten var olan atılmasına ikinci faz.
  - Hedef: her boss toplam hasarın %10–20'sini versin.

### A5. Hafta zorluğu ölüm değil süre getiriyor: **P2**
- **Kanıt:** H1 → H3'te kazanç %86 → %71, kayıp %2 → %6, takılı run %12 → %23. Zorluk "uzayan boss" olarak geliyor.
- **Öneri:** `weekScale`'de boss canı yerine temas hasarını (+%10/hafta) ve doğma hızını ölçekle.

### A6. Denge aracı kilitlenmeyi görmüyor: **P1 (araç)**
- **Kanıt:** `balance.mjs` `t<890`'da durup "kazandı" sayıyor.
- **Öneri:** `G.over`'a kadar koşsun, takılma ve mesai süresini raporlasın. Bu denetimdeki `sim.mjs` repoya `tools/` altında alınabilir.

---

## B. Build ve tekrar oynanabilirlik

### B1. Evrimlere ulaşılamıyor: **P0/P1**
- **Kanıt:** Rastgele seçimde 200 kısa mesaide yalnız 3 evrim (%1,5). Silahların yalnız %3'ü sv5'e çıkıyor. Evrime giden kartları bilerek seçen bot %30 run'da evrim görüyor (medyan 14:23) ve kazanç %88'e çıkıyor.
- **Öneri:**
  - (a) Kısa mesaide evrim şartı **sv4 + pasif** olsun.
  - (b) Evrim için gereken pasif, silah sv3 olunca teklif havuzunda 2 kat ağırlık alsın.
  - (c) Kartta "⤴ Evrime 1 adım" etiketi olsun.
  - (d) Molada evrim yolunu gösteren mini ağaç (bkz. H6).

### B2. Karaktere özel kart havuzu boğuyor: **P1**
- **Kanıt:** Seçimlerin %31'i karaktere özel kart (her terfide garanti slot), iyileştirme kartlarının payı %0. Genel silahlar teklif edilince ~%30 seçiliyor.
- **Öneri:** Garanti slot 2 terfide bire insin. Boşalan slot genel silah, pasif ya da evrim parçasına gitsin.

### B3. Run'lar birbirine benziyor: **P2**
- **Kanıt:** Aynı olay sırası, aynı 5 boss, sabah etkisi oyunda görünmüyor (bkz. H8).
- **Öneri:**
  - **Günün gündemi:** her gün 15 olaydan 9–10'u karışık sırayla, boss'lardan biri gün tipine göre değişsin (Pzt Kuyruk, Çar Bedo, Cuma GM).
  - **Mesai lanetleri:** isteğe bağlı zorluk kartları ("Kamera açık: +%20 hız düşmana, +%30 prim").
  - **Haftalık görev:** "Bu hafta 3 evrim gör", ödülü kozmetik ya da prim.

---

## C. İlerleme ve meta

### C1. Kilit koşulları kaybetmeyi ödüllendiriyor: **P1**
- **Kanıt:**
  - Mahmut (1 fesih) iyi oyuncu için ~50 mesai, Hale (3 fesih) ~150 mesai sürüyor. Bu pratikte ulaşılamaz.
  - Nuri (₺250 prim) için ortalama oyuncunun kısa mesaide şansı %0.
  - Mehmet (1.500 etkisiz) fiilen tam mesai istiyor ama ipucu bunu söylemiyor.
- **Öneri:**
  - Mahmut: "1 fesih **ya da** 3 mesai".
  - Hale: "3 fesih **ya da** 6 mesai".
  - Nuri: ₺200, ipucuna "Cuma ya da tam mesai" eklenir.
  - Mehmet: ipucuna "tam mesaide" eklenir.
  - Kilit ilerlemesi başlıktaki kartta da çubukla gösterilsin (Sicil'deki gibi).

### C2. Prim ekonomisi uzun ama boş: **P2**
- **Kanıt:**
  - Dükkânın tamamı 7.245 ₺ ≈ 100 kısa mesai ≈ 9–10 saat.
  - Ortalama oyuncu mesai başına ~70 ₺ kazanıyor.
  - Serkan diğerlerinin 2 katı prim kazanıyor (193'e karşı 80).
- **Öneri:**
  - Serkan'ın Fatura Kes ayrıcalığını kıs.
  - Dükkâna kozmetik/oyun içi hikâye kalemleri ekle: masa süsü, Murat'a çay ısmarla. Bunlar prime anlam katar.
  - Tam mesai dakika başına %27 daha verimli. Bu iyi, ama oyuncuya söylenmeli.

### C3. Hafta sonu dükkânı Özlük ekranının kopyası: **P2**
- **Öneri:** Hafta sonuna 1 dakikalık özel içerik koy: Cumartesi "WhatsApp'ta iş" mini olayı, Pazar akşamı kaygısı ara sahnesi. Dükkân aynı kalabilir.

---

## D. Karakterler

### D1. Persona güç farkı: **P1**
- **Kanıt (K=1, kazanç / medyan seviye):** Pınar, Erhan ve Nuri 20/20, Serkan 19/20 ve **seviye 17**. Mahmut 11/20, Hüseyin 12/20, Hale 14/20.
- **Öneri:**
  - Mahmut: Faks menzili 34 → ~48 px, boss'a +%20.
  - Hüseyin: Gruba Yaz hasarı +%20.
  - Hale: Sessize Al boss'a da tam vursun.
  - Serkan ve Mehmet: XP/kill avantajı hafiflesin.
  - Hedef: herkes K=1'de %85–95 kazanç.

### D2. Kimlik çakışmaları: **P1**
- **Nuri ↔ Serkan:** ikisi de fatura kesen danışman ve aynı satırları paylaşıyorlar ("Toplantı mı? Faturalı", "Dayın kim?"). Nuri'de fatura/saat/ücret 26 satırda geçiyor.
  - **Öneri:** Nuri = "çekicilik ekonomisi" (iltifat, kahve, hediye, sosyal sermaye). Fatura/saat dili Serkan'da kalsın, Nuri'nin "Saatlik Ücret"i "Hayran Bütçesi"ne dönüşsün.
- **Erhan tek notalı:** 71 satırının ~32'si hava esprisi.
  - **Öneri:** Hava mekanikte kalsın, repliklerin yarısı onun yazılımcı/ops yanına geçsin ("Testler geçti. Şüpheliyim.").
- **Mehmet:** gözlük + kopyalar + "Merkez" + 6 kez "Kaçınılmaz" belirgin bir film göndermesi gibi okunuyor.
  - **Öneri:** "İç denetim ajanı" kimliğine çek: kopyalar = "Fotokopi", Merkez = "Denetim Kurulu". "Kaçınılmaz" kaldırılsın.

### D3. Kahraman kalabalıkta kayboluyor: **P1**
- **Kanıt:** Boss dövüşü montajında ayak halkası yetmiyor.
- **Öneri:** Kahramana 1 px açık dış çizgi (persona rengi) ve 30+ düşman varken üstünde küçük bir ok.

---

## E. Düşmanlar ve boss'lar

### E1. Boss'lar her gün aynı: **P1**
- **Öneri:** Gün tipine göre boss rotası olsun (B3). Hafta 2+'da boss'lara "yeniden yapılanma" varyantları eklensin: aynı sprite, ek saldırı, yeni replik.

### E2. Boss tehdidi ve okunurluğu: **P1**
- A4'teki saldırı eklemeleri.
- Bedo en az yenilen boss (%44). Ölüm süresi kısa, demek ki ona ulaşılamıyor. Bedo'ya ulaşmayı kolaylaştır: kaçmasını yavaşlat ya da HP'yi 540'tan 480'e indir.
- GM'nin "Cuma 17:30" repliği Perşembe günü de çıkıyor; gün koşulu eklenmeli.

### E3. Düşman sesleri ince: **P2**
- **Kanıt:** SAY: zombie, wa, mail, cal 8'er satır. torpilli, fikir, hediye, m55, bedo, gm, hamam, fitne, kene ve 6 z_* rolü 4'te kalıyor.
- **Öneri:** Sık görülen düşmanlara 10–12 satır, diğerlerine 6. Hafta 2+'da yeni satırlar açılsın.

---

## F. Hikâye ve anlatı yapısı

### F1. Final yok: **P1** · ✅ 2026-12-01 (3 haftalık yay + İstifa/Kal)
- GDD'de planlı, `game/`'de yok: İstifa (gerçek son), Patronun Oğlu gizli finali, Bedo Terfi Aldı, Turnike Bırakmıyor, Son Dakika Toplantısı ve Arife twist'leri, persona kapanışları.
- **Öneri (3 hafta yayı):**
  - **Hafta 1, "Yeni dijital çalışan":** Bedo tanışma. Murat ipuçlarına başlar.
  - **Hafta 2, "Yeniden yapılanma":** Bedo ekip yöneticisi olur, boss'lar varyantlanır. Murat: "Çay ocağını kapatacaklarmış abim."
  - **Hafta 3, "Kapanış":** Cuma akşamı final seçimi: **İstifa** (persona kapanışı ara sahnesi) / **Devam** (sonsuz mod, hafta 4+). İlk finali gören oyuncuya Murat Bey açılır.

### F2. Her gün "ilk kez" sahneleri: **P1** · ✅ 2026-12-01
- **Kanıt:** "Yeni dijital çalışanımız Bedo" ve Performans Dönemi sahneleri her gün yeniden oynuyor.
- **Öneri:** `seen` bayrağı tut. İkinci ve sonraki karşılaşmalarda kısa sürüm göster ("Bedo dün gece 412 rapor yazdı. Kimse okumadı. O da.").

### F3. Murat Bey'in hikâyesi ilerlemiyor: **P1** · ✅ 2026-12-01
- **Kanıt:** Murat'ın konuşmaları `day % 4` ile 4 günde bir tekrar ediyor. evening.json'daki "Yarın yine gel abim" paneli ve office, cay, escal, metro panelleri hiç kullanılmıyor.
- **Öneri:** Kullanılmayan akşam panellerini akşam dönüşüne geri bağla. Murat'ın sohbetleri hafta/gün indeksine bağlansın ve F1'deki yayı taşısın.

### F4. Yeni karakterlerin hikâyede girişi yok: **P2**
- **Öneri:**
  - Açılınca "İK ONAYLADI" damgasından sonra 2 panelli "aramıza katıldı" maili gelsin.
  - Personalar birbirinin run'ında kısa NPC kamesiyle görünsün: Serkan–Hüseyin geçmişi, Mahmut–İbo kıdem çekişmesi.

### F5. Küçük tutarsızlıklar: **P2**
- Fesih metni "başka bir plazada" diyor ama oyun aynı ofiste devam ediyor.
- Prolog meta satırı "05:40 · EV, BEYLİKDÜZÜ" herkes için aynı. Nuri'nin metni 07:40, Timur'unki 05:00. Persona başına saat ve semt gerekiyor.
- İlk gün herkes metrobüse biniyor. Pınar, Mahmut ve İbo'nun günlük aracı farklı ve bunun bahanesi yok.
- Trafik faktörü "{ARAC} kırk dakikada iki durak gitti" araba için anlamsız.
- "Uyku" twist'i: şirket servisinin dönüş seferi olmaz.
- Kahraman girişinde "PAZARTESİ · 09:00" yazıyor, ardından 05:40 prolog geliyor.

---

## G. Yaratıcı içerik ve replikler

### G1. Yeni 6 personanın içerik açığı: **P1** · ✅ 2026-12-01 (731 replik + 18 twist)

| | İlk 4 | Yeni 6 (her biri) | Hedef |
|---|---|---|---|
| QUIP temel (lvl/hurt/low/idle/streak) | 4–6 | **2–3** | 5–8 |
| boss/cay/evo/bossdown/crowd | 2–5 | **2–3** | 4–6 |
| ev_* olay quip'i (15 olay) | 15 | **9** | 15 |
| REPLY tip başına (20 tip) | çoğu ≥3 | **1–2** | ≥3 |
| callback | 16–19 | **0** | 15 |
| Akşam twist'i | 3 | **0** | 3 |

- Arabayla gelenler (Hüseyin, Mehmet, Timur, Nuri) pratikte yalnız 2–3 genel twist görüyor.
- **Öneri:** `/gameOffice-satir` ile önce sana gelsin. Sıra: twist → callback → eksik ev_* → REPLY.
- `meta.test.ts` "en az 3 özel twist" testi 10 personaya genişlesin.
- **Örnek satırlar (onaya):**
  - Hale/wa callback: "Bir bildirim az. Hayat güzel."
  - Timur/dakika: "Dakikan bitti. Ders başladı."
  - Hale twist: "İK'dan bağlılık anketi: 40 soru. Hepsine 3 verdin." q: "Ortalama, saklanmanın en güvenli yeridir."
  - Nuri twist: "Muhasebe faturanı inceledi. Mesai 9 saat, fatura 31 saat." (D2 sonrası Nuri'ye uyarlanmalı)
  - Erhan twist: "Cuma deploy'u yapıldı. Sen yoktun. Geri alan da olmadı."

### G2. Uzunluk kuralı ihlalleri: **P1**
- Balonlarda 51 satır 42 karakteri aşıyor (Pınar 15, Mahmut 17, İbo 14, Serkan 5). En uzunu "Bir yanıtla bütün şirket karıştı. Eskiden bunun için savaş gerekirdi." (69).
- Ara sahne panellerinde 31 satır 90 karakteri aşıyor (mid/can 170, mid/gm tFri 165, mid/bedo 153, kuyruk ×10).
- **Öneri:** Kurulum gövdede kalsın, vuruş `q`'ya geçsin (espri kurulumunu kesme kuralı). CI'ya uzunluk testi eklensin.

### G3. Tekrarlar: **P2**
- Aynı personada QUIP = REPLY:
  - Mehmet: "Grup izleniyor.", "Bu toplantı hiç olmadı.", "Biz de bir tür botuz."
  - Nuri: "Müdürüm, saatim 4.000."
  - İbo: "Bir dakika = bir sprint."
  - Timur: "Cevap vermemek sanattır."
- Personalar arası: "Değerlendirme mi? Ben yaparım." hem Hüseyin hem Mehmet'te.
- Yeni 6'nın hamam/fitne/kene/m55 cevapları aynı kalıptan çıkmış.
- **Öneri:** Satır benzersizliği testi (persona içi ve persona arası tam eşleşme).

### G4. Ses kitabı eksik: **P2**
- `gameOffice-replik` skill'indeki ses kitabında yeni 6 personanın tanımı yok. Eklenmezse yeni satırlar tutarsız çıkar.

---

## H. Arayüz ve UX

### H1. Font okunurluğu: **P0**
![HUD](revizyon-v1/zoom_hud.png)
- "ICE LATTE" → "IOE LATTE". Saat ve sayılarda 5 → S ("07:0S", "₺S20", "+₺S9", prologda "0S:40").
- Pixel font 15/17/19/38 px gibi kendi ızgarasına oturmayan boyutlarda kullanılıyor.
- **Öneri:**
  - Sayılar için Rubik'in sabit genişlikli rakamları (`font-variant-numeric: tabular-nums`) ya da 5'i ayırt edilen ayrı bir pixel rakam seti (pixelkit ile 5×7).
  - Pixelify yalnız 16/24/32 px'te kullanılsın.
  - Lakap satırı (karışık harfler) Rubik 800'e geçsin.

### H2. Dokunma alanları 44 px'in altında: **P1**

| Öğe | Şu an |
|---|---|
| Duraklat | 38×34 |
| Kısa/Tam | 178×30 |
| Özlük / Sicil / Ayarlar | 115×40 |
| Fiyat düğmeleri | 78×34 |
| "Yolu geç" | 83×27 |
| Moladaki ses/titreşim satırı | 215×15 |

- **Öneri:** Hepsi ≥44 px yükseklik. Fiyat düğmesi tüm satır olsun.

### H3. Katmanlar ve saydamlık: **P1**
![Boss girişi](revizyon-v1/pro_24_boss_intro_b_pinar.png)
- HUD şeridi yarı saydam, zombiler ad ve saatin arkasından görünüyor.
- Akşam sahnesinin zemini saydam, oyundaki balon başlığın arkasında hayalet gibi duruyor.
- Boss girişinde başlık HUD'un üstüne, "Dokun · mesaiye dön" bildirim kartının üstüne biniyor.
- "SON DAKİKA MÜDÜRÜ" 408 px genişliğinde, 393 px ekrana sığmıyor.
- **Öneri:**
  - HUD zemini ≥%92 opak; dünya HUD'un altından başlasın.
  - Ara sahne zemini ≥%96 opak.
  - Boss girişinde HUD gizlensin.
  - Boss adları ekran genişliğine göre küçülsün (`fit()` zaten var).

### H4. Başlık ekranı küçük telefonda sıkışık: **P1**
![SE başlık](revizyon-v1/se_01_title_fresh.png)
- SE'de kapak resmi alanın %35'ini kaplıyor, listede 1,7 kart görünüyor.
- Kaydırma alanının kenarı yazıyı yarım harften kesiyor, solma yok.
- Kilitli kartta damga siluetin ayaklarına biniyor (9 px).
- **Öneri:** SE'de kapak %25'e insin, kaydırma kenarlarına 12 px solma eklensin, kilit ilerleme çubuğu karta girsin (C1).

### H5. Sistemler anlatılmıyor: **P1**
![Terfi kartları](revizyon-v1/pro_22_levelup_perk_pinar.png)
- TERFİ çubuğunda sayı yok, ne işe yaradığı anlatılmıyor.
- Kart renkleri (sarı silah, mavi pasif, pembe ÖZEL, turuncu evrim) iyi ama hiçbir yerde açıklanmıyor.
- "ALTIN" ve "SV 1/3" açıklamasız, "Hasar artar." sayı vermiyor.
- **Öneri:**
  - İlk terfide bir kerelik ipucu: "Terfi = yeni silah ya da güçlendirme".
  - Kart ekranının altında renk lejantı.
  - Kart metinlerinde sayı: "Hasar +%15".

### H6. Envanter ve evrim yolu görünmüyor: **P1**
![Tutanak](revizyon-v1/zoom_memo.png)
- Mola ve tutanakta silahlar etiketsiz bir emoji ızgarası ("📠★" ne?).
- Tutanakta "En iyi 17:59" kazanılmış bir günde anlamsız.
- **Öneri:** Mola ekranında adlı mini kartlar (ikon + ad + sv) ve evrim çifti oku ("Faks sv5 + Monitör → Telgraf").

### H7. Yolculuk mini oyunları: **P2**
- Oyun alanı ekranın ortasındaki %40'lık şeritte. XP çubuğu gereksiz yer kaplıyor.
- Kapıya ne kadar kaldığı gösterilmiyor.
- Trafik yolculuğunda hiç talimat yok.
- **Öneri:** Alanı büyüt, XP çubuğunu gizle, üstte ilerleme çubuğu, her araca tek satır talimat.

### H8. Sabah etkisi oyunda görünmüyor: **P2**
- Etki yalnız 4 sn'lik bildirimde ve tutanakta "Yarın…" cümlesinde.
- **Öneri:** HUD'da küçük bir rozet (☔/🚦/😴 → pixel ikon); dokununca açıklaması açılsın.

### H9. Ayarlar: **P2**
- "Yeni oyun · sıfırla" diğer satırlarla aynı görünüyor; yıkıcı işlem olduğunu gösteren kırmızı ya da ayrı bir bölüm yok.
- "Yolda oyna" neyi açıp kapattığını söylemiyor; tek satır açıklama gerekiyor.

### H10. Balonlar üst üste biniyor: **P2**
- Konuşma balonları birbirine, zemindeki "ATAŞEHİR · 24. KAT" yazısına ve boss isim etiketine biniyor.
- **Öneri:** `speech.ts`'te basit bir yerleşim kontrolü: çakışan balonu yukarı kaydır, en çok 3 balon aynı anda.

---

## I. Görsel ve sanat

### I1. Emoji ikonlar ile pixel art karışık: **P1**
- Terfi kartları, dükkân, tutanak, ayarlar ve mesai sonu kartı (🎫) emoji kullanıyor. HUD'daki pixel ticket ikonuyla tutarsız; stetoskop gibi ikonlar koyu zeminde seçilmiyor.
- **Öneri:** `pixelkit.ts` ile 16×16 ikon seti (~40 ikon: 22 silah/pasif, 8 dükkân, 10 durum). Bir kerelik iş, her ekrana yayılır.

### I2. Prolog ilk paneli geçici çizim gibi: **P1**
![Prolog](revizyon-v1/pro_12_prolog_0.png)
- Yatak boş (metin "uyuyakalmış" diyor), çizim düz dikdörtgenlerden oluşuyor. Panel ile Devam düğmesi arasında ~400 px boşluk var.
- **Öneri:** Panel ölçeğini ekrana göre büyüt (tam sayı ×3/×4). Yatağa persona sprite'ı yatsın, alarm titresin.

### I3. Açık sanat işleri (`ART-POLISH.md`): **P2**
- Yeni 6 persona için 64 px ayrıntılı portre.
- Evrim mermi ve efektleri (şu an temel silahın sprite'ı).
- Boss karnesine portre.
- `ART-POLISH.md`'deki Bedo büstü notu eski; güncellenmeli.

### I4. Akşam ve gün içi sahne sunumu: **P2**
![Akşam](revizyon-v1/pro_44_evening_0_win_pinar.png)
- Opak zemin (H3) ve panel ölçeği büyütme. Kahraman girişinde alt %35 boş; "Dokun, geç" ipucu yok.

---

## J. Ses

### J1. Ses paleti dar: **P2**
- 13 CC0 efekt (wav) ve 3 müzik (mp3) var. Karaktere, boss'a ya da evrime özel ses yok.
- **Öneri:**
  - Her boss'a giriş jingle'ı (2 sn).
  - Evrim anına özel "terfi" fanfarı.
  - Persona başına 1 seslenme efekti ("Of!", "Hallederiz", bip-bop türü anlamsız mırıltı; gerçek ses kaydı değil).
  - Kaynak: CC0 paketler ya da jsfxr ile üretim.
  - **Not:** Test sırasında sessiz kuralı korunacak.
- Daha önce sohbete yapıştırılan ElevenLabs anahtarı kullanılmadı, kullanılmayacak. **Anahtarın yenilenmesi önerilir.**

---

## K. Teknik ve performans

### K1. Performans: **iyi durumda**
- WebKit (iPhone 14 Pro emülasyonu, DPR3) geç oyunda 60 fps, p95 18 ms, p99 18 ms. Simülasyon adımı ≤1 ms.
- ~976 düşmanlı stres testinde de 60 fps.
- Ölçüm masaüstü işlemcide yapıldı. **Gerçek iPhone'da `game:phone` ile doğrulanmalı.**

### K2. Kayıt yalnızca localStorage'da: **P1 (mağaza öncesi)**
- iOS'ta WebView temizliğinde kayıt silinebilir; bulut yedeği yok.
- **Öneri:** Capacitor Preferences ile çift yazım, Sicil'de "Kaydı dışa aktar" (kod/JSON). İleride Game Center / iCloud.

### K3. Test kapsamı: **P2**
- Kilitlenme (A1), satır uzunluğu (G2), benzersizlik (G3) ve 10 persona twist testi (G1) eksik.

---

## L. Erişilebilirlik ve yerelleştirme

### L1. Erişilebilirlik ayarları yok: **P1**
- Ayarlarda yalnız ses ve titreşim var.
- **Öneri:**
  - Yazı boyutu (Normal / Büyük).
  - Ekran sarsıntısı ve vuruş duraklaması açık/kapalı (hitStop ve hurt shake zaten parametrik).
  - Yanıp sönmeyi azalt.
  - Boss halkası ve telegraph'lar için renk körlüğü dostu desen (yalnız renk değil, kesik çizgi de).

### L2. Dil: **karar Cenk'te**
- Yalnız Türkçe; metinlerin hepsi JSON'da, bu yüzden yerelleştirmeye hazır.
- EN yapılacaksa: mizah çevirisi uyarlama ister (transcreation), birebir çeviri olmaz.

---

## M. Uyum ve mağaza hazırlığı

### M1. Marka ve platform adları: **P0 (mağaza öncesi)**

| Yer | İçerik | Öneri |
|---|---|---|
| events.json[3] | "DEPARTMAN WHATSAPP GRUBU" | "DEPARTMAN GRUBU" |
| wd/post, pd/linkedin, upg/premium | "LinkedIn Postu / Ağı / Premium" | ✅ "Kariyer Postu", "Profesyonel Ağ", "Premium Üyelik" |
| reply/pinar | LinkedIn, Notion, DocuSign | "profil", "not uygulamam", "e-imza" |
| wd/excel + 5 satır | "Excel Makrosu" | gri alan: "Tablo Makrosu" önerilir |
| persona/nuri | "playboy danışman" | "çapkın danışman" |
| `wa` düşman ikonu | yeşil konuşma balonu ikonu | renk ve biçim özgünleşsin |

### M2. Hassas içerik: **P0**
- reply/nuri/zombie "Bu ten rengi sana olmamış." → değişmeli (kimliğe çok yakın).
- Pınar'ın iki diyet esprisi (reply/kuyruk, mid/kuyruk): beden/cinsiyet kalıbı → değiştir.
- tutorial WAKE mahmut "Belim de emekli.": Mahmut için yaş esprisi yasak → değiştir.
- Mehmet film göndermesi (D2).

### M3. Diğer mağaza işleri: **karar Cenk'te**
- Gerçek kişilerden esinlenen personalar için yazılı onay.
- Gelir modeli, yayıncı hesabı, gizlilik politikası, mağaza ekran görüntüleri ve tanıtım videosu.

---

## 2. Araçlar: skill ve eklenti taraması

| Araç | Durum | Kullanım |
|---|---|---|
| **Design plugin** (Anthropic; design-critique, accessibility-review, ux-copy) | Açık | Bu denetimde H bölümünün sezgisel çerçevesi. H/L maddeleri uygulanınca `accessibility-review` ile tekrar geçilecek. |
| **gameOffice-replik** (proje skill'i) | Açık | G maddelerinin hepsi bununla yazılacak. Önce ses kitabına yeni 6 persona eklenmeli (G4). |
| **gameOffice-check / -satir / -export** | Açık | `npm run check`, satır onayı, atlas. |
| **Playwright** (MCP + kendi script'lerimiz) | Açık | UI çekimleri ve 840 run'lık bot. |
| Unity resmî eklentisi | **Uygun değil** | Unity'ye özel; Phaser/TS'ye katkısı yok. |
| Phaser / genel oyun geliştirme skill'i | **Yok** | Katalogda güvenilir bir oyun geliştirme skill'i bulunamadı. |

**Öneri:** Bu denetimin iki aracını kalıcı yapalım:
- `tools/sim.mjs`: kilitlenme, tempo, evrim oranı ve kilit açma ölçümü.
- `tools/ux-shots.mjs`: 2 cihaz × ~30 ekran otomatik çekim.

Her büyük revizyondan sonra koşulsun.

---

## 3. Yol haritası

### Faz 1: "Kırıkları onar" (≈1–2 oturum) · P0
1. A1 m55 süre sınırı + düşman tavanı tek noktada.
2. H1 rakam fontu.
3. M1/M2 marka ve hassas satır temizliği. Satırlar önce Cenk onayına.
4. A6 denge botu `G.over`'a kadar koşsun.
5. Testler: takılma, satır uzunluğu, benzersizlik.

### Faz 2: "Akış ve okunurluk" (≈2–3 oturum) · P1
6. B1 evrim erişimi + B2 özel kart slotu + A3 XP eğrisi. Bot ile hedef doğrulaması: evrim ≥%35, terfi aralığı ≤25 sn.
7. A4/E2 boss tehdidi.
8. D1 persona dengesi.
9. C1 kilit koşulları.
10. H2/H3/H4/H5/H6 dokunma alanı, opaklık, SE başlık, ipuçları, envanter.
11. I1 pixel ikon seti.

### Faz 3: "İçerik ve hikâye" (≈3–4 oturum) · P1
12. G1 yeni 6 persona içerik paketi (twist → callback → ev_* → REPLY) ve G2 kısaltmalar.
13. F2 "ilk kez / sonraki" sahne sürümleri.
14. F1 + F3 üç haftalık yay, final ve Murat Bey yayı.
15. D2 Nuri/Erhan/Mehmet kimlik ayrıştırması.

### Faz 4: "Derinlik ve cila" · P2
16. B3 günün gündemi ve mesai lanetleri.
17. J1 ses paleti.
18. L1 erişilebilirlik ayarları.
19. K2 kayıt yedeği.
20. I2/I3/I4 sanat işleri.
21. F4 persona kameoları.
22. C3 hafta sonu içeriği.

### Başarı ölçütleri (bot + playtest)

| Ölçüt | Şu an | Hedef |
|---|---|---|
| Takılı run | %12,5 | %0 |
| Kısa mesai p90 süresi | 411 sn | ≤360 sn |
| Evrim gören run (rastgele seçim) | %1,5 | ≥%25 |
| Persona kazanç aralığı (K=1) | %55–100 | %85–95 |
| Boss başına hasar payı | 0–%40 | %10–20 |
| 3. dakika sonrası terfi aralığı | ~60 sn | ≤25 sn |
| 44 px altı dokunma alanı | 7 öğe | 0 |
| Yeni 6 persona callback / twist | 0 / 0 | 15 / 3 |

---

## 4. Senin kararın gereken sorular

1. **m55 çıkışı:** süre dolunca boss "kaçsın" mı (gün kazanılır), yoksa otomatik "yenilsin" mi?
2. **Final:** 3 haftalık yay + İstifa sonu + sonsuz mod yapısı uygun mu?
3. **Nuri kimliği:** fatura dili Serkan'da kalsın, Nuri "çekicilik ekonomisi"ne geçsin mi?
4. **Mehmet:** film göndermesini yumuşatıp "iç denetim ajanı"na çekelim mi?
5. **Marka listesi (M1):** "Excel"i de değiştirelim mi?
6. **Kilit koşulları (C1):** "ya da" alternatifleri uygun mu?

---

### Ek: kanıt dosyaları
- Ekran görüntüleri: `docs/revizyon-v1/*.png` (seçme 7 kare).
- Ham denetim verisi (geçici): oturum scratchpad'i: `ux/` (~60 kare), `sys/` (840 run jsonl, `sim.mjs`, `perf.mjs`), `audit.py`.
