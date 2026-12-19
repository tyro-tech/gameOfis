import { layerRng, recentOf, remember } from './gen';
import { arrivePanel } from './arrive';
import {
  DAYRULE,
  DAYS,
  EVENING,
  EVENING_FRI,
  type CutPanel,
  type Twist,
  MORN,
  rideOf,
  rideText,
  COMMUTE,
  MID,
} from '../data';
import { Save } from './save';
import { storyMidKey } from './story-arc';
import { commonLead, isSelfMurat } from './self-murat';
import { LINES, answerIn, dayNow, line, runCtx, say, streamOpt } from './lines/book';
import type { Line } from './lines/types';
import { STREAM } from './lines/memory';

/**
 * Ara sahne listeleri ve metinleri — prototipteki cutText(), morningShort(), buildEvening() ve skipCuts ayarı.
 * Çizimler art/cutscenes.js'te; panel metinleri prototipten export edilen MORNING/EVENING/EVENING_FRI/MID'de.
 */
const GUNLUK = ['pazartesiydi', 'salıydı', 'çarşambaydı', 'perşembeydi', 'cumaydı'];
/**
 * Murat Bey'in hitabı (genel metinlerde {HITAP}): yalnız Pınar'a "ablacım" (tek istisna, Cenk 2026-12-12), Timur'a
 * "hocam", diğerlerine (Hale dahil) "abim".
 */
export const hitap = (persona: string) =>
  persona === 'pinar' ? 'ablacım' : persona === 'timur' ? 'hocam' : 'abim';
/** Metindeki {HITAP} → Murat Bey'in hitabı (ara sahne paneli, alıntı, saha balonu aynı çözüm). */
export const withHitap = (t: string, persona: string) => t.replace('{HITAP}', hitap(persona));

/** Panelin metni: persona sürümü (yoksa Pınar'ınki), Cuma sürümü (tFri), {GUN} → "pazartesiydi"… */
export function cutText(c: CutPanel, persona: string, dayIdx = Save.dayIdx()): string {
  const raw = dayIdx === 4 && c.tFri ? c.tFri : c.t;
  // Murat Bey'in sürümü yoksa Pınar'ınki değil, sürümlerin ortak (persona'sız) baş cümleleri (systems/self-murat.ts)
  const t =
    typeof raw === 'string' ? raw : (raw[persona] ?? (isSelfMurat(persona) ? commonLead(raw) : raw.pinar));
  return withHitap(t.replace('{GUN}', GUNLUK[dayIdx]), persona);
}
/** Panelin alıntısı (varsa), personaya göre; Cuma'da qFri (varsa). */
export function cutQuote(
  c: CutPanel,
  persona: string,
  day = Save.data.day ?? 0,
  dayIdx = Save.dayIdx(),
): string {
  const cq = dayIdx === 4 && c.qFri ? c.qFri : c.q;
  if (!cq) return '';
  if (typeof cq === 'string') return withHitap(cq, persona);
  const q = cq[persona] ?? (isSelfMurat(persona) ? '' : (cq.pinar ?? ''));
  // dizi: her gün bir sonraki (hafta içinde tekrar yok)
  return withHitap(Array.isArray(q) ? (q[day % q.length] ?? '') : q, persona);
}

/**
 * Gün içi ara sahnenin hangi sürümü (Cenk 2026-12-01, hikâye): 2. ve 3. haftada haftaya özel sürüm varsa o
 * (`bedo_w2`: Bedo terfi aldı, `murat_w3`: Murat Bey dilekçesini verdi…), yoksa sahne daha önce görüldüyse kısa
 * "tekrar" sürümü (`bedo_again`), yoksa ilk karşılaşma. Görülme tek satır hafızasında (`lines.seen`, `mid:<sahne>`;
 * D2, eskiden `seenMid`); `mark` yazar. `story` (Hikâye dilimi, F4E E2): sürüm haftaya değil güne göre (`storyMidKey`).
 */
export function midFor(id: string, mark = true, story = false): CutPanel[] | undefined {
  const w = Math.min(3, Save.weekNo()),
    mk = `mid:${id}`,
    // F4E E2: Hikâye diliminde 2. hafta güne göre (`hub.json story.mid`); tablo haftasında hafta sürümü yok
    st = story ? storyMidKey(id, Save.weekNo(), Save.dayIdx()) : undefined,
    wk = st === undefined ? w >= 2 && MID[`${id}_w${w}`] : st && MID[st],
    list = wk || (LINES.seen().has(mk) && MID[`${id}_again`]) || MID[id];
  if (mark && list) LINES.markSeen(mk);
  return list;
}

/** Bu liste hangi gün içi sahne (MID anahtarı; `midFor` aynı diziyi döndürür). Değilse null (sabah, akşam…). */
export function midKeyOf(list: readonly CutPanel[]): string | null {
  for (const [k, v] of Object.entries(MID)) if (v === list) return k;
  return null;
}

/**
 * Boss giriş repliği (Cenk 2026-11-30: "bosslar hep aynı replikleri atmasın"): satır motorundan (D2), kanal
 * `bossIntro`: ilk karşılaşmada tanışma cümlesi (`ilk`, pri 2), Cuma'da GM'in Cuma sözü (`cum`, pri 1), yoksa günün
 * satırı; koşullu satırlar oyuncu durumunu bilir (`runCtx`: aynı gün yeniden deneme, son Fesih bu boss'tan). Katman
 * tohumu (boss + persona + gün + mesai) ve akış `bossIntro:<boss>` (günler arası taze). text: `"replik" ipucu`
 * (satır yoksa fallback: timeline `quote`); reply: satırın kahraman cevabı (`then` adaylarından bağlamda tutan,
 * `answerIn`; yalnız bu persona söylüyorsa).
 *
 * Hikâye (`mode: 'story'`, ADR 0021 A3; sözlük §3.2): boss × persona çifti motorda (`pri 1`); sıra koşullu boss lafı
 * (`pri ≥ 2`: ilk karşılaşma, rövanş) → çift → dolgu → yedek. Çift seçildiyse cevap aynı çiftten. `fixed`: kart bu sözü
 * kullanır (`vsSay` ezmez). `cd` birimi oyun günü. Öteki modlar bugünkü gibi (çifti kart `vsSay` ile koyar).
 */
export function bossQuote(
  type: string,
  fallback: string,
  persona: string,
  opt: { first?: boolean; mode?: string } = {},
): { text: string; reply: Line | null; fixed: boolean } {
  const who = `boss:${type}`,
    sv = Save.data,
    tags = new Set<string>([...(opt.first ? ['ilk'] : []), ...(Save.dayIdx() === 4 ? ['cum'] : [])]),
    about = new Set([...tags, type]),
    run = runCtx(about, type),
    story = opt.mode === 'story',
    l = say(
      {
        ch: 'bossIntro',
        who,
        on: 'intro',
        persona,
        tags,
        ...run,
        ...(story ? { mode: 'story', now: dayNow(sv) } : {}),
      },
      STREAM.bossIntro(type),
      story ? streamOpt('bossIntro', { day: true }) : {},
      layerRng(`bossq:${type}`, persona, sv.day ?? 0, sv.runs ?? 0).next(),
    );
  if (!l) return { text: fallback, reply: null, fixed: false };
  const tip = line({ ch: 'bossIntro', who, on: 'tip' })?.text,
    // kahraman cevabı kart bağlamında: yalnız bu boss'un etiketi ve Fesih geçmişi (seri ≥ 2 → seri satırı)
    ans = answerIn(l, { ch: 'bark', who: persona, on: 'boss', persona, tags: about, ...run });
  return {
    text: tip ? `"${l.text}" ${tip}` : `"${l.text}"`,
    reply: ans?.who === persona ? ans : null,
    fixed: story,
  };
}

/**
 * İlk günden sonra her mesai başı uzun sabah (Cenk: "prolog her yeni mesaide olsun, isteyen geçsin";
 * "prolog daha uzundu"): ev (günün sözü) → karakterin kendi ulaşımı + günün sabah durumu (hava, trafik,
 * uyanma…; ardından oynanabilir yolculuk) → Ataşehir'e varış → turnike → çay ocağında Murat Bey'le karaktere
 * özel muhabbet → 09:00 bugünün kuralı, dünkü twist'in ve sabahın etkisi. Varış/turnike/muhabbet güne göre
 * döner. Sabah durumu flow.planMorning'de seçilip Save.data.morn'a yazılır.
 */
export function morningShort(persona = 'pinar'): CutPanel[] {
  const r = DAYRULE[Save.dayIdx()],
    f = (Save.data.morn ? MORN[Save.data.morn] : undefined) ?? MORN.sakin,
    ride = rideOf(persona);
  // araçtan sonra tek panel (Cenk: "4 sayfa çok uzun; her seferinde farklı, karaktere özel"): çay ocağı,
  // turnike, lobide başka bir karakter ya da masan; karakterin dosyasındaki ağırlıklarla (systems/arrive.ts).
  // Bugünün kuralı ve sabahın etkisi oyunun ilk saniyelerinde gün başlığında (GameScene dayBanner).
  // Murat Bey oynanırken varış paneli yok (çay ocağı muhabbeti ve diğer varışlar persona metni; self-murat.ts)
  if (isSelfMurat(persona))
    return [
      {
        sc: 'home',
        meta: `05:40 · ${DAYS[Save.dayIdx()].toLocaleUpperCase('tr')} · HAFTA ${Save.weekNo()}`,
        ...(/^["“]/.test(r.line) ? { t: '', q: r.line.replace(/^["“]|["”]$/g, '') } : { t: r.line }),
      },
      { sc: ride.sc, wx: f.wx, meta: ride.meta, t: rideText(f.t, ride), ...(f.q ? { q: f.q } : {}) },
    ];
  const recentA = recentOf(Save.data.hist, 'arrive', persona);
  const arr = arrivePanel(
    persona,
    Save.data.day,
    Save.data.runs,
    recentA.length ? recentA : Save.data.lastArrive,
    recentOf(Save.data.hist, 'arrive-t', persona),
  );
  Save.data.lastArrive = arr.kind;
  // Murat panelinde metnin kimliği Murat'ın cümlesi (taze seçim onu tutar)
  const pt = String(arr.panel.t),
    tid = arr.kind === 'murat' ? (pt.match(/^Murat Bey: "([^"]*)"/)?.[1] ?? pt) : pt;
  Save.data.hist = remember(Save.data.hist ?? {}, 'arrive', persona, arr.kind);
  remember(Save.data.hist, 'arrive-t', persona, tid);
  return [
    {
      sc: 'home',
      meta: `05:40 · ${DAYS[Save.dayIdx()].toLocaleUpperCase('tr')} · HAFTA ${Save.weekNo()}`,
      // tırnaklı satır özlü söz: alıntı bloğu olarak
      ...(/^["“]/.test(r.line) ? { t: '', q: r.line.replace(/^["“]|["”]$/g, '') } : { t: r.line }),
    },
    { sc: ride.sc, wx: f.wx, meta: ride.meta, t: rideText(f.t, ride), ...(f.q ? { q: f.q } : {}) },
    { ...arr.panel, wx: f.wx },
  ];
}

/**
 * Akşam kapanışı, kısa (Cenk: az oku, çok oyna): GM'nin akşam maili, turnike, günün twist'i, yatak
 * (Cuma: hafta sonu kapanışı).
 */
const EVE = (sc: string) => EVENING.filter((p) => p.sc === sc);
export function eveningList(friday: boolean, twist?: Twist | null, persona = 'pinar'): CutPanel[] {
  // eve dönüş karakterin kendi aracında (Cenk: "akşam da herkes metrobüsle dönmesin"); ulaşım twist'i
  // (müdürle aynı kapı, uyuyakalma) varsa dönüş panelini o doldurur
  const ride = rideOf(persona),
    rideName = ride.meta.split(' · ')[1] ?? ride.arac.toLocaleUpperCase('tr'),
    pool = COMMUTE.eve[ride.sc === 'traffic' ? 'car' : 'public'],
    eve: CutPanel = {
      sc: ride.sc,
      meta: '18:40 · ' + rideName,
      t: rideText(pool[Save.data.day % pool.length], ride),
    };
  // 4 panel (az oku, çok oyna): mail → dönüş (araç) → twist → yatak; ulaşım twist'i dönüşün yerini alırsa
  // turnike geri gelir
  // Pazartesi ve Çarşamba akşamı turnike yerine çay ocağında Murat Bey ("Yarın yine gel abim")
  // Murat Bey oynanırken kendi çay ocağı yok: hep turnike
  const exit = Save.dayIdx() % 2 === 0 && !isSelfMurat(persona) ? EVE('cay') : EVE('turnike');
  const mid: CutPanel[] = !twist
    ? [...exit, eve]
    : twist.rides
      ? [
          ...EVE('turnike'),
          {
            sc: ride.sc,
            meta: twist.meta.replace('METROBÜS', rideName),
            t: rideText(twist.t, ride),
            q: twist.q,
          },
        ]
      : [eve, { sc: twist.sc, meta: twist.meta, t: twist.t, q: twist.q }];
  return [...EVE('inbox'), ...mid, ...(friday ? EVENING_FRI : EVE('home'))];
}

/** "Ara sahneler: kapalı" ayarı (prototiple aynı anahtar: of_skip). */
export const CutSettings = {
  get skip(): boolean {
    try {
      return localStorage.getItem('of_skip') === '1';
    } catch {
      return false;
    }
  },
  set skip(v: boolean) {
    try {
      localStorage.setItem('of_skip', v ? '1' : '0');
    } catch {
      /* özel mod */
    }
  },
};
