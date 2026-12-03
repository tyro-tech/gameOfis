import type Phaser from 'phaser';
import { BUGTXT } from '../systems/bug-data';
import { makeScenes } from '../art/cutscenes.js';
import { atlasEnv } from '../scenes/CutScene';
import { commuteScenes, weather } from '../art/commute-scenes';
import { storyScenes } from '../art/story-scenes';
import {
  BOSSC,
  CAREER,
  COMMUTE,
  rideOf,
  rideText,
  DIALOG,
  ED,
  EVENING,
  EVOS,
  LOSE,
  MID,
  MORNING,
  PD,
  PERKS,
  PERSONA,
  QUIP,
  REPLY,
  ROSTER,
  SAY,
  TWISTS,
  WD,
  type CutPanel,
  type PersonaId,
} from '../data';
import { GENERIC, LOOKS, ROSTER as ROLES } from '../art/roster';
import { bossBust } from '../ui/bossArt';
import { EVO_LV } from '../systems/progression';
import { HERO_COL } from '../ui/heroArt';
import { rosterBust } from '../ui/rosterArt';
import { drawKeyArt, keyArtLayout, KA_H } from '../art/keyart';
import { UNLOCK, ORDER } from '../systems/unlocks';
import { toughness } from '../ui/persona-info';

/**
 * Oyun kataloğu (game bible / codex): karakterler, NPC, düşmanlar, boss'lar, silahlar, terfiler —
 * görselleriyle tek parça HTML. Oyunun kendi verisi (data/*.json) ve çizim kodu kullanılır, elle yazılan
 * bir şey yok: oyun değişince `npm run game:catalog` yeniden üretir (tools/codex.mjs). Yalnızca ?test'te yüklenir.
 */
const PCOL: Record<string, string> = HERO_COL;
const PLAYABLE = Object.keys(PERSONA) as PersonaId[];
/** düşman görünen adları (boss'lar ED.name'den) */
const ENAME: Record<string, string> = {
  zombie: 'Plaza Zombisi',
  yalaka: 'Yalaka',
  wa: 'Departman Grubu',
  mail: 'Reply-All',
  cal: 'Toplantı Daveti',
  dakika: '"Bir Dakikan Var mı?"',
  bot: 'Otomasyon Botu',
  torpilli: 'Torpilli',
  kidemli: 'Kıdemli',
  fikir: 'Fikir Hırsızı',
  onay: 'Onay Zinciri',
  hediye: 'Hediye Parası',
  kseg: 'Tepsi Sırası',
  // ofis böcekleri: onaylı adlar data/bugs.json'dan (Kadrolu Hamdi, Fitne Fücur, Ticket Kenan, Onay Salih, CC Sinanlar)
  ...BUGTXT.names,
};
const QUIPN: Record<string, string> = {
  start: 'Mesai başı',
  lvl: 'Terfi',
  evo: 'Evrim',
  hurt: 'Hasar',
  low: 'Can az',
  crowd: 'Kalabalık',
  idle: 'Boşta',
  streak: 'Seri',
  boss: 'Boss geldi',
  bossdown: 'Boss yenildi',
  late: 'Mesai sonu',
  cay: 'Çay',
  simit: 'Simit',
  mail: 'Toplu mail',
  zarf: 'Zarf',
};

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export async function buildCodex(game: Phaser.Game): Promise<string> {
  const scene = game.scene.getScenes(true)[0] ?? game.scene.scenes[0];
  const T = scene.textures;

  /** Kareleri yan yana tam sayı ölçekle çizip data URL döndür. */
  const frames = (key: string, names: string[], k: number) => {
    const fr = names.filter((n) => T.get(key).has(n)).map((n) => T.getFrame(key, n));
    if (!fr.length) return '';
    const w = Math.max(...fr.map((f) => f.cutWidth)),
      h = Math.max(...fr.map((f) => f.cutHeight)),
      cv = document.createElement('canvas');
    cv.width = w * fr.length * k;
    cv.height = h * k;
    const g = cv.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    fr.forEach((f, i) =>
      g.drawImage(
        f.source.image as CanvasImageSource,
        f.cutX,
        f.cutY,
        f.cutWidth,
        f.cutHeight,
        i * w * k,
        (h - f.cutHeight) * k,
        f.cutWidth * k,
        f.cutHeight * k,
      ),
    );
    return cv.toDataURL();
  };
  /** `<pre>_<i>` ya da `<pre>_<anim>_<i>` kareleri (var olanlar) */
  const seq = (key: string, pre: string, max = 12) => {
    const out: string[] = [];
    for (let i = 0; i < max; i++) if (T.get(key).has(`${pre}_${i}`)) out.push(`${pre}_${i}`);
    return out;
  };
  const scaled = (src: HTMLCanvasElement, k: number) => {
    const cv = document.createElement('canvas');
    cv.width = src.width * k;
    cv.height = src.height * k;
    const g = cv.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    g.drawImage(src, 0, 0, cv.width, cv.height);
    return cv.toDataURL();
  };
  const img = (src: string, alt: string, cls = '') =>
    src ? `<img class="px ${cls}" src="${src}" alt="${esc(alt)}">` : '';
  /** ara sahne paneli (160×90) ×k, oyundaki ile aynı çizim */
  const panel = (persona: PersonaId, c: CutPanel, k: number, ev = false) => {
    const env = atlasEnv(scene, persona),
      SC = { ...makeScenes(env), ...commuteScenes(env), ...storyScenes(env) },
      cv = document.createElement('canvas');
    cv.width = 160;
    cv.height = 90;
    const g = cv.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    try {
      SC[c.sc](g, 1.2, { ev, alarm: c.alarm, clk: c.clk, walk: c.walk, wx: c.wx });
      weather(g, 1.2, c.wx);
    } catch {
      return '';
    }
    return scaled(cv, k);
  };
  const ptxt = (v: CutPanel['q'] | undefined, p: string) => {
    if (typeof v === 'string') return v;
    const x = v?.[p] ?? '';
    return Array.isArray(x) ? x.join(' · ') : x; // gün gün dönen söz: katalogda hepsi
  };
  const lines = (xs: string[] | undefined) =>
    xs?.length
      ? `<ul class="lines">${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`
      : '<p class="mut">—</p>';

  // ---------- kapak ----------
  const L = keyArtLayout(240),
    kc = document.createElement('canvas');
  kc.width = L.w;
  kc.height = KA_H;
  const kg = kc.getContext('2d')!;
  drawKeyArt(kg, L);
  // kapaktaki gibi: önde kahramanlar, arkada zombiler (atlas kareleri, ayak = kare altı − 3)
  const stamp = (name: string, x: number, feet: number, flip: boolean) => {
    if (!T.get('sp').has(name)) return;
    const f = T.getFrame('sp', name);
    kg.save();
    kg.translate(Math.round(x), 0);
    if (flip) kg.scale(-1, 1);
    kg.drawImage(
      f.source.image as CanvasImageSource,
      f.cutX,
      f.cutY,
      f.cutWidth,
      f.cutHeight,
      -Math.round(f.cutWidth / 2),
      feet - f.cutHeight + 3,
      f.cutWidth,
      f.cutHeight,
    );
    kg.restore();
  };
  L.zombies.forEach((z, i) => stamp(`zombie_walk_${i % 4}`, z.x, z.feet, z.flip));
  L.heroes.forEach((h, i) => stamp(`${PERSONA[PLAYABLE[i % 4]].spr}_idle_0`, h.x, h.feet, h.flip));
  const cover = scaled(kc, 3);

  // ---------- ana karakterler ----------
  const toc: string[] = [];
  const sec: string[] = [];
  const person = (id: PersonaId) => {
    const P = PERSONA[id],
      col = PCOL[id],
      spr = P.spr;
    const anims = ['idle', 'walk', 'attack', 'hit', 'death']
      .map((a) => {
        const s = frames('sp', seq('sp', `${spr}_${a}`), 3);
        return s ? `<figure>${img(s, a)}<figcaption>${a}</figcaption></figure>` : '';
      })
      .join('');
    const big = frames('sp', [`${spr}_idle_0`], 8);
    const weapons = [P.start, P.start2]
      .filter(Boolean)
      .map((w) => `${WD[w!].icon} <b>${esc(WD[w!].name)}</b>: ${esc(WD[w!].desc[0])}`)
      .join('<br>');
    const stats: [string, string][] = [
      ['Can', String(P.hp)],
      ['Hız', String(P.spd)],
      ['Etkin dayanıklılık', String(Math.round(toughness(P)))],
      ['XP', `×${P.xpMul}`],
      ['Alınan hasar', `×${P.dmgTaken}`],
    ];
    if (P.cdMul) stats.push(['Silah bekleme', `×${P.cdMul}`]);
    if (P.magnet) stats.push(['Toplama menzili', `×${P.magnet}`]);
    if (P.revive) stats.push(['Ölmez hakkı', String(P.revive)]);
    const perks = Object.entries(PERKS[id] ?? {})
      .map(
        ([, k]) =>
          `<div class="perk"><div class="ph">${k.icon} <b>${esc(k.name)}</b> <span class="tag">ÖZEL · en çok SV ${k.max}</span></div><ol>${k.desc.map((d) => `<li>${esc(d)}</li>`).join('')}</ol></div>`,
      )
      .join('');
    const career = (CAREER[id] ?? [])
      .map((t, i) => `<li><span class="lv">SV ${CAREER.at[i]}</span> ${esc(t)}</li>`)
      .join('');
    const quips = Object.entries(QUIP[id] ?? {})
      .map(
        ([k, xs]) =>
          `<div class="q"><h5>${esc(QUIPN[k] ?? k.replace(/^ev_/, 'olay: '))}</h5>${lines(xs)}</div>`,
      )
      .join('');
    const replies = Object.entries(REPLY[id] ?? {})
      .map(([k, xs]) => `<div class="q"><h5>→ ${esc(ED[k]?.name ?? ENAME[k] ?? k)}</h5>${lines(xs)}</div>`)
      .join('');
    const prolog = MORNING.map((c) => {
      const s = panel(id, c, 3),
        t = ptxt(c.t, id),
        q = ptxt(c.q, id);
      return `<figure class="pan">${img(s, c.meta)}<figcaption><span class="meta">${esc(c.meta)}</span>${esc(t)}${q ? `<blockquote>${esc(q)}</blockquote>` : ''}</figcaption></figure>`;
    }).join('');
    const evening = EVENING.map((c) => {
      const t = ptxt(c.t, id),
        q = ptxt(c.q, id);
      return t
        ? `<figure class="pan">${img(panel(id, c, 3, true), c.meta)}<figcaption><span class="meta">${esc(c.meta)}</span>${esc(t)}${q ? `<blockquote>${esc(q)}</blockquote>` : ''}</figcaption></figure>`
        : '';
    }).join('');
    const ride = rideOf(id),
      commute = ['yagmur', 'koltuk', 'gunes', 'trafik']
        .map((fid) => COMMUTE.factors.find((f) => f.id === fid)!)
        .filter((f) => !f.rides || f.rides.includes(ride.sc))
        .slice(0, 2)
        .map((f) => {
          const c: CutPanel = { sc: ride.sc, wx: f.wx, meta: ride.meta, t: rideText(f.t, ride) };
          return `<figure class="pan">${img(panel(id, c, 3), c.meta)}<figcaption><span class="meta">${esc(c.meta)}</span>${esc(c.t)}<br><b>${esc(f.eff)}</b></figcaption></figure>`;
        })
        .join('');
    const twists = TWISTS.filter((x) => x.who === id)
      .map(
        (x) =>
          `<li><b>${esc(x.t)}</b>${x.q ? ` <i>${esc(x.q)}</i>` : ''} <span class="mut">→ ${esc(x.eff ?? '')}</span></li>`,
      )
      .join('');
    const hand = DIALOG.murat?.hand?.[id];
    toc.push(`<a href="#p-${id}" style="color:${col}">${esc(P.lakap)}</a>`);
    return `<section class="card" id="p-${id}" style="--c:${col}">
  <header class="ch"><div class="bigpic">${img(big, P.lakap)}</div><div>
    <h3 style="color:${col}">${esc(P.lakap)}</h3><p class="sub">${esc(P.name)}</p>
    <p class="motto">${esc(P.q)}</p><p>${esc(P.txt)}</p>
    <table class="st">${stats.map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('')}</table>
    <p>${weapons}</p></div></header>
  <h4>Animasyonlar (×3)</h4><div class="row">${anims}</div>
  <h4>Karaktere özel terfi kartları</h4><div class="perks">${perks}</div>
  <h4>Kariyer basamakları</h4><ol class="career">${career}</ol>
  <h4>Sabah yolu: ${esc(ride.arac)} (her mesai başı, örnek iki sabah)</h4><div class="pans">${commute}</div>
  <h4>Prolog (ilk gün, sabah 05:40 → plaza)</h4><div class="pans">${prolog}</div>
  ${evening ? `<h4>Akşam kapanışı</h4><div class="pans">${evening}</div>` : ''}
  ${twists ? `<h4>Akşam twist'leri (karaktere özel)</h4><ul class="lines">${twists}</ul>` : ''}
  ${hand ? `<h4>Murat Bey ona ne der</h4>${lines(hand)}` : ''}
  <h4>Replikler (durum → satırlar)</h4><div class="qs">${quips}</div>
  <h4>Düşmana cevapları</h4><div class="qs">${replies}</div>
</section>`;
  };
  sec.push(`<h2 id="karakterler">Oynanabilir karakterler</h2>${PLAYABLE.map(person).join('')}`);

  // ---------- kilitli personalar ----------
  const locked = ORDER.filter((id) => !(id in PERSONA))
    .map((id) => {
      const R = ROSTER[id as keyof typeof ROSTER];
      if (!R) return '';
      const bust = scaled(
        T.get(rosterBust(scene, id as keyof typeof ROSTER)).getSourceImage() as HTMLCanvasElement,
        4,
      );
      return `<div class="mini">${img(bust, R.lakap)}<div><h3>${esc(R.lakap)}</h3><p class="sub">${esc(R.name)}</p><p class="motto">${esc(R.q)}</p><p>${esc(R.txt)}</p><p class="mut">🔒 ${esc(UNLOCK[id]?.hint ?? '')}</p></div></div>`;
    })
    .join('');
  sec.push(
    `<h2 id="kilitli">Açılacak karakterler (İK onayı bekleyenler)</h2><div class="grid">${locked}</div>`,
  );

  // ---------- NPC ----------
  const murat = frames('sp', ['murat_0'], 6),
    muratWalk = frames('sp', seq('sp', 'murat'), 3);
  const M = DIALOG.murat;
  sec.push(`<h2 id="npc">NPC</h2><section class="card" style="--c:#c98a4a"><header class="ch"><div class="bigpic">${img(murat, 'Murat Bey')}</div><div>
<h3>Murat Bey</h3><p class="sub">Çaycı, mentor, gizli karakter (45)</p><p>"Abim" der, "evladım" demez. Serkan'la sevgi-nefret; kulağa dedikodu fısıldar. Günde 2 kez gelir, iki çay bırakır.</p></div></header>
<h4>Animasyon (×3)</h4><div class="row">${img(muratWalk, 'Murat Bey yürüyüş')}</div>
<h4>Fısıltılar</h4>${lines(M?.whisper)}<h4>Serkan'a</h4>${lines(M?.serkan)}<h4>Serkan'ın cevabı</h4>${lines(M?.serkanReply)}
${MID.murat ? `<h4>Ara sahne</h4><div class="pans">${MID.murat.map((c) => `<figure class="pan">${img(panel('pinar', c, 3), c.meta)}<figcaption><span class="meta">${esc(c.meta)}</span>${esc(ptxt(c.t, 'pinar'))}</figcaption></figure>`).join('')}</div>` : ''}</section>`);

  // ---------- düşmanlar ----------
  const isBoss = (k: string) => k in BOSSC;
  const enemyCard = (k: string) => {
    const E = ED[k],
      key = T.exists(`bug_${k}`) ? `bug_${k}` : 'sp',
      names =
        key === 'sp'
          ? seq('sp', `${E.spr}_walk`).length
            ? seq('sp', `${E.spr}_walk`)
            : seq('sp', E.spr)
          : seq(key, `${k}_walk`);
    return `<div class="mini">${img(frames(key, names.slice(0, 2), 3), k)}<div><h3>${esc(ENAME[k] ?? E.name ?? k)}</h3>
<p class="mut">can ${E.hp} · hız ${E.spd} · temas ${E.dmg} · puan ${E.xp}</p>${BUGTXT.codex[k] ? `<p><i>${esc(BUGTXT.codex[k].tur)}.</i> ${esc(BUGTXT.codex[k].line)}</p>` : ''}${lines(SAY[k])}${LOSE[k] ? `<p class="lose">☠ ${esc(LOSE[k])}</p>` : ''}</div></div>`;
  };
  sec.push(
    `<h2 id="dusmanlar">Düşmanlar</h2><div class="grid">${Object.keys(ED)
      .filter((k) => !isBoss(k) && k !== 'kseg')
      .map(enemyCard)
      .join('')}</div>`,
  );
  const roles = ROLES.map((r) => {
    const looks = r.looks
      .map((l) => img(frames(`zw_${l}`, seq(`zw_${l}`, `${l}_walk`).slice(0, 2), 3), l))
      .join('');
    return `<div class="mini"><div class="looks">${looks}</div><div><h3>${esc(r.id[0].toLocaleUpperCase('tr') + r.id.slice(1))}</h3>${r.hp ? `<p class="mut">can ×${r.hp}${r.spd ? ` · hız ×${r.spd}` : ''}</p>` : ''}${lines(SAY[`z_${r.id}`])}</div></div>`;
  }).join('');
  const generic = GENERIC.map((l) =>
    img(frames(`zw_${l}`, seq(`zw_${l}`, `${l}_walk`).slice(0, 2), 3), l),
  ).join('');
  sec.push(
    `<h3 class="h3s">IT kadrosu (zombileşmiş beyaz yakalılar)</h3><div class="grid">${roles}</div><h3 class="h3s">Rolsüz beyaz yakalılar</h3><div class="row">${generic}</div><p class="mut">Toplam ${LOOKS.length} görünüm.</p>`,
  );

  // ---------- boss'lar ----------
  const bosses = Object.keys(BOSSC)
    .map((k) => {
      const E = ED[k],
        c = BOSSC[k],
        b = bossBust(k),
        bust = b ? scaled(b.canvas, 5) : '',
        spr = frames('sp', seq('sp', E.spr).slice(0, 4), 3),
        react = DIALOG.boss?.[k as keyof typeof DIALOG.boss] as Record<string, string[]> | undefined;
      const mid = (MID[k] ?? [])
        .map(
          (p) =>
            `<figure class="pan">${img(panel('pinar', p, 3), p.meta)}<figcaption><span class="meta">${esc(p.meta)}</span>${esc(ptxt(p.t, 'pinar'))}</figcaption></figure>`,
        )
        .join('');
      return `<section class="card" id="b-${k}" style="--c:${c}"><header class="ch"><div class="bigpic">${img(bust, k)}</div><div>
<h3 style="color:${c}">${esc(E.name ?? k)}</h3><p class="mut">can ${E.hp} · hız ${E.spd} · temas ${E.dmg}</p>
<div class="row">${img(spr, k)}</div>${LOSE[k] ? `<p class="lose">☠ ${esc(LOSE[k])}</p>` : ''}</div></header>
<h4>Sözleri</h4>${lines(SAY[k])}
${
  react
    ? `<h4>Kahramana tepkileri</h4><div class="qs">${Object.entries(react)
        .map(([s, xs]) => `<div class="q"><h5>${esc(s)}</h5>${lines(xs)}</div>`)
        .join('')}</div>`
    : ''
}
${mid ? `<h4>Gelişinden önceki ara sahne</h4><div class="pans">${mid}</div>` : ''}</section>`;
    })
    .join('');
  sec.push(`<h2 id="bosslar">Boss'lar</h2>${bosses}`);

  // ---------- sabah durumları ----------
  const morn = COMMUTE.factors
    .map(
      (f) =>
        `<tr><td>${f.good ? '🟢' : f.id === 'sakin' ? '⚪' : '🔴'}</td><td><b>${esc(f.id)}</b>${f.wx ? ` <span class="tag">${esc(f.wx)}</span>` : ''}</td><td>${esc(f.t)}${f.q ? `<br><i>${esc(f.q)}</i>` : ''}</td><td>${esc(f.eff)}<br><span class="mut">ağırlık ${f.w}${f.rides ? ' · yalnız ' + f.rides.join(', ') : ''}</span></td></tr>`,
    )
    .join('');
  const rides = Object.entries(COMMUTE.ride)
    .map(
      ([p, r]) =>
        `<tr><td></td><td><b>${esc(p)}</b></td><td>${esc(r.arac)} (${esc(r.sc)})</td><td>${esc(r.meta)}</td></tr>`,
    )
    .join('');
  sec.push(`<h2 id="sabah">Sabah yolu ve sabah durumları</h2><p class="mut">Her mesai başı (2. günden itibaren) rastgele biri; o güne etkisi var. {ARAC}/{ICINDE} karakterin ulaşımıyla dolar.</p>
<table class="tb">${morn}</table><h3 class="h3s">Ulaşım</h3><table class="tb">${rides}</table>`);

  // ---------- silahlar, evrimler, pasifler ----------
  const evoOf = (id: string) => EVOS.find((v) => v.w === id);
  const wrow = Object.entries(WD)
    .filter(([, d]) => !d.evo)
    .map(([id, d]) => {
      const v = evoOf(id),
        n = d.dmg.length;
      return `<tr><td class="ic">${d.icon}</td><td><b>${esc(d.name)}</b>${d.only ? ` <span class="tag">yalnız ${esc(PERSONA[d.only as PersonaId]?.lakap ?? d.only)}</span>` : ''}<ol>${d.desc.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></td>
<td>hasar ${d.dmg.join(' / ')}${d.cd ? `<br>bekleme ${d.cd.join(' / ')} sn` : ''}<br><span class="mut">${n} seviye</span></td>
<td>${v ? `+ ${PD[v.p].icon} ${esc(PD[v.p].name)} → <b>${WD[v.to].icon} ${esc(WD[v.to].name)}</b><br><span class="mut">${esc(v.txt)}</span>` : '—'}</td></tr>`;
    })
    .join('');
  const evo = EVOS.map(
    (v) =>
      `<tr><td class="ic">${WD[v.to].icon}</td><td><b>${esc(WD[v.to].name)}</b><br>${esc(WD[v.to].desc[0])}</td><td>${esc(WD[v.w].name)} SV${EVO_LV} + ${esc(PD[v.p].name)}</td></tr>`,
  ).join('');
  const pas = Object.values(PD)
    .map((p) => `<tr><td class="ic">${p.icon}</td><td><b>${esc(p.name)}</b></td><td>${esc(p.desc)}</td></tr>`)
    .join('');
  sec.push(`<h2 id="silahlar">Silahlar ve evrimler</h2><table class="tb"><tr><th></th><th>Silah</th><th>Değerler</th><th>Evrim</th></tr>${wrow}</table>
<h3 class="h3s">Evrimler</h3><table class="tb">${evo}</table><h3 class="h3s">Pasifler</h3><table class="tb">${pas}</table>`);

  const date = new Date().toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short' });
  toc.push(
    '<a href="#kilitli">Açılacaklar</a>',
    '<a href="#npc">NPC</a>',
    '<a href="#dusmanlar">Düşmanlar</a>',
    '<a href="#bosslar">Boss\'lar</a>',
    '<a href="#sabah">Sabah yolu</a>',
    '<a href="#silahlar">Silahlar</a>',
  );
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>OF!İŞ Kataloğu</title><style>${CSS}</style></head><body>
<header class="top"><img class="px cover" src="${cover}" alt="Kapak"><h1>OF!İŞ · Oyun Kataloğu</h1>
<p class="mut">Game bible: oyunun verisinden ve çizim kodundan otomatik üretildi · ${esc(date)} · <code>npm run game:catalog</code></p>
<nav>${toc.join('')}</nav></header><main>${sec.join('\n')}</main></body></html>`;
}

const CSS = `
:root{--bg:#141220;--card:#1e1a2b;--ink:#f5f1ff;--mut:#a79fbd;--paper:#f4f0e6;--y:#ffd84d}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 system-ui,-apple-system,"Segoe UI",Rubik,sans-serif}
main{max-width:1100px;margin:0 auto;padding:0 16px 80px}
.top{text-align:center;padding:24px 16px 8px;position:sticky;top:0;background:linear-gradient(var(--bg) 85%,transparent);z-index:2}
.top .cover{max-width:min(720px,100%);height:auto;display:block;margin:0 auto 8px;border-radius:6px}
h1{margin:4px 0;font:700 28px/1.2 ui-monospace,Menlo,monospace;color:var(--y);letter-spacing:1px}
nav{display:flex;flex-wrap:wrap;gap:6px 14px;justify-content:center;margin-top:8px}nav a{color:var(--ink);text-decoration:none;font-weight:700;font-size:14px}
h2{margin:48px 0 12px;font:700 22px ui-monospace,Menlo,monospace;color:var(--y);border-bottom:2px solid #3a3350;padding-bottom:6px;scroll-margin-top:200px}
.h3s{margin:24px 0 8px;color:var(--mut)}
h3{margin:0;font-size:20px}h4{margin:20px 0 6px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--mut)}h5{margin:0 0 2px;font-size:12px;color:var(--y)}
.px{image-rendering:pixelated;image-rendering:crisp-edges}
.card{background:var(--card);border-left:4px solid var(--c,#555);border-radius:8px;padding:18px;margin:18px 0;scroll-margin-top:200px}
.ch{display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap}.bigpic{background:#0e0c16;border:2px solid var(--c,#555);border-radius:6px;padding:8px;min-width:120px;text-align:center}
.sub{margin:0 0 6px;color:var(--mut)}.motto{font-weight:700;color:var(--y);margin:6px 0}
.st{border-collapse:collapse;margin:8px 0;font-size:13px}.st th{text-align:left;color:var(--mut);font-weight:600;padding:2px 12px 2px 0}.st td{font-weight:700}
.row{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end}figure{margin:0}figcaption{font-size:12px;color:var(--mut)}
.perks{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px}.perk{background:#f2a7ff;color:#1b1724;border-radius:6px;padding:10px}
.perk ol{margin:6px 0 0;padding-left:18px;font-size:13px}.tag{font-size:11px;font-weight:800;background:#0003;padding:1px 6px;border-radius:4px}
.career{display:flex;flex-wrap:wrap;gap:6px;list-style:none;padding:0;margin:0}.career li{background:#2a2438;padding:4px 10px;border-radius:4px}.lv{color:var(--y);font-weight:800;font-size:12px;margin-right:4px}
.pans{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}.pan img{width:100%;height:auto;border-radius:4px;display:block}
.pan figcaption{color:var(--ink);font-size:13px;margin-top:4px}.meta{display:block;font-size:11px;font-weight:800;color:var(--y);letter-spacing:.05em}
blockquote{margin:6px 0 0;padding-left:8px;border-left:3px solid var(--y);font-weight:700;color:#ffd98a}
.qs{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}.q{background:#2a2438;border-radius:6px;padding:8px 10px}
.lines{margin:0;padding-left:18px}.lines li{margin:2px 0}.mut{color:var(--mut)}.lose{color:#ff8a98;font-size:13px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:12px}
.mini{display:flex;gap:12px;background:var(--card);border-radius:8px;padding:12px;align-items:flex-start}.mini>img,.mini .looks{flex:none;max-width:42%;height:auto}.mini .looks img{max-width:100%;height:auto}.row img{max-width:100%;height:auto}
.looks{display:flex;flex-direction:column;gap:6px}
.tb{width:100%;border-collapse:collapse;background:var(--card);border-radius:8px;overflow:hidden;font-size:14px}.tb td,.tb th{padding:8px 10px;border-bottom:1px solid #2f2a40;vertical-align:top;text-align:left}
.tb ol{margin:4px 0 0;padding-left:18px;font-size:13px;color:var(--mut)}.ic{font-size:24px;width:40px}
code{background:#2a2438;padding:1px 6px;border-radius:4px}
@media (max-width:600px){.top{position:static}.ch{flex-direction:column}}
`;
