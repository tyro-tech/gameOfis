---
title: Vizyon — VS × Hades, Murat Bey yayı, mod yapısı
owner: game-designer
status: draft
updated: 2026-12-04
---

# Vizyon

Cenk istedi (2026-12-04): "Vampire Survivors ve Hades'i iyi yönlerinde birleştir; ana kahraman junior mezun kız; gerçek kötü adam çaycı Murat, hikâyenin sonunda asıl CEO; Story / Survivor / özel modlar; yanlışsam karşı çık."

**Durum işaretleri.** **[KARAR]** = Cenk verdi. **[ÖNERİ]** = ekip önerisi, Cenk tek tek onaylamadı. **[İTİRAZ]** = Cenk'in ya da CEO brief'inin bir maddesine karşı görüş. Bu belgede oyun metni yok; ton örnekleri onaysızdır ve repoya girmez (`docs/production/approvals/2026-12-04-vision-murat-tone.md`, gitignore). Kanıt notu (paralel, Kurumsal Hüseyin): [`research/2026-12-04-hades-vs-lessons.md`](research/2026-12-04-hades-vs-lessons.md); bu belge yazılırken henüz yoktu, maddeleri gelince §2 tablosuna bağlanır.

## 1. Vizyon (tek paragraf)

OF!İŞ, Vampire Survivors'ın tek parmakla güç fantezisini (oto saldırı, kart, evrim, ekran dolusu ofis zombisi) Hades'in "her ölüm hikâyeyi ilerletir" yapısıyla birleştiren, kara ve kuru ofis mizahlı bir mobil roguelite'tır. Oyuncu yeni mezun Ice Latte Pınar'la Kartal Yuvası'nda üç hafta hayatta kalmaya çalışır; her mesai sonunda, kazansa da kovulsa da, çay ocağına döner. Orada onu sayan, hatırlayan, ona çay koyan tek kişi Murat Bey'dir. Oyunun sonunda bu sıcaklığın bir denetim olduğu ortaya çıkar: Murat Bey şirketin sahibidir, çay ocağı da kontrol odası. Hiciv hedefi kişi değil sistemdir: gözetimi samimiyet kılığında yapan kurum.

## 2. VS × Hades: al / alma / bizde durum

| Kaynak | Öğe | Karar | Bizde durum |
| --- | --- | --- | --- |
| VS | Tek parmak, oto saldırı, güç fantezisi | **Al** | Var (çekirdek) |
| VS | Kart seçimi, evrim, gizli açılımlar, persona kilitleri | **Al** | Var (`wd`, `evos`, `unlocks.ts`) |
| VS | Kısa oturum (5 dk) | **Al** | Var (kısa mesai varsayılan) |
| VS | Hikâyesizlik, metin yok | **Alma** | Bizde ara sahne + replik zaten çekirdek |
| VS | Sonsuz harita ve 30 dk koşu | **Alma** | Mobil oturum 5–10 dk kalır |
| Hades | Ölüm hikâyeyi ilerletir (dönüş merkezi) | **Al: en büyük eksik** | Yok. Sabah çay ocağı sahnesi ve 10:30 seçimi var ama ölüme tepki vermiyor → §5 |
| Hades | Merkezde tek karakter oyuncunun geçmişini bilir | **Al** | Kısmen: `sv.fesih` sayacı var, kimse kullanmıyor |
| Hades | Heat (gönüllü zorluk, kalıcı seçim) | **Al, uyarla** | Günlük lanet (5 adet) var ama mesai başı, kalıcı değil → §6 |
| Hades | İlişki ve hediye | **Al** | Var (Faz E `rel`, `gifts`, `choices-v2.md` §3) → §3'te yeniden anlamlanır |
| Hades | Silah çeşidi (aynı kahraman, farklı oynanış) | **Al, küçük** | Hikâye yalnız Pınar olursa gerekli → §7 R4 |
| Hades | God mode (her ölümde biraz daha dayanıklı) | **Al, hikâyeye bağla** | Yok → §5 "Murat'ın Torpili" |
| Hades | Uzun diyalog ağaçları, ses oyunculuğu | **Alma** | Mobil ve metin onay yükü; tek satır kalır |
| Hades | Oda seçimi / ödül kapısı | **Şimdilik alma** | Bizim akış saat tabanlı; Fazla Mesai "Kal?" kartı yeterli |

## 3. Murat Bey yayı ve ipucu dağılımı

**[KARAR]** Murat Bey asıl kötü adam, gizli CEO. **[ÖNERİ]** geri kalanı.

- **Kötülük sistemden gelir, çizgi filmden değil.** Murat bağırmaz, tehdit etmez, monolog yapmaz. Ses değişmez: sakin, ev sahibi gibi, hesabı tutan biri. Vuruş, şefkat cümlesinin içinde bir ölçüm fiilinin durmasıdır (çay ve performans aynı fiille demlenir). Bedo'nun ayrışma notu (`story-bible.md`) gibi Murat'a da kaçınılacaklar listesi yazılmalı (Narrative).
- **Kopya yok.** Sahne, motif, numara, yüz maskesi, oyun kurgusu olarak tanınır bir dizi/film/TV formatı kullanılmaz (Squid Game, "gizli patron" TV formatı dahil).
- **Twist ofisten gelir: yanıltmaca.** Herkes Londra MBA'li "Patronun Oğlu"nu bekler; GDD'deki gizli final onun üzerine kurulu. Patronun Oğlu kalır ama kukladır: CEO koltuğu boştur çünkü sahibi oraya hiç oturmaz.
- **Bedo'yu işe alan Murat'tır.** 3. hafta dilekçesi rol, Bedo alet. Bedo'nun "kurum kararı" diye sunduğu her şey (kanon: "kararı hep kurum verir") geriye dönük Murat'ın kararıdır; Bedo kanonu bozulmaz, derinleşir.
- **İlişki hediyeleri geriye dönük denetimdir.** Demlik (+3) = seni ayakta tutmak, Kulak (+6, boss zaafı) = her yöneticinin zaafını bilmek. Mekanik değişmez, anlamı değişir. Test: twist'ten sonra Sicil'deki hediye açıklaması ikinci bir satırla görünür (Narrative).

**İpucu dağılımı.** İlke: her ipucu ilk oyunda "sevimli Murat" diye okunur, ikinci oyunda "aaa". Bir ipucu tek başına çözdürmez; üç hafta toplamı çözdürür.

| Zaman | İpucu (mevcut içerikten / yeni) | Mevcut içerik | Kaynak |
| --- | --- | --- | --- |
| 1. hafta | Her şeyi bilir: 10:30 dedikodusu her seferinde doğru çıkar (boss zaafı) | Var (`choices-v2.md` §2.1) | mekanik |
| 1. hafta | Toplantıda hiç görülmez; boss'tan önce gelen uyarısı boss'tan önce bilinir | Var (boss öncesi tek satır) | metin |
| 1. hafta | Fesih sayını bilir: çay ocağında ölüm sayısına göre konuşur | Yeni (§5) | metin + `sv.fesih` |
| 2. hafta | Bedo terfi eder; Murat "çay ocağı kapanacak" der ama kapanmaz | Var (yay) | metin |
| 2. hafta | "Murat Bey Yok" twist'i: kahve otomatı, ertesi gün "izindeydim" | Var (twist) → yeniden okunur: yönetim kurulu toplantısı | metin |
| 2. hafta | Patronun Oğlu metrobüste: kimse onu ciddiye almaz, Murat onu adıyla çağırır | Var (nadir twist) + yeni nüans | metin |
| 3. hafta | Dilekçe: Murat ayrılır gibi yapar; çay ocağının ışığı söner | Var (`final.json` `intro`, `story-bible`) | metin |
| 3. hafta | Bedo her toplantıda; tek girmediği oda çay ocağı | Yeni | sahne |
| Final | İstifa ederken dilekçeyi Murat imzalar ve kabul eder | Yeni (`final.json` `istifa` sonu) | metin, Cenk onayı |
| Final sonrası | Çay ocağı sahneleri ikinci tur: Murat bilindiğini bilir | Yeni (§4 Hikâye 2. tur) | metin |

**Ölçüm (playtest, bot değil).** 3. hafta Cuma öncesi "Kim yönetiyor?" sorusu: Murat diyen ≤ %30 (erken çözülmesin). Final sonrası "ipuçları vardı" diyen ≥ %70 (haksız gelmesin). N ≥ 5 kişi; az olduğu için yön gösterir, karar vermez.

## 4. Mod yapısı

**[İTİRAZ] Kısa / Tam mesai mod değil, süre ayarıdır.** Bugün de öyle (başlat düğmesi altında). Mod listesine girerse ana menü kalabalıklaşır, oyuncu "farklı oyun" sanır. Süre her modda ayardır.

Ana menü: üç büyük düğme. **Hikâye**, **Survivor** (Türkçe ad Narrative'den; çalışma adı), **Fazla Mesai**. Günün Vakası (R21) Survivor'un altına girer, dördüncü düğme olmaz.

| Mod | Ne | Persona | Açılış | Süre |
| --- | --- | --- | --- | --- |
| **Hikâye** | 3 hafta (15 mesai + hafta sonu dükkânı), ara sahne, çay ocağı merkezi, Murat yayı | yalnız Pınar | baştan | kısa / tam |
| **Survivor** | tek mesai: persona, gün kuralı, harita serbest; hikâye yok; Vaka burada | açılan herkes (Murat dahil) | ilk Hikâye mesaisi bitince (kazan ya da Fesih) | kısa / tam |
| **Fazla Mesai** | 18:00–24:00, saat = horde + boss (`overtime-mode.md`) | açılan herkes | **baştan açık** (Cenk 2026-12-02, `openForAll: true`) | süre bağımsız |
| Hikâye 2. tur | Hikâye bitince: aynı 3 hafta, çay ocağı ve ipucu satırları "bilinen" sürümüyle; Mesai Sözleşmesi açık | yalnız Pınar | Hikâye bitince | kısa / tam |

- **[İTİRAZ] Fazla Mesai'yi "Hikâye bitince açılır" yapmak** Cenk'in 2026-12-02 kararıyla çelişir (mod herkese açık). Öneri: Fazla Mesai açık kalsın; Hikâye sonrası açılan zor içerik **Mesai Sözleşmesi** ve Hikâye 2. tur olsun. Fazla Mesai'nin 24:00 finali (`overtime-mode.md` §3 A, "Yönetim Kurulu") Hikâye bitince kurul başkanı olarak Murat'la ikinci bir sürüm kazanabilir: aynı boss, son sahnede kim olduğunu bilen oyuncuya ödül.
- **Persona açılışları Hikâye'de sayılır.** Bugünkü koşullar (ilk Fesih, ilk 18:00, bir Cuma, tam mesai kazancı…) Hikâye ve Survivor'da ortak sayaçtan gelir. Hikâye yalnız Pınar olsa da diğer personaları açan yol Hikâye'dir; sonra Survivor'da oynanır. Tam mesai kazancı (Timur) ve tek mesai eşikleri değişmez.
- **Persona başı hikâye işi Survivor'a taşınır, silinmez.** Persona twist'leri, sabah ulaşımı, `final.json` persona kapanışları Survivor mesai sonunda kısa kapanış olarak yaşar. Böylece içerik çöpe gitmez, Hikâye işi bölünmez.

## 5. Çay ocağı merkezi

**[ÖNERİ]** Hades'in merkezi bizde yeni ekran değil, **sabah çay ocağı sahnesinin** genişletilmiş hâlidir (bugün sabah yolunda zaten var).

- **Akış (Hikâye):** mesai sonu (kazan ya da Fesih) → tutanak → akşam (twist) → **sabah çay ocağı** → 09:00. Fesih'te gün ilerlemez, hikâye ilerler: aynı günü tekrar oynarsın, ama çay ocağı satırı farklıdır.
- **Murat ne bilir:** `sv.fesih` (toplam), bu gündeki ardışık Fesih, son ölüm nedeni (boss tipi / saat), hafta. Satır anahtarı bu dört alandan seçilir; aynı satır kısa sürede tekrar etmez (QUIP kuralı). Satırlar Narrative'in; havuz hedefi aşağıda.
- **Merkezde ne yapılır (dokunuş bütçesiyle):** Murat'ın satırı (dokununca geç) · 10:30 seçiminin yerine **sabah seçimi** (aynı dört seçenek, `choices-v2.md` §2.1, ikinci Murat temasını önler) · hafta sonu dükkânı yine hafta sonunda · Sicil'e kısayol. Yeni ekran değil, mevcut sahneye panel.
- **Murat'ın Torpili (Hades god mode, hikâyeye bağlı):** aynı gün art arda her Fesih'te sonraki denemede alınan hasar −%5, tavan −%25; gün kazanılınca sıfırlanır. Ayarlardan kapatılabilir. Anlamı twist'te döner: yardım bağımlılık üretmektir. Yalnız Hikâye. Sayılar `[ölç]`: bot `P=pinar`, aynı günde ardışık deneme kipi; hedef 3. denemede kazanma oranı Hikâye bandının üst ucu.
- **Kabul ölçütleri (Engineer):**
  1. Tutanaktan 09:00'a, "Geç" kullanan oyuncu için dokunuş sayısı bugünkünden fazla olmaz (ölç: bugünkü sayıyı önce kaydet).
  2. Fesih sonrası çay ocağı satırı `fesih` sayısına ve son ölüm nedenine bağlı seçilir; birim testi: aynı girdi aynı havuz, ardışık iki sabah aynı satır yok.
  3. Torpil yalnız Hikâye'de, aynı günde ardışık Fesih'te uygulanır, kazanınca sıfırlanır, ayar kapalıyken etkisizdir (birim test).
  4. Satır havuzu `approved:false` iken nötr sistem metni (tüzük bayrak kuralı).
- **Havuz hedefi (Narrative ile belirlenecek, öneri):** ölüm nedeni 6 (5 boss + sürü) × hafta 3 × 2 = 36; Fesih sayısı eşikleri (1, 3, 10, 25) × 2 = 8; ikinci tur sürümü bunların yarısı = 22. Toplam ≈ 66 satır, tek seferde değil, haftaya bölünür.

## 6. Mesai Sözleşmesi (Heat)

**[ÖNERİ]** Hades Heat'in karşılığı: oyuncunun gönüllü seçtiği, kalıcı ve toplanan zorluk maddeleri; karşılığında prim çarpanı ve Sicil unvanı.

- **Ad çakışması:** Faz 3'te **R19 Sözleşme Tipi** (`faz3-systems.md` §6) zaten "sözleşme" kelimesini kullanıyor. Çalışma adı "Mesai Sözleşmesi"; nihai ad Narrative'e (öneri: "Ek Protokol"). Cenk'e soru §9.
- **Ne:** mevcut 5 günlük lanet (`agenda.json` `curse`) madde olur, seviyeli: her madde 1–3 seviye, toplam puan = seçilen seviyelerin toplamı. Mesai başında değil, **çay ocağında** bir kez seçilir ve değiştirilene kadar kalır. Günlük lanet seçimi Sözleşme açıkken gizlenir (iki katman aynı anda olmaz).
- **Açılış:** Hikâye bitince. Hikâye 2. tur ve Survivor'da geçerli; Fazla Mesai'de lanet tırmanışı zaten var (`overtime-mode.md` §2), orada Sözleşme yok.
- **Ödül:** prim × (1 + 0,05·puan), tavan ×2; puan eşiklerinde Sicil unvanı (`career.json` ile birleşir). Kozmetik ödül varsa Artist'e.
- **Ölçüm:** her madde-seviye için bot (`npm run game:balance`, `P=pinar N=64`, kısa + tam); hedef her seviye hayatta kalma −5…−10 puan, "bedava" madde yok (bugünkü Mahmut + Kapalı Oda gibi bedava eşleşme çıkarsa persona başına telafi). Lanetlerin 4'ü botu bugün hiç zorlamıyor (GDD "Günün gündemi") → Sözleşme'ye girmeden önce sertleştirilmeleri gerekir.

## 7. İtirazlar ve riskler

**İtirazlar**

1. **[İTİRAZ] Kısa/Tam mod değil ayar** (§4).
2. **[İTİRAZ] Fazla Mesai kilidi:** Cenk kararıyla açık; Hikâye sonrası kilit gerilemedir (§4).
3. **[İTİRAZ] "Gün ilerlemez" tek başına sert:** aynı günü 4–5 kez tekrar Hades'te ilerleme hissi verir çünkü her ölüm diyalog açar; bizde mesai 5–10 dk, tekrar daha pahalı. Torpil (§5) şart, yoksa takılan oyuncu bırakır. Ölç: aynı günde 3. Fesih sonrası bırakma oranı (telemetri yok → playtest).
4. **[İTİRAZ, yumuşak] Hikâye yalnız Pınar** doğru ama 15 mesai tek persona tekrar riski: Pınar'ın imza + yakın silahları (`character-kits.md`) arasından 1. hafta sonrası başlangıç silahı seçimi (Hades silah modeli). Ölç: `card-metrics` evrim/kart çeşitliliği, hafta 2–3.

**Riskler**

| Risk | Etki | Öneri |
| --- | --- | --- |
| **Kayıt göçü** (`of_save_phaser_v1`, `save.ts` `migrate`) | Bugün tek hafta ilerlemesi persona bağımsız; Hikâye/Survivor ayrımı yok | Mevcut `day`/hafta ilerlemesi Hikâye ilerlemesi olur (persona ne olursa olsun, sonraki gün Pınar); açılan personalar, `rel`, `gifts`, Özlük, `fesih` aynen kalır; yeni alan `story: { week, day, tries, done }`, varsayılan eski alanlardan. Birim test: eski kayıt, NaN, hafta 3 Cuma'da kalmış kayıt |
| **Oynanabilir gizli Murat** (+10, Cenk 2026-12-03) | Kötü adam oynanabilir olunca anlamı ne? Twist'ten önce açılırsa ipucu sızar mı? | Kalsın: +10 = Murat'a en çok güvenen oyuncu; ödül onun aletini (Tepsi Turu = denetim turu, Çay Molası) eline vermek. Yalnız Survivor/Fazla Mesai'de oynanır, Hikâye'de değil. Twist'ten sonra persona kartı unvanı değişir (Narrative). Twist sızmaz: kit sevimli okunur |
| **Patronun Oğlu gizli finali** | GDD'de var, kodda yok (yalnız birkaç satırda anılıyor); Holding haritası yok | Ucuz: yanıltmaca olarak metin ve tek sahne; ayrı harita/boss yapma. Fazla Mesai finali (Yönetim Kurulu) bu rolü alır |
| **GDD kararı "Murat düşman değil"** | Cenk kararıyla çelişiyor gibi | Sahada düşman değil (boss olmaz), hikâyede kötü adam. GDD "Kararlar" satırı güncellendi |
| **Kimlik / sınıf okuması** | "Çaycı aslında gizli patron" hizmet işini aşağılar gibi okunabilir | Hedef sahibin rol yapması (gözetim), çaycılık değil. Gerçek çay ocağı çalışanı ayrı biri olarak görünmeli mi? Cenk'e soru. Murat'ın emek esprisi yapılmaz |
| **Gerçek kişi** | Personalar gerçek iş arkadaşlarından esinlenmiş olabilir; Murat da öyleyse kötü adam yapmak yazılı onayı daha da önemli kılar | Mağaza öncesi yazılı onay listesine Murat eklenir |
| **Kopya algısı** | Squid Game / "gizli patron" TV formatı | §3 yasak listesi; Narrative kaçınılacaklar listesi |
| **Murat yorgunluğu** | Sabah sahnesi + 10:30 + çay getirme + boss uyarısı + merkez = günde 4–5 temas | Merkez 10:30 seçimini sabaha alır; gün içi temas tek satır kalır |
| **Metin yükü** | §5 ≈ 66 satır + ipucu + final + 2. tur | Haftaya böl; 1. hafta önce (ipuçları baştan ekili olmalı) |
| **Denge** | Hikâye = Pınar eğrisi; Pınar kısa %59 civarı (FS1) | Hikâye bandı `balance:gate` Pınar satırına bağlanır; Torpil ölçümü ayrı kip |

## 8. Yol haritası sırası

CEO sırası korunur; iki ekleme (**0** ve **2a**).

| # | İş | Bağımlılık | Rol |
| --- | --- | --- | --- |
| 0 | Cenk bu belgeyi onaylar (§9) | — | Cenk |
| 1 | Boss lider (bayraklı, sürüyor) | — | Engineer |
| 2a | **Kayıt göçü + Hikâye/Survivor ayrımı** (`story` alanı, persona sabitleme) | 0 | Engineer, QA |
| 2 | Ana menü 3 düğme + süre ayarı | 2a | UX, Engineer |
| 3 | Çay ocağı merkezi + Fesih'i bilen Murat + Torpil | 2a | Game Designer (sayı), Narrative (satır), Engineer, UX |
| 4 | Hafta hafta Murat ipuçları | 3; satırlar 1. haftadan başlar | Narrative, CEO ikinci göz |
| 5 | Final twist + ara sahneler | 4; **Cenk onayı (kritik iş)** | Narrative, Artist, Engineer |
| 6 | Mesai Sözleşmesi + Hikâye 2. tur | 5 | Game Designer, Engineer |

## 9. Cenk'e açık sorular (öneri yanında)

1. **Fazla Mesai açık mı kalsın?** Öneri: evet (senin 2026-12-02 kararın); Hikâye sonrası zor içerik Sözleşme + 2. tur.
2. **Kısa/Tam yalnız ayar mı?** Öneri: evet, her modda başlat düğmesi altında.
3. **Kaybedince:** gün ilerlemez, hikâye ilerler + Murat'ın Torpili (aynı günde her Fesih −%5 hasar, tavan −%25). Öneri: evet; GDD'deki açık soruyu kapatır.
4. **Oynanabilir Murat** +10'da açılmaya devam etsin mi, yalnız Survivor/Fazla Mesai'de? Öneri: evet.
5. **Patronun Oğlu** ayrı harita/boss yerine yanıltmaca (metin + tek sahne) olsun mu? Öneri: evet.
6. **Hikâye'de Pınar'a başlangıç silahı seçimi** (1. hafta sonrası) olsun mu? Öneri: evet, tekrar riskine karşı.
7. **Heat sistemi adı:** "Mesai Sözleşmesi" R19 Sözleşme Tipi ile çakışıyor. Öneri: Narrative yeni ad önersin ("Ek Protokol" gibi).
8. **Murat gerçek bir çalışandan esinlenmiş mi?** Öyleyse kötü adam rolü için yazılı onay mağaza öncesi şart.
