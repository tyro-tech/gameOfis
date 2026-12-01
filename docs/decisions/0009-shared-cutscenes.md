# 0009. Ara sahne çizimleri ortak modülde
- Durum: Kısmen yerini aldı: 0011 (tek kaynak maddesi)
- Tarih: 2026-11-29 · Karar veren: Cenk (port planı, dilim 5)

## Bağlam
17 ara sahne (160×90) prototipte canvas 2D koduyla çiziliyor (~12 KB). Phaser'a TS olarak yeniden yazmak aynı sanatı iki yerde tutmak demekti; sprite'a önceden basmak ise animasyon × persona sayısı yüzünden patlıyordu.

## Karar
Çizim kodu `shared/cutscenes.js`'e taşındı (`makeScenes(env)`, `seeded`, `digits`, `DIG`). Prototip `build.py` dosyayı 'export'ları silerek gömer; Phaser `CutScene` aynı dosyayı import eder. Sahneler sprite'lara `env.SP` / `env.FR` / `env.personaFr` üzerinden erişir: prototip kendi tuvallerini, Phaser atlas karelerinden üretilen tuvalleri verir. Panel metinleri veri olarak export edilir (fonksiyon yok: `tFri`, `{GUN}`).

## Sonuçlar
- Sahne değişikliği tek yerde; iki oyun aynı görüntüyü üretir.
- `shared/*.js` prototip stilinde kalır (lint/prettier dışı); tipleri `shared/cutscenes.d.ts`'te.
- Port bittiğinde prototip donarsa modül Phaser tarafına taşınabilir.
