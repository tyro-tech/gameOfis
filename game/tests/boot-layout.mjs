// Yükleme ekranı (#boot, asansör) yerleşim denetimi: test (opening.mjs) ve kare aracı (tools/boot-shots.mjs) ortak.
/** [genişlik, yükseklik, üst güvenli pay] */
export const BOOT_VIEWS = [
  [320, 568, 20],
  [390, 844, 47],
  [390, 664, 0],
  [430, 932, 59],
  [768, 1024, 24],
  [844, 390, 0],
  [1024, 768, 0],
  [1440, 900, 0],
];

/** Üst üste binenler ve ekrandan taşanlar (boş dizi: temiz). Dikdörtgenler çizimin kendisinden (saydam pay sayılmaz). */
export const bootOverlaps = (pg) =>
  pg.evaluate(() => {
    const box = document.getElementById('boot').getBoundingClientRect();
    const fig = document.querySelector('#boot .fig').getBoundingClientRect();
    const u = fig.height / 1860;
    // kapak birimiyle (tools/brand-cover/boot.mjs FIG: üst 780): gösterge, kapı + uzanan eller, düğme paneli
    const unit = (x0, y0, x1, y1) => ({
      left: fig.left + x0 * u,
      top: fig.top + (y0 - 780) * u,
      right: fig.left + x1 * u,
      bottom: fig.top + (y1 - 780) * u,
    });
    const art = {
      gösterge: unit(494, 798, 776, 964),
      kapı: unit(103, 959, 1157, 2640),
      eller: unit(24, 1050, 1290, 2640),
      panel: unit(1180, 1684, 1336, 2640),
    };
    const text = {
      logo: document.querySelector('#boot .title svg').getBoundingClientRect(),
      slogan: document.querySelector('#boot .slog').getBoundingClientRect(),
      satır: document.querySelector('#boot small').getBoundingClientRect(),
    };
    const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const out = [];
    for (const [t, a] of Object.entries(text))
      for (const [k, b] of Object.entries(art)) if (hit(a, b)) out.push(`${t} × ${k}`);
    const T = Object.entries(text);
    for (let i = 0; i < T.length; i++)
      for (let j = i + 1; j < T.length; j++) if (hit(T[i][1], T[j][1])) out.push(`${T[i][0]} × ${T[j][0]}`);
    const sat = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0;
    for (const [k, r] of [...T, ['gösterge', art.gösterge]])
      if (r.left < box.left || r.right > box.right || r.top < box.top + sat || r.bottom > box.bottom)
        out.push(`${k} ekran dışı`);
    return out;
  });
