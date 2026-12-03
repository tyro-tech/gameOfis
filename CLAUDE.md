# CLAUDE.md — OF!İŞ: Survivors

Bu dosya Claude Code oturumları için proje hafızasıdır. Her oturumun başında oku; kararlar değiştikçe güncelle.

## 1. Proje tek paragrafta

**OF!İŞ** ("Of, iş!") — slogan: *Beyaz yaka paça hayatta kal.* Uluslararası/mağaza adı: *OF!İŞ: Survivors* (Cenk 2026-12-02, "şimdilik"; eskiden *Plaza Survivors*).
Türk plaza hayatında (Ataşehir'de bir IT şirketi, 24. kat "Kartal Yuvası") geçen, Vampire Survivors tarzı, mobil öncelikli (iPhone dikey) bir roguelite. Tek parmakla sürükleyip yürürsün, saldırı otomatik, seviye atlayınca 3 karttan birini seçersin. Bir run = oyun içinde 09:00–18:00 mesai: varsayılan kısa mesai 5 dk, istenirse tam mesai 10 dk (2026-11-29 kararı; eskiden 15 dk). Ton: kara, kuru, İngiliz usulü, zeki ofis mizahı — ucuz/cıvık değil. Sahibi: Cenk (ürün sahibi, oyun tasarımı kararlarını o verir).

## 2. Repo yapısı (harita)

Tam harita, "nereye ne gider" tablosu ve adlandırma kuralları: **`docs/repo-structure.md`** (ADR 0011). Yeni dosya eklemeden önce oraya bak.

```
The Game/
├─ CLAUDE.md · README.md · package.json (npm workspace: game/)
├─ .claude/        settings.json (+ ofis hook'ları), launch.json, agents/ (ekip: 10 rol), commands/ (/gameOffice-ceo · -check · -export · -port · -line), skills/gameOffice-dialogue/
├─ .github/        workflows/pages.yml (main → GitHub Pages)      .githooks/  pre-commit
├─ scripts/        repo geneli araçlar (legacy prototip test koşucusu)
├─ game/           ÜRETİM OYUNU, tek kaynak: Phaser 3.90 + Vite 5 + TS 5 + Capacitor (kendi CLAUDE.md'si)
│  └─ src/{scenes,systems,ui,art,data,codex,platform,assets}/ · public/ · tests/ · tools/ · ios/
├─ studio/office/  SANAL OFİS: Kartal Yuvası canlı ekranı (npm run office → :4321), hook.mjs, say.mjs, roster.json
├─ promo/          tanıtım videosu (Remotion; kendi package.json'ı, workspace değil)
├─ legacy/         DONDURULMUŞ, değiştirilmez: prototype-v2/ (atlas kaynağı), sprite-engine/, shared/ (prototipin
│                  ara sahne kopyası), prototype-v1/, style-study.html
└─ docs/           stüdyo belgeleri (kendi CLAUDE.md'si: front matter + adlandırma)
   ├─ README.md          belge dizini              repo-structure.md   harita + kurallar
   ├─ decisions/         ADR'ler (NNNN-kebab-case.md)
   ├─ design/            GDD, sistemler, denge, içerik planı           (game-designer)
   ├─ narrative/         story-bible.md: dünya, karakter, yay        (narrative-designer)
   ├─ art/               artist brief, grafik yol haritası, işçilik  (artist)
   ├─ ux/                ekran tasarımları, playtests/                (ux-designer)
   ├─ qa/                sürüm kontrol listeleri                      (qa-engineer)
   ├─ engineering/       prensipler, teknik planlar                   (engineer)
   ├─ production/        team-charter.md (roller), history/, approvals/ (gitignore)   (producer)
   └─ generated/         araç çıktıları: catalog.html (gitignore)
```

**Adlandırma özeti:** dosya/klasör adları İngilizce kebab-case; içerik, kod yorumu ve oyun metni Türkçe. ADR `NNNN-kebab-case.md`, tarihli belge `YYYY-MM-DD-konu.md`, Phaser sahnesi `PascalCaseScene.ts`. `docs/` belgeleri front matter ile başlar (`title`, `owner`, `status`, `updated`).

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
npm run check          # TESLİM ÖNCESİ ŞART: lint + format + proto build/test + game unit + build + tam gün testi
npm run lint           # ESLint (game/, scripts/); legacy ve promo/ (kendi yapılandırması) hariç
npm run format         # Prettier --write (legacy, md, üretilmiş dosyalar hariç)
# pre-commit hook: değişen dosyalarda prettier + lint + typecheck (birkaç sn)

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

Testlerde sabit süre bütçesi kullanma: Son Dakika Müdürü saati durdurabilir, gün bitene kadar simüle et (`v3t` böyle).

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


- Ad: OF!İŞ; slogan "Beyaz yaka paça hayatta kal."; stil pixel art; mentor/gizli karakter/çaycı = Murat Bey (45; "abim" der, "evladım" demez; Serkan'la sevgi-nefret, kulağa dedikodu fısıldar).
- Murat Bey ilişkisi +10 olunca oynanabilir gizli persona açılır (Cenk 2026-12-03; imza Tepsi Turu, ulti Çay Molası). Boss adı "Hayro Şef" (bölge çağrışımı yok; eskiden "Urfalı Hayro Şef").
- Ana personalar: Ice Latte Pınar (yeni mezun, siyah uzun saç + topuz, önü açık açık mavi çizgili oversize gömlek + beyaz tişört, koyu kot, kahverengi kürklü bot, çapraz kahve mini çanta, pembe telefon, elinde belirgin ice latte; büstte pembe kulaklık + pembe oje, sahada kulaklık yok), EYT Mahmut (bilmiş, kaprisli; perdeleri inince kedi gibi; "evladım" demez; siyah saç, saç çizgisi önde, bıyık yok, kirli sakal, kilolu ve göbekli, ceket/yelek yok, uzun kollu gömlek, gazete — yaşlı görünmemeli; gazete yalnızca görünüm, silahı Faks Makinesi), Demirbaş İbrahim (şirketin demirbaşı yazılımcı, ~40, kısa saç, gözlük yok, açık mavi gömlek + açık kahve ceket; Legacy Kod) ve Hallederiz Serkan (kopil danışman, siyah saç, hafif sakal, gözlüklü, network/LinkedIn adamı; Kartvizit + kendine özel "Hallederiz").
- Şirket bir IT şirketi: Ataşehir, 24. kat, lakabı "Kartal Yuvası" (ADR 0008). Ofis dekoru, replikler ve yeni içerik bu konsepte göre.
- Kahraman duruma göre persona sesiyle kara ofis/IT mizahı yapar (`QUIP` durumları + `REPLY`); aynı satırı kısa sürede tekrar etmez.
- Açılacak personalar (lakap + isim): Kurumsal Hüseyin, Lodos Erhan, Sensei Timur, Ajan Mehmet, Don Juan Nuri, Neyse Hale.
- AI Ajan Bedo: korkulan AI; insansı android (2026-12-01, Cenk: "insana benzeyen robot, kafası robota benzesin"): insan bedeni, lacivert takım + mavi kurumsal kravat + yakada konuşma balonu rozeti; kafa açıkça makine (saçsız metal kafatası, panel ek yerleri, koyu göz bandında camgöbeği ışık yarıkları, hoparlör ızgarası ağız, kulak diskleri, halkalı boyun); yürür. Özgün tasarım, film/çizgi roman karakterine benzetilmez.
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
