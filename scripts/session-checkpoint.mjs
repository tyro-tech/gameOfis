#!/usr/bin/env node
// SessionStart hook: oturum başına checkpoint dosyası (.claude/checkpoints/<session_id>.md, gitignore'da).
// - startup/resume/clear: dosya yolunu tek satırla söyler (uzun işte kilometre taşında üzerine yazılsın diye).
// - compact: dosya varsa içeriğini yaşıyla birlikte bağlama geri basar; yoksa yazılmadığını söyler.
// Aynı klasörde birden çok oturum çalıştığı için dosya session_id başına ayrıdır.
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_CHARS = 6000;
const STALE_HOURS = 24;

/** Oturum kimliğini dosya adına güvenli hâle getirir. */
export const safeId = (id) => String(id || 'unknown').replace(/[^A-Za-z0-9_-]/g, '');

/** Checkpoint dosyasının proje köküne göre yolu. */
export const checkpointPath = (id) => `.claude/checkpoints/${safeId(id)}.md`;

/**
 * Bağlama eklenecek metni üretir (saf; test edilir).
 * @param {{source?: string, id: string, content?: string|null, ageHours?: number}} a
 */
export function buildContext({ source, id, content, ageHours }) {
  const rel = checkpointPath(id);
  if (source !== 'compact') {
    return (
      `Checkpoint dosyan: ${rel}. Uzun, çok adımlı işte kilometre taşlarında (iş dağıtımı, teslim, ` +
      `Cenk kararı) üzerine yaz: hedef, biten, süren (dal/ajan), sıradaki adım, beklenen karar. ≤40 satır.`
    );
  }
  if (!content) {
    return `Bağlam özetlendi ama bu oturumun checkpoint'i yok (${rel}). Özetteki duruma güven; uzun işe devam edeceksen şimdi yaz.`;
  }
  const age = ageHours == null ? '?' : ageHours < 1 ? '<1 sa' : `${Math.round(ageHours)} sa`;
  const stale = ageHours != null && ageHours > STALE_HOURS ? ' ESKİ olabilir, önce doğrula.' : '';
  const body = content.length > MAX_CHARS ? content.slice(0, MAX_CHARS) + '\n…(kesildi)' : content;
  return `Bağlam özetlendi. Son checkpoint (${rel}, ${age} önce yazıldı).${stale}\n\n${body}`;
}

async function main() {
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;
  let input;
  try {
    input = JSON.parse(raw || '{}');
  } catch {
    return;
  }
  const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
  const id = input.session_id;
  if (!id) return;
  const file = path.join(root, checkpointPath(id));
  let content = null;
  let ageHours;
  if (existsSync(file)) {
    content = readFileSync(file, 'utf8').trim() || null;
    ageHours = (Date.now() - statSync(file).mtimeMs) / 36e5;
  }
  const additionalContext = buildContext({ source: input.source, id, content, ageHours });
  process.stdout.write(
    JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext } }),
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(() => process.exit(0));
}
