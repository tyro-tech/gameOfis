---
title: Faz 1 ekran şartnamesi — sayılı kart, reçete, ilk-kez ipucu, tutanak ve Aynı Gün Tekrar (R2, R3, R4)
owner: ux-designer
status: draft
updated: 2026-12-01
---

# Faz 1: kart, ipucu ve tekrar ekranları

Kaynak: [roadmap §1](../production/roadmap.md) R2-R4; Cenk kararları K1 (tarif ilk keşfe kadar "?", eş pasif ikonu görünür) ve K11 ("Aynı Gün Tekrar" birincil). Kod yok, yalnız şartname; gerçek kod `UIScene.ts` (kart `showCards`, mola `showPause`, tutanak `showOver`) ve `ServiceRecordScene.ts` okunarak yazıldı. Tüm px **CSS px** (`uiCamera` DPR ile büyütür). Cihazlar: iPhone 17 **402×874** (`sa` üst 47, alt 34) ve PC **1280×800**. Kart/panel genişliği iki cihazda da sabit: kart `cw = 380` (402'de 370, `W−32`), panel `390` (402'de 378). PC'de yalnız dikey boşluk fazla; yatay düzen değişmez. Çakışmadığı kanıtlı olanlar: ONAY damgası sütunu ve kart eğilmesi [2026-12-01-ulti-a.md](playtests/2026-12-01-ulti-a.md) bulgu 1 ve 4'ten.

## R2.1 Sayılı kart (84 px kart, mevcut düzen korunur)
| Parça | Şart |
|---|---|
| Başlık satırı (y −24, 17 px) | Değişmez; sağda rozetler. |
| Açıklama | **1 satır**, 13 px (Büyük yazı 15), y −8, genişlik `cw−136`. Sığmazsa 11,5 px'e iner, yine sığmazsa kesilmez: sayı satırı yaşar, açıklama `…` ile biter. |
| **Sayı çipi** (yeni) | Koyu çip `#1b1724`, yükseklik 20, sol 62 (ad/açıklama hizası), y +14…+34, 12,5 px kalın, **yeşil `#5be0a3`** (koyu zeminde 9:1; renkli kartta kontrast çipten gelir). Genişlik ≤ `cw−152` (damga sütunu `cw/2−80`'den başlar; çip ONAY damgasına 0 px değer). Çip kartın alt kenarından ≥ 8 px içerde (R7 renk şeridi alt 4 px'i alacak, çakışmaz). |
| Çip biçimi | Pasif: `+%12 → toplam +%36` (SV1: `+%12`). Silah: `Hasar 6 → 8 (+%33)`, aralık varsa ikinci parça `Alan 24 → 28`; sığmayan parça düşer, hasar kalır. Evrim kartı: `Hasar 10 → 14`. Özel hak sayısı yoksa çip yok. Bu satır asla yalnız renk değildir: oklar ve rakam. |
| Büyük yazı | Kart 100 px, adım 116 (402'de 3 kart y 311…543, hâlâ alt 34 güvenli alanı aşmaz). |
| Eğilme/damga | `CARD_LIFT` 1,3°/1,02 ve `STAMP_COL` aynen; ONAY damgası sağ sütunda y +14. Evrim kartında damga yok (dünyada ONAYLANDI), çip var. |
**Veri açığı (engineer):** pasifte sayı yalnız `desc` metninde; `pd.json`'a `{stat, per, unit}` gerekir (6 pasif, toplam her SV'de `per×SV`). Silahta `dmg[]` ve `r[]` var, yeterli. Kural `numLine(o)` tek saf fonksiyon (birim testi).

## R2.2 "Evrime 1 adım" rozeti
Mevcut `⤴ EVRİM` rozeti (turuncu `#ffa24d`, 10 px) **"⤴ EVRİME 1 ADIM"** olur: tek rozet, kartın tek turuncu rozeti (EVRİM etiketi evrim kartına). Başlık alanı < 110 px'e düşerse (YENİ ile yan yana, 402) rozet **"⤴ 1 ADIM"**'a kısalır; başlık ≥ 12 px kalır. Evrim adayı ikinci olarak **envanter şeridinde** (R3.2) turuncu çerçeve alır.

## R2.3 Molada reçete satırı
Konum: "Bugün" bloğundan sonra, ızgara (`kitGrid`) üstünde; başlık "REÇETELER" 10 px 800 muted + sağda "evrim SV 4". Satır **36 px**: `[silah 28] + [eş pasif 28] → [sonuç 28]` + sağda 11 px "SV 2/4".
- **Sonuç (K1):** o evrim `evoSeen`'de yoksa **"?"** kutusu (28, kesik çizgili `#6b6480`); keşfedilmişse ikon + ad (12 px kalın). **Eş pasif ikonu her zaman görünür.**
- Pasif elde: tam renk + 2 px yeşil alt çizgi; yok: alfa 0,45 + kesik çerçeve (renkten bağımsız: çizgi tipi ayrışır).
- Yalnız tarifi olan ve evrimleşmemiş silahlar; **evrime en yakın üstte** (SV yüksek, pasif elde). En çok **4 satır** (146 px); fazlası "+2 reçete daha" (11 px). Dikey bütçe: 402'de mola ≈ 640 px < 793 kullanılabilir; sığmazsa satır sayısı 3, sonra 2'ye iner.
- Dokunulmaz (bilgi satırı); PC'de odak sırasına girmez.

## R2.4 Sicil: keşfedilen evrimler
`ServiceRecordScene`, "Karakterler" ile "Boss karnesi" arası, yeni bölüm (adı narrative; geçici "Onaylı Prosedürler"), sağda sayaç "7/16" (RED 10 px, "AÇIK DOSYA" stili). Satır **44 px**, içerik genişliği 354: `[w 24]+[p 24]→[sonuç 28]` + ad 12 px 800; alt satırda `evos.json` `txt` 11 px muted tek satır `…`. Yalnız keşfedilenler; kalan tek **kesik çizgili satır** "+9 prosedür henüz onaylanmadı" (`? + ? → ?` yazılmaz, spoiler ve gürültü yok). En kötü hâl 16×44 = 704 px, `ScrollArea` taşır. Veri: `Save.data.evoSeen: string[]` (evrim `to` kimlikleri), `evoCeremony`'de yazılır; mola ve Sicil aynı kaynağı okur.

## R3.1 İlk-kez ipucu toast'ı
Tek yuva, tek kuyruk (`uTip`/`hint` birleşir):
| Kural | Değer |
|---|---|
| Yer | Alt orta, merkez `y = H−140−sa.bottom` (402: 700), 14 px 700, çip `#000000aa` + 1 px `#ffd84d` çerçeve (başka yazıdan ayrışır), 2 satıra kadar, genişlik ≤ `W−32`. Ulti düğmesi x 314–394, y 748–828: toast 729'da biter, düğmeye değmez. PC: aynı formül (800 → 660). |
| Öncelik | Banner (3,4 sn) > ulti toast'ı (dünya yazısı, bu yuvada değil) > ipucu. İpucu **banner varken bekler** (banner, kart, mola, ara sahne, tutanak ya da eğitim varken); overlay açılırsa anında gizlenir. |
| Kuyruk | Bir seferde bir; FIFO, en çok 3 bekleyen, aynı kimlik tekrar girmez; araya 800 ms boşluk. |
| Süre | `3,2 sn + (harf−30)×40 ms`, 2,8–4,5 sn; yalnız görünürken işler; 150 ms girer, 250 ms söner. Bayrak (`Save.data.tips`) **1 sn görününce** yazılır, kesilen ipucu kaybolmaz. |
| Dokunma | Pointer-through: joystick'i çalmaz; kapatma yok. Boss halkası ipucu boss kartı kapandıktan 1,2 sn sonra. |
Overlay içinde doğan ipuçları (ilk evrim adayı, ilk lanet) toast değil, o ekranda **tek satır** (mevcut "terfi" ipucu gibi, başlık altı, 13 px `#c9c1f5`, y +36): ekranda en çok 1; çakışırsa ilk gelen, diğeri bir sonraki fırsata (bayrak yazılmaz). Kart `y0` zaten +36 payı taşıyor.

## R3.2 Etiketli envanter şeridi (karar: ikon + SV + renk şeridi, **metin etiketi yok**)
Neden: 28 px adımda okunur etiket (≥ 10 px, "Kırtasiye" ≈ 50 px) sığmaz; 12 öğe 402'yi aşar. Ad ve etiket zaten kartta, molada ve reçetede.
- Konum: HUD'un hemen altı, `y = hudBottom + 6` (402: 157…181), sol `M=10`. Ögeler 24×24 ikon (`iconImage`), adım 28; sıra: silahlar (≤ 6), 8 px boşluk, pasifler (≤ 6) = en çok 344 px (402'de 382 içinde; PC aynı sol hiza).
- Her ikonun sağ altında SV (10 px Pixelify, 3 px kontur; evrim ★ turuncu). Altında **3 px renk şeridi**: silahta `tags.json` rengi (2 etiket: yarı yarıya), pasifte `#8fb8ff`. Evrime 1 adım kalan öğe: 2 px turuncu çerçeve (nabız yok).
- Şerit `hudBottom`'a +30 ekler (düşman balonu ve kart başlığı hesabı kayar; kart `y0 = 341`, 3 kart hâlâ ≤ 543). Alfa 0,9, arka plan çipi yok, dokunulmaz.
- Bağımlılık: etiket rengi R7 (`tags.json` var); R7 gelene kadar silahta şerit yok, pasifle aynı mavi çizgi.

## R4.1 Tutanak: sonraki hedef + büyük tekrar düğmesi
Sıra (yukarıdan): başlık, metin, 4'lü istatistik, prim, kasa, ızgara, **hedef bloğu**, düğmeler. Panel yüksekliği `bh = y + 122 + hedef`. 402'de beklenen ≈ 560 < 793; PC 800'de ≤ 620. Sığmazsa ızgara adımı 42 → 34.
| Parça | Şart |
|---|---|
| Hedef bloğu (58 px, 1 satırda; 2 satırda 75) | Üstte 1 px `#cfc6ae` ayraç; "SIRADAKİ HEDEF" 10 px 800 `#6b6480` (ls 1); satır 13 px 800 mürekkep, `inner` 342 genişlik; altında 8 px çubuk (zemin `#d9d0ba`, dolgu mavi `#3a66d6`, evrimde turuncu) + sağda 11 px "3/6". Kaynak sırası: **evrim yakın** (SV ≥ 2 silah + eş pasif eksik; sonuç K1'e göre "?"), **kilit** (`progress()`), **Sicil rekoru**. Her zaman tek hedef. |
| Birincil düğme | **52 px** (≥ 44), `inner` 342 genişlik, sarı `btn`, 16/800 + `reroll` ikonu. Kayıp: **"AYNI GÜN TEKRAR"** (eski YENİDEN BAŞVUR). Kazanç: "ERTESİ SABAH" 52, Hafta sonu: "HAFTA SONU" 52 (K11 yalnız kaybı etkiler). Final: "KAL · HAFTA 4" 52, "İSTİFA ET" 44. |
| İkincil | "Ana menü" **44 px** (şimdiki 42 ve İSTİFA 42 şartı kaçırıyor), koyu `btn2`. Aralık 12, alt pay 16: birincil merkez `bh−98`, ikincil `bh−38`. |
| Kaza koruması | Düğmeler 450 ms soluk (%60) ve pasif; ölürken panik dokunuşu yeni mesaiyi başlatmasın. |
| PC | Odak birincilde; Enter/Space = AYNI GÜN TEKRAR, Esc = Ana menü, Tab ikincile. |
Satır metni narrative'den (`lose.json` altı), Cenk onaylı; UX yalnız ≤ 2 satır ve ≤ 40 harf/satır ister. Damga (REDDEDİLDİ/ONAYLANDI, sağ üst, `cw/2−18`) ve metin hizası değişmez.

## Doğrulama ve açık
Bu belge ekran görüntüsüsüz şartname; uygulandığında 402×874 ve 1280×800'de önce/sonra alınır ve Büyük yazı açıkken denenir. Açık: pasif `per` verisi (engineer), `evoSeen` kaydı (engineer), hedef/reçete başlık metinleri (narrative), kazançta "Aynı Gün Tekrar" gösterilmemesi benim kararım (Cenk onayı).
