#!/usr/bin/env node
// Arayüz v3 parça ailesi (parcalar.png): her parça durumlarıyla, oyunun kendi dokuları ve dokuz dilimiyle çizilir.
// Kullanım: DIST=game/dist OUT=/tmp/kare node game/tools/playtests/2026-12-22-ui-v3-parts.mjs
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import net from 'node:net';

const gameDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = path.resolve(process.env.DIST ?? path.join(gameDir, 'dist'));
const OUT = path.resolve(process.env.OUT ?? path.join(gameDir, 'tests/shots-ui-v3'));
mkdirSync(OUT, { recursive: true });
const PORT = await new Promise((res) => {
  const srv = net.createServer().listen(0, () => {
    const p = srv.address().port;
    srv.close(() => res(p));
  });
});
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--outDir', DIST], {
  cwd: gameDir,
});
await new Promise((res) => server.stdout.on('data', (d) => String(d).includes(String(PORT)) && res()));
const b = await chromium.launch({ args: ['--mute-audio'] });
const pg = await b.newPage({ viewport: { width: 1000, height: 860 }, deviceScaleFactor: 2 });
pg.on('pageerror', (e) => console.log('PAGE', e.message));
await pg.goto(`http://localhost:${PORT}/?test&modes=0`);
await pg.evaluate(() => {
  localStorage.setItem('of_mute', '1');
  localStorage.setItem(
    'of_save_phaser_v1',
    JSON.stringify({ seenTut: true, seenProlog: true, seenOpening: true, runs: 1 }),
  );
});
await pg.reload();
await pg.waitForFunction(() => window.__ofis?.scene.isActive('Title'));
await pg.waitForTimeout(900);
await pg.evaluate(() => {
  const s = window.__ofis.scene.getScene('Title');
  s.cameras.main.setZoom(2).setOrigin(0).setScroll(0, 0);
  const D = 9000,
    K = window.__kit,
    add = (o) => o.setDepth(D),
    t = (x, y, str, col = '#fbf3df', size = 13, o = 0) =>
      add(
        s.add
          .text(x, y, str, { fontFamily: 'Rubik', fontStyle: '800', fontSize: size + 'px', color: col })
          .setOrigin(o, o ? 0.5 : 0),
      );
  add(K.desk(s, 1000, 860));
  const btns = [
    ['Birincil', 'btn', '#1b1724'],
    ['İkincil', 'cream', '#1b1724'],
    ['Tehlikeli', 'danger', '#ffffff'],
  ];
  ['normal', 'basılı', 'odak', 'kapalı'].forEach((n, i) => t(24 + i * 168, 16, n));
  btns.forEach(([l, k, c], j) =>
    ['', '_p', 'f', 'off'].forEach((st, i) => {
      const x = 24 + i * 168,
        y = 40 + j * 62,
        kind = st === 'off' ? 'btn_off' : st === '_p' ? k + '_p' : k,
        q = st === '_p' ? 3 : 0;
      if (st === 'f') {
        const g = add(s.add.graphics());
        g.lineStyle(3, 0x15171c)
          .strokeRect(x - 5, y - 5, 162, 58)
          .lineStyle(2, 0xffd84d)
          .strokeRect(x - 4, y - 4, 160, 56);
        g.setDepth(D + 1);
      }
      add(K.panel(s, kind, x, y, 152, 48));
      t(x + 74 + q, y + 21 + q, l, st === 'off' ? '#4a4552' : c, 16, 0.5);
    }),
  );
  t(704, 16, 'küçük, ikonlu');
  ['cream', 'cream_p', 'btn', 'danger', 'btn_off'].forEach((k, i) => {
    add(K.panel(s, k, 704 + i * 54, 40, 48, 48));
    const im = add(
      s.add.image(704 + i * 54 + (k.endsWith('_p') ? 25 : 22), k.endsWith('_p') ? 65 : 62, 'ic_gear'),
    );
    im.setScale(1);
  });
  t(704, 100, 'sekme');
  ['tab_on', 'tab_off', 'tab_off'].forEach((k, i) => {
    add(K.panel(s, k, 704 + i * 88, 120, 86, 36));
    t(704 + i * 88 + 43, 142, ['Oyun', 'Ses', 'Kayıt'][i], '#1b1724', 14, 0.5);
  });
  add(K.panel(s, 'paper', 700, 153, 276, 62)).setDepth(D - 1);
  t(24, 236, 'pano: kâğıt · karton dosya · siyah kutu · başlık şeridi · form satırı');
  add(K.panel(s, 'paper', 24, 258, 190, 100));
  add(K.panel(s, 'folder', 226, 258, 190, 100));
  add(K.panel(s, 'dark', 428, 258, 190, 100));
  add(K.panel(s, 'strip', 630, 258, 170, 30));
  t(715, 272, 'TERFİ!', '#ffd23f', 16, 0.5);
  add(K.panel(s, 'row', 630, 300, 346, 26));
  add(K.panel(s, 'row_red', 630, 332, 346, 26));
  t(24, 378, 'terfi evrakları: yeni · terfi · güçlendirme · özel · evrim · tadil A/B/C/D · departman');
  ['new', 'up', 'pas', 'perk', 'evo', 'modA', 'modB', 'modC', 'modD', 'dept'].forEach((k, i) => {
    const x = 24 + (i % 5) * 192,
      y = 400 + Math.floor(i / 5) * 122;
    add(K.panel(s, 'card_' + k, x, y, 180, 110));
    if (k === 'new') add(K.tile(s, 'perf', x + 71, y + 10, 3, 88));
    add(K.glyph(s, k.startsWith('mod') ? 'mod' : k, x + 36, y + 53));
  });
  t(24, 652, 'dolum çubuğu');
  [
    [0xe23048, 0.72],
    [0xffd23f, 0.45],
    [0x8fb8ff, 0.9],
  ].forEach(([c, f], i) => {
    const q = K.bar(s, 24, 676 + i * 30, 300, 20, c);
    q.fill.width = 298 * f;
    q.sync();
    q.parts.forEach(add);
  });
  t(360, 652, 'rozet / etiket');
  [
    ['SV 7', '#ffd23f'],
    ['YENİ', '#ff8d97'],
    ['MAX', '#5fcf97'],
    ['ÖZEL', '#f58fb4'],
    ['SİLAH', '#7fa6ea'],
  ].forEach(([l, c], i) => {
    add(K.tag(s, 360 + (i % 3) * 64, 676 + Math.floor(i / 3) * 30, 58, 22, c));
    t(360 + (i % 3) * 64 + 29, 687 + Math.floor(i / 3) * 30, l, '#1b1724', 13, 0.5);
  });
  t(570, 652, 'kaşe');
  add(K.stampImg(s, 'ONAY')).setPosition(640, 712);
  t(740, 652, 'yüz ikonu · ataş · seçim çerçevesi');
  add(K.panel(s, 'face', 740, 676, 60, 60));
  add(K.panel(s, 'face_ring', 740, 676, 60, 60));
  add(K.clip(s, 820, 676));
  add(K.panel(s, 'sel', 856, 676, 120, 60));
});
await pg.waitForTimeout(200);
await pg.screenshot({ path: path.join(OUT, 'parcalar.png') });
await b.close();
server.kill();
process.exit(0);
