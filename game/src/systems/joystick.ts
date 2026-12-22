/**
 * Sürükle-yürü joystick'i (Cenk 2026-12-02: "telefonda karakter kaskal, hızlansa bile yavaş hissettiriyor"). Saf
 * yardımcılar, birim testli; GameScene parmak olaylarını ve adımı buradan geçirir. Birim CSS pikseli.
 *
 * - Ölü bölge `dead`, tam hız `full` px: eskiden 6 / 44 px'ti, başparmak tam hıza geç ulaşıyordu.
 * - Merkez parmağı takip eder: parmak `full` yarıçapın dışına çıkınca merkez arkasından çekilir. Ters yöne dönmek
 *   en çok 2 × `full` px'lik kısa bir hareket; parmak ne kadar uzağa gitmiş olursa olsun.
 * - Yumuşatma yalnız yürürken yön değişiminde (`tau` sn): kalkış ve duruş anında, gecikme yok.
 */
export const JOY = { dead: 4, full: 22, tau: 0.025 };

export interface Joy {
  id?: number;
  ox: number;
  oy: number;
  x: number;
  y: number;
  /**
   * Merkez takibinin yarıçapı (CSS px). Yoksa `JOY.full` (parmağın altında başlayan joystick). F5S görünür tabanda
   * başlayan parmakta tabanın topuz kayması: topuz parmağın altında kalır, ölü bölge ve hız eğrisi aynı (`joyVec`).
   */
  R?: number;
  /** T34B sabit joystick: merkez (taban) kaymaz; parmak takip yarıçapının dışında da yön + tam hız verir */
  fix?: boolean;
}
export interface Vec {
  x: number;
  y: number;
}

/** Parmak (x, y)'ye kaydı: konumu yaz, takip yarıçapının (`R`, yoksa `full`) dışındaysa merkezi parmağın arkasına çek. */
export function joyDrag(j: Joy, x: number, y: number, full = j.R ?? JOY.full) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  j.x = x;
  j.y = y;
  const dx = x - j.ox,
    dy = y - j.oy,
    L = Math.hypot(dx, dy);
  if (L > full && !j.fix) {
    j.ox = x - (dx / L) * full;
    j.oy = y - (dy / L) * full;
  }
}

/** Joystick girdisi: yön × şiddet (0–1). Ölü bölgede 0; `dead`'den `full`'e doğrusal (eşikte sıçrama yok). */
export function joyVec(j: Joy | null, dead = JOY.dead, full = JOY.full): Vec {
  if (!j) return { x: 0, y: 0 };
  const dx = j.x - j.ox,
    dy = j.y - j.oy,
    L = Math.hypot(dx, dy);
  if (!(L > dead)) return { x: 0, y: 0 }; // NaN da buradan düşer
  const m = Math.min(1, (L - dead) / (full - dead));
  return { x: (dx / L) * m, y: (dy / L) * m };
}

/**
 * Yürürken yön değişimini `tau` sn'lik üstel yumuşatmayla geçir (hızlı bir savuruşta sprite bir karede ters dönmesin).
 * Önceki ya da hedef sıfırsa (kalkış/duruş) doğrudan hedef: tepki gecikmesi yok.
 */
export function joySmooth(prev: Vec, target: Vec, dt: number, tau = JOY.tau): Vec {
  const pl = Math.hypot(prev.x, prev.y),
    tl = Math.hypot(target.x, target.y);
  if (!(pl > 1e-3) || !(tl > 1e-3) || !(dt > 0) || !(tau > 0)) return { x: target.x, y: target.y };
  const k = 1 - Math.exp(-dt / tau);
  return { x: prev.x + (target.x - prev.x) * k, y: prev.y + (target.y - prev.y) * k };
}

/**
 * F5S görünür joystick tabanında (ya da sağ alt bölgesinde) başlayan parmak: merkez tabanın merkezi (`cx`, `cy`),
 * takip yarıçapı topuzun kayması (`travel`); hepsi CSS px. Tabanın kenarına basmak doğrudan o yöne yürütür (ölü
 * bölge ve tam hız `joyVec`'te aynı). Tabanın dışından başlarsa merkez parmağın arkasına çekilir.
 */
export function padJoy(
  id: number | undefined,
  x: number,
  y: number,
  pad: { cx: number; cy: number; travel: number },
  fix = false,
): Joy {
  const j: Joy = { id, ox: pad.cx, oy: pad.cy, x: pad.cx, y: pad.cy, R: pad.travel, ...(fix ? { fix } : {}) };
  joyDrag(j, x, y);
  return j;
}

/**
 * Topuzun tabana göre görsel kayması (aynı birimde, `travel` en çok): takip yarıçapının tamamı topuzun tam kaymasına
 * denk; parmağın altında başlayan joystick'te (R = 22) topuz orantılı büyür, tabanda başlayanda (R = travel) 1:1.
 */
export function knobOffset(j: Joy, travel: number): Vec {
  const dx = j.x - j.ox,
    dy = j.y - j.oy,
    L = Math.hypot(dx, dy),
    R = j.R ?? JOY.full;
  if (!(L > 1e-6) || !(R > 0) || !(travel > 0)) return { x: 0, y: 0 };
  const m = (Math.min(L, R) / R) * travel;
  return { x: (dx / L) * m, y: (dy / L) * m };
}
