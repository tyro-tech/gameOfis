/**
 * Saha boss'larının görünümleri: tek kayıt (Cenk 2026-12-22, "Dördü de girsin"; BEDO AI aynı gün). Boss başına iki şey:
 * açılışta doku ve animasyon (`build`, doku `boss_<spr>`; kareler PNG sayfadan, boss-pages.ts) ve sahadaki kare seçimi (`pose`). Yeni boss = `BUILD`'e ve
 * `POSE`'a birer satır; BootScene ve GameScene değişmez.
 *
 * Yalnız çizim: simülasyona, saldırı zamanlamasına ve RNG'ye dokunmaz. Uyarısı süren saldırılar (`live`: kimlik →
 * geçen sn) saldırının kendi sayacından okunur; vuruş karesi böylece uyarının bittiği anda gelir.
 */
import type Phaser from 'phaser';
import type { Enemy } from '../scenes/GameScene';
import { bedoLive, buildBedo, poseBedo } from './bedo-art';
import { BUST_PAGE, loadPage, slicePage } from './boss-pages';
import { buildCeo, ceoLive, CEO_SKINS, poseCeo } from './ceo-art';
import { buildHayro, hayroLive, poseHayro } from './hayro-art';
import { buildIk, ikLive, poseIk } from './ik-art';
import { buildKilit, kilitLive, poseKilit } from './kilitcioglu-art';
import { buildMute, poseMute } from './mute-art';
import { buildSizi, poseSizi } from './sizi-art';

/** Sahnenin bir karelik durumu. */
export interface LookCtx {
  /** oyun saati (sn) */
  now: number;
  bands: { src: string; t: number; hit?: boolean; atk?: string }[];
  /** saldırı şu an işliyor mu (`bosses.ts atkOn`): sayacı yarıda kalan uyarı pozu takılı bırakmasın */
  on: (id: string) => boolean;
  /** boss'un balonu açık */
  talking: boolean;
  /** kahramana uzaklık (dünya px) */
  dist: number;
}
type Armed = Enemy & { atk: NonNullable<Enemy['atk']> };

/** Boot sırası; atlas animasyonlarından SONRA (`kuyruk`, `gm`, `gmk1..3`, `bedo`, `bedoA` aynı adlı eskilerin yerine geçer). */
const BUILD: ((scene: Phaser.Scene) => void)[] = [
  buildMute,
  buildHayro,
  buildIk,
  buildKilit,
  (s) => buildCeo(s, ['gm']),
  buildBedo,
];
export const buildBosses = (scene: Phaser.Scene) => {
  slicePage(scene, BUST_PAGE); // büstler (ui/bossArt.ts bossBustCanvas)
  BUILD.forEach((f) => f(scene));
};
/**
 * Yönetim Kurulu kıyafetleri (`gmk1..3`): Fazla Mesai başlarken arka planda gelir (final saatler sonra). Gelmediyse kurul
 * atlastaki eski karesiyle doğar.
 */
export const buildBoard = (scene: Phaser.Scene) => {
  for (const id of Object.keys(CEO_SKINS))
    if (id !== 'gm') loadPage(scene, `boss_${id}`, () => buildCeo(scene, [id]));
};

/** Sizi Ararız (18:00 finali): Mülakat Günü başlarken arka planda gelir; atlastaki `sizi`nin yerine geçer. */
export const buildFinale = (scene: Phaser.Scene) => loadPage(scene, 'boss_sizi', () => buildSizi(scene));

const POSE: Record<string, (e: Armed, c: LookCtx) => void> = {
  kuyruk: (e, c) => poseHayro(e, hayroLive(e.atk, e.wind ?? 0, c.on('lead')), c.now),
  can: (e, c) => {
    const live = ikLive(e.atk.t, c.bands);
    if (live.lead !== undefined && !c.on('lead')) delete live.lead;
    poseIk(e, live, c.now, c.talking);
  },
  gm: (e, c) => poseCeo(e, ceoLive(e, c.on), c.now, c.talking),
  bedo: (e, c) => {
    const rage = !!e.angry,
      live = bedoLive(e.atk, { rage, lead: c.on('lead') });
    // lazerin saati hattın kendisi; öteki sayaç donduysa (saldırı kapalı) poz da düşer
    for (const id in live) if (id !== 'laser' && !c.on(id)) delete live[id];
    poseBedo(e, live, c.now, rage, c.talking);
  },
  m55: (e, c) => poseKilit(e, kilitLive(e.atk, c.on), c.now, c.talking),
  mute: (e, c) => {
    const live: Record<string, number> = {};
    for (const [id, z] of Object.entries(e.atk.zone)) live[id] = z.t;
    for (const b of c.bands) if (b.src === 'mute' && !b.hit) live[b.atk ?? 'paylas'] = b.t;
    poseMute(e, live, c.now, c.talking);
  },
};
/** Bu tür saldırı pozlu mu (GameScene.render ucuz kapı). */
export const hasLook = (type: string) => POSE[type] !== undefined || type === 'sizi';
/**
 * Sayfası arka planda gelen boss (Sizi Ararız, Yönetim Kurulu) sayfadan önce doğduysa atlastaki eski karesindedir; sayfa
 * gelince aynı karede yeni çizime geçer. Ağ yüzünden gelmediyse istek yinelenir (`loadPage` kendi aralığını tutar).
 */
function lateLook(e: Enemy) {
  const look = /^(sizi|gmk[123])_/.exec(String(e.spr.frame.name))?.[1],
    { scene } = e.spr;
  if (!look) return;
  if (scene.textures.exists(`boss_${look}`)) e.spr.play(look);
  else if (look === 'sizi') buildFinale(scene);
  else buildBoard(scene);
}
/** Sahadaki boss'un karesi. Saldırı durumu olmayan kopya (Herkes Davetli) doğduğu yürüyüşle kalır. */
export function poseBoss(e: Enemy, c: LookCtx) {
  if (!e.spr.texture.key.startsWith('boss_')) lateLook(e);
  // Sizi Ararız'ın saldırısı yok: yürür, yaklaşınca dosyayı uzatır, itilince kayar
  if (e.type === 'sizi')
    return void (e.spr.texture.key === 'boss_sizi' && poseSizi(e.spr, c.dist, e.stun > 0));
  if (e.atk && e.spr.texture.key.startsWith('boss_')) POSE[e.type]?.(e as Armed, c);
}
