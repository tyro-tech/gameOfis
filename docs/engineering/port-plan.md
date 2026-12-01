---
title: Port planı: prototip → Phaser
owner: engineer
status: historical
updated: 2026-12-01
---

# Port planı: prototype-v2 → game/ (Phaser)

Durum: **onaylandı** (2026-11-29, üç karar öneriyle) · Temel (T1–T4 + sabit adım), **8 dilimin hepsi tamam** (2026-11-29)

Kaynak: `prototype-v2/src/v2-game.js` (satır numaraları bu commit'e göre). Hedef: `game/src/`. Prensipler: `docs/engineering/principles.md`. Kural: davranış ve sayılar birebir aynı; sayılar `src/data/*.json`'dan.

---

## 0. Önce temel (dilim 1'den önce, ~1 oturum)

Bugünkü Phaser kodunda dilim 1'i doğrudan üstüne kurmayı zorlaştıran 4 şey var:

| # | Sorun (bugün) | Çözüm | Dosya |
| --- | --- | --- | --- |
| T1 | Mermiler Phaser **tween**'leriyle uçuyor (`latte`, `atas`). Level-up'ta dünya donmuyor, headless simülasyon yapılamıyor, deterministik değil. | Mermiler, ışınlar ve postlar simülasyon dizilerinde (`shots`, `beams`, `posts`) yaşar, her adımda güncellenir; sprite yalnızca çizim. Prototipteki `updShots` (437–455) birebir. | `systems/projectiles.ts` (yeni), `weapons.ts` |
| T2 | `hit(e, dmg, kx, ky)` silah kimliğini almıyor. Bedo'nun öğrenmesi, Torpilli zırhı, `stats` ve `quiet` için gerekli. | İmza prototiple aynı: `hit(e, dmg, kx, ky, wid, quiet)`. Zırh ve sersemletme kuralı `hitEnemy` (386–392) ile aynı. | `GameScene.ts` |
| T3 | 9 adet `Math.random()` | Seed'li RNG; sahne `this.rng` taşır. | `systems/rng.ts` (yeni) |
| T4 | Silahlar `id` ile çağrılıyor. Evrimler `base` ile ortak davranışı paylaşıyor (`vipkart → kart`). | Dispatch `kind = WD[id].base ?? id`, prototip 414 ile aynı. | `weapons.ts` |

Ayrıca headless test kancası eklenecek: `?test=1` ile açılınca `window.__ofis` üzerinden sahneye erişim ve `step(dt)`. Bu, `npm run check` zincirine `game:test` olarak girer.

---

## 1. Dilim 1: silahlar + evrimler + olay zaman çizelgesi + banner

Kickoff'taki Adım 4 bu dilim.

### 1a. Silahlar (`updWeapons` 413–436 → `systems/weapons.ts`)

| Prototip dalı | Satır | TS fonksiyonu | Evrim (`base`) | Yeni sim/fx |
| --- | --- | --- | --- | --- |
| `postit` | 422–423 | `postit` | — | `orbit` (çizim), vuruş başına 0,4 sn bekleme (`e.pt`) |
| `kart` | 424–426 | `kart` | `vipkart` (iki yön, `stun 0.4`, `spr:'vip'`) | `lash` fx |
| `kartvizit` | 427 | `kartvizit` | `altinkv` (bumerang `boom`, pierce 999) | shot `kv` / `altinkv`, dönüş 190 px/sn |
| `excel` | 428–430 | `excel` | `pivot` (14 sıçrama) | `chain` fx, sıçrama yarıçapı 75 |
| `lazer` | 431–432 | `lazer` | `projeksiyon` (3 ışın, açı 0.38) | `beams`, 0,09 sn tick, 0,45 sn ömür |
| `post` | 433–434 | `post` | `viral` (patlayınca 3 yeniden paylaşım, %60) | `posts`, 0,8 sn gecikme, kalabalık arama (10 örnek, 30 px) |
| `cay` → `semaver` | 421 | `cay` (mevcut) + `semaver` | — | içindekileri `slow = 0.6` |
| mevcut 5 silah | 415–421, 435 | T1'e göre yeniden | — | `latte` ve `atas` sim mermisi olur |

Mermi güncellemesi (`updShots` 437–450) → `systems/projectiles.ts`: `updateShots`, `updateBeams`, `updatePosts`. Çan Eğrisi bandı (451) ve düşman mermileri (453–455) dilim 4'te aynı dosyaya eklenir.

### 1b. Evrim seçimi (`rollOptions` 621–630, `choose` 637–639)

- Kart havuzu ve evrim kuralı GameScene'den çıkıp saf fonksiyonlara taşınır: `systems/progression.ts`, `rollOptions(state, rng)` ve `applyChoice(state, option)`.
- Kural: silah sv5 + eşleşen pasif + evrim yoksa ilk kart her zaman evrimdir. Evrim gelince temel silah kaldırılır, `EVRİM:` banner'ı ve `quip('evo')` çalışır. Evrimleşmiş silahın temeli havuzdan çıkar. En fazla 6 silah. Eksik kart: Simit (40) / Yıllık İzin (tam can).
- UI tarafında evrim kartı altın çerçeve ve `tag:'ALTIN'` ile `UIScene`'de gösterilir.

### 1c. Olay zaman çizelgesi (`makeEvents` 346–371 → `systems/events.ts`)

- `EventTimeline`: `t`'ye göre sıralı liste. Her adımda `while (t >= next.t) run(next)`, prototip 509 ile aynı.
- Olay tipleri: `banner`, `ring`, `storm`, `hediye`, `onay`, `boss`, `murat`, `midCut`, `end`.
- Dilim 1'de çalışacaklar: `banner`, `ring` (342), `storm` (343), `end`. Diğerleri kendi dilimleri gelene kadar yalnızca banner'larını gösterir; her biri kodda tek satırlık `TODO(dilim N)` ile işaretli kalır.
- Gün kuralları olay zamanlarını etkilemiyor (yalnızca `pickType` etkiliyor); Cuma'daki GM ×1,5 dilim 4'te gelir.

### 1d. Banner (`banner` 620 → `UIScene`)

- `GameScene` → `this.events.emit('banner', {title, sub, danger})`; `UIScene` saat damgasıyla gösterir, prototipteki süre ve animasyonla.

### 1e. Test

- `game/tests/day.mjs` (prototipteki v4t mantığı): seed sabit, iki persona, tam gün (`over` olana kadar). Tüm silahlar sv5'e çıkar, 6 evrim zorlanır, her silahın en az bir vuruş yaptığı (`stats[wid] > 0`) ve beklenen banner sırasının geldiği doğrulanır. Sonuç `ERR []` olmalı.
- `progression.ts` ve RNG için Vitest birim testleri.

---

## 2–8. Sonraki dilimler (kaba eşleme)

| Dilim | Prototip | Hedef |
| --- | --- | --- |
| ✅ 2. Murat Bey + pickup'lar | `murat` 345, NPC döngüsü `updGems` 496–500, `applyPick` 406–410, `kill` içindeki drop'lar 403 | `systems/npcs.ts`, `systems/pickups.ts` (çay, simit, toplu mail, zarf) |
| ✅ 3. Özel düşman AI | `updEnemies` 472–491: `line` (fırtına), `follow` (onay zinciri), `collect` (hediye), `stolen`/`flee` (bot, fikir), `aura` (kıdemli), `freeze` (dakika); `kill` 398–399 (zarf, para iadesi); `hediye`/`onayZinciri` 372–373 | `systems/enemyAI.ts` (tip başına küçük davranış fonksiyonları) |
| ✅ 4. Bosslar | `boss` 344, `bossAI` 456–471, `bossIntro` 380–384, `S.hold` (m55 saati durdurur, 508), `kill` boss dalı 401–402, overlay okları ve isim plakaları (`overlay` 583) | `systems/bosses/{kuyruk,can,bedo,gm,m55}.ts` ortak `BossBehavior` arayüzüyle; `UIScene` intro kartı + ok + plaka; slow-mo GameScene'de |
| ✅ 5. Ara sahneler | `SC` 646–714, `MORNING`/`EVENING`/`MID` 715–746, `playCut`/`drawCut` 748–761, `crowd`/`px` | `scenes/CutScene.ts` + `cutscenes/panels.ts` (canvas 2D çizim kodu `CanvasTexture` üstünde aynen) |
| ✅ 6. Meta döngü | `DAYRULE` etkileri (`recompute` 318), `pickTwist`/`buildEvening` 815–819, `morningShort`/`goMorning` 820–824, `openShop`/`renderShop` 826–837, `endGame` 848–858, kart yenileme | `systems/meta.ts`, `scenes/ShopScene.ts`, `scenes/EndScene.ts` |
| ✅ 7. Eğitim + ses | `startTutorial`…`drawBus` 762–795, `tone`/`sfx` 115–126, `musTick` 796–812 | `scenes/TutorialScene.ts`, `systems/audio.ts` |
| ✅ 8. Mobil paket | — | Capacitor iOS, safe-area, haptics, PWA |

---

## Kararlar (2026-11-29, Cenk: "önerilerle başla")

1. ✅ **Olay metinleri `EVENTS` tablosuna taşındı ve export ediliyor.** Ara sahne metinleri (`MID`, `MORNING`, `EVENING`) dilim 5'te; içlerinde fonksiyon olduğu için ayrıca ele alınacak. Önceki durum: `makeEvents` içindeki banner metinleri ile `MID`, `MORNING`, `EVENING` kodun içinde yazılı. JSON'a akmıyorlar.
   - **Öneri:** prototipte `makeEvents`'i bir `EVENTS` veri tablosuna çevirmek (`{t, do:'banner'|'boss'|…, args, title, sub}`) ve export'a eklemek. Davranış değişmez, 4 prototip testi doğrular. Metin tek kaynakta kalır (ADR 0003).
   - Alternatif: metinleri TS'e kopyalamak. Hızlı ama iki kaynak oluşur; önermem.
2. ✅ **Temel işler (T1–T4) dilim 1'den önce yapıldı.** Öneri: evet. Yapılmazsa 6 silahın 3'ü tween'le yazılır, sonra yeniden yazılması gerekir.
3. ✅ **Sabit adımlı döngü (`systems/loop.ts`) T1 ile birlikte geldi.** Öneri: T1 ile birlikte, çünkü küçük bir iş ve testleri baştan deterministik yapar. Oyun hissi değişmez; prototip de en çok 0,05 sn'lik adımla çalışıyor.

## Bilinen farklar (port sırasında düzeltilecek)

- `spawn`: prototipte boss HP'si kısa mesaide ×0,6 ve `S.mod==='zam'` hız etkisi var; Phaser'da yok.
- Spawn sıklığı: prototipte kısa mesaide `S.t/170` (normalde `/130`); Phaser'daki formül port sırasında karşılaştırılacak. (220 düşman sınırı ikisinde de aynı.)
- ~~Gem birikimi (300 üstü `bank`)~~ — dilim 1'de eklendi.
- Düşman `query()` prototip gibi gövde merkezini (ayak −6 px, boss −10 px) kullanıyor; bosslar gridde değil — dilim 1'de düzeltildi.
- Başlangıç animasyon karesi 2 karelik animasyonlarda çöküyordu (wa/mail) — dilim 1'de düzeltildi.

## Port sonrası (öneriler, karar Cenk'te)

- **Prototipin dondurulması:** port bitti; ADR 0003'ün yerini alacak yeni bir ADR ile JSON + Phaser tek kaynak olabilir (açık soru).
- **Gerçek cihaz:** imzalama için Apple Developer hesabı ve kesin `appId` (yayıncı hesabı açık sorusu). Şu an yalnızca simülatörde derleniyor.
- **Pixel art:** freelance/AI kararı sonrası atlas aynı kare adlarıyla değişir; ikonlar `npm run game:icons` ile yeniden üretilir.
- **Android:** `npx cap add android` (Android Studio gerekir).
- ~~Duraklatma ekranı~~ ✅ (kahve molası: kit listesi, ses/titreşim; arka plana alınınca otomatik). Ses: CC0 efekt + müzik ✅ (`game/src/assets/audio/SOURCES.md`).
- **Performans ölçümü** gerçek iPhone'da (ENGINEERING §5 bütçesi).
