---
title: Faz E etkili seçimler (gün kuralı değiştiren seçim, boss zaafı, ilişki sayacı)
owner: game-designer
status: draft
updated: 2026-12-03
---

# Faz E: etkili seçimler

Cenk (2026-12-02): "Diyalog seçimleri çok basit, neye etki ettiği belli değil, gidişatı etkilemiyor." Karar (plan
`docs/production/2026-12-02-core-loop-plan.md` Faz E): seçim o günün kuralını **belirgin** değiştirir; ilişki sayacı
(Murat Bey / Müdürler / Bedo) eşiklerde **kalıcı hediye** açar. Kaynak: Pınar'ın toplantı görüşü (öfkeli boss, Murat
dedikodusu → boss zaafı, sonuç butonda/HUD'da, günde ≤ 2 seçim, süre dolunca otomatik seçim yok), Serkan'ın ölçümü
`docs/qa/2026-12-02-dialog-bugs.md` §3. Sayılar Bedo'nun, metin Pınar'ın (§6), ekran Erhan'ın (§4), kod İbrahim'in (§7).
Bu belge `ulti-and-choices.md` §3'ün seçim kısmını geçersiz kılar (zamanlama ve "Lafı kes" mekaniği kalır).

## 1. 5N1K

| | |
| --- | --- |
| Ne | Sahne başına dört seçenek (Dinle, A, B, Lafı kes), her biri o günün kuralını tek, görünür eksende değiştirir; 3 eksenli ilişki sayacı; boss zaafı |
| Neden | Bugün en büyük etki boss canında ±%8, çayda +8 can; çoğu oyuncuya hiç gösterilmiyor; gün ötesine kanca yok (QA §3) |
| Kim | Bedo · Pınar (metin) · Erhan (buton, kural kartı, çip, tutanak) · İbrahim (kod, B1–B5 düzeltmeleri önkoşul) · Cenk (önizleme) |
| Nerede | `choices.json` (fx yeniden), `choices-fx.ts`, `bosses.ts` (zaaf, öfke), `save.ts` (`rel`, `gifts`), `ui/choice-panel.ts`, `effect-chips.ts`, tutanak |
| Ne zaman | B1–B5 (diyalog hataları) canlıda; bu belge → Pınar metin → İbrahim → kapı + playtest kaydı → Cenk önizleme |
| Nasıl | Bot `CH=` kipi + yeni `REL=` kipi; T23 playtest kaydında seçim dağılımı |

## 2. Sahneler ve seçenekler

**Kurallar.**
- **Günde en çok 2 seçim:** sabah Murat Bey (10:30) her gün; öğleden sonra **tek** sahne: Pazartesi, Çarşamba, Cuma
  boss öncesi (Pzt–Çar 16:30 Bedo, Cuma 17:30 GM); Salı, Perşembe müdür (15:00 Performans Müdürü). Öbür sahne seçimsiz
  oynar (bugünkü gibi ara sahne).
- **Süre dolunca otomatik seçim yok:** "Dinle" artık düğme. Süre dolarsa nötr: etki yok, ilişki değişmez, tutanakta
  "Cevap vermedin." Cevap penceresi 3,5 sn → 5 sn (okuma; QA §2.2 ve yeni etki satırı).
- **"Görünür ama ezici değil" bandı** (eski ±0,05 tavanı yerine): her seçenek **tek ana eksende** etki; oyun ekseni
  ×0,8–×1,3 (can, hız, hasar, kalabalık), prim ×0,9–×1,5, ulti +0–30. Kazanma etkisi seçenek başına ±10 puan içinde
  (ölçüm §5). Her seçeneğin bir bedeli ya da bir karşılığı var; "bedava en iyi" seçenek yok.
- **Etki o gün**, ilişki sayacı **kalıcı** (§3).

### 2.1 Murat Bey (10:30, her gün)

| Seçenek | Gün kuralı | İlişki |
| --- | --- | --- |
| Dinle | **Dedikodu:** günün sıradaki ilk boss'unun zaafı bugün açık (§2.4); fısıltı boss'tan 10 sn önce o boss'a özel satırla | Murat +1 |
| A (teşekkür) | **Çay günü:** Murat bugün bir ziyaret fazla gelir; çay iyileşmesi ×1,3 | Murat +1 |
| B (masama bırak) | **İş günü:** puan ×1,1 bugün; Murat çayı bırakır, fısıldamaz | — |
| Lafı kes | **Küs:** bugün çay yok; karşılığında ulti +30 hemen ve hız ×1,1 (12:00'e kadar) | Murat −1 |

### 2.2 Müdür (15:00 Performans Müdürü; Salı, Perşembe)

| Seçenek | Gün kuralı | İlişki |
| --- | --- | --- |
| Dinle | **Sakin müdür:** Performans Müdürü bugün bant saldırısı yarıya; prim ×0,9 | Müdürler +1 |
| A (bakarım) | **Ek iş:** 15:00–18:00 kalabalık ×1,2; prim ×1,25 | Müdürler +1 |
| B (benim işim değil) | **Hesap sorulur:** kalabalık ×0,85; Performans Müdürü öfkeli (§2.3) | Müdürler −1 |
| Lafı kes | **Toplantı kesildi:** Performans Müdürü giriş kalkanı yok, ilk darbe %10; ulti +20; prim ×0,9 | Müdürler −1 |

### 2.3 Boss öncesi (16:30 Bedo Pzt/Çar; Cuma 17:30 GM)

| Seçenek | Gün kuralı | İlişki |
| --- | --- | --- |
| Dinle | **Sakin:** boss hasarı ×0,85; boss canı aynı | Bedo +1 (GM'de Müdürler +1) |
| A (uzlaş) | **Pazarlık:** boss canı ×0,9, prim aynı | — |
| B (karşı çık) | **Öfkeli boss** (Pınar): canı ×1,3, hasarı ×1,2, öfkeli evreden başlar; devirirsen prim ×1,5 | Bedo −1 (GM'de Müdürler −1) |
| Lafı kes | **Kesik:** giriş kalkanı yok, ilk darbe %8, ulti +25; boss hızı ×1,15 | Bedo −1 (GM'de Müdürler −1) |

**Öfkeli** (B ve müdürde B): boss halkası kırmızı, boss adının yanında öfke ikonu; Bedo öfkeli evresi zaten var
(mermi halkası), GM yarı can altı halkası baştan; Performans Müdürü bandı iki şerit. Prim ×1,5 yalnız devirirsen
(çekilir ya da ölürsen yok): risk görünür, ödül net.

### 2.4 Boss zaafı (Murat dedikodusu açar; ilişki hediyesi kalıcı açar)

Zaaf = boss'un zaten gösterdiği bir hazırlık anından sonra **1,5 sn hasar ×1,6 penceresi**. Yeni ekran dili gerekmez:
oyuncu bugünkü uyarıyı (yay, çizgi, şerit) görür, zaaf açıkken uyarının bitişinde boss halkası sarı yanıp söner.

| Boss | Saat | Zaaf anı (mevcut uyarıya bağlı) | Pencere |
| --- | --- | --- | --- |
| Hayro Şef (`kuyruk`) | 12:00 | kepçe dolarken durur; kepçe vuruşundan sonra | 1,5 sn × 1,6 |
| Performans Müdürü (`can`) | 15:00 | not yelpazesini attıktan sonra (nişan çizgileri kaybolunca) | 1,5 sn × 1,6 |
| AI Ajan Bedo (`bedo`) | 16:30 | sakin evrede prompt dizisini bitirince ("işleniyor") | 1,5 sn × 1,6 |
| Genel Müdür (`gm`) | 17:30 | atılma şeridinin sonunda (duvar, nefes) | 1,5 sn × 1,6 |
| Son Dakika Müdürü (`m55`) | 17:55 | çağırdığı takvim devrilince | her takvim m55'in canından %4 düşer (saat durdurma kalır) |

Zaaf yalnız o gün ve yalnız dedikodusu yapılan boss için (Murat ilişki hediyesi +6 hepsini açar, §3). Kalkan (ilk 6 sn)
zaafla birlikte de geçerli. Denge: güçlü profilde boss süresini ~%15–20 kısaltır (zaaf pencereleri boss yaşamının
~%30'u); ölçüm §5.

## 3. İlişki sayacı

Üç eksen, kalıcı (günler ve haftalar boyu), seçimle ±1: **Murat Bey**, **Müdürler** (Performans Müdürü, GM, Son
Dakika Müdürü), **Bedo**. Aralık −5…+10. Günde en çok 2 seçim → bir eksende tutarlı oyuncu +3'e ~1 haftada, +10'a ~4–5
haftada varır.

| Eksen | +3 | +6 | +10 | −3 (soğukluk; bedel + karşılık) |
| --- | --- | --- | --- | --- |
| Murat Bey | **Demlik:** her mesai ilk çay +20 can | **Kulak:** günün ilk boss'unun zaafı her gün açık | **Murat Bey açılır** (gizli karakter; Cenk kararı, §8) | Fısıltı yok; her sabah ulti +10 |
| Müdürler | **Esnek saat:** Son Dakika Müdürü süre sınırı 35 → 25 sn | **Torpil:** hafta primi +%10 | **Kıdem:** Cuma GM %50 yerine %25 güçlü | Performans Müdürü her gün öfkeli (can ×1,15, devirince prim ×1,2) |
| Bedo | **API anahtarı:** ulti dolum +%10 | **Erken erişim:** Bedo sakin evrede başlar ve daha geç öfkelenir (yarı can → %35) | **Ajan:** günde bir kez terfi kartlarını yeniden çek | Bedo öfkeli başlar; devrilince iki zarf |

Kurallar: hediye eşik geçildiğinde açılır ve **eşik altına düşse de kalır** (kalıcı); −3 soğukluk −2'ye çıkınca kalkar.
Hediye açılışı tutanakta ve Sicil'de; o mesai başında kısa "YENİ: Demlik" kartı.

**Kayıt alanı ve göç:** `Save.data.rel = { murat, mudur, bedo }` (sayı, varsayılan 0), `Save.data.gifts: string[]`
(açılan hediye id'leri). Eski kayıtta yok → 0 ve []; eski `tutum` sayacı Sicil'de kalır, `rel`'e çevrilmez (eski seçimler
etkisizdi, geçmişe hediye dağıtmayız). Birim testi: eski kayıt yükleme, sınır (−5/+10) kırpma, NaN koruması.

## 4. Oyuncuya gösterim (Erhan'a not)

| Yer | İçerik |
| --- | --- |
| **Buton** | iki satır: üstte cevap cümlesi (Pınar), altta etki satırı (işlev, ikonlu): "Boss öfkeli · devirirsen prim ×1,5", ilişki ikonu ve ± ("Bedo −1"). Dinle de düğme; süre çubuğu düğmelerin altında. |
| **Kural kartı** | seçimden sonra 2 sn "BUGÜNÜN KURALI" kartı (gün kuralı kartıyla aynı dil): başlık + tek satır etki |
| **HUD çipi** | `effect-chips.ts`'e SEÇİM çipi: ikon + kısa etki (gün boyu); öfkeli boss boss adı yanında ikon; zaaf açıkken boss halkasında sarı işaret |
| **Tutanak** | "Seçim: Bedo öfkeli → devrildi, prim ×1,5 (+₺X)" · "Murat Bey +1 (3/6 · Demlik açıldı)" · süre dolduysa "Cevap vermedin." |
| **Sicil** | "Tutum" kutusu yerine üç ilişki çubuğu (−5…+10, eşik çentikleri) ve açılan hediyeler |

Konuşan adı ve portre (QA §3 süreklilik), B6 boss kartı süresi ayrı UX işi.

## 5. Ölçüm planı

- **Bot** (`balance.mjs` `CH=listen|a|b|cut|none`, `none` = süre doldu): her sahne × seçenek, kapı `--full` satırları;
  kabul: seçenek başına kazanma farkı nötre göre ±10 puan içinde, en az bir oyun ekseninde ±%15'ten büyük ölçülebilir
  etki (boss süresi, alınan hasar, kalabalık), prim farkı tutanakta.
- **Öfkeli boss:** güçlü profilde devirme oranı ≥ %60, orta ≥ %35; prim beklentisi (oran × 1,5) nötrden yüksek ama
  kazanma −10 puandan fazla düşmüyor.
- **Zaaf:** güçlü profilde boss süresi −%15–20; zayıfta devirme oranı +10 puan.
- **İlişki:** yeni `REL=murat:+|mudur:-|…` kipi kayıt üstünde N gün koşar (`GOALS=log` gibi kayıt taşır); eşiklere varış
  günü medyanı: +3 ≤ 7 gün, +6 ≤ 15, +10 ≤ 30 (tutarlı oyuncu).
- **Playtest (T23 kaydı):** seçim dağılımı (hiçbir seçenek < %10 ya da > %50), süre dolma oranı ≤ %15, Cenk'in "neye
  etki ettiği belli" cevabı (önizleme).

## 6. Metin anahtarları (Pınar; onay akışı)

| Anahtar | Adet | Not |
| --- | --- | --- |
| `choices.<sahne>.<seçim>.say` (cevap cümlesi; 3 sahne × 4, persona sesi gerekirse `@persona:`) | 12 (+ persona çeşitlemesi) | mevcut A/B satırları yeni etkiye uymuyorsa yeniden |
| `choices.<sahne>.<seçim>.react` (NPC tepkisi) | 12 | Lafı kes tepkisi artık gerçek kesintiye (B1 düzeldi) |
| `choices.<sahne>.<seçim>.fx` (etki satırı, işlev) | 12 | espri yok, Erhan biçimi |
| `choices.rule.<sahne>.<seçim>` (kural kartı başlığı + satır) | 12 × 2 | gün kuralı dili |
| `boss.<tip>.gossip` (Murat dedikodusu, boss başına) | 5 (+ persona hitabı) | fısıltı bannerı bugün genel |
| `boss.<tip>.angry` (öfkeli giriş satırı) | 3 (can, bedo, gm) | |
| `rel.<eksen>.name` · `rel.<eksen>.<eşik>.name/desc` | 3 + 3 × 4 × 2 = 27 | hediye adları mizah sayılır |
| `rel.<eksen>.<eşik>.toast` (hediye açıldı satırı) | 12 | |
| `choices.timeout` ("Cevap vermedin.") · tutanak satır biçimleri | 1 + 3 | işlev |

Toplam ~110 satır (çoğu kısa). Ölü veri temizliği: `choices.json` boss metinlerinde ulaşılmayan `can/kuyruk/m55`
anahtarları ve `text.cut` (QA §3).

## 7. Engineer iş listesi (İbrahim)

1. `choices.json` yeni `fx` alanları: `tea` (ek ziyaret), `heal`, `xp`, `spd` + `spdUntil`, `bar`, `gossip`, `crowd`
   (saat aralığı), `pay`, `bossCalm` (bant/saldırı yarı), `bossAngry` { hp, dmg, payOnKill }, `noShield`, `firstHit`,
   `bossDmg`, `bossHp`, `bossSpd`, `rel` { eksen: ±1 }. `stackFx` + `applyChoice` genişler.
2. Günde 2 sahne: öğleden sonra sahnesi gün başına (`scenes.<s>.days`), öbürü seçimsiz.
3. Dinle düğmesi; süre dolunca nötr (`record` yazmaz); `answerMs` 3500 → 5000.
4. Boss zaafı: `bosses.ts`'te 5 boss için zaaf anı olayı (mevcut uyarı bitişleri) + `weakUntil`; `hit()` içinde ×1,6;
   m55 takvim devrilince %4; halka işareti (Erhan).
5. Öfkeli boss: can/hasar/başlangıç evresi + devirince prim (tutanak satırı).
6. İlişki: `Save.data.rel`, `gifts`; eşik kontrolü gün sonunda (`applyDayEnd`); 12 hediyenin etkileri (mesai başında
   `recompute`/`dfx`); göç birim testi.
7. Gösterim: buton etki satırı, kural kartı, SEÇİM çipi, tutanak satırları, Sicil ilişki çubukları (Erhan'ın ekranı).
8. Bot: `CH=none`, `REL=` kipi; kapı satırına seçim kolu (`--choices`) ya da ayrı ölçüm.
9. Murat +10 (gizli karakter) Cenk kararına kadar kapalı (`gifts` id'si ayrılır, etkisi yok).

## 8. Açık sorular (Cenk)

1. Murat Bey ilişki +10 = gizli karakter açılışı olsun mu (CLAUDE.md: mentor/gizli karakter/çaycı)?
2. Öğleden sonra sahne dönüşümü (Pzt/Çar/Cum boss, Sal/Per müdür) mi, yoksa oyuncu iki sahneden birini mi seçsin?
3. Soğukluk (−3) bedelli hediyeler kalsın mı, yoksa ilişki yalnız pozitif mi açsın?
