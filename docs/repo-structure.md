---
title: Repo yapısı ve adlandırma kuralları
owner: producer
status: living
updated: 2026-12-01
---

# Repo yapısı ve adlandırma kuralları

Yeni bir dosya, belge ya da klasör eklemeden önce burada yerini bul. Karar: ADR 0011. Kimin neye sahip olduğu: [`production/team-charter.md`](production/team-charter.md).

## 1. Harita

```
The Game/
├─ CLAUDE.md                 Claude oturumları için proje hafızası (kurallar + harita)
├─ README.md                 insanlar için kısa giriş
├─ package.json              kök script'ler + npm workspace (game/); tek node_modules kökte
├─ .claude/                  Claude Code: settings.json (+ ofis hook'ları), agents/ (ekip), commands/, skills/, launch.json
├─ .github/workflows/        pages.yml: main → GitHub Pages
├─ .githooks/                pre-commit (prettier + lint + typecheck)
├─ scripts/                  kök araçları (legacy prototip test koşucusu)
│
├─ game/                     ÜRETİM OYUNU — tek kaynak (Phaser 3 + Vite + TS + Capacitor)
│  ├─ CLAUDE.md              oyun mimarisi ve kod kuralları
│  ├─ src/
│  │  ├─ main.ts             Phaser config, sahne sırası
│  │  ├─ scenes/             Phaser sahneleri (PascalCase: BootScene, GameScene…)
│  │  ├─ systems/            saf oyun sistemleri (simülasyon, meta, konuşma…) + *.test.ts
│  │  ├─ ui/                 arayüz bileşenleri, pixelkit, tema
│  │  ├─ art/                kodla çizilen sanat (sahneler, kadro, palet, cutscenes.js)
│  │  ├─ data/               OYUN VERİSİ: metin + denge JSON'ları (elle düzenlenir) + index.ts tipler
│  │  ├─ codex/              oyun kataloğu üreticisi
│  │  ├─ platform/           cihaz: güvenli alan, titreşim, ekran
│  │  └─ assets/audio/       ses dosyaları + SOURCES.md (lisans)
│  ├─ public/                atlas (sprites.png/json), ikonlar, manifest, service worker
│  ├─ tests/                 Playwright tam gün testi (day.mjs)
│  ├─ tools/                 Node araçları: atlas export, ikon, palet, denge botu, katalog
│  └─ ios/                   Capacitor iOS projesi
│
├─ studio/office/            SANAL OFİS: Kartal Yuvası canlı ekranı (npm run office), hook.mjs, say.mjs, roster.json
│
├─ promo/                    tanıtım videosu (Remotion; kendi package.json'ı ve ESLint'i, workspace değil)
│
├─ legacy/                   DONDURULMUŞ — referans, değiştirilmez (ADR 0010, 0011)
│  ├─ prototype-v2/          tek HTML prototip (atlas kaynağı); kendi CLAUDE.md'si tarihsel
│  ├─ sprite-engine/         prototipin gömdüğü pixel sprite motoru
│  ├─ shared/cutscenes.js    prototipin derlediği ara sahne kopyası (canlısı game/src/art/)
│  ├─ prototype-v1/          ilk prototip
│  └─ style-study.html       9 stil karşılaştırması (karar: pixel art)
│
└─ docs/                     STÜDYO BELGELERİ (disipline göre)
   ├─ README.md              belge dizini
   ├─ CLAUDE.md              belge yazım kuralları (front matter, adlandırma)
   ├─ repo-structure.md      bu dosya
   ├─ decisions/             ADR'ler: NNNN-kebab-case.md (disiplinler arası kararlar)
   ├─ design/                oyun tasarımı: GDD, sistemler, denge, ekonomi, içerik planı
   ├─ narrative/             hikâye, dünya ve karakter kanonu, replik kılavuzu
   ├─ art/                   art bible, artist brief, grafik yol haritası, işçilik turları
   ├─ ux/                    oyuncu deneyimi: ekran tasarımları, playtest raporları, erişilebilirlik
   ├─ qa/                    test stratejisi, sürüm kontrol listeleri
   ├─ engineering/           mimari, mühendislik prensipleri, teknik planlar
   ├─ production/            ekip ve roller, yol haritası, geçmiş; approvals/ (gitignore'da)
   └─ generated/             araçların ürettiği çıktılar (catalog.html; gitignore'da)
```

## 2. Nereye ne gider

| Ne yazıyorsun | Nereye |
| --- | --- |
| Mekanik, sistem, denge, ekonomi, ilerleme | `docs/design/` (+ sayılar `game/src/data/*.json`) |
| Ar-Ge: rakip oyun analizi, fikir raporları | `docs/design/research/` |
| Hikâye, karakter, dünya, ton, replik kuralları | `docs/narrative/` (+ satırlar `game/src/data/*.json`, ses kitabı `.claude/skills/gameOffice-dialogue/`) |
| Görsel stil, sprite kuralları, artist işi | `docs/art/` |
| Ekran akışı, menü, HUD, onboarding, playtest bulguları | `docs/ux/` (playtest: `docs/ux/playtests/`) |
| Test planı, cihaz/sürüm kontrol listesi, hata raporları | `docs/qa/` |
| Mimari, kod prensibi, teknik plan | `docs/engineering/` |
| "Neden böyle?" (değişmez karar) | `docs/decisions/NNNN-….md` |
| Yol haritası, roller, süreç, Cenk onay kuyruğu | `docs/production/` (onaylar `approvals/`, commit edilmez) |
| Oyun kodu | `game/src/` (klasör kuralı `game/CLAUDE.md`) |
| Pazarlama (video, mağaza görseli) | `promo/` |
| Tek seferlik araç / script | `game/tools/` (oyuna ait) ya da `scripts/` (repo geneli) |

## 3. Adlandırma

- **Dil:** dosya ve klasör adları İngilizce. Belge içeriği, kod yorumları ve oyun metni Türkçe.
- **Belgeler ve klasörler:** `kebab-case.md` (küçük harf, tire). Örnek: `graphics-roadmap.md`.
- **Klasör başına** isteğe bağlı `README.md` (dizin) ve `CLAUDE.md` (o klasörde çalışan Claude'a ek kural). Kökteki geleneksel dosyalar büyük harf kalır: `README.md`, `CLAUDE.md`, `THIRD_PARTY_NOTICES.md`.
- **ADR:** `docs/decisions/NNNN-kebab-case.md` (dört hane, sıradaki numara). Değişirse eskisi silinmez, durumu `Yerini aldı: NNNN` olur.
- **Tarihli belgeler** (playtest, onay, revizyon): `YYYY-MM-DD-konu.md`; ekleri aynı adlı klasörde (`2026-11-30-revision-v1/`).
- **Sürümlü planlar:** `konu-vN.md` (`content-plan-v3.md`).
- **Kod:** TS modülleri `camelCase.ts` ya da `kebab-case.ts` (mevcut dosyalar korunur, yeni dosyalarda klasördeki komşuya uy); Phaser sahneleri `PascalCaseScene.ts`; testler yanında `*.test.ts`. Veri JSON adları prototip tablolarından gelir (`wd.json`, `ed.json`…); yeni veri dosyaları açık İngilizce ad alır (`dossier.json`, `opening.json`).
- **Atlas kareleri:** `<karakter>_<anim>_<i>` / `<sprite>_<i>` (artist çizimleri aynı adla gelir).
- **Claude komut ve skill'leri:** `.claude/commands/gameOffice-<english-verb>.md`, `.claude/skills/gameOffice-<english-noun>/SKILL.md`. `gameOffice-` öneki projeye ait komutları gruplar. Ajan tanımları: `.claude/agents/<role>.md` (`producer`, `game-designer`, `narrative-designer`, `artist`, `engineer`, `ux-designer`, `qa-engineer`, `release-engineer`, `marketing-lead`, `research-analyst`); CEO = ana oturum, `/gameOffice-ceo`.
- **promo/:** Remotion bileşenleri `PascalCase.tsx`, yardımcılar `src/lib/` altında.
- **npm script'leri:** `alan:eylem` (`game:build`, `proto:test`); İngilizce.

## 4. Belge ön bilgisi (front matter)

`docs/` altındaki her belge (ADR'ler hariç; onların kendi başlığı var) şu blokla başlar:

```yaml
---
title: Kısa başlık
owner: game-designer   # producer | game-designer | narrative-designer | artist | engineer | ux-designer | qa-engineer | release-engineer | marketing-lead | research-analyst
status: living         # living | draft | approved | historical | superseded
updated: 2026-12-01
---
```

- `living`: güncel tutulur. `draft`: öneri, Cenk onayı bekler. `approved`: onaylandı, uygulanıyor ya da uygulandı. `historical`: iş bitti, kayıt için durur. `superseded`: yerine başka belge geldi (gövdede linki).

## 5. Commit ve dal

- Conventional Commits; scope alanı gösterir: `game`, `data`, `legacy`, `design`, `narrative`, `art`, `ux`, `qa`, `engineering`, `docs`, `ci`, `tools`, `repo`. Örnek: `feat(game): …`, `docs(design): …`, `chore(repo): …`.
- Dallar: `claude/<konu>` (oturum dalları). Push yalnızca tyro-tech hesabıyla, önce `git fetch` + `origin/main` birleştirme (ADR 0012).
- Her değişiklikten sonra `npm run check` yeşil.

## 6. Dokunma listesi

- `legacy/**`: değiştirilmez (taşınabilir). `npm run proto:build` çıktısı birebir aynı kalmalı.
- `game/public/assets/sprites.*`: yalnız `npm run game:export` ya da artist atlası.
- `docs/production/approvals/`, `docs/generated/`: commit edilmez.
