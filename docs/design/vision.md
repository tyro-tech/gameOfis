---
title: Vizyon — VS × Hades, Murat Bey yayı, mod yapısı, temel mimari
owner: game-designer
status: draft
updated: 2026-12-11
---

# Vizyon

Cenk (2026-12-04): "Vampire Survivors ve Hades'i iyi yönlerinde birleştir; ana kahraman junior mezun kız; gerçek kötü adam çaycı Murat, hikâyenin sonunda asıl CEO; Story / Survivor / özel modlar; yanlışsam karşı çık." Ekip önerilerinden sonra Cenk: "Tüm önerilerini yapalım ama temiz ve sağlam, ince işçilik içeren iş çıkaralım. Çelik gibi sağlam temel kuralım."

**Durum işaretleri.** **[ONAYLI]** = Cenk onaylı (2026-12-04). **[AYRINTI]** = onaylı maddenin ekip tarafından önerilen ayrıntısı (sayı, eşik); ölçümle ve Cenk'in telefon oyunuyla ayarlanır. **[AÇIK]** = §11'de karar bekler. Bu belgede oyun metni yok; ton örnekleri onaysızdır ve repoya girmez (`docs/production/approvals/2026-12-04-vision-murat-tone.md`, gitignore). Kanıt notu (Kurumsal Hüseyin): [`research/2026-12-04-hades-vs-lessons.md`](research/2026-12-04-hades-vs-lessons.md); aşağıda "kanıt §n" diye anılır. Yol haritası (Ajan Mehmet): [`docs/production/2026-12-04-vision-roadmap.md`](../production/2026-12-04-vision-roadmap.md).

**Kararlar (Cenk, 2026-12-04, koordinatör aktarımı).** ADR 0016–0019 ve yol haritasındaki faz sırası onaylandı. §10'daki dört öneri CEO kararıyla kabul edildi; Cenk bu kararı ekibe bıraktı (aşağıda "CEO kararı" diye işaretli, Cenk onayı diye değil). Normal sonun sahnelenmesi **[AÇIK]**: Cenk yeniden düşünülmesini istedi, Narrative alternatif hazırlıyor.

## 1. Vizyon (tek paragraf)

OF!İŞ, Vampire Survivors'ın tek parmakla güç fantezisini (oto saldırı, kart, evrim, ekran dolusu ofis zombisi) Hades'in "her ölüm hikâyeyi ilerletir" yapısıyla birleştiren, kara ve kuru ofis mizahlı bir mobil roguelite'tır. Yeni mezun Ice Latte Pınar, Kartal Yuvası'nda iki haftalık **deneme süresinden** geçmeye çalışır; her mesai sonunda, kazansa da kovulsa da, çay ocağına döner. Orada onu sayan, hatırlayan, ona çay koyan tek kişi Murat Bey'dir. Sonunda bu sıcaklığın bir denetim olduğu ortaya çıkar: Murat Bey şirketin sahibidir, çay ocağı kontrol odası. Kazanmak kurtuluş değildir: Pınar kadroya alınır ve savaştığı tarafa geçer. Düzeni kırmak ise ayrı bir yoldur. Hiciv hedefi kişi değil sistemdir: gözetimi samimiyet kılığında yapan kurum.

## 2. VS × Hades: al / alma / bizde durum

| Kaynak | Öğe | Karar | Bizde durum |
| --- | --- | --- | --- |
| VS | Tek parmak, oto saldırı, güç fantezisi | **Al** | Var (çekirdek) |
| VS | Kart, evrim, gizli açılım, persona kilitleri | **Al** | Var (`wd`, `evos`, `unlocks.ts`) |
| VS | Boss girişi: kısa, okunur, iki yüz karşı karşıya | **Al, uyarla** | Var (intro kartı + slow-mo) → §7 çapraz bölme |
| VS | Kısa oturum | **Al** | Var (gün boss hariç 3 dk; tempo seçimi 2026-12-10'da kalktı) |
| VS | Hikâyesizlik; 30 dk sonsuz harita | **Alma** | Ara sahne ve replik çekirdek; mobil 5–10 dk |
| Hades | Ölüm hikâyeyi ilerletir (dönüş merkezi) | **Al: en büyük eksik** (kanıt §1) | Yok → §5 çay ocağı |
| Hades | Merkezdeki karakter geçmişini bilir | **Al** | `sv.fesih` var, kullanılmıyor → §5 koşullu satır |
| Hades | Heat (gönüllü, kalıcı zorluk) | **Al, uyarla** | Günlük lanet var → §6 Mesai Sözleşmesi |
| Hades | İlişki ve hediye | **Al** | Var (Faz E `rel`, `gifts`) → §3 yeniden anlamlanır |
| Hades | Her karakterin isteği, korkusu, kendi sahnesi | **Al** | Dossier var, sahne yok → §4 |
| Hades | Silah çeşidi (aynı kahraman, farklı oynanış) | **Al, küçük** | Pınar başlangıç silahı seçimi → §4 |
| Hades | God mode | **Al, hikâyeye bağla** | Yok → §5 Murat'ın Torpili |
| Hades | Telegraph'lı boss saldırısı (yere düşen uyarı) | **Al, düzen kopyalama** | Kısmen (Hayro) → §7 |
| Hades | Boyalı portre | **Karşılığını al** | Yüksek çözünürlüklü pixel büst → §8 |
| Hades | Uzun diyalog ağacı, ses oyunculuğu, 21 bin satır ölçeği | **Alma** (kanıt §6.1) | Tek satır, dokununca ilerler; ders ölçek değil mimari |
| VS | Modlar = aynı içeriğin düğmeleri; hikâye ayrı yol (Adventures) | **Al** (kanıt §2) | §4: Hikâye ayrı, Survivor/Fazla Mesai düğme |
| Hades | Oda/ödül kapısı seçimi | **Şimdilik alma** | Saat tabanlı akış; Fazla Mesai "Kal?" kartı yeter |

Kural: ilham alınır, kopya yapılmaz. Hades'in oda düzeni, portre kompozisyonu, arayüz yerleşimi, karakter tipleri birebir alınmaz; VS'nin sprite ve menü düzeni de öyle.

## 3. Murat Bey yayı ve ipucu dağılımı

**[ONAYLI]** Murat Bey asıl kötü adam, gizli CEO; sakin ve sistemsel; kopya yok. **[ONAYLI]** Patronun Oğlu yanıltmacadır. **[ONAYLI]** Murat kurgusal bir karakterdir; gerçek bir çalışana dayanmaz, yazılı onay gerekmez (Cenk 2026-12-04).

- **Kötülük sistemden gelir.** Murat bağırmaz, tehdit etmez, monolog yapmaz. Ses değişmez: sakin, ev sahibi gibi, hesabı tutan biri. Vuruş, şefkat cümlesinin içinde duran bir ölçüm fiilidir. Narrative, Bedo'nun ayrışma notu gibi Murat'a "kaçınılacaklar" listesi yazar.
- **Kopya yok.** Tanınır bir dizi/film/TV formatının sahnesi, motifi, numarası, maskesi, kurgusu kullanılmaz (Squid Game ve "gizli patron" TV formatı dahil).
- **Patronun Oğlu yanıltmacası [ONAYLI, seçenek (a), 2026-12-04].** Herkes Londra MBA'li Patronun Oğlu'nu bekler. O, kâğıt üstündeki patronun oğludur; o patron da Murat'ın paravanıdır. Yani oğul gerçek bir varis değil, paravanın varisidir: kukladır, ipi iki el ötede. CEO koltuğu boştur çünkü gerçek sahibi oraya hiç oturmaz. Ayrı harita ve boss yapılmaz: metin + tek sahne (GDD'deki Holding gizli finali bu rolle değişir).
- **Bedo'yu işe alan Murat'tır.** Bedo'nun "kurum kararı" diye sunduğu her şey geriye dönük Murat'ın kararıdır. Bedo kanonu bozulmaz, derinleşir.
- **İlişki hediyeleri geriye dönük denetimdir.** Demlik (+3) seni ayakta tutar; Kulak (+6) her yöneticinin zaafını bilmektir. Mekanik değişmez, anlamı değişir: twist'ten sonra Sicil'de hediyenin ikinci açıklaması görünür.

**İki haftaya ipucu dağılımı.** **[ONAYLI]** Hikâye 3 değil 2 hafta (deneme süresi). Bugünkü 3. hafta içeriği (Bedo her toplantıda, dilekçe) 2. haftaya sıkışır. İlke: her ipucu ilk oyunda "sevimli Murat" diye okunur, ikinci oyunda "aaa". Tek ipucu çözdürmez; toplam çözdürür. İpuçları dedikodu panosunda birikir (§5).

| Gün | İpucu | Mevcut içerik | Pano |
| --- | --- | --- | --- |
| H1 Pzt–Sal | 10:30 dedikodusu her seferinde doğru çıkar (boss zaafı) | Var (`choices-v2.md` §2.1) | ✓ |
| H1 Çar | Fesih sayını bilir; ölüm nedenini ondan önce söyler | Yeni (§5) | ✓ |
| H1 Per | Toplantıda hiç görülmez, kararı toplantıdan önce bilir | Var (boss öncesi uyarı) + nüans | ✓ |
| H1 Cum | Patronun Oğlu metrobüste; Murat ona adıyla seslenir | Var (nadir twist) → sabit sahne | ✓ |
| H2 Pzt | Bedo terfi eder; işe alım evrakında onaylayan imza okunmaz | Var (yay) + yeni nesne | ✓ |
| H2 Sal | "Murat Bey Yok" günü: kahve otomatı; ertesi gün "izindeydim" | Var (twist) → sabit, yeniden okunur | ✓ |
| H2 Çar | "Çay ocağı kapanacak" der, kapanmaz | Var (yay) | ✓ |
| H2 Per | Bedo her toplantıda; tek girmediği oda çay ocağı | Yeni | ✓ |
| H2 Cum | Dilekçe: Murat gider gibi yapar; çay ocağının ışığı söner | Var (`final.json` `intro`) | ✓ |
| Final | §4 sonları | — | — |

Uzak ipucu unutulur (kanıt §3): ipucu tek sahne değil, **tekrar eden motif** olur (Murat'ın bilmemesi gereken şeyi bilmesi her hafta en az iki kez). Ölçüm (playtest, N ≥ 5, yön gösterir): H2 Cuma öncesi "Kim yönetiyor?" sorusunda Murat diyen ≤ %30; sonda "ipuçları vardı" diyen ≥ %70.

## 4. Modlar, Hikâye yapısı ve sonlar

**[ONAYLI]** Üç mod. **CEO kararı (Cenk ekibe bıraktı, 2026-12-04):** Kısa/Tam mod değil, ayarlardan seçilen bir süre ayarı; her modda geçerli (sonradan 2026-12-10'da süre ayarı da kalktı: tek tempo). Ana menüde üç büyük düğme. Günün Vakası (R21) Survivor'un altında.

| Mod | Ne | Persona | Açılış | Süre |
| --- | --- | --- | --- | --- |
| **Hikâye** | 2 hafta deneme süresi (10 mesai + 1 hafta sonu dükkânı), ara sahne, çay ocağı merkezi, Murat yayı | yalnız Pınar **[ONAYLI]** | baştan | kısa / tam |
| **Survivor** (Türkçe ad Narrative'den) | tek mesai; persona, gün kuralı, harita serbest; Vaka burada | açılan herkes, Murat dahil | ilk Hikâye mesaisi bitince (kazan ya da Fesih) | kısa / tam |
| **Fazla Mesai** | 18:00–24:00, saat = horde + boss (`overtime-mode.md`) | açılan herkes | baştan açık (Cenk 2026-12-02; CEO kararıyla teyit, 2026-12-04) | süre bağımsız |

**Sonlar [ONAYLI].**

- **Normal son (karanlık):** H2 Cuma kazanılır, deneme süresi geçilir, Pınar kadroya alınır ve Murat'ın tarafına geçer. Kazanmak = savaştığın tarafa geçmek. Oyuncu bu sonu "kazandım" diye değil "kaybettim mi?" diye bitirmeli. **[AÇIK] Sahnelenmesi:** Cenk yeniden düşünülmesini istedi (2026-12-04); Narrative alternatif hazırlıyor. Yukarıdaki anlam (kazanmak = karşı tarafa geçmek) değil, nasıl gösterildiği açık.
- **Gerçek son:** şartlar sağlanırsa açılır; Pınar düzeni kırar. Zemini bugünkü İstifa sonu (`final.json` `istifa`). **[AYRINTI]** şartlar: (a) Hikâye en az bir kez normal sonla bitmiş (2. tur), (b) dedikodu panosunda H1–H2 ipuçlarının ≥ 8/10'u toplanmış, (c) en az 3 iş arkadaşıyla ilişki ≥ +3 (§5 gelen geçenler). Üçü de oyuncuya Sicil'de görünür ilerleme olarak gösterilir (gizli şart yok, sürpriz içerik var). Eşikler playtestle ayarlanır.
- **Kanca:** yeni oyunda yeni bir junior gelir; Pınar artık boss'lardan biridir. **[AYRINTI]** v1: Hikâye 2. turunda bir boss yuvası (öneri 12:00 ya da 15:00) "Kadrolu Pınar" olur; sprite palet + yaka kartı farkı, saldırıları Pınar kitinden (ice latte buz alanı telegraph'lı). Yeni junior'un kimliği ve görünümü Narrative + Artist'e; ana kahraman 2. turda da Pınar mı yeni junior mı **[AÇIK]** §11.
- **Hikâye 2. tur:** normal sondan sonra açılır; çay ocağı ve ipucu satırları "bilinen" sürümüyle, Mesai Sözleşmesi açık, gerçek son buradan kazanılır.

**Her karakterin isteği, korkusu, kendi sahnesi [ONAYLI].** Hikâye'de diğer personalar iş arkadaşıdır. Her birinin dossier'de bir **istek** ve bir **korku** alanı olur; her biri Hikâye'de bir kez kendi sahnesini alır (10 gün, gün başına en çok bir sahne; çay ocağında "gelen geçen" olarak ya da gün içi ara sahne). Sahne ilişki sayacını oynatır ve gerçek son şartı (c)'yi besler. İstek/korku metni Narrative'in; sayısal alanlar (`dossier.json`: hangi gün, hangi ilişki eksenine kaç puan) Game Designer'ın.

**Pınar'da tekrar riski.** 10 mesai tek persona. **CEO kararı (Cenk ekibe bıraktı, 2026-12-04):** 1. hafta sonundan itibaren Pınar'ın imza + yakın silahları arasından başlangıç silahı seçilir (`character-kits.md`). Ölçüm: `card-metrics` evrim ve kart çeşitliliği H2'de H1'den düşmemeli.

**Persona başı içerik Survivor'a taşınır, silinmez.** Persona twist'leri, sabah ulaşımı ve `final.json` persona kapanışları Survivor mesai sonunda kısa kapanış olur. Persona açılış sayaçları (ilk Fesih, ilk 18:00, bir Cuma…) Hikâye ve Survivor'da ortak sayılır; "bir Cuma" koşulu 2 haftalık yapıda da geçerli.

## 5. Çay ocağı merkezi

**[ONAYLI]** Hades merkezinin karşılığı; tek ekran sahne, 4–5 dokunulabilir nesne. Akış (Hikâye): mesai sonu → tutanak → akşam twist → **çay ocağı** → 09:00. Fesih'te gün ilerlemez, hikâye ilerler (GDD açık sorusunu kapatır).

| Nesne | Ne yapar | Sistem |
| --- | --- | --- |
| **Tezgâh (Murat)** | koşullu diyalog + hediye teslimi + sabah seçimi (10:30 seçiminin dört seçeneği buraya taşınır, ikinci Murat teması kalkar) | diyalog motoru (ADR 0017), `rel`, `gifts` |
| **Çay seçimi** | sonraki tura küçük güç | yeni, aşağıda |
| **Dedikodu panosu** | katalog (düşman, boss, silah görülenler) + ipuçları birikir; gerçek son şartı (b) | `catalog`, yeni `clues` |
| **Gelen geçen iş arkadaşları** | o gün sahnesi olan persona; dokununca kısa sahne, ilişki ± | dossier istek/korku, yeni `rel.<persona>` |
| **Köşede şarj olan Bedo** | sessiz durum göstergesi (hafta ilerledikçe kablo, ışık, konum değişir); dokununca tek satır | görsel durum, metin |

**[AYRINTI] Çay seçimi (sonraki tek mesai, birini seç):** Demli (hasar +%5) · Açık (hız +%5) · Tavşan kanı (ilk 3 dk can yenileme +0,3/sn). Ölçüm: `npm run game:balance P=pinar N=64`, kısa + tam; her çay hayatta kalma +2…+4 puan, aralarındaki fark ≤ 3 puan (seçim tat olsun, doğru cevap olmasın).

**[AYRINTI] Murat'ın koşullu satırları (öncelik sırası; ilk eşleşen kazanır, aynı satır 3 sabah tekrar etmez):**

1. İlk kez olaylar: ilk Fesih, ilk boss devirme, ilk hediye, ilk normal son.
2. Son ölüm nedeni: boss tipi (5) ya da sürü.
3. Aynı günde ardışık Fesih (2, 3, 5+).
4. İlişki eşiği yeni geçildi (Murat ve iş arkadaşları).
5. Toplam Fesih eşiği (1, 3, 10, 25).
6. Gün ve hafta genel satırı (her gün en az 2).
7. 2. tur "bilinen" sürümü: 1–6'nın yarısı kadar.

**İki katmanlı havuz (kanıt §1, §5.2):** tek seferlik **hikâye satırları** (yeni işaretli) önce; tükenince derin **dolgu havuzu**. Dolgu sığ kalırsa oyuncu tekrarı fark eder; dolgu her kategoride hikâye satırının en az 2 katı. Çay ocağı sahnesi ≤ 10 sn, dokununca geçer (kanıt §5.1).

**Satır hedefleri** (hikâye satırı; Narrative ile kesinleşir): ilk kez 6 · ölüm nedeni 6 × 2 hafta × 2 = 24 · ardışık Fesih 3 × 2 = 6 · ilişki eşiği 8 · Fesih eşiği 4 × 2 = 8 · gün/hafta 10 × 2 = 20 · toplam 72, 2. tur +36. Hafta 1 önce yazılır (ipuçları baştan ekili olmalı).

**Murat'ın Torpili (god mode). CEO kararı (Cenk ekibe bıraktı, 2026-12-04):** her yenilgide (Fesih) sonraki denemede alınan hasar −%5, tavan −%25; yalnız Hikâye; varsayılan açık, ayarlardan kapanır. **[AYRINTI]** gün kazanılınca sıfırlanır. Anlamı twist'te döner: yardım bağımlılık üretir. Ölçüm: bot ardışık deneme kipi; 3. denemede kazanma oranı Hikâye bandının üst ucu.

**Kabul ölçütleri (Engineer):**

1. Tutanaktan 09:00'a, "Geç"/hızlı geçen oyuncu için dokunuş sayısı bugünküyle aynı ya da az (önce bugünkü sayı kaydedilir).
2. Satır seçimi saf fonksiyon: aynı girdi (Fesih, son neden, ilişki, gün, tur, görülen satırlar) → aynı satır; birim testi öncelik sırasını ve 3 sabah tekrar yasağını doğrular.
3. Nesneler dokunma hedefi ≥ 44 pt, dikey iPhone'da tek ekran, kaydırma yok.
4. Çay etkisi yalnız sonraki tek mesaide; Torpil yalnız Hikâye, ayar kapalıyken etkisiz (birim test).
5. Satır havuzu `approved:false` iken nötr sistem metni (tüzük bayrak kuralı).

## 6. Mesai Sözleşmesi (Heat)

**[ONAYLI]** Gönüllü, kalıcı, toplanan zorluk; karşılığında prim ve unvan.

- **Ad çakışması:** Faz 3 R19 "Sözleşme Tipi" (`faz3-systems.md` §6) aynı kelimeyi kullanıyor. Nihai ad Narrative'den **[AÇIK]**; belge boyunca çalışma adı "Mesai Sözleşmesi".
- **Ne:** bugünkü 5 günlük lanet (`agenda.json` `curse`) madde olur, her madde 1–3 seviye; puan = seviyeler toplamı. Çay ocağında seçilir, değiştirilene kadar kalır. Sözleşme açıkken günlük lanet seçimi gizlenir (iki katman aynı anda yok).
- **Açılış:** Hikâye normal sonu. Hikâye 2. tur ve Survivor'da geçerli; Fazla Mesai'de lanet tırmanışı zaten var, orada yok.
- **Ödül:** önce unvan ve kozmetik, güç enflasyonu değil (Pact'in sonu grind eleştirisi, kanıt §1, §6.2): puan eşiklerinde Sicil unvanı (`career.json`) + büst/kart kozmetiği; prim × (1 + 0,03·puan), tavan ×1,5.
- **Boss evresi:** en az bir madde boss'a yeni evre ekler (Extreme Measures karşılığı, kanıt §1): ad Narrative'den; seviye 3'te her boss %30 canda 3. telegraph saldırısını erken açar (ADR 0018 çerçevesinden).
- **Ölçüm:** her madde-seviye `npm run game:balance P=pinar N=64` kısa + tam; hedef seviye başına hayatta kalma −5…−10 puan, bedava madde yok. Bugün 5 lanetin 4'ü botu zorlamıyor (GDD "Günün gündemi") → Sözleşme'den önce sertleştirilir.

## 7. Boss karşılaşması

**[ONAYLI] Giriş (VS):** dikey ekranda çapraz bölme; boss sağ üstte, Pınar sol altta; hem boss hem Pınar karşılıklı birer laf söyler (Cenk 2026-12-04). Hedef ≤ 2,5 sn; iki laf okunmuyorsa sınır uzar, pragmatik olunur (ölçüt okunurluk, saniye değil; süre `systems/encounter.ts vsPlan`: boss lafı daktilo, kahraman ardından girer, cevap tam yazılıp okuma normu kadar kalır); aynı boss'la 2. karşılaşmadan sonra (sayaç mod başına) kısa sürüm (~1,1 sn, daktilosuz, tek laf ya da yok; cevap varsa okunana dek uzar). Her boss'un büstü (§8). Mevcut kurallar sürer: slow-mo, renkli zemin halkası, ekran dışı ok + mesafe. Dokununca geçilir.

**[ONAYLI] Saldırılar (Hades hissi, düzen kopyası değil):** her boss'a 2–3 telegraph'lı özel saldırı.

- **[AYRINTI] Telegraph:** kırmızı alan, uyarı süresi ≥ 0,6 sn (kısa), ≥ 0,7 sn (tam); vuruş anında alan dolar. Aynı anda en çok 2 alan (okunurluk + FPS).
- **[AYRINTI] Kaçılabilirlik:** her saldırının ekranda en az bir güvenli bölgesi var; bot ölçümü "telegraph'tan alınan hasar payı" boss başına toplam alınan hasarın ≤ %40'ı.
- **Dikey telefon yerleşimi:** alt başparmak bölgesi (ekranın alt %30'u) hareket için boş; yetenek/ulti sol kenar; boss canı üstte. Telegraph alanı alt başparmak bölgesini kaplıyorsa başparmak altındaki karakter görünür kalmalı (alan yarı saydam, kontur net).
- Saldırı tasarımı boss başına ayrı belge (`boss-hayro.md` örneği); sayılar `bossc.json`.

## 8. Görsel karşılıklar

**[ONAYLI]** Hades boyalı portresinin karşılığı yüksek çözünürlüklü pixel büst. **[ONAYLI]** Büstler AI aracıyla üretilir (Cenk 2026-12-04); stil kuralları aynen geçerli, Artist son düzeltmeyi yapar. **[AYRINTI]** 128×128 pixel, tam sayı ölçek, 1 px outline `#15171c`, ışık sol üst (sanat yönü); diyalogda, boss girişinde ve çay ocağında aynı büst. İlk set: Pınar (3 ifade), Murat (3 ifade; twist sonrası 1 ek), 5 boss (1 ifade + öfkeli). Önce Hikâye'de görünenler. Yalnız ilham; Hades kompozisyonu, poz ve çerçevesi kopyalanmaz. Ayrıntı Artist'in brief'ine.

## 9. Temel mimari

Cenk: "Çelik gibi sağlam temel." Kararlar ADR'de (`docs/decisions/`); **[ONAYLI]** ADR 0016–0019 ve faz sırası (Cenk 2026-12-04). Bu belge yalnız neyi istediğini söyler; uygulama sırası yol haritasında: [`2026-12-04-vision-roadmap.md`](../production/2026-12-04-vision-roadmap.md).

| ADR | Konu | Bu belgeden beklenen |
| --- | --- | --- |
| [0016](../decisions/0016-game-flow-and-modes.md) | Oyun akışı / mod durum makinesi + sürümlü kayıt göçü | Hikâye / Survivor / Fazla Mesai ve 2. tur tek durum makinesinde; kayıt sürümlü (`of_save_phaser_v1` → v2), göç adım adım ve testli: eski `day`/hafta ilerlemesi Hikâye ilerlemesi olur (H3'teki kayıt H2 Cuma'ya kırpılır, **[ONAYLI]** Cenk 2026-12-04), açılan personalar, `rel`, `gifts`, Özlük, `fesih` aynen kalır; yeni `story { week, day, tries, done, tour }`, `clues`, `tea`, `rel.<persona>` |
| [0017](../decisions/0017-data-driven-dialogue.md) | Veri güdümlü diyalog motoru | §5 koşullu/öncelikli satır seçimi, tekrar yasağı, `approved` bayrağı, dokununca ilerleme, büst + ifade; QUIP/REPLY/SAY ve ara sahne aynı motordan |
| [0018](../decisions/0018-boss-encounter-framework.md) | Boss karşılaşma çerçevesi | §7 giriş (tam/kısa), 2–3 telegraph'lı saldırı veriden, Fazla Mesai ölçeği ve "Kadrolu Pınar" boss yuvası aynı çerçeveden |
| [0019](../decisions/0019-hub-tea-room.md) | Merkez / çay ocağı sahnesi | §5 tek ekran, 5 nesne, dokunuş bütçesi, çay ve pano durumu |


## 10. İtirazlar ve riskler

**CEO kararı (Cenk ekibe bıraktı, 2026-12-04):** Game Designer'ın dört önerisi kabul edildi: Kısa/Tam mod değil bir ayar (sonradan kalktı, tek tempo) · Fazla Mesai baştan açık kalır · "Gün ilerlemez" Torpil'le yumuşar (her yenilgide −%5, tavan −%25, Hikâye'de açık, ayardan kapanır) · 1. haftadan sonra Pınar'a başlangıç silahı seçimi.

| Risk | Etki | Önlem |
| --- | --- | --- |
| Kayıt göçü | Bugün tek hafta ilerlemesi persona bağımsız, 3 hafta | ADR 0016; birim test: eski kayıt, NaN, H3'te kalmış kayıt, Fesih sayacı korunur |
| 3 → 2 hafta | `final.json` final 3. hafta Cuma; hafta 3 primi ve `days` hafta ölçeği | Final H2 Cuma'ya; hafta çarpanı ve `balance:gate` satırları 2 haftaya yeniden ölçülür (Game Designer) |
| Oynanabilir gizli Murat (+10) | Kötü adam oynanabilir; ipucu sızar mı? | Kalır, yalnız Survivor/Fazla Mesai; +10 = en çok güvenen oyuncuya aletini vermek; twist sonrası persona kartı unvanı değişir. Kit sevimli okunur, sızmaz |
| Kimlik / sınıf okuması | "Çaycı aslında gizli patron" hizmet işini aşağılar gibi okunabilir | Hedef sahibin rol yapması (gözetim), çaycılık değil; emek esprisi yok |
| Gerçek kişi | Murat'ın kötü adam rolü | Kapandı: Murat kurgusal, yazılı onay gerekmez (Cenk 2026-12-04) |
| Normal son "ceza" hissi | 2 hafta oynayıp karanlık son → hayal kırıklığı | Son ekranında gerçek son şartlarının ilerlemesi görünür; kanca açıkça "tekrar oyna" der |
| Murat yorgunluğu | Sabah + 10:30 + çay + uyarı + merkez | 10:30 seçimi merkeze taşınır; gün içi tek satır |
| Metin yükü | ~108 Murat satırı + 10 sahne + ipuçları + sonlar | Hafta 1 önce; havuz haftaya bölünür |
| Denge | Hikâye = Pınar eğrisi (kısa ~%59, FS1) | `balance:gate` Pınar satırı Hikâye kapısı; çay ve Torpil ayrı ölçülür |

## 11. Cenk'e kalan açık sorular

Önerilerin hepsi Game Designer'ın; Cenk seçer.

1. **Kanca:** 2. turda kahraman yine Pınar mı (Kadrolu Pınar boss, Pınar 2. tur), yoksa yeni junior mu (yeni persona, yeni sprite)? **Öneri:** v1'de Pınar 2. tur + bir boss yuvası "Kadrolu Pınar"; yeni junior v2'ye. Gerekçe: yeni junior yeni sprite seti, büst, kit ve ~70 satırlık ses demek; Kadrolu Pınar mevcut kit ve sprite'tan (palet + yaka kartı) çıkar, ADR 0018 çerçevesine tek veri satırı olarak girer. Ölçüm: Kadrolu Pınar boss'u diğer boss'larla aynı bant (`balance:gate`, kısa + tam).
2. **Gerçek son şartları:** (a) 2. tur, (b) pano ≥ 8/10 ipucu, (c) ≥ 3 iş arkadaşıyla ilişki ≥ +3. **Öneri:** evet, tek ekle: (b) "≥ 8/10 ve her haftadan en az 3" olsun ki ipuçları tek haftayı tekrarlayarak toplanmasın. Üçü Sicil'de ilerleme çubuğu olarak görünür; eşik ilk playtestte (N ≥ 5) 2. turu bitirenlerin %40–60'ı gerçek sona ulaşacak şekilde ayarlanır.
3. **Heat nihai adı:** "Mesai Sözleşmesi" Faz 3 R19 "Sözleşme Tipi" ile çakışıyor. **Öneri:** R19 "Sözleşme Tipi" adını korusun (oyuncu ona daha önce rastlar); Heat'e Narrative'den 3 aday istenir ve Cenk seçer. Çalışma adı o zamana kadar kalır. Ad metin olduğu için Narrative'de, bu belge yalnız çakışmayı işaretler.
4. ~~**Murat gerçek bir çalışandan esinlenmiş mi?**~~ **Kapandı (Cenk 2026-12-04):** Murat kurgusal, yazılı onay gerekmez.
5. ~~**Torpil varsayılanı.**~~ **Kapandı (CEO kararı, Cenk ekibe bıraktı, 2026-12-04):** Hikâye'de açık başlar, ayarlardan kapanır.
6. **Normal sonun sahnelenmesi [AÇIK]:** Cenk yeniden düşünülmesini istedi; Narrative alternatif hazırlıyor. **Öneri:** alternatif hangisi olursa olsun iki şey sabit kalsın: son ekranında gerçek son ilerlemesi görünsün, sahne ≤ 60 sn ve dokununca geçilsin.
