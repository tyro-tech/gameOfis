---
title: Ofis böcekleri görünüm kanonu
owner: artist
status: living
updated: 2026-12-22
---

# Ofis böcekleri görünüm kanonu

Cenk (2026-12-01): yılan Şahmeran gibi, böcekler son dönemin viral AI videolarındaki gibi insansı ofis çalışanı olsun.
Çizim kodu `game/src/art/bugs.ts` (`Pix`, `ui/pixelkit.ts`); kareler `<id>_walk_0..3`, doku `bug_<id>`, animasyon `<id>_walk` (8 fps).
Önizleme (×6): `docs/art/office-bugs-preview.png`. Story-bible'a girecek.

Ortak: pixel art, 1 px `#15171c` dış çizgi, ışık sol üst, yüz sağa, ayak tabanı alt satır. 4 kareli yürüme (0/2 adım, 1/3 geçiş: gövde 1 px yukarı). Sıradan düşman: okunur ama sade, boss halkası/rengi yok.

## v2 görünüm (2026-12-22, önizleme; oyuna bağlı değil)

Çizim `game/src/art/enemy-bugs-art.ts`, PNG atlas `npm run game:enemies`. Kare adı, boyu ve yürüyüş sayısı aynı; + 1 vurulma + 2–4 ölüm. Aşağıdaki bölümler bugün oyunda duran v1'i anlatır; v2 bağlanınca bu tablo geçerli olur.

| Tip | Siluet | Yürüyüş huyu | Ölüm |
|---|---|---|---|
| `hamam` | kabuk kafa, iki anten, dört kol, altın kart, dosya | çömelir, sıçrar, konar | sırtüstü; bacaklar çalışmaya devam eder (dirilme huyuna gönderme) |
| `fitne` | yeşil kuyruk yukarı kıvrılır, ucunda pembe telefon | S çizer, eli ağzında | kendi halkasına çöker, telefon açık kalır |
| `kene` | kırmızı top, tek iri göz, sırtında ticket (yazı ya da # yok) | altı bacak takır takır | söner, ticket'a tik atılır |
| `salyangoz` | klasör yığını kabuk, göz antenlerine takılı gözlük | uzanır, mühürler, kabuğunu çeker | kabuğa girer, mühür üstüne basılır |
| `sinek` | kırmızı gözlük, açık mavi kanat, elinde zarf | dört karelik çırpma | ters döner, zarf üstüne konar |
| `sahmeran` | lavanta kuyruk, ucunda kurşun kalem, elinde form | kalemini sallar | kuyruğu kendine düğüm olur |

- **Taç, kaftan, takı ve folklor motifi kalktı** (koordinatör 2026-12-22: Şahmeran ofis yaratığı gibi dursun, dinî ya da bölgesel çağrışım olmasın). Fitne'de de aynısı artist önerisidir (saçında tek altın ataş toka, mor hırka, yaka kartı): Cenk 2026-12-01'de "yılan Şahmeran gibi" demişti, taçsız hâli onay bekler.
- Çapa bugünkü gibi kare ortası (`bug_*` dokularında çapa yok); ayaktan asmak sprite'ı ~14 px yukarı taşır, ayrı karar.

## Kadrolu Hamamböceği (`hamam`) — 40×34

- İki ayak üstünde memur, diğer düşmanlar gibi **sağa bakan 3/4 önden**. Parlak kahve kafa kabuğu, yakında iri kara göz (beyaz parıltı) + uzakta küçük göz, ağız kıskaçları, başın üstünden biri geriye biri öne kavisli uzun antenler (karede titrer).
- Önde kısa kollu beyaz gömlek + bordo kravat, boyunda kordonlu **altın "kadrolu" yaka kartı** (eski tasarımdan kalan imza).
- Kanat kabuğu yalnız sırtın sol kenarından görünür (arkadan çizme yok); gövdenin iki yanından fazladan bir çift ince bacak sallanır. Koyu pantolonun altından ince kitin bacaklar, kol yerine kitin uzuv + iki parmaklı pençe.
- Mizah: kadrolu, ölmez (sistem davranışı: bir kez dirilir).

## Fitne Fücur (`fitne`) — 40×34

- **Şahmeran** halk motifi (kamu malı folklor; cam altı / bakır işi geleneği), özgün çizim, belirli bir eserin kopyası değil.
- Kadın baş ve gövde üstü: üç sivri uçlu altın taç (ortada kırmızı taş), uzun siyah saç sırta iner, kâkül, altın küpe ve gerdanlık, mor kaftan.
- Belden aşağısı pullu yeşil yılan kuyruğu: gövdenin altında halka, sola S çizerek uzanır (karede dalga kayar), altın karın şeridi, uçta dili dışarıda küçük yılan başı (gelenekteki yılan başlı kuyruk).
- Ofis dokunuşu: bir eli kulakta pembe telefon, öbür eli ağız kenarında "psst"; boynunda yaka kartı. Yarım kapalı göz, yan gülüş: zarif ama sinsi.
- Kural: mizah dedikodu davranışında (laf taşıma, kışkırtma izi), kadınlıkta değil. Tasarım saygılı; çıplaklık, cinsellik yok.

## Ticket Kenesi (`kene`) — 28×23 (küçük)

- İki ayak üstünde küçük helpdesk elemanı. Kan kırmızısı şişkin gövde, koyu bordo küçük kafa, beyaz göz noktası, kısa hortum.
- Gri kulaklıklı mikrofon (helpdesk), beyaz gömlek yakası; gövdeye yapışık **bilet etiketi "#"** (eski tasarımdan kalan imza).
- 8 bacak: 2 ayak, öne uzanan 2 yapışma kolu, yanlardan sallanan 4 bacak.
- Boyu 24'ün altında: balon "küçük sprite" yüksekliğinde açılır.

## Teknik not

- Çarpışma yarıçapı ve hız `data/ed.json`'dan (`r` 7 / 6 / 4); sprite boyu oyun mantığını değiştirmez. Hamam ve Fitne artık insan boyunda: görsel/çarpışma uyumu için `r` artırımı Game Designer/Engineer kararı.
- Referans taraması (2026-12-01): genel stil fikri yalnız "iki ayak üstünde, kurumsal kartlı, ofis kıyafetli hayvan/böcek" kalıbı; belirli bir videonun karakteri alınmadı.
