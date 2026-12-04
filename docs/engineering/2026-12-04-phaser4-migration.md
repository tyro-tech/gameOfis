---
title: Phaser 3.90 → 4.2.1 geçiş planı (P4a) ve sonucu (P4b)
owner: engineer
status: living
updated: 2026-12-04
---

# Phaser 4 geçiş planı

Karar: Cenk (2026-12-04, koordinatör aktarımı): "tamam geçelim ya 4 e, yeniye göre uyarlarız kaybettiklerimizi". Sıra (CEO): FB8, D1, BL1 ve F1 (kayıt şeması) main'e girdikten sonra geçiş ayrı dalda (`engineer/phaser4`) başlar. Bu belge plandır (P4a); uygulama sonucu en altta "Sonuç (P4b)" bölümünde, karar ADR 0020.

## Kaynak ve sürüm

| Kaynak | Sürüm |
| --- | --- |
| Hedef paket | **phaser 4.2.1** (npm `latest`, 2026-07-09; GitHub son sürüm etiketi `v4.2.1`). Tam sürümle sabitlenir (`"phaser": "4.2.1"`, `^` yok). |
| Resmî göç notu | `changelog/v4/4.0/MIGRATION-GUIDE.md`, etiket **v4.0.0** (21 bölüm + kontrol listesi) |
| Ara sürüm notları | `CHANGELOG-v4.1.0`, `v4.2.0`, `v4.2.1` (kırıcı değişiklik yok; 4.2.0: `TimeStep#setFPSLimit`, `Stencil`, `Mesh2D`, `MULTIPLY_TWO` tint) |
| Kaynak kodla doğrulama | v4.2.1 `src/`: `Camera.js`, `BaseCamera.js`, `GameObject.js` (`vertexRoundMode`), `TransformerImage.js`, `TimeStep.js`, `Game.js`, `Config.js`, `Mask.js`, `Tint.js`, `Graphics.js`, `Text.js`, `WebGLRenderer.js` |
| Proje skill'i | `.claude/skills/phaser-core` (son doğrulama 2026-11-30; v3→v4 "Gotchas" bölümü) |
| Bilinçli olarak alınmayan | **4.3.0** (henüz yayımlanmadı, `master`'daki notta). Kırıcı: Graphics/Shape WebGL'de SDF ile çizilir (bizim 52 Graphics + 118 Shape görünümü ikinci kez değişir), kamera takip `lerp`'i kare hızından bağımsız olur, `TweenChain.remove` adı değişir. Ayrı kart, ayrı önce/sonra turu. |

## 1. Envanter (kod, `game/src`, test dosyaları hariç; 2026-12-04 `main` 4f62473, BL1 dahil)

Koordinatör sayımı doğrulandı, ama iki kalem **koddan değil yorumdan** geliyor (aşağıda "yorum").

### 1a. v4'te kalkan ya da davranışı değişen (iş çıkaran)

| API | Sayı | Yer (dosya:satır) | v4 durumu | Karşılık |
| --- | --- | --- | --- | --- |
| `Phaser.Geom.Point` | 8 | `scenes/UIScene.ts:1582-1585`, `scenes/HeroIntroScene.ts:154-157` | Sınıf kalktı | `Phaser.Math.Vector2` (`fillPoints` Vector2 dizisi alır) |
| `createGeometryMask` + `setMask` | 4 | `ui/scroll-area.ts:25` (kaydırma listesi kırpma), `scenes/UIScene.ts:1589` (boss VS büstü, eğik şerit altı), `scenes/HeroIntroScene.ts:161` (kahraman büstü, aynı şerit), `scenes/TitleScene.ts:404` (iki sütunda karakter şeridi kırpma) | WebGL'de **çalışmaz**: `setMask` yalnız `console.warn` basar, nesne kırpılmadan çizilir. GeometryMask yalnız Canvas'ta. | Bkz. §5 "Kaybedilecekler" |
| `setTintFill` | 1 | `scenes/GameScene.ts:2654` (düşman/boss vuruş parlaması) | Kalktı (yalnız hata loglar) | `setTint(0xffffff).setTintMode(Phaser.TintModes.FILL)` |
| Kamera `renderRoundPixels` + `preRender` sarması | 1 sistem | `systems/pixel-cam.ts:46-58` (FB7 + "kaskal" düzeltmesi); `scenes/GameScene.ts` kurar | Alan var ama **artık yuvarlamayı belirlemiyor**. v4'te köşe yuvarlama nesne başına (`GameObject#willRoundVertices`, varsayılan `safeAuto`): yalnız matris "sadece öteleme" ise ve `camera.roundPixels` açıksa. Kamera zoom'u matrise girdiği için zoom 4 dünyada ve `uiK()` zoom'lu arayüzde **hiçbir nesne yuvarlanmaz**. v4 kamera kaydırmayı da artık `Math.floor` etmiyor. | Bkz. §3 |
| `roundPixels: true` (config) | 1 | `main.ts:102` | v4 varsayılanı `false`; `pixelArt: true` yine `true` yapar | Açık bırak (zararsız), asıl iş §3 |
| `TimeStep._limitRate` (özel alan) | 1 | `platform/perf.ts:26-33` (pil tasarrufu 30 fps) | Alan hâlâ var, 4.2.0'da genel API geldi | `game.loop.setFPSLimit(lim)` (uyut/uyandır hilesi kalkar) |
| `setTint` / `clearTint` / `isTinted` | 11 / 7 | `GameScene.ts:2655-2658`, `UIScene.ts:1159, 2071-2072`, `systems/bugs.ts:267-288`, `glow.ts:43`, `office.ts:185`, `weapons.ts:793`, `ulti-fx.ts:381`, `ServiceRecordScene.ts:275`, `keyart-view.ts:78`, `ulti-ready-view.ts:62` | API var; anlam değişti: `setTint` FILL kipinden **çıkarmaz** (v3 çıkarırdı); `clearTint` kipi de sıfırlar; `isTinted` artık kipi de sayar | Parlama yolu (`2654 → 2655 clearTint`) bugün doğru sırada; geçişte birim/kare testiyle sabitlenir |
| TileSprite | 2 | `ui/rain.ts:27` (açılış yağmuru), `scenes/UIScene.ts:3852` (tarama çizgisi) | İç shader yeniden yazıldı (kenar sarma elle); kırpma desteği kalktı (bizde yok) | Görüntü karşılaştırması |
| Graphics / Shape | 52 / 118 (114 `rectangle` + 4 diğer) | 21 + 18 dosya; HUD, kartlar, çerçeve yedeği | Yeni renderer; `roundPixels` Graphics'e hiç uygulanmaz (v3'te de WebGL'de uygulanmıyordu); `pathDetailThreshold` (varsayılan 1) yakın köşeleri birleştirir | Görüntü karşılaştırması; ince çizgide `pathDetailThreshold: 0` denenir |
| Tipler | 31 `import Phaser`, 35 `import type Phaser` | tüm sahne ve UI | v4 tipleri pakette; kaldırılan üyeler typecheck'te kırmızı çıkar | `npm run game:typecheck` ilk süzgeç |

### 1b. Koordinatör sayımında olup kod olmayanlar

| Kalem | Sayı | Gerçek |
| --- | --- | --- |
| `postFX` / `preFX` | 5 | Hepsi **yorum**: `ui/ulti-ready-view.ts:13`, `ui/hero-outline.ts:5`, `systems/vfx.ts:12`, `ui/frames.ts:128`, `systems/glow.ts:6` ("shader/postFX yok" kuralı). Koddaki FX kullanımı 0. |
| `MultiPipeline` | 1 | **Test yorumu**: `systems/pixel-cam.test.ts:5`. Testteki `quadLeft` modeli v3'ün dörtgen hesabını (`floor(x + 0.5)`, kamera kaydırması dahil) taklit eder; v4 modeline (`Math.round`, matris içinde kaydırma) güncellenmeli. |

### 1c. Değişmeden geçen (kaynak kodda doğrulandı)

| API | Sayı / yer | Not |
| --- | --- | --- |
| `pixelArt: true`, `Phaser.AUTO`, `Scale.NONE` + `zoom: 1/DPR`, `fps.target` | `main.ts:98-111` | `Config.js`, `ScaleManager#zoom` aynı |
| `Game#step` sarması (çökme koruması) | `systems/crash.ts` `wrapStep`, `main.ts:115` | `Game.js:454` `step(time, delta)` aynı imza |
| Text + `resolution` (fabrika yaması) | `main.ts:79-88`, 86 `add.text` | `Text.js` `style.resolution` sürüyor |
| NineSlice | `ui/frames.ts:82` | var; görüntü listesinde |
| `textures.addCanvas` / `createCanvas` + `refresh()` | ~20 `addCanvas`, 4 `createCanvas`; her karede yenilenen: `CutScene.ts:483` (160×90), `CoverScene.ts:148-175` (~20 fps), `TitleScene.ts:352`, `keyart-view.ts:135` | API aynı; GL yönü (Y=0 altta) standart resimde otomatik. Her kare doku yükleme maliyeti FPS ölçümünde ayrıca izlenir |
| `Graphics#generateTexture` | `ui/ulti-ready-view.ts:34`, `GameScene.ts:3587` | v4'te Canvas yoluyla çizer, aynı |
| `BlendModes.ADD` | 4 (`UIScene.ts:355`, `ulti-ready-view.ts:63`, `office.ts:186`, `glow.ts:36`) | WebGL'in 4 yerel kipinden biri |
| `setCrop` (Image) | `ui/bust-face.ts:96` | yalnız TileSprite kırpması kalktı |
| Kamera efektleri `flash`, `fadeIn` | `TitleScene.ts:148, 195` | var |
| `setZoom`, `setOrigin` kamera | `GameScene.ts:1246`, `platform/screen.ts:25` | var |
| Tween: `tweens.add` 62, `tweens.chain` 2 (`TitleScene.ts:860, 892`), `killTweensOf` 2 | — | aynı (4.3'teki `TweenChain.remove` adı bizi etkilemez) |
| Zaman: `time.delayedCall`/`addEvent` 42 | — | aynı |
| Sahne yaşam döngüsü: 40 geçiş çağrısı (`start/launch/run/stop/sleep/restart…`), `sys.events` 11, `Phaser.Scenes.Events` | — | sahne modeli aynı (skill: "scene model shared") |
| Girdi: `setInteractive` 57, `input.keyboard` 15, `Geom.Rectangle` 17 (isabet alanı) | — | aynı; `defaultPrevented` klavye davranışı 3.90 ve 4.2.1'de özdeş (skill notu) |
| `Phaser.Display.Color` 3, `Math.Clamp`, `Math.Vector2` | — | aynı |
| `renderer.type === Phaser.WEBGL` | `ui/frames.ts:81` | aynı (Canvas yedeği kalır; v4'te Canvas "deprecated") |
| Ses `game.sound` | `systems/audio.ts:226, 356`, `crash.ts:139, 178` | aynı |

### 1d. Kullanılmayan (geçişte iş yok)

BitmapText, RenderTexture/DynamicTexture (`render()` zorunluluğu bizi etkilemez), ParticleEmitter (kendi `VfxImgPool`'umuz), Lights/Light2D (`lights.*` bizim R22 verisi, Phaser ışığı değil), Shader/Mesh/Plane, `Math.TAU`/`PI2`, `Phaser.Struct`, DOM nesnesi, özel pipeline, doğrudan `gl` çağrısı, sıkıştırılmış doku. Unit testlerin hiçbiri Phaser içe aktarmıyor (Vitest etkilenmez).

### 1e. Platform (Capacitor / iOS)

- Capacitor 8.6.2 (`@capacitor/ios`, `haptics`, `status-bar`): Phaser'dan bağımsız. v4.2.1 `WebGLRenderer` WebGL1 bağlamı ister (`getContext('webgl')`): WKWebView'de var.
- v4.2.1'de WebGL bağlamı kurulamazsa `AUTO` Canvas'a düşmeden hata verir (bu yedek 4.3'te geliyor). Risk düşük; WebKit testi (`npm run game:test:ios`) ve cihazda Capacitor açılışı adımda.
- Paket boyutu: bugün `index-*.js` 2,1 MB. v4 ile fark ölçülür (`game:build` çıktısı); %15'ten büyük artış raporlanır.
- Belgeler: `THIRD_PARTY_NOTICES.md` (sürüm), `game/CLAUDE.md`, kök `CLAUDE.md` §6 "Phaser 3", ADR 0001 (yeni ADR ile yerine geçilir; ADR'yi bu kartta değiştirmiyorum).

## 2. Adımlar (her adım ayrı commit, her adımda `npm run check` yeşil)

Dal: `engineer/phaser4` (worktree), başlangıç FB8 + D1 + BL1 + F1 girmiş `main`.

| # | Adım | Çıktı | Yeşil şartı (check'e ek) |
| --- | --- | --- | --- |
| A0 | **Ölçüm ve kare altyapısı 3.90 üstünde.** `?bench` kipi: sabit tohum, otomatik yürüyüş, kalabalık + boss sahnesi 60 sn, kare süresi kaydı (p50/p95/p99, 20 ms üstü kare sayısı, ortalama fps), sonuç ekranda + `window.__bench`. Kare aracı `tools/p4-shots.mjs` (§4 listesi, mevcut `*-shots.mjs` araçlarını sırayla çağırır, `TAG=before/after`). Commit'e `pre-phaser4` etiketi. | 3.90 kareleri + iPhone fps tablosu (önce) | Bench birim testi (yüzdelik hesabı saf modül); bayrak kapalıyken oyun aynı |
| A1 | **Paket ve derleme.** `phaser` 4.2.1 tam sürüm, lock aynı commit'te. Typecheck kırmızılarını mekanik düzelt: `Geom.Point` → `Vector2` (8), `setTintFill` (1), tip adları. | Oyun açılır | `game:typecheck`, `game:unit`, `game:build`, `game:test` (tam gün) yeşil; konsolda `setMask` uyarısı beklenir (A3'te kalkar) |
| A2 | **Piksel keskinliği** (§3). `pixel-cam.ts` v4'e: kaydırma ızgarası aynı kalır, köşe yuvarlama nesne başına özel kip. `pixel-cam.test.ts` `quadLeft` modeli v4 hesabına. | FB7 + yavaş yürüyüş kareleri | Birim: zoom 2-5, tek genişlik, yavaş yürüyüşte kahraman ekranda sabit, adım 1 cihaz pikseli (bugünkü test v4 modeliyle). Kare: boss/mermi kenarları tam piksel |
| A3 | **Maskeler** (4 yer, §5). Önce ölç: filtre maskesi her kare framebuffer çizer. Dikdörtgen kırpmalar (`scroll-area`, Title şeridi) için önce ucuz yol, eğik şerit için Mask filtresi ya da `Stencil` (4.2). | Kırpma kareleri | `setMask` uyarısı 0 (testte konsol taraması); kaydırma listesi, VS büstü, Title iki sütun kareleri 3.90 ile aynı |
| A4 | **Döngü ve tint anlamı.** `applyFps` → `setFPSLimit`; `wrapStep` ile çökme koruması tekrar denenir (bilerek hata at, döngü yaşıyor mu); parlama/kurul üyesi tint geçişi. | — | Birim: tint sırası (flash → clear → tint0) FILL'de takılmaz; `?test` çökme senaryosu; 30 fps kipinde oyun aynı hızda |
| A5 | **Görüntü turu.** §4 listesi telefon + PC, önce/sonra yan yana sayfa; açıklanamayan her fark kapatılır ya da gerekçesiyle yazılır. Cenk'e önizleme (kritik iş kuralı: onaysız yayın yok). | `docs/engineering/2026-12-xx-phaser4-migration/` kareleri | QA (Serkan) ikinci göz; Hale piksel keskinliği onayı |
| A6 | **iPhone FPS** (§6) + `game:test:ios` (WebKit) + Capacitor cihaz açılışı. | fps tablosu (sonra) | Kabul eşiği §6 |
| A7 | **Belgeler ve birleştirme.** Yeni ADR (numara Producer'dan, ADR 0001'in yerine geçer), `game/CLAUDE.md`, `THIRD_PARTY_NOTICES.md`, skill notu (`phaser-core` artık doğrudan geçerli). Tek `--no-ff` merge, Pages yayını Cenk onayından sonra. | main'de v4 | `npm run check` + `balance:gate` (renderer değişimi simülasyonu etkilememeli; bantlar aynı) |

Geçiş süresince `GameScene.ts` / `UIScene.ts` sıcak dosya: A1-A4 arası bu iki dosyaya başka dal yazmaz ya da yazacaksa önce bana haber verir (çakışma çözümü küçük tutulur).

## 3. Pixel-art keskinliği (en büyük risk)

**Kök neden (kaynak kodda doğrulandı):** v3'te `roundPixels` kamerası (a) kaydırmayı `Math.floor` ederdi, (b) `renderRoundPixels` ile her dörtgenin köşesini cihaz pikseline yuvarlardı. FB7/"kaskal" düzeltmesi (`systems/pixel-cam.ts`) (a)'yı kapatıp kendi 1/zoom ızgarasını koyar, (b)'yi `renderRoundPixels = int` ile açık tutar. v4.2.1'de:

- Kamera kaydırmayı yuvarlamıyor: (a) zaten kapalı, `snapScroll` aynen gerekli.
- Köşe yuvarlama `TransformerImage` içinde, `gameObject.willRoundVertices(camera, onlyTranslate)` ile. `onlyTranslate`, kamera görünüm matrisi × nesne matrisinin ölçeksiz ve dönmesiz olmasıdır. Dünya kamerası zoom 4, arayüz kamerası `uiK()`: **matris hiçbir zaman ölçeksiz değil**, varsayılan `safeAuto` hiçbir sprite'ı yuvarlamaz. `renderRoundPixels` ataması etkisiz kalır.
- Sonuç (tahmin, A2'de kareyle doğrulanır): yavaş yürüyüşte titreme geri gelir; FB7 `upScale` (1,25×) ile büyütülmüş boss ve mermilerde sanat pikselleri eşit olmayan genişlikte çizilir; arayüzde yarım piksel kayık metin ve ikon.

**Plan:**

1. Özel kip: v4 belgesi `vertexRoundMode` için özel değer tanımlamayı açıkça destekliyor. `pixel-cam.ts`'e `'pixel'` kipi: kamera zoom'u tam sayıysa ve nesnenin dünya dönüşü 0 ise yuvarla (dönen nesneler: mermi 45° adımları `projectiles.ts:424`, damgalar `setAngle(-8/-9/-12)`, VS şeridi `setRotation(ANG)`; bunlar yuvarlanmaz, v3'teki "dönen sprite'ta titreme" de olmaz).
2. Kipin uygulanması: `GameObject.prototype.willRoundVertices` üzerinde tek bir sarma (Text fabrika yamasıyla aynı desen, `main.ts`), sahne başına değil. Her nesneye tek tek `setVertexRoundMode` yazmak 300+ yer demek, yapılmaz.
3. Yuvarlama `Math.round` (v3: `floor(x + 0,5)`); fark yalnız negatif .5'te. `BIAS` (1e-3 cihaz pikseli) bunu zaten dışarıda tutuyor; test bunu ölçer.
4. Tam sayı ölçek kuralı değişmez: `pixelArt: true` (yakın komşu, antialias kapalı), `Scale.NONE` + `zoom: 1/DPR`, dünya zoom'u tam sayı (`layout`), `image-rendering: pixelated`. FB7 `upScale` = `stepUp(zoom)/zoom` → cihaz pikselinde tam sayı; yuvarlama açıkken kenarlar tam oturur.
5. Graphics/Shape yuvarlanmaz (iki sürümde de). HUD çizgilerinde 1 px kayma görülürse çizim koordinatları zaten tam sayıya alınır (`Math.round` deseni kodda yaygın).
6. Doğrulama: birim test (v4 dörtgen modeli), yavaş yürüyüş kare şeridi (10 ardışık kare, telefon ve PC zoom'u), FB7 boss + mermi yakın plan, Hale'nin gözü.

## 4. Görüntü değişebilecek yerler: önce/sonra kare listesi

Cihazlar: **telefon** 402×874 DPR 3 dokunmatik (iPhone 17 sınıfı), **telefon küçük** 375×667 DPR 2 (`layout-shots` `se375`), **PC** 1920×1080 DPR 1 ve 1440×900 DPR 1. Sessiz: `?test`, `--mute-audio`, `of_mute=1`. Mevcut araçlar yeniden kullanılır.

| # | Kare | Neden riskli | Araç |
| --- | --- | --- | --- |
| 1 | `#boot` + Kapak güneşli park | CanvasTexture her kare `refresh`, logo | `opening-shots.mjs` |
| 2 | Kapak yıldırım + makine | ADD ışık, flash | `opening-shots.mjs` |
| 3 | Açılış yağmuru | TileSprite yeniden yazıldı | `opening-shots.mjs` |
| 4 | Karakter seçimi (telefon tek sütun + PC iki sütun) | **maske** `TitleScene.ts:404`, `tweens.chain`, kamera `flash/fadeIn` | `layout-shots.mjs`, `pc-scale-shots.mjs` |
| 5 | HeroIntro büst şeridi | **maske** + dönen kap (`setRotation(ANG)`), `Geom.Point` | `opening-shots.mjs` |
| 6 | Oyun başı HUD | NineSlice çerçeve, Graphics, Text çözünürlüğü, arayüz zoom'u | `layout-shots.mjs` |
| 7 | Kalabalık + vuruş parlaması | `setTintFill` → FILL, ölçekli sprite yuvarlama | `fc-shots.mjs` |
| 8 | Boss VS girişi | **maske** `UIScene.ts:1589`, `Geom.Point`, göz parıltısı | `choices-shots.mjs` |
| 9 | Boss dövüşü: renkli halka, ekran dışı ok, FB7 büyük boss | Graphics halka, `upScale` yuvarlama | `choices-shots.mjs`, `bubble-shots.mjs` |
| 10 | Silah VFX (5 silah) + kritik sayı | ADD parıltı, `VfxImgPool`, dönen mermi | `fc-shots.mjs vfx` |
| 11 | Ulti dolum / hazır | `generateTexture`, ADD, tint | `fc-shots.mjs ulti` |
| 12 | Terfi kartı | dünya dondurma, kart çerçevesi | `layout-shots.mjs` |
| 13 | Mola + Ayarlar (kaydırma listesi uzun) | **maske** `scroll-area.ts:25`; liste kaydırılmış hâli de | `layout-shots.mjs` + yeni kare |
| 14 | Konuşma balonları (kalabalık) | Text + Graphics balon | `bubble-shots.mjs` |
| 15 | Işıklar kapandı (R22) + boss renk kayması | karartma örtüsü, tint | `dark-shots.mjs` |
| 16 | Dükkân, Sicil (kilitli kart tint, damga) | `setTint` kilitli, dönen damga | `daily-shots.mjs`, `goals-shots.mjs` |
| 17 | Ara sahne (Cut) | 160×90 CanvasTexture her kare | `choices-shots.mjs` (müdür sahnesi) |
| 18 | Gün sonu tutanağı, tarama çizgisi | TileSprite `UIScene.ts:3852` | `layout-shots.mjs` |
| 19 | Yavaş yürüyüş şeridi (10 kare, iki zoom: telefon ve PC) | §3 titreme | yeni (`p4-shots.mjs`) |
| 20 | Kahraman dış çizgisi | CanvasTexture + ikinci sprite hizası | `persona-looks.mjs` |

Karşılaştırma: aynı tohum, `manual: true` dünya; önce/sonra yan yana HTML sayfası (geçici, scratchpad'de), farklar listede "beklenen / düzeltildi / Cenk'e soruldu" diye işaretlenir.

## 5. Kaybedilecekler ve yeni karşılıkları

| v3.90'da olan | v4.2.1'de | Bizim karşılığımız |
| --- | --- | --- |
| WebGL GeometryMask (`setMask(createGeometryMask())`) | Yok (Canvas'a özel; WebGL'de uyarı + kırpmasız çizim) | Dikdörtgen kırpma (`scroll-area`, Title şeridi): önce maliyetsiz yol (görünür satırları elle gizle/göster ya da ayrı kamera `setViewport`); eğik şerit (VS ve HeroIntro büstü): `obj.enableFilters(); obj.filters.internal.addMask(g)` ya da 4.2 `Stencil` kabı. Filtre her kare framebuffer çizer: iPhone'da A6'da ayrıca ölçülür, kötüyse büstün altı tuvalde (CanvasTexture) önceden kesilir. |
| `setTintFill` | Yok | `setTint(c).setTintMode(Phaser.TintModes.FILL)`; dönüşte `clearTint()` (kipi de sıfırlar) |
| `Geom.Point` | Yok | `Math.Vector2` |
| Kamera düzeyinde köşe yuvarlama (`renderRoundPixels`) | Nesne düzeyine taşındı, zoom'lu kamerada kapalı | §3 özel `'pixel'` yuvarlama kipi (tek sarma) |
| `roundPixels` varsayılan `true`, kaydırma `floor` | Varsayılan `false`, kaydırma yuvarlanmaz | `pixelArt: true` + `snapScroll` (bugünkü düzeltme zaten kendi ızgarasını kullanıyor) |
| `TimeStep._limitRate` hilesi | Özel alan sürüyor ama genel API var | `setFPSLimit` (kazanç: uyut/uyandır yok) |
| Canvas renderer (tam destek) | "Deprecated" | Değişiklik yok: oyun WebGL; `frames.ts` Canvas yedeği kalır |
| v3 dokümanı ve 3.90 skill notları | v4 dokümanı, `phaser-core` skill'i v4'e yazılmış | Kazanç: skill doğrudan geçerli olur |
| FX (pre/post) | Filtreler (her nesne ve kamera) | Kayıp yok, kullanmıyorduk. "Shader/postFX yok" performans kuralı sürer; filtre ancak iPhone ölçümüyle girer. |

## 6. iPhone FPS ölçümü (3.90 ve 4 aynı sahnede)

- **İki derleme aynı anda:** `pre-phaser4` etiketinden (A0, 3.90 + bench) `dist-390`, v4 dalından `dist-v4`. Mac'te iki önizleme: `:4173` (3.90), `:4174` (v4). Aynı Wi-Fi, `http://<mac-ip>:<port>/?bench&seed=7`.
- **Sahne:** A0'daki `?bench`: sabit tohum, Pınar, otomatik daire yürüyüşü, 16:30 kalabalığı + boss (en ağır an), 60 sn; ardından 30 sn arayüz yükü (terfi kartı aç/kapa, mola). Ses kapalı (`?bench` `?test` gibi sessiz).
- **Ölçü:** `requestAnimationFrame` aralıkları (dünya adımından bağımsız): ortalama fps, p50/p95/p99 kare süresi, 20 ms ve 33 ms üstü kare sayısı. Ekranda sonuç kartı (Cenk okur), `window.__bench` JSON.
- **Düzen:** A/B/A/B, her sürüm 3 koşu, koşular arası 2 dk soğuma; Düşük Güç Modu kapalı, pil %50 üstü ve şarjda değil, parlaklık sabit, diğer uygulamalar kapalı. 30 fps (pil tasarrufu) kipinde her sürüm 1 koşu. Capacitor uygulamasında (WKWebView) her sürüm 1 koşu.
- **Cihaz:** Cenk'in iPhone'u (model ve iOS sürümü tabloya yazılır); varsa daha eski bir iPhone ikinci satır.
- **Kabul:** v4 ortalama fps ≥ 58 ve p95 kare süresi ≤ 3.90 p95 × 1,10; 33 ms üstü kare sayısı artmıyor. Maske filtresi açıkken ve kapalıyken ayrı satır (VS girişi sahnesi).
- **Masaüstü yardımcı ölçü:** aynı bench Chromium headless'ta (`game:test` gibi) yalnız regresyon alarmı; karar iPhone sayısıyla.

## 7. Geri dönüş planı

- `main` A7'ye kadar 3.90'da kalır; geçiş yalnız `engineer/phaser4` dalında. Cenk telefonda onaylamadan merge yok.
- Merge tek `--no-ff` commit; paket + lock + kod aynı merge'de. Geri dönüş: `git revert -m 1 <merge-sha>` + `npm install` (lock eski hâline döner). Reset/force push yok.
- `pre-phaser4` etiketi: 3.90'ın son yeşil hâli; Pages ve iOS derlemesi bu etiketten yeniden alınabilir.
- Kayıt verisi Phaser'dan bağımsız (`of_save_phaser_v1` düz JSON; F1 şema göçü ayrı): geri dönüşte kayıt bozulmaz. Bunu A1'de bir kez doğrularım (kayıtta Phaser nesnesi yok).
- Geri dönüş tetiği: iPhone kabul eşiği tutmazsa, açıklanamayan görüntü farkı kalırsa, cihazda çökme ya da WebKit testi kırmızıysa. Yayından sonra fark edilirse revert + Pages yeniden yayın aynı gün.

## 8. Süre tahmini

| Adım | Ajan-gün |
| --- | --- |
| A0 bench + kare aracı | 1 |
| A1 paket + mekanik düzeltme | 0,5–1 |
| A2 piksel keskinliği | 1–2 |
| A3 maskeler | 1–1,5 |
| A4 döngü, tint, çökme | 0,5 |
| A5 görüntü turu + düzeltmeler | 1–2 |
| A6 iPhone FPS + WebKit + Capacitor | 0,5–1 (+ Cenk'in 30-45 dk telefon zamanı) |
| A7 belgeler + merge | 0,5 |
| **Toplam** | **6–9,5 ajan-gün; takvim 5–8 gün** (Cenk önizleme ve telefon ölçümü beklemesi dahil) |

Alt sınır, A2'deki özel yuvarlama kipinin ilk denemede tutması ve maske filtresinin iPhone'da ucuz çıkması varsayımıdır.

## Açık sorular

1. Maske filtresi iPhone'da pahalı çıkarsa VS/HeroIntro büst kırpmasını CanvasTexture'da önceden kesmek görünümü aynı tutar; Hale ile birlikte karar.
2. 4.3 (SDF Graphics, kare hızından bağımsız kamera lerp) yayımlanınca ayrı kart mı, bu geçişe mi eklensin? Önerim ayrı kart.
3. Bench kipi (`?bench`) kalıcı kalsın mı? Önerim evet: sonraki performans işleri (Faz 2 boss telegraph) aynı ölçüyle karşılaştırılır.

## Sonuç (P4b, 2026-12-04)

Cenk: "karşılaştırmaya gerek yok yap işte phaserı akıcı şekilde phaser 4 ile". Önce/sonra FPS bir kapı değil; kalite çıtası (akıcılık, piksel keskinliği, 4 kırpma yeri) engineer'da. Karar ve ayrıntı: ADR 0020.

- **Uygulanan**: A1 (paket + mekanik), A2 (`installPixelRounding` + `devicePixelCamera` matris yeniden kurulumu; v4'te kaydırma `preRender` içinde matrise gömülüyor, plan §3'teki "kaydırma aynen" varsayımı tek başına yetmiyordu), A3 (`ui/clip.ts`: dikdörtgen makas, eğik büst Mask filtresi), A4 (`setFPSLimit`, tint kipi; çökme koruması kod sırasıyla doğrulandı: `postBoot` → `loop.start(this.step.bind(this))`, Game.js 414/418).
- **Kareler**: `docs/art/reviews/2026-12-04-phaser4/` (telefon + PC; Title, HeroIntro, VS, HUD, kalabalık, boss, terfi, mola, Özlük, Sicil, yürüyüş şeridi). Konsolda maske uyarısı 0, sayfa hatası 0.
- **Headless ölçüm** (`game/tools/p4-bench.mjs`, Apple M5 Metal, telefon DPR 3, ~215 düşman + boss, 3 × 60 sn A/B): 3.90 ve 4.2.1 ikisi de ortalama 60,0 fps, p95 16,7 ms; > 33 ms kare 0. Adım işi ortalama 3,48 / 3,87 ms, p95 5,4 / 5,3 ms (gürültü içinde).
- **Paket**: `index-*.js` 2,43 → 2,64 MB (%8,5, eşik %15'in altında).
- **Açık**: iPhone (Safari + Capacitor WKWebView) FPS tablosu (§6) ve VS kartında Mask filtresi maliyeti cihazda; Capacitor derlemesinin kopyalandığı doğrulandı, Xcode ile cihaz açılışı Cenk'te.
