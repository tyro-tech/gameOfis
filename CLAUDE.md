# CLAUDE.md — OF!İŞ: Plaza Survivors

Bu dosya Claude Code oturumları için proje hafızasıdır. Her oturumun başında oku; kararlar değiştikçe güncelle.

## 1. Proje tek paragrafta

**OF!İŞ** ("Of, iş!") — slogan: *Beyaz yaka paça hayatta kal.* Uluslararası ad: *OF!İŞ: Plaza Survivors*.
Türk plaza hayatında geçen, Vampire Survivors tarzı, mobil öncelikli (iPhone dikey) bir roguelite. Tek parmakla sürükleyip yürürsün, saldırı otomatik, seviye atlayınca 3 karttan birini seçersin. Bir run = 15 dk = oyun içinde 09:00–18:00 mesai. Ton: kara, kuru, İngiliz usulü, zeki ofis mizahı — ucuz/cıvık değil. Sahibi: Cenk (ürün sahibi, oyun tasarımı kararlarını o verir).

## 2. Repo yapısı

```
The Game/
├─ CLAUDE.md                 ← bu dosya
├─ README.md                 ← insanlar için kısa giriş
├─ package.json              ← kök script'ler + npm workspace (game/)
├─ scripts/run-proto-tests.mjs ← prototip test koşucusu
├─ .claude/settings.json     ← Claude Code izinleri (paylaşılan)
├─ docs/
│  ├─ GDD.md                 ← Game Design Document (canlı sürüm: Claude Docs, link aşağıda)
│  ├─ PIXEL-ARTIST-BRIEF.md  ← dış pixel artist'e verilecek brief
│  └─ CLAUDE-CODE-KICKOFF.md ← ilk oturumda verilecek görev listesi
├─ prototype-v1/index.html   ← ilk prototip (arşiv, dokunma)
├─ prototype-v2/             ← AKTİF PROTOTİP: tasarım ve içeriğin "source of truth"u
│  ├─ index.html             ← BUILD ÇIKTISI, elle düzenleme
│  ├─ src/v2-game.js         ← tüm oyun kodu (~120 KB, tek dosya)
│  ├─ src/v2-src.html        ← HTML iskelet + CSS (ekranlar, HUD, modal'lar)
│  ├─ src/build.py           ← derleyici (aşağıya bak)
│  └─ tests/v2t..v5t.js      ← headless Playwright testleri
├─ style-test/
│  ├─ index.html             ← pixel sprite MOTORU (Buf, karakter çizimleri, FR animasyonları) — build bunu kullanır
│  └─ stiller.html           ← 9 stil karşılaştırması (arşiv; karar: 1. Pixel art)
└─ game/                     ← ÜRETİM HEDEFİ: Phaser 3.90 + Vite 5 + TypeScript 5 (iskelet)
```

Canlı linkler (Cenk'in claude.ai hesabında):
- Oynanabilir prototip v2.4: https://claude.ai/artifact/6AejrMRWTWUbsHcdmRxyMN
- GDD (canlı doc): https://claude.ai/artifact/LYHjYAwkKheF9xYPrUX6GF
- Pixel Artist Brief (canlı doc): https://claude.ai/artifact/RmQ8V4RpNmPSvjKiQq6SQi

## 3. Komutlar

Hepsi repo kökünden. Kök `package.json` npm workspace'tir (`game/`), tek `node_modules` kökte durur. Node sürümü `.nvmrc` (24).

```bash
npm run setup          # bir kez: npm install + Playwright Chromium
npm run check          # TESLİM ÖNCESİ ŞART: proto build + 4 test + game typecheck/build

# Prototip
npm run proto:build    # = python3 prototype-v2/src/build.py → prototype-v2/index.html
npm run proto:test     # 4 testi çalıştırır, "ERR []" + çıkış 0 arar; başarısızı 1 kez tekrar dener (FLAKY yazar)
npm run proto:test -- v3t --no-retry --verbose   # tek test, tekrar yok, tam çıktı
open prototype-v2/index.html                     # tarayıcıda oyna (mobil görünüm: DevTools device mode)
#   v2t tam gün, iki persona, normal + kısa mesai
#   v3t meta döngü: 5 gün + hafta sonu dükkânı + kart yenileme + kaybetme
#   v4t yeni içerik: tüm yeni silahlar/evrimler, Çan Eğrisi, 17:55 Müdürü
#   v5t metrobüs eğitimi akışı
# Ekran görüntüleri prototype-v2/tests/*.png (gitignore'da)

# Üretim oyunu
npm run game:dev       # http://localhost:5173 (iPhone: aynı Wi‑Fi'de http://<mac-ip>:5173)
npm run game:typecheck
npm run game:build     # game/dist/
npm run game:export    # prototipten atlas + JSON veri
```

Testlerde sabit süre bütçesi kullanma: 17:55 Müdürü saati durdurabilir, gün bitene kadar simüle et (`v3t` böyle).

## 4. İki kod tabanı ve strateji

- **prototype-v2** hızlı iterasyon içindir: yeni mekanik, mizah satırı, denge önce burada denenir, Cenk telefonda oynar, onaylanır.
- **game/** üretim sürümüdür. Hedef: prototipteki tüm sistemleri tip güvenli, modüler biçimde Phaser'a taşımak; sonra Capacitor ile iOS/Android.
- Veri tek kaynaktan akar: `game/tools/export-from-prototype.mjs` prototipi headless açıp `FR`/`SP` sprite canvas'larını atlasa (`public/assets/sprites.png/json`, 214 kare), `PERSONA, WD, PD, ED, EVOS, SAY, REPLY, QUIP, LOSE, DAYRULE, DAYS, UPG, TWISTS, NEXTFX, BOSSC` tablolarını `game/src/data/*.json`'a yazar. Metin/denge değişikliği prototipte yapılır, export ile Phaser'a akar.
- Port tamamlanınca prototip donar; o noktadan sonra JSON ve Phaser tek kaynak olur (karar Cenk'te, GDD açık sorular).

## 5. Prototip mimarisi (src/v2-game.js)

Tek dosya, bölüm başlıkları `/* ---------------- <bölüm> ---------------- */` ile ayrılmış:

| Bölüm | İçerik / anahtar fonksiyonlar |
| --- | --- |
| extra sprites | `mk(w,h,fn)` küçük sprite üretici, `SP` sözlüğü; `pers()`/`buildPers()` insan sprite'ları (hold: tray/note/phone/mug/bulb/env/laptop); `canSpr` (Çan Eğrisi), `bedo()` |
| audio | `tone()`, `sfx(name)`; müzik: `musTick()` (prosedürel chiptune, boss'ta hızlanır) |
| canvas / camera | düşük çözünürlüklü `low` canvas → tam sayı `K` ile büyütme; metin/balon/oklar yüksek çözünürlükte `overlay()` |
| data | `PERSONA, WD (silahlar), PD (pasifler), ED (düşmanlar), EVOS, SAY, REPLY, QUIP, LOSE` |
| meta | `DAYRULE, UPG (Özlük Hakları), TWISTS, NEXTFX`, kayıt `SV` (`localStorage of_save_v1`), `payout()` |
| state | `newGame()`, `recompute()` (pasif + kalıcı hak + günlük mod etkileri) |
| spawn / events | `spawn`, `pickType` (saate + gün kuralına göre ağırlık), `makeEvents()` zaman çizelgesi (t: 0–900), `boss()`, `ring()`, `storm()`, `hediye()`, `onayZinciri()` |
| combat | `hitEnemy` (Bedo öğrenme, Torpilli zırhı), `kill`, `updWeapons` (silah `kind` = `WD[id].base||id`), `updShots` (mermi, beam, post, Çan bandı), `bossAI`, `updEnemies` (takip, kaçma, konga, kıdemli aurası) |
| render | `render()` dünya; `overlay()` HUD üstü metin, boss okları/isim plakaları |
| cutscenes | `SC` sahneleri (160×90), `MORNING`, `EVENING`, `MID`, `playCut`, `midCut` |
| tutorial | `startTutorial`, `tutStep`, `tutDone`, `drawBus` (oynanabilir metrobüs) |
| meta flow | `goMorning`, `morningShort`, `buildEvening` (twist paneli), `openShop`/`renderShop`, `endGame` (prim, gün ilerletme) |

Saat: `t` 0→900 oyun saniyesi = 09:00→18:00; `clockStr(t)`. Kısa mesai `quick` = `S.scale=3`, XP ×3,2, boss HP ×0,6.

## 6. game/ mimarisi

- `src/main.ts` — Phaser config (pixelArt, `Scale.RESIZE`), sahneler: `Boot` (atlas + animasyonlar) → `Title` (persona) → `Game` (çekirdek döngü) + paralel `UI` (HUD, terfi kartları, mesai sonu).
- `GameScene` fizik motoru KULLANMAZ: prototipteki grid + itme mantığı birebir TS'e taşındı (yüzlerce düşman için daha hızlı, deterministik). Kamera tam sayı zoom (`fitZoom`).
- `systems/weapons.ts` — `WEAPONS[id](scene, id, levelIdx, dt)`; `IMPLEMENTED` seti terfi havuzunu filtreler.
- `systems/save.ts` — şema prototiple aynı, anahtar `of_save_phaser_v1`.
- `data/index.ts` — JSON'lara tipler.

## 7. Port durumu (game/)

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

## 8. Kurallar (değiştirme, önce Cenk'e sor)

**Mizah ve içerik**
- Hedef sistem ve kurum (toplantı, onay zinciri, performans eğrisi, torpil), kimlik DEĞİL. Etnik, dini, cinsiyet, engellilik esprisi yok.
- Gerçek kişi, politikacı, parti, şirket veya marka adı yok (LinkedIn/WhatsApp gibi genel platform göndermeleri prototipte var; mağaza öncesi hukuki gözden geçirme açık soru).
- Personalar gerçek iş arkadaşlarından esinlenmiş olabilir → mağazaya çıkmadan önce yazılı onay.
- Satırlar kısa, deadpan, Türkçe. Kahraman bazen esprili cevap verir (`REPLY`, %40 şans, 7 sn cooldown).
- Persona adlandırma: lakap + isim ("Ice Latte Pınar", "EYT Mahmut"; "Buzlu" değil).

**Görsel**
- Stil: 1. Pixel art (karar verildi). İnsan sprite 40×34, 1 px outline `#15171c`, ışık sol üst. Detay: `docs/PIXEL-ARTIST-BRIEF.md`.
- Atlas kare adı: `<karakter>_<anim>_<i>` / `<sprite>_<i>`. Pixel artist çizimleri aynı adlarla gelir.
- Her zaman tam sayı ölçek; `image-rendering: pixelated`; yumuşatma kapalı.
- Boss her zaman fark edilir olmalı: intro kartı + slow-mo, renkli zemin halkası, ekran dışı ok + mesafe.
- Level-up açılırken takılma olmamalı: overlay açıkken dünya render'ı dondurulur, `backdrop-filter` yok.

**Kod**
- Prototipte `index.html`'i elle düzenleme; `src/` düzenle → `build.py`.
- `v2-game.js`'te sahne çizim yardımcısı `px(g,x,y,w,h,c)` yazılır; build onu `bx`'e çevirir (motorun `px` imzası farklı). Elle `bx` yazma.
- Motorun `W` (yürüyüş pozu) build'de `Wpose` olur; oyundaki `W` ekran genişliğidir.
- `[hidden]{display:none!important}` kuralı şart (ekranlar `display:flex`).
- Animasyon indeksi negatif olabilir → `Math.max(0, …)` koruması var; kaldırma.
- Render listesinde NPC tespiti `!o.type` ile (bossların `st` alanı var; `o.st` kullanma).
- Ara sahne yazı efekti interval'ı `cut` nesnesine bağlı; `playCut` öncekini temizler.
- Her değişiklikten sonra `npm run check`; yeşil olmadan teslim etme.
- game/: `strict` TS, `noUnused*` açık. Yeni silah = `WEAPONS`'a fonksiyon + JSON verisi; sihirli sayı yerine `WD[id]` dizileri.

## 9. Verilmiş kararlar

- Ad: OF!İŞ; slogan "Beyaz yaka paça hayatta kal."; stil pixel art; mentor/gizli karakter/çaycı = Murat Bey.
- Ana personalar: Ice Latte Pınar (yeni mezun, siyah saç, pembe telefon) ve EYT Mahmut (siyah saç, bıyık, göbek, yelek, gazete — yaşlı görünmemeli).
- Açılacak personalar (lakap + isim): Kurumsal Hüseyin, Lodos Erhan, Sensei Timur, Ajan Mehmet, Don Juan Nuri, Neyse Hale.
- AI Ajan Bedo: korkulan AI, konuşma balonu gövdeli özgün tasarım.
- Prolog = sabah 05:40 → metrobüs → plaza; kapanış = aynı yolun akşam versiyonu + farklı twistler, döngü başa bağlanır.
- Hafta yapısı Pazartesi–Cuma + hafta sonu dükkânı; kaybedince aynı gün tekrar (açık soru olarak duruyor).
- Teknoloji: Phaser 3 + Vite + TS, mobil paket için Capacitor.

## 10. Açık sorular (Cenk karar verecek)

Dil (TR + EN?), gelir modeli, yayıncı hesabı (kişisel / yeni şirket), pixel art üretimi (AI aracı mı freelance mı), hiciv dozunun sınırı, kaybedince gün ilerlesin mi, hafta 2+ zorluk eğrisi, kalan 3 personanın açılma ölçümü, Phaser'a geçişte prototipin dondurulma zamanı. Ayrıntı: `docs/GDD.md` → "Kararlar ve açık sorular".

## 11. Çalışma şekli

- Cenk Türkçe konuşur; teknik terimler İngilizce kalır (component, build, sprite…). Doğrudan cevap sever, uzun özet sevmez.
- Büyük değişiklikten önce kısa plan, sonra küçük commit'ler (Conventional Commits: `feat(game): …`, `fix(proto): …`).
- Git yalnızca yerel; remote, push, GitHub kurma (Cenk'in kararı). `.claude/settings.json` push'u engeller.
- Yeni mekanik → önce prototipte, Cenk oynar, onay → Phaser'a port.
