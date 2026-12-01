---
title: Mühendislik ve oyun geliştirme prensipleri
owner: engineer
status: living
updated: 2026-12-01
---

# Mühendislik ve oyun geliştirme prensipleri

OF!İŞ'in kodunu yazarken (insan veya Claude) uyulacak kurallar. Kararların gerekçesi: `docs/decisions/`. Klasöre özel kurallar: `legacy/prototype-v2/CLAUDE.md` (tarihsel), `game/CLAUDE.md`.

Her prensibin altında **Şu an** (bugünkü durum) ve **Hedef** var. Hedefler `game/`'de port sırasında hayata geçer; prototip yalnızca test edilebilirlik için gerektiği kadar değişir.

---

## 1. Oyun döngüsü: simülasyon ile render ayrı

- Oyun mantığı (`update`) ile çizim (`render`) ayrı fonksiyonlardır. Mantık, ekrana bakmadan çalışabilmelidir; headless testler buna dayanır.
- **Sabit adım (fixed timestep):** simülasyon her zaman aynı `dt` ile ilerler (hedef 1/60 sn). Kare süresi değişse de biriktirici (accumulator) kaç adım atılacağını belirler; render en son durumu çizer.
- Çok yavaş karede "ölüm sarmalı"na girmemek için kare başına en fazla N adım (ör. 5) atılır.
- Duraklatma, level-up kartları ve boss intro'su simülasyonu durdurur; render donmuş kareyi gösterir (`backdrop-filter` yok).

**Şu an:** `game/` sabit adımlı (`systems/loop.ts`, 1/60 sn, en çok 5 adım/kare); `GameScene.step(dt)` / `render()` ayrı. Prototip değişken `dt` (≤ 0,05) ile kalıyor.

## 2. Determinizm: seed'li rastgelelik

- Oyun mantığında `Math.random()` kullanılmaz; tek bir seed'li RNG (ör. mulberry32) üzerinden geçer. Aynı seed + aynı girdi = aynı run.
- Görsel süs (parçacık, sarsıntı) ayrı bir RNG kullanabilir; mantığı etkilemez.
- Faydası: hata tekrar üretilir ("seed 4821'de 14:30'da çöküyor"), testler kararsız olmaz, ileride günlük meydan okuma (herkese aynı seed) mümkün olur.

**Şu an:** `game/`'de `Math.random()` yok; her şey `systems/rng.ts` (mulberry32) üzerinden, `?seed=N` ile sabitlenir. `game:test` aynı seed'in aynı run'ı verdiğini doğrular. Prototipte 38 `Math.random()` duruyor (donacağı için dokunulmuyor).

## 3. Veri odaklı içerik

- Denge sayıları ve metinler kodda değil, veri tablolarında (`WD`, `ED`, `PD`, `EVOS`, `DAYRULE`…) durur. Kodda sihirli sayı yok; `WD[id].dmg[lvl]` gibi okunur.
- Akış tek yönlü: prototip → `npm run game:export` → `game/src/data/*.json`. JSON elle düzenlenmez (ADR 0003).
- Yeni silah/düşman = yeni veri + yeni davranış fonksiyonu. Ortak davranış (`kind`/`base`) yeniden kullanılır.
- Veri tiplerle korunur (`game/src/data/index.ts`); export'tan yeni alan gelirse tip güncellenir, `check` yakalar.

## 4. Mimari (game/)

- **Sahneler** akışı yönetir (Boot → Title → Game + UI, ileride CutScene, Shop). **Sistemler** (`systems/*.ts`) oyun kurallarını uygular; sahneye bağımlılıkları dar bir arayüzle olur.
- Önerilen modüller: `systems/events.ts` (zaman çizelgesi), `systems/bosses/*.ts`, `systems/audio.ts`, `systems/rng.ts`, `systems/loop.ts`, `scenes/CutScene.ts`, `scenes/ShopScene.ts`.
- Durum tek yerde: run durumu (`RunState`) ve kalıcı kayıt (`SaveData`) ayrı tiplerdir. UI durumu okur, kendisi değiştirmez; olay (event) yayınlar.
- Fizik motoru yok; grid + itme (ADR 0002).
- Kayıt şeması versiyonlu (`of_save_phaser_v1`); şema değişince migrasyon fonksiyonu yazılır, oyuncunun ilerlemesi silinmez.

## 5. Performans bütçesi (mobil öncelikli)

| Ölçüt | Hedef |
| --- | --- |
| Kare hızı | iPhone 12 ve üstünde 60 fps; en kötü durumda 30 fps altına düşmez |
| Aynı anda düşman | 300 düşman + 200 mermi akıcı |
| İlk açılış | 3 sn altında oynanabilir ekran (Wi‑Fi) |
| JS paketi | Phaser hariç 300 KB altı (gzip) |
| Bellek | Uzun run'da (10 dk tam mesai) sızıntı yok; nesne havuzu (pool) kullan |

- Sıcak döngüde (`update`) her karede yeni nesne/dizi yaratma; havuz ve yeniden kullanım.
- Çizim: tek atlas, tam sayı ölçek, `pixelArt: true`. Metin çok değişiyorsa bitmap font.
- Performans değişikliği "hissedildi" değil ölçülür: önce/sonra fps ve düşman sayısı.

## 6. Mobil ve girdi

- Dikey iPhone ekranı birincil. Safe-area (çentik, home bar) payları her UI öğesinde.
- Tek parmak: sürükle = yürü. Tüm dokunma hedefleri en az 44×44 pt.
- Arka plana geçince oyun otomatik duraklar, ses kesilir.
- Ses ilk dokunuşla açılır (iOS kuralı).

## 7. Asset pipeline

- Kare adları sabit: `<karakter>_<anim>_<i>`, `<sprite>_<i>` (ADR 0004). Pixel artist çizimleri aynı adlarla gelir, kod değişmez.
- Atlas üretimi otomatik (`npm run game:export`); el ile atlas düzenlenmez.
- Kaynak dosyalar (Aseprite vb.) geldiğinde `assets-src/` altında tutulur; üretim çıktısı `game/public/assets/`.

## 8. Test stratejisi

| Katman | Araç | Ne zaman |
| --- | --- | --- |
| Tip | `tsc --noEmit` | her `check` |
| Saf mantık (kart/evrim, RNG; ileride hasar, XP, prim) | Vitest, `npm run game:unit` | her `check` |
| Tam gün simülasyonu | Playwright headless: prototipte `update()`, Phaser'da `step()` (`manual` mod) | her `check` |
| Görsel | Testlerin ekran görüntüleri, gözle | büyük UI değişikliğinde |
| His/denge | Cenk telefonda oynar | her yeni mekanik |

- Test sabit süre beklemez; koşul bekler (`S.over`, eleman görünür).
- Kararsız (FLAKY) test hata sayılır; nedeni bulunur, susturulmaz.
- Hata düzeltmesi mümkünse önce onu yakalayan bir test ister.

## 9. Kod stili

- TypeScript `strict`, `noUnused*` açık; `any` yalnızca gerekçeyle.
- ESLint + Prettier (`npm run lint`, `npm run format`). Pre-commit hook değişen dosyaları kontrol eder.
- Küçük fonksiyonlar, açık adlar. Yorum "ne"yi değil "neden"i anlatır.
- Prototip (`v2-game.js`) yoğun, tek satırlık stilinde kalır; formatter ona uygulanmaz.

## 10. Git ve iş akışı

- Git yalnızca yerel (ADR 0005). `main` her zaman yeşil (`npm run check`).
- Küçük, tek konulu commit'ler; Conventional Commits: `feat(game):`, `fix(proto):`, `docs:`, `chore:`, `test:`, `refactor:`.
- Büyük iş: önce kısa plan → Cenk onayı → uygulama → `check` → commit.
- Yeni mekanik: prototip → Cenk oynar → onay → port (`/gameOffice-port`).
- Önemli karar → yeni ADR.
- Mizah ve içerik kuralları için kök `CLAUDE.md`; yeni satırlar `/gameOffice-satir` ile önerilir, Cenk seçer.
