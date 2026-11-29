# prototype-v2 — Claude talimatları

Kök `CLAUDE.md` geçerli; bu dosya prototipte çalışırken ek bağlamdır.

> **DONDURULDU (ADR 0010, 2026-11-29).** Prototip artık değiştirilmez; içerik ve denge `game/src/data/*.json`'da, yeni mekanik doğrudan `game/`'de yapılır. Bu dosya geçmiş için duruyor.

Prototip hızlı iterasyon içindi: yeni mekanik, mizah satırı ve denge önce burada denendi, Cenk telefonda oynadı, onayladı, sonra `game/`'e port edildi.

## Mimari (src/v2-game.js)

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

## Kod kuralları

- Prototipte `index.html`'i elle düzenleme; `src/` düzenle → `build.py`.
- `v2-game.js`'te sahne çizim yardımcısı `px(g,x,y,w,h,c)` yazılır; build onu `bx`'e çevirir (motorun `px` imzası farklı). Elle `bx` yazma.
- Motorun `W` (yürüyüş pozu) build'de `Wpose` olur; oyundaki `W` ekran genişliğidir.
- `[hidden]{display:none!important}` kuralı şart (ekranlar `display:flex`).
- Animasyon indeksi negatif olabilir → `Math.max(0, …)` koruması var; kaldırma.
- Render listesinde NPC tespiti `!o.type` ile (bossların `st` alanı var; `o.st` kullanma).
- Ara sahne yazı efekti interval'ı `cut` nesnesine bağlı; `playCut` öncekini temizler.
- Ara sahne ÇİZİMLERİ `shared/cutscenes.js`'te (`makeScenes`, `seeded`, `digits`, `DIG`); `build.py` 'export'ları silip gömer, Phaser aynı dosyayı import eder. Sahne değişikliği orada yapılır. Panel METİNLERİ burada (`MORNING`, `EVENING`, `EVENING_FRI`, `MID`); metin fonksiyon olamaz, veri olmalı (`tFri`, `{GUN}`).
- Yeni metin/denge değerleri `PERSONA, WD, PD, ED, EVOS, SAY, REPLY, QUIP, LOSE, DAYRULE, DAYS, UPG, TWISTS, NEXTFX, BOSSC, EVENTS, EASE, MORNING, EVENING, EVENING_FRI, MID` tablolarına girer; export bu adları okur, yeniden adlandırma.

## Testler

- `npm run proto:test` (kökten). Testler `update(dt)`'yi doğrudan çağırır, global `S`, `SV`, `joy`, `cut`, `choose`, `rollOptions` gibi adlara dayanır; bunları yeniden adlandırırsan testleri de güncelle.
- Sabit süre bütçesi kullanma: 17:55 Müdürü saati durdurabilir, `S.over` olana kadar simüle et.
- Yeni mekanik → mevcut bir teste (`v4t` içerik, `v3t` meta) assert/log ekle.
