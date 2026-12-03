---
title: Çekirdek döngü ve his revizyonu: 8 madde, fazlı plan
owner: producer
status: approved
updated: 2026-12-02
---

# Çekirdek döngü ve his revizyonu

Cenk (2026-12-02): "Sorunun kökünü çöz, 5N1K yap. Dengeli, öz ama kaliteli bir sistem; çok basit de olmasın, sıkıcı da. Saniye başı boss ölmesin, saniye başı terfi gelmesin." Sekiz madde: karaktere özel silah/güç, terfinin karakteri etkilemesi, silah efektleri, ulti göstergesi, terfi ekranı, etkili seçimler, Hades'ten ilham, PC/mobil premium düzen.

Toplantı katılımcıları: Bedo, İbrahim, Erhan, Hale, Pınar, Serkan, Hüseyin. Kaynaklar:
- `docs/design/balance-spec.md` (Bedo, ölçüm + hedef aralıklar)
- `docs/design/research/2026-12-02-core-loop-feel.md` (Hüseyin, Hades ve türdeki diğer oyunlar)
- `docs/qa/2026-12-02-dialog-bugs.md` (Serkan)

## 5N1K

- **Ne:** güç eğrisi + terfi temposu + boss, karakter kimliği, vuruş hissi, ulti, terfi ekranı, seçimler, PC/mobil düzen.
- **Neden:** oyun iki rejimde akıyor. Kartopu gibi büyüyen oyuncu 3 sn'de bir terfi alıyor ve boss'u saniyeler içinde eritiyor; büyüyemeyen oyuncu öğleden sonra boss yığınında ölüyor. Karakterler ve seçimler hissedilmiyor.
- **Kim:**
  - Bedo: denge ve sayılar.
  - İbrahim: kod.
  - Erhan: düzen ve ekranlar.
  - Hale: efekt ve sprite.
  - Pınar: metin.
  - Serkan: test.
  - Hüseyin: Ar-Ge.
- **Nerede:** GameScene, UIScene ve tek denge tablosu (`balance.json`).
- **Ne zaman:** aşağıdaki fazlar sırayla. Her fazın sonunda Cenk önizleme görür.
- **Nasıl:** önce ölç, hedef aralık koy, sayılar tek tabloda olsun, bot kapısı denge bozulmasını yakalasın.

## Kök nedenler

1. XP saatle kübik büyüyor (gem değeri × dalga × doğma sıklığı × 7 çarpan); terfi eşiği yalnız karesel. Sonuç: öğleden sonra 3–5 sn'de bir terfi.
2. Silah gücü çarpımsal katlanıyor: sv × 6 slot × evrim × pasif, gün sonunda başlangıcın 50–100 katı. Düşman canı yalnız ×5 artıyor, boss canı hiç artmıyor.
3. Hasarın %64–80'i tek bir boss'tan geliyor; kalabalık tehdit değil.
4. Karakterler yalnız başlangıç silahı ve ultiyle ayrışıyor; terfi havuzu herkeste aynı.
5. Silahların yarısının kendi görüntüsü yok, Tadil dalları arasında görsel fark yok, vuruşta kıvılcım yok.
6. HUD her cihazda aynı telefon düzeni; PC'de sadece büyütülüyor.
7. Seçimlerin etkisi küçük (±%5–15), görünmez ve yalnız o güne ait. Ayrıca 5 diyalog hatası var (hata düzeltmesi ayrı kolda sürüyor).

## Fazlar

| Faz | İçerik | Madde | Önizleme / onay |
| --- | --- | --- | --- |
| **A: Denge temeli** | `balance.json` taşıması (değerler aynı); 4 kol: terfi aralığı tabanı (≤ 18 sn), boss saat rampası, boss'lar üst üste binmez, kalabalık temas hasarı saatle artar; bot kapısı `balance:gate` | 1, 2 (kısmen) | telefon his testi (prototip dalı) |
| **B: Düzen sistemi** | `layout.ts`: telefon/iPad/masaüstü şablonları, spacing ve tip ölçeği, HUD ölçeği dünyadan ayrı, görüş alanı dengeli. PC'de ulti sol orta büyük, terfi kartları yan yana, tam ekran. Telefonda ulti sol altta kalır. | 8 | PC + telefon önce/sonra |
| **C: Ulti ve vuruş hissi** | Ulti hazır: üst şerit + alev + nabız + 20 sn hatırlatma + haptic. Vuruş üç katta (hafif parlama / ağır kıvılcım+sarsıntı / boss-ulti hit-stop). Havuzlu veri güdümlü vfx. Silüeti olmayan 5 silaha görsel kimlik. | 3, 4 | kare + kısa video |
| **D: Terfi ekranı + karakter kiti** | Nadirlik + departman rengi, sinerji (Ortak Proje), "şu an → sonra", uzun bas ayrıntı, toplu terfi ×n. Karakter kiti: imza silah + yakın silahlar, terfi kartlarının yarısı imza silahı değiştirir, her terfi persona stat'ına görünür basamak, slot 6 → 4. Kayıt göçü. | 1, 2, 5, 7 | önizleme (kritik) |
| **E: Etkili seçimler** | Seçim günün kuralını değiştirir (öfkeli boss: güçlü ama prim ×1,5), Murat dedikodusu boss zaafını açar, sonuç butonda ve HUD'da görünür, günde ≤ 2 seçim. İsteğe bağlı ilişki sayaçları ve kalıcı hediyeler. | 6, 7 | önizleme |
| **F: Efekt tamamlama** | Kalan silahların ve evrimlerin görsel kimliği, Tadil aksanları, evrim halkası | 3 | kare |

Paralel ve sürekli: diyalog hataları B1–B6 (canlıya çıkıyor); R18 dilim 2–3; R21 (bayrak kapalı).

Bağımlılıklar:
- A, D'den önce gelir (D'deki kart güçleri yeni eğriye göre ölçülür).
- B, C ve D'den önce gelir (ulti ve terfi ekranı iki kez yapılmasın).
- D, R18 bitmeden kit kısmına başlamaz.

## Yeni rol

Ekip görüşü: şimdilik gerekmiyor. VFX'i Hale çizer, İbrahim veri tablosuyla bağlar. Faz C'de efekt işi tıkanırsa "VFX/teknik sanatçı" rolü Cenk'e önerilir.

## Cenk kararları (2026-12-02)

- Faz sırası A → F onaylandı.
- Seçimler: o günün kuralı belirgin değişir + ilişki sayacı (Murat Bey / Müdürler / Bedo) eşiklerde kalıcı hediye açar.
- Karakter kiti: imza silah + yakın silahlar, slot 6 → 4, terfi kartlarının yarısı imza silahı değiştirir.
- Terfi temposu kökten çözülür: XP geliri güçle birlikte sınırsız büyümez (Faz A). "×n" toplu terfi yalnız güvenlik ağıdır, çözüm değildir.
- Açık: zayıf oyuncunun hedef kazanma bandı (şartname §9).
