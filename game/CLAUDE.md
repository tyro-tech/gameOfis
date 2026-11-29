# game/ — Claude talimatları

Kök `CLAUDE.md` geçerli; bu dosya Phaser üretim sürümünde çalışırken ek bağlamdır. Mühendislik prensipleri: `docs/ENGINEERING.md`.

Stack: Phaser 3.90 + Vite 5 + TypeScript 5 (strict). Komutlar kökten: `npm run game:dev | game:typecheck | game:build | game:export`.

## Mimari

- `src/main.ts` — Phaser config (pixelArt, `Scale.RESIZE`), sahneler: `Boot` (atlas + animasyonlar) → `Title` (persona) → `Game` (çekirdek döngü) + paralel `UI` (HUD, terfi kartları, mesai sonu).
- `GameScene` fizik motoru KULLANMAZ: prototipteki grid + itme mantığı birebir TS'e taşındı (yüzlerce düşman için daha hızlı, deterministik). Kamera tam sayı zoom (`fitZoom`).
- `systems/weapons.ts` — `WEAPONS[id](scene, id, levelIdx, dt)`; `IMPLEMENTED` seti terfi havuzunu filtreler.
- `systems/save.ts` — şema prototiple aynı, anahtar `of_save_phaser_v1`.
- `data/index.ts` — JSON'lara tipler.

## Port durumu

Yapıldı: hareket (sürükle + WASD), kamera/zoom, düşman takibi + itişme + temas hasarı, Ice Latte/Gazete/Ataş/Çay/Kaşe, XP + terfi kartları + pasifler + Özlük Hakları etkileri, saat, kazan/kaybet, prim, konuşma balonları.

Eksik (öncelik sırasıyla):
1. Post-it Yörüngesi + Yaka Kartı, Kartvizit, Excel, Lazer, LinkedIn Postu + 6 evrim (`EVOS`)
2. Olay zaman çizelgesi (`makeEvents`) + banner bildirimleri + Murat Bey NPC'si
3. Özel düşman AI'ları: dakika (dondurma), bot/fikir (puan çalma), torpilli, kıdemli, hediye, onay zinciri
4. Bosslar: Kuyruk (segment takibi), Çan Eğrisi, Bedo (öğrenme/bağışıklık, öfke), GM (dash + homing), 17:55 (saat durdurma) + boss intro kartı, ekran dışı oklar, isim plakaları
5. `CutScene` sahnesi (SC panelleri 160×90; prototipteki çizim kodu canvas 2D → Phaser `CanvasTexture` ile aynen kullanılabilir)
6. Meta: gün kuralları, twistler, sabah özeti, Hafta Sonu/dükkân sahnesi, kart yenileme
7. Metrobüs eğitimi, müzik/sfx (Web Audio kodu taşınabilir)
8. Capacitor iOS paketi, safe-area, haptics, PWA

## Kod kuralları

- game/: `strict` TS, `noUnused*` açık. Yeni silah = `WEAPONS`'a fonksiyon + JSON verisi; sihirli sayı yerine `WD[id]` dizileri.
- `src/data/*.json` ELLE DÜZENLENMEZ; prototipten `npm run game:export` ile üretilir. Metin/denge değişikliği prototipte yapılır.
- Port ederken davranış ve sayılar prototiple birebir aynı olmalı; fark gerekiyorsa önce Cenk'e sor.
- Bir sistem port edildiğinde yukarıdaki "Port durumu" listesini güncelle.
