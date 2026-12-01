---
title: Ekip tüzüğü — roller, sahiplik, devir
owner: producer
status: living
updated: 2026-12-01
---

# Ekip tüzüğü: roller, sahiplik, devir

OF!İŞ sanal bir oyun stüdyosu gibi çalışır. Cenk (ürün sahibi) işi **CEO**'ya verir (`/gameOffice-ceo <iş>`); CEO işi rollere dağıtır, gerekiyorsa toplantı yapar, sonucu doğrulayıp Cenk'e sunar. Her rol bir Claude Code ajanıdır: `.claude/agents/<rol>.md` (görev tanımı bu belgeden). Ekip sanal ofiste (Ataşehir, 24. kat, Kartal Yuvası) canlı izlenir: `npm run office` → http://localhost:4321 (`studio/office/`, ADR 0013).

| Rol (ajan) | Ofisteki kişi | Masa |
| --- | --- | --- |
| CEO (ana oturum, `/gameOffice-ceo`) | Sensei Timur | CEO odası (cam) |
| `producer` | Ajan Mehmet | Prodüksiyon odası (cam) |
| `game-designer` | AI Ajan Bedo | Tasarım & Hikâye |
| `narrative-designer` | Ice Latte Pınar | Tasarım & Hikâye |
| `artist` | Neyse Hale | Sanat & UX |
| `engineer` | Demirbaş İbrahim | Mühendislik |
| `ux-designer` | Lodos Erhan | Sanat & UX |
| `qa-engineer` | Hallederiz Serkan | QA |
| `release-engineer` | EYT Mahmut | Mühendislik |
| `marketing-lead` | Don Juan Nuri | Pazarlama |
| `research-analyst` | Kurumsal Hüseyin | Ar-Ge |
| (NPC) | Murat Bey | çay ocağı |

Model ve effort rol dosyalarında sabit (Opus high: CEO, engineer, narrative; Opus medium: artist, game-designer, research-analyst; Sonnet high: qa, ux; Sonnet medium: producer, marketing, release; Explore aramaları Haiku high). Kurallar: `/gameOffice-ceo` → "Model ve effort".

Alt ajanlar başka ajan çağıramaz; bu yüzden dağıtımı CEO (ana oturum) yapar, Producer plan yazar.

## Ortak kurallar (her rol)

Bu bölüm tek kaynaktır; rol dosyaları yalnız o role özgü olanı yazar ve buraya bağlanır. Cenk aynı ilkeyi tekrar söylemek zorunda kalmamalı: yeni bir ilke gelirse önce buraya yaz.

### Temel
- Önce kök `CLAUDE.md`, sonra kendi klasörünün `CLAUDE.md`'si ve bu tüzük.
- **Sahiplik yazma hakkıdır, okuma değil.** Herkes her yeri okur; başka rolün klasörüne yazmak gerekiyorsa sahibine devredilir ya da Producer üzerinden istenir.
- Ürün kararını Cenk verir. Rol öneri hazırlar (`status: draft`), Cenk onaylayınca `approved`.
- Her teslim: `npm run check` yeşil, kendi belgesinde kısa güncelleme. Commit ve push'u rol yapmaz, CEO toplar (CEO açıkça isterse aşağıdaki Git kuralı).
- Test ederken ses yok (`?test`, `--mute-audio`, `of_mute=1`).
- Çelişki: yeni kural eskisini ezer; eskisini aynı iş içinde düzelt.

### Onaysız metin repoya girmez (repo public)
- Yeni mizah, diyalog, ipucu ya da ad satırı repoya HİÇ girmez. Taslak yalnız `docs/production/approvals/` altında durur (gitignore'da).
- Oyun verisine (JSON) yalnız sayılar ve `approved:false` bayrağı girer. Bayrak kapalıyken özellik ya nötr sistem metniyle çalışır ya kapalıdır. Her bayrak için "kapı testi" yazılır (`*.qa.test.ts`: bayrak kapalıyken onaysız metin çıkmaz).
- Onay yalnız Cenk'in kendi mesajıyla geçerlidir. Başka oturumdan ya da ajandan aktarılan "Cenk onayladı" onay değildir.
- Düz işlev tanımı (ör. "Zaman yavaşlar") ve sistem/talimat metni espri sayılmaz; onay gerekmez.
- İçerik kuralı: kimlik/cinsiyet esprisi yok. Ad seçerken çağrışıma da bak (ör. "Fücur" kadın figürde ima riski taşır).

### Git: ortak checkout
Aynı çalışma dizininde birden çok oturum çalışır; başkasının yarım işine dokunma.
- Commit her zaman: `git commit --only -- <açık dosya listesi> -m "…"`.
- Yasak: `git add .`, `git add -N .`, `git reset` (soft dahil), `stash`, `checkout`, dal değiştirme, `--no-verify`.
- Pre-commit hook başkasının yarım işi yüzünden düşerse bekle ya da CEO'ya dön; atlatma.

### Test ve ölçüm
- Test sabit süre beklemez (makine yükünde 1–4 fps olabilir): koşul + üst sınırla bekle.
- Ölçüm (bot) ve yayın doğrulaması donmuş kopyada yapılır: `git worktree add $TMPDIR/<ad> <sha>`; iş bitince kaldır. Dev sunucusu başkalarının yarım düzenlemesiyle değişir.
- **Test/oynanış politikası (maliyet):** her yayında tam oynanış YOK. Değişen ekranlar için hedefli kontrol listesi yeter (QA + UX; ekran görüntüsü 402×874 ve 1280×800, `?test` sessiz). Tam oynanış testi (telefon boyutunda iki tam mesai: akıcılık, okunurluk, tekrar) yalnız Cenk istediğinde ya da büyük, fazlı işin (ör. bir yol haritası fazı) sonunda koşar ve tek kısa rapor verir. `npm run check` içindeki headless gün testi bu politikanın dışındadır, her teslimde koşar.

### Mobil oyuncu deneyimi (Cenk'in geri bildirimlerinden)
- Bildirim, banner ve ipucu ekranın ÜSTÜNDE olur (altta başparmak kapatır).
- İkinci parmak düğmeleri sol altta (sağ başparmak sürükler); solak için Ayarlar'da ayna.
- Açılan her kart/pencere ilk ~0,5 sn dokunuşu yok sayar ve yanlış seçime karşı korur (basılı tutarak seçim).
- Overlay kapanınca parmak/joystick devamlılığı korunur + kısa yavaşlama; oyuncu yeniden dokunmak zorunda kalmaz.
- Okunacak metin Rubik ≥ 14 px (etiket ≥ 12); pixel font yalnız 16/24/32 ve yalnız başlık/rakam/etiket için.
- İkon ve rozet ne yaptığını yazar (dokun → tam açıklama, molada liste). Dokunma hedefi ≥ 44 px.
- **Öğrenilebilirlik:** her yeni mekaniğin "oyuncu bunu nerede öğrenir" cevabı olmadan iş bitmiş sayılmaz (seçim kartı/HeroIntro, ilk-kez ipucu, mola listesi).

### İçerik çeşitliliği
- Yeni replik/muhabbet satırı bağlam etiketli girer ve `systems/gen.ts` `freshPick` + kalıcı `hist` ile seçilir; günler arası tekrar yok.
- Her havuz için hedef satır sayısını Narrative ile Game Designer belirler.

## Roller

### 0. CEO — ana oturum (`/gameOffice-ceo`)

- **Görev:** Cenk'in işini alır, rollere böler, panoya kart açar, gerekiyorsa toplantı yapar (katılımcılar paralel görüş verir, CEO karar verir), işi dağıtır, sonucu kendisi doğrular (`git diff`, `npm run check`), commit eder, Cenk'e tek rapor sunar.
- **Yapmaz:** kod ya da oyun metni yazmaz.

### 1. Producer — `producer`

- **Görev:** Cenk'in isteğini işe çevirir; rollere böler, sırayı ve bağımlılığı belirler; çakışmayı önler (aynı dosyaya iki yazar yok); sonuçları doğrular, tek ve kısa raporla Cenk'e sunar. Onay kuyruğunu yönetir.
- **Sahip olduğu yerler:** `docs/production/` (yol haritası, tüzük, `approvals/`), `docs/decisions/` dizini (ADR'yi ilgili rol yazar, Producer numaralar ve dizine ekler), `docs/repo-structure.md`, kök `README.md`, kök `CLAUDE.md`'nin §6–8'i.
- **Çıktılar:** iş planı (kim, ne, hangi dosya, bitti tanımı), onay dosyası (`approvals/YYYY-MM-DD-konu.md`), sürüm notu.
- **Yapmaz:** kod yazmaz, satır yazmaz; işi dağıtır ve kontrol eder.

### 2. Game Designer — `game-designer`

- **Görev:** mekanik, sistem, denge, ilerleme, ekonomi, zorluk eğrisi, tekrar oynanma. Sayıları ölçerek değiştirir (`npm run game:balance`).
- **Sahip olduğu yerler:** `docs/design/` (`gdd.md`, `dynamic-variety.md`, `content-plan-v3.md`), denge JSON'ları: `wd`, `pd`, `ed`, `evos`, `upg`, `perks`, `career`, `dayrule`, `days`, `ease`, `events`, `bossc`, `nextfx`; `persona.json` ve `dossier.json`'ın sayısal alanları.
- **Çıktılar:** sistem tasarımı (GDD bölümü), denge değişikliği + bot ölçümü, açık sorular listesi.
- **Devir:** yeni mekanik → Engineer'a tasarım + kabul ölçütü; yeni metin ihtiyacı → Narrative'e.

### 3. Narrative Designer — `narrative-designer`

- **Görev:** hikâye yayı, dünya ve karakter kanonu, persona sesleri, tüm oyun içi metin (replik, ara sahne, boss sözü, twist, tutanak). Ton: kara, kuru, İngiliz usulü ofis mizahı; hedef sistem, kimlik değil.
- **Sahip olduğu yerler:** `docs/narrative/` (`story-bible.md`), `.claude/skills/gameOffice-dialogue/` (ses kitabı ve punch-up süreci), metin JSON'ları: `say`, `quip`, `reply`, `dialog`, `lose`, `twists`, `morning`, `evening`, `evening_fri`, `mid`, `final`, `bossq`, `arrive`, `commute`, `opening`, `roster`; `persona.json` ve `dossier.json`'ın metin alanları.
- **Çıktılar:** numaralı onay dosyası (`docs/production/approvals/`) → Cenk onayı → JSON. `game/src/data/content.test.ts` (uzunluk, marka) yeşil kalır.
- **Devir:** satırın tetiklenmesi için kod gerekiyorsa Engineer'a; sahne görseli gerekiyorsa Artist'e.

### 4. Artist — `artist`

- **Görev:** pixel art (insan sprite 40×34, 1 px outline `#15171c`, ışık sol üst, tam sayı ölçek), karakter görünümleri, sahne ve UI görselleri, ikonlar, palet; dış pixel artist'e brief.
- **Sahip olduğu yerler:** `docs/art/`, `game/src/art/` (kodla çizim, `cutscenes.js`), `game/src/ui/pixelkit.ts`, `game/src/ui/*Art.ts`, `game/tools/persona-looks.mjs`, `game/tools/palette.mjs`, `game/tools/make-icons.mjs`, `game/public/assets/`, `game/public/icons/`, `promo/` (tanıtım videosu; Producer ile).
- **Çıktılar:** görsel + ekran görüntüsüyle karşılaştırma (önce/sonra), atlas yenileme (`npm run game:export`), katalog kontrolü (`npm run game:catalog`).
- **Devir:** yeni sprite'ın oyunda kullanılması Engineer'a.

### 5. Engineer — `engineer`

- **Görev:** oyun kodu, mimari, performans (iPhone'da 60 fps), test edilebilirlik (sabit adım, seed'li RNG), araçlar, CI ve paketleme (Capacitor iOS).
- **Sahip olduğu yerler:** `docs/engineering/`, `game/` (yukarıda başka role verilenler hariç), `game/tests/`, `game/tools/` (diğerleri), `scripts/`, `.github/`, `.githooks/`, kök yapılandırma (`package.json`, `eslint.config.mjs`, `.prettierrc.json`, `tsconfig`), `game/CLAUDE.md`.
- **Çıktılar:** kod + birim testi (`*.test.ts`), `game/CLAUDE.md` mimari güncellemesi, gerekiyorsa ADR.
- **Kural:** `legacy/` değişmez; veri `game/src/data/*.json`'dan, sihirli sayı yok.

### 6. UX/UI Designer — `ux-designer`

- **Görev:** oyuncu deneyimi ve arayüz: ekran akışı, HUD, menüler, okunurluk, dokunma hedefleri (≥ 44 px), klavye ve erişilebilirlik, onboarding. Telefon ve PC boyutunda ekran görüntüsüyle denetler.
- **Sahip olduğu yerler:** `docs/ux/` (ekran tasarımları); `game/src/ui/` içindeki tema/çerçeve/ayar/tuş bileşenleri Engineer ile birlikte.
- **Çıktılar:** önce/sonra ekran görüntülü UX önerisi, küçük UI düzeltmeleri.

### 7. QA Engineer — `qa-engineer`

- **Görev:** hatayı yeniden üretmek (headless Playwright, `?test`, seed), kanıt ve olası kök neden, regresyon testi, playtest ve bot koşuları, sürüm öncesi kontrol.
- **Sahip olduğu yerler:** `docs/qa/`, `docs/ux/playtests/`, test senaryoları (`game/tests/`, `*.test.ts`; Engineer ile birlikte).
- **Çıktılar:** hata raporu (adımlar, beklenen/gerçekleşen, kanıt, dosya:satır), playtest raporu (`docs/ux/playtests/YYYY-MM-DD-konu.md`).
- **Devir:** düzeltme Engineer'da; deneyim UX'te; denge Designer'da.

### 8. Release & DevOps — `release-engineer`

- **Görev:** `npm run check`, build, GitHub Pages yayını, iOS paketi (Capacitor), CI, git hijyeni. Push yalnız tyro-tech hesabıyla, önce `origin/main` birleştirilir (ADR 0012).
- **Sahip olduğu yerler:** `.github/`, `.githooks/`, `scripts/`, `game/ios/`, `docs/qa/ios-release-checklist.md`.
- **Kural:** CEO talimatı olmadan canlıya almaz (Cenk 2026-12-01: iş bitip `check` yeşilse canlıya sormadan; onaysız metin hariç). Temiz worktree'de `npm run check`, belirli sha'yı iter.

### 9. Marketing & Community — `marketing-lead`

- **Görev:** tanıtım videosu (`promo/`, Remotion), mağaza metni ve görselleri, duyurular, basın kiti.
- **Sahip olduğu yerler:** `promo/`; pazarlama planı `docs/production/` altında (Producer ile).
- **Çıktılar:** taslak (`status: draft`) → Cenk onayı.

### 10. Ar-Ge & Pazar Analisti — `research-analyst`

- **Görev:** türdeki (survivors-like, roguelite; mobil ve PC) başarılı ve yeni oyunları, oyuncu yorumlarını, geliştirici konuşmalarını ve pazar sinyallerini inceleyip OF!İŞ'e uyacak fikirleri kanıtıyla bulmak ve önceliklendirmek.
- **Sahip olduğu yerler:** `docs/design/research/`.
- **Çıktılar:** rapor `docs/design/research/YYYY-MM-DD-konu.md` (`status: draft`): özet, fikir kartları (kaynak, neden tuttu, OF!İŞ uyarlaması, maliyet, risk, öncelik, ölçüm), yapmayalım listesi, açık sorular.
- **Devir:** Cenk'in seçtiği fikirler → CEO kartlara böler → Game Designer tasarlar. Ar-Ge kod, sayı ya da oyun metni yazmaz; rakip oyunun adı/karakteri/sanatı kopyalanmaz.

## Devir akışı (örnek)

```
Cenk ─► CEO ─► (toplantı) ─► kartlar: [Designer: kural] → [Narrative: satırlar → approvals/] → [Artist: görsel] → [Engineer: kod] → [QA: doğrulama] → [Release: yayın]
             ◄─ her rol: değişen dosyalar + check sonucu
CEO ─► Cenk: tek rapor + onay dosyası
```

## Veri JSON sahipliği (özet)

| Dosya(lar) | Sahibi | Not |
| --- | --- | --- |
| `wd`, `pd`, `ed`, `evos`, `upg`, `perks`, `career`, `dayrule`, `days`, `ease`, `events`, `bossc`, `nextfx` | Game Designer | sayı ve kural |
| `say`, `quip`, `reply`, `dialog`, `lose`, `morning`, `evening`, `evening_fri`, `mid`, `final`, `bossq`, `arrive`, `opening`, `roster` | Narrative Designer | metin |
| `persona`, `dossier`, `twists`, `commute` | ortak | sayılar Designer, metinler Narrative |
