# CLAUDE.md — OF!İŞ: Survivors

Bu dosya Claude Code oturumları için proje hafızasıdır. Her oturumun başında oku; kararlar değiştikçe güncelle.

## 1. Proje tek paragrafta

**OF!İŞ** ("Of, iş!") — slogan: *Beyaz yaka paça hayatta kal.* Uluslararası/mağaza adı: *OF!İŞ: Survivors* (Cenk 2026-12-02, "şimdilik"; eskiden *Plaza Survivors*).
Türk plaza hayatında (Ataşehir'de bir IT şirketi, 24. kat "Kartal Yuvası") geçen, Vampire Survivors tarzı, mobil öncelikli (iPhone dikey) bir roguelite. Tek parmakla sürükleyip yürürsün, saldırı otomatik, seviye atlayınca 3 karttan birini seçersin. Bir run = oyun içinde 09:00–18:00 mesai: tek tempo, bosslar hariç 3 dk; boss sahadayken saat durur (2026-12-10 kararı; kısa/tam mesai seçimi ve Öğle Arası kalktı). 3 mod: Hikâye, Survivor, Fazla Mesai (~10 dk). Ton: kara, kuru, İngiliz usulü, zeki ofis mizahı — ucuz/cıvık değil. Sahibi: Cenk (ürün sahibi, oyun tasarımı kararlarını o verir).

## 2. Repo yapısı ve adlandırma

**Tek doğru kaynak: `docs/repo-structure.md`** (harita, "nereye ne gider", adlandırma tablosu, önekler, belge kuralları; ADR 0011, 0015). Yeni dosya/klasör/belge eklemeden önce oraya bak. Platform: ADR 0014 (tek kod tabanı, PC = web tarayıcı, platform kodu yalnız `game/src/platform/`).

```
game/       üretim oyunu (tek kaynak; kendi CLAUDE.md)     docs/      belgeler, disipline göre (kendi CLAUDE.md)
scripts/    repo araçları (check-naming.mjs)              studio/    sanal ofis      promo/   tanıtım videosu
.claude/    agents/, commands/gameOffice-*, skills/       legacy/    DONDURULMUŞ, değiştirilmez
```

- Ad: İngilizce, ASCII, `kebab-case` (klasör, modül, araç, veri, belge); Phaser sahnesi `PascalCaseScene.ts`; test yanında `*.test.ts`; tarihli kayıt `YYYY-MM-DD-konu.md` + ekleri aynı adlı klasörde; ADR `NNNN-kebab-case.md`. İçerik Türkçe.
- `docs/` belgesi: front matter + `docs/README.md` (ya da klasör README) satırı; `docs/` altında kod yok.
- Denetim: `npm run repo:naming` (check ve pre-commit'te). Kırmızıysa adı düzelt; izin listesine (`scripts/naming-allowlist.json`) yeni dosya eklenmez.
- Taşıma: `git mv` + `git grep <eski-ad>` ile tüm referanslar.

**Roller (sanal stüdyo):** Cenk işi CEO'ya verir: `/gameOffice-ceo <iş>`. CEO (ana oturum) gerekirse toplantı yapar, işi `.claude/agents/` rollerine dağıtır (producer, game-designer, narrative-designer, artist, engineer, ux-designer, qa-engineer, release-engineer, marketing-lead, research-analyst), doğrular, raporlar. Ekip sanal ofiste canlı izlenir: `npm run office` → http://localhost:4321. Sahiplik: `docs/production/team-charter.md`.

Canlı linkler (Cenk'in claude.ai hesabında):
- Oynanabilir prototip v2.4 (donduruldu, eski): https://claude.ai/artifact/6AejrMRWTWUbsHcdmRxyMN
- GDD (canlı doc): https://claude.ai/artifact/LYHjYAwkKheF9xYPrUX6GF
- Pixel Artist Brief (canlı doc): https://claude.ai/artifact/RmQ8V4RpNmPSvjKiQq6SQi

## 3. Komutlar

Hepsi repo kökünden. Kök `package.json` npm workspace'tir (`game/`), tek `node_modules` kökte durur. Node sürümü `.nvmrc` (24).

```bash
npm run setup          # bir kez: npm install + Playwright Chromium + pre-commit hook (.githooks)
npm run office         # sanal ofis: http://localhost:4321 (ajanları canlı izle)
npm run check          # TESLİM ÖNCESİ ŞART: adlandırma + lint + format + proto build/test + game unit + build + tam gün testi
npm run repo:naming    # adlandırma ve belge düzeni denetimi (docs/repo-structure.md; -- --all ikinci dalga dahil)
npm run lint           # ESLint (game/, scripts/); legacy ve promo/ (kendi yapılandırması) hariç
npm run format         # Prettier --write (legacy, md, üretilmiş dosyalar hariç)
# pre-commit hook: değişen dosyalarda adlandırma + prettier + lint + typecheck (birkaç sn)

# Üretim oyunu
npm run game:dev       # http://localhost:5173 (geliştirme; telefonda yavaş)
npm run game:phone     # derlenmiş sürüm, iPhone'da aynı Wi‑Fi'den http://<mac-ip>:4173 (performans testi bununla)
npm run game:typecheck
npm run game:build     # game/dist/
npm run game:unit      # Vitest birim testleri
npm run game:test      # Phaser headless tam gün (önce game:build)
npm run game:export    # donmuş prototipten yalnızca sprite atlası (ADR 0010)
npm run game:icons     # PWA/ana ekran ikonları
npm run game:catalog   # oyun kataloğu (game bible) → docs/generated/catalog.html (tek dosya, gitignore'da)
npm run game:balance   # karakter güç dengesi botu (önce game:dev); P=pinar N=32 K=2.5
npm run balance:gate   # denge kapısı: profil × tempo bot koşusu, hedef dışı → kırmızı (check'e girmez; ~3 dk, --full)
npm run game:ios       # web build + Capacitor iOS'a kopyala (sonra: npm run game:ios:open → Xcode)

# Dondurulmuş prototip (legacy/prototype-v2)
npm run proto:build    # = python3 legacy/prototype-v2/src/build.py → legacy/prototype-v2/index.html (çıktı değişmemeli)
npm run proto:test     # 4 testi çalıştırır, "ERR []" + çıkış 0 arar; başarısızı 1 kez tekrar dener (FLAKY yazar)
npm run proto:test -- v3t --no-retry --verbose   # tek test, tekrar yok, tam çıktı
npm run proto:serve    # prototipi http://localhost:8124'te sun (uygulama içi önizleme)
#   v2t tam gün · v3t meta döngü (5 gün + dükkân + kaybetme) · v4t silah/evrim/boss · v5t metrobüs eğitimi
# Ekran görüntüleri legacy/prototype-v2/tests/*.png (gitignore'da)
```

Testlerde sabit süre bütçesi kullanma: Kilitçioğlu (`m55`) saati durdurabilir, gün bitene kadar simüle et (`v3t` böyle).

## 4. Kod tabanları ve strateji

- **game/** tek kaynaktır: oyun kodu, veri (`game/src/data/*.json`, elle düzenlenir), ara sahne çizimleri (`game/src/art/cutscenes.js`) ve yeni görseller (`game/src/ui/pixelkit.ts` ile kodla ya da artist atlası). Capacitor ile iOS/Android.
- **legacy/** DONDURULDU (ADR 0010, 0011): referans olarak durur, içi değiştirilmez. Prototip kendi ara sahne kopyasını (`legacy/shared/`) derler; oyundaki değişiklik prototipi etkilemez.
- Atlas: `npm run game:export` donmuş prototipten yalnızca sprite atlasını üretir (`--data` verileri de prototipten ezer; kullanma). Yeni içerik ve denge değişikliği doğrudan JSON'da, mizah satırları `/gameOffice-line` ile önce `approvals/`'a, CEO ikinci göz onayından sonra JSON'a (Cenk'e raporlanır).

## 5. Kurallar (kırmızı çizgiler; değiştirme, önce Cenk'e sor)

**Metin onayı (2026-12-01):** yeni mizah satırını Narrative yazar (taslak `docs/production/approvals/`'da, commit edilmeden), CEO ikinci göz olarak onaylar (kurallar + ton + tekrar), oyuna girer; Cenk'e raporda kısa liste + onay dosyası yolu. Aşağıdaki kırmızı çizgilere değen ya da sınırda kalan içerik (kimlik/bölge/beden/cinsiyet çağrışımı, gerçek kişi/marka şüphesi, mağaza riski) Cenk'e sorulur. Ekip kuralı: `docs/production/team-charter.md`.

**Mizah ve içerik**
- Hedef sistem ve kurum (toplantı, onay zinciri, performans eğrisi, torpil), kimlik DEĞİL. Etnik, dini, cinsiyet, engellilik esprisi yok.
- Gerçek kişi, politikacı, parti, şirket veya marka adı yok (LinkedIn/WhatsApp gibi genel platform göndermeleri prototipte var; mağaza öncesi hukuki gözden geçirme açık soru).
- Personalar gerçek iş arkadaşlarından esinlenmiş olabilir → mağazaya çıkmadan önce yazılı onay.
- Satırlar kısa, deadpan, Türkçe. Kahraman bazen esprili cevap verir (`REPLY`, %40 şans, 7 sn cooldown).
- Persona adlandırma: lakap + isim ("Ice Latte Pınar", "EYT Mahmut"; "Buzlu" değil).

**Görsel**
- Stil: 1. Pixel art (karar verildi). İnsan sprite 40×34, 1 px outline `#15171c`, ışık sol üst. Detay: `docs/art/pixel-artist-brief.md`.
- Atlas kare adı: `<karakter>_<anim>_<i>` / `<sprite>_<i>`. Pixel artist çizimleri aynı adlarla gelir.
- Her zaman tam sayı ölçek; `image-rendering: pixelated`; yumuşatma kapalı.
- Boss her zaman fark edilir olmalı: intro kartı + slow-mo, renkli zemin halkası, ekran dışı ok + mesafe.
- Level-up açılırken takılma olmamalı: overlay açıkken dünya render'ı dondurulur, `backdrop-filter` yok.

**Kod**
- Her değişiklikten sonra `npm run check`; yeşil olmadan teslim etme.
- **Test ederken ses yok** (Cenk'i çok rahatsız ediyor): `?test`/`?silent` modunda oyun sessizdir (`Audio.silent`), Chromium'a `--mute-audio`. Tarayıcı/simülatörde oyunu açınca önce `of_mute=1`, iş bitince sekmeyi kapat.
- Klasöre özel kurallar: `game/CLAUDE.md`, `docs/CLAUDE.md`, `legacy/CLAUDE.md` (o klasörde çalışırken otomatik yüklenir).

## 6. Verilmiş kararlar

Dünya ve karakter kanonunun tamamı (görünüm ayrıntıları, hikâye yayı): `docs/narrative/story-bible.md`. Değişirse ikisini birlikte güncelle.


- Ad: OF!İŞ; slogan "Beyaz yaka paça hayatta kal."; stil pixel art; mentor/gizli karakter/çaycı = Murat Bey (45; "abim" der, Pınar'a "ablacım" der (istisna, Cenk 2026-12-12), "evladım" demez; Serkan'la sevgi-nefret, kulağa dedikodu fısıldar).
- **Bütün personalar baştan herkese açık** (Cenk 2026-12-24 "Evet, hepsi açılsın"; Murat Bey dahil). Tek ayar `goals.json openRoster`; `?locks` eski kilitleri test için geri getirir. Murat Bey'in imzası Tepsi Turu, ultisi Çay Molası. Boss adı "Hayro Şef" (bölge çağrışımı yok; eskiden "Urfalı Hayro Şef").
- Boss adları (Cenk 2026-12-13): Hayro Şef, İK, BEDO AI, CEO, Kilitçioğlu; iç id'ler kuyruk, can, bedo, gm, m55 (eski adlar: Performans Müdürü, AI Ajan Bedo, Genel Müdür, Son Dakika Müdürü). Diyalogda kısa "Bedo" doğal; tek İK vardır, o da boss; asıl CEO Murat Bey, sahadaki CEO vitrin.
- Ana personalar: Ice Latte Pınar (yeni mezun, siyah uzun saç + topuz, önü açık açık mavi çizgili oversize gömlek + beyaz tişört, koyu kot, kahverengi kürklü bot, çapraz kahve mini çanta, pembe telefon, elinde belirgin ice latte; büstte pembe kulaklık + pembe oje, sahada kulaklık yok; evde adsız, küçük, hafif tombul bir tekir kedisi var, Cenk 2026-12-12), EYT Mahmut (bilmiş, kaprisli; perdeleri inince kedi gibi; "evladım" demez; siyah saç, saç çizgisi önde, bıyık yok, kirli sakal, kilolu ve göbekli, ceket/yelek yok, uzun kollu gömlek, gazete — yaşlı görünmemeli; gazete yalnızca görünüm, silahı Faks Makinesi), Demirbaş İbrahim (şirketin demirbaşı yazılımcı, ~40, kısa saç, gözlük yok, açık mavi gömlek + açık kahve ceket; Legacy Kod) ve Hallederiz Serkan (kopil danışman, siyah saç, hafif sakal, gözlüklü, network/LinkedIn adamı; Kartvizit + kendine özel "Hallederiz").
- Şirket bir IT şirketi: Ataşehir, 24. kat, lakabı "Kartal Yuvası" (ADR 0008). Ofis dekoru, replikler ve yeni içerik bu konsepte göre.
- Kahraman duruma göre persona sesiyle kara ofis/IT mizahı yapar (`QUIP` durumları + `REPLY`); aynı satırı kısa sürede tekrar etmez.
- Diğer personalar (lakap + isim): Kurumsal Hüseyin, Lodos Erhan, Sensei Timur, Ajan Mehmet, Don Juan Nuri, Neyse Hale.
- BEDO AI (eski AI Ajan Bedo): korkulan AI; insansı android (2026-12-01, Cenk: "insana benzeyen robot, kafası robota benzesin"): insan bedeni, lacivert takım + mavi kurumsal kravat + yakada konuşma balonu rozeti; kafa açıkça makine (saçsız metal kafatası, panel ek yerleri, koyu göz bandında camgöbeği ışık yarıkları, hoparlör ızgarası ağız, kulak diskleri, halkalı boyun); yürür. Özgün tasarım, film/çizgi roman karakterine benzetilmez.
- Prolog = sabah 05:40 → metrobüs → plaza; kapanış = aynı yolun akşam versiyonu + farklı twistler, döngü başa bağlanır.
- Hafta yapısı Pazartesi–Cuma + hafta sonu dükkânı; kaybedince aynı gün tekrar (açık soru olarak duruyor).
- Teknoloji: Phaser 3 + Vite + TS, mobil paket için Capacitor.

## 7. Açık sorular (Cenk karar verecek)

Dil (TR + EN?), gelir modeli, yayıncı hesabı (kişisel / yeni şirket), pixel art üretimi (AI aracı mı freelance mı), hiciv dozunun sınırı, kaybedince gün ilerlesin mi, hafta 2+ zorluk eğrisi, kalan 3 personanın açılma ölçümü, Phaser'a geçişte prototipin dondurulma zamanı. Ayrıntı: `docs/design/gdd.md` → "Kararlar ve açık sorular".

## 8. Çalışma şekli

- Cenk Türkçe konuşur; teknik terimler İngilizce kalır (component, build, sprite…). Doğrudan cevap sever, uzun özet sevmez.
- Büyük değişiklikten önce kısa plan, sonra küçük commit'ler (Conventional Commits; scope alanı gösterir: `game`, `data`, `legacy`, `design`, `narrative`, `art`, `ux`, `qa`, `engineering`, `docs`, `ci`, `tools`, `repo` → `feat(game): …`, `docs(design): …`).
- GitHub: `tyro-tech/gameOfis` (Cenk'in kişisel hesabı, public; oyun GitHub Pages'te: https://tyro-tech.github.io/gameOfis/, `.github/workflows/pages.yml`). Yükleme **yalnızca tyro-tech** hesabıyla; şirket hesaplarıyla asla push/commit yok. Commit kimliği repo yerel ayarında: `tyro-tech <350435926+tyro-tech@users.noreply.github.com>`. Repo public: sır, anahtar, kişisel veri commit'leme.
- Yeni mekanik → doğrudan `game/`'de, Cenk telefonda oynar (`npm run game:phone`), onaylar. Büyük içerik planı: `docs/design/content-plan-v3.md`.
