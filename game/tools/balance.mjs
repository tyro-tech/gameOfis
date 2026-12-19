// Karakter güç dengesi (docs/design/gdd.md "Güç dengesi"): bot × seed × stres, sessiz (--mute-audio, ?test).
// Bot düşmandan kaçar, yakın puanı toplar, terfi kartını seed'li rastgele seçer; K = alınan hasar çarpanı.
// Mesai gerçekten bitene kadar (G.over) koşar; 900 gerçek sn'de bitmeyen run "takılı" sayılır (denetim 2026-11-30:
// eski t<890 sınırı Son Dakika Müdürü kilidini görmüyordu; 600 → 700 → 900: tam mesai K=1 ~705 sn, p90 732; Bedo §9.4). Önce `npm run game:dev` (ya da OFIS_URL). Örnek: P=pinar,mahmut N=32 K=2.5 npm run game:balance
// BL=1 / BL=0: BL1 Boss lider zorla açık (`?bosslead=1`) / kapalı (`?bosslead=0`); yoksa veri bayrağı
// (data/boss-lead.json `enabled`).
// GROUPS=1 / GROUPS=0: F6L grup doğuşu zorla açık (`?groups=1`) / kapalı (`?groups=0`); yoksa veri (balance.json waves.on).
// OVR='{"pinar":{"hp":110}}' ile kayıt etmeden persona değeri denenir. NOMOM=1: momentum kapalı (karşılaştırma).
// AG=<gündem id> CU=<lanet id>: günün gündemi / mesai laneti (data/agenda.json; bilinmeyen id yok sayılır).
// WALLS=1 / WALLS=0: E6 duvar çarpışması zorla açık (`?walls=1`) / kapalı; yoksa veri (office-rooms.json collide.player).
// AIMBOT=1 (varsayılan, T26 tur 2): FIGHT'ta yön tabanlı silahlı kahraman (AIM_HEROES: erhan) rüzgâr dolarken boss'a döner
// (yalnız Lodos konisi etkinken: IV=1 Survivor; diğer modlarda eski yörünge).
// WALLBOT=1 (varsayılan): E6 duvarları varsa bot 24 px ileriye bakıp duvara yürümez, açık yöne döner; WALLBOT=0 kör bot.
// (E6b: 64 px ileri bakan, 24 yönü puanlayan bot denendi; kazanma ve sv değişmedi, eski bot kaldı.)
// Koşu başı (DUMP) `wallBlk`: takılma, joystick basılıyken istenen yolun %40'ından azını yürüyen adım oranı (duvarsız
// taban ~%4,5); `wallHit`: bunlardan istenen yönde duvara değenler (duvar payı).
// ULTI=1 (varsayılan): bot ultiyi otomatik ulti kuralıyla kullanır (systems/ulti.ts autoDecide); ULTI=0 hiç basmaz.
// Timur (ULTI=1): ultisi dururken işler, yürürken otomatik kural asla basmaz. Bot ulti aktifken durur; hazırken
// boss görüşte ya da 90 px'te ≥12 düşman varken durup basar (Bedo B ölçümü, docs/design/ulti-and-choices.md §8).
// PHONE=1: telefon görünümü (402×874 CSS, DPR 3; iPhone 16 Pro): Mülakat Günü geniş kamerası burada z3 olur (DPR 1'de
// iki kamera da z1, yalnız halka farkı ölçülür). DUMP koşu başı `zoom`. Kapı Mülakat satırlarında varsayılan (GATE_PHONE).
// KUS=1 (T20, ADR 0021 §2): `murat.kus` bayrağı zorla açık (`?kus`): ertesi gün Murat'ın elden çayı 28 (Lafı kes ertesi günü).
// UP=max | '{"prim":5,…}' (Yan Haklar benzetimi, survivor-mode §7.2): Teklif Paketi rütbeleri kayıtta hazır (max: offer.json
// her kalemin `max`'ı; başarım kilitli kalemler oyunda etkisiz kalır). Kayıt şema 12 yazılır (eski şema göçü `up`'ı iade
// ederdi). Etki oyunun `offerRun`'ından (tavan `cap` dahil); DUMP koşu başı `ofx` (run'da geçerli toplam etki).
// SKILL=1 (güçlü bot, QA 2026-12-18): usta oyuncu vekili. Yalnız bu bayrakla farklı davranır; kapalıyken (zayıf/orta)
// hiçbir kod yolu, RNG çağrısı ya da sayı değişmez (kapı satırları bayt bayt aynı). Üç şey: (1) kıstırma: 16 yönü kısa
// ufukta puanlar (düşman öngörüsü + kalabalık yoğunluğu + Deadline Koşucusu atılma hattı + boss uyarı alanları/hat/mermi)
// ve en güvenli yönü seçer; (2) evrim farkında kart: elindeki silahın eş pasifini ve silah kademesini önceler (evrim
// yalnız zarftan: 12:00 sonrası elit/boss); (3) yer eşyası ve kırılabilir arama: daha geniş yarıçap, hedef çevresi
// kalabalık değilse baskı altında da gider (zarf > sebil/yazıcı eşyası > simit (can azsa) > kırılabilir > gem).
// Kapı: balance-gate.mjs ayrı "Mülakat güçlü usta" satırlarına SKILL=1 ekler (yalnız BİLGİ, yargı dışı; `GATE_SKILL=0`
// atlar). Yargılı güçlü satırı eski botla koşar (Cenk 2026-12-18).
// Her koşu of_mute=1 ile başlar (ses yok).
// MODE=overtime (docs/design/overtime-mode.md §9): Fazla Mesai. ENTRY=title (başlıktan, yeni build) | stay (1. hafta
// Cuma'sını oyna, kazanınca "Kal"). Bot eve hiç gitmez, nefeste lanet adaylarından seed'li rastgele seçer; koşu 24:00'e
// ya da ölüme kadar (koşul + üst sınır OT_LIMIT gerçek sn). Çıktı: ulaşılan saat dağılımı, ölüm saati, saat başı süre,
// boss TTK, seçilen lanetler, 24:00 oranı. STAY_NIGHT=1: 24:00'te Sabahla (09:00'a kadar; Sabahçı oranı).
// CH=listen|a|b|cut|none|rand: diyalog seçimi (none = süre doldu, Faz E nötr) (systems/choices.ts; onay beklerken de zorla açık): ara sahne anında seçim
// uygulanır (rand: seed + sahne ile tohumlu). Yoksa seçim yok (bugünkü oyun gibi).
// Çıktı: ulti (run başı kullanım), ultiBoss (ultiden gelen boss hasarı / toplam boss hasarı; hedef ≤ %12).
// Kart tablosu (R1): kart başı teklif (kaç terfide göründü) / seçim (bot seçti) / seçim oranı / run başı teklif;
// sonunda K başına evrim görme (teklif edilen run) ve evrim alma oranı. Sayım bot tarafında (G.options), oyun kodu yok.
// Faz 2 (docs/design/faz2-systems.md; onaysızken `?faz2` kancasıyla): FAZ2=1 takaslı/Tadil/departman kartları havuzda.
// PICK=trade|modA|modB|modC|modD|dept: o tür teklif edilince hep onu al (güç farkı ölçümü; Faz D imza değiştiricisi
// m1..m4 = modA..modD). KAPSAM=n: Özlük Kapsam Dışı sv n;
// bot, eldeki silahların etiketiyle ortak etiketi olmayan silah kartlarını çıkarır. ATLA=1: Atla alınmış (bot kullanmaz,
// yalnız hak).
// Çıktı: Faz 2 satırı (Tadil/departman/takaslı alma, 3.–5. dk terfi), boss TTK (tür başına medyan sn).
// Faz 3 (docs/design/faz3-systems.md §9; onaysızken `?faz3` kancasıyla, kayıtta final görülmüş): GRADE=0..5 Performans
// Notu (Not ≥ 1 lanet zorunlu: oyun günün ilk adayını alır); ZIMMET=es (başlangıç silahının eş pasifi) | 0 | <pasif id>
// Başlangıç Zimmeti; TWIN=esnek Esnek Kadro sv5 yürürlükte (TWIN=kidem: Kıdem sv5). Kayıt 1. hafta (rampa yok).
// R16 Yıllık Hedefler (docs/design/faz3-systems.md §4; onaysızken `?f3=goals` kancasıyla): GOALS=all hedef sistemi açık,
// her hedef bitmiş (kilitsiz ölçüm); GOALS=log yeni oyuncu kaydıyla başlar ve kaydı aynı (K, persona) koşuları arasında
// taşır (N mesailik bir kariyer): çıktı hedef başına bitiş run'ı (medyan, kariyerlerin kaçında bitti) ve run başına
// kw:<silah> (o silah + evrimiyle devrilen) medyanı. Kabul (§4): persona ve Mühür hariç medyan bitiş run'ı ≤ 3.
// R19 Sözleşme Tipi (§6; onaysızken `?f3=contract`): CONTRACT=belirsiz|proje|yari|danisman kayıtta seçili (hedef
// sistemi kapalıyken her tip açık; GOALS ile birlikte kullanılırsa GOALS=all). Çıktı satırı `contract` (kazanma, evrim
// görme, prim medyanı). Danışman: bot ikinci kartı da seed'li rastgele seçer (aynı ekran, "2/2").
// F3=<madde>[,<madde>]: onaysız Faz 3 maddesini yerel kancayla açar (`?f3=…`, ör. F3=tadil: R18 izin listesi).
// START=<silah>: personanın başlangıç silahı yerine bu silah (ikinci başlangıç silahı, ör. Hallederiz, kalır); Tadil
// dal ölçümü (`START=kartvizit PICK=modA`). Çıktı: o silahın (+ evriminin) run başı hasarı medyanı ve Tadil satırı.
// MODFX='{"kartvizit":{"b":{"nMul":2}}}': Tadil dal fx'ini kayıt etmeden dene (Vite geliştirme sunucusu; wd.json'u ezer).
// F8 boss ölüm süresi / zorluk (docs/design/faz3-systems.md F8): DMGX=<k> oyuncu hasarı × k (güçlü oyuncu vekili; 2 ≈
// sv 20–45). DAY=<n> kayıt günü (0 = 1. hafta Pazartesi, 14 = 3. hafta Cuma; hafta çarpanı + gün kuralı). Çıktı `ttk`:
// boss ölüm süresi (gerçek sn, doğuştan) sabah (12:00 öncesi doğan, oyun t < 450) / öğleden sonra ayrı, medyan · en kısa.
// VAC=<k>: bot mıknatısı × k (puanı iyi toplayan insan vekili; terfi sıklığı ölçümü). Profiller (balance-spec.md):
// zayıf K=2.5 · orta K=1 FIGHT=1 · güçlü K=1 FIGHT=1 DMGX=2 VAC=3.
// TUNE='{"balance":{"enemy":{"hpT":300}}}': data/<ad>.json alanlarını kayıt etmeden derin birleştirerek ez (Vite
// geliştirme sunucusu; varyant ölçümü). Denge sayıları tek tabloda (data/balance.json, systems/balance.ts BAL).
// TRACE=1: oyun saati başına (09–17) medyan sv, can oranı, canlı düşman, saatlik hasar ve kayıpların öldüğü saat.
// KILL0=<sayı>: güç puanının kill terimi için taban (aynı START, PICK'siz satırın kill ortalaması). DUMP=<dosya>: koşular.
// START_KEEP=1: personanın başlangıç silahı kalır, START yanına sv1 eklenir (yakın dövüş silahı tek başına kaçan botla
// hiç devirmez: Çay, Yaka Kartı); PICK=modA|modB yalnız START silahının Tadil'ine uygulanır, diğer Tadil teklifleri
// seed'li rastgele. Koşu başı `start.brT` (dal anı, oyun sn) ve `start.brDmg` (o andaki silah hasarı): dal sonrası hasar.
// START_LV=<sv>: START silahı bu seviyeyle başlar (3: Tadil ilk terfide gelir; dal örneklemi her koşuda). PICK=noMod:
// Tadil teklifinde dal alma (taban satırı).
// DENS=1 (T7): koşu başı `dens` yoğunluk serisi (DUMP'a): 0,25 gerçek sn'de bir [gerçek sn, oyun t, görüş kutusundaki
// düşman (boss hariç), bunların kaçanı, canlı boss, yoğunluk tabanı, evre (systems/boss-density.ts)], `densN` sayaçlar,
// `bossEv` boss doğuş/ölüm anı (gerçek sn).
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const BASE_URL = process.env.OFIS_URL || 'http://localhost:5173';
const PERSONAS = (process.env.P || 'pinar,mahmut,ibo,serkan').split(',');
const SEEDS = +(process.env.N || 8);
/** ilk tohum (S0=33 N=64: 33–96; aynı satırı büyütmek için) */
const S0 = +(process.env.S0 || 1);
const STRESS = (process.env.K || '1,2.5').split(',').map(Number);
const FIGHT = !!process.env.FIGHT;
const OVR = process.env.OVR ? JSON.parse(process.env.OVR) : null; // persona istatistik denemesi
const AG = process.env.AG || null,
  CU = process.env.CU || null;
const ULTI = process.env.ULTI !== '0';
/** E6: duvarı gören bot (varsayılan); WALLBOT=0 kör bot (duvara yaslanıp kalır, karşılaştırma için) */
const WALLBOT = process.env.WALLBOT !== '0';
/** SKILL=1 güçlü bot (kıstırma + evrim farkında kart + yer eşyası arama); kapalıyken kod yolu ve RNG aynen eski */
const SKILL =
  process.env.SKILL === '1'
    ? {
        st: 1, // kıstırma (0: eski hareket)
        pk: 1, // evrim farkında kart (0: rastgele)
        ps: 0.5, // kartın evrim farkında seçilme olasılığı (usta insan da her seferinde mükemmel değil), kalanı rastgele
        dm: 1.5, // şerit / alan / mermi
        cd: 0.5, // öngörülen temas + kalabalık
        al: 2, // eski yöne hizalama
        cr: 0, // uzak kalabalık itmesi (denendi: gem/eşyadan uzaklaştırıp kaybettirdi, kapalı)
        hz: 0.5,
        crowd: 4,
        rz: 480, // zarf (ve çarpan) arama yarıçapı
        rp: 300, // kırılabilir
        rg: 220, // gem
        ...(process.env.SKP ? JSON.parse(process.env.SKP) : {}),
      }
    : null;
const EVOP = JSON.parse(
  readFileSync(new globalThis.URL('../src/data/evos.json', import.meta.url), 'utf8'),
).map((v) => [v.w, v.p, v.to]);
/**
 * A — Nişan (Survivor yön silahları, `modes.json aims`): AIM=1 botu her `AIM_EVERY` adımda `AIM_FOR` adım en yakın
 * (≤ `AIM_R` px) düşmana döndürür; kahramanın bakışı (`p.dx/dy`) ona döner, yön silahı ona atar. Kapalıyken (varsayılan)
 * bot yalnız kaçar: bakışı çoğunlukla düşmandan uzak, yön silahı ölçümü alt sınırdır.
 */
const AIM = process.env.AIM === '1' ? { every: 20, for: 3, R: 160 } : null;
/**
 * T26 tur 2 (CEO 2026-12-18, ölçüm gerçek oyunu temsil etsin): yön tabanlı silah (Lodos/Poyraz: son hareket yönündeki
 * koni, `systems/aim.ts`) taşıyan kahraman FIGHT'ta boss'a yaklaş-geç-dön yapar: silah dolmak üzereyken boss'a döner,
 * esince diğer FIGHT botları gibi dolanır. Diğerlerinin botu birebir aynı.
 * AIMBOT=0: kapalı (eski yörünge, karşılaştırma). T26d (Cenk: koni yalnız Survivor): koni yalnız profilinde Lodos
 * `by: 'cone'` olan modda (`modes.json aims`; bugün Survivor Mülakat Günü, IV=1) etkin; diğer modlarda Lodos en yakına
 * eser, boss'a dönmek anlamsız ve tabanı bozar: bot orada eski yörüngede kalır.
 */
const AIM_HEROES = ['erhan'];
const AIMBOT = process.env.AIMBOT !== '0';
const MODESJ = JSON.parse(
  readFileSync(new globalThis.URL('../src/data/modes.json', import.meta.url), 'utf8'),
);
/** Lodos koni yolu bu koşuda etkin mi (aim-modes.ts aimFor kalıbı: mülakatsız Survivor Hikâye profilini alır) */
const CONE_ON =
  process.env.IV === '1' &&
  MODESJ.aims[MODESJ.modes.find((m) => m.id === 'survivor')?.aim]?.lodos?.by === 'cone';
const CH = process.env.CH || null;
const FAZ2 = process.env.FAZ2 === '1',
  PICK = process.env.PICK || null,
  KAPSAM = +(process.env.KAPSAM || 0),
  ATLA = process.env.ATLA === '1';
const GRADE = process.env.GRADE !== undefined ? +process.env.GRADE : null,
  ZIMMET = process.env.ZIMMET || null,
  TWIN = process.env.TWIN || null,
  FAZ3 = GRADE !== null || ZIMMET !== null || TWIN !== null;
/** başlangıç silahının eş pasifi (evos.json; ZIMMET=es) */
const ES = { pinar: 'espresso', mahmut: 'monitor', ibo: 'tepsi', serkan: 'ayakkabi' };
const GOALS = process.env.GOALS === 'all' || process.env.GOALS === 'log' ? process.env.GOALS : null;
const CONTRACT = process.env.CONTRACT || null;
const GOAL_DATA = JSON.parse(
  readFileSync(new globalThis.URL('../src/data/goals.json', import.meta.url), 'utf8'),
);
const GOAL_IDS = GOAL_DATA.goals.map((g) => g.id);
const DMGX = +(process.env.DMGX || 1),
  DAY = process.env.DAY !== undefined ? +process.env.DAY : null,
  VAC = +(process.env.VAC || 1),
  TRACE = process.env.TRACE === '1',
  DENS = process.env.DENS === '1';
const TUNE = process.env.TUNE ? JSON.parse(process.env.TUNE) : null;
/** Teklif Paketi rütbeleri (UP=max: offer.json kalem tavanları) */
const OFFER_J = JSON.parse(
  readFileSync(new globalThis.URL('../src/data/offer.json', import.meta.url), 'utf8'),
);
const UP =
  process.env.UP === 'max'
    ? Object.fromEntries(Object.entries(OFFER_J.items).map(([id, it]) => [id, it.max]))
    : process.env.UP
      ? JSON.parse(process.env.UP)
      : null;
/** UP kaydının şeması (save-migrate CURRENT; 11 → 12 göçü şemasız kaydın `up`'ını iade eder) */
const UP_SCHEMA = 12;
const MODFX = process.env.MODFX ? JSON.parse(process.env.MODFX) : null;
const F3 = process.env.F3 || null,
  START = process.env.START || null,
  START_KEEP = !!START && process.env.START_KEEP === '1',
  START_LV = +(process.env.START_LV || 1);
/** START silahı ve evrim(ler)i (wd.json `base`): silah hasarı toplamı */
const WDJ = JSON.parse(readFileSync(new globalThis.URL('../src/data/wd.json', import.meta.url), 'utf8'));
if (START && !WDJ[START]) throw new Error(`START: bilinmeyen silah ${START}`);
const START_IDS = START ? [START, ...Object.keys(WDJ).filter((id) => WDJ[id].base === START)] : [];
const NIGHT = process.env.STAY_NIGHT === '1'; // 24:00 kararında Sabahla (yoksa Eve git = 24:00 zaferi)
// IV=1 (ADR 0022): Survivor Mülakat Günü (7,5 dk, takvimsiz; `?iv=1` + sahne verisi `iv`). Koşu başı `iv` ölçüsü: 18:00'e
// gerçek sn (`rt900`), imza olay/elit/boss başlangıç sapması, nefes satırında grup dökümü, 17:00 sonrası canlı sayı
const IV = process.env.IV === '1';
/** survivor.json nefes satırları [t0, t1) oyun sn (satırın saati → sonraki satır) */
const SVJ = JSON.parse(
  readFileSync(new globalThis.URL('../src/data/survivor.json', import.meta.url), 'utf8'),
);
const hmT = (s) => {
  const [h, m] = s.split(':').map(Number);
  return (h - 9) * 100 + (m / 60) * 100;
};
const BREATH = SVJ.rows
  .map((r, i, a) => (r.breath ? [hmT(r.at), a[i + 1] ? hmT(a[i + 1].at) : 900] : null))
  .filter(Boolean);
const OTM = process.env.MODE === 'overtime',
  ENTRY = process.env.ENTRY === 'stay' ? 'stay' : 'title';
/** fazla mesai gerçek süre üst sınırı (sn; stay'de günün süresi dahil) */
const OT_LIMIT = 2400;
/** gerçek süre sınırı (sn): Mülakat 18:00 ~475 sn, saat kilitleri uzatabilir */
const LIMIT = +(process.env.LIMIT || 900); // BL=1 tam mesai: saat kilitleri koşuyu uzatır (LIMIT=1500)
// PHONE=1: telefon görünümü (iPhone 16 Pro: 402×874 css, DPR 3). Mülakat Günü'nün geniş kamerası (survivor-mode §13)
// yalnız DPR > 1'de z3 olur; varsayılan 393×852 DPR 1'de iki kamera profili de zoom 1 (yalnız doğuş halkası farkı).
// Koşu başı `zoom` (DUMP) kameranın gerçek zoom'u: PHONE=1 + IV=1 → 3.
const PHONE = process.env.PHONE === '1';
const b = await chromium.launch({ args: ['--mute-audio'] });
const pg = await b.newPage(
  PHONE
    ? { viewport: { width: 402, height: 874 }, deviceScaleFactor: 3 }
    : { viewport: { width: 393, height: 852 } },
);
const errs = [];
pg.on('pageerror', (e) => errs.push(e.message));
await pg.goto(
  BASE_URL +
    '/?test' +
    // F5F: mod menüsü ve ocak varsayılan açık; bot Survivor akışını eski yoldan koşar (Personel Dosyası, ocaksız)
    '&modes=0&ocak=0' +
    (process.env.NOMOM ? '&nomom' : '') +
    (process.env.KUS === '1' ? '&kus' : '') + // T20: dünkü "Lafı kes" bayrağı (murat.kus) zorla açık, çay yarım
    (process.env.BL === '1' ? '&bosslead=1' : process.env.BL === '0' ? '&bosslead=0' : '') + // BL1/BL2 Boss lider
    (process.env.GROUPS === '1' ? '&groups=1' : process.env.GROUPS === '0' ? '&groups=0' : '') + // F6L grup doğuşu
    (process.env.WALLS === '1' ? '&walls=1' : process.env.WALLS === '0' ? '&walls=0' : '') + // E6 duvar çarpışması
    (IV ? '&iv=1' : '') +
    // FORM=N: Aday Beyan Formu kademesi zorla (yalnız IV=1'de etkili; yoksa kayıttaki seçim, bot kaydında K0)
    (/^\d+$/.test(process.env.FORM ?? '') ? `&form=${process.env.FORM}` : '') +
    (FAZ2 ? '&faz2' : '') +
    (FAZ3 ? '&faz3' : '') +
    (GOALS || CONTRACT || F3
      ? `&f3=${[GOALS && 'goals', CONTRACT && 'contract', F3 && encodeURIComponent(F3)].filter(Boolean).join(',')}`
      : ''),
);
await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 120000 });
const res = [];
for (const K of STRESS)
  for (const persona of PERSONAS)
    for (let seed = S0; seed < S0 + SEEDS; seed++) {
      // Faz 3 kaydı: final görülmüş (Not açık), Zimmet / ikiz
      const zid = ZIMMET === 'es' ? ES[persona] : ZIMMET && ZIMMET !== '0' ? ZIMMET : null;
      const f3 = FAZ3
        ? {
            // final yalnız GRADE ile (yoksa Not 1 kendiliğinden açık olurdu)
            ...(GRADE !== null ? { finale: 'kal', grade: { open: 5, pick: GRADE, best: {} } } : {}),
            ...(zid ? { zimmet: zid } : {}),
            ...(TWIN ? { twin: { kidem: TWIN } } : {}),
          }
        : {};
      // GOALS=log: kariyerin ilk koşusu yeni oyuncu (hedef alanı yok, runs 0); sonrakiler kaydı taşır
      const keep = GOALS === 'log' && seed > 1;
      const g16 =
        GOALS === 'all'
          ? { goals: { v: GOAL_DATA.v, c: {}, done: GOAL_IDS, seen: GOAL_IDS } }
          : GOALS === 'log'
            ? { day: 0, runs: 0 }
            : {};
      if (!keep)
        await pg.evaluate(
          ([stay, up, f3, day, upSchema]) => {
            localStorage.clear();
            localStorage.setItem('of_mute', '1');
            // Faz 2 Özlük kalemleri (KAPSAM, ATLA) ve Faz 3 (GRADE, ZIMMET, TWIN): kayıtta hazır
            // DAY: kayıt günü (hafta = gün / 5 + 1); kazanılmış sayılır
            if (Object.keys(up).length || Object.keys(f3).length || day !== null)
              localStorage.setItem(
                'of_save_phaser_v1',
                JSON.stringify({
                  ...(upSchema ? { schema: upSchema } : {}),
                  seenTut: true,
                  seenProlog: true,
                  day: day ?? 1,
                  runs: (day ?? 0) + 1,
                  ...(day !== null ? { wins: day } : {}),
                  up,
                  ...f3,
                }),
              );
            // ENTRY=stay: 1. hafta Cuma'sı, kilit açık (Kal kartı çıkar)
            if (stay)
              localStorage.setItem(
                'of_save_phaser_v1',
                JSON.stringify({
                  seenTut: true,
                  seenProlog: true,
                  day: 4,
                  runs: 4,
                  wins: 4,
                  earned: 240,
                  ot: { open: true },
                }),
              );
          },
          [
            OTM && ENTRY === 'stay',
            {
              ...(KAPSAM ? { kapsam: KAPSAM } : {}),
              ...(ATLA ? { atla: 1 } : {}),
              ...(zid ? { zimmet: 1 } : {}),
              ...(TWIN ? { [TWIN]: 5 } : {}),
              ...(UP ?? {}),
            },
            { ...f3, ...g16, ...(CONTRACT ? { contract: CONTRACT } : {}) },
            DAY,
            UP ? UP_SCHEMA : null,
          ],
        );
      await pg.reload();
      await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'), null, { timeout: 120000 });
      // TUNE: veri JSON'unu kayıt etmeden dene (Vite geliştirme sunucusu; aynı modül örneği oyunun okuduğu nesne).
      // Sahne başlamadan önce (T11): sonra uygulanınca başlangıçta okunan değerler (ör. Fazla Mesai 1. saat iş yükü,
      // persona `p.dtk`) eski kalıyordu; TUNE ölçümü kayıtlı JSON'dan sapıyordu.
      if (TUNE)
        await pg.evaluate(async (T) => {
          // derin birleştirme: iç nesneler yerinde kalır (oyun aynı nesneye referans tutar, ör. BAL.pace.quick)
          const deep = (o, v) => {
            for (const [k, x] of Object.entries(v))
              if (x && typeof x === 'object' && !Array.isArray(x) && o[k] && typeof o[k] === 'object')
                deep(o[k], x);
              else o[k] = x;
          };
          for (const [k, v] of Object.entries(T))
            deep((await import(`/src/data/${k}.json?import`)).default, v);
        }, TUNE);
      await pg.evaluate(
        ([persona, seed, OVR, agenda, curse, ot, iv]) => {
          if (OVR?.[persona]) Object.assign(window.__ofisData.PERSONA[persona], OVR[persona]);
          window.__ofis.scene.getScene('Title').scene.start('Game', {
            persona,
            seed,
            manual: true,
            agenda,
            curse,
            ot: ot || undefined,
            iv: iv || undefined,
          });
        },
        [persona, seed, OVR, AG, CU, OTM && ENTRY === 'title' ? 'title' : null, IV],
      );
      await pg.waitForFunction(() => window.__ofis.scene.isActive('UI'), null, { timeout: 120000 });
      // MODFX: dal fx denemesi (aynı modül örneği: oyun aynı wd.json nesnesini okur)
      if (MODFX)
        await pg.evaluate(async (M) => {
          const { WD } = await import('/src/data/index.ts');
          for (const [id, brs] of Object.entries(M))
            for (const [br, fx] of Object.entries(brs)) WD[id].mods[br].fx = fx;
        }, MODFX);
      // etiket kaynağı (KAPSAM botu): Vite geliştirme sunucusundan modül
      if (KAPSAM)
        await pg.evaluate(async () => (window.__tagsOf ??= (await import('/src/systems/tags.ts')).tagsOf));
      const r = await pg.evaluate(
        ([
          K,
          seed,
          FIGHT,
          ULTI,
          LIMIT,
          CH,
          persona,
          OTM,
          ENTRY,
          NIGHT,
          PICK,
          START,
          START_IDS,
          KEEP,
          START_LV,
          DMGX,
          VAC,
          WALLBOT,
          DENS,
          BREATH,
          EVO_IDS,
          AIM,
          SKILL,
          EVOP,
          CONE,
        ]) => {
          const G = window.__ofis.scene.getScene('Game'),
            p = G.p,
            dt = 1 / 20;
          // boss kaydına ölüm anının sv'si ve oyun saati (sabah / öğleden sonra ayrımı)
          // saat anahtarı: mesaide oyun saati (9..17), Fazla Mesai'de 18 + saat (G.t orada sabit)
          const hourKey = () => (G.ot ? 17 + (G.ot.run?.hour ?? 1) : 9 + Math.min(8, Math.floor(G.t / 100)));
          // boss doğuş saati (oyun t) ve doğuştaki sv: spawn sarmalı
          const os = G.spawn.bind(G),
            bossAll = [];
          G.spawn = (...a) => {
            const e = os(...a);
            if (e?.boss && !e.seg) {
              bossAll.push(e);
              e.__h = hourKey();
              e.__lv0 = p.level;
              e.__rt0 = f * dt;
            }
            return e;
          };
          {
            const bl = G.bossLog;
            bl.push = (x) => {
              const b = G.bosses.find((b) => b.type === x.type && b.__h != null && !b.__log);
              if (b) b.__log = 1;
              return Array.prototype.push.call(bl, {
                ...x,
                lv: p.level,
                lv0: b?.__lv0 ?? null,
                h: b?.__h ?? null,
                t: Math.round(G.t),
              });
            };
          }
          // saat başı kayıt (DUMP ile koşu başı; TRACE=1 özet): örnek sayısı, canlı düşman toplamı, en düşük can oranı,
          // alınan hasar, terfi ekranı sayısı; terfi ekranı açılış anları (gerçek sn) ayrıca
          const hr = {},
            promo = [];
          let stepped = true,
            waited = false, // bu terfi taban (promo.gap, lvlReady) yüzünden bekledi mi
            ulWas = false,
            ulFrom = 0;
          // ulti dolum süresi (gerçek sn): ateşlemeden (ya da mesai başından) hazır olana
          const ulFill = [];
          // hasar kaynağı (damagePlayer src: boss/mermi türü; temas ayrı): toplam can oranı
          const src = {};
          {
            const od = G.damagePlayer.bind(G);
            G.damagePlayer = (d, sr, ...a) => {
              const h0 = p.hp;
              od(d, sr, ...a);
              if (p.hp < h0) src[sr ?? '?'] = (src[sr ?? '?'] ?? 0) + (h0 - p.hp) / p.maxHp;
            };
          }
          // hasar kaynağı dökümü (F2G): adımda candan düşen parçalar anahtarıyla (GameScene.hurtTap); saat kaydında net
          // düşüş (`hurt`) bu brüt parçalara oranla dağıtılır (`by`), yani by toplamı = hurt (iyileşme payı orantılı)
          let tap = {};
          G.hurtTap = (k, d) => {
            if (d > 0) tap[k] = (tap[k] ?? 0) + d;
          };
          const H = () => (hr[hourKey()] ??= { n: 0, en: 0, minHp: 1, hurt: 0, promo: 0, lv: 0, by: {} });
          const st = { lv: 1, evo: false, br: null, brT: null, brDmg: null };
          const startDmg = () => START_IDS.reduce((a, id) => a + (G.stats[id] ?? 0), 0);
          // START: başlangıç silahı zorla (ilk adımdan önce; ikinci başlangıç silahı kalır). KEEP: yanına ekle
          if (START) {
            const s0 = window.__ofisData.PERSONA[persona].start;
            if (s0 !== START) {
              if (!KEEP) delete G.w[s0];
            }
            G.w[START] = START_LV;
            st.lv = START_LV;
          }
          // Faz 2 sayaçları
          const f2 = {
            mod: 0,
            dept: 0,
            trade: 0,
            ban: 0,
            mid: 0,
            deptOff: false,
          };
          // diyalog seçimi: ara sahne (mid) anında, olay eyleminden önce (systems/choices-fx.ts botChoose)
          if (CH && window.__ofisChoices) {
            const PICK = ['listen', 'a', 'b', 'cut'],
              oe = G.runEvent.bind(G);
            G.runEvent = (ev) => {
              if (ev.mid) {
                const h = [...ev.mid].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, seed * 7919);
                window.__ofisChoices.botChoose(G, ev.mid, CH === 'rand' ? PICK[h % 4] : CH);
              }
              return oe(ev);
            };
          }
          G.ultiAuto = ULTI; // otomatik ulti kuralı (Ayarlar'dakiyle aynı)
          const orig = G.recompute.bind(G);
          G.recompute = () => {
            orig();
            G.p.dtk *= K;
            if (DMGX !== 1) G.p.dmgMul *= DMGX;
            if (VAC !== 1) G.p.magnet *= VAC;
          };
          G.recompute();
          // boss'a verilen hasar ve yenilen boss sayısı (Cenk: "Serkan'la hiçbir boss'u kesemedim")
          let bossDmg = 0;
          const oh = G.hit.bind(G);
          G.hit = (e, ...a) => {
            const h = e.hp;
            oh(e, ...a);
            if (e.boss && !e.seg) bossDmg += Math.max(0, h - e.hp);
          };
          let s = seed * 9301 + 49297;
          const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
          const isTrade = (x) =>
            x.kind === 'p' && G.f2.on && ['mesai', 'acikkapi', 'multitask', 'odak', 'kosu'].includes(x.id);
          const want = (x) =>
            PICK === 'trade'
              ? isTrade(x)
              : /^mod[A-D]$/.test(PICK ?? '')
                ? x.kind === 'mod' &&
                  !x.swap &&
                  x.br === PICK.slice(3).toLowerCase() &&
                  (!KEEP || x.id === START)
                : PICK === 'dept'
                  ? x.kind === 'dept'
                  : PICK === 'noMod'
                    ? x.kind !== 'mod'
                    : false;
          // SKILL=1 (güçlü bot; üst yorum): kapalıyken aşağıdaki işlevler hiç çağrılmaz.
          /** evrim farkında kart puanı: eş pasif (tarif) ve silah kademesi önde; beraberlikte ilk kart (RNG yok) */
          const skillScore = (x) => {
            const hp = p.hp / p.maxHp,
              w = (id) => G.w?.[id] ?? 0,
              pa = (id) => G.pas?.[id] ?? 0;
            if (x.kind === 'evo') return 100;
            if (x.kind === 'mod') return 50;
            if (x.kind === 'dept') return 30;
            if (x.kind === 'perk') return 22;
            if (x.kind === 'heal') return hp < 0.5 ? 40 : 4;
            if (x.kind === 'w') {
              const pair = EVOP.filter((e) => e[0] === x.id).map((e) => e[1]),
                has = pair.some((q) => pa(q) > 0),
                lv = w(x.id);
              if (lv > 0) return 40 + (lv < 3 ? 12 : 0) + (has ? 14 : 0);
              return 24 + (has ? 22 : 0);
            }
            if (x.kind === 'p') {
              const need = EVOP.some((e) => e[1] === x.id && w(e[0]) > 0),
                soon = EVOP.some((e) => e[1] === x.id && w(e[0]) >= 2),
                lv = pa(x.id);
              if (lv === 0 && need) return 70 + (soon ? 10 : 0);
              if (need) return 28;
              return lv === 0 ? 14 : 12;
            }
            return 10;
          };
          const skillPick = (opts) => {
            let best = opts[0],
              bs = -1;
            for (const x of opts) {
              const v = skillScore(x);
              if (v > bs) {
                bs = v;
                best = x;
              }
            }
            return best;
          };
          let skillDir = null; // önceki karenin yönü (titreşimi azaltır)
          const segDist = (x, y, x0, y0, ux, uy, len) => {
            const t = Math.max(0, Math.min(len, (x - x0) * ux + (y - y0) * uy));
            return Math.hypot(x - (x0 + ux * t), y - (y0 + uy * t));
          };
          /** kıstırma + hedef arama: 16 yönü H sn ufukta puanlar, en düşük maliyetli yönün birim vektörü */
          const skillSteer = (lx, ly) => {
            const H = SKILL.hz,
              reach = Math.max(14, p.spd * H),
              th = [];
            for (const e of G.en) {
              if (e.dead || e.ally) continue;
              const dx = e.x - p.x,
                dy = e.y - p.y;
              if (dx * dx + dy * dy < 300 * 300) th.push(e);
            }
            const lanes = [],
              circles = [];
            for (const e of th) {
              const d = e.dsh;
              if (d && (d.st === 'tele' || d.st === 'dash'))
                lanes.push({
                  x0: e.x,
                  y0: e.y,
                  ux: d.ux,
                  uy: d.uy,
                  len: d.st === 'tele' ? 160 : Math.max(0, 150 - d.went) + 10,
                  w: 26,
                  wt: 4,
                });
              else if (d && d.st === 'walk') {
                const dx = p.x - e.x,
                  dy = p.y - e.y,
                  dd = Math.hypot(dx, dy) || 1;
                if (dd < 150)
                  lanes.push({ x0: e.x, y0: e.y, ux: dx / dd, uy: dy / dd, len: 170, w: 22, wt: 1.5 });
              }
              if (e.boss && e.atk) {
                for (const z of Object.values(e.atk.zone ?? {}))
                  circles.push({ x: z.x, y: z.y, r: 95, wt: 3 });
                for (const bm of Object.values(e.atk.beam ?? {}))
                  lanes.push({
                    x0: e.x,
                    y0: e.y,
                    ux: Math.cos(bm.a),
                    uy: Math.sin(bm.a),
                    len: 420,
                    w: 30,
                    wt: 4,
                  });
                if (e.atk.busy && (e.wind ?? 0) > 0) {
                  if (e.ddx || e.ddy)
                    lanes.push({ x0: e.x, y0: e.y, ux: e.ddx, uy: e.ddy, len: 320, w: 38, wt: 4 });
                  else circles.push({ x: e.x, y: e.y, r: 125, wt: 3 });
                }
              }
            }
            for (const b of G.ebul ?? []) {
              if (b.dead) continue;
              const sp = Math.hypot(b.vx, b.vy);
              if (sp < 1 || (b.x - p.x) ** 2 + (b.y - p.y) ** 2 > 260 * 260) continue;
              lanes.push({ x0: b.x, y0: b.y, ux: b.vx / sp, uy: b.vy / sp, len: sp * H * 1.4, w: 16, wt: 2 });
            }
            for (const bd of G.bands ?? [])
              if (bd.t < bd.T + 0.05)
                lanes.push({ x0: bd.x, y0: p.y - 400, ux: 0, uy: 1, len: 800, w: bd.w / 2 + 10, wt: 5 });
            const crowdAt = (x, y, r = 80) => {
              let n = 0;
              for (const e of th) if ((e.x - x) ** 2 + (e.y - y) ** 2 < r * r) n++;
              return n;
            };
            // temel yön: baskı altında eski kaçış vektörü (lx, ly: itme + puan + merkez); baskı yokken daha geniş yarıçaplı
            // hedef (zarf > simit (can azsa) > eşya > kırılabilir > gem), hedef çevresi kalabalık değilse
            const n110 = th.filter((e) => (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 110 * 110).length,
              L0 = Math.hypot(lx, ly) || 1;
            let u0 = [lx / L0, ly / L0];
            const near = (list, R) =>
              list
                .map((k) => [k, Math.hypot(k.x - p.x, k.y - p.y)])
                .filter(([k, d]) => d < R && crowdAt(k.x, k.y) <= SKILL.crowd)
                .sort((a, b) => a[1] - b[1])[0]?.[0];
            if (n110 === 0) {
              const pk = (G.picks ?? []).filter((k) => !k.got),
                hurt = p.hp < p.maxHp * 0.7;
              const goal =
                near(
                  pk.filter((k) => k.k === 'zarf'),
                  SKILL.rz,
                ) ??
                near(
                  pk.filter((k) => k.k === 'simit' && hurt),
                  SKILL.rz * 0.9,
                ) ??
                near(
                  pk.filter((k) => ['sil', 'klasor', 'bakim'].includes(k.k)),
                  SKILL.rz * 0.8,
                ) ??
                (G.loot
                  ? near(
                      [...G.loot.props.values()].filter((q) => q.broke === null),
                      SKILL.rp,
                    )
                  : null) ??
                near(
                  G.gems.filter((g) => !g.got),
                  SKILL.rg,
                );
              if (goal) {
                const gd = Math.hypot(goal.x - p.x, goal.y - p.y) || 1;
                u0 = [(goal.x - p.x) / gd, (goal.y - p.y) / gd];
              }
            }
            // uzaktan kalabalık itmesi (eski itme 110 px'te biter): 110–200 px halkadaki düşmandan aynı biçimde uzaklaş
            if (SKILL.cr) {
              let fx = 0,
                fy = 0;
              for (const e of th) {
                const dx = p.x - e.x,
                  dy = p.y - e.y,
                  d2 = dx * dx + dy * dy;
                if (d2 >= 110 * 110 && d2 < 200 * 200) {
                  fx += (dx / d2) * SKILL.cr;
                  fy += (dy / d2) * SKILL.cr;
                }
              }
              if (fx || fy) {
                const m = Math.hypot(fx, fy);
                u0 = [u0[0] + (fx / m) * Math.min(1, m * 100), u0[1] + (fy / m) * Math.min(1, m * 100)];
                const l = Math.hypot(u0[0], u0[1]) || 1;
                u0 = [u0[0] / l, u0[1] / l];
              }
            }
            // sıradan an (şerit, alan, mermi, bant yok): sürekli yön, 16 yöne yuvarlama yok
            if (!lanes.length && !circles.length) {
              skillDir = u0;
              return u0;
            }
            const W = WALLBOT && G.walls;
            let best = null,
              bc = 1e9;
            for (let i = 0; i < 16; i++) {
              const a = (i * Math.PI) / 8,
                ux = Math.cos(a),
                uy = Math.sin(a),
                qx = p.x + ux * reach,
                qy = p.y + uy * reach;
              if (W) {
                const c = W.cfg;
                if ([8, 16, reach].some((d) => W.hit(p.x + ux * d, p.y + c.foot + uy * d, c.hw, c.hh)))
                  continue;
              }
              let c = -SKILL.al * (ux * u0[0] + uy * u0[1]);
              for (const e of th) {
                const dd = Math.hypot(p.x - e.x, p.y - e.y) || 1,
                  m = Math.min(dd, (e.stun > 0 ? 0 : e.spd || 30) * H),
                  ex = e.x + ((p.x - e.x) / dd) * m,
                  ey = e.y + ((p.y - e.y) / dd) * m,
                  d = Math.hypot(qx - ex, qy - ey),
                  R = (e.r || 6) + (e.boss ? 44 : 30);
                if (d < R) c += SKILL.cd * (e.boss ? 3 : 1) * ((R - d) / R) ** 2 * (1 + (e.dmg || 5) / 12);
                if (d < 130) c += SKILL.cd * 0.12;
              }
              for (const l of lanes) {
                const d = Math.min(
                  segDist(qx, qy, l.x0, l.y0, l.ux, l.uy, l.len),
                  segDist((p.x + qx) / 2, (p.y + qy) / 2, l.x0, l.y0, l.ux, l.uy, l.len),
                );
                c += SKILL.dm * l.wt * (d < l.w ? 1 : d < l.w * 1.6 ? 0.3 : 0);
              }
              for (const z of circles) {
                const d = Math.hypot(qx - z.x, qy - z.y);
                if (d < z.r) c += SKILL.dm * z.wt * ((z.r - d) / z.r + 0.3);
              }
              if (skillDir) c += 0.05 * (1 - (ux * skillDir[0] + uy * skillDir[1]));
              if (c < bc) {
                bc = c;
                best = [ux, uy];
              }
            }
            skillDir = best;
            return best ?? [0, 0];
          };
          // evrim sayımı (G): kart ya da zarf, kaynaktan bağımsız; run'da G.w'ye giren evrim id'leri (wd.json `evo`)
          const evoSeenRun = new Set();
          const noteEvo = () => {
            for (const id in G.w ?? {}) if (EVO_IDS.includes(id)) evoSeenRun.add(id);
          };
          let evoOffer = 0,
            evoTaken = 0,
            evoAt = null,
            perkPick = 0,
            picks = 0,
            evoRt = null;
          // T30g döküm (belge §4): seçilen her kartın gerçek sn'si, ekrandaki gem sayısı (10 karede bir), hasar serisi
          const pickT = [],
            gemN = [],
            dmgS = [];
          const cards = {}; // kart anahtarı → [teklif, seçim]
          const key = (x) =>
            x.kind === 'heal'
              ? `heal:${x.amt}`
              : x.kind === 'mod'
                ? `mod:${x.id}:${x.br}`
                : isTrade(x)
                  ? `trade:${x.id}`
                  : `${x.kind}:${x.id}`;
          let hurt = 0,
            minHp = 1,
            f = 0,
            lastHp = p.hp,
            revEnd = -1e9; // T40: boss giriş kartının son açık olduğu an (G.rt)
          // E6b takılma: joystick basılıyken istenen yolun %40'ından azını yürüyen adım oranı (`blk.b`, duvarsızda da
          // ~%4,5 taban: dondurma, sersemleme, yavaşlatma); duvar payı `blk.w`: bu adımda istenen yönde ayak kutusu duvara
          // değiyor (yalnız duvarlı run)
          const blk = { n: 0, b: 0, w: 0 };
          // DENS (T7): görüş kutusu yoğunluk serisi
          const dens = [];
          // IV (ADR 0022): mülakat kartı atlanır; grup dökümü sayacı (nefes satırında olmamalı, §2.3 kabul 2)
          const ivm = BREATH && G.iv ? { rt900: null, pours: 0, breathPours: 0, alive17: [] } : null;
          if (ivm) {
            G.iv.card = 0;
            const ws = G.waves?.step?.bind(G.waves);
            if (ws)
              G.waves.step = (t, o) => {
                const out = ws(t, o);
                if (out.length) {
                  ivm.pours++;
                  if (BREATH.some(([a, b]) => t >= a && t < b)) ivm.breathPours++;
                }
                return out;
              };
          }
          // fazla mesai ölçümü: saat başı süre (sn), boss süresi, seçilen lanetler, gün kazanıldı mı (stay)
          const ot = { hourAt: [0], bossAt: {}, bossSecs: {}, curses: [], dayWin: false, lastHour: 1 };
          for (; f < LIMIT / dt; f++) {
            if (G.over) {
              // Mülakat 18:00 "Kal?" (2026-12-18): FM ölçülmüyorsa "Git" → Sizi Ararız (bugünkü ölçü yolu)
              if (G.iv && !G.iv.finale && !G.ot && G.dayDone && !(OTM && ENTRY === 'stay')) {
                G.dayDone();
                continue;
              }
              // ENTRY=stay: gün kazanıldı → "Kal" (kart beklenmez)
              if (OTM && ENTRY === 'stay' && !G.ot && G.t >= 900) {
                ot.dayWin = true;
                ot.hourAt = [f * dt];
                G.otStay();
                lastHp = p.hp;
                continue;
              }
              break;
            }
            if (G.ot) {
              const R = G.ot.run;
              if (R.phase === 'breather' && R.final && !NIGHT) {
                G.otGoHome(); // 24:00: Eve git (zafer)
                continue;
              }
              if (R.phase === 'breather') {
                const c = G.ot.offer.length ? G.ot.offer[Math.floor(rnd() * G.ot.offer.length)] : null;
                if (c) ot.curses.push(c);
                G.otPick(c);
                continue;
              }
              if (R.hour !== ot.lastHour) {
                ot.hourAt.push(f * dt);
                ot.lastHour = R.hour;
              }
              if (R.phase === 'boss' && ot.bossAt[R.hour] == null) ot.bossAt[R.hour] = f * dt;
              if (R.phase !== 'boss' && ot.bossAt[R.hour] != null && ot.bossSecs[R.hour] == null)
                ot.bossSecs[R.hour] = Math.round(f * dt - ot.bossAt[R.hour]);
            }
            if (G.choosing && stepped) {
              // yeni terfi ekranı (aynı ekrandaki 2/2 ve kuyruktaki terfiler adım atmadan seçilir: tek ekran)
              stepped = false;
              promo.push({
                rt: +(f * dt).toFixed(2),
                h: hourKey(),
                lv: p.level,
                w: waited,
                b: G.bosses.some((x) => !x.dead && !x.seg), // T40 bilgi: boss sahadayken açıldı
                // T40 sert kural: boss doğuşundan ya da giriş kartı kapanışından sonraki 5 sn içinde açıldı mı
                bi:
                  G.rt - revEnd < 5 || G.bosses.some((x) => !x.dead && !x.seg && G.rt - (x.born ?? -1e9) < 5),
              });
              waited = false;
              H().promo++;
            }
            if (G.choosing) {
              // KAPSAM: eldeki silahların etiketiyle ortak etiketi olmayan silah kartını çıkar (hak bitene kadar)
              if (window.__tagsOf && G.f2.kapsam > 0) {
                const own = new Set(Object.keys(G.w).flatMap((id) => window.__tagsOf(id)));
                const i = G.options.findIndex(
                  (x) => x.kind === 'w' && !window.__tagsOf(x.id).some((t) => own.has(t)),
                );
                if (i >= 0 && G.banCard(i)) {
                  f2.ban++;
                  continue;
                }
              }
              // noMod: yalnız (KEEP'te START'ın) Tadil teklifi varken dal dışı kart; diğer terfiler rastgele (eşli kalsın)
              const modUp = G.options.some((x) => x.kind === 'mod' && (!KEEP || x.id === START));
              const pref = PICK && (PICK !== 'noMod' || modUp) ? G.options.find(want) : null;
              const o =
                pref ??
                (SKILL?.pk && rnd() < SKILL.ps
                  ? skillPick(G.options)
                  : G.options[Math.floor(rnd() * G.options.length)]);
              if (G.options.some((x) => x.kind === 'dept')) f2.deptOff = true;
              if (o.kind === 'mod') f2.mod++;
              if (o.kind === 'dept') f2.dept++;
              if (isTrade(o)) f2.trade++;
              if (G.t >= 270 && G.t <= 450) f2.mid++;
              if (G.options.some((x) => x.kind === 'evo')) evoOffer++;
              if (o.kind === 'evo') {
                evoTaken++;
                evoAt ??= +G.t.toFixed(0); // ilk evrimin oyun saati (t; 09:00 = 0)
                evoRt ??= +(f * dt).toFixed(1); // ilk evrimin gerçek sn'si
              }
              if (o.kind === 'perk') perkPick++;
              for (const x of G.options) (cards[key(x)] ??= [0, 0])[0]++;
              cards[key(o)][1]++;
              picks++;
              pickT.push(+(f * dt).toFixed(2));
              G.choose(o);
              // START: sv ve Tadil dalı seçim anında (mesai sonunda sahne alanları sıfırlanabilir)
              if (START) {
                st.lv = Math.max(st.lv, ...START_IDS.map((id) => G.w[id] ?? 0));
                st.evo ||= START_IDS.slice(1).some((id) => G.w[id]);
                // Faz D imza değiştiricisi (kmod) ya da Tadil dalı: ilk alınan dal
                const kb = G.f2?.kTaken?.[START]?.[0] ?? G.f2?.mod?.[START];
                if (st.br === null && kb) {
                  st.br = kb;
                  st.brT = Math.round(G.t);
                  st.brDmg = Math.round(startDmg());
                }
              }
              continue;
            }
            if (f % 10 === 0) noteEvo();
            // kaçış: 110 px içindeki düşmanlardan itme, yoksa en yakın puana git, hafif merkeze dönüş
            let vx = 0,
              vy = 0;
            // CONE (yön tabanlı silah, FIGHT; T26 tur 2): oyuncu rüzgârın ritmini ve menzilini görür. Diğer FIGHT
            // botları gibi boss'a 70 px'e yaklaşıp dolanır; silah dolmak üzereyken (≤ 0,4 sn), boss menzil + 30 px
            // içindeyse ve tehlike düşükse (boss dışı kalabalık itmesi < AIM_SAFE) boss'a döner (hareket vektörü = nişan; çok
            // yakında ~40° yanlar, boss ±45° konide kalır). Rüzgâr esince bırakır: yaklaş, vur, geç, dön.
            const AIM_SAFE = 0.06; // ~tek düşman 17 px'te ya da üçü 50 px'te: daha yakınsa önce kaç
            const aimBo = CONE && G.bosses.find((b) => !b.dead && !b.seg);
            let aimFace = false,
              cx = 0, // boss (ve Hayro'nun sırası) dışı kalabalığın itmesi (CONE tehlike ölçüsü; vx/vy'ye etkisi yok)
              cy = 0;
            if (aimBo) {
              const wk = G.w.poyraz ? 'poyraz' : 'lodos',
                lv = G.w[wk] ?? 0,
                dd = Math.hypot(aimBo.x - p.x, aimBo.y - p.y);
              const aimR = lv ? CONE[wk][Math.min(lv, CONE[wk].length) - 1] : 0;
              aimFace = lv > 0 && (G.wt[wk] ?? 0) <= 0.4 && dd < aimR + 30;
            }
            for (const e of G.en) {
              if (e.dead) continue;
              const dx = p.x - e.x,
                dy = p.y - e.y,
                d2 = dx * dx + dy * dy;
              // FIGHT=1: boss'tan kaçmaz, 70 px'e kadar yaklaşıp etrafında dolanır (oyuncu gibi dövüşür)
              const near = FIGHT && e.boss ? 45 : 110;
              if (d2 < near * near) {
                const w = (e.boss && !FIGHT ? 3 : 1) / Math.max(40, d2);
                vx += dx * w;
                vy += dy * w;
                if (!e.boss && !e.seg) {
                  cx += dx * w;
                  cy += dy * w;
                }
              }
            }
            const bo = FIGHT && G.bosses.find((b) => !b.dead && !b.seg);
            if (bo) {
              const dx = bo.x - p.x,
                dy = bo.y - p.y,
                d = Math.hypot(dx, dy);
              if (aimFace && d > 1e-6 && Math.hypot(cx, cy) < AIM_SAFE) {
                // vuruş anı (tehlike düşükken): kalabalık itmesi yönü ezmesin (yön = nişan); sıkışınca önce kaçar
                const a = d < 40 ? 0.7 : 0, // yakında ~40° yanla: çarpışma yok, boss ±45° konide
                  cs = Math.cos(a),
                  sn = Math.sin(a),
                  ux = dx / d,
                  uy = dy / d;
                vx = ux * cs - uy * sn;
                vy = ux * sn + uy * cs;
              } else if (d > 70) {
                vx += (dx / d) * 0.01;
                vy += (dy / d) * 0.01;
              } else {
                vx += (-dy / d) * 0.006;
                vy += (dx / d) * 0.006;
              }
            }
            // IV (G, survivor-mode §4.2): oyuncu gibi parlayan zarfa gider (evrim yalnız zarftan); baskı yokken puandan önce.
            // C (loot profili açıkken, G.loot): yerdeki Tümünü Sil / Ortak Klasör / Sistem Bakımda, can < %70 iken simit
            // ve sağlam kırılabilir de hedef (oyuncunun üst sınırı: gördüğünü kırar, düşeni alır)
            const lootK = G.loot
              ? ['zarf', 'sil', 'klasor', 'bakim', ...(p.hp < p.maxHp * 0.7 ? ['simit'] : [])]
              : ['zarf'];
            const zarf =
              G.iv && Math.hypot(vx, vy) < 0.004
                ? [
                    ...(G.picks ?? []).filter((k) => lootK.includes(k.k) && !k.got),
                    ...(G.loot ? [...G.loot.props.values()].filter((q) => q.broke === null) : []),
                  ]
                    .map((k) => [k, Math.hypot(k.x - p.x, k.y - p.y)])
                    .filter(([, d]) => d < 260)
                    .sort((a, b) => a[1] - b[1])[0]?.[0]
                : null;
            if (zarf) {
              vx = zarf.x - p.x;
              vy = zarf.y - p.y;
            } else if (Math.hypot(vx, vy) < 0.004) {
              let best = null,
                bd = 1e9;
              for (const g of G.gems) {
                if (g.got) continue;
                const d = Math.hypot(g.x - p.x, g.y - p.y);
                if (d < bd) {
                  bd = d;
                  best = g;
                }
              }
              if (best && bd < 160) {
                vx = best.x - p.x;
                vy = best.y - p.y;
              }
            }
            vx += -p.x * 0.0004;
            vy += -p.y * 0.0004;
            if (SKILL?.st) [vx, vy] = skillSteer(vx, vy);
            // E6: oyuncu gibi duvarı görür: istenen yön 24 px ileride duvara değiyorsa ±30°…±150° döndürüp
            // ilk açık yönü seçer (yön tercihi: kaçışa en yakın açı). Duvarsız sürümde (G.walls yok) etkisiz.
            const W = WALLBOT && G.walls;
            if (W) {
              const c = W.cfg,
                L0 = Math.hypot(vx, vy) || 1,
                ux = vx / L0,
                uy = vy / L0,
                fy = p.y + c.foot,
                open = (a) => {
                  const cs = Math.cos(a),
                    sn = Math.sin(a),
                    ax = ux * cs - uy * sn,
                    ay = ux * sn + uy * cs;
                  for (const d of [8, 16, 24]) if (W.hit(p.x + ax * d, fy + ay * d, c.hw, c.hh)) return null;
                  return [ax, ay];
                };
              if (!open(0))
                for (const k of [1, 2, 3, 4, 5]) {
                  const a = (k * Math.PI) / 6,
                    o = open(a) ?? open(-a);
                  if (o) {
                    vx = o[0];
                    vy = o[1];
                    break;
                  }
                }
            }
            const L = Math.hypot(vx, vy) || 1;
            G.joy = { ox: 0, oy: 0, x: (vx / L) * 44, y: (vy / L) * 44 };
            // AIM=1: kısa bir an en yakın düşmana dön (bakış ona), sonra kaçışa devam
            if (AIM && (G.__aimK = (G.__aimK ?? 0) + 1) % AIM.every < AIM.for) {
              const t = G.nearest(p.x, p.y, 1, AIM.R)[0];
              if (t) {
                const ax = t.x - p.x,
                  ay = t.y - p.y,
                  aL = Math.hypot(ax, ay) || 1;
                G.joy = { ox: 0, oy: 0, x: (ax / aL) * 44, y: (ay / aL) * 44 };
              }
            }
            // Timur dur-bas: ulti aktifken dur; hazırken boss görüşte (≤ 220 px) ya da 90 px'te ≥ 12 düşman → dur + bas
            const U = G.ultiBar;
            if (ULTI && persona === 'timur' && U) {
              if (U.active > 0) G.joy = null;
              else if (U.ready) {
                let crowd = 0;
                for (const e of G.en) if (!e.dead && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 90 * 90) crowd++;
                const boss = G.bosses.some(
                  (b) => !b.dead && !b.seg && (b.x - p.x) ** 2 + (b.y - p.y) ** 2 < 220 * 220,
                );
                if (boss || crowd >= 12) {
                  G.joy = null; // bu adım durur (hız < 5 px/sn): ulti dünya ×0,1 ile başlar
                  if (G.canPressUlti()) G.fireUlti();
                }
              }
            }
            {
              const j = G.joy,
                x0 = p.x,
                y0 = p.y;
              G.step(dt);
              if (G.revealing) revEnd = G.rt;
              if (ivm) {
                if (ivm.rt900 == null && G.t >= 900) ivm.rt900 = +((f + 1) * dt).toFixed(2);
                if (G.t >= 800 && G.t < 900 && f % 10 === 0)
                  ivm.alive17.push(G.en.filter((e) => !e.dead).length);
              }
              if (j) {
                const want = p.spd * dt;
                blk.n++;
                if (want > 0.3 && Math.hypot(p.x - x0, p.y - y0) < 0.4 * want) {
                  blk.b++;
                  const W = G.walls,
                    L = Math.hypot(j.x - j.ox, j.y - j.oy) || 1,
                    c = W?.cfg;
                  if (
                    W &&
                    W.hit(
                      x0 + ((j.x - j.ox) / L) * (want + 1),
                      y0 + c.foot + ((j.y - j.oy) / L) * (want + 1),
                      c.hw,
                      c.hh,
                    )
                  )
                    blk.w++;
                }
              }
            }
            stepped = true;
            if (G.pendingLv > 0 && !G.choosing && G.rt < G.lvlReady) waited = true;
            {
              const U = G.ultiBar;
              if (U) {
                const rd = U.ready;
                if (rd && !ulWas) ulFill.push({ s: +(f * dt - ulFrom).toFixed(1), h: hourKey() });
                if (!rd && ulWas) ulFrom = f * dt;
                ulWas = rd;
              }
            }
            if (DENS && f % 5 === 0) {
              let nv = 0,
                nx = 0;
              for (const e of G.en)
                if (!e.dead && !e.boss && !e.ally && G.onScreen(e)) {
                  nv++;
                  if (e.lead === 'x') nx++;
                }
              const bl = G.bosses.filter((b) => !b.dead && !b.seg).length;
              const DR = G.dens?.d;
              dens.push([
                +(f * dt).toFixed(2),
                Math.round(G.t),
                nv,
                nx,
                bl,
                DR ? +DR.base.toFixed(1) : -1,
                DR ? DR.phase[0] : '-',
              ]);
              for (const b of bossAll) if (b.dead && b.__rt1 == null) b.__rt1 = f * dt;
            }
            {
              const o = H();
              if (f % 20 === 0) {
                o.n++;
                o.en += G.en.filter((e) => !e.dead && !e.boss).length;
              }
              o.minHp = Math.min(o.minHp, p.hp / p.maxHp);
              o.lv = p.level;
              o.k = p.kills; // kümülatif devirme (saat sonu): §7.1 ₺ kalibrasyonu, 13:00 ölüm primi
              o.dmg = Object.values(G.stats ?? {}).reduce((a, x) => a + (+x || 0), 0); // toplam verilen hasar (kümülatif)
              if (p.hp < lastHp) {
                const D = lastHp - p.hp;
                o.hurt += D;
                const g = Object.values(tap).reduce((a, x) => a + x, 0);
                if (g > 0) for (const k in tap) o.by[k] = (o.by[k] ?? 0) + (D * tap[k]) / g;
                else o.by['?'] = (o.by['?'] ?? 0) + D; // dökümde olmayan kaynak
              }
              tap = {};
            }
            if (f % 10 === 0) {
              let n = 0,
                all = 0;
              for (const g of G.gems)
                if (!g.got) {
                  all++;
                  if (G.onScreen(g)) n++;
                }
              gemN.push([n, all]);
            }
            if (f % 100 === 0)
              dmgS.push([
                Math.round(f * dt),
                Math.round(G.t),
                Math.round(Object.values(G.stats ?? {}).reduce((a, x) => a + (+x || 0), 0)),
                p.level,
              ]);
            if (p.hp < lastHp) hurt += lastHp - p.hp;
            lastHp = p.hp;
            minHp = Math.min(minHp, p.hp / p.maxHp);
          }
          const bossSeen = G.bosses.filter((b) => !b.seg).length,
            bossDead = G.bosses.filter((b) => !b.seg && b.dead).length;
          const R = G.ot?.run;
          // FM kazanma tanımı modun verisinden (modes.json stayRules → G.ot.rule, overtime.ts stayRuleOf; Cenk
          // 2026-12-19): `evening` (Hikâye) = Sabahla (09:00'a dayandı, how 'dawn'); `sizi` (Mülakat, 3 saat) = son
          // saate ulaştı ya da Sizi Ararız'a vardı. Kural yoksa (başlık girişi) `evening`.
          const otDef = G.ot?.rule?.end === 'sizi' ? 'sizi' : 'dawn',
            otWin = R
              ? otDef === 'sizi'
                ? R.phase === 'won' || !!G.iv?.finale || R.hoursDone >= (G.ot.rule?.hours ?? Infinity)
                : R.phase === 'dawn'
              : false;
          return {
            ot: R
              ? {
                  min: R.clockMin(),
                  hour: R.hour,
                  how: R.phase,
                  win: otWin,
                  def: otDef,
                  hoursDone: R.hoursDone,
                  hourAt: ot.hourAt,
                  end: f * dt,
                  bossSecs: ot.bossSecs,
                  curses: ot.curses,
                  dayWin: ot.dayWin,
                  stalls: R.stalls,
                  rushes: R.rushes ?? 0,
                  // takılı koşu tanısı: evre, saat, boss canı, iş yükü, takviye
                  diag: R.over
                    ? null
                    : {
                        phase: R.phase,
                        phaseT: Math.round(R.phaseT),
                        q: R.q,
                        killed: R.killed,
                        spawned: R.spawned,
                        hourStalls: R.hourStalls,
                        alive: G.en.filter((e) => e.otb && !e.dead).length,
                        en: G.en.filter((e) => !e.dead).length,
                        boss: G.bosses
                          .filter((b) => !b.dead && !b.seg)
                          .map((b) => `${b.type} ${Math.round(b.hp)}/${Math.round(b.maxhp)}`),
                        bossDist: G.bosses
                          .filter((b) => !b.dead && !b.seg)
                          .map((b) => Math.round(Math.hypot(b.x - p.x, b.y - p.y))),
                        hp: Math.round(p.hp),
                        lv: p.level,
                        w: Object.keys(G.w ?? {}),
                      },
                }
              : { dayWin: ot.dayWin, min: -1 },
            bossDmg: Math.round(bossDmg),
            lead: G.lead ? { ...G.lead.n } : null, // BL1 Boss lider sayaçları (BL=1)
            bossSeen,
            bossDead,
            win: R ? otWin : G.over && G.t >= 900, // FM koşusunda modun FM kazanma tanımı (yukarıda)
            stuck: !G.over,
            zoom: G.cameras.main.zoom, // PHONE=1 + IV=1: 3 (geniş kamera); DPR 1: 1
            ofx: G.ofx?.fx, // UP: run'da geçerli Teklif Paketi / Özlük toplam etkisi (tavanlı)
            iv: ivm
              ? {
                  rt900: ivm.rt900,
                  done: !!G.iv?.done,
                  met: !!G.iv?.met,
                  hidden: !!G.iv?.hidden,
                  endured: +(G.iv?.finale?.T ?? 0).toFixed(1),
                  pours: ivm.pours,
                  breathPours: ivm.breathPours,
                  alive17: ivm.alive17.length
                    ? [...ivm.alive17].sort((a, b) => a - b)[Math.floor(ivm.alive17.length / 2)]
                    : null,
                  log: G.iv?.log ?? [],
                  dash: G.dashStat ? { ...G.dashStat } : null, // atılan düşman: uyarı / atılma / temas eden atılma
                }
              : null,
            wallBlk: blk.n ? +(blk.b / blk.n).toFixed(4) : 0, // E6b takılma (adım oranı, her nedenden)
            wallHit: blk.n ? +(blk.w / blk.n).toFixed(4) : 0, // E6b duvar takılması (adım oranı, duvara değen)
            secs: Math.round(f * dt),
            t: Math.round(G.t),
            kills: p.kills,
            gold: G.bullion ? { ...G.bullion.total } : null, // F6W gram altın (gün boyu toplanan)
            lv: p.level,
            hurt: Math.round(hurt),
            // hayatta kalma aracının emdiği hasar (systems/survival.ts; Pınar kalkan, Hüseyin tutanak)
            absorbed: Math.round(G.surv?.abs ?? 0),
            minHp: +minHp.toFixed(2),
            revUsed: p.revive,
            evo: (noteEvo(), Math.max(evoTaken, evoSeenRun.size)),
            evoCard: evoTaken,
            evoZarf: (G.evoLog ?? []).filter((x) => x.src === 'zarf').length,
            loot: G.loot ? structuredClone(G.loot.stats) : null, // C kırılabilir/eşya sayacı (yalnız loot profili açık mod)
            evoAt,
            evoRt, // T30g: ilk evrimin gerçek sn'si
            pickT, // T30g: seçilen kartların gerçek sn'si (playtest-metrics pick60, picks)
            // T30g gem düşme şansı (balance.json drop): ekranda / sahada toplanmamış gem (10 karede bir örnek)
            gem: gemN.length
              ? {
                  scrMean: +(gemN.reduce((a, x) => a + x[0], 0) / gemN.length).toFixed(1),
                  scrP90: [...gemN.map((x) => x[0])].sort((a, b) => a - b)[Math.floor(gemN.length * 0.9)],
                  scrMax: Math.max(...gemN.map((x) => x[0])),
                  allMean: +(gemN.reduce((a, x) => a + x[1], 0) / gemN.length).toFixed(1),
                  allMax: Math.max(...gemN.map((x) => x[1])),
                }
              : null,
            dmgS, // T30g: [gerçek sn, oyun t, toplam hasar, sv] 100 karede bir
            // build tamamlanması: mesai sonu silah seviyeleri (evrim id'leri wd.json base ile analizde ayrılır)
            wl: { ...(G.w ?? {}) },
            evoOffer: evoOffer > 0,
            perkShare: picks ? perkPick / picks : 0,
            ulti: G.ultiBar?.used ?? 0,
            f2,
            ttk: G.bossLog,
            hr,
            promo,
            // ölmeden kalan boss'lar (sansürlü ölüm süresi): doğuş saati, yaşı, kalan can oranı
            bossLeft: G.bosses
              .filter((b) => !b.seg && !b.dead && b.__h != null)
              .map((b) => ({
                type: b.type,
                h: b.__h,
                age: +(G.rt - (b.born ?? G.rt)).toFixed(1),
                hp: +(b.hp / b.maxhp).toFixed(2),
              })),
            maxHp: p.maxHp,
            src,
            ulFill,
            // süresi dolup çekilen boss'lar (bossramp.json leave): doğuş saati
            bossGone: bossAll.filter((b) => b.left).map((b) => ({ type: b.type, h: b.__h })),
            ultiBossDmg: Math.round(G.ultiBar?.bossDmg ?? 0),
            dens: DENS ? dens : undefined,
            densN: DENS && G.dens ? { ...G.dens.d.n } : undefined,
            bossEv: DENS
              ? bossAll.map((b) => ({ type: b.type, s: b.__rt0, e: b.__rt1 ?? null, t: b.__h }))
              : undefined,
            cards,
            // START: silahın (+ evrim) toplam hasarı, Tadil dalı, son sv
            start: START
              ? {
                  dmg: Math.round(startDmg()),
                  ...st,
                }
              : null,
          };
        },
        [
          K,
          seed,
          FIGHT,
          ULTI,
          OTM ? OT_LIMIT : LIMIT,
          CH,
          persona,
          OTM,
          ENTRY,
          NIGHT,
          PICK,
          START,
          START_IDS,
          START_KEEP,
          START_LV,
          DMGX,
          VAC,
          WALLBOT,
          DENS,
          IV ? BREATH : null,
          Object.keys(WDJ).filter((id) => WDJ[id].evo),
          AIM,
          SKILL,
          EVOP,
          // yön tabanlı silahın menzili (weapons.ts lodos: len + 20), seviye başına
          FIGHT && AIMBOT && CONE_ON && AIM_HEROES.includes(persona)
            ? { lodos: WDJ.lodos.len.map((l) => l + 20), poyraz: WDJ.poyraz.len.map((l) => l + 20) }
            : null,
        ],
      );
      // R16: run sayaçları (GameScene.gl) ve kayıttaki biten hedefler
      const gl = GOALS
        ? await pg.evaluate(() => {
            const G = window.__ofis.scene.getScene('Game');
            let sv = null;
            try {
              sv = JSON.parse(localStorage.getItem('of_save_phaser_v1') || 'null');
            } catch {
              /* yok */
            }
            return { kw: G.gl?.kw ?? {}, done: sv?.goals?.done ?? [] };
          })
        : null;
      // R19: oyunun gördüğü sözleşme ve bu run'ın primi (kayıt her koşuda sıfırdan: earned = bu run)
      const ct = CONTRACT
        ? await pg.evaluate(() => {
            const G = window.__ofis.scene.getScene('Game');
            let sv = null;
            try {
              sv = JSON.parse(localStorage.getItem('of_save_phaser_v1') || 'null');
            } catch {
              /* yok */
            }
            return { id: G.contract, pay: sv?.earned ?? 0 };
          })
        : null;
      res.push({ K, persona, seed, ...r, gl, ct });
      if (process.env.DUMP) writeFileSync(process.env.DUMP, JSON.stringify(res)); // yarıda kesilirse de kalsın
    }
await b.close();
// DUMP=<dosya>: koşu başı sonuçlar (eşli karşılaştırma: aynı tohum, farklı PICK)
if (process.env.DUMP) writeFileSync(process.env.DUMP, JSON.stringify(res));
if (OTM) {
  // Fazla Mesai raporu (§9 hedef bantları)
  const hh = (m) =>
    m === 360
      ? '24:00'
      : `${String((18 + Math.floor(m / 60)) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const pct = (xs, q) => [...xs].sort((x, y) => x - y)[Math.min(xs.length - 1, Math.floor(q * xs.length))];
  const by = {};
  for (const r of res) (by[`${r.K} ${r.persona}`] ??= []).push(r);
  const all = res.filter((r) => r.ot.min >= 0);
  for (const [k, rs] of Object.entries(by)) {
    const ok = rs.filter((r) => r.ot.min >= 0),
      mins = ok.map((r) => r.ot.min);
    console.log(
      k.padEnd(12),
      `${ENTRY}`,
      'gün',
      ENTRY === 'stay' ? `${rs.filter((r) => r.ot.dayWin).length}/${rs.length}` : '-',
      'saat(med/p25/p75)',
      mins.length ? `${hh(pct(mins, 0.5))}/${hh(pct(mins, 0.25))}/${hh(pct(mins, 0.75))}` : '-',
      '24:00',
      `${ok.filter((r) => r.ot.how === 'won' || r.ot.min >= 360).length}/${ok.length}`,
      'Sabahçı',
      `${ok.filter((r) => r.ot.how === 'dawn').length}/${ok.length}`,
      `kazanma(${[...new Set(ok.map((r) => r.ot.def))].join('/') || '-'})`,
      `${ok.filter((r) => r.ot.win).length}/${ok.length}`,
      'takılı',
      ok.filter((r) => !['won', 'dead', 'dawn'].includes(r.ot.how)).length,
    );
  }
  const deaths = {},
    dur = {},
    ttk = {},
    cur = {};
  for (const r of all) {
    if (r.ot.how === 'dead') deaths[r.ot.hour] = (deaths[r.ot.hour] ?? 0) + 1;
    const H = [...r.ot.hourAt, r.ot.end];
    for (let i = 0; i + 1 < H.length && i < r.ot.hoursDone; i++) (dur[i + 1] ??= []).push(H[i + 1] - H[i]);
    for (const [h, s] of Object.entries(r.ot.bossSecs)) (ttk[h] ??= []).push(s);
    for (const c of r.ot.curses) cur[c] = (cur[c] ?? 0) + 1;
  }
  const nd = Object.values(deaths).reduce((a, b) => a + b, 0);
  console.log(
    'ölüm saati',
    Object.entries(deaths)
      .map(([h, n]) => `s${h} ${n} (%${Math.round((100 * n) / nd)})`)
      .join(' · ') || '-',
  );
  console.log(
    'saat süresi med (sn)',
    Object.entries(dur)
      .map(([h, xs]) => `s${h} ${Math.round(pct(xs, 0.5))}`)
      .join(' · '),
  );
  console.log(
    'boss TTK med (sn)',
    Object.entries(ttk)
      .map(([h, xs]) => `s${h} ${pct(xs, 0.5)}`)
      .join(' · '),
  );
  console.log(
    'lanet',
    JSON.stringify(cur),
    'takviye/koşu',
    (all.reduce((a, r) => a + (r.ot.stalls ?? 0), 0) / Math.max(1, all.length)).toFixed(1),
    'boss hızlanma/koşu',
    (all.reduce((a, r) => a + (r.ot.rushes ?? 0), 0) / Math.max(1, all.length)).toFixed(1),
  );
  // takılı koşuların tanı satırı (persona, tohum, saat, evre, boss canı, iş yükü, takviye)
  for (const r of res)
    if (r.ot.diag)
      console.log(
        'TAKILI',
        `${r.persona} s${r.seed}`,
        hh(r.ot.min),
        `evre ${r.ot.diag.phase} ${r.ot.diag.phaseT}sn`,
        `boss ${r.ot.diag.boss.join(',') || '-'} @${r.ot.diag.bossDist.join(',')}px`,
        `iş ${r.ot.diag.killed}/${r.ot.diag.q} doğan ${r.ot.diag.spawned} canlı ${r.ot.diag.alive}/${r.ot.diag.en}`,
        `takviye saat ${r.ot.diag.hourStalls} koşu ${r.ot.stalls}`,
        `can ${r.ot.diag.hp} sv ${r.ot.diag.lv}`,
        r.ot.diag.w.join('+'),
      );
  console.log('ERR', errs);
  process.exit(0);
}
const agg = {};
for (const r of res) {
  const k = r.K + ' ' + r.persona;
  const a = (agg[k] ??= {
    n: 0,
    win: 0,
    stuck: 0,
    secs: [],
    evo: 0,
    evoRun: 0,
    evoOff: 0,
    perk: 0,
    t: 0,
    kills: 0,
    lv: 0,
    hurt: 0,
    abs: 0,
    minHp: 0,
    bd: 0,
    bs: 0,
    bk: 0,
    ul: 0,
    ub: 0,
  });
  a.ul += r.ulti;
  a.ub += r.ultiBossDmg;
  a.bd += r.bossDmg;
  a.bs += r.bossSeen;
  a.bk += r.bossDead;
  a.n++;
  a.win += r.win ? 1 : 0;
  a.stuck += r.stuck ? 1 : 0;
  a.evo += r.evo;
  a.evoRun += r.evo > 0 ? 1 : 0;
  a.evoOff += r.evoOffer ? 1 : 0;
  a.perk += r.perkShare;
  a.secs.push(r.secs);
  a.t += r.t;
  a.kills += r.kills;
  a.lv += r.lv;
  a.hurt += r.hurt;
  a.abs += r.absorbed ?? 0;
  a.minHp += r.minHp;
}
const pct = (xs, q) => [...xs].sort((x, y) => x - y)[Math.min(xs.length - 1, Math.floor(q * xs.length))];
for (const [k, a] of Object.entries(agg))
  console.log(
    k.padEnd(12),
    'win',
    `${a.win}/${a.n}`,
    'takılı',
    a.stuck,
    'süre(med/p90)',
    `${pct(a.secs, 0.5)}/${pct(a.secs, 0.9)}`,
    'saat',
    Math.round(a.t / a.n),
    'kill',
    Math.round(a.kills / a.n),
    'sv',
    (a.lv / a.n).toFixed(1),
    'hasar',
    Math.round(a.hurt / a.n),
    'emilen',
    Math.round(a.abs / a.n),
    'minCan',
    (a.minHp / a.n).toFixed(2),
    'boss',
    `${a.bk}/${a.bs}`,
    'bossHasar',
    Math.round(a.bd / a.n),
    'evrim(run/teklif)',
    `${a.evoRun}/${a.evoOff}`,
    'özelKart',
    `%${Math.round((100 * a.perk) / a.n)}`,
    'ulti',
    (a.ul / a.n).toFixed(1),
    'ultiBoss',
    `%${a.bd + a.ub ? Math.round((100 * a.ub) / (a.bd + a.ub)) : 0}`,
  );
// kart başı teklif/seçim (tüm persona ve K birlikte; seed'li rastgele seçen bot)
const cardAgg = {};
for (const r of res)
  for (const [c, [o, s]] of Object.entries(r.cards)) {
    const a = (cardAgg[c] ??= [0, 0, 0]);
    a[0] += o;
    a[1] += s;
    a[2]++;
  }
console.log('\nkart'.padEnd(26), 'teklif', 'seçim', 'seçim%', 'teklif/run', 'run%');
for (const [c, [o, s, rn]] of Object.entries(cardAgg).sort((x, y) => y[1][0] - x[1][0]))
  console.log(
    c.padEnd(25),
    String(o).padStart(6),
    String(s).padStart(5),
    `%${Math.round((100 * s) / o)}`.padStart(6),
    (o / res.length).toFixed(2).padStart(10),
    `%${Math.round((100 * rn) / res.length)}`.padStart(5),
  );
const kinds = {};
for (const [c, [o, s]] of Object.entries(cardAgg)) {
  const k = (kinds[c.split(':')[0]] ??= [0, 0]);
  k[0] += o;
  k[1] += s;
}
console.log(
  'tür',
  Object.entries(kinds)
    .map(([k, [o, s]]) => `${k} ${s}/${o}`)
    .join(' · '),
);
for (const K of STRESS) {
  const rs = res.filter((r) => r.K === K),
    off = rs.filter((r) => r.evoOffer).length,
    tak = rs.filter((r) => r.evo > 0).length;
  console.log(
    `evrim K=${K}`,
    `gördü ${off}/${rs.length} (%${Math.round((100 * off) / rs.length)})`,
    `aldı ${tak}/${rs.length} (%${Math.round((100 * tak) / rs.length)})`,
  );
}
if (FAZ3) {
  const n = res.length,
    w = res.filter((r) => r.win).length,
    ev = res.filter((r) => r.evoOffer).length;
  console.log(
    'faz3',
    `GRADE=${GRADE ?? '-'} ZIMMET=${ZIMMET ?? '-'} TWIN=${TWIN ?? '-'}`,
    `kazanma ${w}/${n} (%${Math.round((100 * w) / n)})`,
    `evrim gördü ${ev}/${n} (%${Math.round((100 * ev) / n)})`,
  );
}
if (FAZ2 || KAPSAM) {
  const n = res.length,
    sum = (f) => res.reduce((a, r) => a + f(r), 0);
  console.log(
    'faz2',
    `Tadil aldı run% %${Math.round((100 * res.filter((r) => r.f2.mod).length) / n)}`,
    `departman run% %${Math.round((100 * res.filter((r) => r.f2.dept).length) / n)}`,
    `takaslı/run ${(sum((r) => r.f2.trade) / n).toFixed(2)}`,
    `ban/run ${(sum((r) => r.f2.ban) / n).toFixed(2)}`,
    `3.–5.dk terfi/run ${(sum((r) => r.f2.mid) / n).toFixed(2)}`,
    `departman teklif run% %${Math.round((100 * res.filter((r) => r.f2.deptOff).length) / n)}`,
  );
}
if (CONTRACT) {
  const n = res.length,
    seen = [...new Set(res.map((r) => r.ct?.id))].join(',');
  console.log(
    'contract',
    `CONTRACT=${CONTRACT} (oyunda: ${seen})`,
    `kazanma ${res.filter((r) => r.win).length}/${n}`,
    `evrim gördü %${Math.round((100 * res.filter((r) => r.evoOffer).length) / n)}`,
    `prim med ₺${pct(
      res.map((r) => r.ct?.pay ?? 0),
      0.5,
    )}`,
    `sv ${(res.reduce((a, r) => a + r.lv, 0) / n).toFixed(1)}`,
  );
}
if (GOALS) {
  // kw:<silah> run başı medyanı (silahın kullanıldığı run'larda) — Tadil B eşiği (N = 1,5 × medyan) bundan
  const kw = {};
  for (const r of res) for (const [w, n] of Object.entries(r.gl?.kw ?? {})) (kw[w] ??= []).push(n);
  console.log(
    `goals GOALS=${GOALS} kw/run med (n)`,
    Object.entries(kw)
      .sort((a, b) => b[1].length - a[1].length)
      .map(([w, xs]) => `kw:${w} ${pct(xs, 0.5)} (${xs.length})`)
      .join(' · '),
  );
  if (GOALS === 'log') {
    // kariyer = (K, persona); hedefin bittiği run sırası (1..N); bitmediyse yok
    const careers = {};
    for (const r of res) (careers[`${r.K} ${r.persona}`] ??= []).push(r);
    const at = {};
    for (const rs of Object.values(careers)) {
      rs.sort((a, b) => a.seed - b.seed);
      const first = {};
      rs.forEach((r, i) => {
        for (const id of r.gl?.done ?? []) first[id] ??= i + 1;
      });
      for (const id of GOAL_IDS) (at[id] ??= []).push(first[id] ?? Infinity);
    }
    const nC = Object.keys(careers).length;
    console.log(`goals bitiş run'ı (medyan · kariyerin kaçında bitti / ${nC}; N=${SEEDS})`);
    for (const id of GOAL_IDS) {
      const xs = at[id],
        m = pct(xs, 0.5);
      console.log(
        '  ' + id.padEnd(12),
        String(Number.isFinite(m) ? m : `>${SEEDS}`).padStart(4),
        `${xs.filter(Number.isFinite).length}/${nC}`,
      );
    }
  }
}
if (START) {
  // Tadil dal ölçümü: güç = (kazanma oranı + kill / taban kill) / 2; taban kill aynı START, PICK'siz satırdan
  // (KILL0=<sayı>, yoksa bu satırın kendisi → kill terimi 1). Dal alan run'larda ayrıca.
  const n = res.length,
    w = res.filter((r) => r.win).length,
    kill = res.reduce((a, r) => a + r.kills, 0) / n,
    k0 = +(process.env.KILL0 || kill),
    br = (b) => res.filter((r) => r.start.br === b),
    sd = res.map((r) => r.start.dmg);
  const sub = (rs) =>
    rs.length
      ? `n ${rs.length} kazanma %${Math.round((100 * rs.filter((r) => r.win).length) / rs.length)} kill ${Math.round(
          rs.reduce((a, r) => a + r.kills, 0) / rs.length,
        )}`
      : 'n 0';
  console.log(
    'start',
    `START=${START} PICK=${PICK ?? '-'} F3=${F3 ?? '-'}`,
    `kazanma ${w}/${n} (%${Math.round((100 * w) / n)})`,
    `kill ${Math.round(kill)}`,
    `güç ${((w / n + kill / k0) / 2).toFixed(3)} (taban kill ${Math.round(k0)})`,
    `silah hasarı med ${[...sd].sort((x, y) => x - y)[Math.floor(sd.length / 2)]}`,
    `sv3+ %${Math.round((100 * res.filter((r) => r.start.lv >= 3).length) / n)}`,
    `evrim %${Math.round((100 * res.filter((r) => r.start.evo).length) / n)}`,
  );
  console.log(
    'start dal',
    ...['a', 'b', 'c', 'd'].map((b) => `${b.toUpperCase()}: ${sub(br(b))} ·`),
    `yok: ${sub(br(null))}`,
  );
}
// boss TTK (Sicil kaydı G.bossLog: doğuştan devrilene gerçek sn)
const ttk = {};
for (const r of res) for (const b of r.ttk ?? []) (ttk[b.type] ??= []).push(b.sec);
const med = (xs) => [...xs].sort((x, y) => x - y)[Math.floor(xs.length / 2)];
console.log(
  'boss TTK med (sn, n)',
  Object.entries(ttk)
    .map(([k, xs]) => `${k} ${med(xs).toFixed(1)} (${xs.length})`)
    .join(' · ') || '-',
);
// BL1 Boss lider (BL=1): run başı lider / öfke ("Toplantı uzadı") / serbest kalma, maiyet ve kaçan ortalaması
if (res.some((r) => r.lead)) {
  const L = res.filter((r) => r.lead),
    avg = (k) => (L.reduce((a, r) => a + r.lead[k], 0) / L.length).toFixed(1);
  console.log(
    'bosslead',
    `lider/run ${avg('leads')} · öfke/run ${avg('rage')} · serbest/run ${avg('free')} · maiyet/run ${avg('joined')}`,
    `· kaçan/run ${avg('fled')} · balon/run ${avg('said')}`,
  );
}
// F8: sabah (oyun t < 450 ölen) / öğleden sonra boss ölüm süresi, medyan · en kısa · n (DMGX ve DAY satırı)
{
  const am = [],
    pm = [];
  for (const r of res) for (const b of r.ttk ?? []) (b.t < 450 ? am : pm).push(b.sec);
  const f = (xs) =>
    xs.length ? `med ${med(xs).toFixed(1)} · en kısa ${Math.min(...xs).toFixed(1)} · n ${xs.length}` : '-';
  const w = res.filter((r) => r.win).length;
  console.log(
    'ttk',
    `DMGX=${DMGX} DAY=${DAY ?? '-'}`,
    `sabah ${f(am)}`,
    `| öğleden sonra ${f(pm)}`,
    `| kazanma ${w}/${res.length} (%${Math.round((100 * w) / res.length)})`,
  );
}
if (TRACE) {
  // saat başı medyan: sv (saat sonu), terfi ekranı, canlı sıradan düşman (ortalama), en düşük can oranı, alınan hasar
  // (maxHp oranı); terfi aralığı (gerçek sn, ardışık ekranlar); kayıpların öldüğü saat
  const hours = [...new Set(res.flatMap((r) => Object.keys(r.hr ?? {}).map(Number)))].sort((a, b) => a - b);
  const q = (xs, k) =>
    xs.length ? [...xs].sort((x, y) => x - y)[Math.min(xs.length - 1, Math.floor(k * xs.length))] : NaN;
  console.log(
    'trace saat'.padEnd(12),
    'n',
    'sv',
    'terfi',
    'düşman',
    'minCan(med/p10)',
    'hasar%',
    'aralık(med/p10/min)',
  );
  for (const h of hours) {
    const rs = res.filter((r) => r.hr?.[h]?.n > 0),
      o = rs.map((r) => r.hr[h]),
      gaps = rs.flatMap((r) => {
        const ps = r.promo ?? [],
          out = [];
        for (let i = 1; i < ps.length; i++) if (ps[i].h === h) out.push(ps[i].rt - ps[i - 1].rt);
        return out;
      });
    console.log(
      `trace ${h}:00`.padEnd(12),
      rs.length,
      q(
        o.map((x) => x.lv),
        0.5,
      ),
      q(
        o.map((x) => x.promo),
        0.5,
      ),
      Math.round(
        q(
          o.map((x) => x.en / x.n),
          0.5,
        ),
      ),
      `${q(
        o.map((x) => x.minHp),
        0.5,
      ).toFixed(2)}/${q(
        o.map((x) => x.minHp),
        0.1,
      ).toFixed(2)}`,
      Math.round(
        100 *
          q(
            rs.map((r) => r.hr[h].hurt / r.maxHp),
            0.5,
          ),
      ),
      gaps.length
        ? `${q(gaps, 0.5).toFixed(1)}/${q(gaps, 0.1).toFixed(1)}/${Math.min(...gaps).toFixed(1)}`
        : '-',
    );
  }
  const dc = {};
  for (const r of res.filter((r) => !r.win && !r.stuck && !r.ot)) {
    const h = 9 + Math.floor(r.t / 100);
    dc[h] = (dc[h] ?? 0) + 1;
  }
  console.log(
    'trace ölüm saati',
    Object.entries(dc)
      .map(([h, n]) => `${h}:00 ${n}`)
      .join(' · ') || '-',
  );
}
console.log('ERR', errs);
