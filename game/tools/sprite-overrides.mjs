// Elle çizilmiş atlas kareleri (src/art/sprites/**/<kare>.png): export prototipten atlası yeniden kurarken bu kareler
// aynı adlı FR/SP karesinin yerine geçer (T23, Pınar D2). Dosya adı = atlas kare anahtarı (`pinar_walk_0.png`); boyut
// eski kareyle aynı olmalı (pivot ve paketleme değişmez). Bilinmeyen ad ya da boyut farkı export'u durdurur.
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

export const OVERRIDE_DIR = 'src/art/sprites';

/** Klasördeki tüm `.png` kareleri (alt klasörler dahil), ada göre sıralı: `{ name, url }` (data URL). */
export function readOverrides(dir) {
  const out = [];
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('.png'))
        out.push({
          name: basename(e.name, '.png'),
          url: 'data:image/png;base64,' + readFileSync(p).toString('base64'),
        });
    }
  };
  walk(dir);
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

/** Prototip sayfasında çalışır (page.evaluate): FR/SP karelerinin `n` tuvalini override ile değiştirir. */
export async function applyOverrides(list) {
  /* global FR, SP */
  const byName = {};
  for (const k in FR) for (const a in FR[k]) FR[k][a].forEach((f, i) => (byName[`${k}_${a}_${i}`] = f));
  for (const k in SP) SP[k].forEach((f, i) => (byName[`${k}_${i}`] = f));
  const done = [];
  for (const { name, url } of list) {
    const f = byName[name];
    if (!f) throw new Error(`override: atlasta "${name}" karesi yok`);
    const img = new Image();
    img.src = url;
    await img.decode();
    if (img.width !== f.n.width || img.height !== f.n.height)
      throw new Error(
        `override: ${name} ${img.width}×${img.height}, atlas karesi ${f.n.width}×${f.n.height}`,
      );
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    c.getContext('2d').drawImage(img, 0, 0);
    f.n = c;
    done.push(name);
  }
  return done;
}
