# CLAUDE.md — OF!İŞ: Plaza Survivors

Bu dosya Claude Code oturumları için proje hafızasıdır. Her oturumun başında oku; kararlar değiştikçe güncelle.

## 1. Proje tek paragrafta

**OF!İŞ** ("Of, iş!") — slogan: *Beyaz yaka paça hayatta kal.* Uluslararası ad: *OF!İŞ: Plaza Survivors*.
Türk plaza hayatında (Ataşehir'de bir IT şirketi, 24. kat "Kartal Yuvası") geçen, Vampire Survivors tarzı, mobil öncelikli (iPhone dikey) bir roguelite. Tek parmakla sürükleyip yürürsün, saldırı otomatik, seviye atlayınca 3 karttan birini seçersin. Bir run = oyun içinde 09:00–18:00 mesai: varsayılan kısa mesai 5 dk, istenirse tam mesai 10 dk (2026-11-29 kararı; eskiden 15 dk). Ton: kara, kuru, İngiliz usulü, zeki ofis mizahı — ucuz/cıvık değil. Sahibi: Cenk (ürün sahibi, oyun tasarımı kararlarını o verir).

## 2. Repo yapısı

```
The Game/
├─ CLAUDE.md                 ← bu dosya (genel); alt klasörlerde ek CLAUDE.md'ler var
├─ README.md                 ← insanlar için kısa giriş
├─ package.json              ← kök script'ler + npm workspace (game/)
├─ .claude/                  ← settings.json (izinler), commands/ (/gameOffice-check /gameOffice-port /gameOffice-export /gameOffice-satir)
├─ scripts/                  ← run-proto-tests.mjs
├─ docs/
│  ├─ GDD.md                 ← Game Design Document (canlı sürüm: Claude Docs, link aşağıda)
│  ├─ ENGINEERING.md         ← mühendislik ve oyun geliştirme prensipleri
│  ├─ decisions/             ← ADR'ler: neden böyle karar verdik (NNNN-baslik.md)
│  ├─ PIXEL-ARTIST-BRIEF.md  ← dış pixel artist'e verilecek brief
│  └─ CLAUDE-CODE-KICKOFF.md ← ilk oturumun görev listesi (tarihsel)
├─ prototype-v2/             ← DONDURULMUŞ PROTOTİP (ADR 0010); referans, değiştirilmez
│  ├─ index.html             ← BUILD ÇIKTISI, elle düzenleme
│  ├─ src/v2-game.js         ← tüm oyun kodu (~120 KB, tek dosya)
│  ├─ src/v2-src.html        ← HTML iskelet + CSS (ekranlar, HUD, modal'lar)
│  ├─ src/build.py           ← derleyici: src + sprite-engine → index.html
│  └─ tests/v2t..v5t.js      ← headless Playwright testleri
├─ shared/cutscenes.js       ← ara sahne çizimleri: prototip build'i gömer, Phaser import eder (ADR 0009)
├─ sprite-engine/index.html  ← pixel sprite MOTORU (Buf, karakter çizimleri, FR animasyonları) — build bunu gömer
├─ game/                     ← ÜRETİM: Phaser 3.90 + Vite 5 + TypeScript 5 (kendi CLAUDE.md'si var)
├─ promo/                    ← tanıtım videosu (Remotion; kendi package.json'ı, workspace değil). Çizimler oyunun kodundan; README'de komutlar
└─ archive/                  ← dokunma: prototype-v1/, stiller.html (9 stil; karar: 1. Pixel art)
```

Canlı linkler (Cenk'in claude.ai hesabında):
- Oynanabilir prototip v2.4 (donduruldu, eski): https://claude.ai/artifact/6AejrMRWTWUbsHcdmRxyMN
- GDD (canlı doc): https://claude.ai/artifact/LYHjYAwkKheF9xYPrUX6GF
- Pixel Artist Brief (canlı doc): https://claude.ai/artifact/RmQ8V4RpNmPSvjKiQq6SQi

## 3. Komutlar

Hepsi repo kökünden. Kök `package.json` npm workspace'tir (`game/`), tek `node_modules` kökte durur. Node sürümü `.nvmrc` (24).

```bash
npm run setup          # bir kez: npm install + Playwright Chromium + pre-commit hook (.githooks)
npm run check          # TESLİM ÖNCESİ ŞART: lint + format + proto build/test + game unit + build + tam gün testi
npm run lint           # ESLint (game/, scripts/); prototip hariç
npm run format         # Prettier --write (prototip, md, üretilmiş JSON hariç)
# pre-commit hook: değişen dosyalarda prettier + lint + typecheck (birkaç sn)

# Prototip
npm run proto:build    # = python3 prototype-v2/src/build.py → prototype-v2/index.html
npm run proto:test     # 4 testi çalıştırır, "ERR []" + çıkış 0 arar; başarısızı 1 kez tekrar dener (FLAKY yazar)
npm run proto:test -- v3t --no-retry --verbose   # tek test, tekrar yok, tam çıktı
open prototype-v2/index.html                     # tarayıcıda oyna (mobil görünüm: DevTools device mode)
#   v2t tam gün, iki persona, normal + kısa mesai
#   v3t meta döngü: 5 gün + hafta sonu dükkânı + kart yenileme + kaybetme
#   v4t yeni içerik: tüm yeni silahlar/evrimler, Performans Müdürü (eski Çan Eğrisi), Son Dakika Müdürü
#   v5t metrobüs eğitimi akışı
# Ekran görüntüleri prototype-v2/tests/*.png (gitignore'da)

# Üretim oyunu
npm run game:dev       # http://localhost:5173 (geliştirme; telefonda yavaş)
npm run game:phone     # derlenmiş sürüm, iPhone'da aynı Wi‑Fi'den http://<mac-ip>:4173 (performans testi bununla)
npm run game:typecheck
npm run game:build     # game/dist/
npm run game:unit      # Vitest birim testleri
npm run game:test      # Phaser headless tam gün (önce game:build)
npm run game:export    # donmuş prototipten yalnızca sprite atlası (ADR 0010)
npm run game:icons     # PWA/ana ekran ikonları (atlas'tan)
npm run game:katalog   # oyun kataloğu (game bible) → docs/KATALOG.html: tüm karakter/NPC/düşman/boss/silah, görselleriyle (tek dosya, gitignore'da)
npm run game:balance   # karakter güç dengesi botu (önce game:dev); P=pinar N=32 K=2.5
npm run game:ios       # web build + Capacitor iOS'a kopyala (sonra: npm run game:ios:open → Xcode)
npm run proto:serve    # prototipi http://localhost:8124'te sun (uygulama içi önizleme)
```

Testlerde sabit süre bütçesi kullanma: Son Dakika Müdürü saati durdurabilir, gün bitene kadar simüle et (`v3t` böyle).

## 4. İki kod tabanı ve strateji

- **prototype-v2** DONDURULDU (ADR 0010, 2026-11-29): referans olarak durur, değiştirilmez.
- **game/** tek kaynaktır: oyun kodu, veri (`game/src/data/*.json`, elle düzenlenir) ve yeni görseller (`game/src/ui/pixelkit.ts` ile kodla ya da artist atlası). Capacitor ile iOS/Android.
- Atlas: `npm run game:export` donmuş prototipten yalnızca sprite atlasını üretir (`--data` verileri de prototipten ezer; kullanma). Yeni içerik ve denge değişikliği doğrudan JSON'da, mizah satırları `/gameOffice-satir` ile önce Cenk'e.

## 5. Kurallar (değiştirme, önce Cenk'e sor)

**Mizah ve içerik**
- Hedef sistem ve kurum (toplantı, onay zinciri, performans eğrisi, torpil), kimlik DEĞİL. Etnik, dini, cinsiyet, engellilik esprisi yok.
- Gerçek kişi, politikacı, parti, şirket veya marka adı yok (LinkedIn/WhatsApp gibi genel platform göndermeleri prototipte var; mağaza öncesi hukuki gözden geçirme açık soru).
- Personalar gerçek iş arkadaşlarından esinlenmiş olabilir → mağazaya çıkmadan önce yazılı onay.
- Satırlar kısa, deadpan, Türkçe. Kahraman bazen esprili cevap verir (`REPLY`, %40 şans, 7 sn cooldown).
- Persona adlandırma: lakap + isim ("Ice Latte Pınar", "EYT Mahmut"; "Buzlu" değil).

**Görsel**
- Stil: 1. Pixel art (karar verildi). İnsan sprite 40×34, 1 px outline `#15171c`, ışık sol üst. Detay: `docs/PIXEL-ARTIST-BRIEF.md`.
- Atlas kare adı: `<karakter>_<anim>_<i>` / `<sprite>_<i>`. Pixel artist çizimleri aynı adlarla gelir.
- Her zaman tam sayı ölçek; `image-rendering: pixelated`; yumuşatma kapalı.
- Boss her zaman fark edilir olmalı: intro kartı + slow-mo, renkli zemin halkası, ekran dışı ok + mesafe.
- Level-up açılırken takılma olmamalı: overlay açıkken dünya render'ı dondurulur, `backdrop-filter` yok.

**Kod**
- Her değişiklikten sonra `npm run check`; yeşil olmadan teslim etme.
- **Test ederken ses yok** (Cenk'i çok rahatsız ediyor): `?test`/`?silent` modunda oyun sessizdir (`Audio.silent`), Chromium'a `--mute-audio`. Tarayıcı/simülatörde oyunu açınca önce `of_mute=1`, iş bitince sekmeyi kapat.
- Klasöre özel kurallar: `prototype-v2/CLAUDE.md`, `game/CLAUDE.md` (o klasörde çalışırken otomatik yüklenir).

## 6. Verilmiş kararlar

- Ad: OF!İŞ; slogan "Beyaz yaka paça hayatta kal."; stil pixel art; mentor/gizli karakter/çaycı = Murat Bey (45; "abim" der, "evladım" demez; Serkan'la sevgi-nefret, kulağa dedikodu fısıldar).
- Ana personalar: Ice Latte Pınar (yeni mezun, siyah saç, pembe telefon, kahverengi kürklü bot, elinde belirgin ice latte), EYT Mahmut (bilmiş, kaprisli; perdeleri inince kedi gibi; "evladım" demez; siyah saç, saç çizgisi önde, bıyık yok, kirli sakal, kilolu ve göbekli, ceket/yelek yok, uzun kollu gömlek, gazete — yaşlı görünmemeli; gazete yalnızca görünüm, silahı Faks Makinesi), Demirbaş İbrahim (şirketin demirbaşı yazılımcı, ~40, kısa saç, gözlük yok, açık mavi gömlek + açık kahve ceket; Legacy Kod) ve Hallederiz Serkan (kopil danışman, siyah saç, hafif sakal, gözlüklü, network/LinkedIn adamı; Kartvizit + kendine özel "Hallederiz").
- Şirket bir IT şirketi: Ataşehir, 24. kat, lakabı "Kartal Yuvası" (ADR 0008). Ofis dekoru, replikler ve yeni içerik bu konsepte göre.
- Kahraman duruma göre persona sesiyle kara ofis/IT mizahı yapar (`QUIP` durumları + `REPLY`); aynı satırı kısa sürede tekrar etmez.
- Açılacak personalar (lakap + isim): Kurumsal Hüseyin, Lodos Erhan, Sensei Timur, Ajan Mehmet, Don Juan Nuri, Neyse Hale.
- AI Ajan Bedo: korkulan AI; insansı android (2026-12-01, Cenk: "insana benzeyen robot, kafası robota benzesin"): insan bedeni, lacivert takım + mavi kurumsal kravat + yakada konuşma balonu rozeti; kafa açıkça makine (saçsız metal kafatası, panel ek yerleri, koyu göz bandında camgöbeği ışık yarıkları, hoparlör ızgarası ağız, kulak diskleri, halkalı boyun); yürür. Özgün tasarım, film/çizgi roman karakterine benzetilmez.
- Prolog = sabah 05:40 → metrobüs → plaza; kapanış = aynı yolun akşam versiyonu + farklı twistler, döngü başa bağlanır.
- Hafta yapısı Pazartesi–Cuma + hafta sonu dükkânı; kaybedince aynı gün tekrar (açık soru olarak duruyor).
- Teknoloji: Phaser 3 + Vite + TS, mobil paket için Capacitor.

## 7. Açık sorular (Cenk karar verecek)

Dil (TR + EN?), gelir modeli, yayıncı hesabı (kişisel / yeni şirket), pixel art üretimi (AI aracı mı freelance mı), hiciv dozunun sınırı, kaybedince gün ilerlesin mi, hafta 2+ zorluk eğrisi, kalan 3 personanın açılma ölçümü, Phaser'a geçişte prototipin dondurulma zamanı. Ayrıntı: `docs/GDD.md` → "Kararlar ve açık sorular".

## 8. Çalışma şekli

- Cenk Türkçe konuşur; teknik terimler İngilizce kalır (component, build, sprite…). Doğrudan cevap sever, uzun özet sevmez.
- Büyük değişiklikten önce kısa plan, sonra küçük commit'ler (Conventional Commits: `feat(game): …`, `fix(proto): …`).
- GitHub: `tyro-tech/gameOfis` (Cenk'in kişisel hesabı, public; oyun GitHub Pages'te: https://tyro-tech.github.io/gameOfis/, `.github/workflows/pages.yml`). Yükleme **yalnızca tyro-tech** hesabıyla; şirket hesaplarıyla asla push/commit yok. Commit kimliği repo yerel ayarında: `tyro-tech <350435926+tyro-tech@users.noreply.github.com>`. Repo public: sır, anahtar, kişisel veri commit'leme.
- Yeni mekanik → doğrudan `game/`'de, Cenk telefonda oynar (`npm run game:phone`), onaylar. Büyük içerik planı: `docs/PLAN-ICERIK-V3.md`.
