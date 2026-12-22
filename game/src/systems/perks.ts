import { WD } from '../data';
import { hushed } from './boss-hush';
import { NOTIFY, type Enemy, type GameScene } from '../scenes/GameScene';

/**
 * Karaktere özel terfi ayrıcalıkları (data/perks.json). Her terfide 3 karttan biri o personanın ayrıcalığıdır;
 * kart seviyesi `s.perks[id]` (1..max). Çarpan etkileri `GameScene.recompute`'ta, buradakiler olay/zaman etkileri.
 *
 * - story (Pınar): öldürünce 0,5 sn "story" süresi (en çok 3 sn), bu sürede hız +%20/+%30/+%40.
 * - sinir (Pınar): 8 / 6,5 / 5 sn'de bir 60 px itme dalgası, 12/18/24 hasar.
 * - tazminat (Mahmut): can %25'in altına inince %50 can; seviye kadar kez.
 * - kovacak (Mahmut): 50 px içinde 8+ düşman varken temas hasarı −%20/−%30/−%40.
 * - hotfix (İbrahim): %10/%18/%25 kritik (×2).
 * - fatura (Serkan): her 40 öldürmede +₺1/2/3 ek prim (mesai sonu `RunResult.bonus`; 20'de Serkan'ın primi diğerlerinin 2 katıydı).
 * - okundu (Hale): bildirim düşmanlarına hasar +%30/60/90 · neyse (Hale): can %40 altındayken alınan hasar −%20/30/40.
 * - teras (Hüseyin): 20 sn'de bir 12/18/25 can · rapor (Hüseyin): vuruş %8/14/20 ihtimalle 0,6 sn sersemletir.
 * - kulaklik (Hale) alanı, etiketle (Hüseyin) Gruba Yaz'ın kişi sayısını büyütür (recompute / weapons).
 * - rollback (Erhan): 30/24/18 sn'de bir darbeyi geri alır · barometre (Erhan): boss'a +%15/30/45.
 * - sabir/ders/ustalik (Timur): dururken hasar, dururken devirince can, +hedef · capkin/saatlik/hayran (Nuri).
 * - ekip (Mehmet): +kopya · mesai (Mehmet): hasar +%8/16/24 · gizli (Mehmet): atlatma +%10/20/30, temas −%5/10/15.
 */
const lv = (s: GameScene, id: string) => s.perks[id] ?? 0;
/** evrimlerin temel silahı (Rahatsız Etmeyin → sessiz, Buket → gul) */
const baseOf = (wid: string) => WD[wid]?.base ?? wid;

export function perkStep(s: GameScene, dt: number) {
  const p = s.p;
  if (s.rollT > 0) s.rollT -= dt;
  if (s.invulnT > 0) s.invulnT -= dt;
  if (s.persona === 'erhan') lodosWarn(s);
  if (s.persona === 'nuri') nuriStep(s, dt);
  if (s.storyT > 0) s.storyT = Math.max(0, s.storyT - dt);
  const sn = lv(s, 'sinir');
  if (sn) {
    s.sinirT -= dt;
    if (s.sinirT <= 0) {
      s.sinirT = [8, 6.5, 5][sn - 1];
      const dmg = [12, 18, 24][sn - 1],
        R = 60;
      for (const e of s.en) {
        if (e.dead) continue;
        const dx = e.x - p.x,
          dy = e.y - p.y;
        if (dx * dx + dy * dy < R * R) s.hit(e, dmg, dx, dy, 'sinir', true);
      }
      s.addFx({ k: 'fring', x: p.x, y: p.y, R, T: 0.45 });
    }
  }
  const tr = lv(s, 'teras');
  if (tr) {
    s.terasT -= dt;
    if (s.terasT <= 0) {
      s.terasT = 20;
      p.hp = Math.min(p.maxHp, p.hp + [12, 18, 25][tr - 1]);
      s.floatText(p.x, p.y - 26, 'TERAS MOLASI', '#9fd8b0');
    }
  }
  const tz = lv(s, 'tazminat');
  if (tz && s.tazUsed < tz && p.hp > 0 && p.hp < p.maxHp * 0.25) {
    s.tazUsed++;
    p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.5);
    s.floatText(p.x, p.y - 26, 'TAZMİNAT!', '#ffd84d');
  }
}

/** Ajan Mehmet'in atlatması ve Erhan'ın Rollback'i: bu darbe yok sayılsın mı (boss mermisi, bant). */
export function perkDodge(s: GameScene) {
  if (rollback(s)) return true;
  if (s.persona !== 'mehmet') return false;
  const ch = 0.15 + 0.1 * lv(s, 'gizli');
  if (s.rng.next() < ch) {
    s.floatText(s.p.x, s.p.y - 26, 'ATLATTI', '#c9d1de');
    if (s.anims?.exists('mehmet_dodge')) s.ps?.play('mehmet_dodge', true); // ayakkabısını bağlamak için eğilir
    return true;
  }
  return false;
}
/** Rollback hazırsa darbeyi geri al (0,8 sn bağışıklık). */
function rollback(s: GameScene) {
  if (s.invulnT > 0) return true;
  if (!lv(s, 'rollback') || s.rollT > 0) return false;
  s.rollT = [30, 24, 18][lv(s, 'rollback') - 1];
  s.invulnT = 0.8;
  s.floatText(s.p.x, s.p.y - 26, 'ROLLBACK', '#4fd3ff');
  return true;
}

/** Temas hasarı çarpanı (Beni Kim Kovacak, Neyse, Gizli Toplantı, Rollback). */
export function perkCrowd(s: GameScene) {
  if (rollback(s)) return 0;
  const gz = lv(s, 'gizli') ? 1 - 0.05 * lv(s, 'gizli') : 1;
  const ny = lv(s, 'neyse'),
    low = ny && s.p.hp < s.p.maxHp * 0.4 ? 1 - [0.2, 0.3, 0.4][ny - 1] : 1;
  const k = lv(s, 'kovacak');
  if (!k) return low * gz;
  const p = s.p;
  let n = 0;
  for (const e of s.en)
    if (!e.dead && Math.abs(e.x - p.x) < 50 && Math.abs(e.y - p.y) < 50 && ++n >= 8) break;
  return (n >= 8 ? 1 - [0.2, 0.3, 0.4][k - 1] : 1) * low * gz;
}

/** Vuruş anı: Sessize Al bildirimlere ×2, Okundu Cevap Yok, Rapor Ettim (sersemletme). Hasar çarpanı döner. */
export function perkHit(s: GameScene, e: Enemy, wid: string) {
  let m = 1;
  if (NOTIFY.has(e.type)) {
    if (baseOf(wid) === 'sessiz') m *= 2; // Sessize Al ve evrimi Rahatsız Etmeyin
    const o = lv(s, 'okundu');
    if (o) m *= 1 + 0.3 * o;
  }
  // Sensei Timur: dururken +%40 (Sabır +%15/30/45) · Gül büyüler (0,8 sn sersem)
  if (s.persona === 'timur' && !s.p.moving) m *= 1.4 + 0.15 * lv(s, 'sabir');
  if (baseOf(wid) === 'gul' && !e.boss) e.stun = Math.max(e.stun, WD[wid]?.charm ?? 0.8); // Gül / Buket büyüsü
  // Lodos Erhan boss'lara hazırlıklı (+%20) · Barometre +%15/30/45
  if (e.boss) m *= (s.persona === 'erhan' ? 1.2 : 1) * (1 + 0.15 * lv(s, 'barometre'));
  const r = lv(s, 'rapor');
  if (r && s.rng.next() < [0.08, 0.14, 0.2][r - 1]) e.stun = Math.max(e.stun, 0.6);
  return m;
}

/** Hotfix: bu vuruş kritik mi? */
export function perkCrit(s: GameScene) {
  const h = lv(s, 'hotfix');
  return h > 0 && s.rng.next() < [0.1, 0.18, 0.25][h - 1];
}

/** Öldürme anı: Story Modu süresi, Fatura Kes primi. */
export function perkKill(s: GameScene) {
  const dv = lv(s, 'ders');
  if (dv && !s.p.moving) s.p.hp = Math.min(s.p.maxHp, s.p.hp + dv);
  if (lv(s, 'story')) s.storyT = Math.min(3, s.storyT + 0.5);
  const f = lv(s, 'fatura');
  if (f && s.p.kills % 40 === 0) {
    s.bonusPay += f;
    if (s.p.kills % 120 === 0) s.floatText(s.p.x, s.p.y - 26, `FATURA +₺${s.bonusPay}`, '#5be0a3');
  }
}

/** Lodos Erhan: boss ve olayları 10 gerçek saniye önce sezer (banner). */
function lodosWarn(s: GameScene) {
  const ahead = 10 * s.scale_;
  // T21: boss sahadayken (ve sakin payında) uyarı yok; o olaylar zaten ertelenir, bayat uyarı çıkmasın
  if (hushed(s.hushNow())) return;
  for (const ev of s.timeline.peek(s.t, s.t + ahead)) {
    // yalnız tehlikeli olanlar: boss, kuşatma halkası, reply-all fırtınası, onay zinciri
    if (!ev.title || s.warned.has(ev) || !['boss', 'ring', 'storm', 'onay'].includes(ev.do)) continue;
    s.warned.add(ev);
    s.banner('LODOS FISILDADI', `10 sn sonra: ${ev.title.toLocaleLowerCase('tr')}. Hazırlan.`);
  }
}

/**
 * Don Juan Nuri: yalakalar onun için savaşır (0,5 sn'de bir dibindeki düşmana vurur; Hayran Kitlesi +%50/100/150)
 * ve saatlik fatura keser (her 60 oyun sn'sinde +₺2, Saatlik Ücret +₺1/2/3; mesai sonu prime eklenir).
 * Yalakaların ona dokunmaması GameScene temas hasarında.
 */
function nuriStep(s: GameScene, dt: number) {
  s.nuriT -= dt;
  if (s.nuriT <= 0) {
    s.nuriT = 0.5;
    const dmg = 1.5 * (1 + 0.5 * lv(s, 'hayran'));
    for (const y of s.en) {
      if (y.dead || y.type !== 'yalaka') continue;
      for (const e of s.en) {
        if (e === y || e.dead || e.type === 'yalaka') continue;
        if (Math.abs(e.x - y.x) < 14 && Math.abs(e.y - y.y) < 12) {
          s.hit(e, dmg, e.x - y.x, e.y - y.y, 'yalaka', true);
          break;
        }
      }
    }
  }
  s.billT += dt * s.scale_;
  if (s.billT >= 60) {
    s.billT -= 60;
    s.bonusPay += 2 + lv(s, 'saatlik');
    s.floatText(s.p.x, s.p.y - 26, `SAATLİK +₺${2 + lv(s, 'saatlik')}`, '#ff5d8f');
  }
}
