import {
  DAYRULE,
  DAYS,
  EVENING,
  EVENING_FRI,
  NEXTFX,
  type CutPanel,
  type Twist,
  MORN,
  rideOf,
  rideText,
  COMMUTE,
  DIALOG,
  PERSONA,
  BOSSQ,
  MID,
} from '../data';
import { Save } from './save';

/**
 * Ara sahne listeleri ve metinleri — prototipteki cutText(), morningShort(), buildEvening() ve skipCuts ayarı.
 * Çizimler shared/cutscenes.js'te; panel metinleri prototipten export edilen MORNING/EVENING/EVENING_FRI/MID'de.
 */
const GUNLUK = ['pazartesiydi', 'salıydı', 'çarşambaydı', 'perşembeydi', 'cumaydı'];
/** Murat Bey'in hitabı (genel metinlerde {HITAP}): Pınar ve Hale'ye "ablacım", Timur'a "hocam", diğerlerine "abim". */
export const hitap = (persona: string) =>
  persona === 'pinar' || persona === 'hale' ? 'ablacım' : persona === 'timur' ? 'hocam' : 'abim';

/** Panelin metni: persona sürümü (yoksa Pınar'ınki), Cuma sürümü (tFri), {GUN} → "pazartesiydi"… */
export function cutText(c: CutPanel, persona: string, dayIdx = Save.dayIdx()): string {
  const raw = dayIdx === 4 && c.tFri ? c.tFri : c.t;
  const t = typeof raw === 'string' ? raw : (raw[persona] ?? raw.pinar);
  return t.replace('{GUN}', GUNLUK[dayIdx]).replace('{HITAP}', hitap(persona));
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
  if (typeof cq === 'string') return cq.replace('{HITAP}', hitap(persona));
  const q = cq[persona] ?? cq.pinar ?? '';
  // dizi: her gün bir sonraki (hafta içinde tekrar yok)
  return (Array.isArray(q) ? (q[day % q.length] ?? '') : q).replace('{HITAP}', hitap(persona));
}

/**
 * Gün içi ara sahnenin hangi sürümü (Cenk 2026-12-01, hikâye): 2. ve 3. haftada haftaya özel sürüm varsa o
 * (`bedo_w2`: Bedo terfi aldı, `murat_w3`: Murat Bey dilekçesini verdi…), yoksa sahne daha önce görüldüyse kısa
 * "tekrar" sürümü (`bedo_again`), yoksa ilk karşılaşma. Görülenler `Save.data.seenMid`'e yazılır (`mark`).
 */
export function midFor(id: string, mark = true): CutPanel[] | undefined {
  const w = Math.min(3, Save.weekNo()),
    seen = (Save.data.seenMid ??= []),
    list = (w >= 2 && MID[`${id}_w${w}`]) || (seen.includes(id) && MID[`${id}_again`]) || MID[id];
  if (mark && list && !seen.includes(id)) seen.push(id);
  return list;
}

/** Persona adından küçük, sabit bir kaydırma (aynı gün farklı karakterler farklı satır alsın). */
const pHash = (s: string) => [...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 997, 7);
/**
 * Boss giriş repliği (Cenk 2026-11-30: "bosslar hep aynı replikleri atmasın"): havuzdan gün + persona ile seçilir.
 * Bedo ile ilk karşılaşmada tanışma cümlesi (`first`), Cuma'da GM'in Cuma sözü (`fri`). `"replik" ipucu` biçimi.
 */
export function bossQuote(type: string, fallback: string, persona: string, opt: { first?: boolean } = {}) {
  const B = BOSSQ[type];
  if (!B) return fallback;
  const day = Save.data.day ?? 0;
  const line =
    opt.first && B.first
      ? B.first
      : Save.dayIdx() === 4 && B.fri
        ? B.fri
        : B.lines[(day + pHash(persona)) % B.lines.length];
  return `"${line}" ${B.tip}`;
}

/**
 * İlk günden sonra her mesai başı uzun sabah (Cenk: "prolog her yeni mesaide olsun, isteyen geçsin";
 * "prolog daha uzundu"): ev (günün sözü) → karakterin kendi ulaşımı + günün sabah durumu (hava, trafik,
 * uyanma…; ardından oynanabilir yolculuk) → Ataşehir'e varış → turnike → çay ocağında Murat Bey'le karaktere
 * özel muhabbet → 09:00 bugünün kuralı, dünkü twist'in ve sabahın etkisi. Varış/turnike/muhabbet güne göre
 * döner. Sabah durumu goMorning'de seçilip Save.data.morn'a yazılır.
 */
export function morningShort(persona = 'pinar'): CutPanel[] {
  const r = DAYRULE[Save.dayIdx()],
    m = Save.data.next,
    f = (Save.data.morn ? MORN[Save.data.morn] : undefined) ?? MORN.sakin,
    ride = rideOf(persona),
    D = COMMUTE.daily,
    d = Save.data.day,
    at = <T>(xs: T[], k = 0) => xs[(d + k) % xs.length];
  const sc = (
    { pzt: 'street', sal: 'escal', car: 'yemek', per: 'inbox', cum: 'gmElev' } as Record<string, string>
  )[r.id];
  // çay ocağı: Murat Bey'le o karaktere özel karşılıklı muhabbet (Serkan'la atışma)
  const M = DIALOG.murat,
    name = (PERSONA as Record<string, { name: string }>)[persona]?.name.split(' ·')[0] ?? 'Sen',
    talk = M.talk?.[persona],
    pair: [string, string] = talk?.length
      ? at(talk)
      : persona === 'serkan'
        ? [at(M.serkan), at(M.serkanReply)]
        : [at(M.whisper), '…'];
  return [
    {
      sc: 'home',
      meta: `05:40 · ${DAYS[Save.dayIdx()].toLocaleUpperCase('tr')} · HAFTA ${Save.weekNo()}`,
      // tırnaklı satır özlü söz: alıntı bloğu olarak
      ...(/^["“]/.test(r.line) ? { t: '', q: r.line.replace(/^["“]|["”]$/g, '') } : { t: r.line }),
    },
    { sc: ride.sc, wx: f.wx, meta: ride.meta, t: rideText(f.t, ride), ...(f.q ? { q: f.q } : {}) },
    {
      sc: 'levent',
      wx: f.wx,
      meta: '08:40 · ATAŞEHİR',
      t: at(D.arrive),
      ...(d % 2 ? {} : { q: at(D.arriveQ) }),
    },
    { sc: 'turnike', meta: '08:52 · TURNİKE', t: f.id === 'kart' ? D.turnikeKart : at(D.turnike, 1) },
    { sc: 'cay', meta: '08:58 · ÇAY OCAĞI', t: `Murat Bey: "${pair[0]}" ${name}: "${pair[1]}"` },
    {
      sc,
      clk: '08:59',
      meta: '09:00 · BUGÜNÜN KURALI',
      t: r.rule + (m ? ' Ayrıca: ' + NEXTFX[m] : '') + (f.id !== 'sakin' ? ' Sabahtan kalan: ' + f.eff : ''),
    },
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
  const exit = Save.dayIdx() % 2 === 0 ? EVE('cay') : EVE('turnike');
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
