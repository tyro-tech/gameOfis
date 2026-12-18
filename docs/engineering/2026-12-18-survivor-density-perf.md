---
title: Survivor yoğunluk ölçümü (madde F) — FPS, sıcak noktalar, iki render optimizasyonu
owner: engineer
status: living
updated: 2026-12-18
---

# Survivor yoğunluk ölçümü (madde F)

Kaynak: `docs/design/research/2026-12-17-survivor-mechanics-gap.md` §F ("önce FPS ölçümü; körlemesine artırma yok").

**Sonuç:** Yoğunluk artırılmadı. Ölçülen asıl darboğaz düşman simülasyonu değildi; render tarafında Graphics komutlarının her karede yeniden işlenmesiydi. Bu yüzden oynanışı değiştirmeyen üç render optimizasyonu yapıldı: 4× kısmada Mülakat 17:30 kare işi **14,4 → 6,8 ms** indi, 6× kısmadaki p5 30 fps düşüşleri kayboldu. Kapı koşuları önce ve sonra birebir aynı çıktı (192 koşu, fark 0). Artık M5 proxy'sinde yaklaşık 2× pay var, ama gerçek iPhone'un GPU ve fill-rate tarafı ölçülmedi. Yoğunluk sayısı Designer'ın kararı ve önce Cenk'in `npm run game:phone` denemesi gerekiyor.

## Yöntem

- Araç: `game/tools/perf/density-bench.mjs`. Üretim build'ini `vite preview` ile sunar ve Chromium'u Metal GPU ile başlatır (ANGLE Metal, Apple M5). Bağlam 402×874, DPR 3, dokunmatik/mobil. CPU kısma CDP `Emulation.setCPUThrottlingRate` ile 1×, 4× ve 6× uygulanır. `?test` ile `--mute-audio` birlikte kullanılır, yani ses yok.
- Mod seçimi: Mülakat Günü `iv:true` (`?iv=1`), Hikâye ise aynı motorun takvim günü `iv:false`. Tohum 7, persona Pınar.
- Saate sarma `manual: true` ile `step(1/20)` adımlarıyla yapılır; oyuncu dairesel joystick yolunda yürür (shot araçlarındaki JUMP deseni). Bot ölmesin diye can %60'ın altına inince doldurulur ve kart kendiliğinden seçilir. Bot boss'u yenemediği için bosslar üst üste binebiliyor; bunu önlemek için 45 sn (gerçek) yaşayan boss öldürülür (`BOSS_LIFE`).
- Durak başına süreç: `G.manual = false` ile gerçek döngüye geçilir. 4 sn ısınma beklenir; giriş kartı, terfi kartı ve hitStop bitene kadar en çok 6 sn daha beklenir. Sonra her kısma için 0,8 sn oturma ve 5 sn rAF penceresi ölçülür.
- Ölçülen değerler:
  - kare süresi p50 ve p95; p5 fps = 1000 / kare p95;
  - iş süresi, yani `preStep` ile `postRender` arası (JS + WebGL komut kaydı);
  - kare başına WebGL draw\* çağrısı (prototip sarmalı);
  - sim hızı: oyun saatinin gerçek zamana oranı. 1 ise dünya akıyordur; küçükse duraklama vardır (boss girişi, kart).
  - düşman (toplam ve görüşteki), mermi, parçacık ve Graphics komut sayıları.
- Duraklar: 10:00, 12:00, 14:00, 16:00, boss (16:00'dan sonraki ilk canlı boss), 17:00 ve 17:30.

```bash
npm run game:build
node game/tools/perf/density-bench.mjs                       # iv + story, 1/4/6×
MODES=iv RATES=4 SHOTS=1 TAG=x node game/tools/perf/density-bench.mjs
DIST=game/dist-prof PROFILE=17:30 MODES=iv RATES=4 node game/tools/perf/density-bench.mjs   # CPU profili + self-time listesi
```

Çıktılar `docs/generated/survivor-density/` altına yazılır (gitignore): `perf-<TAG>.json` ve `SHOTS=1` ile kareler.

## FPS tablosu (Mülakat Günü, M5 + CPU kısma)

A = önceki kod, B = gölge havuzu + ofis bloğu ayıklama, C = B + kıdemli halkası ayıklama ve 4 sn ısınma (son hâl). Hücrelerde iş süresi ort/p95 ms, p5 fps ve toplam düşman sayısı var.

| durak | 4× A | 4× C | 6× A | 6× C |
| --- | --- | --- | --- | --- |
| 10:00 | 7,4/8,9 · 59,5 · 122 | 4,9/5,8 · 59,9 · 125 | 10,7/12,1 · 59,9 | 7,5/8,6 · 59,5 |
| 12:00 | 10,5/11,8 · 59,9 · 247 | 5,4/6,5 · 59,5 · 242 | 15,4/17,1 · 59,9 | 8,3/9,7 · 59,9 |
| 14:00 | 10,6/12,2 · 59,9 · 201 | 5,5/6,7 · 59,9 · 219 | 14,4/16,1 · 59,9 | 8,1/9,4 · 59,9 |
| 16:00 | 10,0/11,5 · 59,9 · 169 | 6,5/7,3 · 59,9 · 227 | 16,3/17,9 · 59,9 | 8,3/9,4 · 59,5 |
| boss | 9,7/10,7 · 59,5 · 132 | 5,8/6,9 · 59,9 · 193 | 14,4/16,4 · 59,9 | 9,3/11,0 · 59,9 |
| 17:00 | 11,0/12,3 · 59,5 · 211 | 6,0/7,0 · 59,9 · 233 | 16,8/19,0 · **30,1** | 8,4/10,5 · 59,5 |
| 17:30 | 14,4/16,7 · 59,9 · 220 | 6,8/8,0 · 59,5 · 223 | 20,9/24,8 · **29,9** | 10,1/12,5 · 59,9 |

- Draw çağrısı: A'da 57–89, C'de 45–64.
- Mermi sayısı 2–12, düşman mermisi 0–3.
- Parçacık sayısı anlık 0–166 arası oynuyor; kıvılcım ve kırılma havuzu tavanlı olduğu için iş süresine etkisi görülmedi.

**Hikâye (referans, 4×, iş ort/p95 ms):**

| | 10:00 | 12:00 | 14:00 | 16:00 | boss | 17:00 | 17:30 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A | 4,3/5,3 | 6,5/8,0 | 7,2/8,9 | 7,9/9,3 | 7,7/8,7 | 7,4/8,6 | 7,6/8,9 |
| C | 2,5/3,4 | 3,6/4,7 | 5,3/6,5 | 5,0/6,1 | 4,8/5,9 | 5,3/6,8 | 5,0/6,4 |

Hikâye'de tüm duraklarda p5 ≥ 59,5 (her iki sürümde, 4× ve 6×).

**1× penceresi notu:** C'de birkaç 1× satırı p5 30 gösteriyor (örneğin iv 14:00 ve 17:30), ama iş süresi yalnız 3,5–3,8 ms. Bu, kısmasız ilk pencerede rAF'nin vsync'i kaçırması; oyunun kendisi değil. Aynı durakların 4× ve 6× pencereleri 59,5+ veriyor. Gerçek telefonda bu kontrol edilmeli.

## Sıcak noktalar (CPU profili, A, Mülakat 17:00, 4×)

- `renderWebGLStep` %56 kapsayıcı; bunun %42,7'si `GraphicsWebGLRenderer`. `GameScene.step` (simülasyonun tamamı) yalnız %6,4: `updEnemies` %1,2, `buildGrid` %0,7.
- Self-time sıralaması: TriFlat `batch` %19, `GraphicsWebGLRenderer` %10, `FillPath.run` %6,5, `earcutLinked` %5,4, `fillEllipse` %2,5.
- Kök neden: Phaser 4 Graphics komut tamponunu her karede baştan işler ve kamera ayıklaması yapmaz. `fillEllipse` her seferinde 32 noktalı yol, earcut üçgenleme ve FillPath anlamına geliyor.
  - Zemin katmanı (`groundLayer`) karede 13–27 bin komut taşıyor. Çoğu, her düşman için çizilen gölge elipsi.
  - Ofis zemin blokları her biri yaklaşık 4,7 bin komut. 12–15 blok tutuluyor, toplam 47–59 bin komut ediyor ve çoğu ekran dışında olduğu hâlde her karede işleniyor.
  - Kıdemli halkası: her canlı kıdemli için görüş dışında da 14 nokta çiziliyordu; 14:00'te yaklaşık 100 kıdemli bulunuyor.
- C'nin profili (Mülakat 17:30, 4×): idle %51. Self-time `batch` %8,7, `GraphicsWebGLRenderer` %5,0, `earcutLinked` %2,4, `step` %1,7.

## Yapılan optimizasyonlar (yalnız render; simülasyon ve RNG'ye dokunulmadı)

1. **Ofis bloğu ayıklama** (`systems/office.ts` `cull`, saf test `systems/render-perf.ts` `blockSeen`). Kamera görüşü ile 48 px payla kesişmeyen bloğun Graphics, tavan, karo ve imajları `setVisible(false)` olur. Komut tamponu korunur; blok görüşe girince yeniden çizim gerekmez.
2. **Düşman gölgesi imaj havuzu** (`systems/shadow-pool.ts`). Tek `shadow_ell` dokusu 160×40, `ellipseMask` ile üretilir ve NEAREST filtre kullanır. Havuzdaki her imaj `setDisplaySize` ile ölçeklenir. Hepsi aynı derinlik ve dokuda olduğundan tek batch'te çizilir. Ekran dışındaki düşmana gölge verilmez. Oyuncu gölgesi eskisi gibi Graphics'te kalır.
3. **Kıdemli halkası ayıklama** (`GameScene.drawFx`). Kamera görüşü dışındaki halka çizilmez ve dolgu rengi bir kez ayarlanır.

Görsel eşitlik: A/B kareleri aynı tohum ve aynı adımlarla, animasyonlar durdurularak alındı. 3,16 milyon pikselden iv'de 1020'si, story'de 133'ü farklı çıktı; fark elips kenarındaki pikseller. Gözle ayırt edilmiyor.

## Kapı: oynanış birebir aynı

`game/dist` önce eski kodla, sonra yeni kodla derlendi; aynı tohumlarla koşuldu.

| satır | koşu | t/kills/lv farkı | 18:00 oranı önce → sonra | kills ort | lv ort |
| --- | --- | --- | --- | --- | --- |
| kısa Pzt h1 zayıf / orta / güçlü | 16 × 3 | 0 | %38 / %88 / %88 → aynı | 831 / 1106 / 1141 | 8,5 / 9,9 / 9,8 |
| kısa Cum h1 zayıf / orta / güçlü | 16 × 3 | 0 | %13 / %69 / %75 → aynı | 562 / 1124 / 1137 | 7,2 / 9,9 / 9,9 |
| kısa Cum h3 zayıf / orta / güçlü | 16 × 3 | 0 | %0 / %50 / %56 → aynı | 423 / 1111 / 1196 | 6,3 / 9,4 / 9,9 |
| Mülakat zayıf / orta / güçlü | 16 × 3 | 0 | %0 / %50 / %56 → aynı | 459 / 2653 / 3002 | 6,6 / 13,5 / 14,2 |

- Komutlar: `GATE_DAYS=1 GATE_ROWS=kısa npm run balance:gate` (144 koşu) ve `GATE_YH=0 GATE_ROWS=Mülakat` (48 koşu). Toplam 192 koşuda fark 0.
- Gün kapısındaki tek KIRMIZI (kısa Cum h3 güçlü `bossNoonMed` 23,7, hedef 8–20) önceden vardı; bu işle ilgisi yok.
- Mülakat orta K0 %50, bant %30–45'in üstünde. Bu da önceden vardı ve bu işte değişmedi. Designer'ın bilgisine.

## Karar

- **Hedef karşılandı:** 4× kısmada p5 ≥ 55 fps tüm duraklarda sağlanıyor, önceki kodla da sağlanıyordu. Ancak önceki kodda 17:30'daki p95 16,7 ms, kare bütçesinin sınırındaydı ve 6× kısmada 17:00 ile 17:30 p5 30'a düşüyordu. Pay yoktu.
- **Şimdi:** 4×'te en kötü p95 8,0 ms, 6×'te 12,5 ms. Mülakat'ın 200–220 düşmanlık geç saatlerinde M5 proxy'sinde yaklaşık 2× pay var.
- **Yoğunluk artırılmadı.** Gerekçeler:
  - Telefonun GPU ve fill-rate tarafı ölçülmedi. DPR 3'te 1206×2622 tampon ve overdraw, CPU kısmasıyla taklit edilemez.
  - Sayılar (`survivor.json` taban ve tavanları) Designer'ın kararı.
  - Mülakat orta K0 zaten bandın üstünde; düşman artışı dengeyi de değiştirir.
- **Sonraki adım:** Cenk `npm run game:phone` ile Mülakat'ı 17:00–17:30'a kadar oynasın. Akıcıysa Designer veriyle artırır (örneğin 16:30–17:30 tabanı 220 → 260), kapı ve bu araçla yeniden ölçülür.

## Açık kalanlar

- Gerçek iPhone ölçümü (`npm run game:phone`, Safari Web Inspector Timeline). WebKit'te Graphics yolu farklı davranabilir.
- Kalan büyük Graphics komut kaynağı ofis blokları (görüşteki 2–4 blok, her biri yaklaşık 4,7 bin komut). Bir sonraki adım blokları RenderTexture'a bir kez pişirmek olabilir. Bu bellek ister ve şimdilik gerekmiyor.
- Bench 1× penceresi kısmasızken vsync kaçırıyor (yukarıdaki not); ölçüm aracının kendi sınırı.
