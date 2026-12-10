---
title: Faz D karakter kiti (imza silah, yakın silahlar, imza değiştirici, stat basamağı, slot 4)
owner: game-designer
status: draft
updated: 2026-12-11
---

# Faz D karakter kiti

> **Güncel durum (2026-12-10, Cenk):** tempo seçimi kalktı; gün tek tempoda (boss hariç 3 dk), tam mesai kodda yok (`dtkFull`, `pace.full` silindi, F6B). §8–§13'teki "kısa mesai" ölçümleri bugünkü tek tempoyu, "tam mesai" hedef ve tabloları tarihî kaydı anlatır; uygulanmaz.

Cenk onayı (`docs/production/2026-12-02-core-loop-plan.md` Faz D): imza silahı + yakın silahlar · slot 6 → 4 · terfi
kartlarının yarısı imza silahını değiştirir · her terfi persona stat'ına görünür bir basamak ekler. Kart yüzü ve
nadirlik sunumu Erhan'ın `docs/ux/faz-cd-ulti-promo.md` (K1, K5, K9). Sayılar Bedo'nun; kart adları ve açıklama
metni Pınar'ın (onay akışı, §6); kod İbrahim'in (§7). Ölçüm prototipi `design/faz-d` dalında (`data/kits.json`, yalnız
havuz ve slot; değiştirici kartlar ve stat basamağı ölçülmedi, tasarım).

## 1. 5N1K

| | |
| --- | --- |
| Ne | Persona başına silah kimliği (imza + 2 yakın + 1 yasak), imza değiştirici kartlar, terfi başı stat basamağı, 4 silah yuvası |
| Neden | sv 20'den sonra her persona aynı ortak çorbaya varıyordu; silah ölçek farkı persona yayılımını %25–75 yapıyordu (balance-spec §5c) |
| Kim | Bedo (sayılar, ölçüm) · Pınar (ad, açıklama) · Erhan (kart yüzü, K9) · İbrahim (kod) · Cenk (önizleme onayı, kritik) |
| Nerede | `wd.json` (imza değiştirici `mods`), yeni `kits.json` (kit + stat), `progression.ts` havuz, `GameScene.recompute` stat |
| Ne zaman | Bu belge → Pınar metin taslağı → İbrahim dilim dilim (havuz+slot, stat, değiştirici) → kapı → Cenk önizleme |
| Nasıl | Her dilim `balance:gate --full`; kabul §5 |

## 2. Kit tablosu

Kural: **imza** = başlangıç silahı, evrimi ve değiştiricileri yalnız o personada. **Yakın** = ortak havuzdan iki silah,
yeni silah teklif ağırlığı ×3 (temaya ve etikete yakın). **Yasak** = ortak havuzdan bir silah, o persona'ya hiç gelmez
(karakter çizgisi; mizahı Pınar yazar, kartta görünmez). Başka personaların imza silahları (Ice Latte, Faks, Legacy Kod,
Kartvizit) ortak havuzdan çıkar. Ortak havuz bugün 12 + 7 persona'ya özel → **8 ortak** (Ataş, Çay, Post-it, Kaşe, Yaka
Kartı, Excel, Sunum Lazeri, Kariyer Postu). Her persona'nın teklif havuzu: imza + 7 ortak (yakın ikisi ağır).

| Persona | İmza (evrim) | Yakın | Yasak | Stat basamağı (terfi başına, tavan) |
| --- | --- | --- | --- | --- |
| Ice Latte Pınar | Ice Latte (Venti) | Çay, Kariyer Postu | Kaşe | hız +%1 (tavan +%20) |
| EYT Mahmut | Faks (Telgraf) | Kaşe, Yaka Kartı | Sunum Lazeri | max can +2 (tavan +40) |
| Demirbaş İbrahim | Legacy Kod (Monolit) | Excel, Post-it | Kariyer Postu | bekleme −%1 (tavan −%20) |
| Hallederiz Serkan | Kartvizit (Altın Kartvizit) + Hallederiz | Kariyer Postu, Yaka Kartı | Excel | toplama menzili +%2 (tavan +%40) |
| Neyse Hale | Sessize Al (Rahatsız Etmeyin) | Post-it, Çay | Yaka Kartı | alınan hasar −%1 (tavan −%15) |
| Kurumsal Hüseyin | Gruba Yaz (Herkese Yanıtla) | Excel, Kaşe | Post-it | alan +%1,5 (tavan +%30) |
| Lodos Erhan | Lodos (Poyraz) | Sunum Lazeri, Ataş | Kaşe | boss'a hasar +%1,5 (tavan +%30) |
| Ajan Mehmet | Kopyalar (Ajans) | Yaka Kartı, Ataş | Kariyer Postu | boss mermisinden kaçınma +%0,5 (tavan +%10) |
| Sensei Timur | Avuç İçi (Tek Ders) | Çay, Kaşe | Sunum Lazeri | dururken hasar +%1,5 (tavan +%30) |
| Don Juan Nuri | Gül (Buket) | Kariyer Postu, Çay | Excel | hız +%1 (tavan +%20) |

Stat basamağı: kart seçiminden bağımsız, her puan terfisinde (zarf hariç) bir basamak; terfi ekranında unvan satırının
altında tek satır (`kit.<persona>.stat`, ör. "+1 can"). Faz A temposunda (kısa mesai, bugünkü tek tempo) gün sonu sv ~20 → tavanın yaklaşık
yarısı; eski tam mesaide ~28 → tavana yakındı (tarihî). Büyüklük: kart başına güç (balance-spec §5d, kart başı hasar hızı +%24–27)
yanında küçük ama her terfide görünür; tavan, sv 40+ Fazla Mesai'de patlamasın diye.

## 3. İmza değiştirici kartlar

Kural: **davranış değiştirir, sayı artırmaz.** Persona başına 3–4 kart; her biri mesaide bir kez alınır, aynı anda en
çok iki tanesi yürürlükte (üçüncüsü gelirse kart "biri yerine" sorar; İbrahim'in Tadil yer değiştirme akışı). Bugünkü
Tadil dalları (A/B) imza silahında değiştiricinin ilk ikisi olur; Tadil'in "A ya da B" kilidi imzada kalkar (ikisi
birlikte alınabilir), imza olmayan silahlarda Tadil bugünkü gibi. Teklif kuralı:

- **Kartların yarısı imzayla ilgili** (Cenk): terfi ekranında en az bir kart imza ailesinden (imza sv artışı ya da
  değiştirici); değiştirici, imza sv 2'den itibaren gelir, teklif ağırlığı imza sv artışıyla aynı.
- Nadirlik **DESTANSI** (Erhan §3.3 ile aynı; aşağıda §4).

Ad sütunu çalışma etiketi (işlev); kart adı ve açıklama metni Pınar'ın (§6). Mevcut onaylı Tadil adları korunur.

| Persona | Kart | Davranış |
| --- | --- | --- |
| Pınar · Ice Latte | m1 (mevcut Tadil A "Buzlu Zemin") | iniş yerinde ıslak zemin: basan yavaşlar, hasar alır |
| | m2 (mevcut Tadil B "Zincir Sipariş") | iki iniş, ikinci küçük |
| | m3 düz hat | bardak inmez, hat boyunca delerek uçar (kalabalık koridoru açar) |
| | m4 kalabalığa | hedef en yakın değil, en kalabalık nokta |
| Mahmut · Faks | m1 (mevcut A "Toplu Çekim") | itmez, toplar |
| | m2 (mevcut B "Hat Meşgul") | üç halka art arda |
| | m3 kâğıt yığını | halkanın geçtiği yerde 3 sn kâğıt yığını: düşman takılır |
| | m4 sersem halka | itme yok, sersemletme uzun (kontrol dalı) |
| İbrahim · Legacy | m1 (mevcut A "Geçici Çözüm") | iz uzun yaşar, birikir |
| | m2 (mevcut B "Gece Yaması") | iz yok, ayak dibinde patlama |
| | m3 bağımlılık | aynı iz üstündeki düşmanlar hasarı paylaşır (birine vurulan hepsine yayılır) |
| | m4 gecikmeli derleme | iz 3 sn sonra patlar |
| Serkan · Kartvizit | m1 (mevcut A "Hedefli Network") | önce boss'a |
| | m2 (mevcut B "Toplu Dağıtım") | iki kat kart |
| | m3 bumerang | kart menzil sonunda geri döner (iki geçiş) |
| | m4 bağlantı | isabet eden düşman 2 sn yanına geçer (Nuri yalakası gibi; boss hariç) |
| Hale · Sessize Al | m1 kalıcı halka | dalga yerine çevresinde sürekli sessizlik halkası |
| | m2 okundu | dalga bildirim düşmanlarını 1 sn dondurur |
| | m3 mermi sustur | dalga değdiği düşman mermilerini siler (boss mermisi dahil) |
| Hüseyin · Gruba Yaz | m1 geniş liste | zincir 3 → 5 kişi, büyüme yok (yayılma dalı) |
| | m2 son okuyan | zincirin son halkası patlar |
| | m3 cc | iletilen düşman 2 sn yavaşlar ve yanındakini de yavaşlatır |
| Erhan · Lodos | m1 duvara | savrulan düşman başka düşmana çarpınca ikisi de hasar alır |
| | m2 arka rüzgâr | rüzgârın geçtiği hat 2 sn oyuncuya hız verir |
| | m3 ters akım | rüzgâr boss mermilerini geri savurur |
| Mehmet · Kopyalar | m1 gölge | kopya yerinde durmaz, seni izler |
| | m2 yakma | kopya süresi bitince patlar |
| | m3 yem | boss kopyayı hedefler (2 sn) |
| | m4 hücre | iki kopya, yarı süre |
| Timur · Avuç İçi | m1 üçlü | tek darbe yerine aynı hedefe üç hızlı darbe |
| | m2 itme | sıçrama yok, hedef geri itilir ve sersemler |
| | m3 duruş | dururken darbe çevrede şok halkası çıkarır |
| Nuri · Gül | m1 hayran | büyülenen düşman 1 sn senin tarafına geçer |
| | m2 demet | koni atış (yelpaze) |
| | m3 yapışık | büyülenenler birbirine çekilir (toplanır) |

Denge kuralı (ölçüm §5): bir değiştirici kart, aynı silahın sv artışına göre güç puanında ±%15 içinde (Tadil'in R18
ölçüsü: `START=<imza> PICK=modA|modB`); "daha güçlü" değil "farklı". Sayı (yarıçap, süre) Bedo verir, kart metni sayı
taşımaz (Erhan "şu an → sonra" satırı gösterir).

## 4. Nadirlik, DESTANSI, toplu terfi tavanı (Erhan'ın soruları)

**Gerçek nadirlik verisi** (teklif payı, kapı `--full` orta + güçlü, 12 satır × 32 koşu, Faz A ayar turu `bd75b5a`):

| Tür | Teklif payı | Seçim/teklif | K9 nadirliği |
| --- | --- | --- | --- |
| silah + pasif (yeni ve sv artışı birlikte) | %64,7 | %33 | STANDART / NADİR |
| persona özel (perk) | %17,7 | %35 | DESTANSI |
| takaslı | %6,5 | %34 | NADİR |
| evrim | %6,3 | %28 | EFSANE |
| departman | %3,5 | %36 | NADİR |
| Tadil | %1,2 | %30 | DESTANSI |

1. **K9 onaylı** (nadirlik sunumda türetilir), bir düzeltmeyle: DESTANSI bugün tekliflerin ~%19'u (perk şansı 0,5),
   "destansı" için sık. `promo.perkChance` 0,5 → 0,3 ve imza değiştirici DESTANSI ile hedef: **DESTANSI ekran başına
   ≤ 1/3 ihtimal, EFSANE ≤ 1/6.** Gerçek nadirlik (değer çarpanı, Hades usulü Standart/Kıdemli/Direktör ×1/×1,5/×2) Faz D
   sonrası ayrı karar; o gelirse yalnız `rarityOf` değişir (Erhan K9).
2. **İmza değiştirici = DESTANSI:** evet. EFSANE yalnız evrim.
3. **Toplu terfi ×n tavanı: 3** (Danışman'ın 2 seçimi dahil). Faz A'da taban (`promo.gap`) ve taşan puan 0 ile kuyruk
   en çok 1 bekleyen terfi + zarf; ×3 güvenlik ağı. Fazla Mesai saat sonu paketi de 3'te kesilir (bugün en kısa aralık
   0,4 sn; balance-spec §5c).

## 5. Slot 4 ve havuz: ölçüm

Prototip (`design/faz-d`, `data/kits.json` `on 1`; yalnız havuz kuralı ve slot; değiştirici ve stat yok). Kapı `--full`,
yeni profiller, 4 ana persona × 8 tohum = 32 koşu/satır; taban = origin/main `0d3c8b0`. Orta + güçlü, 12 satır:

| Satır kümesi | Taban | Kit havuzu, slot 6 | Kit havuzu + slot 4 |
| --- | --- | --- | --- |
| Ortalama kazanma | %67 | %67 | %62 |
| Evrim / mesai, kısa (orta–güçlü aralığı) | 0,66–0,91 | 0,59–0,88 | 0,56–1,06 |
| Evrim / mesai, tam | 1,56–1,91 | 1,28–1,47 | 1,44–1,84 |
| sv5 silah, kısa / tam | 0–1 / 2 | 0–1 / 1–2 | 0–1 / 2–3 |
| Boss öğleden sonra medyan (sn) | 12–32 | | 14–37 (+1–5) |
| Persona yayılımı (kazanma farkı) | %0–75 | %25–63 | %13–75 |

- **Slot 4 güç frenidir, küçük:** ortalama kazanma −5 puan (gürültü ±4), boss süresi +1–5 sn. Kit havuzu tek başına
  kazanmayı değiştirmiyor; evrimi tamda düşürüyor (havuz daralınca eş pasif daha az geliyor), slot 4 bunu geri getiriyor
  (yuva az → aynı silahlar yükselir). Kabul (§5) tutuyor: evrim kısa ≥ 0,56 (hedef 0,8 orta: sınırda), tam ≥ 1,44.
- **Persona yayılımı çözülmüyor:** satır başı persona kazanmaları ör. kısa Pzt orta Pınar %50 · Mahmut %88 · İbrahim %63
  · Serkan %38. Kök imza silahın gücü (Faks ×3,9 evrim, Kartvizit ×10,7; balance-spec §3.3): havuz ve slot onu
  değiştirmez. Çare değiştirici kartlar (§3) ve imza ölçek bandı: `wd.json` imza silahları sv1 → sv5 ×4–6, evrim
  ×8–12 (Bedo, değiştirici dilimiyle birlikte ölçülür).
- Kapı ham verisi: `$TMPDIR/f8/gdBase`, `gdKit6`, `gdKit` (bu oturum).

**Kabul (İbrahim'in her dilimi, `npm run balance:gate -- --full`):**
- Havuz + slot dilimi: evrim/mesai orta ≥ 0,8 (kısa) ve ≥ 1,6 (tam); sv5 silah ≥ 1; kazanma §5d bantlarından ±10 puan
  içinde; persona yayılımı (`spread`) bugünden kötü değil.
- Stat basamağı dilimi: kazanma değişimi ≤ +10 puan (tavan); kart ekranında satır görünür (Erhan ekran görüntüsü).
- Değiştirici dilimi: kart başına ±%15 güç (Tadil ölçüsü, `START=<imza> PICK=…`); DESTANSI payı ≤ 1/3 ekran.
- Bot: yeni kip `KIT=1` gerekmez (veri açıkken bot rastgele seçer); `PICK=mod` değiştirici ölçümünde kullanılır.

**Kayıt göçü:** kayıtta silah listesi tutulmuyor (mesai içi); `goals` `maxW` sayacı (t_multitask need 4) slot 4 ile
erişilebilir kalır (tam yuvada biter, kolaylaşır: need 4 → 4 kalabilir, hedef "tam kadro" anlamına gelir). Sözleşme
Proje Bazlı `maxW 1` etkilenmez. Risk düşük; birim testi: eski kayıt yükleme + `maxW` 5–6 değerli eski sayaç bozmaz.

## 6. Metin anahtarları (Pınar; onay akışı: approvals → CEO ikinci göz → Cenk'e rapor)

| Anahtar | Adet | Not |
| --- | --- | --- |
| `kit.<persona>.m<n>.name` · `.desc` (yeni değiştiriciler) | 27 × 2 = 54 | Pınar 2, Mahmut 2, İbrahim 2, Serkan 2, Hale 3, Hüseyin 3, Erhan 3, Mehmet 4, Timur 3, Nuri 3; mevcut 8 Tadil adı kalır |
| `kit.<persona>.stat` | 10 | stat satırı biçimi ("+1 can"), espri yok, işlev etiketi |
| `kit.<persona>.yasak` (isteğe bağlı) | 10 | yasak silahın neden gelmediğine tek satır (Sicil/ansiklopedi; oyunda kartta görünmez) |
| `kit.ui.imza` · `kit.ui.swap` | 2 | kart bandı "İMZA" etiketi, "üçüncü değiştirici: biri yerine" sorusu (işlev) |

Sınır: kart adları mizah sayılır (deadpan, sistem/kurum hedefi, kimlik değil); yasak satırları gerçek marka/kişi içermez.

## 7. Engineer iş listesi (İbrahim)

1. `game/src/data/kits.json` (kesin biçim): persona → `imza`, `yakin[2]`, `yasak[1]`, `stat { key, per, cap }`;
   `sharedOut`; `nearW` 3. Prototip `design/faz-d`'de (havuz kuralı `progression.basePool`).
2. Havuz: yasak ve başkasının imzası teklif edilmez; yakın yeni silah ağırlığı × `nearW`; `promo.maxWeapons` 6 → 4
   (çağrı anında oku; prototipte `BAL.promo.maxWeapons`).
3. Teklif kuralı: ekranda en az bir imza ailesi kartı; değiştirici imza sv 2'den; mesaide bir kez; yürürlükte en çok 2
   (üçüncüde yer değiştirme akışı, Tadil'inkini kullan).
4. İmza değiştiriciler: `wd.json` imza silahlarının `mods`'u `m1..m4` olur (mevcut `a/b` → `m1/m2`, Tadil izin listesi
   imzada A/B kilidi olmadan); 27 yeni davranış `weapons.ts`'te (dilim dilim; önce 4 ana persona).
5. Stat basamağı: her puan terfisinde `kits.<p>.stat` +per (tavan); `recompute` içinde tek çarpan; terfi ekranı satırı
   (Erhan).
6. Nadirlik: `rarityOf` K9 + imza değiştirici DESTANSI; `promo.perkChance` 0,5 → 0,3.
7. Toplu terfi tavanı 3 (Danışman dahil); Fazla Mesai saat sonu paketi de 3.
8. Kapı: `targets.metrics`'e `evoRun` (evrim/mesai, orta ≥ 0,8 kısa / ≥ 1,6 tam) ve `sv5` (≥ 1) ölçüsü; hesap
   `balance.mjs` `evo`, `wl` alanlarından (ölçü adı yeni: playtest kaydı koluna haber ver).
9. Göç testi: eski kayıt + 6 silah dönemi `maxW` sayacı.

## 8. FD-B son ayar: imza değiştiricileri ve kısa mesai düşüşü (2026-12-03, Bedo)

**Yöntem (temiz dal ölçümü).** Eski ölçüde taban `PICK=noMod` idi: bot değiştirici teklif edilince ilk dal dışı kartı
alıyordu (rastgele değil), ölçülen dal yanında öbür dallar da rastgele alınıyordu. Yeni ölçü: taban `TUNE` ile
`kit.<p>.mods = []` (hiç değiştirici yok), dal satırı `mods = [x]` + `PICK=modX` (yalnız o dal). Kısa mesai, orta
profil (`K=1 FIGHT=1 VAC=3 DMGX=2`), `START=<imza> START_LV=2`, N 32, güç = (kazanma + kill / taban kill) / 2. Gün:
Cum h1 (`DAY=4`); İbrahim Cum h3 (`DAY=14`), çünkü Pzt'de tabanı %100, Cum h1'de %91 kazanıyor (tavan: her dal eksi
çıkıyordu, D2 notundaki şüphe doğru). Gürültü: taban %13–20 kazanan personada N 32 ile güç farkı ±%12–15 (2 SE).

| Değiştirici | Önce (fark) | Sayı değişikliği (`wd.json` `mods.fx`) | Sonra |
| --- | --- | --- | --- |
| Pınar m1 Buzlu Zemin | +26 (taban %16) | `puddleDmg` 0,35 → 0,22 | +7 |
| Pınar m2 / m3 / m4 | +4 / +19 / +4 | yok (m3 gürültü sınırında; Pınar en zayıf persona) | aynı |
| İbrahim m1 / m4 | +1 / +14 (Cum h3) | yok | aynı |
| İbrahim m2 Gece Yaması | −26 (Cum h3; Cum h1 −22) | `burst` 1,2 → 0,8 sn, `rMul` 2,8 → 3,2, `dmgMul` 3 → 5 | −3 |
| İbrahim m3 Her Şey Bağlı | −8 (Cum h3; Cum h1 −18) | `dmgMul` 0,8 → 1,2 | −4 |
| Serkan m1 Hedefli Network | −13 (eski Pzt ölçüsü +26) | yok | aynı |
| Hale m1 Ruhen Yokum | +21 (taban %13) | `cdMul` 0,3 → 0,5, `rMul` 0,75 → 1 | −5 |
| Hale m2 Görmezden Geldim | −4 | yok | aynı |
| Hale m3 Duymadım Say | +58 | `cdMul` 1,6 eklendi (`dmgMul` 0,6 kaldı) | −3 |
| Mehmet m4 Çift Ajan | −1 (eski +19…+24) | yok (`lifeMul` 0,5 metindeki "yarı süre") | aynı |

- **Hale:** yarıçap küçültmek m1/m3'ü zayıflatmıyor, güçlendiriyor (m3 `rMul` 0,6 → %94 kazanma): güç hasardan değil
  hayatta kalmaktan (sürekli yavaşlatma, mermi silme). Kol dalga sıklığı (`cdMul`). Doğal oyunda Hale %58 → %33 (N 24,
  Cum h1 orta): değiştiricisiz tabanı %13–17, yani Sessize Al'ın kendisi zayıf; sonraki tur imza ölçek bandında.
- Metinler değişmedi (sayı taşımıyorlar); Gece Yaması kart çipleri (`Patlama / 0,8 sn`) veriden okunur.

**Kısa mesai düşüşü (Cum h1 orta 63 → 38): kök neden.** Hızlı kapı N 2 × 4: tek satırda ±25 puan gürültü. Tam kapıyla
(N 8 × 4, aynı tohumlar) taban `fbd84f8` (D2 öncesi) → `d67c677`: kısa orta + güçlü 6 satırın ortalaması %64 → %55,
Cum h1 orta %59 → %47. Ayrıştırma (kısa 9 satır, `TUNE`, aynı tohumlar; orta + güçlü ortalaması):

| Varyant | Kazanma | Pınar (kısa 48 koşu) |
| --- | --- | --- |
| D2 öncesi (`fbd84f8`) | %64 | %58 |
| `d67c677` | %55 | %21 |
| slot 6 (`maxWeapons` 6) | %51 | %21 |
| `perkChance` 0,5 (ayrı kopya, Cum h1 orta 32 koşu) | %34 (mevcut %47) | |
| stat basamağı kapalı | %49 | %19 |
| `mod.w` 0,20 | %52 | %35 |
| havuz açık (`sharedOut` [], yasak yok, `nearW` 1) | %50–52 | %21–27 |
| **değiştirici yok (`mods` [])** | **%61** | **%40** |
| `xp.need.quad` 1,12 (floorPm denemesi) | %49 | %12 |
| `pace.quick.bossHp` 2,1 (bu turun sayılarıyla; karşılığı %56) | %55 | %15 |

- Slot 6 → 4, `perkChance` 0,3, stat basamağı ve havuz daralması suçsuz. Kök: **ekrana zorla gelen imza ailesi
  kartı.** `rollOptions` her ekranda en az bir imza kartı ister; imza sv 5'e çıkınca ya da evrimleşince aile yalnız
  değiştiricilerden oluşur, değiştirici her ekrana girer. Teklif payı ekran başına 0,04 → 0,50 (kısa ve tam). Rastgele
  seçen bot terfilerin bir kısmını yan değiştiriciye ve yer değiştirmeye harcıyor (en çok 4 değiştirici, 2'si
  yürürlükte: kalan 2 seçim net sıfır). Pınar en çok etkileniyor (Ice Latte erken evrimleşiyor, m3 düz hat m1/m2'nin
  inişini iptal ediyor). `mod.w` bunu değiştirmiyor (0,20'de pay 0,45): zorlama kuralı ağırlığı aşıyor.
- Bu turdan sonra (tam kapı `--full`, aynı tohumlar): kısa orta + güçlü %55 → %56, İbrahim %69 → %79, boss öğleden sonra
  kısa güçlü Cum h1 32,7 → 29,7 sn, Cum h3 34,5 → 29,9 sn (hedef 15–30), tam Cum h3 orta 49,6 (hedef 22–50). Kalan açık
  Pınar (%17): kural değişikliği (aşağıda) olmadan sayıyla kapanmıyor.
- **`floorPm` (öğleden sonra terfi tabanda bekleme)** kısa satırlarda %6–12 → %12–23; değiştirici kapalıyken de %16–18,
  `quad` 1,12 düşürmedi (kazanmayı düşürdü). Kaynak: imza zorlaması evrimi öne çekiyor (evrim/mesai kısa 0,7 → 1,0, kill
  +%10), öğleden sonra puan geliri tabanı aşıyor. `overflowKeep` 0 olduğundan fazla puan yanıyor: güç sorunu değil, ritim
  ölçüsü. Kural değişikliğinden sonra yeniden ölçülecek.
- **`sv5` her satırda 0:** ölçü evrimleşen silahı saymıyor (sv 5 silah evrimleşince listeden çıkıyor). Kapıdaki 12
  kırmızının kaynağı ölçü; `playtest-metrics.ts` evrim silahını sv 5 saymalı (Engineer).

**DESTANSI payı ve `mod.w` kararı.** Ölçülen teklif (tam kapı, ekran başına kart): değiştirici 0,50 + perk 0,28 = 0,78
DESTANSI kart/ekran (D2 öncesi perk 0,55 + Tadil 0,04). Hedef (ekran başına ≤ 1/3 ihtimal) `mod.w` ve `perkChance` ile
tutmuyor: zorlama kuralı belirleyici. Karar: **`mod.w` 0,35 kalır** (kural değişince doğal teklif ağırlığı bu);
`perkChance` 0,3 kalır. Kural değişikliği sonrası beklenen: değiştirici yalnız ağırlığıyla (imza sv artışı × 0,35) gelir.

**Engineer kabul ölçütü (zorlama kuralı, `progression.ts` `rollOptions`):**
1. Ekranda imza ailesi yoksa zorla eklenen kart, ailede imza sv artışı (ya da evrim) varken ondan seçilir; aile yalnız
   değiştiricilerden oluşuyorsa zorlama yapılmaz (değiştirici havuzda kendi ağırlığıyla kalır).
2. Kapı `--full` kısa satırlarında değiştirici teklif payı ekran başına ≤ 0,25; DESTANSI (perk + değiştirici) ≤ 0,5
   kart/ekran.
3. Pınar kısa (48 koşu) ≥ %35; kısa orta + güçlü ortalaması ≥ %60 (D2 öncesi %64).
4. `sv5` ölçüsü evrim silahını sv 5 sayar; birim testi.

**Persona yayılımı (bilgi, doğal oyun, kısa Cum h1 orta, N 24):** Mehmet %88 · Timur %75 · Mahmut %63 · İbrahim %58 ·
Hale %58 (bu turdan sonra %33) · Erhan %42 · Serkan %38 · Pınar %21 · Nuri %8 · Hüseyin %4. Yayılım hedefi (≤ %15) çok
uzakta; Hüseyin ve Nuri imza ölçek bandına ilk aday (sonraki tur, ayrı kart).

Ham veri (bu oturum): `$TMPDIR/fdt/` (`gate_f_base`, `gate_f_cur`, `gate_final`, `gk_*`, `m1_*`, `t*_*`). Komutlar:
`npm run balance:gate -- --full` (son: KIRMIZI 52, D2 öncesi 49, `d67c677` 49; çoğu `spread` 17, `sv5` 12, `floorPm` 7);
dal ölçümü `P=<p> START=<imza> START_LV=2 PICK=modX TUNE='{"kits":{"kit":{"<p>":{"mods":["x"]}}}}' N=32 DAY=4`.

**FD-C sonucu (2026-12-03, Engineer; `progression.ts` `rollOptions`, `playtest-metrics.ts` `sv5`).** Zorlama artık
yalnız imza sv artışından (ekranda imza ailesi yoksa); imza sv 5 ya da evrimleşmişse zorlama yok, değiştirici kendi
ağırlığıyla. `sv5` = sv ≥ 5 silah + alınan evrim. Kapı `--full` kısa (aynı tohumlar, `gate_final` → `fdc_kisa`):

| Ölçü (kısa) | Önce | Sonra | Ölçüt |
| --- | --- | --- | --- |
| Değiştirici (`mod`) teklifi / ekran | 0,50 | 0,14 | ≤ 0,25 tuttu |
| DESTANSI (değiştirici + perk) / ekran | 0,78 | 0,46 | ≤ 0,5 tuttu |
| Pınar kısa orta + güçlü (48 koşu) | %17 | %23 | ≥ %35 tutmadı |
| Kısa orta + güçlü ortalaması (6 satır) | %56 | %57 | ≥ %60 tutmadı |
| Mahmut / İbrahim / Serkan (48 koşu) | 71 / 79 / 58 | 85 / 92 / 29 | |
| `sv5` (medyan) | 0 | 1–2 | ≥ 1 tuttu |

- Kural birim testte: sv 5 / evrimde değiştirici ekran başına 1,0 → 0,15–0,2. Kalan Pınar açığı kural değil sayı:
  hedefli N 32 (kısa Cum h1 orta) Pınar şimdiki %16, `mods []` %25; Serkan şimdiki %28, `mods []` %22 (fark gürültü
  içinde). Serkan'ın eski %58'i zorla gelen değiştiriciden geliyordu.
- Persona yayılımı (doğal oyun, kısa Cum h1 orta, N 24, önce → sonra): Mehmet 88 → 83 · Mahmut 63 → 83 · İbrahim
  58 → 79 · Timur 75 → 50 · Erhan 42 → 33 · Serkan 38 → 29 · Hale 33 → 29 · Pınar 21 → 17 · Nuri 8 → 12 · Hüseyin
  4 → 4. Kazanma ölçütleri (3) ve yayılım sonraki tur imza ölçek bandında (Bedo).

Ham veri: `$TMPDIR/fdt/` (`fdc_kisa`, `fdc_pin_*`, `fdc_ser_*`, `fdc_pt1..4`).

## 9. FD-D persona güç farkı: kök neden ve sayı turu (2026-12-03, Bedo)

**Yöntem.** Doğal oyun (imza zorlaması FD-C kuralıyla), orta profil (`K=1 FIGHT=1 VAC=3 DMGX=2`), Cum h1 (`DAY=4`), N 32
(tohum 1–32), persona başına `npm run game:balance` (`P=<p> QUICK=1|0`); tam mesai aynı satır `QUICK=0`. Bot aynı
tohumda belirlenimli: önce/sonra aynı 32 tohum. Gürültü (kitle için): %50 civarında N 32 ile ±%17 (2 SE). Taban
`d536025`.

**Kök neden ölçümleri (kısa, N 32, kazanma puan farkı).** Ölümlerin hemen hepsi 15:00 sonrası: boss teması ve
kalabalık birlikte (koşu başı hasar kaynağı: Performans Müdürü %50–64, GM %17–34). Kaybedenler 17:00 civarı düşüyor.

| Denenen kol (önce → sonra, aynı tohum) | Kazanma farkı (puan) |
| --- | --- |
| Can +%35 (alt yedi) / −%20 (üst dört) | Hüseyin, Nuri, Hale 0 … +3 · Pınar +12 · Serkan +16 · Erhan +19 · Timur +25 / −16 … −22 |
| Alınan hasar ×0,5 (Pınar / Hüseyin) | +37 / +31: alt üçlüyü kaldıran tek kol etkin dayanıklılık |
| İmza hasarı ×1,3–1,6 (alt yedi), ×0,75 (üst dört) | Erhan +28, Timur +25; Pınar, Nuri, Hüseyin, Hale −9 … +3; üst dört −3 … −9 |
| Ulti kapalı (hepsi) | İbrahim −31 (Yedekten Dön iyileşmesi), diğerleri −16 … +13 |
| Mahmut dirilme 0 / can 80 | −22 / −19 |
| Faks itme + sersemletme yarı (can 100–160) | −6 … 0: Mahmut'un gücü kalabalık kontrolü değil |
| Hız takası (alt üçlü 50–52, Mahmut 64) | −9 … +12 |
| Baş belası / zaaf takası (dossier) | −16 … +6 |
| Boss öncelikli hedef kapalı (geçici kod yaması, kayıtsız) | −3 … +9 |
| Yakın silah havuzu Yaka Kartı + Ataş | Pınar, Nuri 0 · Hüseyin +22 · Mahmut (Post + Çay) −3 |
| Stat basamağı anahtarı `hp` (alt üçlü), Mahmut `spd` | +3 … +6 |
| Pınar `START=kopya` / Mehmet `START=latte` | +18 / −31: farkın yarısı imza silahında |

- **Kök:** üstteki dört personanın kendine özgü bir sürdürme aracı var: Mahmut dirilme + can basamağı (+40 can),
  İbrahim geri alma iyileşmesi (mesaide 7,7 ulti), Mehmet çevresinde vuran kopyalar (Murat'tan sonra en az alınan hasar),
  Murat tepsi + çay ×2 + can basamağı. Pınar, Nuri ve Hüseyin'in kitinde yok; hasar, hız, dossier, stat anahtarı onları
  kaldırmıyor (tek istisna: Hüseyin'in yakın havuzu Yaka Kartı + Ataş olunca +22; kit kararı, sayı değil). Sayı tarafında tek güçlü kol etkin dayanıklılık (can ÷ alınan hasar): alt üçlüde ×2–3 gerekiyor.
- **Kimlik çatışması:** ×2–3 dayanıklılık (D turu, `OVR`: Pınar 190/0,65, Hüseyin 210/0,5, Nuri 185/0,55, Mahmut 85,
  Mehmet 90, Murat 70) on bir personayı %44–75'e getirdi (fark 31), ama kartın "Can" çubuğunu tersine çeviriyor:
  Mahmut en sağlam olmaktan çıkar (`unlocks.test.ts` "en sağlam Mahmut", GDD "Mahmut tank"), Pınar'ın −%10 hasar
  metni ve testi değişir. Bu turda uygulanmadı; karar Cenk'te (açık kalanlar).

**Uygulanan sayılar (kimlik çizgisi içinde: Mahmut çubukta en sağlam, metinler doğru kalır).**

| Persona | Değişiklik | Kısa Cum h1 orta | Tam Cum h1 orta |
| --- | --- | --- | --- |
| Ice Latte Pınar | can 124 → 140 | 16 → 22 | 53 → 59 |
| EYT Mahmut | XP +%20 → +%10, ulti dolumu 1,2 → 0,75 (can basamağı +2/40 kalır: `kits.test.ts` sabit) | 84 → 75 | 88 → 88 |
| Demirbaş İbrahim | can 112 → 90, ulti dolumu 1,35 → 1 | 81 → 59 | 97 → 97 |
| Hallederiz Serkan | can 118 → 140, alınan hasar 0,95 → 0,9 | 28 → 44 | 63 → 84 |
| Neyse Hale | can 118 → 130, stat basamağı −%1/15 → −%1,5/25 | 28 → 34 | 38 → 59 |
| Kurumsal Hüseyin | can 125 → 140, alınan hasar 0,95 → 0,9 | 9 → 9 | 44 → 41 |
| Lodos Erhan | can 108 → 135, alınan hasar 0,95 → 0,9 | 28 → 50 | 88 → 97 |
| Ajan Mehmet | can 118 → 95 | 81 → 66 | 97 → 97 |
| Sensei Timur | can 122 → 135 | 44 → 63 | 97 → 97 |
| Don Juan Nuri | can 108 → 140, alınan hasar 1 → 0,9 | 13 → 16 | 56 → 69 |
| Murat Bey (gizli) | can 110 → 75, can basamağı +2/40 → +1/20, Tepsi itme 6–9 → 3–5 (Çay Ocağı 10 → 6); ulti iyileşme 0,25 kalır (`day.mjs` ≥ 0,2) | 97 → 69 | 97 → 91 |
| **Fark (en yüksek − en düşük)** | | **88 → 66** | **59 → 56** |

- Metin: Mahmut kartı "+%20 XP" → "+%10 XP" (sayı). Diğer değişiklikler metinde sayı taşımıyor (kart etiketleri
  `persona-info.ts` veriden okur: Serkan/Hüseyin/Erhan "−%10 hasar", Nuri yeni "−%10 hasar").
- Can çubuğu (`toughness`): Mahmut 160 en üstte kalır; yedi persona 150–156'ya yaklaştı, çubukları 5. Çubuk artık
  "herkes yakın, Mahmut biraz önde" diyor; ölçümle tutarlı.
- Tam mesaide üst beşli tavanda (%88–97): kısadaki sinirler tamda görünmüyor (tam mesai daha kolay; ayrı iş).
- Kapı `--full` (4 persona × N 8, 20 satır, aynı tohumlar): taban `origin/main` KIRMIZI 33 · UYARI 22 → FD-D KIRMIZI 33 ·
  UYARI 23. Kazanma farkı kırmızısı 17 → 15, 12:00 boss 4 → 3; kazanma oranı 4 → 5, boss devrilme 1 → 2, ulti dolum
  0 → 1 (Mahmut 0,75). Kapı yalnız Pınar/Mahmut/İbrahim/Serkan'ı ölçüyor ve N 8'de satır başı ±25 puan gürültülü;
  asıl ölçüm yukarıdaki N 32 tablosu. Kapının brief'teki 20 KIRMIZI değeri eski sha'dan; bugünkü taban 33.

**Araç notu (Engineer):** `balance.mjs` `TUNE`, dev sunucusu açıkken JSON dosyası düzenlenince sessizce etkisiz kalıyor:
oyun `wd.json?t=<hmr>&import`'u okuyor, `TUNE` `wd.json?import`'u eziyor (ayrı modül örneği). Bu turun B/C/D
`TUNE` kısımları (silah, ulti) bu yüzden ya etkisiz ya şüpheli; sonuçlar dosya düzenlemesiyle yeniden ölçüldü.
Öneri: `TUNE` nesneyi `/src/data/index.ts` dışa aktarımlarından (WD, ULTI, …) bulsun ya da eşleşmezse hata versin.

Ham veri: `$TMPDIR/psp/` (`base`, `baseT`, `varC..G`, `GT`, `el*`, `x*`, `m*`, `n*`, `sp*`, `bt*`, `yk*`, `ks*`).

## 10. FS1 hayatta kalma aracı: alt üçlü (2026-12-03, Bedo)

**Karar (Cenk, 2026-12-03).** Pınar, Nuri ve Hüseyin'e kendine özgü bir sürdürme aracı. Can/dayanıklılık ×2–3 (§9 D
turu) reddedildi: kartın "Can" çubuğunu ters çevirir ("Mahmut tank" kimliği). Araç görünür olmalı, gizli stat değil.

**Araçlar** (veri `data/survival.json`, kod `systems/survival.ts`; `on: 0` → kapalı; `approved: false`: dosyada metin
yok, ekranda yalnız ışık + sayı):

| Persona | Tür | Sayılar | Oyuncu ne görür | Neden bu persona |
| --- | --- | --- | --- | --- |
| Ice Latte Pınar | `shield` buz kalkanı | kalkan = azami canın %25'i (140 → 35); hasar önce kalkandan; 3 sn hasarsız kalınca saniyede azami canın %8'i dolar | Kahramanın arkasında buz mavisi ışık (doluluk kadar parlak); kırılınca buz mavisi halka | Hızlı persona: kalabalıktan sıyrılıp nefes alan ödüllenir. Buzlu latte = soğukkanlılık |
| Don Juan Nuri | `leech` hayran iyileşmesi | her devirme +0,6 can, saniyede en çok +5 | Saniyede bir pembe "+N" sayısı, iyileşirken pembe ışık | Çok deviren, az dayanıklı persona: devirdikçe ayakta kalır |
| Kurumsal Hüseyin | `ward` tutanak + yakın havuz | hazırken ilk darbe (temas ya da mermi) tamamen işlemez + 1 sn bağışıklık (Rollback'in `invulnT`'si); 7 sn bekleme. Yakın silahlar Excel + Kaşe → Yaka Kartı + Ataş (`kits.json`) | Hazırken altın ışık; engellediğinde altın halka | Prosedür adamı: her şey tutanakla; dondurulamaz kimliğiyle uyumlu |

Kalkan/iyileşme `damagePlayer` ve temas hasarında `p.dtk` çarpanından sonra uygulanır (Pınar'ın −%10'u metinle tutarlı
kalır). Süreler gerçek sn (`perkStep` dt; kısa ve tam mesaide aynı). Can çubuğu değişmedi: Mahmut 160 en üstte.

**Yöntem.** §9 ile aynı: orta profil (`K=1 FIGHT=1 VAC=3 DMGX=2`), Cum h1 (`DAY=4`), N 32 (tohum 1–32), dosya
düzenlemesiyle (`TUNE` yok), iki temiz worktree (`origin/main` `8235b78` taban, `design/survival-tools` deneme), her biri
kendi Vite sunucusu. Taban bugün yeniden ölçüldü; §9 "sonra" sütunuyla tohum tohum aynı çıktı. Gürültü %50 civarında
±%17 (2 SE).

```bash
P=pinar,nuri,huseyin N=32 K=1 FIGHT=1 VAC=3 DMGX=2 DAY=4 QUICK=1 npm run game:balance   # QUICK=0 tam mesai
```

**Sayı turu (kısa, N 32).**

| Tur | Pınar kalkan | Hüseyin bekleme | Pınar | Nuri | Hüseyin |
| --- | --- | --- | --- | --- | --- |
| Taban | — | — | 22 | 16 | 9 |
| v1 | %35 / 2,5 sn / %12 | 10 sn | 91 | 56 | 47 |
| v2 | %25 / 3 sn / %8 | 8 sn | 59 | 56 | 50 |
| **v3 (uygulanan)** | %25 / 3 sn / %8 | 7 sn | 59 | 56 | 56 |

v1'de Pınar kalkanı üst grubu geçti (%91), kısıldı. Hüseyin'in yakın havuzu tek başına +22'ydi (§9); tutanak üstüne
yaklaşık +25 ekledi.

**Önce → sonra (kazanma %, N 32, Cum h1 orta).** Diğer sekiz personanın kodu/verisi değişmedi (araç yalnız üç
personada), satırları taban ölçümü.

| Persona | Kısa önce | Kısa sonra | Tam önce | Tam sonra |
| --- | --- | --- | --- | --- |
| Ice Latte Pınar | 22 | **59** | 59 | **97** |
| Don Juan Nuri | 16 | **56** | 69 | **97** |
| Kurumsal Hüseyin | 9 | **56** | 41 | **94** |
| EYT Mahmut | 75 | 75 | 88 | 88 |
| Murat Bey (gizli) | 69 | 69 | 91 | 91 |
| Ajan Mehmet | 66 | 66 | 97 | 97 |
| Sensei Timur | 63 | 63 | 97 | 97 |
| Demirbaş İbrahim | 59 | 59 | 97 | 97 |
| Lodos Erhan | 50 | 50 | 97 | 97 |
| Hallederiz Serkan | 44 | 44 | 84 | 84 |
| Neyse Hale | 34 | 34 | 59 | 59 |
| **Fark (en yüksek − en düşük)** | **66** | **41** | **56** | **38** |

- Hedef "alt üçlü kısa ≥ %45": tuttu (59/56/56). Üst grup aşağı çekilmedi (değişiklik yok).
- Fark kısa 66 → 41: hedef ≤ 40'ı bir tohumla kaçırıyor; dipte artık Neyse Hale (11/32). Hale'ye can 130 → 140 denendi:
  34 → 34 (§9 ile aynı ders, can kaldırmıyor), geri alındı. Hale'nin de sürdürme aracı yok (bildirim bağışıklığı hasar
  kaçırma, iyileşme değil): aynı reçete için ayrı kart önerisi (Cenk kararı).
- Tam mesaide alt üçlü tavana çıktı (94–97); tam mesai zaten kolay (§9: üst beşli tavanda). Tam mesai zorluğu ayrı iş.
- Kapı (`npm run balance:gate`, hızlı, 4 persona × N 2, 36 satır; kapı yalnız Pınar/Mahmut/İbrahim/Serkan'ı ölçer, bu
  işten yalnız Pınar etkilenir): taban `8235b78` KIRMIZI 10 · UYARI 38 → FS1 KIRMIZI 10 · UYARI 35. Kısa Cum h1 orta
  kazanma %38 → %63 (hedef %65–90), Cum h3 orta %13 → %38, Cum h3 güçlü %38 → %50. Yeni UYARI: kısa Pzt h1 zayıf %75
  (hedef %40–65) ve kısa Cum h3 zayıf %50 (hedef %10–30): zayıf profilde Pınar artık nefes alıyor; kalkan zayıf
  oyuncuya da yarıyor (beklenen). KIRMIZI'lar aynı türde (öğleden sonra taban hasar payı `floorPm`, tam mesai boss
  süresi), bu işten bağımsız. N 2 satır başına gürültülü; asıl ölçüm yukarıdaki N 32 tablosu.

**Kabul ölçütleri (Engineer, temizlik).**
1. HUD: Pınar'da can çubuğunun üstünde ince buz mavisi kalkan şeridi (`surv.sh / (cap × maxHp)`), Hüseyin'de tutanak
   hazır/bekleme ikonu (dolum `1 − cd/7`), Nuri'de iyileşme sayısı (şu an `floatText`). Prototipte yalnız ışık + halka.
2. Persona kartı (`persona-info.ts`) araç satırını `survival.json`'dan okur (onaydan sonra; `approved` kapısı kits gibi).
3. Fazla Mesai ve Günlük'te araç açık (ölçülmedi): Fazla Mesai ölçümü `MODE=overtime` ile yapılmalı.
4. `ultiBar.onHurt` artık emilmeyen hasarı alır: Pınar/Hüseyin'in "hasar alınca dolum"u biraz azalır (tasarım gereği).
5. `ptlog.hurt` emilen hasarı saymıyor; playtest metriğine `absorbed` alanı eklenebilir.
6. Birim testi: `systems/survival.test.ts` (nötr persona, kalkan dolum/kırılma, iyileşme tavanı, tutanak bekleme).

**Metin anahtarları (Narrative, Pınar; onay akışı §6).** `survival.json` `p.<persona>` altına, onaydan sonra
`approved: true`:

| Anahtar | Taslak anlam (yazılacak satır değil) |
| --- | --- |
| `pinar.name` | Kalkanın adı (buzlu latte/soğukkanlılık; ör. yer tutucu "Buz Kalkanı") |
| `pinar.desc` | Kart satırı: canın %25'i kadar kalkan, 3 sn hasar almazsan dolar |
| `pinar.brk` | Kalkan kırılınca kahramanın üstünde kısa yazı (yer tutucu "BUZ ERİDİ") |
| `nuri.name` | Aracın adı (hayranlar/iltifat; yer tutucu "Hayran Kalbi") |
| `nuri.desc` | Kart satırı: her devirme +0,6 can, saniyede en çok +5 |
| `huseyin.name` | Aracın adı (tutanak/prosedür; yer tutucu "Tutanak") |
| `huseyin.desc` | Kart satırı: 7 sn'de bir gelen darbeyi tutanağa geçirip yok sayar |
| `huseyin.hit` | Darbe engellenince kısa yazı (yer tutucu "TUTANAK") |
| `persona.json` `txt` (3 persona) | Kart metnine aracın bir cümlesi (Pınar −%10 cümlesi kalır) |
| QUIP (isteğe bağlı) | Kalkan kırılınca / tutanak işleyince persona sesiyle tek satır |

**Görsel (Artist).** Pınar: kahramanın çevresinde yarı saydam buz kabuğu, kırılınca 4–6 piksellik buz kırıntısı;
Hüseyin: hazırken göğüste küçük altın mühür/klasör ikonu, engellerken altın damga halkası; Nuri: devirmede kahramana
uçan küçük pembe kalp pikseli. Prototipteki ışık + halka yer tutucudur.

Ham veri: `$TMPDIR/sv/` (`base`, `baseT`, `v1..v3`, `fT`, `gate*.log`).

## 11. FS3 Hale aracı ve persona bandı (2026-12-03, Bedo)

**Karar (Cenk, 2026-12-03).** (1) Neyse Hale'ye de hayatta kalma aracı. (2) Yeni hedef: "kısa mesaide hepsi %50–60, tam
mesaide hepsi %90 altı". Tam mesai için persona başına değil, tempo ayarı.

### 11.1 Hale: `defer` "Yarına Kalsın"

| Alan | Değer | Anlam |
| --- | --- | --- |
| `def` | 0,55 | gelen hasarın (dtk sonrası) %55'i hemen işlemez, borca yazılır; %45'i hemen candan |
| `rate` / `min` | 0,35 / 1 | borç saniyede kendinin %35'i (en az 1 can/sn) ödenir |
| `forgive` | 0,75 | ödenen her parçanın %75'i silinir, %25'i candan düşer (net: hasarın ~%41'i silinir) |
| `big` | 0,15 | borç azami canın %15'ine çıkıp kapanınca lavanta halka + `hit` yazısı + QUIP `hale.defer` |

- **Neden bu biçim:** Hale yavaş (56) ve Pınar/Hüseyin/Nuri'nin araçlarını kopyalamamalı: kalkan (hasarsız kalınca
  dolan havuz), tutanak (darbe silme + bekleme), devirme iyileşmesi değil. "Neyse" kimliği: acıyı ertelemek, çoğunu
  unutmak. Ani yüklenmeyi (boss teması + kalabalık) zamana yayar: yavaş persona kalabalıktan çıkmaya vakit bulur.
  Ölüm borcu silmez: dolu borçla 0'a düşen ölür (dirilmede borç kalır, ödenmeye devam eder).
- **Oyuncu ne görür:** can çubuğunun içinde, kırmızı dolgunun sağ ucunda lavanta dilim (önümüzdeki saniyelerde düşecek
  can, çoğu silinecek), üstünde 1 px açık çizgi; borç varken kahramanın arkasında lavanta ışık. Yuva istemez, çubuk
  kısalmaz (telefon + masaüstü aynı). Sayı çubuğun üstünde kalır (`bringToTop`).
- **Kod:** `systems/survival.ts` (`defer`, `survView` → `{k:'defer', f, hp}`, persona metin kapısı `p.<id>.approved`),
  `ui/survival-hud.ts`, `GameScene` (borçtan düşen can `ptlog.hurt('borc')`, silinen `absorbed`; borca yazılan emilmiş
  sayılmaz). Birim test `survival.test.ts` (yazma, ödeme, silme, halka/yazı/replik, persona kapısı, ölüyken).
- **Metin (Narrative yazdı, CEO onayı, `approvals/2026-12-03-hale-tool.md`):** ad "Yarına Kalsın", kart "Hasarın %55'i
  ertelenir; çoğu silinir.", yazı "UNUTULDU", QUIP `hale.defer` 4 satır. `def` değişirse kart satırında yalnız sayı.

**Hale ayar turu (kısa, Cum h1 orta):** `def/forgive` 0,5/0,5 → %31 (N 32) · 0,5/0,75 → %53 · 0,6/0,75 → %59 · 0,6/1 →
%69 · 0,5/0,8 → %48 (N 64) · 0,6/0,8 → %59 (N 64) · 0,6/0,75 → %62 (N 128) · **0,55/0,75 → %59 (N 128)**.

### 11.2 Persona bandı (kısa %50–60) ve tam mesai (< %90)

**Yöntem.** §9/§10 ile aynı satır: orta profil `K=1 FIGHT=1 VAC=3 DMGX=2`, Cum h1 (`DAY=4`), dosya düzenlemesiyle ya da
`OVR` ile. Ucuz tarama N 32–64, son tablo **N 128 (tohum 1–128)**, %95 aralık ≈ ±%8,5 (%50 civarı; %90'da ±%5). Taban
`origin/main` `28935dc`, ayrı worktree + Vite. Not: bugünkü N 128 taban, §10'un N 32 tablosundan belirgin farklı
(Pınar 59 → 72, Mehmet 66 → 55): N 32 karar için yetmiyordu.

```bash
P=<persona> N=128 K=1 FIGHT=1 VAC=3 DMGX=2 DAY=4 QUICK=1 npm run game:balance   # QUICK=0 tam mesai
```

**Değişiklikler.**

| Persona / tablo | Önce → sonra | Neden |
| --- | --- | --- |
| Ice Latte Pınar | can 140 → 125; kalkan dolumu %8 → %3/sn (kapasite %25, 3 sn aynı: kart metni doğru kalır) | kısa %72 |
| EYT Mahmut | alınan hasar 1 → 1,5 | kısa %73; can (70–115), dirilme (0–0,6 can), hız, XP, ulti dolumu, Faks hasarı ×0,8 ölçüldü: hiçbiri tek başına anlamlı indirmedi (−5'e kadar) |
| Murat Bey | alınan hasar 1 → 1,35 | kısa %71; can 75 → 58 etkisiz (çay ×2) |
| Demirbaş İbrahim | can 90 → 78 | kısa %65 |
| Hallederiz Serkan | alınan hasar 0,9 → 0,72 (kartta "−%28 hasar") | kısa %42; can 143 etkisiz |
| Lodos Erhan | alınan hasar 0,9 → 0,8 ("−%20 hasar") | kısa %44 |
| Neyse Hale | araç `defer` (11.1) | kısa %39 |
| `balance.json` `pace.full.bossDmg` | 0,5 → 0,9 | tam mesai: boss teması/mermisi; yalnız tam mesai |
| `balance.json` `enemy.touchT.full` | 600 → 350 | tam mesai: kalabalık teması saatle daha hızlı sertleşir; yalnız tam mesai |
| `persona.json` `reviveHp` (yeni, isteğe bağlı) | yoksa 0,6 | dirilme canı persona başına ayarlanabilir (Mahmut denemesi; değer girilmedi) |

Tam mesai tarama (N 32, 5–7 persona): `bossDmg/touchT` 0,8/400 → %63–91 · 1,0/300 → %44–75 · **0,9/350 → %50–75**.

**Önce → sonra (kazanma %, N 128, Cum h1 orta; aralık ±%95).**

| Persona | Kısa önce | Kısa sonra | Tam önce | Tam sonra |
| --- | --- | --- | --- | --- |
| Ice Latte Pınar | 72 ±8 | **51 ±9** | 100 ±0 | **56 ±9** |
| EYT Mahmut | 73 ±8 | **59 ±9** | 86 ±6 | **25 ±8** |
| Demirbaş İbrahim | 65 ±8 | **53 ±9** | 96 ±3 | **58 ±9** |
| Hallederiz Serkan | 42 ±9 | **52 ±9** | 79 ±7 | **42 ±9** |
| Neyse Hale | 39 ±8 | **59 ±9** | 62 ±8 | **52 ±9** |
| Kurumsal Hüseyin | 51 ±9 | **51 ±9** | 95 ±4 | **62 ±8** |
| Lodos Erhan | 44 ±9 | **52 ±9** | 99 ±2 | **70 ±8** |
| Ajan Mehmet | 55 ±9 | **55 ±9** | 88 ±6 | **59 ±9** |
| Sensei Timur | 58 ±9 | **58 ±9** | 97 ±3 | **69 ±8** |
| Don Juan Nuri | 59 ±9 | **59 ±9** | 99 ±2 | **74 ±8** |
| Murat Bey (gizli) | 71 ±8 | **52 ±9** | 90 ±5 | **37 ±8** |
| **Aralık** | 39–73 (fark 34) | **51–59 (fark 8)** | 62–100 (fark 38) | **25–74 (fark 49)** |

- **Hedef:** kısa mesai 11 persona %51–59 (hedef %50–60, tuttu; aralık ±9 nedeniyle uçlar sınırda); tam mesai hepsi
  < %90 (tuttu). **Yan etki:** tam mesaide yayılım büyüdü (25–74): Mahmut %25, Murat %37, Serkan %42. Alınan hasar
  kolu tam mesaide (iki kat süre boss teması) daha sert vuruyor. Sıradaki tur önerisi: tam mesaiye özgü alt sınır
  (ör. %40–80) konursa `pace.full.bossDmg` 0,9 → 0,7 ve Mahmut'a tam mesaide etkisi düşük bir kol (Faks/ulti) ölçülür.
- Hale kısa satırı metin onayı öncesi (yazı/replik kapalı) ölçüldü; onaylı metin yalnız replik/yazı ekler (sayı aynı).
- **Cenk kararı (2026-12-03): kabul.** Mahmut ×1,5 kalır; kart metni "Yavaş, sağlam." → "Yavaş." (CEO onaylı). Önceki not:
  **Kimlik çatışması:** Mahmut'un kart "Can" çubuğu 5 → 3 (`toughness` = can ÷ alınan hasar × dirilme);
  en sağlam artık Serkan. "Yavaş, sağlam." kart metni ve GDD "Mahmut tank" ölçümle çelişiyor: Mahmut'un gücü
  dayanıklılıktan değil (can/dirilme kolları etkisiz), yalnız alınan hasar indiriyor. `unlocks.test.ts` "en sağlam
  Mahmut" → "Mahmut çubuğu ≥ 3" (yorumla). Seçenek: metni değiştirmek (Narrative) ya da Mahmut'u başka kolla (Faks/kit)
  indirmek (ayrı tur).
- Kart etiketleri veriden (`persona-info.ts`): Serkan "−%28 hasar", Erhan "−%20 hasar". Mahmut/Murat'ın fazla hasar
  alması kartta görünmüyor (etiket yalnız < 1); UX/Narrative için "+%50 hasar alır" etiketi önerisi.
- Tam mesai artık kısa mesaiden sert olabilir (bazı personalarda tam < kısa). Cenk'in hedefi yalnız üst sınır;
  hafta 2–3 tam mesai (Cum h3) ölçülmedi, `balance:gate --full` ile bakılmalı.

- Kapı (`balance:gate`, hızlı, 4 persona × N 2): FS1 KIRMIZI 10 · UYARI 35 → FS3 KIRMIZI 10 · UYARI 41. Kazanma
  hedefleri (güçlü %85–100, orta %65–90) Cenk'in yeni %50–60 bandıyla çelişiyor: `balance.json` `targets` yeni banda
  çekilmeli (ayrı iş). Tam Cum h3 orta %25 (hedef %45–75): 3. hafta tam mesai bu turda sert; hafta eğrisi ayrıca ölçülmeli.

Ham veri: `$TMPDIR/hs/` (`base-q/f.log`, `new-q.log`, `new-f1/f2.log`, `r2*.txt`, `r3.txt`, `sw*.txt`, `f5.txt`).

## 12. FS4 tam mesai tabanı: hepsi %45–85 (2026-12-03, Bedo)

**Karar (Cenk, 2026-12-03, "Evet, önerilerle").** Tam mesai hedefi tüm personalarda %45–85; kısa mesai %50–60
korunur. FS3 sonrası tam mesai 25–74 (Mahmut 25, Murat 37, Serkan 42): §11'deki alınan hasar kolu (Mahmut ×1,5, Murat
×1,35) tam mesaide iki kat süre boss temasıyla katlanıyor.

**Değişiklikler (yalnız tam mesai; kısa mesai kod yolu değişmedi).**

| Kol | Önce → sonra | Neden |
| --- | --- | --- |
| `balance.json` `pace.full.bossDmg` | 0,9 → 0,8 | genel taban; 0,7 ve 0,6'da Nuri/Erhan %89–91'e çıkıyor (tavan) |
| `persona.json` `dtkFull` (yeni, isteğe bağlı) | Mahmut 1,5 → 1 · Murat 1,35 → 1,1 | dar kol: tam mesaide alınan hasar (yoksa `dmgTaken`); kartta görünmez, kart kısa mesai değerini gösterir |

**Tarama (tam, N 64, Cum h1 orta).** `bossDmg` 0,7: Mahmut 41 · Murat 47 · Serkan 69 · Nuri 89 · Erhan 91. 0,6: 53 ·
61 · 80 · 91 · 91. 0,8 + `dtkFull` 1,15/1,1: Mahmut 53 · Murat 50 · Serkan 52 · Nuri 81 · Erhan 83 · Pınar 64. 0,8 +
`dtkFull` 1/1: Mahmut 53 · Murat 67 · Hale 50 · Timur 73 · İbrahim 56. Mahmut 1 ile 1,15 arasında fark gürültüde.

**Son tablo (tam mesai, Cum h1 orta; Cenk: "32 koşu yap şimdilik").** N 32 ya da 64; aralık N 32'de ±%17, N 64'te
±%12 (2 SE, %50 civarı). Kısa mesai ölçülmedi: iki kol da yalnız tam mesaide işler, kısa §11 tablosu geçerli (%51–59).

| Persona | Tam önce (§11, N 128) | Tam sonra | N |
| --- | --- | --- | --- |
| Ice Latte Pınar | 56 | **64** | 64 |
| EYT Mahmut (`dtkFull` 1) | 25 | **50** | 32 |
| Demirbaş İbrahim | 58 | **56** | 64 |
| Hallederiz Serkan | 42 | **52** | 64 |
| Neyse Hale | 52 | **50** | 64 |
| Kurumsal Hüseyin | 62 | **81** | 32 |
| Lodos Erhan | 70 | **83** | 64 |
| Ajan Mehmet | 59 | **81** | 32 |
| Sensei Timur | 69 | **73** | 64 |
| Don Juan Nuri | 74 | **81** | 64 |
| Murat Bey (`dtkFull` 1,1) | 37 | **53** | 32 |
| **Aralık** | 25–74 | **50–83** | |

- Mahmut `dtkFull` 1,1 → %44 (N 32, sınırın 1 altı), 1 → %50: uygulanan 1 (tam mesaide eski değeri).
- Üst uçta Erhan 83, Hüseyin/Mehmet/Nuri 81: tavana yakın, N 32–64 gürültüsü içinde. Cenk N 128 isterse önce bu dördü.
- Pınar/İbrahim/Hale/Timur/Serkan/Nuri/Erhan satırları `dtkFull` 1,15 (Mahmut) / 1 denemelerinden: o personaların
  sayıları değişmedi, yalnız `bossDmg` 0,8 ortak.

- Kapı hedefleri (`balance.json` `targets.metrics.win`) yeni bantlara çekildi: orta Cum h1 kısa [0,5, 0,6], tam
  [0,45, 0,85]; diğer satırlar aynı yönde kaydırıldı (orta Pzt kısa 0,6–0,85 / tam 0,6–0,9, Cum h3 0,3–0,55 /
  0,25–0,7; güçlü Pzt 0,75–1 / 0,7–1, Cum h1 0,65–0,9 / 0,6–0,95, Cum h3 0,45–0,8 / 0,4–0,85; zayıf Pzt 0,3–0,6 /
  0,15–0,5, Cum h1 0,15–0,4 / 0,1–0,35, Cum h3 0,05–0,3 / 0,03–0,2). Tam mesai persona yayılımı üst sınırı 0,15 → 0,4
  (hedef bandının genişliği); kısa 0,15 kalır.

## 13. FS5 tam mesai tavanı: %70 üstü iner (2026-12-04, Bedo)

**Karar (Cenk, 2026-12-04, "70 altına düşsün üstündekiler"; "karakter başına az koşu yap").** Tam mesaide (Cum h1 orta)
%70 üstündeki beş persona `dtkFull` ile indirildi; diğerleri, `pace.full.bossDmg` 0,8 ve kısa mesai aynı (kısa yeniden
ölçülmedi: `dtkFull` yalnız tam mesaide işler). Kapı: orta Cum h1 tam [0,45, 0,7], tam yayılım ≤ 0,25.

| Persona | `dtkFull` (önce `dmgTaken`) | Tam önce (§12) | Tam sonra | N |
| --- | --- | --- | --- | --- |
| Kurumsal Hüseyin | 0,9 → 1,25 | 81 | **59** | 32 |
| Lodos Erhan | 0,8 → 1,15 | 83 | **63** | 32 |
| Ajan Mehmet | 0,9 → 1,25 | 81 | **50** | 32 |
| Don Juan Nuri | 0,9 → 1 | 81 | **69** | 16 |
| Sensei Timur | 0,9 → 1,4 | 73 | **50** | 16 |

Gürültü: N 16 ±%25, N 32 ±%17. Ara denemeler: Nuri 1,25 → 41 (N 32), 1,1 → 44 (N 16); Timur 1,05 → 69 (N 32), 1,2 → 75
(N 16). Timur hasar koluna az duyarlı; Nuri 69 ve Timur 50 tek N 16 ölçümü, gürültü içinde. Diğer altı persona §12'de.
