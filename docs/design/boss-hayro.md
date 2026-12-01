---
title: Urfalı Hayro Şef — 12:00 boss tasarımı (eski Yemekhane Kuyruğu)
owner: game-designer
status: draft
updated: 2026-12-01
---

# Urfalı Hayro Şef

Cenk: "Yemekhane Kuyruğu adlı boss olmaz, Urfalı Hayro Şef olsun. Kilolu olsun." 12:00 boss'u artık bir kişi: yemekhanenin şefi. Kuyruk onun arkasında, tabldot sırası olarak kalır.

## Karar: id `kuyruk` korunur (göç yok)

- `kuyruk` ~30 dosyada anahtar: kayıt (`save.ts` boss karnesi `stats.boss[type]`, görülen boss listesi), `agenda.json` `boss.kuyruk.hp`, `events.json` mid/type, `bossq/bossc/dialog/choices/mid/lose`, `bossArt.ts`, atlas kare adı `kuyruk_*`, testler (`day.mjs` intro sırası, `agenda.test`, `content.test` BOSSES).
- `hayro`'ya göç = kayıt göçü (eski karne kaybolur ya da göç kodu gerekir) + 30 dosya + atlas yeniden adlandırma; kazanç yalnız iç ad. Risk/kazanç oranı kötü.
- Görünen her şey (ad, tip, replik, sprite) veri/sanatla değişir; iç id oyuncuya hiç görünmez. Gerekirse ileride tek ADR ile topluca göç edilir.

## Mekanik

**Kuyruk kalır, şefe bağlanır.** Baş = Hayro Şef (yürür, `walk`). Segmentler (`kseg`) = tepsisiyle sırada bekleyen çalışanlar; şefin yürüdüğü izi takip eder (mevcut `path` mantığı aynen). Şef ölünce sıra dağılır (segmentler ölür). "Kuyruğu kes, başını vur" çekirdeği kalır: kuyruk kalkan, asıl hedef şef.

| Saldırı | Ne zaman | Sayılar | Uyarı (TELL) | Kalıp |
| --- | --- | --- | --- | --- |
| Sıcak tepsi yelpazesi (mevcut) | her 4,5 sn | 3 tepsi, ±0,3 rad, hız 48, 8 hasar, ömür 4 sn | 0,6 sn sarı 3 nişan çizgisi (var) | `walk` + `shoot('tray')` |
| Kepçe savurma (yeni) | oyuncu ≤ 46 px ise, bekleme 6 sn | 0,6 sn durur, sonra önünde 100° yay, r 42, 12 hasar (tek vuruş) | durduğu sürece zeminde sarı dolgu yay | `wind` → anlık yay testi |
| Porsiyon alanı (yeni) | can < %50, her 7 sn, aynı anda en çok 1 | oyuncunun o anki yerine r 22 daire; 0,8 sn sonra içindeyse 10 hasar | 0,8 sn daralan sarı halka | `Band` benzeri zemin alanı |

- Kepçe yakın dövüşü cezalar (şefe yapışma), porsiyon ikinci yarıda hareket ettirir; tepsi uzaktan baskıyı sürdürür. Üç saldırı üç mesafeyi kapsar.
- Kilo mekaniğe girmez: hitbox `r` 11, hız 17 aynen; kilolu görünüm yalnız sprite ve büst.

## Sayılar (güç bandı: mevcut kuyruk)

| Alan | Şimdi | Hayro | Not |
| --- | --- | --- | --- |
| `ed.kuyruk` hp / spd / dmg / r / sc | 500 / 17 / 16 / 11 / 1,5 | aynı | kısa mesai ×0,6 → 300 (var) |
| `kseg` hp / dmg | 55 / 8 | aynı | 12 segment, Çarşamba 24 |
| Boss kaynaklı oyuncu hasarı | düşük (denetim 2026-12-01) | +%0–40 hedef | kepçe + porsiyon ekler |

## Çarşamba: kuru fasulye günü (`dayrule` `car`)

Kural aynı: kuyruk iki kat (24 segment). Ek kural yok (ölçülmeden zorluk eklenmez). Seçenek B (ölçüm sonrası, Cenk onayıyla): porsiyon alanı Çarşamba ilk andan açık.

## Intro ve öğrenme

- Intro kartı: ad `URFALI HAYRO ŞEF` (Cenk onaylı ad), tip satırı önerisi "Kuyruğu kes, şefi vur. Kepçeye yaklaşma." (Narrative onaylar).
- Oyuncu nerede öğrenir: intro tip satırı; her saldırının zemin uyarısı; ilk kepçe vuruşunda ilk-kez ipucu (`hints.json`, tek satır, ör. "Kepçe yakına savrulur. Mesafeni koru.").

## Engineer'a uygulama notu

- `bosses.ts` `bossAI` `kuyruk` dalı: `e.ladleT` (6 sn bekleme), `e.windT` (0,6); oyuncu ≤ 46 px ve `ladleT ≤ 0` ise `'wind'` döndür, bitişte yay testi (açı farkı ≤ 50°, mesafe ≤ 42) → `s.hurt(12)` eşdeğeri. `e.portT` (7 sn) yalnız `hp < maxhp*0,5`; zemin alanı GM/Can bant dizisine benzer yeni kısa dizi ya da `Band` + `r` alanı.
- `drawBossTells`: kepçe yayı (wind süresince) ve porsiyon halkası (0,8 sn), renk `BOSSC.kuyruk` `#ffd84d`.
- Ölünce segment temizliği (`GameScene.ts:1297`) ve `bossKick` aynen. Üst yorum tablosunu güncelle.
- Sanat (Artist): atlas `kuyruk_*` kareleri kilolu şef (önlük, şef şapkası, kepçe), `kseg_*` tepsili çalışan; `bossArt.ts` `kuyruk()` büstü şef. Kare adları değişmez.

## Kabul ölçütleri

1. id `kuyruk` her yerde aynı; `npm run check` yeşil, `day.mjs` "12 segment izi" ve intro sırası testleri değişmeden geçer.
2. Intro kartında ad `URFALI HAYRO ŞEF`; tip satırı `bossq.kuyruk.tip`ten.
3. Kepçe yalnız oyuncu ≤ 46 px iken başlar; şef 0,6 sn durur, uyarı görünür; dışarıdaki oyuncu hasar almaz; 6 sn'den sık olmaz.
4. Porsiyon yalnız can < %50; en çok 1 açık alan; uyarı 0,8 sn; hasar bir kez.
5. Ölçüm (donmuş worktree, iki persona): `P=pinar N=32 K=2.5 npm run game:balance` ve `P=mahmut ...`, önce/sonra. Boss süresi ±%15, boss kaynaklı hasar +%0–40, kazanma oranı farkı gürültü payında (±1,96·√(p(1−p)/N)). Dışındaysa önce kepçe hasarı 12→10.
6. Yeni/değişen metinler Narrative onayına kadar `approved:false`.

## Narrative'e (Pınar) metin anahtarları

Kural: mizah menü, porsiyon, sıra düzeni, tabldot bürokrasisi üzerine; Urfa'ya, kiloya, şivelere espri yok.

- `ed.json` `kuyruk.name` → `URFALI HAYRO ŞEF` (ad Cenk'ten; yalnız yazım kontrolü)
- `bossq.json` `kuyruk.tip` + `lines` (11 satır, "usta/kebap/döner" → Hayro sesi)
- `events.json` t 300 `quote`
- `dialog.json` `kuyruk.low` / `kuyruk.lvl`
- `choices.json` `kuyruk` sahnesi (open/cut/listen/opts/interrupt) ve Murat'ın kuyruk satırı (sat. 53)
- `mid.json` `kuyruk` (10 persona, "döner bıçağı" → kepçe) ve `kuyruk_again`
- `lose.json` `kuyruk`; `dayrule.json` `car.rule` ("Yemekhane Kuyruğu iki kat uzun" → Hayro Şef'in sırası)
- `agenda.json` sat. 74 ("şefi kimse görmedi" artık çelişiyor)
- `codex/build.ts` `kseg` etiketi (metin Narrative, kod Engineer); `quip/reply/say` içindeki 23 kuyruk göndermesi gözden geçirme
- Yeni: `hints.json` kepçe ilk-kez ipucu (1 satır); havuz hedefi: `bossq.kuyruk.lines` ≥ 11 kalsın
