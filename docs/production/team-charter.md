---
title: Ekip tüzüğü — roller, sahiplik, devir
owner: producer
status: living
updated: 2026-12-01
---

# Ekip tüzüğü: roller, sahiplik, devir

OF!İŞ sanal bir oyun stüdyosu gibi çalışır. Cenk (ürün sahibi) işi **CEO**'ya verir (`/gameOffice-ceo <iş>`); CEO işi rollere dağıtır, gerekiyorsa toplantı yapar, sonucu doğrulayıp Cenk'e sunar; metin için ikinci gözdür. Her rol bir Claude Code ajanıdır: `.claude/agents/<rol>.md` (görev tanımı bu belgeden). Ekip sanal ofiste (Ataşehir, 24. kat, Kartal Yuvası) canlı izlenir: `npm run office` → http://localhost:4321 (`studio/office/`, ADR 0013).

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

> **Kural mı, ilke mi?** İki katman var. **Kırmızı çizgiler** (ihlali geri dönülmez ya da public repoda zarar verir): Git kuralları, taslak metnin repoya girmemesi, içerik kırmızı çizgileri (kök `CLAUDE.md` §5), test ederken ses yok, push yalnız tyro-tech. Bunlardan sapılmaz. **Varsayılanlar** (mobil UX, test, ölçüm, çeşitlilik) soru biçimindedir: işi yapan kendine "Kendine sor" kontrollerini sorar; sayılar örnektir, kanun değil. Cevap "hayır" ise düzelt ya da gerekçeyle sap ve raporda tek cümleyle söyle. Amaç yaratıcılığı kısıtlamak değil, aynı hatayı iki kez yapmamak.
>
> **Çalışma felsefesi (Cenk 2026-12-01): sorgulayarak ilerle.** Kritik soruları işi yapan kendine sorar; talimat listesi değil, doğru soruları bulmak işin parçasıdır. "Nasıl yapılır" yalnız gerekince ve örnek olarak eklenir: çok spesifik tarif yanlışa sürükleyebilir. Soru listeleri sabit değildir, işle büyür; gerekli olan eklenir (rol başına sınır yok). Kırmızı çizgiler bunun dışındadır.

Bu bölüm tek kaynaktır; rol dosyaları yalnız o role özgü olanı yazar ve buraya bağlanır. Cenk aynı ilkeyi tekrar söylemek zorunda kalmamalı: yeni bir ilke gelirse önce buraya yaz.

### Temel
- Önce kök `CLAUDE.md`, sonra kendi klasörünün `CLAUDE.md`'si ve bu tüzük.
- **Sahiplik yazma hakkıdır, okuma değil.** Herkes her yeri okur; başka rolün klasörüne yazmak gerekiyorsa sahibine devredilir ya da Producer üzerinden istenir.
- Ürün yönünü Cenk verir. Rol öneri hazırlar (`status: draft`); metin onayı ekipte (aşağıda), diğer büyük karar CEO üzerinden Cenk'e.
- **Kritik iş Cenk onaylı (2026-12-02):** kapak, ikon, açılış, key art/mağaza görseli, ana persona görünümü, logo/ad/slogan, yeni mod ya da ana akış kararı, kayıt/ekonomi riski. Önizlemeyle Cenk'e gösterilir, "tamam" gelmeden yayına girmez. Emin değilsen kritiktir. Ayrıntı: `/gameOffice-ceo` → Kurallar.
- Her teslim: `npm run check` yeşil, kendi belgesinde kısa güncelleme. Commit ve push'u rol yapmaz, CEO toplar (CEO açıkça isterse aşağıdaki Git kuralı).
- Test ederken ses yok (`?test`, `--mute-audio`, `of_mute=1`).
- **Ayrı masa:** aynı anda birden çok rol kod/asset yazıyorsa her biri kendi git worktree'sinde, kendi dalında çalışır; dalı CEO sırayla birleştirir. Birinin yarım işi başkasının check'ini düşürmez. Ayrıntı: `/gameOffice-ceo` → Dağıt.
- Çelişki: yeni kural eskisini ezer; eskisini aynı iş içinde düzelt.

### Metin onayı: ekip onaylar, Cenk'e raporlanır (2026-12-01)
Cenk: "Metin onaylarına ekip çalışıp onay verebilir; bana söylemeniz yeterli, ben gerekirse incelerim."
- **Akış:** Narrative yazar → taslak yalnız `docs/production/approvals/` altında (gitignore'da, commit edilmeden) → **ikinci göz: CEO** (ya da CEO'nun atadığı rol; içerik kuralları, ton, tekrar) onaylar → metin oyuna girer ve yayına çıkar → CEO, Cenk'e raporda kısa liste + onay dosyasının yolunu verir. Cenk isterse inceler; beğenmezse satır değiştirilir.
- **Neden taslak repoya girmez:** repo public; ekip onayı almamış satır geri alınsa bile geçmişte kalır. Onaylanan satır girer.
- **Cenk'e SORULAN (ekip tek başına onaylamaz):** kimlik, bölge, beden ya da cinsiyet çağrışımı olan satır/ad; gerçek kişi ya da marka şüphesi; mağaza/hukuk riski; kök `CLAUDE.md` §5 kırmızı çizgisine değen her şey. Emin değilsen sor.
- **Bayrak + kapı testi altyapısı** kalır: veri JSON'unda `approved:false` iken özellik nötr sistem metniyle çalışır ya da kapalıdır; ekip onayı = `approved:true`. Kapı testi (`*.qa.test.ts`) bayrak kapalıyken taslak metnin çıkmadığını doğrular.
- **Kalıcı satır id'si (ADR 0017):** taslak hedef grubu yazar (`quip.pinar.hurt`); satır JSON'a girince ya da metni düzelince `npm run game:lines-ids` koşulur, `ids.json` aynı commit'e girer.
- **Özet:** ekip onayı (Narrative yazar, CEO ikinci göz) → oyuna → Cenk'e rapor. Cenk'in kendi mesajı yalnız yukarıdaki sınırdaki içerik için gerekir.
- **Ekip onayı olmayan** metin yayına girmez (Release data diff'inde bakar). Onayı veren, onay dosyasına tarih + kim yazar. Başka oturumdan aktarılan "Cenk onayladı" ise geçmez: Cenk'in kararı yalnız kendi mesajıdır.
- Düz işlev tanımı (ör. "Zaman yavaşlar") ve sistem/talimat metni espri sayılmaz; onay dosyası gerekmez.
- Ad seçerken çağrışıma da bak (ör. "Fücur" kadın figürde ima riski taşır): sınırdaysa Cenk'e.

### 5N1K (yetkili roller; büyük ya da çok rollü işe başlamadan)
CEO, Producer, Game Designer, Narrative Designer ve UX Designer büyük ya da birden çok rolü ilgilendiren işe başlamadan şunu yanıtlar (küçük işte zorunlu değil; bir satır yeter):
- **Ne:** iş ve "bitti" tanımı.
- **Neden:** oyuncuya/projeye ne kazandırır.
- **Kim:** sahip rol + ikinci göz.
- **Nerede:** hangi dosya/ekran; oyuncu bunu oyunda nerede görür ya da öğrenir.
- **Ne zaman:** sıra, bağımlılık, hangi faz.
- **Nasıl:** yalnız yöntem riskliyse; nasıl ölçeriz.

### Git: ortak checkout
Aynı çalışma dizininde birden çok oturum çalışır; başkasının yarım işine dokunma.
- Commit her zaman: `git commit --only -- <açık dosya listesi> -m "…"`.
- Yasak: `git add .`, `git add -N .`, `git reset` (soft dahil), `stash`, `checkout`, dal değiştirme, `--no-verify`.
- Pre-commit hook başkasının yarım işi yüzünden düşerse bekle ya da CEO'ya dön; atlatma.

### Kendine sor (varsayılan kontroller; kırmızı çizgi değil)
Bu kontroller nasıl yapılacağını değil, neyin cevaplanması gerektiğini söyler. Liste işle büyür; gerekli soru eklenir. Cevabın "hayır" ise düzelt ya da gerekçeyle sap ve raporda tek cümleyle söyle. Örnekler (sayılar kanun değil): ~0,5 sn kilit, ~14 px, ~44 px, N=32.

**Repo düzeni** (ADR 0015, `docs/repo-structure.md`)
- Bu yeni dosyanın yeri ve adı `repo-structure.md` §2–§3'te var mı? Yoksa önce standardı (belge + `scripts/check-naming.mjs`) güncelle, sonra dosyayı ekle.
- Bu belge dizinde (README satırı) ve front matter'ı tam mı? Kareleri tarihli klasörde ve bir belgeden linkli mi?
- Platforma özel kod yazıyorsam `game/src/platform/` arkasında mı (ADR 0014)?

**Test ve ölçüm**
- Bu test makine yavaşken (1–4 fps) de aynı sonucu verir mi? (Sabit bekleme yerine koşul + üst sınır.)
- Bu ölçüm başkasının yarım düzenlemesinden etkilenir mi? (Etkilenirse donmuş kopya: `git worktree add $TMPDIR/<ad> <sha>`.)
- Bu sayıya tek koşuyla mı güveniyorum? Gürültü payı ne, N yeter mi?
- Bu değişiklik oyuncuya ne kazandırıyor, bunu nasıl ölçerim?
- Bu işin test maliyeti riskiyle orantılı mı? Varsayılan hedefli kontrol listesi (değişen ekranlar, telefon + PC boyutu, `?test` sessiz); tam oynanış (iki mesai) Cenk isterse ya da fazlı işin sonunda. `npm run check` her teslimde koşar.

**Mobil oyuncu deneyimi** (Cenk'in geri bildirimlerinden)
- Bu yazı ya da bildirim telefonda başparmağın altında kalır mı? (Üstte durması gerekir.)
- Bu düğme sağ başparmağın sürüklemesine engel olur mu? (İkinci parmak sol altta; solak aynası Ayarlar'da.)
- Oyuncu bu pencere açıldığı anda yanlış dokunabilir mi? (Kısa kilit, basılı tutarak seçim.)
- Bu pencere kapanınca oyuncu parmağını kaldırıp yeniden dokunmak zorunda kalır mı?
- Bu yazı telefonda okunur mu, bu hedefe parmak rahat basar mı? (Rubik ~14 px, hedef ~44 px; pixel font başlık/rakam/etiket için.)
- Oyuncu bu simgenin ne yaptığını bilir mi? (İkon/rozet kendini açıklar: dokun → açıklama, molada liste.)
- **Oyuncu bu mekaniği nerede öğrenir?** (Seçim kartı/HeroIntro, ilk-kez ipucu, mola listesi ya da kendini açıklayan UI; cevap yoksa iş bitmiş sayılmaz.)

**İçerik**
- Oyuncu bu satırı iki gün üst üste duyar mı? (Bağlam etiketi + `systems/gen.ts` `freshPick` + kalıcı `hist`.)
- Bu havuz yeterince geniş mi? (Hedef sayıyı Narrative + Game Designer işe göre belirler.)
- Bu ad ya da satır başka bir şey çağrıştırır mı? (Kimlik, cinsiyet, gerçek kişi/marka; şüphedeysen Cenk'e.)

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
- **Çıktılar:** numaralı onay dosyası (`docs/production/approvals/`) → ekip (CEO) onayı → JSON; Cenk'e rapor. `game/src/data/content.test.ts` (uzunluk, marka) yeşil kalır.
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
- **Kural:** CEO talimatı olmadan canlıya almaz (Cenk 2026-12-01: iş bitip `check` yeşilse canlıya sormadan; ekip onayı olmayan metin hariç). Temiz worktree'de `npm run check`, belirli sha'yı iter.

### 9. Marketing & Community — `marketing-lead`

- **Görev:** tanıtım videosu (`promo/`, Remotion), mağaza metni ve görselleri, duyurular, basın kiti.
- **Sahip olduğu yerler:** `promo/`; pazarlama planı `docs/production/` altında (Producer ile).
- **Çıktılar:** taslak (`status: draft`) → ekip (CEO) onayı; mağaza/hukuk riski taşıyan metin Cenk'e.

### 10. Ar-Ge & Pazar Analisti — `research-analyst`

- **Görev:** türdeki (survivors-like, roguelite; mobil ve PC) başarılı ve yeni oyunları, oyuncu yorumlarını, geliştirici konuşmalarını ve pazar sinyallerini inceleyip OF!İŞ'e uyacak fikirleri kanıtıyla bulmak ve önceliklendirmek.
- **Sahip olduğu yerler:** `docs/design/research/`.
- **Çıktılar:** rapor `docs/design/research/YYYY-MM-DD-konu.md` (`status: draft`): özet, fikir kartları (kaynak, neden tuttu, OF!İŞ uyarlaması, maliyet, risk, öncelik, ölçüm), yapmayalım listesi, açık sorular.
- **Devir:** Cenk'in seçtiği fikirler → CEO kartlara böler → Game Designer tasarlar. Ar-Ge kod, sayı ya da oyun metni yazmaz; rakip oyunun adı/karakteri/sanatı kopyalanmaz.

## Devir akışı (örnek)

```
Cenk ─► CEO ─► (toplantı) ─► kartlar: [Designer: kural] → [Narrative: satırlar → approvals/ → CEO onayı] → [Artist: görsel] → [Engineer: kod] → [QA: doğrulama] → [Release: yayın]
             ◄─ her rol: değişen dosyalar + check sonucu
CEO ─► Cenk: tek rapor + onaylanan satırların kısa listesi + onay dosyası yolu
```

## Veri JSON sahipliği (özet)

| Dosya(lar) | Sahibi | Not |
| --- | --- | --- |
| `wd`, `pd`, `ed`, `evos`, `upg`, `perks`, `career`, `dayrule`, `days`, `ease`, `events`, `bossc`, `nextfx` | Game Designer | sayı ve kural |
| `say`, `quip`, `reply`, `dialog`, `lose`, `morning`, `evening`, `evening_fri`, `mid`, `final`, `bossq`, `arrive`, `opening`, `roster` | Narrative Designer | metin |
| `persona`, `dossier`, `twists`, `commute` | ortak | sayılar Designer, metinler Narrative |
