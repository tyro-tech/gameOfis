# game/ — Claude talimatları

Kök `CLAUDE.md` geçerli; bu dosya Phaser üretim sürümünde çalışırken ek bağlamdır. Mühendislik prensipleri: `docs/ENGINEERING.md`.

Stack: Phaser 3.90 + Vite 5 + TypeScript 5 (strict). Komutlar kökten: `npm run game:dev | game:typecheck | game:build | game:unit | game:test | game:export`.

## Mimari

- `src/main.ts` — Phaser config (pixelArt, `Scale.RESIZE`), sahneler: `Boot` (atlas + animasyonlar) → `Title` (persona) → `Game` (çekirdek döngü) + paralel `UI` (HUD, banner, terfi kartları, mesai sonu). `?test` → `window.__ofis` (Phaser.Game), `?seed=N` → sabit RNG.
- `GameScene`: `step(dt)` saf simülasyon (sabit adım, `systems/loop.ts`), `render()` her karede çizim. Level-up açıkken step yok → dünya donar. `manual: true` ile yalnızca dışarıdan `step()` (headless test). Fizik motoru yok: grid + itme (ADR 0002). Rastgelelik yalnızca `this.rng` (`systems/rng.ts`).
- `systems/weapons.ts` — `WEAPONS[kind](scene, id, levelIdx, dt)`, `kind = WD[id].base ?? id` (evrimler temelinkini kullanır). `IMPLEMENTED` terfi havuzunu filtreler.
- `systems/projectiles.ts` — mermi (`shots`), ışın (`beams`), post (`posts`): simülasyonda güncellenir, sprite yalnızca çizim. Mermiyi tween ile uçurma (level-up'ta donmaz, test edilemez).
- `systems/progression.ts` — `rollOptions` / `applyChoice` (terfi kartı + evrim), saf fonksiyon, birim testli.
- `systems/speech.ts` — kahraman replikleri (QUIP/REPLY, durum tetikleyicileri, tekrar önleme). `systems/office.ts` — halı zemin, koridorlar, IT dekoru, Kartal Yuvası tabelası (prototipteki `officeProps` ile aynı yerleşim).
- `systems/pickups.ts` — yerdeki eşyalar (çay, simit, toplu mail, zarf), düşüş şansı, etki. `systems/npcs.ts` — Murat Bey (gel, iki çay bırak, git).
- `systems/bosses.ts` — `spawnBoss`, `bossAI` (walk/dash/wind), düşman mermileri (`ebul`), Çan bantları; UI tarafı `UIScene.showBossIntro` (tam ekran geliş: portre `ui/portrait.ts`, dünya `holdForReveal` ile durur, 2,8 sn / dokun) ve `drawBossUi`.
- `scenes/TitleScene.ts` — başlık: üstte kapak resmi, altta persona kartları + MESAİYE BAŞLA + 2×3 seçenek. Kapak `art/keyart.ts` (saf canvas: Ataşehir, sabah 05:40, plaza, 24. kat Kartal Yuvası; ikon aracı da bunu kullanır) + `ui/keyart-view.ts` (CanvasTexture, kahraman/zombi sprite'ları, pencere yanması, ikaz lambası). Ölçek cihaz pikselinde tam sayı; 24. kat tabelası her ekranda görünür, sığmazsa bir alt ölçek. `create({ intro: true })` yalnızca açılışta (BootScene): ~2,5 sn intro (pencereler yanar → OF! … İŞ çakılır → slogan → arayüz kayar), dokununca biter; atlayan dokunuş alttaki düğmelere geçmez.
- `scenes/CutScene.ts` — ara sahne oynatıcı: `shared/cutscenes.js` çizimleri atlas'tan üretilen SP/FR ile 160×90 CanvasTexture'a; daktilo, Devam/Geç. `systems/cuts.ts` — `cutText`, `morningShort`, `eveningList`, `CutSettings.skip` (`of_skip`).
- `systems/meta.ts` — `payout`, `pickTwist`, `applyDayEnd`, `overText`, `MetaSettings` (of_quick, of_best); `systems/flow.ts` — `goMorning`/`toTitle`; `scenes/ShopScene.ts` — Özlük Hakları / Hafta Sonu.
- `systems/audio.ts` — `Audio.sfx`, `Audio.music` (Phaser'ın WebAudio bağlamı; ses kozmetik, Math.random serbest). `src/assets/audio/<ad>.mp3` varsa (ElevenLabs; istemler `tools/audio-prompts.json`) dosya çalar, yoksa osilatör sesi: efekt adı = `Sfx`, müzik = `mus_shift` / `mus_boss` / `mus_title`. Kaynaklar (CC0, Juhani Junkala): `src/assets/audio/SOURCES.md`. `systems/tutorial.ts` — metrobüs eğitimi (`startTutorial`, `tutStep`, `drawBus`, `tutorialRest`); `GameScene` `tutorial: true` ile açılır.
- `platform/safearea.ts`, `platform/haptics.ts` — çentik/home bar payları ve titreşim (Capacitor Haptics, web'de vibrate). `capacitor.config.ts` + `ios/` — iOS paketi (`npm run game:ios`, sonra `game:ios:open` ile Xcode).
- `systems/events.ts` — `EventTimeline` (`EVENTS` verisi); eylemler `GameScene.runEvent`'te, banner `events.emit('banner')` → `UIScene`.
- `systems/save.ts` — şema prototiple aynı, anahtar `of_save_phaser_v1`. `data/index.ts` — JSON'lara tipler.

## Testler

- `npm run game:unit` — Vitest (`src/**/*.test.ts`): saf sistemler.
- `npm run game:test` — Playwright "tam gün" (`tests/day.mjs`, önce `game:build`): iki persona, tüm silah + 6 evrim, banner sırası, Murat Bey ziyaretleri, pickup etkileri, aynı seed = aynı run. Her run temiz kayıtla başlar.

## Port durumu

Yapıldı: hareket (sürükle + WASD), kamera/zoom, düşman takibi + itişme + temas hasarı + wob, XP + terfi kartları + pasifler + Özlük Hakları etkileri, saat, kazan/kaybet, prim, konuşma balonları. **11 silah + 6 evrim** (Ice Latte, Gazete, Ataş, Çay/Semaver, Post-it, Kaşe, Yaka Kartı/Yönetici Kartı, Kartvizit/Altın Kartvizit, Excel/Pivot Tablo, Lazer/Projeksiyon, LinkedIn/Viral Post), evrim kartı, **olay zaman çizelgesi** (banner, yalaka halkası, reply-all fırtınası, gün sonu), banner. **Murat Bey** (2 ziyaret, iki çay, balon) ve **pickup'lar** (çay +30 / `mod==='murat'` +60, simit +60, toplu mail, zarf; nadir düşüş). Seed'li RNG, sabit adım, headless test. **4 persona** (Pınar, Mahmut/Faks, İbo/Legacy Kod, Serkan/Kartvizit + Hallederiz), personaya özel silah (`only`), **kahraman replikleri**, **IT ofisi** (Kartal Yuvası). **Özel düşmanlar**: dakika (0,5 sn dondurma), bot/fikir hırsızı (puan çalma, fikir kaçar, ×1,5 iade), torpilli (%40 hasar, sersemken tam), kıdemli (alanda hız ×0,7), hediye parası (puanın 1/4'ü, yakalayınca iade), onay zinciri (takip, bitince zarf + ONAYLANDI); tüm tipler doğuyor. İşe alışma dönemi (`EASE`). **5 boss** (`systems/bosses.ts`): Kuyruk (segment izi; Çarşamba 24), Çan Eğrisi (not yelpazesi + 22 hasarlık bant), Bedo (28 vuruşta silaha bağışık, öfkede prompt halkası), Genel Müdür (hazırlan-atıl, güdümlü hafta sonu maili; Cuma ×1,5), 17:55 Müdürü (saati durdurur); giriş kartı + 1,6 sn ağır çekim, isim plakası + can çubuğu, ekran dışı ok + mesafe, boss renkli zemin halkası ve balon, saat kırmızı/turuncu; ödül zarf + 10 puan. **Ara sahneler**: ilk gün 9 panellik prolog, sonra kısa sabah; boss ve Murat Bey öncesi MID sahneleri (dünya durur); kazanınca akşam kapanışı (Cuma ayrı); başlıkta "Ara sahneler: açık/kapalı". **Meta döngü**: prim (Cuma ve "Maaş yattı" ×2, kısa mesaide yarı), akşam twist'i (persona/dünküyle aynı olmayan) ve ertesi gün etkisi (`mod`: mudur, zam, murat, uyku, kpss, kahve), gün kuralları (Salı yavaş, Çarşamba kuyruk 24, Perşembe toplantı, Cuma GM ×1,5), gün başlığı banner'ı, mesai sonu tutanağı / fesih bildirimi (ölüm sebebi `LOSE[killer]`), Cuma kazancı → Hafta Sonu dükkânı (Özlük Hakları, geri sayım) → Pazartesi; menüden İK portalı; kart yenileme; mesai hızı `PACE` (`systems/meta.ts`): kısa 5 dk varsayılan (saat ×3, XP ×3,2, boss ×0,6), tam 10 dk (×1,5, XP ×1,55, boss ×0,9). **Metrobüs eğitimi** (ilk gün prologun 3 panelinden sonra; yürü → 7 yolcu uyanır → terfi → Ünalan kapısı; can %30 tabanı; "Eğitimi geç"; başlıktan da açılır). **Ses**: 13 efekt + prosedürel chiptune (boss'ta hızlanır, 17:55'te tik, kartlarda kısık), başlıkta ses aç/kapa (`of_mute`). **Mobil**: Capacitor iOS (`ios/`, SPM; appId geçici), güvenli alan (`platform/safearea.ts`, `?sa=üst,alt` ile taklit), titreşim (`platform/haptics.ts`, `of_haptics`), fontlar pakette (@fontsource), PWA (manifest, ikonlar `tools/make-icons.mjs` kapak resminden, `public/sw.js` çevrimdışı).

Port planındaki 8 dilim tamam. Sıradaki işler: `docs/PORT-PLAN.md` → "Port sonrası".

## Kod kuralları

- game/: `strict` TS, `noUnused*` açık. Yeni silah = `WEAPONS`'a fonksiyon + JSON verisi; sihirli sayı yerine `WD[id]` dizileri.
- `src/data/*.json` ELLE DÜZENLENMEZ; prototipten `npm run game:export` ile üretilir. Metin/denge değişikliği prototipte yapılır.
- Port ederken davranış ve sayılar prototiple birebir aynı olmalı; fark gerekiyorsa önce Cenk'e sor.
- Bir sistem port edildiğinde yukarıdaki "Port durumu" listesini güncelle.
