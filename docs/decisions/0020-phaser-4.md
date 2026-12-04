# 0020. Phaser 4.2.1: piksel yuvarlama nesne başına, kırpma makas/filtre ile

- Durum: Kabul edildi (Cenk 2026-12-04)
- Tarih: 2026-12-04 · Karar veren: Cenk ("yap işte phaserı akıcı şekilde phaser 4 ile"; koordinatör aktarımı) · Yazan: Engineer
- Yerine geçtiği: ADR 0001 (Phaser 3 + Vite + TypeScript). Vite, TypeScript ve Capacitor kararı aynen sürer.
- İlgili: plan `docs/engineering/2026-12-04-phaser4-migration.md` (envanter, adımlar, ölçüm); kareler `docs/art/reviews/2026-12-04-phaser4/`
- Dayanak (skill): `phaser-core` (v3 → v4 tuzakları: GeometryMask, `setTintFill`, `Geom.Point`, `roundPixels`)

## Bağlam

`game/` Phaser 3.90'daydı (3.x'in son sürümü, yeni özellik gelmiyor). Phaser 4 yeniden yazılmış bir WebGL renderer, filtreler, `setFPSLimit`, `Stencil`/`CustomContext` ve güncel belge/skill getiriyor. Bizi etkileyen kırıcı farklar (v4.2.1 kaynak koduyla doğrulandı):

- Köşe yuvarlama kameradan nesneye taşındı (`GameObject#willRoundVertices`, varsayılan `safeAuto`): yalnız ölçeksiz matriste yuvarlar. Bizim dünya kameramız zoom 2-5, arayüz kameramız `uiK()`: hiçbir sprite yuvarlanmazdı (titreme, yarım piksel). Kaydırma da artık görünüm matrisine `preRender` içinde gömülüyor.
- WebGL'de GeometryMask yok (`setMask` uyarı basar, kırpmaz): 4 yer (kaydırma alanı, Title iki sütun şeridi, VS ve HeroIntro büstü).
- `setTintFill`, `Geom.Point` yok; `setTint` FILL kipinden çıkarmaz.

## Karar

1. **Sürüm**: `phaser` **4.2.1**, tam sürümle sabit (`^` yok), `package-lock.json` aynı commit'te. 4.3 (SDF Graphics, kare hızından bağımsız kamera lerp) ayrı kart ve ayrı önce/sonra turu ister.
2. **Piksel keskinliği**: `systems/pixel-cam.ts installPixelRounding` `GameObject.prototype.willRoundVertices`'i bir kez sarar (main.ts). Kural v3 ile aynı: kamera `roundPixels` açık (ya da cihaz pikseli kamerası) ve zoom tam sayıysa köşeler cihaz pikseline; yeni: dönen nesne (ya da dönen kabın çocuğu) yuvarlanmaz. `devicePixelCamera` kaydırmayı 1/zoom ızgarasına oturtup görünüm matrisini yeniden kurar. Elle `setVertexRoundMode` verilmiş nesne Phaser kuralında kalır.
3. **Kırpma**: `ui/clip.ts`. Dikdörtgen `clipRect` (kabın render adımı GL makas kutusunu daraltır; ek framebuffer yok). Eğik şekil `clipShape` (dış Mask filtresi; doku bir kez çizilir, `autoUpdate` kapalı); yalnız kısa giriş kartlarında. Canvas yedeğinde ikisi de v3 geometri maskesine düşer. `setMask` WebGL için yazılmaz.
4. **Diğer**: `setTint(c).setTintMode(Phaser.TintModes.FILL)` (dönüşte kip açıkça), `Phaser.Math.Vector2`, pil tasarrufu `game.loop.setFPSLimit`. Çökme koruması (`Crash.wrapStep`) aynı yerde: v4'te de `postBoot` döngü başlamadan çalışır.
5. **Ölçüm**: `game/tools/p4-bench.mjs` (headless Chromium, Metal GPU; 16:30 kalabalığı + boss, A/B sırayla); kareler `game/tools/p4-shots.mjs`. Kabul: ortalama ≥ 58 fps, p95 ≤ 3.90 p95 × 1,10. iPhone ölçümü ayrı (plan §6).
6. **Geri dönüş**: `pre-phaser4` etiketi (3.90'ın son yeşil main'i). Geçiş main'e tek `--no-ff` merge ile girer; geri dönüş `git revert -m 1 <merge>` + `npm ci`. Kayıt (`of_save_phaser_v1`) Phaser'dan bağımsız düz JSON: geri dönüşte bozulmaz.

## Sonuçlar

- Görüntü 3.90 ile aynı (kare turu, `docs/art/reviews/2026-12-04-phaser4/`): HUD, yazı, boss, efektler, 4 kırpma yeri, yavaş yürüyüşte kahraman sabit.
- Headless ölçüm (Apple M5, Metal; telefon 402×874 DPR 3, 16:30 kalabalığı ~215 düşman + boss, 6 silah sv5; 3 × 60 sn, A/B sırayla):

  | Sürüm | Ortalama fps | p50 / p95 / p99 (ms) | > 20 ms / > 33 ms | Adım işi ort. / p95 (ms) |
  | --- | --- | --- | --- | --- |
  | 3.90 | 60,0 | 16,7 / 16,7 / 16,8 | 0 / 0 | 3,48 / 5,4 |
  | 4.2.1 | 60,0 | 16,7 / 16,7 / 16,8 | 1 / 0 | 3,87 / 5,3 |

  Eşik (ortalama ≥ 58, p95 ≤ 3.90 p95 × 1,10 = 18,4 ms) tuttu. Adım işi koşular arası ±0,4 ms oynuyor (makinede paralel yük); fark gürültü içinde.
- Paket `index-*.js` 2,43 MB → 2,64 MB (%8,5).
- `phaser-core` skill'i ve resmî v4 belgesi artık doğrudan geçerli; ajan notlarındaki "v4 örneklerini kopyalama" uyarısı kalktı.
- Yeni kod GeometryMask, `setTintFill`, `Geom.Point`, `TimeStep` özel alanı kullanmaz; kamera `renderRoundPixels` ataması etkisizdir.
- Açık: iPhone (WKWebView) FPS ölçümü ve Capacitor cihaz açılışı Cenk'in telefonuyla (plan §6).
