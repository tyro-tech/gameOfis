---
title: Repo yapısı ve adlandırma standardı
owner: producer
status: living
updated: 2026-12-12
---

# Repo yapısı ve adlandırma standardı

**Tek doğru kaynak.** Yeni dosya, belge ya da klasör eklemeden önce burada yerini ve adını bul. Kararlar: ADR 0011 (yapı), ADR 0015 (standart + denetim), ADR 0014 (platform). Kimin neye yazdığı: [`production/team-charter.md`](production/team-charter.md).

Kural kodda da yaşar: `scripts/check-naming.mjs` (`npm run repo:naming`; `npm run check` ve pre-commit hook'ta). Bu belge ile denetleyici ayrışırsa ikisi aynı commit'te düzeltilir (önce belge, sonra `check-naming.mjs` + `check-naming.test.mjs`).

## 1. Harita

```
The Game/
├─ CLAUDE.md · README.md     proje hafızası (kısa: kural + işaretçi) · insanlar için giriş
├─ package.json              kök script'ler + npm workspace (game/); tek node_modules kökte
├─ .claude/                  Claude Code: settings.json, launch.json, agents/<role>.md, commands/gameOffice-<verb>.md,
│                            skills/gameOffice-<noun>/SKILL.md, rules/<konu>.md (paths: ile klasöre özel kural),
│                            checkpoints/ (oturum başına, gitignore)
├─ .github/                  workflows/pages.yml (main → GitHub Pages), readme/ (README görselleri)
├─ .githooks/pre-commit      adlandırma (--staged) + prettier + lint + typecheck
├─ scripts/                  repo geneli araçlar + testleri: check-naming.mjs (+ naming-allowlist.json), run-proto-tests.mjs, session-checkpoint.mjs (SessionStart hook)
│
├─ game/                     ÜRETİM OYUNU, tek kaynak (Phaser 3 + Vite + TS + Capacitor); kendi CLAUDE.md'si
│  ├─ src/
│  │  ├─ main.ts             Phaser config, sahne sırası
│  │  ├─ scenes/             Phaser sahneleri: <Ad>Scene.ts
│  │  ├─ systems/            saf oyun sistemleri (simülasyon, meta, konuşma…) + yanında *.test.ts
│  │  ├─ ui/                 arayüz bileşenleri, düzen (layout.ts), pixelkit, tema, kodla çizilen UI sanatı
│  │  ├─ art/                kodla çizilen sahne sanatı (ara sahneler, kadro, palet; cutscenes.js)
│  │  │  └─ sprites/         elle çizilmiş atlas kareleri; export sonrası atlasa geri konur (tools/sprite-overrides.mjs)
│  │  ├─ data/               OYUN VERİSİ: metin + denge JSON'ları (elle) + index.ts tipler
│  │  ├─ platform/           platform servisleri arayüzü (ekran, güvenli alan, haptik, güncelleme…; ADR 0014)
│  │  ├─ codex/              oyun kataloğu üreticisi
│  │  └─ assets/             audio/ (+ SOURCES.md lisans), fonts/
│  ├─ public/                atlas (assets/sprites.*), ikonlar, manifest, service worker (üretilmiş, elle değil)
│  ├─ tests/                 Playwright headless testler (*.mjs; npm run game:test)
│  ├─ tools/                 Node araçları: export, ikon, font, denge botu, katalog, kare çekimi (*-shots.mjs)
│  │  └─ playtests/          tek seferlik kayıt üreticileri: YYYY-MM-DD-konu-<eylem>.mjs (çıktısı docs/…/playtests/)
│  └─ ios/                   Capacitor iOS projesi (Xcode adları; denetim dışı)
│
├─ studio/office/            SANAL OFİS (npm run office): server, hook, say, roster
├─ promo/                    tanıtım videosu (Remotion; kendi package.json + ESLint, workspace değil)
├─ legacy/                   DONDURULMUŞ, değiştirilmez, denetim dışı (ADR 0010, 0011)
│
└─ docs/                     STÜDYO BELGELERİ (disipline göre); kendi CLAUDE.md'si
   ├─ README.md              belge dizini (her belgenin satırı burada ya da klasör README'sinde)
   ├─ repo-structure.md      bu dosya
   ├─ decisions/             ADR: NNNN-kebab-case.md + README.md (tablo)
   ├─ design/                GDD, sistemler, denge, ekonomi, içerik planı; research/ (Ar-Ge, README dizinli)
   ├─ narrative/             hikâye, dünya ve karakter kanonu
   ├─ art/                   art bible, brief, yol haritası; reviews/ (görsel inceleme kareleri, README dizinli)
   ├─ ux/                    ekran tasarımları, şartnameler; playtests/ (playtest + önizleme kayıtları, README dizinli)
   ├─ qa/                    test stratejisi, sürüm kontrol listeleri, hata raporları
   ├─ engineering/           mimari, prensipler, teknik planlar, platform matrisi
   ├─ production/            ekip, yol haritası, planlar; history/; approvals/ (commit edilmez)
   └─ generated/             araç çıktıları (catalog.html; commit edilmez)
```

## 2. Nereye ne gider

| Ne ekliyorsun | Nereye | Ad kalıbı |
| --- | --- | --- |
| Mekanik, sistem, denge, ekonomi | `docs/design/` (+ sayılar `game/src/data/*.json`) | `konu.md`, sürümlü `konu-vN.md` |
| Ar-Ge raporu | `docs/design/research/` + README satırı | `YYYY-MM-DD-konu.md` |
| Hikâye, karakter, ton | `docs/narrative/` (+ satırlar JSON'da, ses kitabı `.claude/skills/gameOffice-dialogue/`) | `konu.md` |
| Görsel stil, sprite kuralı, artist notu | `docs/art/` | `konu.md` / `YYYY-MM-DD-konu.md` + `YYYY-MM-DD-konu/` |
| Görsel önce/sonra kareleri | `docs/art/reviews/YYYY-MM-DD-konu/` + `reviews/README.md` satırı | kareler `[a-z0-9._-]` |
| Ekran akışı, HUD, onboarding şartnamesi | `docs/ux/` | `konu.md` |
| Playtest raporu, ekran önizlemesi (mock, kare) | `docs/ux/playtests/` + `playtests/README.md` satırı | `YYYY-MM-DD-konu.md` ve/veya `YYYY-MM-DD-konu/` |
| Test planı, kontrol listesi, hata raporu | `docs/qa/` | `konu.md` / `YYYY-MM-DD-konu.md` |
| Mimari, teknik plan, uygulama notu | `docs/engineering/` | `konu.md` / `YYYY-MM-DD-konu.md` |
| "Neden böyle?" (değişmez karar) | `docs/decisions/` + README tablosu satırı | `NNNN-kebab-case.md` |
| Plan, roller, süreç | `docs/production/` | `konu.md` / `YYYY-MM-DD-konu.md` |
| Onay bekleyen metin | `docs/production/approvals/` (commit edilmez) | `YYYY-MM-DD-konu.md` |
| Oyun kodu | `game/src/<klasör>/` (kural `game/CLAUDE.md`) | §3 |
| Platforma özel kod (Capacitor, `navigator`, depolama) | yalnız `game/src/platform/` (ADR 0014) | `servis.ts` |
| Oyun verisi | `game/src/data/` + tip `data/index.ts` | `konu.json` |
| Oyuna ait araç, kare çekimi | `game/tools/` | `eylem-nesne.mjs`, `konu-shots.mjs` |
| Belgeye bağlı tek seferlik üretici (mock render) | `game/tools/playtests/` | `YYYY-MM-DD-konu-eylem.mjs` |
| Repo geneli araç | `scripts/` (+ yanında `*.test.mjs`) | `eylem-nesne.mjs` |
| Headless oyun testi | `game/tests/` | `konu.mjs` |
| Pazarlama (video, mağaza görseli) | `promo/` | §3 |

**Asla:** `docs/` altında çalıştırılabilir kod; kökte ya da `docs/` kökünde yeni belge; `legacy/` içinde değişiklik; onaysız metin repoda (approvals dışında).

## 3. Adlandırma

### 3.1 İlke
- Dosya ve klasör adları **İngilizce**, **ASCII** (`[A-Za-z0-9._-]`; Türkçe karakter, boşluk yok). İçerik, kod yorumu, oyun metni Türkçe.
- Varsayılan kalıp **kebab-case**: küçük harf, kelimeler tire ile; noktalı ekler serbest (`vite.config.ts`, `agenda.qa.test.ts`).
- Ad içeriği anlatır; plan kod adı (`faz2`) değil (mevcutlar ikinci dalga).

### 3.2 Tablo

| Tür | Kalıp | Örnek |
| --- | --- | --- |
| Klasör | `kebab-case` | `game/src/platform/`, `docs/ux/playtests/` |
| TS/JS modülü (`game/src/**`, sahne hariç) | `kebab-case.ts` | `vfx-art.ts`, `speech-ctx.ts`, `goals-art.ts` |
| Phaser sahnesi | `PascalCaseScene.ts` | `HeroIntroScene.ts` |
| Birim testi | yanında `<modül>.test.ts`; QA kapı testi `<modül>.qa.test.ts` | `layout.test.ts`, `ulti.qa.test.ts` |
| Tip bildirimi | `<modül>.d.ts` | `cutscenes.d.ts` |
| Oyun verisi | `game/src/data/kebab-case.json` | `dossier.json`, `evening-friday.json` |
| Ses dosyası | ses anahtarı = dosya adı, `snake_case` serbest | `hit.wav`, `mus_boss.mp3` |
| Font, görsel varlık | `kebab-case.ext` | `of-digits.ttf`, `apple-touch-icon.png` |
| Node aracı / betik | `kebab-case.mjs` (fiil-nesne) | `make-icons.mjs`, `check-naming.mjs` |
| Kare çekim aracı | `<konu>-shots.mjs` | `layout-shots.mjs` |
| Headless test | `game/tests/<konu>.mjs` | `day.mjs` |
| Belge | `kebab-case.md` | `layout-system.md` |
| Tarihli belge | `YYYY-MM-DD-konu.md` | `2026-12-03-faz-e.md` |
| Belge eki klasörü | `YYYY-MM-DD-konu/` (aynı adlı `.md` ya da README satırı linkler) | `2026-12-03-painted-icon/` |
| Ek dosyası (kare, mock) | küçük harf ASCII `[a-z0-9._-]`; karşılaştırmada `before-`/`after-` öneki | `after-pc1920-cards.png`, `mock.html` |
| Sürümlü plan | `konu-vN.md` | `content-plan-v3.md` |
| ADR | `docs/decisions/NNNN-kebab-case.md` | `0014-platform-strategy.md` |
| Geleneksel büyük harf | yalnız `README.md`, `CLAUDE.md`, `SKILL.md`, `SOURCES.md`, `THIRD_PARTY_NOTICES.md`, `LICENSE`, `CHANGELOG.md` | |
| Claude komutu | `.claude/commands/gameOffice-<english-verb>.md` | `gameOffice-check.md` |
| Claude skill'i | `.claude/skills/gameOffice-<english-noun>/SKILL.md` | `gameOffice-dialogue/` |
| Dış skill (skills.sh) | `npx skills add <kaynak> -s <ad> -a claude-code --copy` ile `.claude/skills/<kaynaktaki-ad>/`; kök `skills-lock.json` kaydı şart, adı değiştirilmez, içi elle düzenlenmez (`npx skills update`) | `game-feel/` |
| Claude ajanı | `.claude/agents/<role>.md` (charter rol adı) | `qa-engineer.md` |
| Klasöre özel Claude kuralı | `.claude/rules/<konu>.md`, front matter `paths:` glob listesi; kök CLAUDE.md'yi tekrar etmez, işaret eder | `game-data.md` |
| Remotion bileşeni / sahnesi | `promo/src/**/PascalCase.tsx`; yardımcı `promo/src/lib/kebab-case.ts(x)` | `ColdOpen.tsx`, `lib/beat.ts` |
| Atlas karesi (dosya değil, anahtar) | `<karakter>_<anim>_<i>` / `<sprite>_<i>` | `pinar_walk_0` |
| Elle çizilmiş atlas karesi (export override) | `game/src/art/sprites/<karakter>/<kare-anahtarı>.png` (snake_case serbest) | `pinar/pinar_walk_0.png` |
| npm script'i | `alan:eylem` | `game:build`, `repo:naming` |
| Dal | `<rol>/<konu>` (oturum: `claude/<konu>`) | `engineer/repo-standard` |

### 3.3 Önekler
- `gameOffice-`: projeye ait Claude komutu ve skill'i (genel komutlardan ayırır). Dış skill'ler (skills.sh, `skills-lock.json`) önek almaz.
- `YYYY-MM-DD-`: zamana bağlı kayıt (playtest, onay, uygulama notu, Ar-Ge). Zamansız, güncel tutulan belge öneksiz.
- `NNNN-`: yalnız ADR.
- `before-` / `after-`: önce/sonra karesi (Türkçe `once-`/`sonra-` değil; eski kayıtlar olduğu gibi kalır).
- Dosya adında rol/kişi öneki yok (sahip front matter'da).

### 3.4 Sözlük: dosya adında kalabilen oyun içi özel adlar
Oyuncunun ekranda gördüğü ve kodda aynı adla geçen terimler ASCII olarak kalır (ortak dil): persona/boss adları (`pinar`, `mahmut`, `ibrahim`, `serkan`, `murat`, `bedo`, `hayro`…), mekanikler (`muhabbet` NPC sohbeti, `tadil` silah tadili, `ulti`, `sicil`, `ozluk`, `tutanak`), para birimi (`lira`), plan kod adı `faz` (mevcutlar; yeni dosyada içerik adı). Genel Türkçe kelime (`once`, `sonra`, `onay`, `rakam`, `ayarlar`, `ekran`, `yeni`…) adda olmaz; denetleyici listesi `TR_WORDS`.

## 4. Belge kuralları (docs/)

- **Front matter** (ADR'ler ve `CLAUDE.md` hariç her `.md`):

```yaml
---
title: Kısa başlık
owner: game-designer   # producer | game-designer | narrative-designer | artist | engineer | ux-designer | qa-engineer | release-engineer | marketing-lead | research-analyst
status: living         # living | draft | approved | historical | superseded
updated: 2026-12-12
---
```

  `living` güncel tutulur · `draft` öneri, onay bekler · `approved` onaylandı · `historical` iş bitti, kayıt · `superseded` yerine başkası geldi (gövdede link). İçerik değişince `updated`.
- **Dizin:** her belge `docs/README.md`'de ya da kendi klasörünün (veya üst klasörün) `README.md`'sinde adıyla anılır. ADR `decisions/README.md` tablosunda numarasıyla (`| NNNN |`).
- **Ekler:** belgenin kareleri/mock'u aynı adlı tarihli klasörde (`2026-12-03-konu.md` + `2026-12-03-konu/`); klasör en az bir belgeden (ya da `playtests/README.md`, `art/reviews/README.md` satırından) linklenir.
- **Yer:** `docs/` kökünde yalnız `README.md`, `CLAUDE.md`, `repo-structure.md`. Alanlar: `decisions, design, narrative, art, ux, qa, engineering, production, generated`. Tarihsiz alt klasör yalnız `design/research`, `ux/playtests`, `art/reviews`, `production/history`.
- **Taşıma/yeniden adlandırma:** `git mv`, sonra `git grep <eski-ad>` ile tüm referanslar (import, yorum, JSON `_` alanı, CLAUDE.md, skill/komut, launch.json, workflow). Tamamlanan plan silinmez, `status: historical`.

## 5. Denetim ve izin listesi

| Kural | Ne yakalar |
| --- | --- |
| `ascii` | Türkçe karakter, boşluk |
| `dir-name`, `file-name` | §3.2 kalıbı dışı ad |
| `tr-word` | adda genel Türkçe kelime (§3.4) |
| `date` | bozuk tarihli ad (`2026-12-1-…`, geçersiz ay/gün) |
| `docs-place` | docs kökünde belge, tanımsız alan, tarihsiz ek klasörü |
| `docs-code` | `docs/` altında `.mjs/.js/.ts/.py/.sh` |
| `front-matter` | eksik/geçersiz front matter |
| `docs-index` | dizinde satırı olmayan belge / ADR |
| `docs-attach` | hiçbir belgeden linklenmeyen ek klasörü |

- `npm run repo:naming`: tüm izlenen + yeni (gitignore dışı) dosyalar; `-- --all` izinlileri de yazar. Pre-commit: `--staged`, yalnız commit'e girenler.
- **İzin listesi** `scripts/naming-allowlist.json`: yalnız paralel dalın dokunduğu "ikinci dalga" dosyalar, nedeniyle. Dal birleşince yeniden adlandır, satırı sil; var olmayan yol listede kalırsa denetim kırmızı. Yeni dosya listeye girmez.
- Denetim dışı: `legacy/`, `game/ios/`, `docs/generated/`, `docs/production/approvals/`, `node_modules`.

## 6. Commit, dal, dokunma listesi

- Conventional Commits; scope alanı gösterir: `game`, `data`, `legacy`, `design`, `narrative`, `art`, `ux`, `qa`, `engineering`, `docs`, `ci`, `tools`, `repo`. Örnek: `feat(game): …`, `docs(design): …`, `chore(repo): …`.
- Push yalnız tyro-tech hesabıyla, önce `git fetch` + `origin/main` birleştirme (ADR 0012). Her değişiklikten sonra `npm run check` yeşil.
- Dokunma: `legacy/**` (değiştirilmez; `npm run proto:build` çıktısı aynı kalmalı) · `game/public/assets/sprites.*` (yalnız `npm run game:export` ya da artist atlası) · `docs/production/approvals/`, `docs/generated/` (commit edilmez).
