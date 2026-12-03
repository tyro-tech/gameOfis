#!/usr/bin/env node
// Yükleme ekranı (#boot) çizimini Hale'nin referans sayfasından oyuna taşır (kart FO2, Cenk 2026-12-03: "app için
// yaptığımız kapağı ilk giriş açılışta kullanalım ... ekranı tam kaplayan güzel bir loading ekranı"; başlık varyant B).
// Kaynak: docs/art/2026-12-03-opening-v3/loading.html (artist; loading-build.mjs üretir). Hedef: game/index.html
// içindeki `<!-- boot:start -->` … `<!-- boot:end -->` arası (zemin, figür, başlık balonu, şerit, slogan, çubuk, satır).
// CSS index.html'de elle tutulur (güvenli alan, --app-h, .ready/.out); çizim değişince bu araç yeniden çalıştırılır.
// Kullanım (repo kökünden): node game/tools/sync-boot.mjs [--check]   (--check: fark varsa çıkış 1, yazmaz)
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.resolve(here, '../../docs/art/2026-12-03-opening-v3/loading.html');
const dst = path.resolve(here, '../index.html');
const html = readFileSync(src, 'utf8');
const a = html.indexOf('<div id="boot">'),
  b = html.indexOf('<script>', a);
if (a < 0 || b < 0) throw new Error('loading.html yapısı değişmiş: #boot ya da <script> bulunamadı');
let body = html.slice(a + '<div id="boot">'.length, b).trimEnd();
if (!body.endsWith('</div>')) throw new Error('loading.html: #boot kapanışı bulunamadı');
body = body.slice(0, -'</div>'.length).trimEnd();
// başlık B (Cenk 2026-12-03): "SURVIVORS" şeridi + küçük slogan. Metinler onaylı (ad, slogan). Referans sayfa
// metni betikle yazıyorsa (boş öğe) burada sabitlenir; alt satır main.ts'in sistem satırlarıdır (boot), kimliksiz.
body = body
  .replace(/<div class="rib[^"]*" id="rib"><\/div>/, '<div class="rib big">SURVIVORS</div>')
  .replace(/<div class="slog" id="slog"><\/div>/, '<div class="slog">Beyaz yaka paça hayatta kal.</div>')
  .replace(/<small id="line">[^<]*<\/small>/, '<small></small>')
  .replace(/ id="(rib|slog|line)"/g, '');
if (!/class="load"/.test(body)) throw new Error('loading.html: yükleme çubuğu (.load) yok');

const cur = readFileSync(dst, 'utf8');
const S = '<!-- boot:start -->',
  E = '<!-- boot:end -->';
const s = cur.indexOf(S),
  e = cur.indexOf(E);
if (s < 0 || e < s) throw new Error('index.html: boot:start/boot:end işaretleri yok');
const next = `${cur.slice(0, s + S.length)}\n${body}\n      ${cur.slice(e)}`;
if (process.argv.includes('--check')) {
  if (next !== cur) {
    console.log('FARK: index.html #boot çizimi loading.html ile aynı değil (node game/tools/sync-boot.mjs)');
    process.exit(1);
  }
  console.log('OK  #boot çizimi güncel');
} else {
  writeFileSync(dst, next);
  console.log(`#boot çizimi yazıldı (${Math.round(body.length / 1024)} KB)`);
}
