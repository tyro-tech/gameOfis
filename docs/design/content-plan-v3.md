---
title: İçerik ve denge planı v3
owner: game-designer
status: approved
updated: 2026-12-01
---

# İçerik ve denge planı v3 (2026-11-29)

Cenk'in istekleri: denge ve hafta 2+ zorluk; prototipin dondurulması; mizahın büyümesi (İngiliz kuruluğu + Türk ofis gerçekliği); daha çok ve duruma, düşmana göre konuşan replikler; kısa ve vurucu prolog; IT şirketi kadrosu (stajyer, yazılımcı, analist, support, müdür, direktör); "ofis böcekleri" (hamamböceği, yılan…); Çan Eğrisi yerine insansı bir boss (yapıldı: **Performans Müdürü**).

Bu belge **öneri**: işaretli maddeler Cenk onaylayınca uygulanır. Taslak satırlar `/gameOffice-satir` kuralıyla yazıldı: kurumu ve sistemi hedefler, kimliği değil; gerçek kişi ya da marka yok; kısa ve deadpan.

---

## 1. Mizah anayasası (tüm metinler için)

**Formül: İngiliz kuruluğu × Türk ofis gerçekliği.** Felaket sakin bir sesle anlatılır (understatement), ayrıntı yerel ve tanıdıktır (metrobüs, çay ocağı, SGK, "abi"). Espri bağırmaz; bir cümle kurar, son kelimede vurur.

| Kural | Örnek |
|---|---|
| Felaketi küçült | "Biraz yoğun bir gün." *(arkada 200 zombi)* |
| Son kelimede vur | "Otuz yıl çalıştım. Ödülü: bir otuz yıl daha." |
| Kurum ve sistem hedef, kişi değil | Performans kotası, onay zinciri, reply-all; kimlik, köken ya da beden yok |
| Kısa | Balon ≤ 42 karakter; ara sahne paneli ≤ 90 karakter, en çok 2 cümle |
| Persona sesi | Aynı durumda dört karakter dört farklı şey söyler (bkz. §2) |
| Tekrar yok | Aynı satır 90 sn içinde tekrar etmez; havuz bitince en eskisi |

---

## 2. Karakterler: mizaç ve ses

| Persona | Mizaç (tek cümle) | Ses | Asla |
|---|---|---|---|
| **Ice Latte Pınar** (yeni mezun) | Her şeyi içerik olarak yaşayan kuşak: felaketi "story" gibi anlatır. | İroni, öz-farkındalık, "mental health", kariyer klişelerini ters çevirme | Ağlamak, şikâyet listesi |
| **EYT Mahmut** (emekli, geri döndü) | Her şeyi gördü, hiçbirini sevmedi; ama kimseyi de kırmaz. | "Bizim zamanımızda", çarpık atasözü, faks/kâğıt nostaljisi, sıcak huysuzluk | Yaşlılık esprisi (yaşlı görünmez) |
| **Demirbaş İbrahim** (şirketin demirbaşı yazılımcı) | Şirket onun kodunun üstünde duruyor ve o bunu biliyor: sessiz rehine alıcı. | Teknik deadpan, her şey bug/incident, dokümantasyon yok | Jargon yığını; espri tek terimle kalır |
| **Hallederiz Serkan** (kopil danışman) | Boş özgüven, dolu takvim: her sorunu sonraki toplantıya devreder. | Söz verme, network, kısa yol, "abi", fatura | Gerçekten bir şey halletmek |

**Hedef replik sayısı (persona başına):** şu an ~50 durum + düşmana cevap (İbo ve Serkan'da tip başına 1). Hedef **~120**: durumlar 3–4'er satır, her düşmana 2–3 cevap, yeni etkileşim türleri (§4).

### Taslak satırlar (onay için, persona başına 6)

**Pınar**
1. *(seri öldürme)* "Bunu portfolyoma ekliyorum."
2. *(can az)* "İyiyim. Bu 'iyiyim' bir yardım çağrısıdır."
3. *(boş durma)* "Kamera kapalı, ruh da kapalı."
4. *(Fitne Fücur'a)* "Dedikoduysa story at, herkes görsün."
5. *(Hamamböceği'ne)* "Siz kaç yeniden yapılanma gördünüz?"
6. *(mail düşmanını öldürünce)* "Okundu bilgisi gönderildi."

**Mahmut**
1. *(seri)* "Bizim zamanımızda buna mesai denirdi."
2. *(can az)* "Tansiyon 18'e 11. Mesai de 18'de bitiyor."
3. *(Hamamböceği'ne)* "Seni tanıyorum. 1994, muhasebe katı."
4. *(Bedo'ya)* "Faksla gönder, belki inanırım."
5. *(öldürünce)* "Deftere yazdım. Kurşun kalemle."
6. *(Performans Müdürü'ne)* "Otuz yıldır 3 alıyorum, alıştım."

**İbo**
1. *(seri)* "Toplu kapattım. Kök neden: herkes."
2. *(can az)* "Bellek sızıntısı. Bende."
3. *(Hamamböceği'ne)* "Senin kodunu da ben mi yazdım?"
4. *(Ticket Kenesi'ne)* "Kapatıyorum: 'Benim makinemde çalışıyor.'"
5. *(öldürünce)* "kill -9."
6. *(stajyere)* "Prod'a merge etme. Hiçbir şeyi."

**Serkan**
1. *(seri)* "Gördün mü? Hallettik. Fatura yarın."
2. *(can az)* "Ufak bir likidite sorunu. Can tarafında."
3. *(Fitne Fücur'a)* "Abi bu bilgiyi kime satıyoruz?"
4. *(Performans Müdürü'ne)* "Kendime 5 verdim, slaytta öyle."
5. *(öldürünce)* "Network'ümden çıkardım."
6. *(direktöre)* "Abi sizinle bir kahve içelim, hallederiz."

---

## 3. Dünya: IT şirketi kadrosu ve "ticket"

**Kapatılan ticket.** HUD'daki ☠ sayacı **🎫 kapatılan ticket** olur: her düşman bir ticket'tır. Mesai sonu tutanağında "Bugün 214 ticket kapattın. 3'ü gerçekten çözüldü." gibi bir satır.

**Kadro = zombi çeşitleri** (yeni mekanik yok, yeni görünüm ve repliklerle aynı temel düşman). Sahada aynı anda 4–5 tür görünür:

| Rol | Görünüm | Taslak replik |
|---|---|---|
| Stajyer | Yaka kartı ters takılı, elinde laptop | "Abi bu nereye commit'leniyor?" |
| Yazılımcı | Kapüşonlu, kulaklık | "Bende çalışıyor." |
| Analist | Gözlük, elinde grafik | "Bunun datası var mı?" |
| Support | Kulaklık mikrofonu | "Kapatıp açmayı denediniz mi?" |
| Müdür | Gömlek, kravat gevşek | "Bunu bir toplantıda konuşalım." |
| Direktör *(nadir, iri, canı yüksek)* | Takım, telefon | "Ben bu konuda vizyon sahibiyim." |

---

## 4. Diyalog sistemi: daha doğal, etkileşimli

Mevcut sistem: durum replikleri (`QUIP`), düşman lafı (`SAY`), kahramanın %40 cevabı (`REPLY`, 7 sn bekleme). Eklenecekler:

1. **Geri dönüş (callback):** konuşan düşman 3 sn içinde ölürse kahraman o düşmana özel bir "kapanış" satırı söyleyebilir. Örnek: *"Bilginize."* der, ölür → Pınar: *"Bilgimize sunuldu."*
2. **Düşmanlar arası laf:** yakındaki iki düşman birbirine laf atar (Yalaka → GM: *"Müdürüm, hafta sonu mailinize bayıldım!"*; Fitne Fücur → Yalaka: *"Sen de mi terfi bekliyorsun? Ay ne cesaret."*).
3. **Boss'un duruma tepkisi:** boss, kahramanın hâline göre konuşur (can az → GM: *"Yoruldun mu? Pazartesi dinlenirsin."*; terfi → Performans Müdürü: *"Gelişimini not ettim. Not: 3."*).
4. **Silah ve evrim yorumları:** her persona, kendi silahına ve evrimine özel 1–2 satır söyler.
5. **Murat Bey sohbeti:** çay bırakırken personaya göre karşılıklı iki satır.
6. **Kurallar:**
   - Öncelik sırası: boss > olay > etkileşim > durum > boşta.
   - Aynı anda en çok 1 kahraman ve 2 düşman balonu.
   - Bir satır 90 sn içinde tekrar etmez.
   - Kahraman en fazla 4 sn'de bir konuşur.

---

## 5. Yeni düşmanlar: ofis böcekleri

Yapay zekâyla üretilen insanlaştırılmış böcek videolarının tonu: gerçekçi ama ofis hayatı süren böcekler. Mizah türün kendisinde değil, davranışında (kadro, dedikodu, ticket).

| Düşman | Konsept | Mekanik | Taslak replikler |
|---|---|---|---|
| **Kadrolu Hamamböceği** | Üç yeniden yapılanma, iki birleşme ve sunucu odası sızıntısını atlattı; şirketin gerçek demirbaşı. | Dayanıklı; öldüğünde bir kez %50 canla kalkar ("Ben ölmem, kadroluyum."); alan yavaşlatmasından etkilenmez. Masaların altından çıkar. | "2008 krizini atlattım, seni mi?" · "Kadro bende." · "Yeniden yapılanma mı? Yapıyım." |
| **Fitne Fücur** *(yılan)* | Dedikoducu bir yılan; koridorda S çizerek süzülür. | Yakındaki düşmanları kışkırtır (+%25 hız aurası); arkasında kısa süre kalan "dedikodu" izi seni yavaşlatır. Önce onu vur. | "Duydun mu? Seni çıkarıyorlarmış." · "Ben bir şey demiyorum, herkes diyor." · "Bana söylemedin ama biliyorum." |
| **Ticket Kenesi** | Support ticket'ı; sana yapışır ve SLA'yı emer. | Küçük ve hızlı; yapışınca hızını %20 düşürür, saniyede az hasar verir; bir silah vuruşuyla düşer. | "Ticket'ınız alınmıştır." · "SLA'nız dolmak üzere." · "Öncelik: düşük." |

Görseller: önce oyunda kodla çizilir (ui/pixelkit.ts; boss büstleri gibi). Pixel artist gelince aynı kare adlarıyla değişir; brief'e eklenecek.

---

## 6. Prolog: kısa ve vurucu

**Kural:** panel başına en çok 2 cümle ve 90 karakter; son kelime vurur. 9 panel aynı kalır (görseller değişmiyor), metinler kısalır. Taslaklar:

| Panel | Şu an | Taslak |
|---|---|---|
| 05:40 · EV (Pınar) | 107 karakter | Alarm 05:40. "5 AM rutini" videosunda uyuyakalmış. Rutin işledi: 06:15. |
| 05:40 · EV (Mahmut) | 117 | 05:00. Alarmsız. Vücut hâlâ mesaide; emekliliği sadece SGK biliyor. |
| 05:40 · EV (İbo) | 110 | 03:00 prod alarmı, 05:40 telefon alarmı. Arada uyku yok, log var. |
| 05:40 · EV (Serkan) | 100 | Paylaşım: "Erken kalkan yol alır." Sonra 07:30'a kadar uyudu. |
| 06:05 · KAPI ÖNÜ | 124 | Kasım. Zifiri karanlık. Güneşi en son bayramda gördün. |
| 06:20 · METROBÜS (Pınar) | 168 | "İlk iş günüm" story'si: bir dirsek. 3 beğeni, biri annen. |
| 06:20 · METROBÜS (Mahmut) | 141 | Kimse yer vermedi. Vermeyenlerin yarısı da EYT'li. |
| 06:20 · METROBÜS (İbo) | 115 | Laptopta prod logları. Yandaki amca: "Hacker mısın?" Keşke. |
| 06:20 · METROBÜS (Serkan) | 96 | Üç kartvizit dağıttı. Biri şofördü. Şoför: "Hallederiz." |
| 07:55 · ÜNALAN | 79 | *(aynı kalsın)* Yürüyen merdiven bozuk. Tamir ekibi 2019'dan beri "yolda". |
| 08:40 · ATAŞEHİR | 224 | 38 km, 2 saat 35 dakika. Bir at daha hızlı gelirdi. Atın SGK'sı yok. |
| 08:52 · TURNİKE | 81 | *(aynı kalsın)* Kart okumuyor. Güvenlik: "İK'dan arasınlar." İK 10:00'da açılıyor. |
| 08:58 · ÇAY OCAĞI | 109–146 | Murat Bey: "İlk gün mü? Al çayını. Bu katta işler değişti." *(persona başına kısa)* |
| 08:59 · GELEN KUTUSU | 96 | "RE: RE: FW: ACİL!!!" Beş dakikalık toplantı. Gün boyu sürecek. |
| 09:00 · AÇIK OFİS | 157 | Herkes dönüşmüş. Murat Bey: "Çay ocağındayım. 18:00'e kadar dayan." |

Aynı kural akşam kapanışlarına, gün içi ara sahnelere (MID) ve twist'lere de uygulanır.

---

## 7. Denge

### 7.1 Genel Müdür 18:00'i geçiyor

Şu an 18:00'de gün, sahada canlı boss olsa da kazanılmış sayılıyor (yalnız Son Dakika Müdürü saati durduruyor). GM 17:30'da gelip yenilmezse, oyuncu onu hiç yenmeden kazanıyor.

**Öneri:** *"GM çıkmadan kimse çıkamaz."*
- 18:00'de GM hâlâ ayaktaysa saat 17:59'da donar. Banner: **"GENEL MÜDÜR HÂLÂ OFİSTE · Kimse çıkamaz."**
- GM'yi yenersen normal kazanırsın, ikramiye zarfı da senin.
- 60 sn içinde yenemezsen GM *"Neyse, yarın konuşuruz."* der ve çıkar. Gün kazanılır ama zarf ve boss ikramiyesi yok; ertesi gün "Müdür seni tanıyor" etkisi gelir (mevcut `mudur`: yalakalar iki kat).

### 7.2 Hafta 2 ve sonrası zorluk eğrisi

Şu an her hafta aynı. **Öneri** (w = hafta numarası):

| Ayar | Formül | Hafta 2 | Hafta 4 | Tavan |
|---|---|---|---|---|
| Düşman canı | × (1 + 0,15·(w−1)) | ×1,15 | ×1,45 | ×2 |
| Doğma hızı | × (1 + 0,08·(w−1)) | ×1,08 | ×1,24 | ×1,5 |
| Boss canı | × (1 + 0,20·(w−1)) | ×1,2 | ×1,6 | ×2,2 |
| Prim | × (1 + 0,10·(w−1)) | ×1,1 | ×1,3 | ×1,8 |
| İşe alışma dönemi (EASE) | yalnız hafta 1 | — | — | — |

**Yeni içerik haftalara yayılır:**
- Hafta 1: bugünkü kadro.
- Hafta 2: Fitne Fücur ve Ticket Kenesi.
- Hafta 3: Kadrolu Hamamböceği ve Direktör.
- Hafta 4 ve sonrası: boss'ların öfke varyantları (yarı canda yeni saldırı).

Başlıkta "Hafta 3" yazısının yanında küçük bir zorluk göstergesi (🌶️×n).

---

## 8. Prototipin dondurulması

Karar: **ADR 0010** (`docs/decisions/0010-prototype-frozen.md`). Özet:
- Prototip bu commit'te donar; değişmez, referans olarak kalır.
- Oyun verisinin kaynağı `game/src/data/*.json` olur; metin ve denge değişikliği doğrudan orada yapılır.
- Yeni görseller oyunda kodla çizilir (`ui/pixelkit.ts`) ya da artist atlas'ından gelir.

---

## 9. Uygulama sırası

| Faz | İş | Onay gerekir mi |
|---|---|---|
| 0 | ✅ Boss cut-in + Performans Müdürü; ADR 0010 (dondurma) | — |
| 1 | ✅ GM 18:00 kuralı (§7.1) + hafta zorluk eğrisi (§7.2) + başlıkta 🌶️ | — |
| 2 | ✅ Prolog kısaltma (§6) + MID/akşam metinleri aynı kuralla | Metinler ✔ |
| 3 | ✅ Diyalog sistemi: callback, düşmanlar arası laf, boss tepkisi, öncelik ve bekleme kuralları (§4) | — (mevcut satırlarla) |
| 4 | ✅ Replik havuzu: persona başına ~120 satır; İbo ve Serkan'ın düşman cevapları | Satırlar ✔ (/gameOffice-satir ile partiler hâlinde) |
| 5 | ✅ Kadro varyantları + 🎫 ticket sayacı (§3) | Görünüm ve satırlar ✔ |
| 6 | ✅ Ofis böcekleri: Hamamböceği, Fitne Fücur, Ticket Kenesi (§5) + brief | Konsept ve satırlar ✔ |
| 7 | ✅ Açılacak personalar (GDD: Kurumsal Hüseyin, Lodos Erhan, Sensei Timur, Ajan Mehmet, Don Juan Nuri, Neyse Hale): başlıkta "İK ONAYI BEKLENİYOR" kilitli kartlar + açılma koşulları, sonra birer birer oynanabilir | Sıra ve koşullar ✔ |

**Cenk'ten onay beklenenler:**
1. §1 mizah anayasası.
2. §2 persona mizaçları ve 24 taslak satır.
3. §3 ticket sayacı ve kadro listesi.
4. §5 üç böcek düşman.
5. §6 prolog taslakları.
6. §7.1 GM kuralı.
7. §7.2 zorluk sayıları.
8. Performans Müdürü için yeni satırlar (aşağıda).

**Performans Müdürü (zaten oyunda, onayına sunuluyor):**
- Ad: "PERFORMANS MÜDÜRÜ".
- Kaybetme: "Performans Müdürü seni %20'lik dilime yerleştirdi. Not: 'Geliştirilmeli'. Ertesi gün: 'Fesih'."
- Ara sahne: "Sunumu yapan Performans Müdürü projeksiyonu kapattı, kırmızı kalemini çıkardı ve masaların arasında yürümeye başladı."
- Pınar'ın cevabı: "Kendime 5 verdim, siz yine 3 yazın."
- Mevcut replikleri ("Herkes ortalama olacak.", "Kotalar belli…") aynı kaldı.
