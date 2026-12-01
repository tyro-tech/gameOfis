import type Phaser from 'phaser';
import { FRAME_H, FRAME_W, lookFrames, toCanvas, type Look } from './zombies';

/**
 * IT kadrosu (docs/design/content-plan-v3.md §3): zombileşmiş beyaz yakalılar. Her rolün iki farklı kişisi var
 * (beden, kıyafet, saç, yüz, eldeki eşya; art/zombies.ts), ayrıca rolsüz beyaz yakalılar. Açılışta çizilir →
 * doku `zw_<görünüm>`, kareler `<görünüm>_walk_<i>` / `<görünüm>_death_<i>`, animasyonlar `<görünüm>_walk|death`.
 * Pixel artist aynı adlarla atlas verirse üretim atlanır.
 */
export interface Role {
  id: string;
  /** doğma ağırlığı (0 = yalnızca özel kuralla) */
  w: number;
  hp?: number;
  spd?: number;
  sc?: number;
  xp?: number;
  dmg?: number;
  looks: string[];
}
export const ROSTER: Role[] = [
  { id: 'stajyer', w: 3, hp: 0.8, spd: 1.15, looks: ['stajyer_a', 'stajyer_b'] },
  { id: 'yazilimci', w: 3, looks: ['yazilimci_a', 'yazilimci_b'] },
  { id: 'analist', w: 2, looks: ['analist_a', 'analist_b'] },
  { id: 'support', w: 2, looks: ['support_a', 'support_b'] },
  { id: 'mudur', w: 2, looks: ['mudur_a', 'mudur_b'] },
  // nadir, iri, dayanıklı: öğleden sonra %3 (GameScene.pickRole)
  { id: 'direktor', w: 0, hp: 5, spd: 0.8, sc: 1.25, xp: 6, dmg: 1.5, looks: ['direktor'] },
];
export const ROLE = Object.fromEntries(ROSTER.map((r) => [r.id, r])) as Record<string, Role>;
/** rolsüz beyaz yakalılar (klasik gri zombi atlas'ta, bunlar ona eklenir) */
export const GENERIC = ['muhasebe', 'satis', 'ik', 'idari', 'pazarlama'];

export const LOOKS: Look[] = [
  // stajyer: genç, yaka kartı ters takılı (sarı), telefon/kahve
  {
    id: 'stajyer_a',
    body: 'slim',
    top: 'polo',
    col: ['#9fc4e8', '#7aa2c8'],
    leg: ['#86a9cf', '#6688ad'],
    hair: 'curly',
    hairC: '#3b2616',
    hold: 'phone',
    badge: '#ffd84d',
  },
  {
    id: 'stajyer_b',
    skin: 'teal',
    body: 'slim',
    top: 'blouse',
    col: ['#f2a7c0', '#d982a0'],
    leg: ['#86a9cf', '#6688ad'],
    hair: 'pony',
    hairC: '#6e4a2c',
    hold: 'cup',
    badge: '#ffd84d',
  },
  // yazılımcı: kapüşon, kulaklık, laptop; sakallı gözlüklü
  {
    id: 'yazilimci_a',
    top: 'hoodie',
    col: ['#4a5263', '#363c4a'],
    leg: ['#2c3039', '#22252c'],
    hair: 'short',
    hairC: '#1d1a22',
    hold: 'laptop',
    headset: true,
  },
  {
    id: 'yazilimci_b',
    skin: 'gray',
    top: 'hoodie',
    col: ['#2f6b4a', '#225036'],
    leg: ['#3a3f4a', '#2c3039'],
    hair: 'short',
    hairC: '#3b2616',
    hold: 'cup',
    glasses: true,
    beard: true,
  },
  // analist: blazer + küt saç + dosya; yelek + gözlük + dosya
  {
    id: 'analist_a',
    top: 'suit',
    col: ['#b9a27a', '#94805c'],
    shirt: '#f6f2ea',
    bottom: 'skirt',
    leg: ['#5a4a38', '#463a2c'],
    hair: 'bob',
    hairC: '#1d1a22',
    hold: 'folder',
    glasses: true,
  },
  {
    id: 'analist_b',
    skin: 'gray',
    top: 'vest',
    col: ['#5a4a6e', '#463a58'],
    shirt: '#e9eef7',
    tie: '#2f8f83',
    hair: 'side',
    hairC: '#3b2616',
    hold: 'folder',
    glasses: true,
  },
  // support: turuncu polo, kulaklık-mikrofon
  {
    id: 'support_a',
    top: 'polo',
    col: ['#d9822b', '#b0651c'],
    hair: 'short',
    hairC: '#2a241f',
    hold: 'phone',
    headset: true,
  },
  {
    id: 'support_b',
    skin: 'teal',
    top: 'polo',
    col: ['#d9822b', '#b0651c'],
    bottom: 'skirt',
    leg: ['#3a3f4a', '#2c3039'],
    hair: 'bun',
    hairC: '#6e4a2c',
    hold: 'cup',
    headset: true,
  },
  // müdür: göbekli, lacivert takım, kel + bıyık; lacivert blazer + etek + uzun saç
  {
    id: 'mudur_a',
    body: 'wide',
    top: 'suit',
    col: ['#2c3e6b', '#223055'],
    tie: '#a3302f',
    leg: ['#223055', '#1a2442'],
    hair: 'bald',
    hairC: '#3d342d',
    hold: 'phone',
    must: true,
  },
  {
    id: 'mudur_b',
    skin: 'gray',
    top: 'suit',
    col: ['#2c3e6b', '#223055'],
    shirt: '#f6f2ea',
    bottom: 'skirt',
    leg: ['#223055', '#1a2442'],
    hair: 'long',
    hairC: '#1d1a22',
    hold: 'cup',
  },
  // direktör: siyah takım, altın kravat, kır saç
  {
    id: 'direktor',
    top: 'suit',
    col: ['#1b1b22', '#101016'],
    tie: '#e6b422',
    leg: ['#16161c', '#0e0e12'],
    hair: 'side',
    hairC: '#c9c9cf',
    hold: 'phone',
    badge: '#e6b422',
  },
  // rolsüz: muhasebe (hırka, gözlük, dosya), satış (açık mavi gömlek+kravat, yana taralı), İK (bluz, topuz), idari (yelek, bıyık)
  {
    id: 'muhasebe',
    top: 'cardigan',
    col: ['#8a5a3a', '#6b4328'],
    shirt: '#e9e4d6',
    bottom: 'skirt',
    leg: ['#4a4052', '#3a3240'],
    hair: 'bob',
    hairC: '#8b8b93',
    hold: 'folder',
    glasses: true,
  },
  {
    id: 'satis',
    top: 'suit',
    col: ['#a9c6e8', '#86a6cc'],
    shirt: '#ffffff',
    tie: '#ff5d8f',
    hair: 'side',
    hairC: '#2a1a12',
    hold: 'phone',
  },
  {
    id: 'ik',
    skin: 'teal',
    top: 'blouse',
    col: ['#7a52c8', '#5b3f9a'],
    bottom: 'skirt',
    leg: ['#2a2346', '#1f1a36'],
    hair: 'bun',
    hairC: '#3a2416',
    hold: 'folder',
  },
  // pazarlama: dipleri koyu boyalı sarı uzun saç, başta güneş gözlüğü, telefon
  {
    id: 'pazarlama',
    skin: 'teal',
    body: 'slim',
    top: 'blouse',
    col: ['#e9e4d6', '#c9c3b2'],
    bottom: 'skirt',
    leg: ['#d63a52', '#a82a3f'],
    hair: 'long',
    hairC: '#e8c25a',
    hairRoot: '#4a3020',
    shades: true,
    hold: 'phone',
  },
  {
    id: 'idari',
    skin: 'gray',
    body: 'wide',
    top: 'vest',
    col: ['#6b5a3a', '#54462c'],
    shirt: '#e9e4d6',
    tie: '#3a3f52',
    hair: 'short',
    hairC: '#5a5560',
    hold: 'cup',
    must: true,
  },
];

/** BootScene.create: tüm görünümleri doku + animasyon olarak kur. */
export function buildRoster(scene: Phaser.Scene) {
  const tex = scene.textures;
  for (const L of LOOKS) {
    const key = `zw_${L.id}`;
    if (tex.exists(key) || tex.get('sp').has(`${L.id}_walk_0`)) continue;
    const { walk, death } = lookFrames(L);
    const t = tex.addCanvas(key, toCanvas([...walk, ...death]))!;
    walk.forEach((_, i) => t.add(`${L.id}_walk_${i}`, 0, i * FRAME_W, 0, FRAME_W, FRAME_H));
    death.forEach((_, i) => t.add(`${L.id}_death_${i}`, 0, (walk.length + i) * FRAME_W, 0, FRAME_W, FRAME_H));
    scene.anims.create({
      key: `${L.id}_walk`,
      frames: walk.map((_, i) => ({ key, frame: `${L.id}_walk_${i}` })),
      frameRate: 10,
      repeat: -1,
    });
    scene.anims.create({
      key: `${L.id}_death`,
      frames: death.map((_, i) => ({ key, frame: `${L.id}_death_${i}` })),
      frameRate: 12,
      repeat: 0,
    });
  }
}
