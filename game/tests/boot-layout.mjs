// Yükleme ekranı (#boot, asansör) yerleşim denetimi: test (opening.mjs) ve kare aracı (tools/boot-shots.mjs) ortak.
/** [genişlik, yükseklik, üst güvenli pay] */
export const BOOT_VIEWS = [
  [320, 568, 20],
  [390, 844, 47],
  [430, 932, 59],
  [844, 390, 0],
  [1024, 768, 0],
  [1440, 900, 0],
];

/** Üst üste binenler ve ekrandan taşanlar (boş dizi: temiz). Dikdörtgenler çizimin kendisinden (saydam pay sayılmaz). */
export const bootOverlaps = (pg) =>
  pg.evaluate(() => {
    const box = document.getElementById('boot').getBoundingClientRect();
    const fig = document.querySelector('#boot .fig').getBoundingClientRect();
    const u = fig.height / 904;
    // figür birimiyle (kaynak loading.html): gösterge, kasa, uzanan telefon ve dosya, topuz + gövde
    const unit = (x0, y0, x1, y1) => ({
      left: fig.left + x0 * u,
      top: fig.top + y0 * u,
      right: fig.left + x1 * u,
      bottom: fig.top + y1 * u,
    });
    const art = {
      gösterge: unit(224, -22, 558, 144),
      kasa: unit(61, 135, 722, 904),
      kollar: unit(0, 400, 780, 904),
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
