---
title: Survivor modu — Mülakat Günü (VS çekirdeği, plaza dünyası)
owner: game-designer
status: approved
updated: 2026-12-25
---

# Survivor modu: Mülakat Günü

Kaynaklar: Research raporu `research/2026-12-17-survivor-meta.md` (aşağıda **[R §x]** ya da **[R Kn]**), Narrative taslağı
`docs/production/approvals/2026-12-17-survivor-intro.md` (onaysız; aşağıda **[N §x]**, satır kopyalanmadı, yalnız ad ve
etki türü), mevcut sistemler (`modes.json`, `card-pace.ts`, `balance.json`, `waves.ts`, `gate-door.ts`,
`boss-schedule.ts`, `boss-density.ts`, `meta.ts`, `upg.json`, `goals.json`, `grade.json`, `daily.ts`, ADR 0016).

Bu belge yalnız tasarımdır: kod ve JSON değişmedi, bot koşulmadı. **Taslak** yazan her sayı ölçülmemiştir; ölçüm planı §11.
Mekanik VS'den ve türdeşlerinden alınır. **VS'nin adı, karakteri, görseli, ölüm figürü ve sahne adları kullanılmaz** [R §6].

---

## 0. Bir sayfalık özet

**Vizyon:** VS deneyimi, iş hayatı ve plaza dünyasıyla; ton müzip + kara mizah + Türk sosyal medya mizahı.

**Çerçeve (Cenk'in fikri, öneri):** Survivor'da her run bir **mülakat günüdür**. Persona, kendi şirketindeki bir
**iç ilana** başvurur [N §0.7a]. Run 09:00'da başlar ve 18:00'de kaçınılmaz son boss **"Sizi Ararız"** gelir. Ne kadar iyi
oynarsan oyna sonuç aynı cümle; ölçülen şey ne kadar dayandığın. Çok aşırı bir build onu yenerse gizli son
**"Sizi aradık."** açılır. Hikâye modunda persona çalışandır, Survivor'da adaydır; iki mod birbirine karışmaz.

| Karar | Öneri (gerekçe) |
| --- | --- |
| Run süresi | **7,5 dk standart** (09:00–18:00, saat ×2; Cenk 2026-12-18, eskiden 10 dk / ×1,5). Mobil medyan 5–6 dk, en iyi çeyrek 8–9 dk; 15 dk varsayılan için uzun [R çıkarım 7, §4]. İki mekân 15 dk, bir relic 6 dk'lık hızlı mülakat açar (VS'de sahne süresi de değişir) |
| Saat ve boss | Survivor'da **saat boss için durmaz** (VS). Boss yenilmezse çekilmez, kovalar. Run süresi öngörülebilir kalır (§2.1) |
| Son | 18:00 **kaçınılmaz son** (§3a). 18:00'e ulaşmak "mülakat tamamlandı" sayılır, ödül ve açılım verir |
| Dalga | Saat senaryosu: her oyun saatinin sabit bir **imza grup olayı** var, nefes saatleri boss'a denk gelir [R K5]. Gruplar kapıdan çıkar (Cenk'in kuralı). İki yeni biçim: **süpürme** (düz geçen sürü) ve **kuşatma** (halka) |
| Build | 4 silah + **4 pasif** yuva, kademe 3. Evrim yalnız 12:00'den sonra **boss/elit zarfından** gelir (VS sandığı); zarf ek ekran açmaz (T39/T40 korunur) |
| Mekân | 8 mekân (kat = başvurulan departman). Seçim karakter ekranındaki kat düğmesinden yapılır (2026-12-25; eski plan: lobideki Kat Rehberi), mekânlar baştan açıktır; asansör yolculuğu gösterilmez. Her mekânda tek kural kırılması ve bir gizli öğe (sistem açar) |
| Kalıcılık | ₺ ölünce de kalır. **Teklif Paketi** (Yan Haklar): 10 kalem, VS tipi tırmanan fiyat, tek tuşla tam iade. Tavan küçük (hasar en çok +%25). İlk 20 başarımın her biri bir şey açar |
| Zorluk | **Aday Beyan Formu** (Şirket Politikaları): 10 kademe, birikimli, her biri bir öncekini bitirince açılır. ₺ çarpanı ×1,1 → ×2,0. Survivor'da Performans Notu'nun yerini alır |
| Özgün katman | Gündem olayları, persona laf sokmaları, Murat Bey ziyareti kalır. Boss sırasında bildirim yok (T20) |
| Mobil | Saat başı kontrol noktası: run yarıda bırakılır, aynı saatin başından devam edilir |

**Önerilen sıra:** (1) 10 dk (2026-12-18'den beri 7,5 dk) tek run + saat senaryosu + "Sizi Ararız" → (2) karne + ₺ + Teklif Paketi + ilk 20 başarım +
devam et → (3) ucuz 3 mekân + Kat Rehberi + mülakat kartı → (4) Aday Beyan Formu → (5) zarf/evrim/birleşim → (6) pahalı
mekânlar ve Vaka paylaşımı. Ayrıntı §11. Cenk'in kararları §12'de (2026-12-17).

---

## 1. Çekirdek formül ve eşleşme

Yalnız mekanik alınır. Ad, karakter, görsel ve metin bizim; metin Narrative'in.

| VS kavramı | Bizdeki karşılık | Durum |
| --- | --- | --- |
| Temas hasarı (can düşmanın dokunuşuyla gider) | Sıradan düşman temas hasarı (`enemy.touchT`); mermi atan azınlık (bot, boss mermileri `ebul`) | var |
| Otomatik silah | 13 temel silah (`wd.json`), persona kiti (`kits.json`) | var |
| Pasif | 11 pasif (`pd.json`), kademe 3 | var; **yuva tavanı yok → 4 olacak** |
| Evrim (silah tam + pasif + sandık) | `evoLv` 3 + eş pasif; bugün terfi kartında gelir | **değişecek:** 12:00 sonrası zarftan (§4) |
| Birleşim (Union) | yok | **eksik:** 3 tarif, Sunucu relic'iyle (§4.4) |
| Sandık 1/3/5 | Boss ödülü = ikramiye zarfı (ek seçim) | **değişecek:** "zarf kalınlığı" 1/3/5 otomatik kademe (§4.2) |
| Ulti | Persona ultisi (`ulti.json`) | var (VS'de yok, bizim artımız) |
| Altın → PowerUp | ₺ → Özlük Hakları (`upg.json`, fiyat base × 1,6^sv) | **değişecek:** Teklif Paketi, VS fiyat formülü + iade (§7.2) |
| Reroll / Skip / Banish | Yeniden Değerlendir / Atla / Kapsam Dışı | var; açılımı başarıma bağlanır |
| Arcana | yok | **sonra (P3):** "Kurumsal Değerler", Arşiv relic'i |
| Aşama (stage) | tek harita | **eksik:** 8 mekân (§5) |
| Ölüm figürü (süre sonu) | 18:00 "Sizi Ararız" | **eksik** (§3) |
| Curse / Hyper / Inverse | Lanet, Performans Notu, Sözleşme Tipi | **değişecek:** Aday Beyan Formu (§8), Ters Mülakat relic'i |
| Başarım (243) | Yıllık Hedefler (`goals.json`, 25) | **değişecek:** ilk 20 başarım (§7.3) |

---

## 2. Run

### 2.1 Süre ve saat

- **Standart: 7,5 gerçek dk** (Cenk 2026-12-18; eskiden 10 dk, `scale` 1,5), oyun saati 900 sn → saat hızı `scale` 2. 1 oyun saati = 50 gerçek sn.
- **Uzun mekân: 15 dk** (`scale` 1,0): Toplantı Katı ve Metrobüs. VS'de sahneler 15/20/30 dk [R §1.1]; uzun süre mekânın kimliği olur, varsayılan olmaz.
- **Hızlandırılmış Mülakat: 6 dk** (`scale` 2,5, XP +%25): Otopark relic'iyle açılır. VS Hurry'nin karşılığı [R §2.4]. **İlerlemeyi besler** (başarım ve kademe açar); 20MTD tuzağına düşmez [R §1.6].
- **Saat boss için durmaz.** Bugünkü kural (boss saati tutar, tavan 95 sn) Survivor'da kalkar; Hikâye'de kalır. Neden: 7,5 dk'lık run'ın süresi oyuncu için söz olmalı (metroda "10 dk'm var": 7,5 dk + Sizi Ararız + karne sığar). Yenilmeyen boss çekilmez (`boss.leave` Survivor'da kapalı), kovalamaya devam eder; ekran dışına çıkarsa ekran kenarına geri gelir (VS kuralı [R §2.1]).
- **Kenar durumu:** Kilitçioğlu (`m55`) saati durdurur; bu onun imzası, kalır ama Survivor'da **en çok 15 gerçek sn** (`m55Cap`; 10 dk sürümde 20, süreyle orantılı). Run en çok 7:45 sürer (18:00'e).
- **Kabul:** 18:00'e ulaşan run'ların gerçek süresi 450–510 sn (ölçüm medyanı 474–476, zayıf 476–505: az ulaşan satırda Pınar ağır basar, ultisi saati de yavaşlatır, Pınar run'ı ~500–515; bot, N=32, `m55` tavanı dahil; kapı `ivRt900`).

### 2.2 Dakika bazlı tırmanış (taslak, ölçülmedi)

VS'nin üç bölümü [R §2.4] bizim saatimize: **açılış 09–12** (evrim yok, öğrenme), **orta 12–15** (evrim açılır, ilk
duvar), **final 15–18** (tavana yakın, garanti olaylar). Eğri düz değil, testere dişi: nefes saatleri boss'a denk gelir.
Nefes boş ekran demek değil: grup olayı yok, canlı sayı `boss-density` tabanında kalır (Cenk: boss sonrası boşluk yok).

### 2.3 Saat senaryosu (dalga tablosu taslağı)

Satır = yarım oyun saati. "7,5 dk" (Cenk 2026-12-18; eskiden 10 dk) ve "15 dk" sütunları gerçek dakika (mm:ss). "En az" = görüşte ve yolda tutulacak
en az canlı düşman (VS "minimum"); doğuş aralığı bugünkü formülün yerine satırdan gelir. Tipler Açık Ofis içindir;
her mekân §5'te kendi tiplerini koyar, sayılar ve saatler aynı kalır.

| Saat | 7,5 dk | 15 dk | Ana tipler | En az | Aralık (sn) | İmza olay (sabit saat) | Boss / elit / zarf |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 09:00 | 0:00 | 0:00 | zombie | 12 | 1,0 | açılış seyreği (4 zombi görüşte, mevcut H3) | — |
| 09:30 | 0:25 | 0:50 | zombie, mail | 25 | 0,9 | grup ×1 (stream) | — |
| 10:00 | 0:50 | 1:40 | zombie, wa | 35 | 0,8 | **İ1 Süpürme:** 24 mail tek kapıdan düz çizgi | **Elit 1** (zarf 1) |
| 10:30 | 1:15 | 2:30 | yalaka, mail | 50 | 0,6 | grup ×2 (pack) | — |
| 11:00 | 1:40 | 3:20 | wa, yalaka | **15 (nefes)** | 1,0 | — | **Boss 1** (zarf 1/3) |
| 11:30 | 2:05 | 4:10 | zombie, cal | 70 | 0,5 | **İ2 Kuşatma:** 30 cal halka, 1 boşluk | — |
| 12:00 | 2:30 | 5:00 | wa, zombie, fikir | 100 | 0,4 | **İ3 Öğle akını:** 2 kapıdan stream ×40 | **Elit 2**; evrim kapısı açılır |
| 12:30 | 2:55 | 5:50 | dakika, yalaka | 120 | 0,35 | grup ×3 | — |
| 13:00 | 3:20 | 6:40 | dakika | **20 (nefes)** | 1,0 | — | **Boss 2** (zarf, evrim önceliği) |
| 13:30 | 3:45 | 7:30 | bot, mail, onay | 150 | 0,3 | **İ4 Süpürme:** 30 bot (mermi atan) tek yön | — |
| 14:00 | 4:10 | 8:20 | torpilli, kidemli | 150 | 0,3 | grup ×3 | **Elit 3** |
| 14:30 | 4:35 | 9:10 | bot, cal | **25 (nefes)** | 1,0 | — | **Boss 3** 14:45 |
| 15:00 | 5:00 | 10:00 | cal, fikir, onay | 180 | 0,2 | **İ5 Kuşatma:** 40 kidemli halka, 2 boşluk | — |
| 15:30 | 5:25 | 10:50 | hediye, yalaka, torpilli | 200 | 0,2 | **İ6 Çift süpürme:** karşılıklı iki kapı | — |
| 16:00 | 5:50 | 11:40 | kidemli, dakika | **30 (nefes)** | 1,0 | — | **Boss 4** 16:15 |
| 16:30 | 6:15 | 12:30 | karışık | 200 | 0,2 | grup ×3 | Elit 4 (yalnız 15 dk mekân) |
| 17:00 | 6:40 | 13:20 | hepsi | **220 (tavan)** | 0,16 | **İ7 Kuşatma + süpürme** (garanti) | — |
| 17:30 | 7:05 | 14:10 | hepsi | tavan | 0,16 | grup ×3 | **Mülakatçı boss** (mekânın, can +%25) |
| 18:00 | 7:30 | 15:00 | — | ekran temizlenir | — | — | **Sizi Ararız** (§3) |

- **Boss sırası:** 5 boss'un dördü 11:00–16:15 arası eşit, mekânın mülakatçısı 17:30'da (Narrative'in mülakatçı eşlemesi
  [N §0.2]: Yemekhane → Hayro Şef, Otopark → Kilitçioğlu, Sunucu → BEDO AI, Toplantı → İK, Çatı → CEO; Açık Ofis, Arşiv,
  Metrobüs → tohumdan). `boss-schedule.ts` bugünkü `evenBosses` yerine Survivor'da bu satırları okur; gündem kaydırması
  (`shiftBosses`) üstüne uygulanır, ±1 yarım saat sınırlı.
- **Zarf sıklığı:** 7,5 dk'da 3 elit + 5 boss = 8 zarf, ~56 sn'de bir (VS: 30 dk'da 17 sandık, ~106 sn'de bir [R §2.1]).
- **Elit** = yeni sprite değil: sıradan tipin ×1,6 büyütülmüş, renk halkalı, can ×12 sürümü; zarf düşürür.
- **Tavan:** dalga 220, toplam 260 (bugünkü `enemy.cap`/`enCap`). VS 300/500 [R §2.1]; yükseltmek ancak QA iPhone FPS ölçümüyle.
- **Rastgelelik:** imza olayların saati ve biçimi sabit (öğrenilir [R §2.2]); tipleri mekândan, kapısı tohumdan. İmza dışı gruplar bugünkü `perHour` mantığıyla.
- **Kabul (Engineer + bot):** (1) her imza olay tablo saatinde ±2 oyun sn'de başlar; (2) nefes satırında grup doğmaz;
  (3) aynı tohum + mekân iki kez aynı olay dizisini verir (alt tohum `streamRng(seed, 'hour:'+h)`); (4) 17:00 sonrası canlı
  sayı medyanı ≥ 180 (orta profil); (5) ölüm saati dağılımı: zayıf profil medyanı 12:00–14:30, orta 14:30–17:30, güçlü ≥ 17:00 (yeniden ayar 2026-12-18).
- **Kapı hedefleri (`npm run balance:gate`, `balance.json` `targets.survivor`; 2026-12-17, yeniden ayar 2026-12-18, Bedo):**
  Survivor satırları takvimsiz **"Mülakat <profil>"** (zayıf, orta, güçlü; bot `IV=1`) ve aynısı Yan Haklar tam dolu
  **"Mülakat <profil> +YH"**. Ölçüler: `ivRt900` (18:00'e gerçek sn, 450–510; 10 dk sürümde 600–620), `ivEvDev` (imza olay sapması ≤ 2 oyun sn),
  `ivBreath` (nefes satırında grup 0), `ivAlive17` (17:00 sonrası canlı, orta ≥ 180), `ivDeathMed` (ölüm saati medyanı),
  `ivReach` (18:00'e ulaşma), `evoRun` (run başına evrim, §4.3). KIRMIZI (`hard`): `ivRt900`, `ivEvDev`, `ivBreath`,
  `ivReach`; diğerleri UYARI.
  - **Telefon görünümü:** Mülakat satırları bot `PHONE=1` ile 402×874 DPR 3'te koşar (geniş kamera z3, oyuncunun gördüğü
    yoğunluk); `targets.survivor.phone` varsayılan, `phoneZoom` 3 dışı satır KIRMIZI. DPR 1 kıyası `GATE_PHONE=0`.
  - **Yan Haklar satırları (`targets.survivor.yh`):** bot `UP=max` kayda her Teklif Paketi kalemini en üst rütbede yazar
    (şema 12); etki oyunun kendi `offerRun` yolundan gelir, yani `offer.json` tavanı neyse o ölçülür (eski `GATE_XENV`
    benzetimi kalktı). Kapatmak: `GATE_YH=0`.
  - **Profil farkı (`targets.survivor.env`):** güçlü Mülakat'ta `K 0,75` (alınan hasar ×0,75). Neden: bu modda ölüm temas
    ve boss saldırısından gelir, öldürme hızından değil; bot güçlüsü (hasar ×3) ortadan ayrışmıyordu. Usta oyuncunun farkı
    telgraflı saldırıdan kaçmaktır. Gün satırlarının profili aynı.

| Bant (hızlı kapı, N=16) | zayıf | orta | güçlü |
| --- | --- | --- | --- |
| `ivReach` K0 (hard) | 0–0,25 | 0,12–0,6 | ≥ 0,3 |
| `ivReach` +YH (hard) | — | ≥ 0,55 | ≥ 0,6 |
| `ivDeathMed` K0 | 300–550 | 550–850 | 800–900 |
| `ivDeathMed` +YH | 400–750 | 750–900 | 800–900 |
| `evoRun` | 0–1,2 | 0,7–1,6 | 1,3–2,5 |

Bantlar 16 koşunun gürültüsüne göre (σ ≈ %10–12): K0 bantları yalnız sıkılaştı (zayıf tavanı 0,3 → 0,25, güçlü tabanı
0,25 → 0,3); her bandın gerekçesi `balance.json` `_` alanında.

**Zorluk tırmanışı (yeniden ayar 2026-12-18, Bedo).** A (nişan), dasher, G+D (evrim zarfı) ve Yan Haklar main'e girince
oyun yine kolaylaştı (telefon z3, K0: zayıf %25, orta %75, güçlü %88; Yan Haklar tam orta %100). **Hedef (Cenk; telefon z3,
Aday Beyan Formu K0):** Yan Haklar'sız zayıf %5–15, orta %20–30, güçlü %50–70; Yan Haklar tam orta %75–85; evrim/run orta
~1, güçlü ~2. Kollar yalnız Mülakat yolunda (`survivor.json diff` → `interview.ts ivDiff` → `GameScene.spawn`; zarf kuralı
`modes.json evoRules.zarf` `ivOnly`; Teklif Paketi `offerRun` yalnız Mülakat): Hikâye, Fazla Mesai ve mülakatsız
Survivor bayt bayt aynı.

| t (saat) | 0 (09) | 150 (10:30) | 300 (12:00) | 450 (13:30) | 600 (15:00) | 750 (16:30) | 900 (18) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| temas × | 1 | 1,2 | 1,8 | 2,6 | 3,4 | 4,2 | 5 |
| can × | 1 | 1,15 | ~1,6 | 2 | 3 | ~4,5 | 6 |
| hız × | 1 | ~1,04 | 1,08 | ~1,17 | 1,25 | ~1,35 | 1,45 |
| XP × | 1 | 1,05 | ~1,2 | 1,3 | 1,6 | ~1,85 | 2,1 |

Boss canı ×3 (önce ×2,5). Diziliş sıkılığı (2026-12-17) aynı.

**Temas tavanı (2026-12-18, Bedo; CEO: "0,05 sn'de 115 can bitmesi haksız ölüm").** Tavansız 17:30'da 39 temas
~2300 hasar/sn yapıyordu: tam can bir adımda bitiyordu. `survivor.json touchCap.hpPct` 0,6: saniyelik toplam temas
hasarı en çok azami canın %60'ı; zırh (`dtk`, Yan Haklar alınan hasar) tavandan sonra işler. Tamamen sarılan kahraman tam
candan en erken ~1,7 sn'de düşer; boss saldırısı ayrı. Kod: saf `interview.ts ivTouchCap` / `capTouch` (+ vitest),
`GameScene` temas adımı; Mülakat dışında `Infinity`, yani bugünkü davranış (bayt bayt aynı). Kabul: `interview.mjs`
18:00'e kadar canı adım sonunda doldurarak ölmeden simüle eder (önceki `dtk = 0` hilesi kalktı); vitest 39 temasla
tam candan ölümün ≥ 1/hpPct sn sürdüğünü denetler. Tavan kalabalıkta hasarı kestiği için temas katı artık sınırlı
kol: tavanla temas ×4,2 → ×5,6 ulaşmayı değiştirmedi; hpPct 0,5 / 0,6 / 0,65 farkı gürültü içinde.

**Kol seçimi (ölçümle, 20+ deneme, telefon z3):** iki hedef birbirine bağlı: orta K0 ile orta +YH arasında ~1,5σ fark
gerekir. **Can (öldürme sınavı) bu farkı daraltır:** Yan Haklar'ın +hasarı can katını yer, iki satır birlikte düşer
(deneme E: orta %50 / +YH %56). **Temas hasarı farkı açar:** Yan Haklar'ın canı, zırhı ve dirilmesi tam bu sınavı yumuşatır
(deneme R/T: orta %31–47 / +YH %75–78). Bu yüzden temas 10:00'dan erken kalkar, can ölçülü (×18 → ×6), hız geç saatte
×1,35 (kaçış payı daralır, ×2 değil: ×2'de bot temastan kaçamıyor, Yan Haklar da kurtaramıyordu). XP canla birlikte artar:
terfi temposu korunur (pick60 2, ekranlar arası ≥ 20 sn, `ivRt900` ~625).

Önce/sonra ve kesin tablo CEO raporunda (aynı tohum, telefon z3 ve DPR 1). Ölçüm (temas tavanı 0,6, iki tohum seti
× 32 koşu): K0 zayıf %0 / orta %38–41 / güçlü %63–69; +YH zayıf %28–31 / orta %78–81 / güçlü %84–97. Ölüm medyanı K0
zayıf 358–371, orta 633–718 (iki tepeli: 13:00–15:00 ölür ya da 18:00'i görür), güçlü 900.

**7,5 dk ölçümü (Bedo 2026-12-18, `scale` 2, `budget` N 15, `pay.time` 70; telefon z3, iki tohum seti 1 ve 101 × 32 koşu,
4 persona × 8; dif/satır/olay verisi aynı, hepsi oyun saatine bağlı):**

| Satır | 10 dk (main, tohum 1) | 7,5 dk tohum 1 | 7,5 dk tohum 101 | Hedef |
| --- | --- | --- | --- | --- |
| zayıf K0 | %6 | %6 | %3 | %5–15 |
| orta K0 | %47 | %47 | %28 | %30–45 |
| güçlü K0 | %66 | %59 | %59 | %50–70 |
| orta +YH | (%78–81, önceki ölçüm) | %81 | %72 | %75–88 |

Tempo (7,5 dk, bütün satırlar): pick60 en çok 2, ilk 60 sn ekran en çok 2, ekranlar arası en az 20,1 sn (medyan ~32),
ardışık ekran 0; run başına seçim zayıf 5–6, orta 12, güçlü 15, orta +YH 16–17 (10 dk: 6 / 13 / 17). 18:00'e gerçek
süre medyanı 474–476 sn. Ortalama orta %37,5, +YH %76,5: iki tohum seti birlikte hedefte; zayıf %3–6 alt kıyıda.
**Latte düzeltmesi (63f98a9) sonrası yeniden ölçüm (yalnız Pınar, tohum 1–16 ve 101–116, 32 koşu):** orta K0 %25 → %84,
güçlü %50 → %100, zayıf %13 → %19, orta +YH %75 → %94; evrim orta 0,44 → 1,91. Öteki üç persona değişmeden alınırsa
satırlar: orta %47–56, güçlü %72, zayıf %3–9, orta +YH %78–81. Pınar artık aykırı.

**Pınar ayarı (Bedo 2026-12-18):** hedefli atış kalır (Cenk); güç yalnız Mülakat'ta, `modes.json banRules.iv` içinde:
`dmg` latte/venti ×0,7 (hasar, `GameScene.hit`) ve `cd` latte/venti ×2,5 (atış aralığı, silah bekleme sayacı). Kural
`ivOnly`: Hikâye, Fazla Mesai, Vaka ve eğitimde çarpan 1 (sayı aynı). Hedef: orta K0 %35–55, güçlü ≤ %75, orta +YH ≤ %90.
Ölçüm (yalnız Pınar, telefon z3, tohum 1–16 ve 101–116, satır başı 32 koşu; gürültü payı ~±8 puan):

| Kol | orta K0 | güçlü K0 | orta +YH |
| --- | --- | --- | --- |
| yok (63f98a9 sonrası) | %84 | %100 | %94 |
| hasar ×0,75 / ×0,6 / ×0,5 | %72 / %72 / %66 | %94 / %91 / %88 | %100 / %94 / %88 |
| aralık ×1,6 / ×2 / ×2,5 / ×3 | %75 / %63 / %56 / %47 | %88 / %75 / %81 / %78 | %94 / %88 / %78 / %81 |
| ulti yavaşlatma 0,25 → 0,6 | %88 | %100 | %91 |
| **hasar ×0,7 + aralık ×2,5 (seçilen)** | **%53** | **%72** | **%75** |

Bulgu: Latte'nin değeri hasardan çok güvenilir isabetin kalabalığı dağıtması; hasar tek başına doymuş (×0,5'te bile
%66). Ulti yavaşlatması etkisiz (ölçüm sınırında), kol olarak alınmadı. Evrim orta 1,25, güçlü 1,56 (hedef ~1 / ~2).

**Usta güçlü bot (`SKILL=1`, QA 375611c) ile yeniden ölçüm:** güçlü satırı artık evrim farkında kart seçiyor.

| Satır (usta bot) | Ayarsız (main) | Ayarlı | Öteki personalar (tohum 1, 8'er) |
| --- | --- | --- | --- |
| Pınar güçlü K0 (32 koşu) | %100, evrim 2,75 | %91, evrim 2,22 | İbrahim %88, Serkan %88, Mahmut %75 |
| Pınar güçlü +YH (32 koşu) | | %97 | |
| 4 persona güçlü K0 (tohum 1, 32 koşu) | | %84, evrim 1,81 | |

Güçlü bandı %50–70 kalır (Cenk'in hedefi; ölçüm aracı değişti diye hedef kaymaz). Usta botla güçlü satırı bandın
üstünde (%84; Pınar %91, akranlarıyla aynı yerde, aykırı değil). Güçlüyü banda çekmek ayrı iş.

**Zarf seyreltme + Legacy (Bedo 2026-12-18, Cenk onaylı):** `evoRules.zarf.evoP` elit 0,5 (12:00 sonrası elit zarfı
yarı olasılıkla evrim verir, vermezse bugünkü ödül; boss zarfı hep verir; zar zarfın kendi akışından, yalnız Mülakat) ve
`banRules.iv dmg` legacy/monolit ×0,85. Bir kart az (`budget.N` 14) denendi, etkisiz (kart/run ~0,5 azaldı, satırlar
gürültü içinde), alınmadı. Ölçüm: telefon z3, 4 persona × 8, tohum 1 / 101, satır başı 32 koşu; usta bot = `SKILL=1`.

| Satır | Hedef | Önce (N 15) | Sonra (elit 0,5 + Legacy ×0,85) | elit 0,3 | elit 0,3 + boss 0,5 |
| --- | --- | --- | --- | --- | --- |
| zayıf K0 | %5–15 | %6 / %0 | %9 / %0 | %9 / %0 | %6 / %0 |
| orta K0 | %30–45 | %53 / %38 | **%41 / %34** | %41 / %34 | %47 / %28 |
| güçlü K0 | %50–70 | %69 / %63 | %78 / %63 | %75 / %59 | %72 / %63 |
| güçlü K0, usta bot | %50–70 | %84 / %94 | %84 / %84 | %84 / %84 | %78 / %78 |
| orta +YH | %75–88 | %78 / %75 | %75 / %78 | %75 / %78 | %72 / %66 |
| evrim orta / usta güçlü | ~1 / ≥ 1,3 | 1,0 / 1,8–2,2 | 0,7 / 1,6–1,9 | 0,7 / 1,6–1,8 | 0,5 / 1,0–1,5 |
| prim orta K0 18:00 | ~₺100 | ₺98–99 | ₺97–100 | ₺97–98 | ₺97–100 |
| pick60Max / scrGapMin | ≤ 3 / ≥ 20 | 2 / 20,1 | 2 / 20,1 | 2 / 20,1 | 2 / 20,1 |
| orta K0 Pınar / Mahmut / İbrahim / Serkan (16'şar) | yakın | %56 / %13 / %63 / %50 | %44 / %6 / %50 / %50 | aynı | %44 / %13 / %44 / %50 |

Bulgu: elit olasılığı 0,5 ile 0,3 arasında fark yok; usta bot evrimi boss zarfından alıyor. Boss zarfını kısmak usta
güçlüyü yalnız %78'e indiriyor, +YH'yi bandın altına ve evrimi 1,3'ün altına itiyor: alınmadı. Usta botla güçlü bandın
üstünde, ayrı soru. **Mahmut notu:** orta K0'da %6–13, öteki üç persona %44–50; İbrahim'in tersine aşağı aykırı
(ayarlanmadı, ayrı iş).

**Faks/Telgraf (Bedo 2026-12-18, Cenk "Evet, güçlendir"):** `banRules.iv` faks ve telgraf hasar ×1,8, atış aralığı
×0,7 (yalnız Mülakat). Orta K0 eski bot, tohum 1 / 101, persona başına 16 koşu:

| Faks (hasar / aralık) | Mahmut orta K0 | 4 persona orta K0 | Pınar / İbrahim / Serkan |
| --- | --- | --- | --- |
| yok (A) | %6 | %41 / %34 | %44 / %50 / %50 |
| ×1,8 / ×0,7 (alındı) | %31 (tohum 1–301, 32 koşu: %34) | %38 / %50 | %44 / %50 / %50 |
| ×1,9 / ×0,68 | %56 (32 koşu: %59) | %56 / %44 | aynı |
| ×2,0 / ×0,65 | %63 | %56 / %47 | aynı |

Mahmut ×1,8 ile ×1,9 arasında %34'ten %59'a sıçrıyor (deterministik bot, tek değişiklik tüm koşuyu kaydırıyor;
16 koşuda gürültü ± ~12 puan). ×1,8 orta toplamı bandın içinde tutuyor; Mahmut hedefin (%35–55) alt kıyısında.
16:00 sonrası düşman güçlenmesi (can ×8–14, hız 1,6–2,1, temas ×7–8 kademeleri) denendi, alınmadı: usta güçlüyü
%84'ten en çok %75'e indirdi, orta +YH'yi %63–69'a düşürdü (usta kayıpları 16:00'dan önce).
Temas tavanı: 17:30 kalabalığında (63 düşman temas menzilinde) tam candan ölüm 2,3 sn (hedef ≥ ~1,5).

**Lodos konisi (Bedo 2026-12-18, Cenk koni onaylı):** Mülakat'ta Lodos/Poyraz baktığı yöndeki konide en yakına
eser (`aims.skill`); koni açısı `wd.json coneDeg` yalnız koni modunda okunur, Hikâye ve FM aynı. Koni Erhan'ı
zayıflattı (konisiz orta %56); telafi açıyla: 90° → 130°. Kart açıklaması mod başına: `banRules.iv.desc`
(onaylı satır, approvals/2026-12-18-lodos-desc.md). Erhan, eski bot, 16 koşu:

| Kademe | orta K0 tohum 1/101 | orta K0 tohum 1–301 (32) | güçlü K0 1/101 |
| --- | --- | --- | --- |
| 90° (bugün) | %31 | %25 | %50 |
| 90° + hasar ×1,25 | %19 | – | %56 |
| 90° + hasar ×1,25 + aralık ×0,85 | %19 | – | %63 |
| **130° (alındı)** | **%44** | %28 | %56 |
| 130° + hasar ×1,2 | %25 | – | %63 |
| 130° + aralık ×0,85 | %25 | %28 | %56 |
| 150° | %31 | %25 | %75 |
| 180° | %38 | – | %88 |

Hasar ve sıklık orta Erhan'ı artırmadı (hedefe değmiyor; isabet sorunu). 130° tohum 1/101'de hedefte, 201/301
tohumlarında zayıf (%13; 90°'de %19): Erhan bandın alt kıyısında, telefon denemesi bekler.

**Açık sorular:** (1) **Orta %38–41, hedef %20–35'in üst kıyısında; zayıf %0, hedef %5–15'in altında.** Aynı eğri
ikisini birlikte tutmuyor: bot zayıfı (alınan ×2, hasar ×0,8) 12:00 civarı düşüyor, orta iki tepeli. Daha sert eğri orta
+YH'yi %66–72'ye indiriyor. Seçenek: orta hedefini %30–40'a çekmek ya da zayıf bot profilini insan yeni oyuncusuna göre
ölçmek (Playtest kaydı, T23). (2) **Persona farkı büyük:** orta K0'da Demirbaş İbrahim %55–63, Hallederiz Serkan %25–63, Ice Latte Pınar ve EYT Mahmut
%13–37. Silah sayıları ortak (`wd.json`, Hikâye'yi de değiştirir); Survivor'a özel persona çarpanı ayrı iş. (3) Bot
güçlüsü evrimde ~1,3 (hedef ~2): kart seçimi ortayla aynı, fark yalnız hasar ve zırh; akıllı kart seçimi bot işi.
(4) Zayıf %0: hedef %5–15 altında; zayıf bot (alınan ×2, hasar ×0,8) insan yeni oyuncusundan zayıf olabilir, Yan Haklar
tamda %19.

**Zayıf oyuncu telafisi denemesi (Bedo 2026-12-18, yalnız Mülakat; karar: veri kapalı).** Kod hazır, `loot.json`
`rules.iv.low` yokken oyun bayt bayt aynı: can oranı `hp` altındayken kırılabilirin simit ağırlığı × `simit`, sıradan
düşman `foe` ihtimalle oyuncunun ayağına simit bırakır (aynı zar, RNG sayısı aynı); `until` saat, `max` run başı tavan,
`lv` {a, b, behind}: seviye ≤ a + b × saat − behind (terfi eğrisinin gerisinde). Ölçüm: `balance:gate` Mülakat satırları,
telefon z3, N=8 × 4 = 32 koşu, tohum 1 / 101 (K0, Yan Haklar yok):

| `low` | zayıf | orta | güçlü | zayıf simit/run |
| --- | --- | --- | --- | --- |
| yok (main b2640ff) | %0 / %0 | %41 / %44 | %84 / %63 | – |
| hp 0,35, simit ×3, foe 0,02 | %3 / %0 | – | – | – |
| hp 0,5, foe 0,1 | %25 / %3 | – | – | – |
| hp 0,5, foe 0,08 | %13 / – | **%78** / – | %94 / – | – |
| hp 0,4, foe 0,1, until 14:00, max 3 | %0 / %3 | %44 / %47 | %84 / %69 | 0,95 |
| hp 0,5, foe 0,1, lv {3; 1,5; 2} | %19 / %6 | **%59 / %50** | %91 / %66 | 2,3 |
| hp 0,5, foe 0,1, max 6, lv {3; 1,5; 3} | %3 / %3 | **%53 / %47** | %88 / %63 | – |

Bulgu: bot zayıfı (alınan ×2) 18:00'e ancak run'da 6–12 telafi simidiyle ulaşıyor; bu büyüklükteki telafi orta profilin
can verdiği run'larını da kurtarıyor (orta +8–37 puan). Kırılabilir yolu bota hiç ulaşmıyor: zayıf bot run'da ~1 kırılabilir
kırıyor, baskı altında yerdekine gitmiyor. Can, saat, run tavanı ve seviye-gerisi süzgeçleri ayrımı yeterince sağlamadı:
orta %30–45 bandında kalan her ayar zayıfı %0–3'te bırakıyor. Zayıfın telafisi bugün meta katmanda (Yan Haklar tam zayıf
%28–59): Cenk'in "öle öle güçlen" ilkesiyle tutarlı. Seçenekler (CEO): (a) zayıf K0 hedefini Yan Haklar'sız %0–5 kabul et,
telafi Yan Haklar'da; (b) orta bandını %30–55'e aç ve `low` hp 0,5 / foe 0,1 / lv behind 2 aç (zayıf %6–19); (c) insan yeni
oyuncu kaydıyla (T23) zayıf bot profilini yeniden ölç.

### 2.3b S1 düşman ilerlemesi (Bedo 2026-12-18; işlev VS, kaplama OF!İŞ)

Kaynak: `research/2026-12-18-vs-function-map.md` §4. Ölçek 1 VS dk ≈ 15 gerçek sn ≈ 18 oyun dk. Yalnız Mülakat
(`survivor.json rows/events`); Hikâye/FM aynı. Yeni tip yok: mevcut sprite ve davranışlar yeniden kullanıldı.

| Saat (VS dk) | Yeni tip | Davranış | Olay (VS işlevi) | Veri |
| --- | --- | --- | --- | --- |
| 09:00 (0) | Plaza Zombisi `zombie` | yavaş kovalar | – | aynı |
| 09:30–09:40 (2) | Reply-All `mail` | hızlı | **garanti sürü**: süpürme mail ×20 | yeni `i0` 09:40 |
| 10:00 (3) | Departman Grubu `wa` | orta | süpürme mail ×36, elit | aynı |
| 10:30 (5) | Yalaka `yalaka` | hızlı, zayıf | **halka dipte**: en az 50 → 30, yalaka halkası ×40 | `i2` 11:30 → 10:30 |
| 11:00 (6) | – | nefes | Boss 1 | aynı |
| 11:30 (8–9) | Toplantı Daveti `cal` | yavaş, kalın | **sürü dakikası**: en az 70 → 90, halka yok | `i2` taşındı |
| 12:00 (10) | Fikir Hırsızı `fikir` + atılan `dasher` | hızlı / atılma | akın wa ×40, elit + evrim kapısı | aynı |
| 12:30 (11) | "Bir Dakikan Var mı?" `dakika` | dayanıklı | **tek tip sel**: yalnız dakika, en az 120 → 130 | `rows` |
| 13:00 (12) | – | nefes | Boss 2 | aynı |
| 13:30 (15) | Otomasyon Botu `bot`, Onay Zinciri `onay` | hızlı / orta | **halka**: onay ×44 (süpürme yerine) | `i4` |
| 14:00 (16–17) | Torpilli, **Kıdemli** `kidemli` | tank girer | süpürme mail ×52, elit | aynı |
| 14:30–14:45 (18) | – | nefes | Boss 3 | aynı |
| 15:00 (20) | – | karışık | **sürü**: süpürme fikir ×60 (halka yerine) | `i5` |
| 15:30 (21–22) | Hediye Parası `hediye` | kaçar | çift süpürme yalaka ×96 | aynı |
| 16:00–16:15 (24) | – | nefes | Boss 4 | aynı |
| 16:30 (25) | – | **tank/duvar karışımı** (kidemli, torpilli, onay) | **duvar halkası**: kıdemli ×40, 2 boşluk | `i10`, satır tipleri |
| 17:00 (27) | – | hızlı karışım (bot, dakika, mail) | **garanti sürü** + halka (i7a/b) | satır tipleri |
| 17:30 (29) | – | ağır karışım (kidemli, torpilli, fikir, cal) | Mülakatçı | satır tipleri |
| 18:00 (30) | – | – | Sizi Ararız | aynı |

Ölçüm (`balance:gate` Mülakat satırları, telefon z3, N=8 × 4 = 32 koşu, K0):

| Satır | Bant | Önce (main da75da7, tohum 1) | Sonra tohum 1 | Sonra tohum 101 |
| --- | --- | --- | --- | --- |
| zayıf | – | %0 | %3 | %0 |
| orta | %30–45 | %41 | **%34** | %31 |
| güçlü (eski bot) | %50–70 | %84 | %78 | %75 |
| orta +YH | %75–88 | %78 | %84 | %84 |
| orta K5 / güçlü K10 (bilgi) | %25–40 / %30–50 (a) | %31 / %56 | %31 / %59 | %38 / %47 |
| pick60Max / scrGapMin | ≤ 3 / ≥ 20 sn | 2 / 20,1 | 2 / 20,1 | 2 / 20,1 |
| 18:00 taban prim (orta, medyan) | ≈ ₺100 (dayanma dahil) | ₺82 | ₺80 | – |

Ara deneme (10:30 dip 20, halka ×32, 12:30 sel 150): orta %47, güçlü %84 (fazla kolay: sel ve dip XP verdi); dip 30,
halka ×40, sel 130 ile bant içi. Güçlü (eski bot) değişiklikten önce de bandın üstündeydi; bu iş onu aşağı çekti ama
banda sokmadı (bkz. §8 K10 kararı, bot ölçüsü).

Engineer'a (yeni davranış, veriyle yapılamayan): (1) **sabit duvar**: VS dk 21–24 duvarı gibi görüş dışında kurulup
hareket etmeyen, süre dolunca kaybolan formasyon (`form: wall`); bugün kıdemli halkası (hız 8) yaklaşığı. `kseg` uygun
değil (`seg` bayrağı boss izinin parçası, canlı sayımına girmez). (2) Olay tipi için tanıtım bandı denetimi: olay tipi
satırda ilk göründüğü saatten önce gelmemeli (bugün elle sağlandı; birim test önerisi).

### 2.4 Grup ve formasyon (mevcut kapı sistemine bağlı)

Cenk'in kuralı korunur: gruplar dağınık değil, belli yerlerden gelir. Bugünkü `pack/spread/stream` biçimleri ve
`gate-door.ts` kapı seçimi aynen; iki biçim eklenir [R §2.3: eksik parçalar imza an ve halka].

| Biçim | Davranış | Doğuş | Dikey telefon düzeltmesi |
| --- | --- | --- | --- |
| **Süpürme** (`sweep`) | Oyuncuya yönelmez; doğduğu kapıdan karşı tarafa düz çizgide geçer, ekrandan çıkınca silinir (VS "Fixed Direction") | Tek kapı, sıra hâlinde, 2 sıra × ⌈n/2⌉ (2026-12-18: 3 → 2 sıra, sıra eni gün boyu büyür, bkz. §2.3 zorluk) | Yön **uzun eksende** seçilir (dikeyde yukarıdan aşağı ya da tersi): dar yatay görüşte yandan gelen sürü 4,4 karakter boyunda geçip gider, okunmaz [R §2.8] |
| **Kuşatma** (`ring`) | Görüş dışında halka kurar, içe doğru yavaş (hız 8) yürür, yarıçap kısa kenarın %45'ine inince durur; geri itmeye dirençli. 20 sn sonra dağılır | Halka üyeleri ekran dışında doğar (ekranda belirme kuralı bozulmaz); 1,5 sn önce yerde kesik çizgili halka işareti | Halka çapı **kısa kenara** göre; boşluk en az 56 birim (3,5 karakter; 2026-12-18: 80 → 56); boşluk oyuncunun hareket yönünde açılır |

- **Uyarı zamanı:** rozet doğuş anında değil, grup **görünür olmadan 1,2 sn önce** yanar. Neden: telefonda yandan gelen
  düşman ekran dışında ~13 sn, üstten gelen ~3 sn yürüyor [R §2.8]; doğuşta yanan rozet yandan gelişte 12 sn erken söner.
- **Kabul:** süpürme üyelerinin %95'i doğuştan sonraki 20 sn içinde silinir; kuşatmada boşluk genişliği ≥ 56 birim; dikey
  telefon düzeninde süpürme yönü %100 dikey; uyarı rozeti ile ilk üyenin görüşe girişi arası 1,0–1,5 sn.

---

## 3. 18:00 son boss

### 3.1 Seçenekler

| | (a) Kaçınılmaz son | (b) Yenilebilir final |
| --- | --- | --- |
| Örnek | VS'nin süre sonu figürü [R §3] | Brotato, HoT, HoloCure, Hades [R §3] |
| His | "Mesaiyi çıkardım" töreni; ölüm kayıp sayılmaz | "Kazandım"; merdiveni besler |
| Doruk anı | Aşırı build'le yenmek türün en çok konuşulan anı [R §3] | Her galibiyet küçük doruk |
| Risk | Haksızlık hissi | Bizde zaten 5 yenilebilir boss var; finalin ayrı bir kimliği olmaz |
| Mülakat çerçevesi | Tam oturuyor: sonuç hep "Sizi ararız" | Çerçeveyle çelişir |

**Öneri: (a).** Gerekçe: (1) çerçevenin ironisi bu [N §0.1]; (2) 18:00'e ulaşmak zaten "mülakat tamamlandı" sayılıp ödül
ve açılım verir, yani haksızlık hissi ödülle dengelenir; (3) yenilebilir finali 17:30 mülakatçı boss'u taşır, ikisi birden
olur; (4) gizli yenme, tekrar oynatmanın uzun vadeli hedefi olur.

**"Bir dakikan var mı?" ile kıyas:** mekanik aynı. "Bir dakikan var mı?" mesai çerçevesine uyar ve ucuzdur (mevcut `dakika`
sprite'ı büyütülür). "Sizi Ararız" mülakat çerçevesine uyar, yeni bir sprite ister (Artist, M; insan yüzü ya da gerçek
kişi çağrışımı yok [N §0.3]). Çerçeve mülakat olursa "Sizi Ararız", mesai kalırsa "Bir dakikan var mı?" (§12 karar 1).

### 3.2 "Sizi Ararız" saniye saniye (taslak sayılar)

`T` = 18:00'den sonraki gerçek sn. Oyuncu hızı `v` (persona `spd`, 50–66).

| T | Olay |
| --- | --- |
| 0,0 | Saat 18:00'de durur, HUD saati "18:00" yanıp söner. Run **tamamlandı** olarak işaretlenir (ödül kesinleşir; buradan sonra ölüm kayıp değil) |
| 0,0–0,6 | Ekran temizliği: sıradan düşmanlar ve canlı boss'lar sahadan çekilir (sönerek), puan bırakmaz; yerdeki puan ve eşyalar mıknatısla oyuncuya gelir |
| 0,6–1,8 | Kısa giriş kartı (≤ 1,2 sn, VS kartının kısa sürümü, `vsShort`); dünya donar. Terfi ekranı bu sırada açılmaz; bekleyen kart kalırsa 18:00 sonrası açılmaz, karnede "Değerlendirilmeyen terfi" diye sayılır |
| 1,8 | 1. Sizi Ararız oyuncunun **hareket yönünün tersinden**, doğuş halkasında doğar. Zemin halkası, ekran dışı ok + mesafe (boss kuralı) |
| 1,8–11,8 | Hız `0,9 v` → her 10 sn +`0,1 v`; tavan `1,6 v` (~70 sn'de). İlk 10 sn kaçılabilir, sonra yakalar |
| her 20 sn | +1 Sizi Ararız (VS dakikada bir; run'ımız 1/3 uzunlukta). En çok 6 |
| temas | Anında son: kalkan, Hüseyin'in koruması, kaçınma ve hasar azaltma işlemez. **Kıdem Tazminatı (dirilme) işler:** 1 kez, %50 can, 3 sn dokunulmazlık, Sizi Ararız 2 sn geri itilir |
| son | 0,4 sn slow-mo → ekran kararır → **Mülakat Değerlendirme Formu** (karne, §9.5) |

- **Can:** `H = 10 × (o run'daki CEO (gm) can tavanı) × (oyuncu sv / 15)`. Vuruş başına hasar tavanı canının %0,5'i (patlamayla tek atış yok). Hedef: orta profil 60 sn'de canının < %5'ini indirir; güçlü profil < %15; "aşırı build" (4 evrim + birleşim + Teklif Paketi tam, K0) en erken 90 sn'de yener. **Taslak**, bot `FINALE=1` ile ölçülür.
- **Dayanma primi:** 18:00 sonrası her 10 sn +%2 ₺ (en çok +%20). Ölüm yine kaçınılmaz ama beceri ödüllenir; Vaka skorunun parçası (§9.8).
- **Gizli son "Sizi aradık." koşulu:** bir Sizi Ararız'ı devirmek (herhangi mekân, herhangi kademe). Ödül: gizli son kartı [N §0.3, metin taslakta] + başarım 20 (§7.3). Murat'lı varyant (Murat telefon eder) **yalnız Hikâye bitmişse** (`story.done` dolu) gösterilir (Cenk kararı 2026-12-17); yoksa nötr varyant.
- **Kenar durumları:** (1) 18:00'de oyuncu terfi ekranındaysa ekran kapanır, seçim yapılmamış sayılır; (2) `m55` saati durdurmuşsa 18:00 kilit bitince gelir; (3) ulti 18:00 sonrası çalışır (yavaşlatma Sizi Ararız'a %50 etkili); (4) Fazla Mesai'ye geçiş ("Kal") Survivor'da yok. Cenk 2026-12-20: Survivor'da FM yok, 18:00 → Sizi Ararız (`modes.json` survivor `stay: "none"`).
- **Kabul:** temizlik 0,6 sn'de biter, sahada 0 sıradan düşman; ikinci Sizi Ararız 20±0,5 sn'de; temas = son (dirilme hariç); 18:00'e ulaşan run ölse de `stageClear` kaydedilir.

---

## 4. Build

### 4.1 Yuva ve kademe

| | VS | Bugün | Öneri (Survivor) | Gerekçe |
| --- | --- | --- | --- | --- |
| Silah yuvası | 6 | 4 (`maxWeapons`) | **4** | Kit kuralı (imza + yakın) ve okunurluk; telefonda 6 silah efekti ekranı boğar |
| Pasif yuvası | 6 | tavan yok | **4** | Evrim için pasif seçimi anlam kazanır ("hangisini alayım") |
| Kademe | 8 | 3 (`maxLv`, Cenk onaylı T30g) | **3** | 7,5 dk'da yeterli; kademe sayısı değil evrim anı derinlik verir [R §2.5] |
| Toplam seviye | 12 × 8 | — | 8 × 3 = 24 | |

**Seçim bütçesi (hesap, T39 tabanından):** ilk 60 sn ≤ 3 seçim, sonra ekranlar arası en az `20 + 2 × (sv − 3)` sn (tavan 50).
450 sn'de en çok ~15 terfi ekranı (7,5 dk; 10 dk sürümde 600 sn / ~18); ekran başına ek seçim ≤ 2 (`extra.max`). Ölçüm (7,5 dk, telefon z3):
orta run medyanı 12 seçim, 18:00'e ulaşan orta ~16 sv, güçlü 15, Yan Haklar tam orta 16; ekranlar arası medyan ~33 sn. Build dolunca kalan 1–1,5 dk tavana karşı sınavdır (VS'nin "son 5–10 dk yeni gücün
için bol hedef" dersi [R §1.1]). 15 dk mekânda dolu build ~4 dk sürer: dolu build'de kart = ₺ +5 / can %20 / puan.

- `xp.budget` (`survivor.json budget`): `T` 450, `N` 15 (7,5 dk, Bedo 2026-12-18; 10 dk sürümde `T` 600, `N` 16). `N` 13
  (süreyle orantılı) denendi: güçlü evrim 1,38 → 0,72, orta 13 → 11 seçim; `N` 15 güçlü evrimi 1,06'ya, seçimi 15'e geri
  getirdi, T39/T40 aynı (pick60 2, ekran arası ≥ 20,1 sn). 15 dk için `T` 900, `N` 20 (taslak).
- **T39/T40 aynen:** ilk 60 sn ≤ 3 seçim, iki ekran arası ≥ 20 sn, ardışık ekran yok, boss girişi sakin payı 5 sn. Zarf
  ekran açmaz; sonraki terfi ekranında görünür. `balance:gate` satırları `pick60Max`, `scrGapMin`, `scrBurst`,
  `scrBossIntro` Survivor'da da kırmızı kapıdır.

### 4.2 Zarf (sandık karşılığı)

- Boss ve elit **zarf** düşürür. Zarf ek ekran açmaz; sonraki terfi ekranının üstünde "ZARF" şeridi olarak açılır ve içindeki
  kademeler **otomatik** uygulanır (VS sandığı seçim istemez). Ekranın kendi seçimi (terfi) ayrıca yapılır.
- Kalınlık (taslak): boss 1 öğe %60 / 3 öğe %30 / 5 öğe %10; elit 1 öğe %85 / 3 öğe %15. Yemekhane relic'i 3 ve 5'in payını ×1,5 yapar.
- Öğe sırası: (1) uygun evrim (12:00 sonrası), (2) eldeki silahın kademesi, (3) eldeki pasifin kademesi, (4) ₺ +10.
- **Kabul:** zarf asla ayrı ekran açmaz (`scrBurst` yeşil); 12:00 öncesi zarfta evrim 0; evrime uygun çift varken 12:00 sonrası zarfların ≥ %90'ı evrimi verir.

### 4.3 Evrim

- Şart: silah kademe 3 + eş pasif elde + **12:00 sonrası zarf** (VS: 10:00 sonrası boss sandığı; 12:00 bizim run'ın 1/3'ü).
  Bugünkü terfi kartından evrim Survivor'da kapanır (`evoOwnW` ağırlığı kalır: eş pasifli silahın kartı sık gelir).
- **Gizli tarif:** El Kitabı'nda evrim satırı keşfedilene kadar "?" silueti (`evoSeen` var). Açık Ofis relic'i bütün tarifleri ipucu olarak açar (VS Grimoire [R §2.6]).
- **Hedef (CEO 2026-12-18):** orta profil run başına ~1 evrim, güçlü ~2 (kapı `evoRun` UYARI bandı: zayıf 0–1,2, orta
  0,7–1,6, güçlü 1,3–2,5). **Ayar (Bedo 2026-12-18, `modes.json evoRules.zarf`):** `ownW` 0,7 → 1 (sahip olunan silahın
  kademe kartı cezası kalktı), `evoOwnW` 1 → 3 (eş pasifli silah kartı sık gelir), 3'lü zarf elit 0,08 → 0,15, boss
  0,15 → 0,5. Ölçüm (telefon z3, K0, iki tohum seti × 32): zayıf 0,03–0,09, orta 0,88–1,03, güçlü 1,09–1,41; Yan Haklar
  tam orta 1,38–1,56, güçlü 1,31–1,66 (önce 0,13 / 0,75 / 1,44). Zayıf ~0: 12:00 öncesi ölür, zarf 12:00'dan önce evrim
  vermez (kural). Güçlü ~2'nin altında: bot kart seçimi profilden bağımsız (§2.3 açık soru 3).
- **7,5 dk (2026-12-18):** run başına evrim orta 0,69–0,97 (18:00'e ulaşan 1,8–2,0), güçlü 1,03–1,06 (ulaşan 1,53),
  orta +YH 1,13–1,31, zayıf 0,03–0,16 (10 dk main tohum 1: orta 0,81, güçlü 1,38). `N` 13'te güçlü 0,72'ye düşüyordu,
  `N` 15 kısmen geri getirdi. Kural aynı: zarf yalnız 12:00 sonrası elit/boss.

### 4.4 Birleşim evrimi (yeni, P2)

İki tam kademe silah + şart → tek yeni silah, bir yuva boşalır (VS Union [R §1.1]). Havuza yalnız Sunucu Odası relic'iyle girer.

| Tarif (çalışma adı) | Girdi | Şart | Etki türü |
| --- | --- | --- | --- |
| B1 "Resmî yazı" | Faks Makinesi + Kaşe Damgası | ikisi kademe 3 | ışın + damga patlaması |
| B2 "Sunum" | Excel Makrosu + ~~Sunum Lazeri~~ → Legacy Kod (aday, §4.5) | ikisi kademe 3 + Geniş Monitör | ekranı tarayan ışın |
| B3 "Network" | Kartvizit + Kariyer Postu | ikisi kademe 3 + Profesyonel Ağ | geri dönen, zincirleyen kart |

Ad ve açıklama Narrative'in; kod ve sprite Engineer/Artist (L). **Kabul:** birleşimde yuva sayısı 1 azalır; birleşim yalnız zarftan gelir.

**B2 notu (2026-12-18):** Sunum Lazeri Mülakat'ta yok (§4.5), B2 lazerle yazılamaz. Aday girdi Excel Makrosu + Legacy Kod
(ikisi dijital; ışın teması korunur). P2'de uygulanırken ölçülür; ad Narrative'in.

### 4.5 Mod yasak listesi (Cenk 2026-12-18: Mülakat'ta Sunum Lazeri yok)

Veri `modes.json banRules` + her modda `ban` (`none` | `iv`), saf `systems/mode-ban.ts`; `if survivor` dalı yok. `iv`
profili `ivOnly`: yalnız Mülakat Günü run'ı. Hikâye, Fazla Mesai, Vaka, eğitim ve takvimli Survivor (`?iv=0`, kapı gün
satırları) bayt bayt aynı.

| Kural | Mülakat'ta |
| --- | --- |
| `w: ["lazer"]` | Sunum Lazeri ve evrimi PROJEKSİYON (evos.json `to`, wd.json `base`) terfi kartında, zarfta (3'lü dahil), karne ipucunda, El Kitabı "Kurum İçi Tarifler"inde yok; "Evrimler" hedefi yasak evrimi saymaz |
| `swap: { lazer: excel }` | Lodos Erhan'ın kit yakın listesi `[lazer, atas]` → `[excel, atas]` (ikisi dijital, tek hedefe odaklı, Erhan'ın yasağında değil). Hiçbir persona lazerle başlamaz; başlasa da aynı swap |
| kit `yasak` | Mahmut ve Timur'un `yasak: [lazer]` satırı Mülakat'ta etkisiz (zaten yasak), veri değişmedi |

Başarımlar lazere bağlı değil (`evos` sayacı: 1 / 5, 16 evrim kalıyor). **Kabul:** `mode-ban.test.ts` (yasak listesine
bağlı: 500 tohum terfi kartı, zarf, karne ipucu, tarif satırı, El Kitabı, hedef sayısı, kit; kontrol: yasaksız kadroda
lazer çıkar).

### 4.6 Loot paketi: kırılabilir katmanı (Cenk onaylı, 2026-12-18, yalnız Mülakat)

Veri `loot.json rules.iv` + `modes.json evoRules.zarf.lira`; `if survivor` yok, kural `ivOnly`. Hikâye / Fazla Mesai
kısa kapıda bayt bayt aynı.

| Kural | Değer | Not |
| --- | --- | --- |
| Kırılabilir düşüşü (`drops`) | ₺ 45 · büyük gem 15 · simit 15 · Ortak Klasör 5 · Tümünü Sil 4 · Sistem Bakımda 4 | ~%68 ₺/puan, ~%17 simit, ~%15 güçlü eşya |
| Güçlü eşya saati (`strong`, `strongAfter`) | 11:00 | öncesi tabloda yok, zar kalanlarla (₺/gem/simit) |
| Sıradan düşman (`foeDrops: false`) | yalnız XP gem | çay/simit/zarf-eşya bırakmaz; zar yine çekilir (ana RNG akışı aynı) |
| Kırılabilir ₺ (`lira`) | ₺2, prime düz (`bonusPay`) | gem gibi mıknatısla gelir; karede gram altın çizimi ×1,5 |
| Büyük gem (`gemXp`) | 12 × saat XP katı | altın büyük gem, ×1,25 ölçek + nabız halkası (`halo`) |
| İlk 3 dk garantisi (`guarantee`) | 100 gerçek sn, 64 birim | o ana dek hiç kırılmadıysa ve ekranda sağlamı yoksa oyuncunun baktığı yöne tek seferlik kırılabilir (RNG yok) |
| Zarf ₺ (`evoRules.zarf.lira`) | tekli ₺3 · 3'lü ₺9 | prime düz |
| Dolu build (`lira.full`) | +1 seçim → ₺4 (can < %50 ise simit) | dolu = hazır evrim yok + terfi havuzu ve persona kartları bitti (`progression.ts upgradesLeft`) |

- **Başarım a21** "20 Eşya Kır" (stat `broke`, toplam, rozet `esya`). Sayaç kayda ilk kırılışta yazılır (şema 12 aynı,
  göç çıktısı değişmez). Düz metin; espri adı taslakları onay kuyruğunda (`approvals/2026-12-18-loot-achievement.md`).
- **Ölçüm:** §7.1 "Loot paketi" satırı.
- **Kabul (Engineer/QA):** `loot.test.ts` "loot paketi" (oranlar, 11:00 öncesi güçlü eşya 0, `foeDrops`, garanti yeri
  deterministik ve duvar dışı), `evo-zarf.test.ts` (zarf ₺, dolu build), `achievements.test.ts` a21; kısa kapı gün
  satırları main ile koşu koşu aynı.

---

## 5. Mekânlar

Her run bir mekânda. Kat = başvurulan departman [N §0.1]. Fark üç kaldıraçtan gelir [R §2.6]: **hareket ekseni**, **tek kural
kırılması**, **sistem açan gizli öğe**. Cenk'in "gerçekçi, tekrarsız ofis mimarisi" isteği aynen sürer: her mekân
`floor-plan.ts planBlock(bi, bj, seed)` ile kurulur, mekân yalnız bölge ağırlıklarını, şablon setini ve kuralı değiştirir.
Duvar kuralı (her odada iki kapı, düşman duvardan geçer) her mekânda geçerli.

| Mekân · kat | Konsept (tek satır) | Düşman karışımı | Kural kırılması | Gizli öğe → açtığı | Açılma | Maliyet |
| --- | --- | --- | --- | --- | --- | --- |
| **Açık Ofis** · 24 | Kartal Yuvası'nın kendisi, temel harita | zombie, mail, wa, yalaka, dakika | yok (temel) | Kayıp Yaka Kartı → evrim tarifleri görünür | başta açık | 0 (var) |
| **Yemekhane** · −1 | Tepsi koridorları, öğle akını | wa, zombie, hediye, hamam, sinek | 12:00–13:00 dört yemek kuyruğu; sonuncuyu deviren simit/çay alır | Altın Kepçe → zarf kalınlığı ×1,5 | Başarım 2 | S (`kitchen` bölgesi var) |
| **Toplantı Katı** · 22 | Cam salonlar, her kapıdan davet | cal, dakika, fikir, yalaka, onay | Salon kapıları 60 sn'de bir 10 sn kapanır (2 sn uyarı); içeride kalana çay/simit | Rezervasyon Kartı → Kapsam Dışı Yan Hakkı | Başarım 5 | M (`meeting` var; kapı mekaniği yeni) |
| **Sunucu Odası** · 23 | Soğuk koridor, raf sıraları; dikey eksen | bot, mail, fikir, kene | Dikey akış (doğuşun %80'i üst ve alttan) + günde dört yeniden başlatma: 3 sn donma, sonra hız | Root Yetkisi → birleşim evrimleri | Başarım 7 | M (`server` var; dikey şablon yeni) |
| **Otopark** · −3 | Beton sütunlar, şeritler, far ışığı | torpilli, kidemli, zombie, salyangoz | Karanlık: oyuncu çevresinde ışık halkası (Fazla Mesai karanlığı yeniden) | Vale Fişi → Hızlandırılmış Mülakat (6 dk) | Başarım 9 | L (yeni karo, sütun) |
| **Arşiv Bodrumu** · −2 | Raf labirenti, ıslak imzalı dosyalar | onay, kidemli, salyangoz, sahmeran, fitne | Günde dört ıslak imza istemi: uzak bir raf dibindeki dosyayı 30 sn içinde alana yarım terfilik puan + çay/simit | Sıfır Numaralı Dosya → Kurumsal Değerler (P3) | Başarım 12 | L |
| **Çatı** · teras | Teknik çatı: mola alanı, klima üniteleri, güneş paneli, jeneratör, anten | dakika, yalaka, sinek, fitne | Mola kotası ve klima kavgası (aşağıda) | Anten Şifresi → Ters Mülakat düğmesi | Başarım 15 | L |
| **Metrobüs** · hat | Dar uzun araç, duraklarda dalga biner; ofise hiç varılmaz | zombie, wa, mail, sinek | Yatay koridor (VS yatay kütüphane); her 45 sn "durak" dalgası iki kapıdan; **15 dk** | (gizli mekân; öğe yok) | Başarım 16, Kat Rehberi'nde "?" | M (commute varlıkları) |

**Otopark kuralı (oyunda, 2026-12-25; veri `survivor.json venues.otopark`: `dark`, `mix`, `start`).** Karanlık: ışık halkası
kahramanda (70 birime kadar tam aydınlık, 190'da tam karanlık), örtü 09:00'da 0,18 → 18:00'de 0,34 (ilk deneme 0,42 kenarda
koyu takımlı düşmanı bastırıyordu); Fazla Mesai karanlığı üstüne çıkar, buraya iner; yüksek kontrastta yarısı. Karışım: 11:30'a
kadar satırlar Açık Ofis'in; sonra torpilli, kidemli, zombie, 15:00'ten itibaren salyangoz (tavanı 1); sayı, saat, tavan, imza olay
ve boss sırası aynı. Ölçüm (orta profil K0, telefon z3, 4 persona × 8 × tohum 1 ve 101 = 64 koşu): 18:00'e ulaşma **Otopark %48,
Açık Ofis %47** (tohum 1: 44/44, tohum 101: 53/50); persona (16'da) Pınar 12/12, Mahmut 6/4, İbrahim 5/6, Serkan 8/8. Karar:
can/hasar çarpanı gerekmedi, ayar turu yok. Yan etki: kalın tipler yüzünden devrilen medyanı 1557 (Açık Ofis 2001). Performans
(Mac, ~240 düşman, telefon boyu): örtülü ve örtüsüz kare süresi aynı (~15 ms), Açık Ofis'in altında; iPhone ölçümü açık.

**Yemekhane kuralı (veride, 2026-12-25; `survivor.json venues.yemekhane`: `rush`, `mix`, `start`; mekân kapalı).** Akın: 12:00'de
bant, 12:10, 12:20, 12:40 ve 12:50'de birer yemek kuyruğu (2 sıra × 10, zombie ve hediye) sahayı düz geçer; yön ve yan her
seferinde değişir, ilki tohumdan (ayrı akış). Oyuncunun 40–100 birim yanından geçer, eşyaya takılmaz, uyarısı süpürmeninki.
En sonda yeşil ince halkalı tek kişi (elit değil): devrilince sırayla simit, çay; run başına en çok 4. Tavan 220 aynı: uzaktaki
sıradan düşmanlar yer açar, yetmezse kuyruk önden kısalır. Genel ×1,5 doğuş ve ×2 düşüş kaldırıldı: saha o saatte zaten
tavanda, fark yoktu (canlı 162 → 166). Karışım: 11:30'a kadar Açık Ofis; sonra zombie ve wa ağırlıkta, hediye, hamam (tavanı
4), sinek sürüsü arada. Ölçüm (Otopark'la aynı profil, mekânın kendi haritası, 64 koşu): 18:00'e ulaşma **%52** (tohum 1: 47,
101: 56); persona (16'da) Pınar 15, Mahmut 5, İbrahim 3, Serkan 10. Ayar turu yok. Son kişi 245 kuyruğun 89'unda devrildi (%36;
Pınar 45/64, Mahmut 4/61): menzili kısa persona yiyeceğe zor ulaşıyor.

**Sunucu Odası kuralı (veride, 2026-12-25; `survivor.json venues.sunucu`: `flow`, `restart`, `mix`, `start`; mekân kapalı).**
Dikey akış: sıradan doğuş ve grup kapısı açısının %80'i görüşün üst ve alt kenarına düşer (boss, elit, hediye ve imza olaylar her
yönden). Yeniden başlatma: 10:20, 12:40, 14:20 ve 16:45'te boss hariç herkes 3 sn donar (temas yok, ışığı kısılır), açılınca kısa
süre hızlanır; saatler imza olay, elit, boss ve bantlardan en az 5 dk uzak. Karışım: 11:30'a kadar Açık Ofis; sonra önce mail,
sonra bot, fikir, 14:00'ten itibaren kene. "Mermi atan payı" düştü (Survivor'da yalnız temas). Ölçüm, tur 0 (hız ×1,2, 8 sn;
Otopark'la aynı profil, mekânın kendi haritası, 64 koşu): 18:00'e ulaşma **%61** (tohum 1: 50, 101: 72), hedefin üstünde; persona
(16'da) Pınar 15, Mahmut 4, İbrahim 7, Serkan 13. Ayar turu 1 (oyunda): hız ×1,3, 10 sn → **%53** (tohum 1: 15/32,
101: 19/32; Pınar 14, Mahmut 5, İbrahim 4, Serkan 11). Denenip alınmadı: öğleden sonra cal ve zombie ağırlıklı karışım, %56.

**Arşiv Bodrumu kuralı (veride, 2026-12-25; `survivor.json venues.arsiv`: `fetch`, `mix`, `start`; mekân kapalı).** Islak
imza istemi 10:15, 12:10, 14:08, 16:45'te: bant, sonra oyuncudan 220–340 birim uzakta (yürüyüş yolu en çok 520) bir raf
dibinde tek dosya. Yeşil halka kalan süreyle kısalır; ekran dışındayken boss okunun aynı rozetiyle mesafe + kalan süre.
30 sn içinde alana o seviyenin terfi eşiğinin yarısı (hız tavanı da aynı payla öne gelir: ödül yutulmaz, sonraki terfi en
çok yarım aralık erken) ve sırayla çay, simit; alınmazsa söner, ceza yok. Boss sahadaysa istem gelmez; 30 sn içine boss
saati düşmez. Aralıkta uygun raf yoksa (duraklarınki ~%14) dosya dolabı, evrak arabası ya da masa dibi. Karışım: 11:30'a
kadar Açık Ofis; sonra onay, 12:00'den fitne (tavan 2), 12:30'dan kidemli, 14:00'ten salyangoz (tavan 1); sahmeran satırda yok, yalnız İK
boss'unun çağrısı. Karanlık yok. Zorluk ölçülmedi (hedef orta 18:00 %35–55).

**Toplantı Katı kuralı (veride, 2026-12-25; `survivor.json venues.toplanti`: `doors`, `treat`, `mix`, `start`; mekân kapalı).**
Kapılar: 09:20'den başlayıp 60 gerçek sn'de bir (09:20, 10:32, 11:44, 14:08, 15:20, 16:32, 17:44; 12:56 yok, ortasına 13:00
boss'u düşüyor) 2 sn uyarı (eşikte ortaya
yürüyen turuncu kanatlar, kısa ses), sonra bütün salon kapıları 10 sn kapalı (buzlu, kırmızı): oyuncu, düşman, mermi, alan
etkisi ve temas geçmez. Eşikte kalan yakın tarafa itilir (en çok 0,2 sn). Boss sahadaysa kapanma atlanır; kapalıyken boss
gelirse kapılar hemen açılır. Bant yalnız günün ilk kapanışında (en yakın banda ~6 sn). İkram: kapılar
kapandığında salonda olana masanın uzak ucuna sırayla çay, simit; run başına en çok 3. Karışım: 11:30'a kadar Açık Ofis; sonra
önce cal, 12:00'den dakika, 12:30'dan yalaka, 13:30'dan onay, 14:00'ten fikir. Zorluk ölçülmedi (hedef orta 18:00 %35–55).

18:00'e ulaşan orta oyuncunun primi (`ivPay`, koşu kaydından; 64'er koşu, medyan):

| Mekân | 18:00 primi | Açık Ofis'e fark | o run'ların devirmesi | bütün run'lar |
| --- | --- | --- | --- | --- |
| Açık Ofis | ₺113,5 | – | 3618 | ₺76 |
| Otopark | ₺108 | −%5 | 2938 | ₺77 |
| Yemekhane | ₺113 | 0 | 4234 | ₺96 |

**Çatı kuralları (Cenk 2026-12-17: "Kalsın, dikkatli"):** kenara itme ya da düşürme mekaniği yok; çatıda ölüm ve kaybetme
animasyonu standart olanla aynı; çatının kenarı hiç görünmez, zemin sonsuz terastır (korkuluk, boşluk, şehir çizilmez);
mizah sistemden gelir. Mekanik: **mola alanı** run başına 3 kez 5 sn güvenli bölge (mola kotası); **klima üniteleri** iki
bölge kurar: sıcak bölgede düşman hızı +%15, soğuk bölgede oyuncu hızı −%10, 40 sn'de bir yer değiştirir. Rüzgâr ya da itme yok.

**Çatı kuralı (veride, 2026-12-25; `survivor.json venues.cati`: `rest`, `clima`, `mix`, `start`; mekân
kapalı).** Mola: oyuncu ahşap deck'in üstündeyken (lobinin hemen altındaki blokta her tohumda var) 90 birim içinde
sıradan düşman varsa kendiliğinden başlar, 5 gerçek sn. İçeridekiler en yakın boş kenara yumuşakça itilir (70 birim/sn),
yenisi giremez, deck'teki oyuncuya temas (hasar, dondurma, yapışma) işlemez; silahlar çalışır. Oyuncu deck'ten çıkarsa
koruma durur, süre akar. Run başına 3 hak, bir molanın bitişinden sonrakine en az 60 gerçek sn. Boss sahadayken başlamaz,
sürerken boss gelirse biter. Kenarda süreyle kısalan ince ışık; başlarken kalan hak uçar (`2/3`), bant yalnız günün ilk molasında. Klima: her klima
kümesinin önünde bir leke (yarım en 56 birim, görünen kenarı); tür tohumdan, 40 gerçek sn'de bir hepsi yer değiştirir (1,6 sn'de sönüp
dolar, etki de aynı eğriyle). Sıcakta sıradan düşman ×1,15; soğukta oyuncu ×0,9, sıradan düşman ×0,8: soğuğa düşman çekmek
kazandırır. Boss etkilenmez, 18:00 finalinde leke yok. Karışım: 11:30'a kadar Açık Ofis; sonra yalaka, 12:00'den dakika,
14:00'ten fitne (tavan 2), 14:30'dan sinek sürüsü; onay, fikir, kidemli birer satırda. Zorluk ölçülmedi (hedef orta 18:00
%35–55).

**Metrobüs kuralı (veride, 2026-12-25; `survivor.json venues.metrobus`: `stop`, `mix`, `start`; mekân kapalı).** Durak:
09:48'den başlayıp ~45 gerçek sn'de bir (günde 10; dolu ana düşen en yakın boş dakikaya kayar), kapısı oyuncuya 160–520
birim uzaktaki en yakın 2 araç 2 sn uyarır (eşikte dolan ışık, kapıda rozet, kısa kapı sesi), sonra kapıları 5 sn sonuna
kadar açılır. İnenler ek düşman değil: o 5 sn'de doğan herkes ekran kenarı yerine araçtan çıkar; sayı 16'ya varmazsa ekran
dışındaki en uzak sıradan düşmanlar araca alınır. Toplam doğuş, anı ve tipi kuralsız koşuyla aynı, tavan 220 aynı. Oyuncunun
içinde durduğu araç seçilmez; uygun araç yoksa doğuş her zamanki gibi. Boss sahadaysa atlanır, gelirse biter. Bant yalnız
günün ilk durağında. Karışım: 11:30'a kadar Açık Ofis; sonra zombie ve wa, 12:30'dan mail, 14:30'dan sinek sürüsü; onay,
fikir, kidemli birer satırda; atıcı yok. Zorluk ölçülmedi (hedef orta 18:00 %35–55).

**Düzen eskizleri** (3×3 blok, blok 320 birim; `L` lobi/giriş bloğu, `·` açık alan, `#` duvar/raf/sütun, `=` cam):

```
Açık Ofis        Toplantı Katı    Sunucu Odası     Otopark
[open][meet][open] [=m=][=m=][=m=] [#|#][#|#][#|#] [· # · # ·]
[kit ][ L  ][open] [=m=][ L ][=m=] [#|#][ L ][#|#] [· # L # ·]
[open][serv][open] [=m=][=m=][=m=] [#|#][#|#][#|#] [· # · # ·]
 bölge ağırlığı     cam oda %70     dikey raf sırası  sütun ızgarası
 bugünkü gibi       iki kapı/oda    yatay geçiş dar   80 birim aralık

Arşiv            Çatı              Metrobüs          Yemekhane
[#·#·#][#·#][#·#] [·  klima  ·  ]   [=================] [tepsi|tepsi|tepsi]
[#·#·#][ L ][#·#] [panel  L  mola]  [kapı  L   kapı   ]  [masa ][ L ][masa]
[#·#·#][#·#][#·#] [·  anten  jen ]  [=================] [mutfak][kasa][masa]
 raf labirenti     sonsuz teras      y ekseni 3 blok    kuyruk koridorları
```

- **Kabul (her mekân):** `walls.test` her odadan iki çıkış; Metrobüs ve Sunucu'da oyuncunun yürünebilir genişliği ≥ 3 karakter (120 birim); Çatı'da kenar hiç görünmez (sonsuz teras); aynı tohum aynı kat planı.
- **Üretim:** önce Açık Ofis + Yemekhane + Toplantı + Sunucu (bölgeler var, S–M). Otopark, Arşiv, Çatı Artist işi (L). Metrobüs commute varlıklarıyla M.

---

## 6. Prolog ve giriş

Hikâye prologu (05:40 → metrobüs → plaza) Survivor'da **yok**. Tür girişi "seç → oyna", 2–3 dokunuş [R §2.7].

- **Akış:** Ana menü → Survivor → lobi ekranı (Kat Rehberi + persona) → **mülakat kartı** → oyun. İkinci run'da "Tekrar başvur"
  karneden doğrudan karta gider (1 dokunuş).
- **Mülakat kartı:** `POZİSYON · KAT · MÜLAKATÇI` + mülakatçının tek sorusu + köşede `İÇ İLAN` damgası [N §0.2, §0.7]; metin
  approvals taslağında. Süre ilk görüşte 2 sn, sonra 1,2 sn; dokununca geçer; Ayarlar'da "Girişi atla". Sahne arkada yüklü
  ve donuk, kart kalkınca dünya ilk kareden akar. Yedek: Kat Kartı [N §1 A].
- `modes.json` Survivor: `cuts.morning/evening/mid` → `false`; yerine `intro: "interview"`.
- **Kabul:** menüden oyuna en çok 3 dokunuş; kart ≤ 2,5 sn; ikinci aynı mekân girişinde ≤ 1,2 sn; kart açıkken saat ve dünya donuk.

---

### 6.1 "Aday" etiketi (Cenk, 2026-12-17: "Evet, yalnız Survivor")

Yalnız Survivor arayüzünde görünen metin değişir; Hikâye, Fazla Mesai ve genel menüde "Persona"/"Personel Dosyası" kalır.
Kod ve veri kimlikleri (persona/hero anahtarları, kayıt, testler) değişmez; metin mode'a göre seçilir.

| Yer | Survivor'da |
| --- | --- |
| Seçim ekranı başlığı | Aday Dosyası |
| Persona kartı | ADAY: <persona adı> + köşede İÇ İLAN damgası |
| Karne başlığı | Aday Değerlendirme Formu |
| Murat Bey açıkken | ADAY: Murat Bey (bilinçli ironi) |

**Kabul:** Survivor seçiliyken üç yerde yeni etiket; Hikâye ve Fazla Mesai'de bugünkü metin birebir (headless test).

## 7. Kalıcı ilerleme ve açılımlar

### 7.1 ₺

- ₺ ölünce de kalır (bugünkü kural). Karne ödemesi: `payout` aynı formül, Survivor `pay` yeniden kalibre: **hedef orta profil, K0, 18:00 ≈ ₺100**; 13:00'te ölen ≈ ₺40. Dayanma primi + kademe çarpanı + ilk bitiş primi üstüne. **Ölçüm (2026-12-18, Bedo):** zorluk + temas tavanı sonrası `pay.time` 64 → 68; K0 orta 18:00'e ulaşan run medyanı ₺100–102 (iki tohum seti × 32, dayanma dahil, Hisse yok), güçlü ₺103–104, tüm orta run'lar medyan ₺65–71.
  **7,5 dk (2026-12-18):** süre kısalınca öldürme ~%25 düştü (orta 18:00'e 4068 → 3000–3400), prim ₺97,5'e indi;
  `pay.time` 68 → 70: K0 orta 18:00 medyanı ₺99–100, güçlü ₺96–99, orta +YH ₺99,5–102 (Hisse yok, dayanma dahil).
  **Loot paketi (2026-12-18, §4.6):** kırılabilir ₺ + zarf ₺ prime düz eklenir; ilk denemede zarf ₺ 3/9/4 ile 18:00
  medyanı ₺135–139'a çıktı (₺'nin çoğu zarftan: bot run başına ~10 zarf açıyor). Zarf ₺ 1/4/3'e indi, `pay.k` 1 → 0,86:
  K0 orta 18:00 medyanı ₺103 (s1 ₺104, s101 ₺100,5), güçlü ₺100, orta +YH ₺100; run içi ₺ medyanı orta 4,5, güçlü 10,
  +YH 12,5. Ölçüm: 4 persona × tohum 1/101 × 8, telefon, eski bot (64 run/satır).

  | Satır (64 run) | main 9f6f5f7 | loot paketi | bant |
  | --- | --- | --- | --- |
  | zayıf K0 | %3 | %0 | %5–15 (main'de de dışında) |
  | orta K0 | %44 | %42 | %30–45 |
  | güçlü K0 (eski bot) | %81 | %73 | %50–70 (main'de de dışında) |
  | orta +YH | %84 | %84 | %75–88 |

  Tempo değişmedi: pick60Max 2, scrGapMin 20,1 sn, seçim/run orta 14, güçlü 16, +YH 17; evrim/run orta 0,81, güçlü 1,25.

### 7.2 Teklif Paketi (Yan Haklar)

**Fiyat formülü** (VS [R §1.1] uyarlaması): `fiyat(kalem, r) = taban × r + ücret(N)`, `ücret(N) = ⌊10 × 1,08^N⌋`,
`N` = toplam alınan rütbe. Ücret 0'da 10, 10'da 21, 20'de 46, 38'de 186.

| Kalem (ad [N §0.5]) | id | Etki / rütbe | Rütbe | Taban | Rütbe fiyatları (ücret hariç) |
| --- | --- | --- | --- | --- | --- |
| Sağlık Sigortası | `sigorta` | azami can +%10 | 5 | 40 | 40/80/120/160/200 |
| Esnek Çalışma | `yol` | hız +%3 | 3 | 60 | 60/120/180 |
| Yemek Kartı | `yemek` | toplama alanı +%10 | 3 | 40 | 40/80/120 |
| Kıdem Tazminatı | `rapor` | dirilme 1 (%50 can) | 1 | 400 | 400 |
| Performans Primi | `prim` | hasar +%8 | 5 | 70 | 70…350 |
| Ergonomik Sandalye | `kidem` | alınan hasar −%3 | 3 | 80 | 80/160/240 |
| Esenlik Programı | `esenlik` (yeni) | sn'de +0,1 can | 3 | 60 | 60/120/180 |
| Sınırsız Kahve | `kahve` (yeni) | ulti dolumu +%8 | 3 | 80 | 80/160/240 |
| Eğitim Bütçesi | `egitim` (yeni) | puan +%4 (T39 tabanı aynı) | 3 | 100 | 100/200/300 |
| Hisse Opsiyonu | `hisse` (yeni) | ₺ +%10 | 3 | 100 | 100/200/300 |
| Yeniden Değerlendir / Kapsam Dışı / Atla | `reroll`/`kapsam`/`atla` | bugünkü | 3/3/1 | 80/100/60 | başarımla açılır |

- **Toplam (39 rütbe, ucuzdan pahalıya alınırsa):** 1. rütbe ₺50, 10. rütbede birikimli ₺789, 20'de ₺2.258, hepsi ₺8.679.
  Ortalama run ~₺90 ile ~95 run (~16 saat). İlk rütbe ilk run'dan sonra alınır. **Taslak**; hedef: ilk 10 rütbe ≤ 12 run.
- **Tavan (yükseltildi 2026-12-18, Bedo; CEO yetkisi "orta Yan Haklar tamda %75'in altında kalırsa +%40 hasar / +%50
  can"):** en çok hasar **+%40** (Performans Primi rütbe +%5 → +%8), can **+%50** (Sağlık Sigortası +%6 → +%10), hız
  +%9, alınan −%9, 1 dirilme (aynı). Neden: yeni Mülakat zorluğunda eski tavanla Yan Haklar tam orta %72–75 (sınırda),
  yenisiyle %78–88 (hedef %75–85; bot `UP=max`, telefon z3). Önceki tavan VS Might +%25 düzeyiydi [R çıkarım 2]; bizim
  zorluk eğrisi geç saatte VS'den dik (temas ×4,2), kalıcı güç de ona göre. Aday Beyan Formu K3 ve K10 bunu dengeler.
- **İade:** tek düğme, **ücretsiz, tam, sınırsız** (HoloCure/VS [R §1.6]). **Aç/kapa:** tam rütbedeki kalem kapatılabilir.
- **upg.json ile örtüşme (karar):** tek dükkân, tek kayıt (`up`); Teklif Paketi bu dükkânın Survivor adıdır, id'ler korunur
  [N §3 notu]. Etkisi değişen kalemler: `yemek` (yenileme → toplama alanı; yenileme `esenlik`'e taşınır), `sigorta` (+10 düz
  → +%6), `prim`/`kidem` oranları. Emekliye ayrılan: `premium` (toplama, `yemek`'le aynı), `esnek` (kaçınma). `zimmet`
  başarım ödülü olarak kalır.
- **Göç gerekir:** yeni şema adımı (ADR 0016 kuralı: sona göç + yeni değişmez fixture). Adım: eski fiyatla (`base × 1,6^sv`)
  harcanan ₺ hesaplanır, **hepsi iade edilir**, rütbeler sıfırlanır, bir kez "Teklif paketi güncellendi" bandı (metin
  Narrative). Neden tam iade: fiyat formülü ve etkiler birlikte değişiyor; tek tek eşlemek hataya açık, iade zaten bir
  özellik. **Kabul:** fixture `v<şema>-upg-refund.json`: gold sonrası = gold öncesi + eski harcama; `up` boş.

### 7.3 İlk 21 başarım

Bugünkü Yıllık Hedefler (`goals.json`, `cat` + `unlock`) sistemi kullanılır; yeni kategoriler `stage`, `policy`, `relic`.
Angarya yok, her biri bir şey açar [R K4]. Başta açık: Pınar, Serkan, Açık Ofis.

| # | Koşul | Açtığı |
| --- | --- | --- |
| 1 | İlk run'ı bitir (ölüm ya da 18:00) | Demirbaş İbrahim |
| 2 | 12:00'yi gör | Yemekhane |
| 3 | İlk boss'u devir | EYT Mahmut |
| 4 | İlk evrim | Yeniden Değerlendir (Teklif Paketi) |
| 5 | İlk kez 18:00'e ulaş | Aday Beyan Formu K1 + Toplantı Katı |
| 6 | Tek run'da 1.000 etkisiz | Neyse Hale |
| 7 | Yemekhane'de 18:00 | Sunucu Odası |
| 8 | 3 farklı persona ile 18:00 | Kurumsal Hüseyin |
| 9 | Toplantı Katı'nda 18:00 | Otopark |
| 10 | Kademe 3'ü bitir | Lodos Erhan |
| 11 | Bir boss'u hasar almadan devir | Ajan Mehmet |
| 12 | Otopark'ta 18:00 | Arşiv Bodrumu |
| 13 | 18:00 sonrası 30 sn dayan | Sensei Timur |
| 14 | 5 farklı evrim keşfet | Atla (Teklif Paketi) |
| 15 | Arşiv'de 18:00 | Çatı |
| 16 | Kademe 5'i bitir | Metrobüs + Don Juan Nuri (ya da köprü: tek mülakatta ₺120, aşağıda) |
| 17 | Bir run'da 5 boss'un hepsini devir | Başlangıç Zimmeti |
| 18 | 6 mekânda 18:00 | Sicil rozeti + karne çerçevesi |
| 19 | Kademe 10'u bitir | Altın karne çerçevesi + Sicil unvanı |
| 20 | Bir Sizi Ararız'ı devir | Gizli son "Sizi aradık." |
| 21 | 20 eşya kır (toplam, §4.6) | Eşya rozeti |

- Persona sırası bugünkü `unlocks.ts ORDER` kolaydan zora mantığıyla aynı; Survivor'da persona koşulları bu tabloya taşınır.
  Bugünkü `u_*` hedefleri ve gün sayaçlı koşullar Survivor'da emekli; kazanılmış persona kayıtta kalır (göç açılmış olanı kapatmaz).
- **El Kitabı:** kilitli persona, mekân, evrim ve relic "?" silueti + şartın ipucu (bugünkü `HIDDEN`, `handbook.ts`). Yeni sekme "Mekânlar".
- **Kabul:** her başarım run sonunda tek bandla duyurulur (karnede, oyun içinde değil); aynı karnede en çok 3 band, fazlası Sicil'e.
- **Nuri köprüsü (Bedo 2026-12-18; `survivor.json bridge.nuri`, `unlocks.ts UNLOCK.nuri.iv`):** a16 (K5) Aday Beyan
  Formu gelene kadar eski koşulla köprülü: Hikâye "tek mesaide ₺200 prim". Mülakat priminin tavanı ~₺170 (taban
  ~₺100–110 18:00, dayanma +%20, Hisse +%30), ₺200 Survivor'da ulaşılamaz. Mülakat rejiminde (`?iv`) eşik **₺120**:
  ölçüm (bot, telefon z3) K0 orta prim medyanı ~₺80, en çok ~₺110; Yan Haklar tam orta medyan ~₺126, en çok ~₺148.
  ₺120 = K0'da 18:00 + uzun dayanma ya da kısmi Hisse; Teklif Paketi doldukça olağan, son persona olarak geç açılır.
  Hikâye kuralı aynı; ikisinden biri yeter. İpucu satırı nötr sistem metni ("Tek mülakatta ₺120 prim"), Narrative'e
  devredildi. **Kabul:** `unlocks.test.ts` "Survivor rejiminde Nuri köprüsü" (N−1 kilitli, N açık, ilerleme `₺N/₺N`).

### 7.4 Murat +10 ve personalar

Murat Bey gizli personası **Hikâye yolunda kalır** (ilişki +10); Survivor'da hub olmadığı için ilişki artmaz. Açıldıysa
Survivor'da oynanır; mülakat kartında kendi şirketinde iç ilana başvuran CEO ironisi Narrative'in. Murat'lı gizli son
yalnız Hikâye bitince (§3.2). "Sizi aradık." Murat'ı açmaz (iki gizli yol çakışmasın [R K6]).

---

## 8. Zorluk merdiveni: Aday Beyan Formu (Şirket Politikaları)

Run başında imzalanır [N §0.4; imza anında `ONAYLANDI` damgası]. **Doğrusal ve birikimli** (Slay the Spire Ascension,
Brotato Danger [R §1.2]): Kademe k, kademe 1..k'nın hepsini içerir. Kademe k, herhangi bir mekânda K(k−1) ile 18:00'e
ulaşınca açılır. Serbest madde seçimi (Hades Heat) K10'dan sonra "serbest form" olarak gelir (P3).

| K | Madde (ad [N §4]) | Etki (taslak) | ₺ çarpanı |
| --- | --- | --- | --- |
| 1 | Hedef Revizyonu | düşman canı ×1,1 | ×1,1 |
| 2 | Masa Başında Öğle | Murat'ın çayı ve kırılabilirin simit ağırlığı ×0,5 (boss sahadayken simit tablosu aynı) | ×1,2 |
| 3 | Sıfır Tolerans | temas (tavandan sonra) ve mermi hasarı ×1,1 | ×1,3 |
| 4 | Habersiz Denetim | +1 elit (12:30), boss canı ×1,2 (Sizi Ararız hariç) | ×1,4 |
| 5 | Açık Ofis Politikası | imza dışı gruplar iki kapıdan aynı anda (ikiz yarı karşı halkadan, orada da uyarı), grup ×1,1 | ×1,5 |
| 6 | Tasarruf Tedbirleri | puan ×0,8 (T39 tabanı değişmez) | ×1,6 |
| 7 | Dijital Dönüşüm | mermi atan düşman payı ×2 | ×1,7 |
| 8 | Kamera Her Yerde | 1,0 sn hareketsiz kalınca düşman hızı +%30, hareket edince 0,5 sn'de söner; HUD'da ikon | ×1,8 |
| 9 | Onay Zinciri | terfi seçeneği 3 → 2 (imza ailesi kartı kesilmez) | ×1,9 |
| 10 | Hibrit Model | 40 sn döngü (20 normal, 20 yoğun: doğuş ×2); dirilme kapalı | ×2,0 |

- **Ödül güç değil** [R K3]: ₺ çarpanı, persona × kademe rozeti (Sicil tablosu), **ilk bitiş primi** persona × kademe başına bir kez `₺30 × K` (Hades: ödül silah × Heat başına bir kez [R §1.5]). Aynı personayla grind edilemez.
- **Hedef (taslak):** orta profil 18:00 ulaşma K0 %55–70, K5 %25–40; güçlü K10 %5–15.
- **Kademe dengesi ölçümü (Bedo 2026-12-18):** `balance:gate` Mülakat satırı, telefon z3, `FORM=K`, N=8 × 4 persona = 32
  koşu/hücre, tohum seti 1 ve 101 (`GATE_N=8 GATE_S0=… GATE_XENV='{"*":{"FORM":"K"}}'`). Gürültü: 32 koşuda σ ≈ 9 puan.
  Güçlü = eski bot (K 0,75). Önce = main cec532a (bilgi botu), sonra = bu ayar.

  | Profil | K | önce (s1 / s101) | sonra (s1 / s101) | hedef |
  | --- | --- | --- | --- | --- |
  | orta | 0 | %41 / %44 | aynı (K0 bayt bayt) | %55–70 (taslak; K0 bandı balance.json'da 0,12–0,6) |
  | orta | 3 | – | %44 / %34 | – |
  | orta | 5 | %22–25 | %31 / %25 | %25–40 |
  | güçlü | 0 | %84 / %63 | aynı | – |
  | güçlü | 5 | %53 / %59 (yalnız düzeltmelerle) | %59 / %72 | – |
  | güçlü | 10 | %34–41 | %56 / %41 | %5–15 |

  Orta K1..K10 (s1, sonra): %50 · 44 · 44 · 28 · 31 · 28 · 34 · 41 · 41 · 16. K1–K5 çizgisi azalan (K3/K4 basamağı belirgin);
  K6–K9 bot için görünmez (K6 puan, K7 bot payı, K8 durunca hız, K9 kart sayısı botun ölüm nedenini değiştirmiyor) ve
  gürültü içinde dalgalanıyor; K10 (dirilme yok + yoğun doğuş) yine basamak.
  **Karar:** (1) K2 Murat'ın çayına ek olarak kırılabilirden simit ağırlığını da ×tea yapar (boss sahadayken tablo aynı: tek
  can kaynağı). (2) K3 temas tavanından **sonra** çarpar: önce tavan kalabalıkta kademeyi yutuyordu; kalabalık ölümü yine
  anlık değil (tavan ×1,1). (3) K9 kesimi imza ailesi kartını düşürmez (son değiştirilebilir kartın yerine geçer; evrim ve
  Tadil sabit kartı kesilmez). (4) K5 ikiz yarı karşı halkadan doğar: kapı ardı değil, kabul; ama orada da grup uyarısı
  yanar (sayı ikiye bölünür). (5) K4 boss canı Sizi Ararız'a zaten işlemiyordu (`siziHpNow` CEO canından, form çarpanı
  yok); değişiklik yok. (6) Kapıya bilgi satırları: "Mülakat orta K5", "Mülakat güçlü K10" (`targets.survivor.form`,
  BİLGİ, yargı dışı; `GATE_FORM=0` kapatır). Sayılar: K1 hp 1,15 → 1,1, K3 dmg 1,2 → 1,1 (tavandan sonra 1,2 orta K5'i
  %25 tabanına itiyordu), K4 boss 1,15 → 1,2, K5 group 1,15 → 1,1, K6 xp 0,85 → 0,8, K8 hız 1,25 → 1,3, K10 döngü 25/15 ×1,6 → 20/20 ×2.
  **Açık soru (CEO):** güçlü K10 %5–15 mevcut etki setiyle bota ulaşılamıyor. Deneme (yalnız ölçüm, commit yok): K10'a
  ek düşman canı ×1,25 + alınan hasar ×1,3 → %31 / %28; ×1,4 + ×1,5 → %38 / %19. Yoğun doğuş ×3 bile fark etmiyor (canlı
  tavanı 220 öğleden sonra zaten dolu). Güçlü bot boss saldırısından ölüyor (`can` en büyük kaynak); K6–K9 botu değil
  insanı vurur (kart kararı, durma). Seçenekler: (a) hedefi insan playtest'iyle ölç, bot güçlü K10 bandını %30–50 kabul
  et; (b) K10'a metinli yeni etki (ör. "boss saldırı hasarı +%n"; Narrative metni + Engineer kodu); (c) K6–K9'a botun
  gördüğü bir sayı ekle (metin şart).
  **Karar (CEO 2026-12-18): (a).** Botta güçlü K10 %30–50 kabul; gerçek hedef (%5–15) insan playtest'iyle ölçülür.
- **Performans Notu ile ilişki (karar):** Survivor'da Aday Beyan Formu **yerine geçer**. `grade.json`'ın 5 basamağı maddelere
  dağıldı (lanet → yok; düşman dayanıklı → K1; boss canı → K4; sık doğuş → K5/K10; dirilme yok → K10). Not, hafta takvimine
  bağlı (`freezeWeek`) ve Survivor'da hafta kalmıyor. Performans Notu Hikâye'de istenirse kalır; Survivor'da kapanır.
  Mesai Sözleşmesi taslağı (`2026-12-09-mesai-sozlesmesi.md`) Survivor için bununla değişir; serbest puan fikri P3 serbest forma gider.
- **Sözleşme Tipi** (`contract.json`, Belirsiz/Proje/Yarı/Danışman) mülakat kartının "pozisyon tipi" olur; kademeden bağımsız run değiştiricisi olarak kalır.
- **Kabul:** formda kilitli kademe görünür ama seçilemez ("?" değil, şartı yazılı); K seçimi kayıtta mekân başına hatırlanır; ₺ çarpanı karnede ayrı satır.

---

## 9. Koordinatör önerilerinin değerlendirmesi

| # | Öneri | Görüş | Not |
| --- | --- | --- | --- |
| 1 | Mekân seçimi asansörle | **Kısmen katılıyorum** | Lobide asansörün yanındaki **Kat Rehberi** panosu seçim ekranı olur; asansör yolculuğu ve kat göstergesi animasyonu **gösterilmez**. Neden: gösterge motifi (24'ü geçen kat) finalin ve Murat ipucunun kanonu [N §1 C]; her run'da aşınır. Ayrıca Survivor'da hub yok; yürünen lobi yerine sabit lobi ekranı (S). Katlar başarımla açılır |
| 2 | "Bir dakikan var mı?" son boss | **Çerçeveye bağlı** | Mekanik §3.2'deki gibi. Mülakat seçilirse "Sizi Ararız", seçilmezse "Bir dakikan var mı?" |
| 3 | Yan Haklar | **Katılıyorum** | §7.2; tavan küçük, iade tam. Mülakatta adı Teklif Paketi (teklif hiç gelmez, haklar birikir [N §0.5]) |
| 4 | Şirket Politikaları | **Katılıyorum** | §8; mülakatta Aday Beyan Formu; Performans Notu'nun yerine |
| 5 | Run sonu karnesi | **Katılıyorum** | §9.5 |
| 6 | Özgün katman | **Katılıyorum** | §9.6 |
| 7 | Suspend/resume | **Katılıyorum, kontrol noktasıyla** | §9.7; tam anlık kayıt yerine saat başı |
| 8 | Vaka skor tablosu | **Önce paylaşım, sonra sunucu** | §9.8 |

### 9.5 Mülakat Değerlendirme Formu (karne)

Başlıklar ve yorumlar Narrative'in [N §5, §0.6]; koşullar burada. Birden çok koşul tutarsa üstteki kazanır.

| Öncelik | Başlık (ad) | Koşul |
| --- | --- | --- |
| 1 | Aşırı Nitelikli | 18:00 + 5 boss + kademe ≥ 5 |
| 2 | Görünürlüğü Yüksek | etkisiz sayısı bu persona rekoru |
| 3 | Sessiz Kahraman | 18:00 + alınan hasar < azami canın ×2'si |
| 4 | Kültüre Uyumlu | 18:00, diğerleri tutmadı |
| 5 | Takım Oyuncusu (Yedek) | 18:00 ama hiç boss devirmedi |
| 6 | Beklentiyi Karşılamaya Yakın | 17:00 sonrası öldü |
| 7 | Gelişime Çok Açık | 12:00 öncesi öldü |
| 8 | Kapıda Elendi | 10:00 öncesi öldü |

- Form içeriği: başlık, müdür yorumu (havuzdan, aynı başlıkta tekrar yok), saat/etkisiz/boss/evrim, ₺ dökümü (taban, kademe,
  dayanma, ilk bitiş), **sonraki hedef** (`goals.ts` "sonraki hedef", tek satır), açılan başarımlar (≤ 3 band), alt damga.
- Düğmeler: **Tekrar başvur** (aynı mekân + persona + kademe, tek dokunuş), Mekân değiştir, **Paylaş** (form kare görüntüsü:
  persona büstü, başlık, saat, Vaka kodu; telefonun paylaşım menüsü, sunucu yok).
- **Kabul:** karneden yeni run'a 1 dokunuş; paylaşım görüntüsü dikey 1080×1350, metin okunur, kişisel veri yok.

### 9.6 Özgün katman (bizi kopyadan ayıran)

- **Kalır:** run içi gündem olayları (`agenda.ts` gündem maddeleri), persona QUIP/REPLY, boss VS kartı, Murat Bey ziyareti (çay), ofis böcekleri, karakter kitleri, ulti.
- **Survivor'dan çıkar:** günlük lanet (Aday Beyan Formu devralır; `curse: "none"`), akşam twist'i ve ertesi gün etkileri (gün yok), sabah/akşam ara sahneleri.
- **T20:** boss sahadayken bildirim kartı yok, aynen.
- **Kabul:** 7,5 dk run'da en az 2 gündem olayı ve ≥ 6 persona lafı (bot logu); boss sırasında bildirim 0.

### 9.7 Yarıda bırak, sonra devam et

- **Kontrol noktası:** her oyun saati başında (09:00, 10:00 … 17:00; ~67 sn'de bir) kayda `run` dilimi yazılır: mod, mekân,
  persona, tohum, kademe, saat, build (silah/pasif/kademe/evrim/değiştirici/özel kart), sv, puan, bekleyen kart, can, etkisiz,
  ₺ birikimi, kalan reroll/kapsam, gündem durumu, karşılaşılan boss'lar.
- **Yazma anı:** saat başı + `visibilitychange` (arka plana geçişte son kontrol noktası, o anki can ile).
- **Devam:** o saatin başından, aynı alt tohumla (`streamRng(seed, 'hour:'+h)`); sahada yalnız açılış seyreği. **Can = min(kontrol
  noktası canı, bırakılma anındaki can)**: çıkıp girerek can doldurma yok. Ölüm ya da 18:00 `run` dilimini siler.
- **ADR 0016 uyumu:** `run` yeni dilim (`SLICES`), `profile`'dan ayrı; ölüm profile'a dokunmaz. Yeni şema adımı + fixture.
  `run.v` (anlık kayıt sürümü) uyuşmazsa run iptal edilir, o ana dek kazanılan ₺ (`t/T` oranıyla) ödenir.
- **Kenar:** Günün Vakası'nda devam yok (skor eşitliği). Kontrol noktası boss sahadayken alınmaz; bir sonraki boss'suz ana kayar.
- **Kabul:** uygulamayı öldür → aç → "Devam et" → aynı saat, aynı build, can ≤ bırakılan; aynı tohumla iki devam aynı olay dizisini verir.

### 9.8 Günün Vakası skor tablosu

- Vaka planına mekân ve kademe eklenir (tohumdan; kademe 0–5). Aynı tarih → aynı persona, mekân, kademe, tohum (bugünkü `daily.ts` kuralı).
- **Skor (taslak):** etkisiz × 1 + boss × 200 + 18:00 sonrası her sn × 25.
- **Önce maliyetsiz yol:** karnenin paylaşım görüntüsünde **Vaka kodu** (tarih + 6 karakter tohum özeti) ve skor; arkadaşlar
  sosyal medyada kıyaslar. Türk sosyal medya mizahına uygun ve sunucu istemez.
- **Sunucu tablosu:** açık soru, para kararı Cenk'in (§12 karar 4). Hile koruması olmadan liste anlamsız: tohum + girdi kaydı doğrulaması ister (L).

---

## 10. Çakışmalar

| Alan | Çakışma | Öneri |
| --- | --- | --- |
| Fazla Mesai | Sonsuz skor modu | Kalır, ayrı mod. Mülakatta karşılığı yok; 18:00'den Fazla Mesai'ye "Kal" Survivor'da yok |
| Hikâye | Kısa günler, takvim, ara sahne, boss saati tutar | Hikâye aynen kalır. Tempo artık **mod başına sabit** (Hikâye 3 dk, Survivor 7,5 dk); oyuncu seçimi yok, Cenk'in 2026-12-10 "tempo seçimi yok" kararıyla çelişmez ama `modes.json`'a mod başına `scale` geri gelir (§12 karar 2) |
| Takvim / gündem / lanet | Survivor bugün 3 haftalık takvim | Survivor'da takvim kalkar (`calendar: null`), run = tek gün. Gündem olayları kalır; lanet → Aday Beyan Formu. `sv.cal` Survivor parkı göçte temizlenir (§12 karar 3) |
| Hafta çarpanları | `week.*`, `day.*` zorluk rampası | Survivor'da hafta yok; zorluk = saat senaryosu + kademe. `weekScale` Survivor'da 1 |
| Performans Notu | `grade.json` merdiveni | Survivor'da Aday Beyan Formu'na devredilir (§8) |
| Kayıt şeması | `up`, `goals`, takvim, yeni `run` dilimi | Üç göç adımı: Teklif Paketi iadesi, Survivor takvim temizliği, `run` dilimi; her biri fixture'lı |
| Bot ve `balance:gate` | Hedefler gün anahtarlı (`pzt1/cum1/cum3`) | Survivor hedefleri mekân × kademe anahtarlı yeni blok (`targets.survivor`): `win`, ölüm saati, boss süreleri, evrim sayısı, T39 kapıları. Hikâye hedefleri aynen |
| `wd.json`/`evos.json` ALTIN KARTVİZİT | Ret cümlesi ve boss adı çakışıyor | Uygulama adımı: Narrative yeni açıklama yazar, CEO onayıyla değişir (§11 adım 1) |
| Kart temposu | 7,5 dk'da `xp.budget` | Survivor'a ayrı bütçe (`T` 450, `N` 15; 10 dk sürümde 600/16); T39/T40 sayıları aynı |

---

## 11. Uygulama sırası

Koordinatör sırası: run → kalıcılık → Politikalar → mekân + birleşim. **Benim sıram** ucuz mekânları Politikalar'ın önüne alır:
ilk saatlerde tekrar oynatan şey yeni mekân ve persona, kademe ancak ilk 18:00'den sonra anlam kazanır [R çıkarım 3]. Kalıcı
ilerleme run'la aynı sürüme girmeli: ilerlemesiz 7,5 dk'lık run 20MTD tuzağıdır [R §1.6].

| # | Adım | Boyut | Ölçüm |
| --- | --- | --- | --- |
| 1 | 10 dk tek run (2026-12-18: 7,5 dk, `scale` 2): `scale` 1,5, saat boss için durmaz, saat senaryosu tablosu (§2.3), süpürme + kuşatma, "Sizi Ararız" (yer tutucu sprite), ALTIN KARTVİZİT metni değişimi | L | Bot `MODE=survivor N=32` × 3 profil: run süresi, ölüm saati dağılımı, imza olay saatleri, Sizi Ararız öldürme oranı (`FINALE=1`); `balance:static` (bütçe/eşik); `balance:gate` T39 kapıları |
| 2 | Karne + ₺ kalibrasyonu + Teklif Paketi (göç + iade) + ilk 20 başarım + yarıda bırak/devam | M | `game:unit` göç fixture'ları; bot ₺/run dağılımı (hedef §7.1); devam testi (headless: öldür/aç) |
| 3 | Lobi Kat Rehberi + mülakat kartı + Yemekhane, Toplantı, Sunucu | M | Bot mekân başına N=32: 18:00 ulaşma farkı mekânlar arası ≤ 15 puan; `walls` testleri; kare inceleme (UX) |
| 4 | Aday Beyan Formu K1–K10 | M | Bot K0/K3/K5/K10 × orta/güçlü: §8 hedef bantları; `balance:gate` `targets.survivor` |
| 5 | Zarf 1/3/5 + 12:00 evrim kapısı + pasif yuvası 4 + birleşim | M–L | Bot evrim sayısı (§4.3 hedefi), `scrBurst` 0, zarf ekran açmıyor |
| 6 | Otopark, Arşiv, Çatı, Metrobüs; relic'ler; Vaka kodu paylaşımı; (karar çıkarsa) sunucu tablosu | L | Mekân başına bot + iPhone FPS (QA, 220 düşman); mağaza incelemesi notu (Çatı) |

Her adımda `npm run check` yeşil; kod Engineer'ın, metin Narrative'in (approvals), görsel Artist'in, ekran UX'in.

---

## 12. Kararlar (Cenk, 2026-12-17)

Açık kararlar kapandı; hepsinde öneri seçildi.

| # | Soru | Karar |
| --- | --- | --- |
| 1 | Survivor çerçevesi | **Mülakat Günü**: iç ilan, son boss "Sizi Ararız", Teklif Paketi, Aday Beyan Formu, Değerlendirme Formu |
| 2 | Run süresi ve saat | **7,5 dk standart** (Cenk 2026-12-18; ilk karar 10 dk) (iki mekân 15 dk, relic'le 6 dk); saat boss için durmaz |
| 3 | Survivor'da 3 haftalık takvim | **Kalkar**: run = tek mülakat günü; gündem kalır, lanet ve Performans Notu yerine Aday Beyan Formu |
| 4 | Vaka skor tablosu | **Paylaşılabilir karne + Vaka kodu** (maliyet 0, CEO varsayılanı). Sunucu tablosu para kararı: ayrıca Cenk'e gelir |
| 5 | "Sizi Ararız"ı yenmenin ödülü | **Gizli son + Sicil rozeti + kozmetik**. Gizli persona içerik planına aday |

**Verilmiş kararlar (2026-12-17, açık değil):** Çatı kalır, kuralları §5'te; Murat'lı gizli son yalnız Hikâye bitince;
Spor Salonu → Esenlik Programı; ALTIN KARTVİZİT metni değişti (c8f834e: "Altın varak. Arkası boş.").

---

## 13. Kamera, zoom ve ölçek

**UX ölçümü (2026-12-17):** `docs/ux/2026-12-17-survivor-camera.md` (cihaz tablosu, kural, önce/sonra kareleri
`docs/generated/survivor-zoom/`, araç `game/tools/survivor-zoom-shots.mjs`). Öneri: (A) iPhone 390/402'de dünya zoom'u
4 → 3 (yatay görüş ±4,3 → ±5,7 karakter, karakter 45 → 34 css px); SE, 320, yatay telefon, PC değişmez; kural
`z = max(⌈30·DPR/34⌉, ⌊kısa kenar cihaz px/380⌋, 1)`. (B) doğuş halkası dikeyde de görüş kutusu + 56 (yan/üst ekran dışı
yürüyüş farkı 4 kat). Dinamik zoom yok. **Cenk onayladı (2026-12-17): A + B birlikte, yalnız Survivor**; beğenince 2026-12-23'te ("hikaye modunda da survivor uzaklığı kullanalım") Hikâye, Fazla Mesai, Vaka ve eğitim de aynı kameraya geçti. Aynı gün yoğun ekranlı telefonda ara uzaklık (z2,5) varsayılan oldu ("Evet, aç"; ölçüm aynı belgenin ekinde, denge değişmedi). Uygulama 1. aşamanın üstüne ayrı adım (1b), `balance:gate` ile.

Ölçümleri ve kareleri UX (Lodos Erhan) üretir, rakip ölçümleri Research §2.8'e eklenir. Zoom kararı UX'in. Burada yalnız
tasarım hedefleri var. Bugünkü durum: telefonda dünya görüşü ≈ 200 bin birim² (`VIEW_AREA`), dikeyde ≈ 300 × 660 birim;
yatay görüş ±4,4 karakter boyu, rakiplerde ±13–21 [R §2.8]. Doğuş halkası her yönde eşit: yandan gelen düşman ekran dışında
~13 sn, üstten gelen ~3 sn yürüyor [R §2.8].

| Hedef | Değer (taslak) | Neden |
| --- | --- | --- |
| Görüş yarıçapı (kısa kenar) | oyuncudan kenara ≥ 2,5 sn oyuncu yürüyüşü (≥ 150 birim, ≥ ±5 karakter) | Kaçış yönünü seçecek kadar alan |
| Görüş yarıçapı (uzun kenar) | ≥ 5 sn yürüyüş | Süpürme ve kuşatma uzun eksende okunur |
| Fark etme süresi | Düşman görüşe girdikten sonra temasa ≥ 1,5 sn (en hızlı sıradan tip 31 birim/sn, oyuncu ona doğru yürürken) | Temas hasarı haksız gelmesin [roguelike: görülmeyen hasar] |
| Ekran dışı yürüyüş | Her yönde ≤ 4 sn (bugün yan ~13 sn) | Doğuş halkası dikeyde de görüş kutusu + pay (PC'deki `EDGE_PAD` kuralı); Engineer + bot (yoğunluk değişir) |
| Formasyon okunurluğu | Süpürme ve kuşatma tamamı tek ekranda görünür; kuşatma çapı kısa kenarın %90'ı; boşluk ≥ 2 karakter | §2.4 |
| Dinamik zoom-out | **Önerilmez** | Türde yok [R §2.8]; tam sayı ölçek kuralı (pixel art) adımları büyük yapar (3 → 2 = %33 sıçrama). Yerine Survivor'a özel, sabit ve biraz geniş görüş: UX ölçsün |

**Kabul (UX + Engineer):** telefon dikey, tablet, PC 1080p karelerinde (UX aracı) bu tablo satır satır yeşil; değişen görüş
alanı bot yoğunluk ölçümüyle (`balance:gate`) tekrar doğrulanır.
