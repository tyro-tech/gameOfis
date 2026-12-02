---
title: Faz 3 sistem tasarımı (R16–R23)
owner: game-designer
status: draft
updated: 2026-12-02
---

# Faz 3 sistem tasarımı (R16–R23)

Kaynak: `roadmap.md` §3, `faz2-systems.md` (+§9). Cenk ("önerilerle git"): **K2** eski stat kalemleri kalır · **K3**
Hedefler seçenek + kozmetik + karakter açar · **K5** önce Performans Notu · **K7** ışıklar yalnız hikâye anında · **K8**
VT323 var. Adlar çalışma adı (metin Pınar'ın, Cenk onaylar); JSON'a yalnız sayı + `approved: false`.
Ölçüm: "Ölçüm (2026-12-02)" bölümü (Not ekseni, evrim kolları).

5N1K: **Ne** uzun vade meta · **Kim** final sonrası (R20, R21) ve her oyuncu (R16, R17) · **Nerede** Sicil, Özlük,
tutanak; run içine yalnız R18 dalı ve R22 ışığı · **Ne zaman** bu gece R20 → R17 → R23 · **Neden** "bir run daha"
sebebi run dışında dursun, 5 dk uzamasın · **Nasıl** veri ağırlıklı, bayrak kapalı (`approved: false` + `?faz3`).

## 0. Bu gece / Cenk kararı ayrımı ve sıra

| Sıra | İş | Boy | Risk | Bu gece? | Neden |
| --- | --- | --- | --- | --- | --- |
| 1 | R20 Performans Notu | S–M | düşük | **evet** (bayrak kapalı) | K5 verildi; yalnız final sonrası açılır, mevcut lanet/gündemi kullanır |
| 2 | R17 Özlük v2 | M | düşük | **evet** (bayrak kapalı) | ek kalem, kayıt göçü yok; evrim oranı için ana kol (§8) |
| 3 | R23 VT323 | XS | düşük | **evet** | K8 verildi; yeni bağımlılık `@fontsource/vt323` (release/engineer) |
| 4 | Evrim kolu ölçümü (§8) | S | yok | **evet** (Bedo, donmuş kopya) | R17 Zimmet ve ağırlık varyantı ölçülür, kod değişmez |
| 5 | R16 Yıllık Hedefler | L | orta | hayır | **K14** Faz 2 içeriği hedefe kilitlensin mi? Öneri: evet (departman, Tadil A açık) |
| 6 | R19 Sözleşme Tipi | M | orta | hayır | R16 + R17'ye bağlı; **K15** Danışman primi? Öneri ×0,6 |
| 7 | R18 Tadil kalan 7 | L | orta | hayır | Faz 2 Tadil pilotu (R10) henüz Cenk onayında değil; pilot playtest önce |
| 8 | R21 Günün Vakası | M | orta | hayır | His paketi + RNG akış ayırma (~15 dosya); **K16** öneri: prim ×0,5, hedef sayacı ilerlemez |
| 9 | R22 Işıklar kapandı | M | düşük | hayır | **K17** hangi an? Öneri: 3. hafta Cuma finali 17:30–18:00 |

**Dosya çakışmaları (aynı dosyaya tek yazar, sıralı):**

| Dosya | Yazan işler (sırayla) | Not |
| --- | --- | --- |
| `systems/save.ts` | R20 → R17 → R16 → R19 → R21 | hepsi isteğe bağlı alan (`?:`), göç yok |
| `systems/meta.ts` | R20 (`weekScale` dondurma) → R19 (prim çarpanı) | |
| `systems/progression.ts` `rollOptions()` | E4 sabiti → R17 (zimmet) → R16 (kilit filtresi) → R18 (E2) → R19 | Faz 2 sırasından sonra |
| `scenes/ShopScene.ts` (Özlük) | R17 → R19 | 10 → 13 kalem: kaydırma UX'in (Lodos Erhan) |
| `scenes/ServiceRecordScene.ts` (Sicil) | R20 (rozet) → R16 (Hedefler sekmesi) | |
| `systems/rng.ts`, `gen.ts` + ~13 dosya | R21 | His paketi birleşmeden başlamaz; R18 `weapons.ts` tek elden, R23 bağımsız |

## 1. R20 Performans Notu (bu gece, K5)

Final (`sv.finale` dolu) sonrası Sicil'de ve sabah ekranında not seçimi açılır. Not 1–5 **birikimli**: Not N, 1..N
eksenlerinin hepsini taşır; her kademe **tek eksen** ekler (Brotato sıçrama şikâyeti). Hesap geneli, sıfırlama yok.

Yeni `game/src/data/grade.json` (sayı; ad Pınar'ın): `{ "approved": false, "freezeWeek": 3, "payPer": 0.1, "steps":
[{ "curse": 1 }, { "ehp": 1.15 }, { "boss": 1.2 }, { "spawn": 1.12 }, { "revive": 0 }] }`.

| Not | Eklenen eksen | Uygulama yeri | Prim |
| --- | --- | --- | --- |
| 1 | sabah "lanetsiz" seçeneği kalkar, her gün 1 lanet zorunlu | `agenda.ts` sabah seçimi | ×1,10 |
| 2 | düşman canı ×1,15 | `weekScale().hp` çarpanı | ×1,20 |
| 3 | boss canı ×1,20 (R13 açıksa yerine: her boss'ta gündem maddesi %100) | `bosses.ts` | ×1,30 |
| 4 | doğma hızı ×1,12 | `weekScale().spawn` | ×1,40 |
| 5 | Raporlu Gün (dirilme) ve persona `revive` kapalı | `GameScene` ölüm akışı | ×1,50 |

- **Hafta rampası donar:** not ≥ 1 iken `weekScale(w)` → `weekScale(min(w, freezeWeek))`. Not, hafta artışının yerini
  alır (iki eksen üst üste binmesin). Not 0 = bugünkü davranış.
- **Açılma:** Not 1 finalle açılır; Not N+1, Not N ile bir Cuma kazanılınca. Seçici en yüksek açık notta açılır,
  aşağı inmek serbest. Kayıt: `SaveData.grade?: { open: number; pick: number; best: Record<PersonaId, number> }`.
- **Rozet ve öğrenme:** Sicil'de persona başına zafer alınan en yüksek not; final tutanağında tek satır (`grade.open`).
- **Kabul:** (1) not 0 iken tüm birim testleri ve bot sonuçları değişmez; (2) `weekScale` dondurma birim testi; (3)
  bot `GRADE=0..5` (N=16, K=2,5, kısa): zafer oranı her kademede 5–15 puan düşer, Not 5 ≥ %10; (4) eski kayıt yüklenir.

## 2. R17 Özlük v2: Başlangıç Zimmeti + ikiz (bu gece, K2)

`upg.json`'a iki kalem (mevcut 10 kalem aynen kalır, K2). Metin alanları Pınar'ın; taslakta yalnız sayı + `faz3: true`.

| Kalem | Fiyat | Etki | Kayıt |
| --- | --- | --- | --- |
| `zimmet` Başlangıç Zimmeti | 250 (tek sv) | seçilen pasif her run **sv1** başlar; seçim Özlük'te kalıcı, değiştirmek bedava | `SaveData.zimmet?: string` |
| `esnek` Esnek Kadro (Kıdem ikizi) | `80 × 1,6^sv`, max 5 | alınan hasarı azaltmak yerine kaçınma: sv başına %4 ihtimal hasarı 0 (tavan %20) | `up.esnek`, `twin?: { kidem: 'kidem' \| 'esnek' }` |

- **Zimmet listesi:** 6 düz pasif (`espresso ayakkabi tepsi linkedin monitor terfi`; hepsi bir evrimin eşi). Takaslı
  pasif zimmetlenemez. Zimmet pasifi kart havuzunda "sahip olunan" sayılır (ağırlık 1,6, sv2'den devam).
- **İkiz kuralı:** Kıdem ve Esnek Kadro ayrı seviye tutar, aynı anda biri aktif (Hades aynası). Geçiş Özlük'te bedava.
  Eşdeğerlik: sv5'te Kıdem −%20 sabit, Esnek %20 ortalama (değişken). Kaçınmada 0,25 sn dokunulmazlık yok (bedava olur).
- **Göç yok** (`Save.up()` yok → 0, `twin` yok → `kidem`). **Öğrenme:** Özlük kalem kartı + "aktif" anahtarı; sabaha ek yok.
- **Kabul:** (1) bot `ZIMMET=es` (başlangıç silahının eşi) ve `ZIMMET=0` farkı §8'e yazılır; (2) `TWIN=esnek` güç
  puanı Kıdem sv5'e göre |Δ| ≤ 0,03; (3) prim harcamasında stat dışı pay (Faz 2 ölçütü) %15–35 içinde kalır.

## 3. R23 VT323 (bu gece, K8)

| Alan | Değer |
| --- | --- |
| Paket / kullanım | `@fontsource/vt323` (latin-ext; ₺ için Tiny5 yedeği, `main.ts` gibi); yalnız VHS mola + Bedo/sistem satırı (`FONT_VHS`), HUD'a girmez; tam sayı 16/32 px |
| Kabul | `npm run check` yeşil; `game:build` ilk yükleme farkı ≤ 30 KB (ölçülüp yazılır); "ğüşıöçİ ₺" ekran görüntüsünde tam |

## 4. R16 Yıllık Hedefler (Cenk kararı: K14)

Sicil'e "Yıllık Hedefler" sekmesi. **34 hedef**, her biri var olan bir seçeneği açar (boş hedef yok). Temel silah, slot
ve 4 ana persona asla kilitli değil. Persona kilitleri (6) panoya **taşınır, koşulları aynen** (`unlocks.ts`).

Yeni `game/src/data/goals.json` (yalnız sayı; `t` Pınar'ın): `{ "approved": false, "goals": [{ "id": "m_atas", "cat":
"mod", "stat": "kw:atas", "need": 250, "scope": "total", "unlock": { "mod": "atas.b" } }] }`.

| Kat. | Adet | id ve koşul (`scope`) | Açtığı |
| --- | --- | --- | --- |
| Persona | 6 | `u_<persona>`: `UNLOCK` koşulu aynen | o persona |
| Takaslı | 5 | `t_mesai` 3 mesai kazan (toplam) · `t_kosu` bir mesaide 300 devir · `t_odak` lanetli mesai kazan · `t_multitask` bir mesaide 4 silah taşı · `t_acikkapi` departman kartı al | o takaslı pasif |
| Tadil B | 11 | `m_<silah>`: o silahla toplam N devir; N = 1,5 × bot medyanı (silah başı devir/run), ölçülene kadar 250 | o silahın B dalı (A dalı açık) |
| Özlük | 4 | `o_kapsam` 5 mesai bitir · `o_atla` bir mesaide 12 terfi · `o_zimmet` 3 mesai bitir · `o_esnek` Kıdem sv3 | Özlük kalemi |
| Sözleşme | 3 | `s_proje` yalnız başlangıç silahıyla 12:00'ye ulaş · `s_yari` 5 kısa mesai kazan · `s_danisman` 4 farklı evrim keşfet | sözleşme tipi (R19) |
| Mühür | 5 | `c_boss` 5 boss'u da yen · `c_seri` 5 gün üst üste kazan · `c_evo` 8 evrim keşfet · `c_final` final · `c_ot` Fazla Mesai'de sabahla | Sicil kapak mührü (kozmetik) |

- **Sayaçlar:** `SaveData.goals?: { c: Record<string, number>; done: string[] }`. Yeni sayaç yalnız `kw:<silah>`
  (silah başı devir; `hit()` silah id'sini zaten alıyor). Kalanı run sonu `RunEnd` + mevcut kayıttan (`wins`, `runs`,
  `evoSeen`, `stats.boss`, `bestStreak`, `finale`, `ot`) **geriye dönük** hesaplanır: eski oyuncu kredisini kaybetmez.
- **Run şişmez:** run içinde hedef UI'ı yok; biten hedef tutanakta tek satır. R4 `Goal.kind`'e `'goal'` eklenir (en
  yüksek `have/need` oranlı bitmemiş hedef).
- **Kilitli kart:** kilitli takaslı ve Tadil B terfi havuzuna girmez; Tadil anında B dalı yerine **gri kilitli kart**
  (seçilemez, "nasıl açılır" + sayaç) gösterilir. Öğrenme yeri budur.
- **K14 (Cenk):** Faz 2 içeriği hedefe kilitlensin mi? **Öneri: evet** (takaslı 5, Tadil B 11, Kapsam/Atla); departman
  ve Tadil A açık. Sistemler sırayla açılır = kademeli öğretim. Bot ölçümü `GOALS=all` ile kilitsiz koşar.
- **Kabul:** ≥30 hedef; her `unlock` var olan bir id'ye bağlı (birim test); eski kayıtta geriye dönük hesap; persona ve
  Mühür hariç hedefler 1–3 run'da biter: bot `GOALS=log` N=16 medyan bitiş run'ı ≤ 3.

## 5. R18 Tadil: kalan 7 silah (Faz 2 R10 pilotu onaylanınca)

Kural ve şema R10 ile aynı (`wd.json` `mods.a/b.fx`, sv3'te, evrim aynı terfide gelmez, dal evrime taşınır, boss sersemlemez).
Kapsam: roadmap'teki 11 silahın kalan 7'si. `lazer` ve `post` (sonradan eklenen 2 ortak silah) **R18b**, aynı kural.

| Silah (etiket, evrim) | Dal A (çalışma) | fx A | Dal B (çalışma) | fx B |
| --- | --- | --- | --- | --- |
| Legacy (Dijital, Monolit) | Teknik Borç: iz 2× yaşar, birikir | `lifeMul 2, rMul 0.8, dmgMul 0.8` | Hotfix: iz yerine 2 sn'de bir ayak dibinde patlama | `burst 2, rMul 1.3, dmgMul 2.2` |
| Çay (İkram, Semaver) | Demlik: 3 sn'de bir dışa dalga | `pulse 3, pulseMul 3, dmgMul 0.5` | Tavşan Kanı: dar ve sert, yavaşlatır | `rMul 0.75, dmgMul 1.8, slow 0.25` |
| Post-it (Kırtasiye, —) | Yapışkan Not: isabette 1,5 sn tik hasarı | `stick 1.5, nAdd -1, dmgMul 0.6/tik` | Geniş Yörünge | `rMul 1.6, spMul 0.8, nAdd 1, dmgMul 0.85` |
| Kaşe (Kırtasiye+İdari, —) | Toplu Red: tek dev damga | `n 1, rMul 2, stunAdd 0.5, dmgMul 1.3, cdMul 1.2` | Islak İmza: damgalı 3 sn +%30 hasar alır | `mark 0.3, markT 3` |
| Yaka Kartı (İdari+Ağ, VIP) | Döner Kapı: 360° savuruş | `ring true, rMul 0.8, dmgMul 0.9, cdMul 1.1` | Turnike: uzun hat, ilk isabet 1 sn sersemler | `rMul 1.8, stunFirst 1, cdMul 1.15` |
| Kartvizit (Kırtasiye+Ağ, Altın) | Hedefli Network: en yakına, +1 delme | `aim true, pierceAdd 1` | Toplu Dağıtım: 2× kart, zayıf (bumerang değil: Altın evrimi zaten döner) | `nMul 2, dmgMul 0.6, cdMul 1.1` |
| "Hallederiz" (Ağ, Serkan) | Söz Verildi: "sonra bakarız" %0 | `delayP 0, dmgMul 1.1` | Sonra Bakarız: %50 ertelenir, 2 sn sonra ×2,5 patlar | `delayP 0.5, delayMul 2.5, delayT 2` |

- **E2 Tadil yönlendirmesi (evrim kolu, §8):** Tadil dalı seçilince o silahın eş pasifi (elde değilse) sonraki 2 terfide
  ağırlık 5 → 10. Kartta zaten eş-pasif ikonu var; yeni metin gerekmez.
- **Sıra** (basitten zora, `weapons.ts` tek elden, iki silahta bir ölçüm): Kartvizit → Kaşe → Çay → Yaka Kartı →
  Post-it → Legacy → Hallederiz.
- **Kabul:** R10 ölçütleri aynen: dal başına `PICK=modA|modB` |güç(A) − güç(B)| ≤ 0,04, her biri tabanın ≥ −0,02'si;
  evrim görme oranı düşmez (E2 ile artması beklenir); `rollOptions` testi: Tadil + evrim aynı terfide yok.

## 6. R19 Sözleşme Tipi (R16 + R17 sonrası; K15)

Özlük'te kalıcı ayar (sabah kalabalıklaşmaz), aynı anda biri, varsayılan Belirsiz Süreli, Hedeflerle açılır. Yeni
`game/src/data/contract.json` (Engineer açar, sayılar benim):

| id (çalışma) | Kural | Alanlar |
| --- | --- | --- |
| `belirsiz` Belirsiz Süreli | bugünkü oyun | `{}` |
| `proje` Proje Bazlı | yalnız başlangıç silahı (yeni silah kartı gelmez), silah hasarı ×1,6, pasif ağırlığı ×1,5 | `maxW 1, wDmg 1.6, pW 1.5` |
| `yari` Yarı Zamanlı | max can ×0,7, XP ×1,35, prim ×0,85 | `hp 0.7, xp 1.35, pay 0.85` |
| `danisman` Danışman | XP ihtiyacı ×1,5, her terfide 2 kart seçilir, prim ×0,6 | `xpNeed 1.5, picks 2, pay 0.6` |

- Not'ta seçili sözleşme kalır; Vaka'da `belirsiz` zorunlu.
- **K15:** A#8 "prim yok" diyordu; öneri ×0,6 (prim yoksa dükkân ölü kalır).
- **Kabul:** her tip güç puanı `belirsiz`e göre ±0,05 (bot `CONTRACT=<id>`); Proje Bazlı evrim görme oranı ≥ %40
  (tek silah sv5'e hızlı çıkar); kullanım sayacı `Stats.contract[id]`: açıldıktan sonra hiçbir tip > %50 değil.

## 7. R21 Günün Vakası (K16: prim ×0,5, hedef sayacı ilerlemez, kilit açmaz) ve R22 Işıklar kapandı

| Alan | Değer |
| --- | --- |
| Tohum | yerel tarih `YYYY-MM-DD` → `hash32` (cihaz saati; çevrimdışı) |
| Sabit | persona (4 ana personadan tohumla), gündem, lanet, kısa mesai, sözleşme `belirsiz`, Özlük statları oyuncunun kendi |
| Skor | puan + devir; günün en iyisi, `Stats.daily = { last, streak, best }`; liderlik tablosu yok |
| Giriş | başlık menüsünde tek satır; run içi UI yok |

**R6 spike notu (2026-12-01, Engineer):** gün katmanları (`agenda.ts` `layerRng`) tohumlu; run içi tek `rng` oyun ve
kozmetikle paylaşılıyor (kırılma, partikül, replik): kozmetik bir çağrı kart sırasını kaydırır. Çözüm iki akış:
`rng.game` (doğma, kart, düşme, boss, madde) / `rng.fx` (shatter, debris, partikül, speech/quip, ulti-fx); ~15 dosya,
~1,5–2 gün. `?seed` ve bot tohumları kayar → taban yeniden ölçülür (Bedo). **Söz:** aynı gün aynı persona/gündem/lanet/
ilk terfi kartları; sonrası oyuncunun seçimine bağlı, kabul ölçütü buna göre. Başlangıç: His paketi birleşince.

**R22** (K7: yalnız hikâye anında). **K17 (Cenk):** hangi an? Öneri: 3. hafta Cuma finali, 17:30–18:00 (`t` 510–540),
bir kez. Fazla Mesai'nin `setOvertimeDark(on, level)` karanlığı yeniden kullanılır, yeni sistem yazılmaz.

Sayılar: karanlık alfa 0,55, 2 sn'de iner; kahraman ışık havuzu 90 px; monitör ≤ 24 + koridor ≤ 12 additive sprite
(≤ 40). **Boss renk kayması** (her gün, tüm boss'lar): can %66 ve %33'te zemin halkası + ortam tonu `bossc.json` rengine
0,5 sn'de kayar. Kabul: `game:phone` FPS eşit, önce/sonra ekran görüntüsü, boss halkası karanlıkta okunur (§5).

## 8. Evrim görme oranı: %2–14 → ≥ %25 önerisi

Kök (card-metrics + faz2 §9.3): evrim iki koşul ister (silah sv4 + eş pasif); bot kısa mesaide 10–17 terfi görüyor,
6 silaha dağılıyor; İbrahim 5,7 terfide kalıyor. `EVO_LV` 4 → 3 **önerilmez**: Tadil sv3 ile aynı yuvaya çakışır.

| Kol | İş | Mekanizma | Tahmin (ölçülmedi) | Ölçüm |
| --- | --- | --- | --- | --- |
| E1 | R17 Zimmet | eş pasif run başından sv1: koşulun yarısı hazır | +10–15 puan | `ZIMMET=es` vs `0` |
| E2 | R18 | Tadil seçilince eş pasif ağırlığı 5 → 10, 2 terfi | +3–6 puan | `PICK=modA` + E2 aç/kapa |
| E3 | R16 | `s_danisman` (4 evrim), `c_evo` (8 evrim), tutanakta "evrime 1 adım": insan oyuncuya niyet | bot ölçemez | Sicil `evoSeen` sayacı, playtest |
| E4 | veri | eş pasif ağırlığı (silah sv≥2) 5 → 8 (`rollOptions` sabiti) | +3–5 puan | `EVOW=5/8`, bu gece donmuş kopya |
| E5 | R19 | Proje Bazlı: tek silah sv5'e hızlı | tip içinde ≥ %40 | `CONTRACT=proje` |

Hedef: E1 + E4 ile rastgele seçen bot kısa mesai K=2,5'te **≥ %25** (insan reçeteyi görür, daha yüksek). E4 güç puanını
> +0,03 artırırsa geri alınır. İbrahim'in düşük terfi hızı ayrı iş (xp kökü).

## Ölçüm (2026-12-02)

Donmuş kopya `engineer/faz3-a` @ `c7c7a18` (detached worktree, kendi Vite portu), `?faz3`, Faz 2 bayrağı açık, kısa
mesai, K=2,5, N=32 × 4 ana persona = 128 koşu/satır, rastgele seçen bot. Gürültü: tek satır ±8 puan (95 %), iki satır
farkı ±11. Ölçüm kancaları (`__EHP`, `__EVOW`, `__OWNEVO`, tanı satırı) yalnız kopyada, commit edilmedi.
Komut: `OFIS_URL=… N=32 K=2.5 GRADE=… | ZIMMET=… [EVOW=…] [OWNEVO=…] node game/tools/balance.mjs`.

**Not ekseni (R20).** Engineer (N=16) ve bu ölçüm (N=32) birlikte okunur:

| Not | Engineer N=16 | Bedo N=32 | Ağırlıklı | Adım |
| --- | --- | --- | --- | --- |
| 0 | %45 | %38 | %40 | |
| 1 (lanet) | %39 | %32 | %34 | −6 |
| 2 (`ehp` 1,15) | %23 | %24 | %24 | −10 |
| 2 (`ehp` 1,10) | | %31 | | −1 |
| 2 (`ehp` 1,08) | | %28 | | −4 |
| 5 | %19 | (`ehp` 1,08 ile %25) | | Not 5 ≥ %10 |

Engineer'in −16'sı N=16 gürültüsü: N=32'de −8, birleşik −10 → bant (5–15) içinde. 1,08–1,10 bandın altına düşüyor
(eksen hissedilmez). **Karar: `grade.json steps[1].ehp` = 1,15 kalır.**

**Evrim (R17 Zimmet, E4).** Kök: Zimmet eş pasifi run başında veriyor ama **başlangıç silahı sv4'e çıkmıyor**. Kısa
mesaide bot 6–14 terfi görüyor (İbrahim 6–7), seçimler 3,5 silah + pasif + persona kartına dağılıyor; başlangıç silahı
ortalama sv 1,9–2,0'da bitiyor. Darboğaz silah tarafı; E4 pasif ağırlığını artırdığı için işe yaramaz.

| Satır | Evrim gördü | Başlangıç silahı sv4+ | Terfi/run | Kazanma |
| --- | --- | --- | --- | --- |
| `ZIMMET=0` (taban) | %6 | %6 | 9,6 | %29 |
| `ZIMMET=0 EVOW=8` (E4) | %2 | %4 | 9,2 | %26 |
| `ZIMMET=es` (E1) | %6 | %8 | 9,8 | %34 |
| `ZIMMET=es EVOW=8` (E1+E4) | %5 | %8 | 9,8 | %34 |
| `ZIMMET=0 OWNEVO=3` (E6) | %10 | %10 | 10,0 | %23 |
| `ZIMMET=es OWNEVO=2` | %18 | %20 | 10,9 | %41 |
| `ZIMMET=es OWNEVO=3` | %21 | %25 | 12,2 | %43 |
| `ZIMMET=es OWNEVO=4` (E1+E6) | **%29** | %30 | 12,9 | %45 |

- **E4 (5 → 8) geri çekilir:** etkisi gürültü içinde, yönü eksi. `rollOptions` sabiti 5 kalır.
- **Yeni kol E6:** eş pasifi elde olan sahip olunan silahın kart ağırlığı ×4 (`basePool`, silah `wg`). Zimmetsiz
  etkisi küçük (+4, eş pasif geç geliyor); Zimmet'le birlikte hedefi (≥ %25) tek başına geçen tek kol. Kazanma +11
  puan (gürültü sınırında): Zimmet 250 primlik kalıcı alım, güç artışı satın alınan şey; Not merdiveni bunu karşılar.
- E2 (R18) ve E5 (R19) kodda yok, ölçülmedi. Esnek/Kıdem (TWIN) yeniden ölçülmedi: Engineer %52/%59, fark (7) gürültü
  içinde; kabul (2) güç puanıyla ayrıca bakılır.

**Uygulanacak değerler:** `game/src/data/grade.json` `steps[1].ehp` = 1,15 (değişmez) · `game/src/systems/progression.ts`
`basePool` eş pasif ağırlığı = 5 (E4 yok) · **E6** aynı dosya, silah `wg` × 4 (eş pasif elde ve `lv ≥ 1`; Engineer,
sabit `EVO_OWN_W = 4`).

**Engineer kabulü (E6):** (1) birim test: eş pasifi elde olan silahın ağırlığı ×4, olmayanınki değişmez; (2) bot
`ZIMMET=es` N=32 K=2,5 kısa: evrim gördü ≥ %25; `ZIMMET=0` kazanma tabandan ≥ −8 puan; (3) Not 0–5 satırı tekrar,
adım bandı 5–15. Oyuncu E6'yı görmez (ağırlık); öğrenme yeri Zimmet kalem kartı + kartta eş-pasif ikonu (mevcut).

**Bayrak:** R20 Performans Notu **açılabilir**. R17 Zimmet **E6 ile birlikte** açılmalı; E6'sız açılırsa vaat edilen
etki (evrime yakınlık) ölçülmüyor (%6 → %6).

### Yeni taban (2026-12-02, main `36a0eae`: `cardRng` + Fazla Mesai takviye düzeltmesi)

Tohumlu sonuçlar `cardRng` ile bir kez kaydı; önceki satırlarla (c7c7a18) doğrudan karşılaştırılmaz, bundan sonra
taban bu tablo. Donmuş kopya `36a0eae` (detached worktree, kendi Vite portu), canlı bayraklar (`faz2.json`,
`faz3.json` açık; E6 kodda), rastgele seçen bot, K=2,5, N=32 × 4 ana persona = 128 koşu/satır. Gürültü: tek satır
±8 puan, iki satır farkı ±11. Ölçüm kancası (Tadil teklif sayacı) yalnız kopyada, commit edilmedi. Ölçüm, makinede başka
check/Playwright koşusu yokken başlatıldı (toplantı kararı 8).
Komut: `OFIS_URL=… N=32 K=2.5 FAZ2=1 ZIMMET=0|es [QUICK=0] node game/tools/balance.mjs`.

| Satır | Kazanma | Evrim gördü | Evrim aldı | Tadil gördü | Tadil aldı | İlk Tadil (`t` med) |
| --- | --- | --- | --- | --- | --- | --- |
| Kısa, `ZIMMET=0` | %44 | %15 | %10 | %22 | %20 | 430 |
| Kısa, `ZIMMET=es` | %45 | **%33** | %27 | %27 | %22 | 324 |
| Tam, `ZIMMET=0` | %17 | %11 | %9 | %20 | %19 | 384 |
| Tam, `ZIMMET=es` | %27 | **%28** | %22 | %27 | %23 | 258 |

Persona kırılımı (kazanma / kill / evrim run / Tadil gördü, 32'de):

| Persona | Kısa `0` | Kısa `es` | Tam `0` | Tam `es` |
| --- | --- | --- | --- | --- |
| Pınar | 11 / 847 / 5 / 10 | 14 / 1215 / 10 / 15 | 5 / 1707 / 5 / 10 | 14 / 2654 / 11 / 17 |
| Mahmut | 18 / 576 / 0 / 5 | 14 / 340 / 4 / 10 | 5 / 890 / 0 / 6 | 5 / 656 / 4 / 11 |
| İbrahim | 11 / 509 / 0 / 2 | 19 / 979 / 10 / 4 | 5 / 811 / 0 / 2 | 10 / 1315 / 4 / 2 |
| Serkan | 16 / 977 / 8 / 11 | 10 / 892 / 10 / 6 | 7 / 1686 / 7 / 7 | 5 / 1586 / 9 / 5 |

Takılı koşu yok (kısa ve tam). Tam mesai kazanma (%17) kısanın (%44) çok altında; Öğle Arası 128/128 açılıyor. Bu
taban dengesi, Faz 3'ün işi değil; hafta 2+ zorluk eğrisiyle birlikte ayrı bakılır.

**E6 kabulü (yeniden): tuttu.** `ZIMMET=es` kısa evrim gördü %33 (≥ %25), tamda %28. `ZIMMET=0` kazanma düşmedi
(%44; eski taban %29, tohum kaydığı için yalnız yön). Zimmet farkı: kısa +1 puan (gürültü), tam +10 (sınırda). Zimmet
satın alınan güç; Not merdiveni karşılar. Not 0–5 satırı bu tabanda tekrar edilmedi (açık).

**Adım 1b: canlı Tadil görünme oranı %20–27, eşiğin üstünde ama payı dar.** Alt güven sınırı (±8) %20'nin altına
iniyor. Kök persona: Tadil yalnız pilot 4 silahta (`latte`, `faks`, `atas`, `excel`); başlangıç silahı pilotta olan
Pınar (%31–53) ve Mahmut (%16–34) görüyor, İbrahim (Legacy, %6–13) ve Serkan (Kartvizit, %16–34, yalnız sonradan
alınan pilot silahtan) zayıf. Ortalama oranı eşik değil izin listesi düşürüyor.

**Öneri (kod değişmez): Tadil eşiği sv3 kalır.** sv3 → 2 önerilmez: (1) özel kart yuvası bir terfide tek; evrim
önceliği var ama sv2'de Tadil 3 terfi boyunca yuvayı tutar ve E6 (×4) başlangıç silahını zaten sv3–4'e hızlı itiyor;
Zimmet'le ilk Tadil `t` 430 → 324 erkene kaydı, yani eşik düşmeden görünürlük arttı. (2) Darboğaz eşik değil kapsam:
R18 kalan 7 silahı açınca İbrahim ve Serkan'ın başlangıç silahı listeye girer; pilot personaların oranı (%31–53)
tahmini ortalama %35–45 (ölçülmedi). **R18 sırası önerisi:** Kartvizit → **Legacy** → Kaşe → Çay → Yaka Kartı →
Post-it → Hallederiz (Legacy en düşük orana sahip personanın başlangıç silahı, öne alınır). Her dilimde bu tabloyu
tekrar: Tadil gördü düşmez, evrim gördü düşmez (E2 ile artar).

**Fazla Mesai (`MODE=overtime ENTRY=title`, kısa tempo, K=2,5, N=32 × 4):**

| Persona | Saat med (p25/p75) | 24:00 | Takılı |
| --- | --- | --- | --- |
| Pınar | 23:49 (20:00/23:50) | 6/32 | 0 |
| Mahmut | 21:50 (19:50/24:00) | 9/32 | 6 |
| İbrahim | 21:50 (18:50/24:00) | 9/32 | 10 |
| Serkan | 21:49 (19:50/22:00) | 4/32 | 0 |

Ölüm saati: s2 %33 · s3 %7 · s4 %28 · s6 %32. Saat süresi med (sn): 110 · 83 · 66 · 55 · 50 · 48 (s6 ≤ s1 × 1,6 tutuyor;
saatler kısalıyor, güç tırmanışı süreyi patlatmıyor). Boss TTK med: 21 → 12 sn. Takviye/koşu 2,1.
Hedef bantlar (`overtime-mode.md` §9): medyan saat 21:00–22:30 → tutuyor (Pınar 23:49 üstte); tek saatin ölüm payı
≤ %40 → tutuyor; persona yayılımı ≤ 1,5 saat → **tutmuyor** (Pınar 23:49 − Serkan 21:49 = 2:00; diğer üçü 1 dk içinde).
**Yeni bulgu:** 16/128 koşu takılı (Mahmut 6, İbrahim 10): 2400 sn üst sınıra kadar ne ölüm ne 24:00. Düşük hasarlı
persona + kaçan bot; boss ayaktayken saat XX:50'de durur, takviye yalnız horde süresine bağlı. Kök ölçülmedi (hangi
saatte takıldığı), Engineer'a devir: takılı koşunun saati ve boss canı tanı satırı; gerekirse boss evresine de takviye.

## 9. Engineer kabul ölçütleri ve bot kipleri (özet)

1. Her adım `npm run check` yeşil; yeni JSON `approved: false` iken oyun bugünkü gibi (bayrak testi), `?faz3` açar.
   Yeni kayıt alanları isteğe bağlı; her işte eski kayıt yükleme birim testi.
2. Bot kipleri (`balance.mjs`): `GRADE=0..5`, `ZIMMET=es|0`, `TWIN=esnek`, `EVOW=5|8`, `GOALS=all|log`, `CONTRACT=<id>`,
   mevcut `PICK=modA|modB`; çıktıya `kw:<silah>` medyanı. Ölçüm donmuş kopyada, N=16 × 4 persona, kısa + tam, gürültü
   ±6–8 puan (Faz 2 §9); sonuç bu belgeye "Ölçüm" notu (Bedo).

## 10. Pınar'a metin anahtarları (Narrative, Cenk onayı)

| İş | Anahtar | Adet |
| --- | --- | --- |
| R16 | `goals.<id>.t` (persona 6 hariç, mevcut ipuçları kalır) · `goals.tab` sekme adı · `goals.locked` kilitli kart etiketi · `goals.done` tutanak "yeni seçenek" satırı · `goals.seal.<id>` mühür adı | 28 + 1 + 1 + 1 + 5 = **36** |
| R17 | `upg.zimmet.name/desc` · `upg.esnek.name/desc` · `upg.twin.active` | **5** |
| R18 | `wd.<silah>.mods.a/b.name` + `.desc` (7 silah) | **28** (R18b +8) |
| R19 | `contract.<id>.name/desc` (4) · `contract.title` | **9** |
| R20 | `grade.<1..5>.name/desc` · `grade.badge` · `grade.open` (final tutanak satırı) | **12** |
| R21 | `daily.menu` · `daily.streak` · `daily.end.best` · `daily.end.same` | **4** |
| R22 | `dark.sys` (Bedo/sistem satırı, VT323) · `dark.quip.<pinar/mahmut/ibo/serkan>` | **5** |
| **Toplam** | | **99** (+8 R18b) |

Bu gece gereken: yalnız **R20 (12) + R17 (5) = 17**; kod onları beklemez (nötr id ile bayrak kapalı girer).
