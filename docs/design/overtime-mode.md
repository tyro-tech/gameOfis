---
title: Fazla Mesai — ayrı mod (saat = horde + boss)
owner: game-designer
status: draft
updated: 2026-12-12
---

# Fazla Mesai

> **Güncel durum (2026-12-10, Cenk):** tempo seçimi kalktı; modlar Hikâye, Survivor, Fazla Mesai. Fazla Mesai tek tempoda koşar ve eski "kısa tempo" değerlerini kullanır (kod doğrulandı: `overtime.json` `tune.q1.quick` 110, `stallAfter.quick` 90, `bossRush.after.quick` 60, `hours` 6; `full` dalları F6B'de silindi). Süre hedefi: 6 saat × 1:20–2:00 ≈ 10 dk gerçek süre (tasarım hedefi; ölçülen saat süreleri medyanda 110 → 48 sn). Aşağıdaki "tam tempo", "15 dk" ve Kısa/Tam geçen yerler tarihîdir.

Cenk (doğrudan karar): "Her fazla mesai saati bir horde; her horde sonunda bir boss; fazla mesai bitene kadar o gün devam eder, süre bağımsız." Mizah bu modda ofansif kara mizah (Narrative'in işi; CLAUDE.md §5 sınırları aynen geçerli: hedef sistem, kimlik değil). Kaynak: Ar-Ge raporu `research/2026-12-01-waves-and-modes.md` (öneri B). Bu belge sayı, yapı ve kabul ölçütüdür; kod yok, metin yok. Sayılar ilk öneri, `[ölç]` = bot ölçümüyle ayarlanacak.

## 5N1K

- **Ne:** Ana mesaiden ayrı, 18:00 → 24:00 arası 6 "saat"lik mod. Bitti = Engineer kabul ölçütlerini geçti, bot `MODE=overtime` hedef bantta, iPhone FPS bütçesi tuttu.
- **Neden:** "Bu build nereye kadar gider" sorusuna cevap; kazanılan günden sonra build'i çöpe atmamak; haftalık hikâyeyi bitirmiş oyuncuya tekrar oynanma.
- **Kim:** Game Designer (sayılar) · Engineer (kod) · Narrative (satırlar) · UX (başlık ve "Kal" kartı, HUD) · Artist (final boss, seçeneğe göre) · QA (FPS). İkinci göz: CEO.
- **Nerede:** Başlık ekranı "Fazla Mesai" düğmesi ve 18:00 kazanma ekranındaki "Kal" kartı. Oyuncu kuralı ilk girişte tek kartlık ipucundan ve HUD'daki "iş yükü" çubuğundan öğrenir.
- **Ne zaman:** Toplantı Dalgaları (Ar-Ge A) ve Faz 2 birleşmesinden sonra. Bağımlılık: boss çağırma API'si (`systems/bosses.ts`), lanet uygulama (`systems/agenda.ts`), karanlık (`GameScene.setOvertimeDark`).
- **Nasıl ölçeriz:** Bot `MODE=overtime` (aşağıda), cihazda FPS (QA).

## 1. Saat yapısı

| Saat | Saat dilimi | Horde | Kapanış boss'u |
| --- | --- | --- | --- |
| 1 | 18:00–19:00 | iş yükü Q1 | Hayro Şef (`kuyruk`) |
| 2 | 19:00–20:00 | Q1 × 1,25 | Performans Müdürü (`can`) |
| 3 | 20:00–21:00 | Q1 × 1,50 | AI Ajan Bedo (`bedo`) |
| 4 | 21:00–22:00 | Q1 × 1,75 | Genel Müdür (`gm`) |
| 5 | 22:00–23:00 | Q1 × 2,00 | Son Dakika Müdürü (`m55`) |
| 6 | 23:00–24:00 | Q1 × 2,25 | Final: moda özel (§3) |

- **Saat duvar saati değil, ilerlemedir.** Her saatin bir **iş yükü** (öldürülecek düşman sayısı, Q) vardır. HUD saati iş yüküne bağlı akar: iş yükü %0 → XX:00, %100 → XX:50; boss ölünce (XX+1):00. Boss ayaktayken saat XX:50'de kalır (bütün boss'lar fazla mesaide Son Dakika Müdürü gibi davranır; kural tutarlı).
- **Q1:** 180 (T11, 2026-12-12: ölümler erken saatlere yayılınca koşu süresini bantta tutmak için; önce 150), saat başı artış `qStep` 0,35 (T1, 2026-12-12; eskiden 110 / 0,25, tablodaki Q1 × 1,25… çarpanları artık Q1 × (1 + 0,35·(h−1))). Ölçüm `balance-spec.md` §20: 110 / 0,25 ile koşu medyanı 7,5 dk (6 saat yolu 7,9–8,4 dk), hedefin %15 altında; 150 / 0,35 ile 8,6–9,1 dk (6 saat 9,1–9,7 dk). Hedef: bir saat (horde + boss + nefes) 1:20–2:00 gerçek süre; 6 saat ≈ 10 dk. (Eski tam tempo hedefi 2:00–3:00 / 15 dk kalktı.)
- **Bitiş:** 24:00 (final boss ölür → "Gece yarısı" zaferi) ya da ölüm ya da nefeste "Eve git" (§4). Sonsuz devam (24:00 sonrası "Sabahlama") ilk sürümde yok; 24:00'e ulaşma oranı bot ve cihazda %15'i geçerse açılır (P3).
- **Kaçarak oyalanma önlemi (süre bağımsız ama sonsuz kiting yok):** horde 90 sn içinde bitmediyse her 20 sn bir "Mesai uzadı" takviyesi: 1 güçlü düşman + 6 normal, iş yüküne sayılır. Yani yavaş oynayan cezalanmaz, kaçan oynayan zorlanır.
- **Boss evresi kuralı (`overtime.json` `tune.bossRush`, 2026-12-02):** boss ayaktayken saat XX:50'de durur; boss evresi 60 sn sürdüyse her 20 sn'de boss hızlanır: hız × 1,25 (`mul` 0,25, birikir), tavan oyuncu hızı × 1,25 (`over`). Boss kaçan oyuncuya sonunda yetişir: ya yenersin ya ölürsün, saat sonsuza dek durmaz. 09:00 (Sabahla) finali hariç. Doğuş takviyesi yok (FPS); yalnız hız. Ölçüm: takılı koşu 16/128 → 0/128; hızlanma yalnız düşük hasarlı personada tetiklenir (koşu başına İbrahim 4,7, Mahmut 3,0, Pınar ve Serkan 0). `mul` 0,15 denendi: takılı koşu geri geldi (3/128); `over` 1,10 sonucu değiştirmedi. Değerler kalır.
- **Doğuş:** iş yükü canlı düşmanla değil bütçeyle akar: kalan bütçe > 0 iken canlı sayı tavanın altındaysa spawner doldurur. Bütçe biter, canlı ≤ 8 kalırsa kalanlar boss'la birlikte kalır, boss girer.

## 2. Horde içeriği ve tırmanış

- **Karışım:** saat 1 = ana günün 17:00 havuzu (`ed.json`, gün kuralı ve gündem yok). Her saat güçlü tür payı +%5 (saat 6'da +%25). Böcekler (`office-bugs.md`) saat 3'ten itibaren karışıma girer.
- **Düşman gücü (sayı değil güç artar, FPS için):** can × (1 + 0,40·(h−1)); hız × (1 + 0,04·(h−1)), tavan +%20; temas hasarı × (1 + 0,13·(h−1)) (T9, 2026-12-12; eskiden 0,30 / 0,10, §9).
- **Lanet tırmanışı:** saat 2–6'nın başında, nefeste 2 lanetten biri seçilir, kalkmaz. Havuz bugünkü 5 lanet (`agenda.json` `curse`: kamera, toplanti, tekmonitor, bildirim, caysiz) → saat 6'da hepsi açık. Lanetin ana gündeki prim ödülü burada yok; yerine her aktif lanet skor × 1,10.
- **Momentum:** açık kalır (`momentum.ts` birikme/doruk/nefes horde içinde dalgalanır). Fazla mesaide MOM.max 1,2 → 1,15 (yoğunluğu güç taşısın).
- **Karanlık:** `setOvertimeDark` düzeyi saat başına artar: 0,55 → 0,85 (doğrusal). Karanlık tek katman, saatle maliyeti artmaz.
- **Boss ölçeği:** boss canı = ana gün canı × `pace.bossHp` × (1 + 0,45·(h−1)); saldırı hasarı × (1 + 0,13·(h−1)) (T9; eskiden 0,35 / 0,10). Boss'un kendi çağırdığı destekler iş yüküne sayılmaz.
- **Saatin boss'u ve persona (T11, 2026-12-12, `bossDmgBy`, `dtkBy`):** boss saldırı hasarı ayrıca saatin boss'una göre × Can 1,2 · Bedo 1,8 · GM 1,5 · Kurul 1 (Kuyruk ve Son Dakika 1). Fazla Mesai'ye özel alınan hasar: Mahmut × 0,6 · Pınar × 1,15 · İbrahim × 0,9 · Serkan × 0,9 (persona.json'un üstüne; Survivor ve Hikâye etkilenmez). Amaç: ölümü final kuruluna yığmamak, persona yayılımını daraltmak (§9, `balance-spec.md` §20.4).
- **Son Dakika Müdürü (saat 5):** "saat durdurma" zaten genel kural, ona özgü yeni etki: ayaktayken 6 sn'de bir 6'lık takviye (Q dışı).

## 3. Boss sırası ve final

Sıra (§1 tablosu) ana günün zorluk sırasını izler, Hayro Şef akşam yemeği saatine oturur. Fazla mesai varyantı için her boss'a yalnız ölçek uygulanır; yeni saldırı kodu yok.

**Final (24:00), iki seçenek:**

| Seçenek | Ne | Çizim maliyeti | Kod maliyeti | Öneri |
| --- | --- | --- | --- | --- |
| A. Yönetim Kurulu | 3 kişilik kurul: GM sprite'ının 3 palet varyantı, ortak can havuzu (toplam GM canı × 2,4); her üye mevcut bir saldırıyı kullanır (Hayro tepsi yelpazesi, Performans not yelpazesi, Bedo prompt halkası). Üye düştükçe kalanlar %20 hızlanır | S: palet takası + 3 yaka/aksesuar farkı, Artist ~0,5 gün | S–M: çoklu boss ortak can + mevcut saldırı çağrıları | **Önerilen (v1)** |
| B. Moda özel yeni boss | Yeni 40×34 karakter, 4 anim (yürü, saldırı, öfke, düşüş), 1 yeni saldırı | M: Artist ~2 gün | M: yeni saldırı + uyarı çizimi | Mod tutarsa (§8 ölçüt) v2 |

Ad ve kişilik Narrative'e (A için "kurul" fikri sistemi hedefler, kişiyi değil). Boss kuralları geçerli: intro kartı + slow-mo, renkli zemin halkası (`bossc.json`'a final rengi), ekran dışı ok + mesafe.

## 4. Horde arası nefes

Boss ölünce dünya 8 sn sakin (doğuş yok), sonra tek ekranlık **nefes kartı** (dünya donmuş, level-up ile aynı kural: backdrop-filter yok):
1. **Terfi kartı:** 1 garanti terfi (normal 3 kart seçimi; `PERK_CHANCE` geçerli).
2. **Lanet seçimi:** 2 lanetten biri (saat 2–6 için; §2).
3. **Çay:** can +%30 (Çaysız Gün aktifse +%0; lanet seçimi bilinçli risk olur).
4. **"Eve git" düğmesi:** mod biter, skor ve prim tam kilitlenir. Kart kapatılırsa sonraki saat başlar.

Kart 0,5 sn giriş kilidi (yanlış dokunma), sonraki saatin ilk 3 sn'si doğuşsuz.

## 5. Ödül ve skor

- **Rekor = ulaşılan saat** (HH:MM, ör. "22:41"); eşitlikte puan. Okunur ve temaya uygun: "En geç kalan".
- **Puan:** tamamlanan saat × 1000 · h (saat 1 = 1000, saat 6 = 6000) + öldürme × 1 + boss'u hasar almadan geçme +500; toplam × 1,10^(aktif lanet).
- **Yerel en iyi:** persona başına ve genel (kayıt `systems/save.ts`, yeni alan). Çevrim içi liderlik yok (Ar-Ge §4).
- **Sicil satırı:** Sicil ekranına "En geç fazla mesai: 23:12 · Pınar" (genel rekor), persona dosyasında kendi rekoru.
- **Prim:** tamamlanan saat başına, o haftanın ortalama günlük priminin %10'u × `pace.pay`. "Eve git" ya da 24:00 → tam; ölüm → %50. **Haftalık tavan = 1 günlük ortalama prim** (çiftçilik ana ekonomiyi ezmesin). Kesin oran açık soru (§10).

## 6. Giriş yolları ve kilit

- **Kilit yok (Cenk 2026-12-02):** mod herkese baştan açık (`overtime.json` `openForAll: true`). Bayrak `false` olursa eski kilit döner: 1. haftanın Cuma'sı kazanılınca açılır (kayıtta `ot.open`).
- **Başlıktan (mod seçici):** başlıkta mod seçilir (Hikâye / Survivor / Fazla Mesai; Kısa/Tam seçimi kalktı); Fazla Mesai seçilince başlat düğmesi "FAZLA MESAİYE BAŞLA" olur. Açık bir persona; Özlük Hakları (`upg.json`) uygulanır; kariyer unvanı etkisi yok. Başlangıç paketi: arka arkaya 3 terfi kartı (Lv 1'in yavaş açılışını atlar). Gün kuralı, gündem, olay yok.
  - **12+ uyarı kartı yalnız ilk girişte** (onaylanınca kayda `ot.warned`); sonraki girişler doğrudan başlar.
- **"Kal?" (18:00, her kazanılan günde):** gün önce **kazanılmış sayılır ve primi ödenir**, sonra soru kartı: "Kal / Eve git". Kal → aynı build, aynı can, saat 1 başlar. Fazla mesaide ölmek günü geri almaz. Kural tek yerde: `systems/overtime.ts` `stayOk`.
  - "Kal?" kartı çıkmaz: kaybedilen gün, eğitim/yolculuk günü, 3. hafta Cuma finali, hikâyedeki fazla mesai anı (GM çıkmadı → karanlık; o an modun ilk tanıtımı olarak kalır), Vaka (R21, `daily`), `openForAll: false` iken kilit açık değilse.
- **Ses/menü:** mod seçimi ve süre etiketi UX'in (başlık düğmesinde süre: "≈ 10 dk").

## 7. Ana oyunla ilişki

- **Güç taşımaz:** fazla mesaide alınan terfi, evrim, unvan, Özlük ana hikâyeye geçmez. Tek geçiş tavanlı prim (§5).
- Tempo seçimi yok: fazla mesai tek tempo (Q1 110) ile koşar; eskiden ana günün kısa/tam seçimi taşınırdı.
- Kodeks/katalog: fazla mesaide ilk kez görülen içerik (final boss) kataloğa yazılır; ilerleme sayılmaz.
- Kart ölçümü (R1 botu, `card-metrics.md`) fazla mesai koşularını ayrı etiketler; ana denge raporunu kirletmez.

## 8. Performans (FPS üst sınırları)

Hedef: iPhone (dikey), saat 6 horde'unda medyan ≥ 50 fps, p5 ≥ 30 fps (QA, `npm run game:phone`).

| Kaynak | Ana gün | Fazla mesai tavanı |
| --- | --- | --- |
| Canlı düşman | `WAVE_CAP` 220 / `EN_CAP` 260 | 160 / 190 (güç sayıyla değil canla artar) |
| Düşman mermisi | — | 80 (fazlası doğmaz) |
| XP kağıdı (yerde) | — | 150; üstü en yakın kağıtla birleşir (değer toplanır) |
| Hasar sayısı | açık | canlı > 120 iken kapalı |
| Ekran sarsıntısı / parçacık | — | saat 4+ parçacık bütçesi %50 |
| Boss + destek | — | aynı anda en çok 1 boss (final 3 üye istisna, ortak can) |

Tavan cihazda tutmazsa ilk kısılan: düşman tavanı 160 → 130, sonra parçacık.

## 9. Ölçüm (bot `MODE=overtime`)

Komut önerisi (Engineer ekler): `MODE=overtime ENTRY=title|stay P=<persona> N=32 K=2.5 npm run game:balance` (`npm run game:dev` açıkken; `QUICK=1` kısa tempo). Rapor alanları: ulaşılan saat dağılımı, ölüm saati histogramı, saat başına gerçek süre (sn), boss TTK (saat başına), saat başına seçilen lanet, eve gitme (bot: hiç gitmez), FPS bot için yok (QA cihazda).

**Hedef bantlar (N=32, gürültü payı ±1 koşu/32 ≈ %3; iki ayrı tohum tekrarı):**
- `ENTRY=title`: medyan ulaşılan saat 21:00–22:30.
- `ENTRY=stay` (Cuma build'i): medyan ≥ 22:00; 24:00'e ulaşan %10–20.
- Tek saatin ölümlerdeki payı ≤ %40 (sivri duvar yok).
- Saat başı gerçek süre §1 bandında; saat 6 ≤ saat 1 × 1,6 (güç tırmanışı süreyi patlatmasın).
- Persona yayılımı: en iyi ve en kötü persona medyanı arasında ≤ 1,5 saat.

**24:00 bandı (T9, 2026-12-12; Fazla Mesai "zor mod"):** `ENTRY=title`, kapı profilleri (`balance.json targets.profiles`): **orta %10–20, güçlü %20–30**; koşu medyanı 8,5–11,5 dk korunur. Ölçüm ve kol seçimi `balance-spec.md` §20.3: `hpStep` 0,40, `bossHpStep` 0,45, `dmgStep` 0,13, `bossDmgStep` 0,13 → orta %26 → %19, güçlü %34 → %25 (96 koşu/profil), süre 9,1 → 9,0 / 8,5 → 8,7 dk. Can çarpanı tek başına güçlü profili durdurmuyor; asıl kol temas hasarı.

**Saat 6 duvarı ve persona yayılımı (T11, 2026-12-12):** kök neden ölçüldü: horde teması hasarın ~%1'i; saat 6 hasarının
%94'ü kurulun üç GM'sinin güdümlü maili (`atk:gm:mail`), saat 4 ölümleri de GM maili. Saat 5 (Son Dakika) neredeyse hasarsız
(0,09 maxHp/koşu; `rush` bölgesi telgraflı, hasar çarpanı ×2 bile 0,10). Kol: `bossDmgBy` (erken boss'lar sert, kurul
aynı) + `dtkBy` (Mahmut'un ×1,5 alınan hasarı Fazla Mesai'de ×0,9'a iner) + `q1` 180. 192 koşu/profil (S0 1 ve 25):

| | 24:00 orta / güçlü | Ölüm payı s6 orta / güçlü | En yüksek diğer saat | Koşu medyanı | Persona 24:00 orta (P/M/İ/S /48) | güçlü |
| --- | --- | --- | --- | --- | --- | --- |
| önce | %19 / %27 | %59 / %76 | s4 %22 / %11 | 9,0 / 8,7 dk | 21 / 2 / 12 / 1 | 29 / 1 / 12 / 10 |
| **sonra** | **%16 / %29** | **%39 / %50** | **s4 %39 / %37** | **8,6 / 8,7 dk** | **6 / 5 / 9 / 11** | **18 / 15 / 11 / 12** |

**Persona bandı (yeni, T11):** profil başına en düşük personanın 24:00 oranı ≥ en yüksek olanın yarısı (≥ 48 koşu/persona;
gürültü payı ±3 koşu). Önce orta 1/21 ve güçlü 1/29 (Mahmut, Serkan); sonra 5/11 ve 11/18 (orta sınırda, gürültü içinde).
**"Tek saat ≤ %40" ortada tutar (s6 %39, s4 %39), güçlüde tutmaz (s6 %50):** tek tip çarpanlarla tutturulamıyor. Güçlü
profil (DMGX 3) erken boss'ları hızlı eritip az hasar alıyor; erken ölümü güçlüde artıracak her çarpan ortada daha çok ölüm
ve 8,5 dk altı koşu demek (denemeler `balance-spec.md` §20.4). Öneri: hedefi profil başına koymak (orta ≤ %40, güçlü ≤ %50;
güçlü oyuncunun finalde ölmesi tasarıma uygun) ya da oyuncu gücüne bakan bir kol (Engineer, ayrı kart).

Ölçüm donmuş kopyada yapılır (başka rolün yarım işinden etkilenmesin: `git worktree add $TMPDIR/ot <sha>`). Sonuç GDD "Güç dengesi" bölümüne yazılır.

**Yeni taban (2026-12-02, main `bf917d1`, `bossRush` ile).** Donmuş kopya, `MODE=overtime ENTRY=title`, kısa tempo, K=2,5,
N=32 × 4 ana persona. Komut: `OFIS_URL=… MODE=overtime ENTRY=title P=<persona> N=32 node game/tools/balance.mjs`.

| Persona | Saat med (p25/p75) | 24:00 | Takılı | Boss hızlanma/koşu | Takviye/koşu |
| --- | --- | --- | --- | --- | --- |
| Pınar | 21:50 (20:00/22:00) | 4/32 | 0 | 0,0 | 2,0 |
| Mahmut | 22:00 (20:48/24:00) | 9/32 | 0 | 3,0 | 4,8 |
| İbrahim | 23:50 (19:50/24:00) | 11/32 | 0 | 4,7 | 6,2 |
| Serkan | 20:50 (19:50/23:50) | 5/32 | 0 | 0,0 | 0,8 |

Ölüm saati (113 ölüm): s2 %37 · s3 %11 · s4 %22 · s6 %29 (s1 ve s5'te ölüm yok). Saat süresi med (sn): Pınar 114 · 82 ·
64 · 53 · 51 · 54; İbrahim s1 172 (kaçan bot, takviye). Boss TTK med: s1 17–41 → s6 10–15 sn.

- Bantlar: medyan saat 21:00–22:30 → Pınar ve Mahmut içinde, Serkan 10 dk altında, İbrahim üstünde. Tek saatin ölüm payı
  ≤ %40 → toplamda tutuyor (s2 %37); persona içinde İbrahim s6 %52, Serkan s2 %43. Persona yayılımı ≤ 1,5 saat → **tutmuyor**
  (İbrahim 23:50 − Serkan 20:50 = 3:00). İbrahim'in dağılımı iki tepeli: p25 diğerleriyle aynı (19:50), s2'yi geçen
  İbrahim s3–s5'te neredeyse ölmüyor (2+1 ölüm) ve 24:00'e gidiyor. Kök `bossRush` değil: `over` 1,10 ve `mul` 0,15
  İbrahim medyanını değiştirmedi (23:50 / 23:49). Aday kök: Legacy izinin kovalayan boss'a çok işlemesi (s3–s5 boss'ları
  kaçan İbrahim'in arkasından iz üstünde yürüyor). Ayrı iş: Engineer tanı (saat başı boss hasarının silah kırılımı),
  sonra veri (fazla mesaide iz hasarı çarpanı ya da s2 `can` boss'u Serkan için). Takılı koşu kapandı, mod oynanır.

## 10. Kabul ölçütleri (Engineer)

1. Kilit: 1. hafta Cuma kazanılmadan başlıkta düğme yok, "Kal" kartı yok. Kayıtta bayrak var; birim testi.
2. Saat ilerlemesi iş yüküne bağlı: iş yükü %50'de HUD XX:25; boss ayaktayken XX:50'de durur; boss ölünce (XX+1):00. Birim testi (saf fonksiyon, `systems/overtime.ts` önerisi).
3. Bütçe: saatin toplam doğan düşmanı (takviyeler dahil, boss desteği hariç) = Q_h ± takviye; birim testi.
4. Kaçma önlemi: horde süresi eşiği aşınca 20 sn'de bir takviye; eşik `pace`'e göre.
5. Boss sırası §1 tablosu; boss canı formülü §2; intro kartı, zemin halkası, ekran dışı ok her saatte görünür.
6. Nefes kartı: dünya donuk, 0,5 sn giriş kilidi, terfi + lanet + çay + "Eve git"; Çaysız Gün'de çay +0.
7. Lanetler birikir, saat 6'da 5 lanet aktif; skor çarpanı 1,10^n.
8. Skor/rekor kaydı persona başına ve genel; Sicil satırı.
9. Prim: eve git/24:00 tam, ölüm %50, haftalık tavan; ana gün primi "Kal"dan önce ödenmiş.
10. Ana oyuna güç taşınmaz (fazla mesai sonrası kayıtta terfi/evrim değişmez).
11. §8 tavanları sabit olarak tek yerde (`systems/overtime.ts` ya da `meta.ts`), `?test` sessiz.
12. Bot: `MODE=overtime` + `ENTRY` alanları balance.mjs'de; tam koşu (`game:test` benzeri) fazla mesaide 24:00'e ya da ölüme kadar çalışır, sabit süre bütçesi yok (koşul + üst sınır).
13. Metin anahtarları (§11) eksikse oyun düşmez, boş satır göstermez (yer tutucu yok, satır atlanır).

## 11. Tetik noktaları ve satır anahtarları (Narrative'e)

Ton Narrative'in (ofansif kara mizah, §5 sınırları içinde). Satırlar önce `approvals/`; JSON'a taslak girmez. Hedef sayı = havuz büyüklüğü (aynı satır kısa sürede tekrar etmesin).

| Anahtar | Tetik | Hedef satır |
| --- | --- | --- |
| `ot.mode.name` | Mod adı (başlık düğmesi); "Fazla Mesai" çalışma adı | 1 (+2 alternatif) |
| `ot.mode.tagline` | Başlıkta düğme altı tek satır | 3 |
| `ot.hint.first` | İlk giriş ipucu kartı (iş yükü = saat, boss = saat kapanışı, eve git) | 3 |
| `ot.stay.ask` | 18:00 kazanma sonrası "Kal?" sorusu | 4 |
| `ot.stay.yes` / `ot.stay.no` | Kart düğmeleri | 2 + 2 |
| `ot.hour.start.h1` … `h6` | Saat başı bandı (18:00 … 23:00) | 2 × 6 = 12 |
| `ot.load.half` | İş yükü %50 | 4 |
| `ot.stall` | "Mesai uzadı" takviyesi | 4 |
| `ot.boss.intro.kuyruk` / `.can` / `.bedo` / `.gm` / `.m55` | Fazla mesai boss intro kartı (ana gün sözüne ek) | 2 × 5 = 10 |
| `ot.final.name` | Final boss adı (seçenek A ya da B) | 1 (+2 alternatif) |
| `ot.final.intro` | Final intro kartı | 3 |
| `ot.final.attack` | Final saldırı etiketleri (üye başına) | 3 |
| `ot.boss.kill` | Herhangi bir fazla mesai boss'u düşünce | 6 |
| `ot.breather.title` | Nefes kartı başlığı | 6 |
| `ot.curse.add.kamera` / `.toplanti` / `.tekmonitor` / `.bildirim` / `.caysiz` | Lanet seçilince bant | 2 × 5 = 10 |
| `ot.tea.denied` | Çaysız Gün'de çay +0 | 3 |
| `ot.gohome.btn` | "Eve git" düğmesi | 1 (+2 alternatif) |
| `ot.gohome.result` | Eve gidince sonuç ekranı | 5 |
| `ot.death` | Fazla mesaide ölüm sonucu | 8 |
| `ot.midnight.win` | 24:00 zaferi | 3 |
| `ot.record.new` | Yeni rekor | 4 |
| `ot.sicil.line` | Sicil satırı kalıbı (saat + persona) | 2 |
| `ot.quip.<persona>` | Kahraman QUIP'i, fazla mesaide (10 persona) | 3 × 10 = 30 |

Toplam ≈ 125 satır. Öncelik: mod adı, ipucu, `stay`, saat bantları, boss intro, ölüm/eve git (≈ 55 satır) ilk sürüm için yeter; QUIP ve lanet bantları ikinci dalga.

## 12. Açık sorular (Cenk)

1. Prim ana ekonomiye aksın mı (öneri: saat başına günlük primin %10'u, haftalık tavan 1 gün), yoksa yalnız skor mu?
2. Final boss: A (Yönetim Kurulu, palet varyantı, ucuz) ile mi başlayalım?
3. 6 saat (24:00) doğru tavan mı, yoksa 5 saat (23:00) daha mobil dostu mu? Öneri 6; süre 10 dk'yı belirgin aşarsa 5'e ineriz (eski "tam tempo 15 dk" ölçütü kalktı).
4. 24:00 sonrası "Sabahlama" (sonsuz) ölçüte bağlı sonra mı?
