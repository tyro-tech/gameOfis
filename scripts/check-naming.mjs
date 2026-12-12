#!/usr/bin/env node
// Repo adlandırma ve belge düzeni denetleyicisi (ADR 0015; kuralların insan okur hâli: docs/repo-structure.md §3-§5).
// Kullanım:
//   node scripts/check-naming.mjs            tüm izlenen dosyalar (npm run check içinde: npm run repo:naming)
//   node scripts/check-naming.mjs --staged   yalnız commit'e giren dosyaların ihlalleri (pre-commit hook)
//   node scripts/check-naming.mjs --all      izin listesindekiler dahil hepsini yaz (denetim raporu)
// İzin listesi: scripts/naming-allowlist.json (yol → neden). Yalnız "ikinci dalga" yeniden adlandırmalar için;
// yeni dosya izin listesine eklenmez, kurala uyar. Listede olup artık var olmayan yol da hatadır (listeyi temiz tut).
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Denetim dışı: dondurulmuş prototip, Xcode/Capacitor'ın kendi adları, araç çıktıları, commit edilmeyen onaylar. */
export const IGNORE = [
  'legacy/',
  'game/ios/',
  'node_modules/',
  'docs/generated/',
  'docs/production/approvals/',
  '.claude/worktrees/',
];

/** Geleneksel büyük harfli dosya adları (her klasörde serbest). */
export const UPPER_OK = new Set([
  'README.md',
  'CLAUDE.md',
  'SKILL.md',
  'SOURCES.md',
  'THIRD_PARTY_NOTICES.md',
  'LICENSE',
  'CHANGELOG.md',
]);

/** docs/ disiplin klasörleri (ilk seviye). */
export const DOC_AREAS = new Set([
  'decisions',
  'design',
  'narrative',
  'art',
  'ux',
  'qa',
  'engineering',
  'production',
  'generated',
]);
/** docs/<alan>/ altında tarihsiz izinli yapısal alt klasörler. */
export const DOC_SUBDIRS = new Set(['design/research', 'ux/playtests', 'art/reviews', 'production/history']);
/** docs/ kökünde izinli dosyalar. */
export const DOC_ROOT_FILES = new Set(['README.md', 'CLAUDE.md', 'repo-structure.md']);
/** docs/ altında çalıştırılabilir kod yok (betik game/tools/ ya da scripts/'e). */
export const CODE_EXT = new Set(['.mjs', '.js', '.cjs', '.ts', '.tsx', '.py', '.sh']);

export const ROLES = new Set([
  'producer',
  'game-designer',
  'narrative-designer',
  'artist',
  'engineer',
  'ux-designer',
  'qa-engineer',
  'release-engineer',
  'marketing-lead',
  'research-analyst',
]);
export const STATUSES = new Set(['living', 'draft', 'approved', 'historical', 'superseded']);

/**
 * İngilizce karşılığı olan genel Türkçe kelimeler: dosya/klasör adında olmaz (ASCII yazılsa da). Oyun içi özel adlar
 * (muhabbet, tadil, sicil, persona/boss adları) bu listede değil: sözlük docs/repo-structure.md §3.4.
 */
export const TR_WORDS = new Set([
  'once',
  'sonra',
  'onay',
  'rakam',
  'yeni',
  'eski',
  'deneme',
  'taslak',
  'ekran',
  'gorsel',
  'kapak',
  'oyun',
  'sahne',
  'ayar',
  'ayarlar',
  'karakter',
  'buton',
  'resim',
  'belge',
  'notlar',
  'gorev',
  'hata',
  'cizim',
  'yazi',
  'oyuncu',
  'kayit',
  'ses',
  'muzik',
  'test1',
]);

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Dış (skills.sh) skill'ler: `npx skills add` ile kurulur, adları kaynaktaki gibi kalır (yeniden adlandırılırsa
 * `skills update` bozulur). Yalnız kök `skills-lock.json` kaydı olanlar gameOffice- önekinden muaf; kebab-case şart.
 */
export const EXTERNAL_SKILLS = (() => {
  const lock = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills-lock.json');
  if (!existsSync(lock)) return new Set();
  try {
    return new Set(Object.keys(JSON.parse(readFileSync(lock, 'utf8')).skills ?? {}));
  } catch {
    return new Set();
  }
})();
/** kebab taban + noktalı ekler: `vite.config.ts`, `agenda.qa.test.ts`, `cutscenes.d.ts`, `package-lock.json`. */
const KEBAB_DOTTED = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)*$/;
/** Araç çıktısı / ek dosyası (ekran görüntüsü): küçük harf ASCII, `_` ve `.` serbest. */
const ATTACHMENT = /^[a-z0-9][a-z0-9._-]*$/;
const DOTFILE = /^\.[a-z][a-z0-9.-]*$/;
const DATED = /^(\d{4})-(\d{2})-(\d{2})-([a-z0-9]+(?:-[a-z0-9]+)*)$/;
const ADR = /^\d{4}-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;
const SCENE = /^[A-Z][A-Za-z0-9]*Scene\.ts$/;
/** Ses dosyası adı = oyundaki ses anahtarı (`Audio.sfx('hit')`, `mus_boss`): atlas karesi gibi snake_case serbest. */
const AUDIO_KEY = /^[a-z0-9]+(?:_[a-z0-9]+)*\.(?:wav|mp3|ogg|m4a)$/;
/** Atlas karesi kaynağı (`game/src/art/sprites/`): dosya adı = atlas kare anahtarı (`pinar_walk_0.png`). */
const ATLAS_FRAME = /^[a-z0-9]+(?:_[a-z0-9]+)*\.png$/;
const PASCAL_TSX = /^[A-Z][A-Za-z0-9]*\.tsx$/;

const ext = (name) => {
  const i = name.lastIndexOf('.');
  return i > 0 ? name.slice(i) : '';
};
const stem = (name) => (ext(name) ? name.slice(0, -ext(name).length) : name);

/** Ad içindeki kelimeler (kebab, snake, nokta, camelCase sınırları). */
export function tokens(name) {
  return stem(name)
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .toLowerCase()
    .split(/[-_.\s]+/)
    .filter(Boolean);
}

function validDate(y, m, d) {
  const mm = Number(m),
    dd = Number(d),
    yy = Number(y);
  return yy >= 2020 && mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31;
}

/** Tarihli ad (`YYYY-MM-DD-konu`) mı; değilse null, bozuksa hata metni. */
function datedError(base) {
  if (!/^\d{4}-/.test(base) && !/^\d{8}/.test(base) && !/^\d{2}-\d{2}-\d{4}/.test(base)) return null;
  const m = DATED.exec(base);
  if (!m) return 'tarihli ad YYYY-MM-DD-konu biçiminde olmalı';
  if (!validDate(m[1], m[2], m[3])) return 'geçersiz tarih';
  return null;
}

const isIgnored = (p) => p === 'node_modules' || IGNORE.some((pre) => p.startsWith(pre));
const isAttachment = (p) => p.startsWith('docs/') && !p.endsWith('.md');

/** Klasör adı kuralı. `parts` = yolun klasör parçaları, `i` = bu parçanın sırası. */
function dirError(parts, i) {
  const seg = parts[i];
  if (i === 0 && DOTFILE.test(seg)) return null; // .claude, .github, .githooks
  if (parts[0] === '.claude' && (parts[1] === 'skills' || parts[1] === 'commands') && i === 2) {
    if (/^gameOffice-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(seg)) return null;
    if (parts[1] === 'skills' && EXTERNAL_SKILLS.has(seg) && KEBAB.test(seg)) return null;
    return 'skill klasörü gameOffice-<kebab> olmalı (dış skill ise skills-lock.json kaydı gerekir)';
  }
  if (!KEBAB.test(seg)) return 'klasör adı kebab-case olmalı';
  return null;
}

/** Tek dosya yolunun ad kuralları (içerik okumaz). */
export function checkPath(p) {
  const out = [];
  if (isIgnored(p)) return out;
  const parts = p.split('/');
  const name = parts[parts.length - 1];
  const dirs = parts.slice(0, -1);
  const add = (rule, msg, at = p) => out.push({ path: at, rule, msg });

  for (const seg of parts)
    if (!/^[A-Za-z0-9._-]+$/.test(seg))
      add('ascii', `"${seg}": yalnız ASCII harf, rakam, - _ . (Türkçe karakter, boşluk yok)`);

  dirs.forEach((seg, i) => {
    const at = parts.slice(0, i + 1).join('/') + '/';
    const e = dirError(dirs, i);
    if (e) add('dir-name', e, at);
    const de = datedError(seg);
    if (de) add('date', de, at);
    const tr = tokens(seg).find((t) => TR_WORDS.has(t));
    if (tr && !(dirs[0] === '.claude' && i === 2))
      add('tr-word', `klasör adında Türkçe kelime "${tr}" (İngilizcesini kullan)`, at);
  });

  // dosya adı
  let ok;
  let why = 'dosya adı kebab-case olmalı (küçük harf, tire)';
  if (UPPER_OK.has(name) || DOTFILE.test(name)) ok = true;
  else if (p.startsWith('game/src/scenes/')) {
    ok = SCENE.test(name);
    why = 'Phaser sahnesi PascalCaseScene.ts olmalı';
  } else if (p.startsWith('promo/src/') && name.endsWith('.tsx') && !p.startsWith('promo/src/lib/')) {
    ok = PASCAL_TSX.test(name);
    why = 'Remotion bileşeni PascalCase.tsx olmalı';
  } else if (p.startsWith('.claude/commands/')) {
    ok = /^gameOffice-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/.test(name);
    why = 'komut .claude/commands/gameOffice-<english-verb>.md olmalı';
  } else if (p.startsWith('docs/decisions/') && name !== 'README.md') {
    ok = ADR.test(name);
    why = 'ADR NNNN-kebab-case.md olmalı';
  } else if (p.startsWith('game/src/assets/audio/')) {
    ok = AUDIO_KEY.test(name);
    why = 'ses dosyası adı = ses anahtarı (küçük harf, _ serbest)';
  } else if (p.startsWith('game/src/art/sprites/')) {
    ok = ATLAS_FRAME.test(name);
    why = 'kare kaynağı adı = atlas kare anahtarı (<karakter>_<anim>_<i>.png)';
  } else if (isAttachment(p)) {
    ok = ATTACHMENT.test(name);
    why = 'ek dosyası küçük harf ASCII olmalı ([a-z0-9._-])';
  } else ok = KEBAB_DOTTED.test(name);
  if (!ok) add('file-name', why);

  if (!UPPER_OK.has(name) && !isAttachment(p)) {
    const tr = tokens(name).find((t) => TR_WORDS.has(t));
    if (tr) add('tr-word', `dosya adında Türkçe kelime "${tr}" (İngilizcesini kullan)`);
    if (!p.startsWith('docs/decisions/')) {
      const de = datedError(stem(name));
      if (de) add('date', de);
    }
  }

  // docs/ yerleşimi
  if (parts[0] === 'docs') {
    if (parts.length === 2 && !DOC_ROOT_FILES.has(name))
      add(
        'docs-place',
        'docs/ kökünde yalnız README.md, CLAUDE.md, repo-structure.md; belge disiplin klasörüne',
      );
    if (parts.length > 2 && !DOC_AREAS.has(parts[1]))
      add(
        'docs-place',
        `docs/${parts[1]}/ tanımlı alan değil (${[...DOC_AREAS].join(', ')})`,
        `docs/${parts[1]}/`,
      );
    if (CODE_EXT.has(ext(name)))
      add(
        'docs-code',
        'docs/ altında çalıştırılabilir kod yok: game/tools/ (oyuna ait) ya da scripts/ (repo geneli)',
      );
    // docs/<alan>/<x>/...: x yapısal alt klasör ya da tarihli ek klasörü
    if (parts.length > 3 && DOC_AREAS.has(parts[1]) && parts[1] !== 'decisions') {
      let i = 2;
      if (DOC_SUBDIRS.has(`${parts[1]}/${parts[2]}`)) i = 3;
      if (parts.length - 1 > i && !DATED.test(parts[i]))
        add(
          'docs-place',
          'belge eki tarihli klasörde olmalı (YYYY-MM-DD-konu/, aynı adlı .md yanında)',
          parts.slice(0, i + 1).join('/') + '/',
        );
    }
  }
  return out;
}

/** Front matter bloğunu ayrıştırır; yoksa null. */
export function frontMatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text);
  if (!m) return null;
  const fm = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([a-z_]+):\s*(.*?)\s*(?:#.*)?$/.exec(line);
    if (kv) fm[kv[1]] = kv[2].replace(/^['"]|['"]$/g, '');
  }
  return fm;
}

/** docs/ belgesinin içerik kuralları: front matter, dizin satırı, ek klasörlerinin bir belgeden linklenmesi. */
export function checkDocs(files, read) {
  const out = [];
  const docs = files.filter((p) => p.startsWith('docs/') && p.endsWith('.md') && !isIgnored(p));
  const texts = new Map(docs.map((p) => [p, read(p) ?? '']));
  const readmes = new Map(
    docs.filter((p) => path.posix.basename(p) === 'README.md').map((p) => [p, texts.get(p)]),
  );

  for (const p of docs) {
    const name = path.posix.basename(p);
    const isAdr = p.startsWith('docs/decisions/') && ADR.test(name);
    if (name !== 'CLAUDE.md' && !isAdr) {
      const fm = frontMatter(texts.get(p));
      if (!fm)
        out.push({ path: p, rule: 'front-matter', msg: 'front matter yok (title, owner, status, updated)' });
      else {
        const miss = ['title', 'owner', 'status', 'updated'].filter((k) => !fm[k]);
        if (miss.length) out.push({ path: p, rule: 'front-matter', msg: `eksik alan: ${miss.join(', ')}` });
        if (fm.owner && !ROLES.has(fm.owner))
          out.push({
            path: p,
            rule: 'front-matter',
            msg: `owner "${fm.owner}" rol değil (${[...ROLES].join(' | ')})`,
          });
        if (fm.status && !STATUSES.has(fm.status))
          out.push({
            path: p,
            rule: 'front-matter',
            msg: `status "${fm.status}" geçersiz (${[...STATUSES].join(' | ')})`,
          });
        if (fm.updated && !/^\d{4}-\d{2}-\d{2}$/.test(fm.updated))
          out.push({ path: p, rule: 'front-matter', msg: `updated "${fm.updated}" YYYY-MM-DD olmalı` });
      }
    }
    if (name === 'README.md' || name === 'CLAUDE.md') continue;
    // dizin: docs/README.md ya da kendi klasöründen yukarı doğru herhangi bir README.md adını anmalı
    let dir = path.posix.dirname(p);
    let listed = false;
    // ADR: decisions/README.md tablosunda numarasıyla (| NNNN |)
    if (isAdr) listed = (readmes.get('docs/decisions/README.md') ?? '').includes(`| ${name.slice(0, 4)} |`);
    while (dir.startsWith('docs') && !listed) {
      const r = readmes.get(`${dir}/README.md`);
      if (r && r.includes(name)) listed = true;
      dir = path.posix.dirname(dir);
    }
    if (!listed)
      out.push({
        path: p,
        rule: 'docs-index',
        msg: 'docs/README.md (ya da klasörünün README.md) dizininde satırı yok',
      });
  }

  // ek klasörü (tarihli) en az bir belgede anılmalı
  const allText = [...texts.values()].join('\n');
  const dated = new Set();
  for (const p of files) {
    if (!p.startsWith('docs/') || isIgnored(p)) continue;
    const segs = p.split('/').slice(0, -1);
    segs.forEach((s, i) => {
      if (DATED.test(s)) dated.add(segs.slice(0, i + 1).join('/'));
    });
  }
  for (const d of dated) {
    const base = path.posix.basename(d);
    if (!allText.includes(base + '/') && !allText.includes(base + ')') && !allText.includes(base + '`'))
      out.push({
        path: d + '/',
        rule: 'docs-attach',
        msg: 'ek klasörü hiçbir belgeden linklenmiyor (aynı adlı .md ya da ilgili belge)',
      });
  }
  return out;
}

/** Tüm kurallar. `files` repo köküne göre yollar, `read(p)` metin ya da null. */
export function check(files, read) {
  const seen = new Set();
  const out = [];
  for (const v of [...files.flatMap(checkPath), ...checkDocs(files, read)]) {
    const k = `${v.path}|${v.rule}|${v.msg}`;
    if (!seen.has(k)) {
      seen.add(k);
      out.push(v);
    }
  }
  return out;
}

/** İzin listesi: tam yol ya da `/` ile biten klasör öneki. */
export function allowed(v, allow) {
  return Object.keys(allow).some((k) => (k.endsWith('/') ? v.path.startsWith(k) : v.path === k));
}

function git(root, args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
}

function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const args = process.argv.slice(2);
  const staged = args.includes('--staged');
  const all = args.includes('--all');
  // izlenen + yeni (henüz eklenmemiş, .gitignore dışı) dosyalar; silinmiş ama index'te duranlar elenir
  const files = [...new Set(git(root, ['ls-files', '--cached', '--others', '--exclude-standard']))].filter(
    (p) => existsSync(path.join(root, p)),
  );
  const read = (p) => {
    try {
      return readFileSync(path.join(root, p), 'utf8');
    } catch {
      return null;
    }
  };
  const allowFile = path.join(root, 'scripts/naming-allowlist.json');
  const allow = existsSync(allowFile) ? JSON.parse(readFileSync(allowFile, 'utf8')) : {};
  delete allow._;

  let found = check(files, read);
  if (staged) {
    const changed = git(root, ['diff', '--cached', '--name-only', '--diff-filter=ACMR']);
    const touches = (v) =>
      changed.some((c) => (v.path.endsWith('/') ? c.startsWith(v.path) : c === v.path)) ||
      // yeni belge dizine girmeli: README değişmese de yeni .md'nin docs-index ihlali sayılır
      false;
    found = found.filter(touches);
  }
  const bad = found.filter((v) => !allowed(v, allow));
  const grand = found.filter((v) => allowed(v, allow));
  const stale = staged
    ? []
    : Object.keys(allow).filter((k) => !files.some((f) => (k.endsWith('/') ? f.startsWith(k) : f === k)));

  const show = all ? found : bad;
  for (const v of show) console.log(`${allowed(v, allow) ? '~' : '✗'} [${v.rule}] ${v.path}: ${v.msg}`);
  for (const k of stale)
    console.log(`✗ [allowlist] ${k}: izin listesinde ama yok (scripts/naming-allowlist.json'dan sil)`);
  const n = bad.length + stale.length;
  const scope = staged ? 'commit' : 'repo';
  if (n) {
    console.log(`\nAdlandırma: ${n} ihlal (${scope}). Kurallar: docs/repo-structure.md §3-§5.`);
    process.exitCode = 1;
  } else console.log(`Adlandırma: temiz (${scope}; ${grand.length} ikinci dalga izinli).`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
