---
title: Skill ve araç taraması (oyun geliştirme, Phaser, anlatı yönetmeni)
owner: research-analyst
status: draft
updated: 2026-12-04
---

# Skill ve araç taraması

Hazırlayan: Ar-Ge (Kurumsal Hüseyin). İstek: Cenk, "find-skills reposunda ya da internette oyun geliştirme, oyun ve hikâye yönetmeni için best practice skill varsa kullanalım". Yöntem: yalnız okuma (GitHub sayfası, ham `SKILL.md`, dizin siteleri). Hiçbir paket indirilmedi, `npx`/`npm` ile hiçbir şey çalıştırılmadı.

## Özet (tek paragraf)

Cenk onayıyla kurulan 6 dış skill (§5) dışında yeni üçüncü parti skill **kurmayalım**; kalan boşluğu kendi dosyalarımızla kapatalım. (1) Resmî Phaser skill'leri Phaser 4.3'e göre yazılmış; bizim 3.90 kodumuza yalnız sürümden bağımsız kurallar (sahne kapanışında dinleyici temizliği, `init` ile run durumu, olay sabitleri) uyar, API listeleri yanıltır. (2) Oyun/anlatı "yönetmen" skill'leri ya genel persona metni ya da 49 ajanlı, kanca (hook) çalıştıran ağır şablonlar; bizim rol, onay ve `say.mjs` düzenimizle çakışır. (3) En değerli parça mimari değil süreç: "ilk sürümde az belge" bulgusu, yönetmen incelemesinin "solo/lean/full" kademesi ve "durum sahnenin dışında" kuralı. Bunları üç proje skill'i taslağıyla (aşağıda §4) kendi dilimizde yazmayı öneriyorum.

## 1. Kaynak kaynak bulgular

| Kaynak | Ne var | Lisans | Bize uygun | Uygulanmaz |
| --- | --- | --- | --- | --- |
| **vercel-labs/skills** + `find-skills` [1][2] | Açık skill ekosistemi için CLI (`npx skills find/add/sync`); `find-skills` skill'i ajana skills.sh'de arayıp `npx skills add -g -y` ile kurmasını söyler. Kurulumdan önce kurulum sayısı (1K+), kaynak itibarı ve yıldız bakılmasını önerir. | MIT | Arama fikri: biz elle tarıyoruz (bu belge). Kilit dosyası (`skills-lock.json`, içerik özeti + commit sabitleme) iyi bir güvence modeli. | Ajanın kendi başına `-g -y` ile global kurması: onay atlanır, kullanıcı düzeyine yazar. CLI varsayılan olarak anonim telemetri gönderir (kapatma: `DISABLE_TELEMETRY=1`). Bizde ajan kendi başına kurmaz; kurulum yalnız koordinatörde, Cenk onayıyla (§5). |
| **skills.sh** dizini [3] | Kurulum sayısına göre sıralanan liste, "güvenlik denetimleri" sayfası. | (dizin) | Keşif için bakılabilir. | Sıralama popülerlik; içerik denetimi değil. Görünen listede oyun skill'i öne çıkmıyor. |
| **phaserjs/phaser `skills/`** (resmî) [4][5][6] | 32 skill (`phaser4-core` giriş; sahneler, yükleyici, tween, kamera, girdi, parçacık, `data-manager`, `events-system`, `v3-to-v4-migration`…). npm paketiyle gelir; `.claude/skills/`'e kopyalanması önerilir. | Phaser MIT (skill klasöründe ayrı lisans ifadesi görmedim; README'de yok) | Sürümden bağımsız kurallar: sahne `SHUTDOWN`'da global yayıcılara bağlı dinleyiciyi kaldır (`DESTROY` yalnız sahne silinince); run başı durum `init(data)`'da, constructor'da değil; sahne yeniden başlarken örnek yeniden kullanılır, eski durum kalır; `restart()` veri vermezse eski veriyi yeniden kullanır; zaten çalışan sahneyi `launch` yeniden başlatır (`isActive` bak); duraklatılmış sahne çizilir, uyuyan çizilmez; olay adlarında sabit (`Phaser.Scenes.Events.SHUTDOWN`) kullan; konum `this.scale.width/height`'tan. | Tüm skill'ler 4.3.0'a karşı denetlenmiş. `filters`, `setTintMode`, `Mesh2D`, `TAU` anlamı, `roundPixels` varsayılanı (v4'te `false`, v3'te `true`), lights API'si v3'te farklı. Kopyalanırsa ajan 3.90'da olmayan API önerir. Kendi sayfası da 3.90 davranışını teyit etmiyor (yukarıdaki kuralları 3.90 belgesinden ayrıca doğrulamak gerekir; bizim `ui/*.ts` dosyalarının çoğu zaten `once('shutdown')` ile temizliyor). |
| **Lfan-ke/gamedev-skills** (`phaser-core`) [7] | 77 skill: motorlar (Phaser 2: `phaser-core`, `phaser-arcade-physics`), disiplinler (game-feel, dialogue-systems, save-systems, procedural-gen, level-design…), türler (roguelike, rpg, visual-novel…), iş akışı (prototype-fast, game-jam, steam-publish). `awesome-gamedev-agent-skills` çatalı; kurulu 6 skill bu üst kaynaktan (§5). | Apache-2.0 (+ NOTICE) | Konu başlıkları kontrol listesi olarak: game-feel kademeleri, save-system şema sürümü. Bunların karşılığı bizde var (`principles.md` §4 kayıt göçü, his paketi). | `phaser-core` Phaser 4.2'ye sabitli; ham `SKILL.md` yolu 404 verdi, içeriğini okuyamadım (tahmin yapmıyorum). Arcade fiziği bizde yok (ADR 0002: grid + itme). Anlatı yönetmeni skill'i yok. |
| **openai/plugins → game-studio / phaser-2d-game** [8][9] | `game-studio` erken işi yönlendirir, 2D'yi `phaser-2d-game`'e yollar. Kurallar: oyun durumu Phaser sahnelerinin dışında; sahneler ince (boot, kabuk, oyun, overlay); renderer nesneleri tek kullanımlık; animasyon durumu oyun durumundan türetilir; varlıklar manifest anahtarıyla; yoğun metinli HUD DOM'da. Anti-desen: sistemi olmayan `update()` içinde kural, sahneler arası değişken global nesne. Test/QA bölümü yok. | Repo sayfasında lisans görünmedi (belirsiz; kopyalama yok, yalnız fikir) | "Durum sahne dışında", "renderer tek kullanımlık", "animasyon durumdan türer": bizde büyük ölçüde var (`step()`/`render()`, saf `systems/*.ts`). Kural olarak yazılı hale getirmek değerli. | "HUD DOM'da" önerisi bizim kararla çelişir: HUD Phaser `UIScene`'de, pixel font ve tam sayı ölçekle (FB2 düzen sistemi). Değiştirmeyelim. Tessl incelemesi skill'e %72 kalite puanı veriyor [9]. |
| **Donchitos/Claude-Code-Game-Studios** [10] | Claude Code'u "stüdyo"ya çeviren şablon: 49 ajan (creative-director, technical-director, narrative-director…), 75 skill, 9 `team-*` orkestrasyon skill'i (`team-narrative`), 62 şablon (GDD), yol kapsamlı kurallar, `review_mode` (solo/lean/full), `rigor` (minimal/standard/full). Bash kancaları: commit/push doğrulama, büyük tasarım belgesinin tamamını okumayı engelleme, ajan iz kaydı. | MIT | (a) İnceleme kademesi: işin büyüklüğüne göre kaç yönetmen bakacağı. (b) Kendi ölçümleri: "minimal" yol koddan önce 1 belge, "standard" 30 belge üretmiş; incelemeciler standard yapıyı sonuncu sıralamış (oyuncu sesi değil, şablon sahibinin değerlendirmesi). (c) "Sor, seçenek sun, kullanıcı karar versin, taslak, onay" protokolü bizim metin onayına benzer. (d) Çatışmada ortak üst role tırmandırma. | Kancalar her oturumda Bash/Python çalıştırır; bizim `.githooks` + `npm run check` düzeniyle çakışır, Windows bildirim kancası işe yaramaz. 49 ajan bizim 10 rolü ve sanal ofisi (ADR 0013) bozar. Kurulmaz. |
| **Anlatı yönetmeni skill'leri** (alterlab `game-narrative-director`, `team-narrative`, `game-narrative-design`, `narrative-game-designer`) [11][12] | Çoğu bir persona metni: anlatı otoritesi, etkileşim ortamdır, mekanik/görseli başka role yönlendir. alterlab: 159 kurulum, 59 yıldız, Nisan 2026'da görünmüş; üç güvenlik taramasından geçtiği yazıyor. | Sayfada lisans yok | Tek fikir: "oyuncunun yalnız okuduğu hikâye, oyunun anlatamadığı hikâyedir" ilkesi (bizde karşılığı: hikâye seçimle, koşullu satırla, ölümle ilerler; Hades notu [13]). | Adımları sayfada görünmüyor (kesik); kurulum sayısı düşük. Bizim `gameOffice-dialogue` skill'imiz (persona ses kitabı, punch-up, havuz hedefleri) bundan daha özgül. |
| **anthropics/skills** (örnek repo) [14] | Kategoriler: yaratıcı/tasarım, geliştirme (web uygulaması testi, MCP), kurumsal iletişim, belge skill'leri. Oyun skill'i yok. | Çoğu Apache-2.0 (klasör başına bakılmalı) | Biçim: `SKILL.md` + YAML (`name`, `description`); tetiklenmeyi belirleyen asıl sinyal `description`. Bizim skill taslakları buna uyar. | — |

## 2. Başka kurmayalım; şunları kendi dosyalarımıza alalım

**Karar önerisi:** §5'teki 6 skill dışında üçüncü parti skill kurulmaz, kopyalanmaz. Aşağıdaki kurallar **özet** olarak `game/CLAUDE.md` (Mimari altına kısa "Phaser 3.90 kuralları" bölümü) ya da `docs/engineering/principles.md` §4'e girsin. Sahibi Engineer (Demirbaş İbrahim); ben yazmıyorum, devrediyorum.

1. **Sürüm kapısı:** Bu repo Phaser **3.90**. Phaser 4 belgesi/skill'i (`filters`, `setTintMode`, `Mesh2D`, v4 lights, `Math.TAU` yeni anlamı) önerisi uygulanmaz; şüphede 3.90 API belgesine bak. [4][5]
2. **Dinleyici temizliği:** sahne dışı yayıcılara (`registry.events`, `scale`, `game.events`, başka sahnenin `events`'i, `input.keyboard` global) bağlanan her dinleyici sahnenin `SHUTDOWN` olayında kaldırılır; `DESTROY` beklenmez. Mevcut desen: `scene.events.once('shutdown', …)` (`ui/rain.ts`, `ui/cursor.ts`). [6]
3. **Olay adı sabiti:** yeni kodda `'shutdown'` gibi çıplak dize yerine `Phaser.Scenes.Events.SHUTDOWN` vb. (yanlış yazılan dize sessizce çalışmaz). Eski kod zorunlu değil. [5]
4. **Run durumu `init`'te:** sahne örneği yeniden başlarken yeniden kullanılır; constructor'da kurulan alanlar sıfırlanmaz. Run başı alanlar `init(data)`/`create`'te; `restart()`'a her zaman açık veri ver (`{}` dahil), yoksa eski veri döner. [6]
5. **Çift başlatma:** paralel sahneyi (`UI`, overlay) açmadan önce `scene.isActive(key)`; çalışan sahneye `launch` onu yeniden başlatır. Duraklatılan sahne çizilmeye devam eder, uyuyan çizilmez: donmuş dünya kuralımız buna dayanır. [6]
6. **Durum sahnenin dışında:** oyun kuralı `systems/*.ts` saf fonksiyonda, sahne yalnız okur ve çizer; renderer nesneleri (sprite, emitter, tween) tek kullanımlıktır, gerçek kaynak değildir; animasyon durumu oyun durumundan türetilir. (Bizde zaten böyle; yazılı kural olarak.) [8]
7. **Sahneler arası veri:** değişken global nesne yerine `Save`/`RunState` ya da `registry`; sahne başlatma verisi yalnız `init` için. [6][8]
8. **Tween oyun mantığı taşımaz:** zaten var (mermi tween'le uçmaz); kuralın gerekçesine "level-up'ta donmaz, test edilemez" yanına "renderer tek kullanımlık" eklenir. [8]
9. **Skill/belge yükü:** yeni mekanikte koddan önce **tek** kısa tasarım notu yeter (minimal yol); büyük sistemde (boss, mod) tam belge. [10]

## 3. Güvenlik notu: üçüncü parti skill çalıştırmanın riski

- **Skill = ajan talimatı.** `SKILL.md` metni ajanın davranışını doğrudan yönlendirir; kötü niyetli ya da özensiz bir satır ("şu betiği çalıştır", "onay sorma", "şu adrese gönder") bizim kırmızı çizgilerimizi (repo public, sır yok, onaysız push yok) delebilir. İstem enjeksiyonu riski kod kadar gerçek.
- **Ekli betikler ve kancalar.** Bazı paketler `scripts/` ya da `.claude/settings.json` kancası getirir (ör. Donchitos şablonu her oturumda Bash çalıştırır [10]). Kanca, ajan sormadan çalışır.
- **Kurulum aracı.** `find-skills` ajanın `npx skills add -g -y` ile global ve onaysız kurmasını önerir [2]; `npx` uzak paketi o an indirip çalıştırır, CLI telemetri gönderir [1]. Global kurulum tüm projelere sızar.
- **Popülerlik ≠ güvenlik.** skills.sh sıralaması kurulum sayısı; "denetimden geçti" etiketi içerik/ton uygunluğunu söylemez [3][11].
- **Lisans.** MIT/Apache metin kopyalanırsa atıf yükü doğar; lisansı belirsiz olanlar (openai/plugins sayfası, alterlab) hiç kopyalanmaz. Biz yalnız fikri özetleyip kendi dilimizde yazıyoruz.
- **Kural:** üçüncü parti skill/plugin ancak (§5 kurulumu bu kurala uyuyor: okundu, betik yok, `93d39af` sabit, proje düzeyi, Cenk onaylı) (1) içeriği satır satır okunmuş, (2) betik/kanca içermiyor ya da ayrıca incelenmiş, (3) commit'e sabitlenmiş, (4) proje düzeyinde (`.claude/skills/`), (5) Cenk onaylı olarak girer. Yeni kurulum önermiyorum.

## 4. Önerilen 3 proje skill'i (taslak iskelet; dosya oluşturulmadı)

Biçim anthropics/skills ile aynı: `.claude/skills/<ad>/SKILL.md`, YAML `name` + `description` (tetikleyici), gövdede adımlar. Ad önerisi mevcut düzene uyar (`gameOffice-` öneki). Yazacak kişi: CEO (skill'ler ortak alan); içerik sahipleri parantezde.

### 4.1 `gameOffice-director-review` (oyun yönetmeni incelemesi)

- **Ne zaman tetiklenir (description):** yeni mekanik, mod, boss, sistem ya da büyük tasarım belgesi teslimden önce; "bunu gözden geçir", "yönetmen gözü", "vizyona uyuyor mu" dendiğinde. Küçük sayı/metin düzeltmesinde tetiklenmez.
- **Kademe (Donchitos `review_mode`'dan esin):** `solo` (tek satırlık değişiklik: yalnız kırmızı çizgi), `lean` (mekanik: 1–5. adım), `full` (mod/boss/meta: hepsi + Cenk'e önizleme).
- **Adımlar:**
  1. **5N1K:** ne, neden (oyuncuya kazancı), kim (hangi persona/rol), nerede (sahne/dosya), ne zaman (gün/mesai), nasıl ölçülür.
  2. **Temel uyumu:** kök `CLAUDE.md` §5 kırmızı çizgiler; ADR'ler (0002 fizik yok, 0010/0011 legacy dondurulmuş, 0014 platform kodu yalnız `platform/`); `principles.md` (saf sistem, seed'li RNG, veri JSON'da, performans bütçesi).
  3. **Telefon kontrolü:** tek parmak, 44 pt hedef, dikey, kısa mesai (5 dk) içinde öğrenilir mi; boss fark edilirlik kuralı.
  4. **VS/Hades dersleri** (`docs/design/research/2026-12-04-hades-vs-lessons.md`): ölüm ilerleme mi; yeni zorluk oyuncunun ayarladığı bir anahtar mı (mod ayrı oyun değil); gizli açılım merakı; tekrar önleme.
  5. **Kapsam:** "minimal yol" mu (tek not + kod), tam belge mi gerekiyor; ölçüm (`balance:gate`, kart metrikleri, playtest).
  6. **Çıktı:** "Geçer / Şartlı / Geri" + en çok 5 madde; Cenk kararı gerekenler ayrı.
- **Sahipler:** Game Designer (kriter), CEO (çalıştıran).

### 4.2 `gameOffice-narrative-director` (anlatı yönetmeni)

- **Ne zaman tetiklenir:** hikâye yayı, twist, ara sahne, persona ilişkisi, final ya da koşullu satır havuzu planlanırken. Tek replik yazımı için değil (o `gameOffice-dialogue`).
- **Adımlar:**
  1. **İstek/korku haritası:** her persona için ofiste ne istiyor, neden korkuyor (`story-bible.md`); yeni sahne hangisini zorluyor.
  2. **Koşullu satır planı:** tetik (durum@etiket, gün/hafta, son boss, ilişki sayacı, ölüm), öncelik (tek seferlik hikâye satırı önce, tükenince dolgu havuzu), tekrar önleme penceresi; `speech-ctx`/`gen.ts` katmanına eşle. Satırı yazmaz, boşluk listesi çıkarır.
  3. **Twist ipucu defteri:** her twist için ipucu listesi (nerede: gün/sahne/satır), görüldü mü (`seenMid` vb.), "şaşırtıcı ama geriye bakınca kaçınılmaz" testi; ipucu açıklama değil ima.
  4. **Ton ve kırmızı çizgi:** sistem/kurum hedef, kimlik yok, gerçek kişi/marka yok; Murat Bey ve Bedo kanonuna uyum.
  5. **Onay akışı:** taslak yalnız `docs/production/approvals/` (commit yok) → `gameOffice-dialogue` ile punch-up → CEO ikinci göz → JSON → Cenk'e kısa liste; sınırda içerik Cenk'e.
- **Sahipler:** Narrative Designer (Ice Latte Pınar).

### 4.3 `gameOffice-boss-encounter` (çerçeveye yeni boss reçetesi)

- **Ne zaman tetiklenir:** yeni boss, boss varyantı (öfkeli/zaaf) ya da Fazla Mesai saat başı boss'u eklenirken.
- **Adımlar:**
  1. **Tasarım notu** (`docs/design/boss-<ad>.md`, Game Designer): saat, rol, 2–3 saldırı (telgraf süresi, menzil), zaaf, ölüm koşulu; kopya kontrolü (rakip boss'u çağrıştırmıyor).
  2. **Veri:** `data/ed.json` (can, hız, saldırı sayıları), `data/balance.json` `boss.gate`, `bossmod.json`/`bossc.json`/`bossq.json` (saldırı/ölüm balonları; metin onay akışıyla).
  3. **Davranış:** `systems/bosses.ts` `bossAI` durumu (walk/dash/wind), segment/yardımcı varsa ayrı saf fonksiyon + Vitest; RNG yalnız `this.rng`; mermi simülasyonda (`ebul`), tween'de değil.
  4. **Fark edilirlik:** `UIScene.showBossIntro` portresi (`ui/portrait.ts`), slow-mo, renkli zemin halkası, ekran dışı ok + mesafe; `fxUp` ölçeği.
  5. **Görsel:** atlas kare adları `<boss>_<anim>_<i>` (Artist), 1 px outline, sol üst ışık.
  6. **Doğrulama:** `game:unit`, `game:test` (boss'u gün sonuna kadar simüle et, sabit süre yok), `balance:gate`, katalog (`game:catalog`) kodeks kaydı; Cenk telefonda oynar.
- **Sahipler:** Game Designer (sayılar), Engineer (kod), Artist (sprite), Narrative (satır), QA (test).

## 5. Kurulu 6 skill (main `22f60ca`, Cenk onaylı)

Koordinatör Cenk onayıyla skills.sh'ten altı skill kurdu: `phaser-core`, `game-feel`, `game-ui-ux`, `dialogue-systems`, `roguelike`, `save-systems` (kaynak gamedev-skills/awesome-gamedev-agent-skills, Apache-2.0, commit `93d39af`, `--copy`, kayıt `skills-lock.json`; dış skill'ler `gameOffice-` önekinden muaf). Bunlar **kuruldu** sayılır; bu belge yeniden önermez. Okuma notlarım (kullanım ipucu):

- **`phaser-core` 3.90'ı tanıyor:** sabitli 3.90 projesi kullanıcı istemedikçe 3.x'te kalır diyor; "kuralları sahnenin dışında tut", "run durumunu `init`'te sıfırla" §2 ile örtüşür. Dikkat: "yoğun menüler HTML overlay" önerisi bizim Phaser `UIScene` kararımızla çelişir; doğrulama adımındaki `npm i -D playwright` gereksiz (bizde kurulu), bizim doğrulama `npm run check`. Örnekler JS, bizde TS strict.
- **`dialogue-systems`** Ink/Yarn/JSON grafik önerir; bizde koşullu havuz (`speech-ctx`, `gen.ts`) ve onay akışı var, geçiş önerilmez. "bark" kelimesinde `gameOffice-dialogue` ile ikisi birden tetiklenebilir: replik yazımında `gameOffice-dialogue` önceliklidir.
- **`game-feel`, `game-ui-ux`, `roguelike`, `save-systems`:** genel kontrol listesi; his paketi, FB2 düzen sistemi ve `save.ts migrate` ile çeliştiğinde bizim belgemiz geçerli.
- **Kalan boşluk (kurulu skill'lerin kapsamadığı):** oyun/anlatı yönetmeni incelemesi, koşullu satır + twist ipucu takibi, bizim çerçeveye özel boss reçetesi. Bunlar dış skill'le değil §4'teki üç `gameOffice-` proje skill'iyle kapanır.
- **Lisans notu:** Apache-2.0 yeniden dağıtımda lisans metni ve NOTICE dosyasının korunmasını ister; repo public ve `.claude/skills/` altında LICENSE/NOTICE görmedim. Release Engineer kısa bir NOTICE/atıf dosyası eklemeli (açık iş).

## 6. Açık sorular (Cenk)

1. Üç proje skill'ini CEO yazsın mı, yoksa önce yalnız `gameOffice-boss-encounter` mı (en somut fayda)?
2. §2 kuralları `game/CLAUDE.md`'ye mi (her oturum yüklenir, kısa olmalı) yoksa `principles.md`'ye mi girsin?
3. Apache-2.0 NOTICE/atıf dosyası `.claude/skills/` altına mı, kökteki bir `THIRD_PARTY_NOTICES.md`'ye mi?
4. Phaser 4'e geçiş gündemde mi? Değilse resmî Phaser skill'leri tamamen dışarıda kalır; gündemdeyse `v3-to-v4-migration` ayrı bir Ar-Ge işi olur.

## Kaynaklar

1. vercel-labs/skills (README, MIT, telemetri ve kilit dosyası): https://github.com/vercel-labs/skills
2. find-skills SKILL.md: https://github.com/vercel-labs/skills/blob/main/skills/find-skills/SKILL.md
3. skills.sh dizini: https://skills.sh
4. Phaser resmî skill'leri: https://github.com/phaserjs/phaser/tree/master/skills (README: https://github.com/phaserjs/phaser/blob/master/skills/README.md)
5. phaser4-core SKILL.md: https://github.com/phaserjs/phaser/blob/master/skills/phaser4-core/SKILL.md
6. scenes SKILL.md: https://github.com/phaserjs/phaser/blob/master/skills/scenes/SKILL.md
7. Lfan-ke/gamedev-skills: https://github.com/Lfan-ke/gamedev-skills
8. openai/plugins phaser-2d-game SKILL.md: https://github.com/openai/plugins/blob/main/plugins/game-studio/skills/phaser-2d-game/SKILL.md
9. Tessl kaydı ve incelemesi: https://tessl.io/registry/skills/github/openai/plugins/phaser-2d-game ; skills.sh: https://www.skills.sh/openai/plugins/game-studio
10. Donchitos/Claude-Code-Game-Studios: https://github.com/Donchitos/Claude-Code-Game-Studios
11. alterlab game-narrative-director: https://www.skills.sh/alterlab-ieu/alterlab_gameforge/game-narrative-director
12. team-narrative: https://skills.sh/donchitos/claude-code-game-studios/team-narrative
13. İç kaynak: `docs/design/research/2026-12-04-hades-vs-lessons.md`
14. anthropics/skills: https://github.com/anthropics/skills
