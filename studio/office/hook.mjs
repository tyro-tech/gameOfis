#!/usr/bin/env node
/**
 * Claude Code hook → sanal ofis olay akışı. Her hook olayını (araç kullanımı, ajan başlama/bitiş, istek) tek satır
 * JSON olarak `.office/events.ndjson`'a ekler; ofis sunucusu (server.mjs) bunu canlı yayınlar. Asla hata vermez,
 * oturumu yavaşlatmaz (stdin okunur, tek append, çıkış 0).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const dir = path.join(root, '.office');
/** Ajan konuşma kaydının (jsonl) son asistan metni, ilk cümle. */
function lastText(file) {
  try {
    const st = fs.statSync(file),
      len = Math.min(st.size, 64 * 1024),
      fd = fs.openSync(file, 'r'),
      buf = Buffer.alloc(len);
    fs.readSync(fd, buf, 0, len, st.size - len);
    fs.closeSync(fd);
    const lines = buf.toString('utf8').trim().split('\n').reverse();
    for (const l of lines) {
      try {
        const o = JSON.parse(l),
          c = o.message?.role === 'assistant' ? o.message.content : null;
        const t = Array.isArray(c)
          ? c.find((x) => x.type === 'text')?.text
          : typeof c === 'string'
            ? c
            : null;
        if (t)
          return t
            .replace(/[#*`_>]/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 160);
      } catch {
        /* yarım satır */
      }
    }
  } catch {
    /* kayıt yok */
  }
  return undefined;
}
let raw = '';
process.stdin.on('data', (d) => (raw += d));
process.stdin.on('end', () => {
  try {
    const h = JSON.parse(raw || '{}');
    const ti = h.tool_input ?? {};
    const short = (s, n = 90) =>
      typeof s === 'string' ? (s.length > n ? s.slice(0, n - 1) + '…' : s) : undefined;
    const ev = {
      t: Date.now(),
      kind: h.hook_event_name,
      session: h.session_id,
      agentId: h.agent_id,
      agentType: h.agent_type,
      tool: h.tool_name,
      file: ti.file_path ? path.relative(root, ti.file_path) : undefined,
      cmd: short(ti.command ?? ti.description),
      desc: short(ti.description, 120),
      subagent: ti.subagent_type,
      prompt: short(h.prompt ?? ti.prompt, 160),
    };
    // CEO planı (uygulamanın görev listesi aracı): görev panosuna
    if (Array.isArray(ti.items)) ev.plan = ti.items.map((i) => ({ c: short(i.content, 70), s: i.status }));
    if (ti.advance) ev.advance = true;
    if (Array.isArray(ti.done)) ev.done = ti.done;
    if (typeof ti.start === 'number') ev.start = ti.start;
    // alt ajan bitti: son mesajından kısa özet (balon)
    if (h.hook_event_name === 'SubagentStop' && h.agent_transcript_path)
      ev.summary = lastText(h.agent_transcript_path);
    if (process.env.OFFICE_RAW) ev.raw = h;
    fs.mkdirSync(dir, { recursive: true });
    fs.appendFileSync(path.join(dir, 'events.ndjson'), JSON.stringify(ev) + '\n');
  } catch {
    /* ofis kapalı olsa da oturum etkilenmez */
  }
  process.exit(0);
});
