#!/usr/bin/env node
/**
 * Sanal ofis sunucusu: http://localhost:4321
 * - `/`            ofis ekranı (index.html)
 * - `/events`      SSE: önce son olaylar (yeniden kurulum), sonra `.office/events.ndjson`'a eklenen her satır canlı
 * - `/roster.json` kadro; `/sprites.*` oyunun atlası (personalar ofisin çalışanları)
 * Bağımlılık yok (yalnız Node).
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)),
  root = path.resolve(here, '../..'),
  // OFFICE_LOG: testler gerçek ofis kaydını kirletmesin diye ayrı dosya
  log = process.env.OFFICE_LOG || path.join(root, '.office', 'events.ndjson'),
  PORT = Number(process.env.OFFICE_PORT || 4321),
  REPLAY = 800;

fs.mkdirSync(path.dirname(log), { recursive: true });
if (!fs.existsSync(log)) fs.writeFileSync(log, '');

const files = {
  '/': [path.join(here, 'index.html'), 'text/html; charset=utf-8'],
  '/roster.json': [path.join(here, 'roster.json'), 'application/json'],
  '/sprites.png': [path.join(root, 'game/public/assets/sprites.png'), 'image/png'],
  '/sprites.json': [path.join(root, 'game/public/assets/sprites.json'), 'application/json'],
};

const clients = new Set();
let offset = fs.statSync(log).size;
// yeni satırları oku, herkese yolla (fs.watchFile: macOS'ta da güvenilir)
fs.watchFile(log, { interval: 250 }, (cur) => {
  if (cur.size < offset) offset = 0; // dosya sıfırlandı
  if (cur.size === offset) return;
  const fd = fs.openSync(log, 'r'),
    buf = Buffer.alloc(cur.size - offset);
  fs.readSync(fd, buf, 0, buf.length, offset);
  fs.closeSync(fd);
  offset = cur.size;
  for (const line of buf.toString('utf8').split('\n'))
    if (line.trim()) for (const c of clients) c.write(`data: ${line}\n\n`);
});

http
  .createServer((req, res) => {
    const url = (req.url || '/').split('?')[0];
    if (url === '/events') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      });
      const lines = fs.readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).slice(-REPLAY);
      res.write(`event: replay\ndata: [${lines.join(',')}]\n\n`);
      clients.add(res);
      const ping = setInterval(() => res.write(': ping\n\n'), 15000);
      req.on('close', () => {
        clearInterval(ping);
        clients.delete(res);
      });
      return;
    }
    const f = files[url];
    if (!f || !fs.existsSync(f[0])) {
      res.writeHead(404);
      return res.end('yok');
    }
    res.writeHead(200, { 'Content-Type': f[1], 'Cache-Control': 'no-store' });
    fs.createReadStream(f[0]).pipe(res);
  })
  .on('error', (e) => {
    // ikinci kez çalıştırılırsa: zaten açık, hata değil
    if (e.code === 'EADDRINUSE') {
      console.log(`Ofis zaten açık: http://localhost:${PORT}`);
      process.exit(0);
    }
    throw e;
  })
  .listen(PORT, () => console.log(`Kartal Yuvası açık: http://localhost:${PORT}`));
