import { FX0 } from './form';
import { ED } from '../data';
import type { GameScene } from '../scenes/GameScene';
import { spawnBug } from './bugs';
import { breathIn } from './interview';
import { atDoor, clampOut, DOOR_SPAWN, pickDoor, type Eye } from './gate-door';
import { spawnDist } from './spawn-ring';
import { stopCovers, stopEnter } from './venue-stop-fx';
import { groupsOn, memberXp, WaveDirector, type WaveWin } from './waves';

/**
 * Grup doğuşunun sahne yapıştırıcısı (F6L; saf hesap `systems/waves.ts`). GameScene yalnız çağırır: run başında
 * `makeWaves`, eski dalga sayacı dolunca `WaveDirector.feed` (gezgin sayısı), her adımda `wavesStep` (dökülen grup).
 * Kapalıyken (`?groups=0`, eğitim, Fazla Mesai) yönetmen null: RNG çağrılmaz, doğuş bugünkü gibi.
 */
export function makeWaves(seed: number, tutorial: boolean, ot: boolean, scale?: number): WaveDirector | null {
  if (tutorial || ot) return null;
  // Survivor Mülakat Günü (ADR 0022): saat ölçeği `survivor.json scale`; pencereler aynı oyun saatine oturur
  return groupsOn(typeof location !== 'undefined' ? location.search : '')
    ? new WaveDirector(seed, undefined, scale)
    : null;
}

/** Mülakat Günü: [t0, t1) bir nefes satırına değiyor mu (grup doğmaz; `survivor.json rows[].breath`). */
const ivBreath = (g: GameScene, t0: number, t1: number) => !!g.iv && breathIn(t0, t1);

/**
 * F6S: grup kapısını kat planına bağla (simülasyon; aynı tohum aynı kapı). `eye` oyuncu + görüş kutusu
 * (`GameScene.view`); oyuncu yoksa sanal kapı. `shut`: kapılar kapalıyken grup kapıdan değil halkadan doğar.
 */
export function bindDoors(
  wv: WaveDirector,
  seed: number,
  eye: () => Eye | null,
  map: string | null = null,
  shut: () => boolean = () => false,
) {
  wv.door = (gate, prev) => (shut() ? null : pickDoor(wv.ang(gate), eye(), seed, prev, undefined, map));
}

/** F6S açık kapı karesi: dökülmeden biraz önce ve bittikten biraz sonra açık duran oda kapıları (çizim). */
export const openDoors = (g: GameScene, wv: WaveDirector) =>
  wv.openDoors(g.t, DOOR_SPAWN.open[0] * wv.scale, DOOR_SPAWN.open[1] * wv.scale);

/** Çizelgede `preBoss` gerçek sn içinde boss var mı (boss öncesi mola). */
const bossSoon = (g: GameScene, wv: WaveDirector) =>
  g.timeline.peek(g.t, g.t + wv.cfg.preBoss * wv.scale).some((e) => e.do === 'boss') ||
  ivBreath(g, g.t, g.t + 1);

/**
 * Eski dalga sayacı doldu: `n` düşmanlık bütçe yönetmene. Dönüş: şimdi dağınık doğacak gezgin. Boss canlıyken ya
 * da boss öncesi molada grup payı da gezgine (kasa boss sonrasında büyük bir gruba yığılmasın).
 */
export function wavesFeed(g: GameScene, wv: WaveDirector, n: number, bossOn: boolean) {
  return wv.feed(n, bossOn || bossSoon(g, wv), g.t);
}

const DEG = Math.PI / 180;
/** altın oran adımı: cephede üyeler peş peşe gelse de yaya aralıklı dağılır */
const PHI = 0.6180339887;

/** Grubun ana tipi: pencere açılınca bir kez `pickType`; böcek ya da dolgu çıkarsa en çok 3 kez yeniden, olmazsa zombi. */
function leadOf(g: GameScene, wv: WaveDirector, bossOn: boolean) {
  for (let i = 0; i < 3; i++) {
    const ty = g.waveType(bossOn);
    if (!ED[ty]?.bug && !wv.cfg.filler.includes(ty)) return ty;
  }
  return 'zombie';
}

/** Pencerenin `k`'ıncı üyesinin açısı: spread yaya aralıklı (altın oran + az sapma), pack/stream yayda rastgele. */
function memberAngle(g: GameScene, wv: WaveDirector, w: WaveWin) {
  const F = wv.cfg.forms[w.form],
    a = wv.ang(w.gate),
    arc = F.arc * DEG,
    k = w.k++;
  if (w.form === 'spread') {
    const u = (k * PHI + w.i * 0.37) % 1;
    return a + (2 * u - 1) * arc + (g.rng.next() - 0.5) * 0.15 * arc;
  }
  return a + (g.rng.next() * 2 - 1) * arc;
}

/**
 * Gezgin doğarken: dolgu tipiyse (`waves.filler`) ve bir grup dökülüyorsa onun kapısına, `fillArc` yayına
 * serpiştir (grubun arası ve yanı). Bütçe gezgin payından; grup sayısını değiştirmez. Doğduysa true.
 */
export function wavesFill(g: GameScene, wv: WaveDirector, ty: string): boolean {
  if (!wv.cfg.filler.includes(ty)) return false;
  const w = wv.active(g.t);
  if (!w) return false;
  const F = wv.cfg.forms[w.form];
  g.spawnGate(ty, wv.ang(w.gate) + (g.rng.next() * 2 - 1) * wv.cfg.fillArc * DEG, F.r);
  return true;
}

/** Kapıdan üye (F6S): kapının ardında biçimin noktası; halkanın içine düşerse dışa itilir (eski asgari mesafe). */
function spawnAtDoor(g: GameScene, wv: WaveDirector, w: WaveWin, ty: string) {
  const v = g.view(),
    eye = { x: g.p.x, y: g.p.y, w: v.w, h: v.h },
    k = w.k++,
    u1 = g.rng.next(),
    u2 = g.rng.next(),
    q = clampOut(eye, atDoor(w.door!, w.form, k, u1, u2, wv.cfg.forms[w.form], eye, w.i));
  return g.spawn(ty, q.x, q.y);
}

/**
 * Bu adımın grup dökümü: tek kapıdan, ana tipin biçimiyle (pack / spread / stream). F6S: pencerenin gerçek kat
 * kapısı varsa (`WaveWin.door`, rozetle aynı) üyeler kapının ardından çıkar, yoksa eski halkadan. Üye tipi: `mono` ihtimalle
 * ana tip, değilse kendi `pickType`'ı; böcekse böcek kuralıyla doğar, dolgu tipi çıkarsa ana tip olur (dolgu
 * gezgin payından gelir). Dalga tavanı doluysa kalan atılır (eski kip de atıyordu).
 */
export function wavesStep(g: GameScene, wv: WaveDirector, cap: number) {
  const bossOn = g.bosses.some((b) => !b.dead && !b.seg);
  const pours = wv.step(g.t, {
    bossOn,
    bossIn: (t0, t1) => g.timeline.peek(t0, t1).some((e) => e.do === 'boss') || ivBreath(g, t0, t1),
    lead: () => leadOf(g, wv, bossOn),
  });
  if (!pours.length) return;
  const C = wv.cfg;
  for (const p of pours) {
    const w = p.win,
      lead = w.lead ?? 'zombie',
      r = C.forms[w.form].r;
    // K5 Açık Kapı Politikası: grup ×group, tek sıradaki üyeler karşı kapıdan aynı anda (K0: n ve yol bugünkü)
    const F = g.form ?? FX0, // sahte test sahnesinde form yok
      n = F.group === 1 ? p.n : Math.round(p.n * F.group);
    for (let i = 0; i < n && !g.full(cap); i++) {
      const own = g.waveType(bossOn);
      if (ED[own]?.bug) {
        if (!spawnBug(g, own)) g.spawnRing(own);
        continue;
      }
      const ty = g.rng.next() < C.mono || C.filler.includes(own) ? lead : own;
      const twin = F.doors > 1 && i % 2 === 1,
        e = twin
          ? g.spawnGate(ty, memberAngle(g, wv, w) + Math.PI, r)
          : w.door
            ? spawnAtDoor(g, wv, w, ty)
            : g.spawnGate(ty, memberAngle(g, wv, w), r);
      stopEnter(g, g.iv, e); // mekân durağı açıkken grup da araçtan iner
      if (w.door && !twin) wv.nDoor++;
      if (ty === lead) e.grp = true; // F6W: grubun ana tipi (gram altın şansı yüksek; kapıdan da halkadan da)
      e.xp *= memberXp(C); // G1: grup üyesinin puanı (küme hızlı ölünce terfi sıkışmasın)
    }
  }
}

/** E2: çizilecek grup uyarısı (dünya noktası; ekrana çevirme ve yerleşim arayüzde, `ui/wave-warn`). */
export interface WarnSrc {
  x: number;
  y: number;
  n: number;
  icon: string;
  label: string | null;
  /** uyarının yaşı (gerçek sn) */
  age: number;
}

/**
 * Bu karenin grup uyarıları (E2). Kaynak: pencerenin kat kapısı (`WaveWin.door`, F6S: grup tam oradan çıkar) varsa
 * gerçek nokta, yoksa sanal kapı: oyuncudan kapı açısında doğuş halkası (`spawnDist`, `spawnGate` ile aynı). Boss
 * canlıyken boş.
 */
export function wavesWarnings(g: GameScene, wv: WaveDirector): WarnSrc[] {
  const p = g.p,
    cam = g.cameras?.main;
  if (!p || !cam || !(cam.zoom > 0)) return [];
  const bossOn = g.bosses.some((b) => !b.dead && !b.seg),
    vw = cam.width / cam.zoom,
    vh = cam.height / cam.zoom,
    edge = g.ringEdge;
  const F = g.form ?? FX0;
  // mekân durağına denk gelen grup araçtan iner: kendi kapısını göstermez, rozeti durağınki
  const ws = wv
    .warnings(g.t, bossOn)
    .filter((w) => !stopCovers(g, w.left / wv.scale))
    .map((w) => {
      const R = spawnDist(vw, vh, w.ang, edge),
        src = w.door ?? { x: p.x + Math.cos(w.ang) * R, y: p.y + Math.sin(w.ang) * R };
      return {
        x: src.x,
        y: src.y,
        n: w.n,
        icon: w.icon,
        label: w.label,
        age: w.age / Math.max(1e-6, wv.scale),
        ang: w.ang,
      };
    });
  if (F.doors <= 1) return ws.map(({ ang: _a, ...w }) => w);
  // K5 Açık Kapı Politikası: ikiz yarı karşı halkadan doğar (`wavesStep`, kapı ardı değil) → orada da uyarı; sayı ikiye
  return ws.flatMap(({ ang, ...w }) => {
    const a = ang + Math.PI,
      R = spawnDist(vw, vh, a, edge),
      n = Math.round(w.n * F.group);
    return [
      { ...w, n: Math.ceil(n / 2) },
      { ...w, x: p.x + Math.cos(a) * R, y: p.y + Math.sin(a) * R, n: Math.floor(n / 2), label: null },
    ];
  });
}
