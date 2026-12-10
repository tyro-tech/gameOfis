---
title: Yol haritası — seviye atlatan işler (iki rapordan)
owner: producer
status: draft
updated: 2026-12-11
---

Not: tempo seçimi (kısa/tam mesai) 2026-12-10'da kaldırıldı; gün tek tempo, boss hariç 3 dk; Öğle Arası yok. Bu belge tarihî kayıttır.

# Yol haritası (Kart T4)

Cenk: "Kalan raporlarda bize seviye atlatacak işleri listele ve iş planı oluşturun; onları sonra yapalım." **Bu belge yalnız plandır; hiçbir iş başlamadı.** Cenk numarayla seçer (§6), kararlar §7'de.

## 0. Giriş

**Kaynaklar (yalnız ikisi):**
- A: [genre-ideas](../design/research/2026-12-01-genre-ideas.md): 14 fikir, hiçbiri seçilmemişti. "A#n" = fikir n.
- B: [graphics-roadmap v2](../art/graphics-roadmap.md): kalan görsel işler. "B-xxx" = kalem adı.

**Kapsam dışı:** revizyon v1 playtest maddeleri (C3, D2, F4, J1, M…); iki raporun "Yapmayalım" listeleri (enerji/gacha, 30 dk run, temel silahı göreve kilitlemek, erken Endless, persona başına zorluk sıfırlama, online co-op, shader bloom/CRT, Light2D, karışık piksel).

**His paketi notu:** `2026-12-01-feel-and-presentation.md`'nin 8 maddesi ayrı CEO oturumunda ("His paketi") yürüyor. Bu planda yoktur; örtüşen görsel işler §5'te "His paketinde devam ediyor" diye işaretli. His paketi `UIScene.ts`, `GameScene.ts` ve `theme.ts`'e yazıyor: bu dosyalara dokunan R14 ve R15 His paketi birleşmeden başlamaz.

**Birleştirmeler:** A#1 + A#11 sayılı kart → R2. A#7 "sonraki hedef" Faz 1'de (kilit + evrim verisinden beslenir), A#6 Hedefler Faz 3'te ona bağlanır. A#3 üçe bölündü (etiket alanı, takaslı pasif zinciri, departman bonusu) çünkü Bedo'nun zinciri bunu istiyor.

**Maliyet:** Bedo'nun düzeltmesi esas, Hüseyin'in tahmini parantezde. XS < yarım gün · S ~1 gün · M 2–4 gün · L 1 hafta+.

**İki görüşün uzlaştırılması (Özlük A#5 nerede?):** Hüseyin A#5'i Faz 3'e, Bedo Faz 2'ye çekmişti. Karar: **bölüyorum.** Hedefler panosu açacağı seçenek yoksa boş kalır (Bedo haklı), ama A#5'in tamamı M ve "Kapsam Dışı + reçete görünürlüğü build'i fazla kolaylaştırabilir" riski taşıyor (Hüseyin haklı). Bu yüzden *Kapsam Dışı + Atla* Faz 2'ye girer (R11, ölçüm R1'den sonra, üst sınırlı); *Başlangıç Zimmeti + ikiz kalemler* Faz 3'te kalır (R17, Hedefler'le birlikte açılır). Hedefler (R16) Hüseyin'in Faz 2'sinden Faz 3 başına alındı: L iş, ve açacağı içerik (Tadil dalı, takaslı pasif, Kapsam Dışı) önce var olmalı.

**Ortak kurallar:** kodlu her iş `npm run check` yeşil; denge sayısı Bedo'nun; yeni mizah/oyun metni Narrative yazar, **Cenk onaylar** (`/gameOffice-line`), onaysız oyuna girmez; test sırasında ses yok.

**Dosya trafiği (aynı dosyaya tek yazar):** `game/src/systems/progression.ts` `offer()` Faz 2'de şu sırayla, **sıralı ve tek elden**: R7 → R10 → R8 → R9 → R11 → R12 (R13 boss tarafında, `offer()`'a girmez). Her adımdan sonra R1 ölçümü; yeni pasif evrim eşlerini seyreltir, evrim oranı yeniden ölçülür.

## 1. Faz 1: hemen değer katan küçük işler

| # | İş | Kaynak | Neden | Sahibi | Maliyet | Bağımlılık | Çakışma | Bitti tanımı |
|---|---|---|---|---|---|---|---|---|
| R1 | **Ölçüm altyapısı:** denge botu hangi kartın teklif edildiğini ve seçildiğini saysın; evrim görme oranı raporlansın | Bedo (toplantı); A#1, A#4 ölçüm satırları | Takaslı pasif ve Tadil bunsuz ayarlanamaz | game-designer (+engineer bağlama) | S–M | yok | `balance.mjs` (game/tools), `progression.ts` okuma | `npm run game:balance` çıktısında kart başı teklif/seçim tablosu ve kısa mesaide evrim oranı (bugün ~%1,5) var |
| R2 | **Evrim reçetesi görünür + sayılı kartlar:** kartta "evrime 1 adım" rozeti ve eş-pasif ikonu (zaten var), molada reçete satırı, Sicil'de keşfedilen evrimler ("Onaylı Prosedürler"), kartta sayı hep yazılı ("+%12 → toplam +%36") | A#1 + A#11 (sayılı kart kısmı), B yok | Hedef görünür olunca kart seçimi plana döner; evrim oranına doğrudan dokunur | ux-designer (ekran), engineer (kod), narrative (sayfa adı) | S (Bedo: reçete XS + sayılı kart S; Hüseyin: S) | R1 ölçüm önce (önce/sonra) | `UIScene.ts`, kart bileşeni, `dossier.json` (R4 de okur) | Mola ekranında taşınan silahların reçete satırı; Sicil'de keşfedilen evrim listesi; her kartta sayı yazılı; ilk keşfe kadar tarif "?" (karar K1) |
| R3 | **İlk-kez ipuçları (kademeli öğretim):** her sistemin ilk karşılaşmasında tek satır, tek sefer (ilk evrim adayı, ilk lanet, ilk gündem, ilk boss halkası); etiketli envanter şeridi | A#11 | Öğretici ekranı olmadan sistem anlaşılır; yeni oyuncu kaybı azalır | narrative (metin) + **Cenk onayı**, ux-designer, engineer | S–M | R2 (aynı kart bileşeni) | `UIScene.ts`, ilk-kez bayrakları (kayıt) | 4 ilk-kez satırı Cenk onaylı; her biri bir kez görünür; playtestte "bu ne?" sayısı düşer |
| R4 | **Tutanakta "sonraki hedef" + büyük "Aynı Gün Tekrar" düğmesi** (≥44 px) | A#7 | "Bir daha" kararı saniyeler içinde verilir | ux-designer (ekran), engineer, narrative (hedef satırı) | S | R2 (evrim verisi); K11 (aynı gün tekrar kararı) | `UIScene.ts` tutanak, `lose.json` altına satır | Tutanakta tek satır en yakın hedef (kilit/evrim/Sicil'den); düğme dokunma hedefi ≥44 px; tutanaktan 10 sn içinde yeni run başlatma ölçülür |
| R5 | **Kahraman dış çizgisi:** önce canlıda doğrula; yoksa persona renginde 1 px dış çizgi | B-Okunurluk (❓) | Kalabalıkta kahraman kaybolmasın; durum "doğrulanmadı" | artist (doğrulama, renk), engineer | XS | yok | `GameScene.ts` (His paketi dokunuyor: sırala) | Önce/sonra ekran görüntüsü; 5 personada okunur; FPS değişmez |
| R6 | **RNG tohum doğrulaması (spike):** **✓ 2026-12-01: kısmen; ayrıntı R21.** oyun rastgeleliği tek kaynaktan mı tohumlanıyor (`3e8adef` kısmen çözmüş olabilir) | A#13 Devir (Engineer) | Günün Vakası (R21) bunsuz tahmin edilemez | engineer | XS | yok | yalnız okuma, kod yazılmaz | Yazılı cevap: evet/hayır + gereken değişiklik listesi; R21 maliyeti güncellenir |

## 2. Faz 2: derinlik ve tekrar oynanma

| # | İş | Kaynak | Neden | Sahibi | Maliyet | Bağımlılık | Çakışma | Bitti tanımı |
|---|---|---|---|---|---|---|---|---|
| R7 | **Etiket alanı + kart şeridi:** silahlara 1–2 etiket (Kırtasiye, Dijital, İkram, Ağ), kartta renkli şerit | A#3 (ilk adım) | Takaslı pasif ve departman bonusu bu alana yaslanır | game-designer (dağılım), engineer, ux-designer (şerit) | S | R1 | `wd.json`, `pd.json`, kart UI; **R10 aynı `wd.json`'a yazar: R7 önce** | 11 silahın etiketi var; etiket dağılımı dengeli (tek etiket aşırı kalabalık değil); kartta şerit okunur |
| R8 | **Takaslı pasifler:** 4–6 yeni artı-eksi pasif (kartta artı yeşil, eksi kırmızı satır) | A#4 | Düz yüzde artışı her zaman doğru cevap; takas seçimi karara çevirir | game-designer, narrative (ad/metin) + **Cenk onayı**, engineer | M (Hüseyin: S–M) | R7 (etiket), R1 | `pd.json`, `evos.json` (yeni pasif evrim eşlerini seyreltir), `progression.ts` `offer()` | Takaslı kart seçilme oranı ölçüldü (hiç seçilmiyor = eksi fazla; hep seçiliyor = bedava); evrim oranı yeniden ölçüldü; eksi satır mobilde okunur |
| R9 | **Departman bonusu kartı:** aynı etiketten 2 silah → küçük bonus kartı teklif havuzuna girer | A#3 (son adım) | Az içerikle kombinasyon katlanır | game-designer, engineer, narrative (kart adı) + Cenk onayı | S–M | R7, R8 | `progression.ts` `offer()`, `wd.json` | Her etiket için 1 bonus kartı; run başına farklı build arketipi sayısı ölçüldü |
| R10 | **Tadil Onayı, pilot 4 silah:** silah sv3'te 2 davranış dalından biri; "aynı terfide ikisi gelmez" kuralı (tadil sv3, evrim sv4 `EVO_LV=4` aynı yuvaya yarışır) | A#2 | Garantili "silahım dönüştü" doruk anı; orta oyun boşluğu | game-designer, engineer, narrative (dal adları) + **Cenk onayı** | L (Bedo, 4 silah pilotu; Hüseyin: M) | R7 (etiket), R2 (evrim teklif kuralı), R1 | `wd.json`, silah davranış kodu, `progression.ts` `offer()` | 4 silahta 2'şer dal; evrim kilitlenmez; iki dalın seçilme dengesi %35–65 [T]; 3.–6. dk seçim süresi ölçüldü |
| R11 | **Özlük v1: Kapsam Dışı + Atla** (GDD'de var, kodda yok) | A#5 (ilk yarı) | Hedefler panosunun açacağı ilk seçenekler; kalıcı ilerleme güç değil kontrol verir | game-designer (üst sınır), engineer, ux-designer | M | R1 (build kolaylığı ölçümü); K12 | `upg.json` (kayıt göçü), `progression.ts` `offer()` | İki kalem Özlük'te alınır; Kapsam Dışı sayısı üst sınırlı; prim harcama dağılımında stat dışı pay ölçüldü; eski kayıt bozulmaz |
| R12 | **Öğle Arası:** 12:30'da tek ekran (3 teklif ya da "yemekhaneye inme"), zaman durur | A#10 | 5 dk'lık run'da ritmi böler, 3. dk terfi düşüşünden önce karar anı verir | game-designer, engineer, ux-designer | M | R1; K4 (5 dk'da mı) | `momentum.ts`, `progression.ts` `offer()`, mevcut mola UI | Medyan mola süresi < 6 sn [T]; 3.–5. dk terfi/kart sayısı ölçüldü |
| R13 | **Boss'a gündem maddesi:** 6–8 maddelik havuz, intro kartında görünür | A#12 | Aynı 5 boss'a tek kuralla yeni his, yeni boss çizmekten ucuz | game-designer, narrative (maddeler) + **Cenk onayı**, engineer, ux-designer (intro kartı) | M–L (Hüseyin: M) | gündem ekseniyle çakışma kuralı | `bossc.json`, `agenda.json` (gündem boss eksenini kullanıyorsa madde gelmez), boss intro | Maddeler Cenk onaylı; gündemle çakışmaz; boss başına öldürme süresi varyansı ölçüldü |
| R14 | **BitmapText HUD + hasar sayıları (G6)** | B-G6, Yazı 2 (b) | Hem keskin hem web fontundan hızlı; iPhone'da metin dokusu yeniden üretimi azalır | engineer (kod), artist (BitmapText atlası, glif) | M | **His paketi birleşince** (aynı UI dosyaları, ₺ glifi orada) | `UIScene.ts`, `GameScene.ts`, `main.ts` font | HUD sayıları BitmapText; önce/sonra ekran görüntüsü; `game:phone` FPS değişmez veya artar |
| R15 | **Partikül + ölüm kalıcılığı (An 2 kalanı):** Kenney Particle Pack'ten 2–3 palete indirilmiş parça (kâğıt, kıvılcım, kahve); yerde kalan havuzlu, düşük alfa, üst sınırlı leke | B-An 2, Juice (⏳) | Partikül hiç yok, efektler el yapımı; vuruş dili tamamlanır | engineer (FX, havuz), artist (dokular) | M | **His paketi birleşince** (slow-mo ve evrim glow orada) | `GameScene.ts`, `systems/shatter.ts` yakını | Level-up açılışında takılma yok (kök `CLAUDE.md` §5); **iPhone'da `game:phone` FPS ölçümü kabul şartı**; leke üst sınırı sabit |

## 3. Faz 3: uzun vade ve meta

| # | İş | Kaynak | Neden | Sahibi | Maliyet | Bağımlılık | Çakışma | Bitti tanımı |
|---|---|---|---|---|---|---|---|---|
| R16 | **Yıllık Hedefler panosu:** Sicil'de 30–40 hedef, her biri bir *seçenek* açar; kilitli kartta "nasıl açılır"; hedefler 1–3 run'da biter, temel silah/slot asla kilitlenmez | A#6 | Her run bir hedefe sayılır; "ne açarım?" cevabı ekranda | game-designer (hedef/sayaç), narrative (hedef metinleri) + **Cenk onayı**, engineer, ux-designer | L (Bedo; Hüseyin: M) | R4 ("sonraki hedef" buraya bağlanır), R10/R8/R11 (açacağı içerik); K3 | yeni `goals.json`, kayıt + `dossier.json`, Sicil UI | Panoda ≥30 hedef; her hedef var olan bir seçeneği açar; tutanak hedefi R4 ile bağlı; boş seçenekli hedef yok |
| R17 | **Özlük v2: Başlangıç Zimmeti + ikiz kalemler** (Kıdem ↔ Esnek Kadro) | A#5 (ikinci yarı) | Hades tarzı gerçek seçim; ekonomi anlam kazanır | game-designer, engineer, narrative (ad) + Cenk onayı | M | R11, R16; K2 (eski stat kalemleri) | `upg.json` (kayıt göçü), Özlük ekranı | İkizlerden biri aktif; eski kayıt göç eder; build kolaylığı R1 ile kontrol edildi |
| R18 | **Tadil genişleme: kalan 7 silah** | A#2 | 22 davranışın tamamı; her silahta doruk an | game-designer, engineer, narrative + Cenk onayı | L | R10 pilot sonucu | `wd.json`, silah kodu | 11 silahta 2'şer dal; dengesiz dal yok |
| R19 | **Sözleşme Tipi:** Özlük'te kalıcı ayar, 3–4 kural (Proje Bazlı, Yarı Zamanlı, Danışman…), Hedeflerle açılır | A#8 | Az içerikle "yeni oyun" hissi | game-designer, engineer, narrative + Cenk onayı | M | R16, R17 | `upg.json` (kayıt göçü), run başlangıç akışı | Sabah ekranı kalabalıklaşmaz; kullanım dağılımı tek tipe yığılmaz |
| R20 | **Performans Notu merdiveni (final sonrası):** Not 1–5, her not öncekini tutar + mevcut bir lanet/gündemi zorunlu kılar; hesap geneli, persona başına rozet | A#9 | Final sonrası "neden oynayayım"ın cevabı | game-designer, engineer, narrative (not adları) + Cenk onayı | S–M (Hüseyin: M) | R16; K5 | kayıt + `dossier.json`, `agenda.json` (zorunlu mod) | Kademe başına tek zorluk ekseni; sıfırlama yok; Sicil'de rozet |
| R21 | **Günün Vakası (tohumlu günlük mesai):** tarihten sabit tohum, çevrimdışı, seri sayacı, kilit açmaz | A#13 | Günlük dönüş nedeni, canlı operasyon yok | engineer, game-designer, ux-designer | S–M, M'ye yakın (R6 spike 2026-12-01: gün katmanları tohumlu, run içi tek `rng` akışı kozmetikle paylaşılıyor → akış ayırma ~15 dosya, ~1,5–2 gün; `?seed` tekrarları ve denge bot tohumları kayar, denge yeniden ölçülür) | R6 ✓, K5, His paketi birleşmesi (GameScene, bosses.ts, ulti-fx.ts) | RNG kaynağı (`rng.ts`, `gen.ts`), başlık menüsü, kayıt | Aynı gün aynı gündem/lanet/persona/kart sırası; liderlik tablosu yok |
| R22 | **"Işıklar kapandı" modu + boss evre renk kayması** (monitör + koridor ışığı, kahraman çevresinde ışık havuzu) | B-Işık 2 (c, d) | Akşam atmosferi, ışık farklı sanatı birleştirir | artist (renk/doku), engineer | M | **His paketi ışık eksikleriyle örtüşme doğrulanır** (örtüşen kısım düşer); K7 | `systems/office.ts`, `UIScene.ts` mood | Additive sprite ≤ ~40; `game:phone` FPS değişmez; önce/sonra ekran görüntüsü |
| R23 | **VT323 ikinci pixel font** (VHS mola, Bedo/sistem satırları) | B-Font, Yazı 2 sonrası | ₺ ve Türkçe tam; mola ve sistem satırlarına karakter | engineer, artist | XS | R14; K8 | `main.ts` font yükleme | Yükleme süresi artışı ölçüldü; VHS mola satırlarında kullanılır |

## 3b. Ayrı mod: Teslim Haftası (Cenk 2026-12-01)

Deadly Days: Roadtrip'ten gelen üç fikir ana kampanyaya değil **ayrı bir moda** gider: ana hikâye (5 dk mesai, sabah yolu) sade kalır, büyük sistemler ana dengeyi bozmadan denenir. Fazla Mesai'den sonra ikinci mod: biri gece boyu hayatta kalma, öbürü hafta boyu strateji. **Başlangıç şartı:** Fazla Mesai canlıda ve oynanma verisi geldi (erken çok mod = dağılma riski).

| # | İş | Kaynak | Neden | Rol | Maliyet | Bağımlılık | Dosya/sistem | Bitti ölçütü |
|---|---|---|---|---|---|---|---|---|
| R30 | **Hafta rotası (iskelet):** Pazartesi→Cuma harita; her gün riskli-ödüllü ya da sakin dal | Deadly Days | Modun omurgası; karar ve risk katmanı | game-designer, ux-designer, engineer, narrative | M | Fazla Mesai canlı + veri; gündem/lanet sistemi | yeni mod akışı, harita ekranı, `agenda.json` | Haftada 2–3 dal; dal seçimi tek yola yığılmaz |
| R31 | **Raporu yetiştir (günün hedefi):** noktada (yazıcı/toplantı odası) birkaç sn dayan, teslim = gün kazanıldı, yetişmezse proje batar | Deadly Days | "Sadece hayatta kal"a somut hedef ve gerilim | game-designer, engineer, narrative (ad/satır) + ekip onayı | M | R30 | `GameScene.ts`, yeni olay noktası, `momentum.ts` | Bekleme sırasında dünya akar; teslim oranı ve gün süresi ölçüldü |
| R32 | **Zimmet Çantası:** terfi eşyaları çekmece ızgarasına yerleşir, yan yana gelenler birbirini güçlendirir, aynı iki eşya birleşip evrime ara basamak olur; çanta hafta boyu taşınır | Deadly Days + Ar-Ge etiketleri (R7) | Build derinliğini en çok artıran fikir; modda anlam kazanır | game-designer, engineer, ux-designer, artist (ikon) | L | R30, R31, R7 | yeni envanter sistemi, terfi akışı, UI | Izgara mobilde tek parmakla kullanılır; komşuluk bonusları okunur; build çeşitliliği ölçüldü |

## 4. Faz 4: mağaza ve yayın hazırlığı

| # | İş | Kaynak | Neden | Sahibi | Maliyet | Bağımlılık | Çakışma | Bitti tanımı |
|---|---|---|---|---|---|---|---|---|
| R24 | **Mağazada "5 dakikalık mesai":** ilk görsel + alt başlık + promo'nun ilk 3 sn'si saat akışı | A#14 | Kısa run farklılaştırıcı ama vitrinde söylenmiyor | marketing-lead (metin + **Cenk onayı**) | S | K6 (gelir modeli), R27 | `promo/`; Plan: `docs/production/store-plan-tr.md` (Türkiye App Store + Google Play, önce TR listeleme; ekip kararı 2026-12-01) | Mağaza ilk görseli ve alt başlık Cenk onaylı; promo ilk 3 sn saat akışı |
| R25 | **G5: LimeZu ofis dekoru + Künye ekranı + `THIRD_PARTY_NOTICES.md`** | B-G5 | Ofis dekoru zenginleşir; credit lisans gereği zorunlu | artist (quantize, atlas), engineer (Künye) | M + ~$7 | K9 | atlas, yeni Künye ekranı; ham PNG repoya girmez (`~/OFIS-assets/`) | Yalnız quantize atlas commit'li; Künye'de tüm credit'ler; dosya var |
| R26 | **Marka çizim denetimi:** "in" kartı, yeşil balon ve ara sahneler gerçek logoya benzemiyor mu | B-Risk (◐, "doğrulanmadı") | Kök `CLAUDE.md` §5 marka kuralı; mağaza öncesi hukuki gözden geçirmeye girdi | qa-engineer (tarama), artist (düzeltme) | XS–S | yok | `icons.ts`, `art/cutscenes.js` | Her marka göndermesi için yazılı karar (kalır/değişir); mağaza öncesi hukuki gözden geçirme listesi hazır |
| R27 | **G7: kapsül/key art + App Store ikonu** (dış sanatçı) | B-G7 | Mağazada bütçenin en verimli yeri | artist (yönerge), dış sanatçı, marketing-lead | $150–500 | K10 | `docs/art` yönerge | 231 px altında okunur; Cenk onayı |
| R28 | **G8: 4 kahraman spritesheet (isteğe bağlı)** | B-G8 | Ana karakterlerde premium his | dış sanatçı, artist | ~$520 | K10; R27 sonrası | atlas | Palete uygun 4 sheet; atlas değişimi kırılmaz |

## 4b. Tekrarlayan işler

Fazlara girmez; takvimle döner. Ekip kararı (Cenk adına, 2026-12-01): rakip takibi üç ayda bir.

| # | İş | Kaynak | Sahibi | Maliyet | Takvim | Bitti tanımı |
|---|---|---|---|---|---|---|
| R29 | **Rakip takibi (3 ayda bir):** ofis temalı survivors-like rakiplerin yorum sayısı/puanı; yeni çıkan/duyurulan ofis-survivors oyunları; Türkiye mağazalarında benzer ad kontrolü | `docs/design/research/2026-12-01-office-humor-landscape.md` §6 Kararlar | research-analyst | XS–S | İlk 2027-03-01, sonra her 3 ayda (06-01, 09-01, 12-01) | `docs/design/research/` altında tarihli kısa güncelleme notu + research README'sine satır; değişen bir risk varsa CEO'ya bildirilir |

## 5. His paketinde devam ediyor (planlanmadı)

Bu satırlar B'den gelir ama His paketi oturumunda yapılıyor. Burada yalnız çakışma notu var; iş yok.

| B kalemi | Durum | Çakışma notu |
|---|---|---|
| ₺ glifi (Yazı 2 a, `U+20BA`) | His paketinde devam ediyor | R14 (BitmapText) bunun üstüne kurulur |
| Diyalog vurgu işaretleri (Yazı 2 c) | His paketinde devam ediyor | yalnız çakışma; `UIScene.ts` |
| Silah/efekt ışığı (Işık 2 a) | His paketinde devam ediyor | R22 ve R15 `GameScene.ts` dokunmadan önce birleşmeyi bekler |
| Slow-mo ve ulti renk dili (Işık 2 b) | His paketinde devam ediyor | An 2 ulti sorusu (B açık soru 5) bu kapsamda çözülür |
| Kart eğilme + "ONAY" damgası (An 2) | His paketinde devam ediyor | R2/R3 aynı kart bileşenine dokunur: His paketi bitmeden kart UI işi başlamaz |
| Evrim töreni glow'u (An 2, preFX) | His paketinde devam ediyor | R15 yalnız partikül ve ölüm kalıcılığını alır |
| Ulti çubuğu, persona ultileri, lafı kes, vurgulu diyalog, yavaşlatma/vuruş dili | His paketinde (feel-and-presentation 8 madde) | planlanmadı |

**Sıralama uyarısı:** R2, R3, R5, R14, R15, R22 `UIScene.ts`/`GameScene.ts`/kart bileşenine dokunur; His paketi birleşince başlamaları tercih edilir. His'ten bağımsız başlayabilenler: R1, R6, R7, R11 (veri ağırlıklı).

## 6. Cenk için tek özet tablo

| # | İş | Faz | Sahibi | Maliyet | Bir cümle |
|---|---|---|---|---|---|
| R1 | Ölçüm altyapısı | 1 | game-designer | S–M | Denge botu kart teklif/seçimini ve evrim oranını saysın. |
| R2 | Evrim reçetesi + sayılı kart | 1 | ux-designer | S | Mola reçetesi, Sicil'de keşfedilenler, kartta sayı yazılı. |
| R3 | İlk-kez ipuçları | 1 | narrative | S–M | Her sistem ilk göründüğünde tek satır, bir kez. |
| R4 | Sonraki hedef + Aynı Gün Tekrar | 1 | ux-designer | S | Tutanakta en yakın hedef ve büyük tekrar düğmesi. |
| R5 | Kahraman dış çizgisi | 1 | artist | XS | Doğrula, yoksa persona renginde 1 px çizgi. |
| R6 | RNG tohum doğrulaması | 1 | engineer | XS | Günün Vakası mümkün mü, yazılı cevap. |
| R7 | Etiket alanı + şerit | 2 | game-designer | S | Silahlara etiket, kartta renkli şerit. |
| R8 | Takaslı pasifler | 2 | game-designer | M | 4–6 artı-eksi pasif. |
| R9 | Departman bonusu | 2 | game-designer | S–M | Aynı etiketten 2 silah bonus kartı açar. |
| R10 | Tadil Onayı (4 silah pilotu) | 2 | game-designer | L | Silah sv3'te iki davranış dalından biri. |
| R11 | Özlük v1: Kapsam Dışı + Atla | 2 | game-designer | M | Kalıcı ilerleme seçenek açmaya başlar. |
| R12 | Öğle Arası | 2 | game-designer | M | 12:30'da tek ekranlık ara karar. |
| R13 | Boss gündem maddesi | 2 | game-designer | M–L | Aynı 5 boss'a intro kartında tek kural. |
| R14 | BitmapText HUD (G6) | 2 | engineer | M | HUD ve hasar sayıları keskin ve hızlı. |
| R15 | Partikül + ölüm kalıcılığı | 2 | engineer | M | Kâğıt/kıvılcım partikülü, yerde kalan leke. |
| R16 | Yıllık Hedefler | 3 | game-designer | L | 30–40 hedef, her biri bir seçenek açar. |
| R17 | Özlük v2: Zimmet + ikizler | 3 | game-designer | M | Başlangıç Zimmeti ve Kıdem/Esnek Kadro ikizi. |
| R18 | Tadil: kalan 7 silah | 3 | game-designer | L | 11 silahın hepsinde dallar. |
| R19 | Sözleşme Tipi | 3 | game-designer | M | Run başı kural değiştirici. |
| R20 | Performans Notu | 3 | game-designer | S–M | Final sonrası birikimli kademeler. |
| R21 | Günün Vakası | 3 | engineer | S–M | Tohumlu günlük mesai, seri sayacı. |
| R22 | Işıklar kapandı + boss renk kayması | 3 | artist | M | 18:00 sonrası atmosfer. |
| R23 | VT323 font | 3 | engineer | XS | VHS mola ve sistem satırlarına ikinci pixel font. |
| R30 | Teslim Haftası: hafta rotası | mod | game-designer | M | Ayrı mod iskeleti: günler arası risk/ödül haritası. |
| R31 | Teslim Haftası: raporu yetiştir | mod | game-designer | M | Günün hedefi: noktada dayan, raporu teslim et. |
| R32 | Teslim Haftası: Zimmet Çantası | mod | game-designer | L | Hafta boyu taşınan eşya ızgarası, komşuluk bonusu. |
| R24 | Mağaza "5 dakikalık mesai" | 4 | marketing-lead | S | Kısa run vitrinin ana vaadi. |
| R25 | G5 LimeZu + Künye + NOTICES | 4 | artist | M + ~$7 | Zengin ofis dekoru, lisans credit'i. |
| R26 | Marka çizim denetimi | 4 | qa-engineer | XS–S | Mağaza öncesi logo benzerliği taraması. |
| R27 | G7 kapsül/key art + ikon | 4 | artist (+dış) | $150–500 | Mağaza vitrini. |
| R28 | G8 4 kahraman sheet (isteğe bağlı) | 4 | dış sanatçı | ~$520 | Ana karakterler için premium çizim. |
| R29 | Rakip takibi (3 ayda bir) | tekrarlayan | research-analyst | XS–S | İlk 2027-03-01; yorum/puan, yeni ofis-survivors, TR ad kontrolü. |

**Toplam: 28 faz işi** (Faz 1: 6 · Faz 2: 9 · Faz 3: 8 · Faz 4: 5) + 1 tekrarlayan (R29) = 29.

## 7. Cenk'in vereceği kararlar

| K | Soru | Etkilediği iş | Kaynak |
|---|---|---|---|
| K1 | Evrim tarifleri baştan açık mı, ilk keşiften sonra mı? (öneri: ilk keşfe kadar "?", eş-pasif ikonu görünür) | R2 | A açık soru 1 |
| K2 | Özlük'e ikiz kalemler gelirse eski stat kalemleri kalsın mı, sıfırlansın mı? | R17 | A açık soru 2 |
| K3 | Yıllık Hedefler ne açsın: yalnız seçenek ve kozmetik mi, personalar da mı? | R16 | A açık soru 3 |
| K4 | Öğle Arası 5 dk'lık mesaide de olsun mu, yalnız tam mesaide mi? | R12 | A açık soru 4 |
| K5 | Final sonrası: Performans Notu mu, Günün Vakası mı, ikisi mi? | R20, R21 | A açık soru 5 |
| K6 | Mağazada "5 dakikalık mesai" ana vaat olsun mu (gelir modeli kararına bağlı)? | R24 | A açık soru 6 |
| K7 | "Işıklar kapandı" yalnız akşam twist'inde mi, her günün 18:00 sonrası mı? | R22 | B açık soru 1 |
| K8 | VT323 ikinci pixel font olarak eklensin mi (biraz daha yükleme)? | R23 | B açık soru 2 |
| K9 | G5 için LimeZu (~$7, credit zorunlu) alınsın mı? | R25 | B açık soru 3 |
| K10 | G7 kapsül/key art bütçesi ($150–500) ve zamanı; isteğe bağlı G8 (~$520) yapılsın mı? | R27, R28 | B açık soru 4 |
| K11 | "Aynı Gün Tekrar" varsayılan mı olsun (açık soru: kaybedince gün ilerlesin mi)? | R4 | A#7 riski, kök `CLAUDE.md` §7 |
| K12 | Kapsam Dışı üst sınırı (örn. run başına/kalıcı kaç kart) Bedo ölçümüyle mi belirlensin, yoksa baştan sabit mi? | R11 | A#5 riski |
| K13 | His paketi birleşmeden önce R2/R3/R5 başlasın mı, bekleyelim mi? | R2, R3, R5, R14, R15 | çakışma |

B açık soru 5 (ulti ile An 2) His paketi kapsamında çözülüyor; karar gerekmez.

## 8. Devir

- **CEO:** Cenk numaralarla seçince işi roller arasında dağıtır; `offer()` sırası §0'daki gibi.
- **Narrative + Cenk onayı:** R3, R4, R8, R9, R10, R13, R16, R17, R18, R19, R20 metin işleri.
- **Engineer:** R6'yı Faz 1'de ilk iş olarak doğrular.
- **Dosya sahipliği:** bu belge `docs/production/` altında Producer'ındır; iş başlayınca ilerleme burada işaretlenir.
