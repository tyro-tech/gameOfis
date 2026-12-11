---
title: Dalga/horde yapısı ve oyun modları — ana mesaiye mi, ayrı moda mı?
owner: research-analyst
status: draft
updated: 2026-12-01
---

Not: tempo seçimi (kısa/tam mesai) 2026-12-10'da kaldırıldı; gün tek tempo, boss hariç 3 dk. Bu rapor tarihî kayıttır.

# Dalga/horde yapısı ve oyun modları (Kart MOD)

Cenk'in sorusu: dalga/horde mantığı bizim mesai döngüsüne uyar mı, yoksa ayrı, ayrı adlı bir mod mu olmalı; 5 dk ve 10 dk mesaiye oyun dünyasına uygun adlar. Kod, denge sayısı ve oyun metni yok; adlar örnektir (Narrative'e). `[T]` = tahmin.

Zaten var, tekrar önerilmiyor: gerilim yönetmeni (`systems/momentum.ts`: birikme/doruk/nefes), saatli boss'lar, gündem ve lanetler, hafta sonu dükkânı, 18:00 fazla mesai karanlığı (yalnız hikâye anında). Önceki raporda olanlar: Öğle Arası molası (genre-ideas Kart 10), Performans Notu merdiveni (Kart 9), Günün Vakası (Kart 13), "5 dakikalık mesai" vitrini (Kart 14). Bu rapor onlara bağlanır, yerine geçmez.

## 1. Özet

Bilginize: türde iki kalıp var. Sürekli akış (Vampire Survivors, HoloCure, 20 Minutes Till Dawn) saati tek gerilim ekseni yapar; sert dalga + ara dükkân (Brotato) ise kararı dalga aralarına taşır. OF!İŞ'in metaforu saat (09:00–18:00) ve dükkânı zaten hafta sonunda; sert dalgayı ana mesaiye koymak ikisini de bozar. Önerim: **(1) ana mesaiye sert dalga değil, görünür "toplantı dalgası"**: yönetmen zaten dalga yapıyor, yalnız adı ve sonu görünmüyor; doruğu "11:00 toplantısı" diye duyur, nefesi küçük bir ödülle işaretle (S). **(2) Ayrı mod olarak "Fazla Mesai"**: 18:00 sonrası karanlıkta, sayılı dalgalarla devam eden, artan lanetli sonsuz mod; ilk haftayı bitirince açılır, skor yerel (M). Türde endless modlar "build'imi sına" diye seviliyor ama "tekrar ediyor, yavaşlıyor" diye de eleştiriliyor; bu yüzden lanet tırmanışı ve dalga sayacı şart. **(3) Süre seçimine dünya adı**: 5 dk ve 10 dk aynı 09–18 gününün iki hızı olarak kalsın, yanında süre hep yazsın (ör. "Yaz Mesaisi · 5 dk" / "Tam Mesai · 10 dk"); "Yarım Gün" saati 13:00'te bitirecekmiş gibi okunur, kaçının. "Hafta Sonu Nöbeti / Ay Sonu Kapanışı" gibi meydan okumalar yeni mod değil, mevcut gündem/lanetlerin hazır paketleri olarak sonraya (P3).

## 2. Türde ne var (kanıt tablosu)

| Oyun | Yapı | Ayrı modlar | Oyuncu sesi |
| --- | --- | --- | --- |
| Vampire Survivors | 30 dk sürekli akış | Hurry (saat 2×, XP +%25), Inverse, Endless (süre sonunda Reaper yerine döngü), Arcana değiştiricileri; hepsi aşama seçiminde aç/kapa, kalıntıyla açılır [1][2] | Hurry kısa oturum için kullanılıyor, ama "evrim için zaman yetmiyor" şikâyeti var [3]; endless'ta sandık animasyonu uzun, atlama isteniyor [4] |
| Brotato | 20 kısa dalga (20–60 sn) + her dalga sonu dükkân [5][6] | Endless (20. dalgadan sonra devam); DLC'de lanet yalnız endless'ta derinleşiyor [7] | Dükkân arası kararlar övülüyor [8]; endless "build'i sınamanın en iyi yolu" diyen de var, "sıkıcı, build'ler aynı yere varıyor, geç dalgada FPS düşüyor" diyen de [7]; yorum özetinde endless "yarım" bulunuyor [9] |
| HoloCure | Stage: 20. dk'da final boss, yenince biter [10] | Endless aşamalar (stage bitirince açılır), skor ve günlük/karakter filtreli liderlik [10][11] | Liderlik tablosu Şubat 2025'te yeniden açıldı; hileyi engelleyen bir şey olmadığını wiki kendisi yazıyor [11] |
| 20 Minutes Till Dawn | 20 dk Standard | Quickplay 10 dk, Endless (her 10 dk düşmanlar güçlenir); ikisinde başarım ve yeni zorluk kilidi kapalı [12] | iPhone incelemesi: hızlı mod bile mobilde uzun, 5 dk'lık mod yakışırdı [13] |
| Deep Rock Galactic: Survivor | Aşamalı dalış | Endless Nisan 2026'da büyük ücretsiz güncelleme olarak geldi, run ortası kayıtla birlikte; yayıncı aylarca optimizasyon yaptığını söylüyor [14][15] | Türün büyükleri endless'ı sonradan, performans işiyle ekliyor (sinyal) |
| Soulstone Survivors | Arena + endless döngüleri | Endless I başarımı oyuncuların ~%73'ünde, Endless III ~%52'de [16] | Geç aşamada FPS düşüşü şikâyeti [16] |
| Army of Ruin | Her harita 10/15/20 dk + Endless [17] | Süre seçeneği haritaya bağlı | İnceleme: tekrar oynanma ana çekim [17] |
| Survivor.io (mobil) | Bölüm bölüm, ~15 dk | Meydan okuma bölümleri, Trials altında Mega Challenge (2. bölümden sonra açılır) [18] | Mağaza yorumunda "endless benzeri hayatta kalma modu" isteği [19]; 15 dk tur oyunu orta-çekirdeğe itiyor [20] |

Genel tasarım kaynağı: tempo "kalp atışı" gibi tırmanıp gevşemeli; düz "artan dalga" çok tekrar edilince tahmin edilir olur [21]. Dinamik yoğunluk yönetmeni (Dead Space) oyuncuyu ezmeden gerilimi tutmayı hedefler [22]; bizim `momentum.ts` aynı ailede.

**Çıkarımlar**
- Endless ve kısa mod türde standart; neredeyse hep **ana oyunu bitirince açılan, aç/kapa bir seçenek** olarak geliyor (VS kalıntı, HoloCure stage, Survivor.io bölüm şartı) [1][10][18].
- Endless'ın övülen yanı "build'imi sınarım"; yerilen yanı tekrar, geç oyunda performans ve anlamsız kararlar [7][9][16]. Lanetin endless'ta derinleşmesi (Brotato) en çok konuşulan artı [7].
- Kısa modu ikinci sınıf yapmak (20MTD: Quickplay'de başarım yok) kısa oturum oyuncusunu cezalandırır [12]. Bizde 5 dk varsayılan; tam ilerleme vermeye devam etmeli.

## 3. Fikir kartları

### A. Toplantı Dalgaları: yönetmeni görünür kıl (ana mesai)
- **Kanıt:** Brotato'da dalga sonu bir karar anı ve oyuncu bunu seviyor [5][8]; VS ise sürekli akışta "eğlence geç başlıyor" şikâyeti alıyor [9 (VS özeti: genre-ideas [3])]. Tasarım kaynağı: kalp atışı tempo, tahmin edilen düz dalgadan iyi [21]. Dinamik yönetmen gerilimi tutar ama oyuncu görmezse ritim hissedilmez [22][T].
- **Neden tutar:** Bizde dalga zaten var (birikme ~20 sn → doruk ≤ 6 sn → nefes 6 sn), ama oyuncu bunu "rastgele kalabalık" olarak yaşıyor [T]. Ad ve son koymak, saat metaforunu bozmadan Brotato'nun "bölüm" hissini verir.
- **OF!İŞ uyarlaması:** Doruk başlarken üstte kısa bant: "10:30 · Acil toplantı" (örnek, Narrative'e); doruk bitince "Toplantı bitti" ve nefeste küçük bir ödül (birkaç XP kağıdı ya da tek can paketi düşer). Dükkân yok, oyunu durdurmaz. Boss saatleri yerinde kalır; boss = günün büyük toplantısı.
- **Sistem:** `momentum.ts` evre değişimi olayı → `UIScene` bandı, `GameScene` ödül düşürme. Denge: nefes ödülü Game Designer'a.
- **Maliyet:** S · **Risk:** bant HUD'u kalabalıklaştırır (mobil) → tek satır, 1,5 sn, boss bandıyla çakışırsa çıkmaz. Ödül, doruğu kasten uzatmaya teşvik etmesin [T].
- **Öncelik:** P1 · **Ölçüm:** playtest'te "dalga/toplantı geldi" fark etme oranı; doruk sırasında ölüm payı; nefes ödülü toplama oranı; 3.–5. dk "sıkıldım" notları (revizyon belgesindeki tempo sorunu).

### B. Fazla Mesai: 18:00 sonrası sonsuz dalga (ayrı mod)
- **Kanıt:** Endless modu türün büyükleri ya baştan (VS, Brotato, HoloCure, 20MTD) ya sonradan büyük güncelleme olarak (DRG:S, Nisan 2026) ekliyor [1][7][10][12][14]; mobilde oyuncu doğrudan istiyor [19]. Oyuncu sesi: "build'i sınamanın en iyi yolu" ve "lanet yalnız endless'ta anlam kazanıyor" [7]; eleştiri: tekrar, geç oyunda FPS, uzun animasyonlar [4][7][16].
- **Neden tutar:** Hikâye bitince ya da iyi build kurulunca "bu build nereye kadar gider" sorusuna cevap. Dünyada hazır karşılığı var: 18:00 karanlığı zaten kodda (`setOvertimeDark`), yalnız hikâye anında kullanılıyor.
- **OF!İŞ uyarlaması:** İki giriş: (1) normal mesai 18:00'de kazanılınca "Fazla mesaiye kal?" seçeneği (VS/HoT tarzı devam) ve (2) başlıktan doğrudan "Fazla Mesai". Işıklar iner, saat 18:00'den akmaya devam eder, her "saat" bir dalga sayılır (ekranda "Fazla mesai: 3. saat"). Her saat başı mevcut lanetlerden biri eklenir ve kalkmaz (Brotato lanet fikrinin mekaniği, özgün sunum); 3 saatte bir mevcut boss'lardan biri. Skor = kaç saat kaldın + prim; yerel en iyi skor, persona başına. Prim dükkân ekonomisine yarım oranda akar ki ana hikâyeyi ezmesin [T].
- **Açılma:** 1. haftanın Cuma'sını bitirince (HoloCure/Survivor.io deseni [10][18]); ilk onboarding'i kalabalıklaştırmaz.
- **Sistem:** `GameScene` (karanlık + süre sonu dalı), `momentum.ts` (dalga sayacı), `agenda.json` lanetleri, `events.json` boss havuzu, `meta.ts`/kayıt (yerel skor), `TitleScene` mod seçimi, Sicil'e satır.
- **Maliyet:** M · **Risk:** mobil performans (türün ortak şikâyeti [7][16]; DRG:S aylarca optimize etti [15]) → düşman üst sınırı ve efekt bütçesi sabit, zorluk sayıyla değil düşman gücü ve lanetle artar. Tekrar → her saat yeni lanet; 6. saatten sonra skor çarpanı. Liderlik tablosu şimdilik yok (sunucu + hile [11]).
- **Öncelik:** P1 (ilk ayrı mod bu olmalı) · **Ölçüm:** açanların Fazla Mesai'ye girme oranı, medyan dayanılan saat, ikinci kez girme oranı, 4. saat sonrası FPS (QA botu, iPhone).

### C. Süre seçimine dünya adı (5 dk / 10 dk)
- **Kanıt:** VS kısa modu adını mekanikten alıyor (Hurry: saat 2×) [1][3]; 20MTD sade "Quickplay" diyor ve süreyi açıkça yazıyor [12]; Army of Ruin süreyi sayı olarak sunuyor [17]. 20MTD'nin kısa modda ilerlemeyi kapatması kısa oturum oyuncusunu dışarıda bırakıyor [12]; mobil inceleme 5 dk'yı istiyor [13].
- **Neden tutar:** Oyuncu ad + süreyi birlikte görünce hem tonu hem taahhüdü anlar. Bizde iki hız aynı 09–18 gününü oynar; ad bunu bozmamalı.
- **OF!İŞ uyarlaması (örnek adlar, Narrative'e):**
  - 5 dk: "Yaz Mesaisi" (yaz döneminde erken çıkış birçok ofiste bilinen uygulama; gün yine 09–18 ama daha hızlı akar), alternatif "Esnek Mesai", "Hızlı Mesai".
  - 10 dk: "Tam Mesai" (bugünkü etiket, korunsun).
  - Sonsuz: "Fazla Mesai" (Kart B).
  - Kaçının: "Yarım Gün" (13:00'te bitiyormuş gibi okunur, saat 18:00'e gidince yalan olur [T]).
  - Kural: adın yanında süre hep yazılı ("Yaz Mesaisi · 5 dk"); kısa mod tam ilerleme verir (bugünkü gibi).
- **Sistem:** `meta.ts` `PACE.label`, `TitleScene`/ayarlar paneli. Metin Narrative'e, onay ekipte.
- **Maliyet:** S · **Risk:** düşük; ad süreyi gizlerse yanlış beklenti → süre etiketi şart.
- **Öncelik:** P2 · **Ölçüm:** ilk oturumda mod seçme oranı ve sonraki oturumda değiştirme oranı; playtest'te "bu kaç dakika?" sorusu sayısı.

### D. Etkinlik Günleri: meydan okumalar mod değil, hazır paket (sonra)
- **Kanıt:** VS'nin Inverse/Hurry/Arcana'sı ayrı oyun değil, aynı aşamaya aç/kapa değiştirici [1][2]; Survivor.io meydan okumaları bölüm ilerlemesine bağlı, ayrı menüde [18]. Brotato endless eleştirisi: içerik çeşidi yoksa ek mod tekrar eder [7][9].
- **Neden tutar:** Yeni mod açmak yerine mevcut gündem/lanet/gün kuralı havuzunu temalı paketle sunmak ucuz ve "yeni mod" hissini verir.
- **OF!İŞ uyarlaması (örnek adlar, Narrative'e):** "Hafta Sonu Nöbeti" (tek başına, az düşman ama boss sık), "Ay Sonu Kapanışı" (rapor yetiştirme: saat hızlı, XP yüksek: Hurry fikrinin ofis karşılığı), "Denetim Günü" (lanetler çift). Takvim/dönem teması iyi; dini bayram adı kullanmak yerine kurum takvimi (ay sonu, çeyrek kapanışı, yıl sonu bütçesi) seçin: hiciv sisteme kalır (CLAUDE.md §5) [T].
- **Sistem:** `agenda.json` + gün kuralları için önceden ayarlı paket listesi, başlıkta tek menü. Performans Notu merdiveni (genre-ideas Kart 9) ve Günün Vakası (Kart 13) ile aynı menüde toplanabilir.
- **Maliyet:** S–M · **Risk:** menü kalabalığı ve mod bölünmesi; az oyunculu oyunda çok mod içerik eksikliği gibi görünür [T] → Fazla Mesai'den sonra, en çok 3 paket.
- **Öncelik:** P3 · **Ölçüm:** paket başına oynanma, ana hikâyeden çalma payı (ana mod oturumlarının düşmesi = kötü işaret).

## 4. Yapmayalım

- **Ana mesaiye sert dalga + her dalga sonu dükkân (Brotato kalıbı):** Dükkân hafta sonunda ve Öğle Arası önerisi var (genre-ideas Kart 10); 5 dk'lık run'ı 10–20 kez durdurmak tempoyu öldürür [T]. Saat metaforu (09→18) "dalga 7/20"den daha özgün.
- **Kısa modu ikinci sınıf yapmak:** 20MTD'de Quickplay başarım/zorluk açmıyor [12]; bizde varsayılan 5 dk, tam ilerleme sürsün.
- **Bugün çevrim içi liderlik tablosu:** Sunucu, hile ve moderasyon yükü (HoloCure wiki hileyi engelleyemediğini yazıyor [11]); önce yerel skor.
- **Kararsız sonsuzluk:** Seviye tavanı gelip seçim bitince endless anlamsızlaşıyor (oyuncu sesi, başka oyunlar [23]); Fazla Mesai'de kart seçimi ve lanet seçimi sürmeli.
- **Rakip adı/terimi:** "Hurry", "Inverse", "Arcana", "Darkness", "Endless" gibi adlar oyunda ad olarak kullanılmaz; mekanik fikir ofis diliyle özgün anlatılır.
- **Bayram/dini gün temalı mod adı:** Kimlik/din alanına yaklaşır; kurum takvimi (ay sonu, denetim, bütçe) aynı işi riskisiz yapar [T].

## 5. Karar tablosu

| Seçenek | Ana mesai mi, ayrı mı | Maliyet | Öncelik | Öneri |
| --- | --- | --- | --- | --- |
| A. Toplantı Dalgaları (görünür yönetmen) | Ana mesai | S | P1 | Yap |
| B. Fazla Mesai (sonsuz, 18:00 sonrası) | Ayrı mod, 1. hafta sonrası açılır | M | P1 | Yap (A'dan sonra) |
| C. 5/10 dk'ya dünya adı + süre etiketi | Ana mesai (hız seçimi) | S | P2 | Yap, adı Narrative seçsin |
| D. Etkinlik Günleri (hazır paketler) | Ayrı menü, mevcut içerik | S–M | P3 | Sonra, en çok 3 paket |
| Brotato tipi sert dalga + dükkân | Ana mesai | L | — | Yapma |

## 6. Cenk'e 3 net öneri

1. **Dalga ana mesaiye "toplantı" olarak girsin, sert dalga olarak değil:** yönetmen zaten dalga yapıyor; adını ve sonunu göster, nefese küçük ödül koy (S, P1).
2. **İlk ve tek ayrı mod "Fazla Mesai" olsun:** 18:00 sonrası karanlık, saat = dalga, her saat bir lanet, yerel skor; 1. haftayı bitirince açılır, kazanılan mesainin sonunda "kal" seçeneğiyle de girilir (M, P1).
3. **5 dk / 10 dk aynı günün iki hızı kalsın, dünya adı + süre etiketiyle:** örnek "Yaz Mesaisi · 5 dk" / "Tam Mesai · 10 dk"; "Yarım Gün" kullanılmasın. Meydan okuma günleri (Ay Sonu Kapanışı vb.) Fazla Mesai'den sonra.

## 7. Açık sorular (Cenk)

1. Fazla Mesai primi ana dükkân ekonomisine aksın mı (öneri: yarım oran), yoksa yalnız skor mu?
2. Fazla Mesai hikâye dışı mı kalsın, yoksa GM'li hikâye anıyla (fazla mesai karanlığı) bağlansın mı (ör. hikâyede ilk kez görülür, sonra mod açılır)?
3. 5 dk adı: dünya adı mı ("Yaz Mesaisi") yoksa sade süre mi ("Kısa Mesai · 5 dk", bugünkü)? Mağaza vitrininde "Bir mesai 5 dakika" vaadiyle (genre-ideas Kart 14) uyum.
4. Liderlik tablosu ne zaman (mağaza sonrası, Game Center ile)?

## Devir

- **Game Designer (AI Ajan Bedo):** A'nın nefes ödülü ve bant zamanlaması; B'nin dalga/lanet tırmanışı, prim oranı, açılma şartı.
- **Narrative (Ice Latte Pınar):** toplantı bandı satırları, mod adları (C, D) → önce `approvals/`.
- **UX (Lodos Erhan):** başlıkta mod seçimi, süre etiketi, bant yerleşimi (mobil).
- **QA/Engineer:** Fazla Mesai'de 4.+ saat FPS bütçesi (iPhone).

## Kaynaklar

1. Vampire Survivors Wiki, Stages (modlar ve değiştiriciler): https://vampire-survivors.fandom.com/wiki/Stages
2. Destructoid, VS Endless modu nasıl açılır: https://www.destructoid.com/how-to-unlock-endless-mode-in-vampire-survivors/
3. Steam, VS Hurry modu tartışması (oyuncu sesi): https://steamcommunity.com/app/1794680/discussions/0/3275813740944636542 · Prima Games, Hurry modu: https://primagames.com/tips/how-to-unlock-hurry-mode-in-vampire-survivors
4. Steam, VS endless tartışması (oyuncu sesi): https://steamcommunity.com/app/1794680/discussions/0/3470612993476523598
5. Brotato Wiki, Waves: https://brotato.wiki.spellsandguns.com/Waves
6. Choost, Vampire Survivors vs Brotato: https://choostgames.com/blog/vampire-survivors-vs-brotato/
7. Steam, Brotato "Endless haters come here" (oyuncu sesi): https://steamcommunity.com/app/1942280/discussions/0/6330466705288033847
8. Lemmy, Brotato oyuncu tartışması (oyuncu sesi): https://lemmy.ndlug.org/post/24315
9. Vaporlens, Brotato Steam yorum özeti: https://vaporlens.app/app/1942280/brotato.md · VS özeti: https://vaporlens.app/app/1794680/vampire_survivors.md
10. HoloCure Wiki, Stage: https://holocure.wiki.gg/wiki/Stage
11. HoloCure Wiki, Leaderboard: https://holocure.wiki.gg/wiki/Leaderboard
12. 20 Minutes Till Dawn Wiki, Modes: https://20minutestilldawn.wiki.gg/wiki/Modes
13. TapSmart, 20 Minutes Till Dawn iPhone incelemesi: https://www.tapsmart.com/games/review-20-minutes-till-dawn/
14. GamingOnLinux, DRG:S ücretsiz endless modu (Nisan 2026): https://gamingonlinux.com/2026/04/deep-rock-galactic-survivor-is-getting-a-free-endless-mode-optimizations-and-a-big-expansion
15. Basın bülteni, DRG:S büyük ücretsiz güncelleme: https://www.mynewsdesk.com/uk/swipe-right/pressreleases/deep-rock-galactic-survivor-reveals-major-free-update-including-endless-mode-3444712 · run ortası kayıt + endless duyurusu: https://www.gamingonlinux.com/2025/11/deep-rock-galactic-survivor-is-getting-mid-run-saves-and-an-endless-mode
16. Soulstone Survivors yorum/başarım verisi (arama özeti; Steam): https://store.steampowered.com/app/2066020 · OpenCritic: https://opencritic.com/game/18793/view/reviews
17. The Outerhaven, Army of Ruin incelemesi: https://www.theouterhaven.net/army-of-ruin-review/
18. Pocket Gamer, Survivor.io Mega Challenge: https://www.pocketgamer.com/survivor-io/mega-challenge-guide
19. App Store, Survivor!.io (oyuncu yorumları): https://apps.apple.com/app/survivor-io/id1528941310
20. Naavik, Survivor.io derin inceleme: https://naavik.co/deep-dives/survivorio-archeros-footsteps/
21. Game Developer, Uncharted 2 tempo ilkeleri: https://gamedeveloper.com/design/charting-through-pacing-of-uncharted-2-part-1---pacing-principles
22. EA, Dead Space Intensity Director: https://www.ea.com/technology/news/inside-dead-space-4-the-intensity-director
23. Steam, Arms of God endless tartışması (oyuncu sesi, başka oyun): https://steamcommunity.com/app/3100310/discussions/0/581679037480744107/

Not: Halls of Torment'in endless modu için güvenilir, oyunu adıyla anan bir kaynak bulamadım; tabloya koymadım. "Army of Ricky" adıyla oyun bulunamadı; en yakın eşleşme Army of Ruin.
