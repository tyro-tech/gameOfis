import Phaser from 'phaser';
import { ED, PD, PERSONA, SAY, T_END, WD, DAYRULE, pick, xpNeed, type PersonaId } from '../data';
import { Save } from '../systems/save';
import { pickType } from '../systems/spawner';
import { WEAPONS, IMPLEMENTED } from '../systems/weapons';

/**
 * Çekirdek döngü: hareket, düşman takibi, otomatik silahlar, XP, terfi kartları, mesai saati.
 * Mantık prototipteki v2-game.js'in birebir TS karşılığıdır; render Phaser sprite'larıyla yapılır.
 * Fizik motoru kullanılmaz: yüzlerce düşman için basit grid + itme daha hızlı ve öngörülebilir.
 */
export interface Enemy {
  type: string;
  x: number;
  y: number;
  hp: number;
  maxhp: number;
  spd: number;
  dmg: number;
  r: number;
  xp: number;
  boss: boolean;
  kbx: number;
  kby: number;
  stun: number;
  slow: number;
  flash: number;
  dead?: boolean;
  spr: Phaser.GameObjects.Sprite;
  ph: number;
}
export interface Player {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  spd: number;
  magnet: number;
  level: number;
  xp: number;
  xpNext: number;
  kills: number;
  regen: number;
  dmgMul: number;
  cdMul: number;
  areaMul: number;
  dtk: number;
  face: number;
  moving: boolean;
  hurt: number;
  revive: number;
}

export class GameScene extends Phaser.Scene {
  persona: PersonaId = 'pinar';
  t = 0;
  rt = 0;
  scale_ = 1;
  over = false;
  choosing = false;
  pendingLv = 0;
  p!: Player;
  ps!: Phaser.GameObjects.Sprite;
  en: Enemy[] = [];
  gems: { x: number; y: number; v: number; mag?: boolean; sp?: number; o: Phaser.GameObjects.Rectangle }[] =
    [];
  w: Record<string, number> = {};
  pas: Record<string, number> = {};
  wt: Record<string, number> = {};
  grid = new Map<number, Enemy[]>();
  spawnT = 0.6;
  rule = 'pzt';
  joy: { ox: number; oy: number; x: number; y: number } | null = null;
  keys!: Record<string, Phaser.Input.Keyboard.Key>;
  fxLayer!: Phaser.GameObjects.Graphics;
  bubbles: { e: Enemy | 'p'; t: number; txt: Phaser.GameObjects.Text }[] = [];
  bubbleT = 3;

  constructor() {
    super('Game');
  }
  init(d: { persona?: PersonaId }) {
    this.persona = d.persona ?? 'pinar';
  }

  create() {
    const P = PERSONA[this.persona];
    Object.assign(this, {
      t: 0,
      rt: 0,
      over: false,
      choosing: false,
      pendingLv: 0,
      en: [],
      gems: [],
      w: { [P.start]: 1 },
      pas: {},
      wt: {},
      spawnT: 0.6,
      bubbles: [],
      rule: DAYRULE[Save.dayIdx()].id,
    });
    this.p = {
      x: 0,
      y: 0,
      hp: P.hp,
      maxHp: P.hp,
      spd: P.spd,
      magnet: 26,
      level: 1,
      xp: 0,
      xpNext: xpNeed(1),
      kills: 0,
      regen: 0,
      dmgMul: 1,
      cdMul: 1,
      areaMul: 1,
      dtk: P.dmgTaken,
      face: 1,
      moving: false,
      hurt: 0,
      revive: (P.revive || 0) + Save.up('rapor'),
    };
    this.recompute();
    this.p.hp = this.p.maxHp;
    this.cameras.main.setBackgroundColor(0x29233a);
    this.drawFloor();
    this.fxLayer = this.add.graphics().setDepth(1e6);
    this.ps = this.add.sprite(0, 0, 'sp', `${P.spr}_idle_0`).play(`${P.spr}_idle`);
    this.cameras.main.startFollow(this.ps, true, 1, 1);
    this.fitZoom();
    this.scale.on('resize', () => this.fitZoom());
    this.input.on('pointerdown', (e: Phaser.Input.Pointer) => {
      if (!this.choosing) this.joy = { ox: e.x, oy: e.y, x: e.x, y: e.y };
    });
    this.input.on('pointermove', (e: Phaser.Input.Pointer) => {
      if (this.joy) {
        this.joy.x = e.x;
        this.joy.y = e.y;
      }
    });
    this.input.on('pointerup', () => {
      this.joy = null;
    });
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT') as Record<
      string,
      Phaser.Input.Keyboard.Key
    >;
    this.scene.launch('UI', { game: this });
  }

  /** Prototipteki gibi tam sayı ölçek: ekran yüksekliği ≈ 370 piksel-dünya birimi. */
  fitZoom() {
    const k = Math.max(
      2,
      Math.round((this.scale.height * (window.devicePixelRatio || 1)) / 370) / (window.devicePixelRatio || 1),
    );
    this.cameras.main.setZoom(k);
  }

  drawFloor() {
    // Sonsuz karo zemin: kamerayla birlikte kaydırılan TileSprite
    const g = this.make.graphics({}, false);
    g.fillStyle(0x29233a)
      .fillRect(0, 0, 32, 32)
      .fillStyle(0x2d2738)
      .fillRect(16, 0, 16, 16)
      .fillRect(0, 16, 16, 16);
    g.generateTexture('floor', 32, 32);
    g.destroy();
    const ts = this.add.tileSprite(0, 0, 2048, 2048, 'floor').setDepth(-1e6);
    this.events.on('postupdate', () => {
      const c = this.cameras.main;
      ts.setPosition(c.midPoint.x, c.midPoint.y);
      ts.tilePositionX = c.midPoint.x;
      ts.tilePositionY = c.midPoint.y;
    });
  }

  recompute() {
    const p = this.p,
      L = (id: string) => this.pas[id] || 0,
      P = PERSONA[this.persona];
    p.cdMul = Math.pow(0.92, L('espresso'));
    p.spd = P.spd * (1 + 0.1 * L('ayakkabi')) * (1 + 0.05 * Save.up('yol'));
    p.regen = 0.3 * L('tepsi') + 0.1 * Save.up('yemek');
    p.magnet = 26 * (1 + 0.35 * L('linkedin')) * (1 + 0.12 * Save.up('premium'));
    p.areaMul = 1 + 0.12 * L('monitor');
    p.dmgMul = (1 + 0.12 * L('terfi')) * (1 + 0.06 * Save.up('prim'));
    p.dtk = P.dmgTaken * (1 - 0.04 * Save.up('kidem'));
    const old = p.maxHp;
    p.maxHp = P.hp + 10 * Save.up('sigorta');
    if (p.maxHp > old) p.hp += p.maxHp - old;
  }

  // ---------- spawn ----------
  viewR() {
    const c = this.cameras.main;
    return Math.hypot(c.width / c.zoom, c.height / c.zoom) / 2 + 24;
  }
  spawn(type: string, x: number, y: number): Enemy {
    const d = ED[type],
      hm = d.boss ? 1 : 1 + this.t / 220;
    const spr = this.add.sprite(
      x,
      y,
      'sp',
      this.textures.get('sp').has(`${d.spr}_walk_0`) ? `${d.spr}_walk_0` : `${d.spr}_0`,
    );
    const anim = this.anims.exists(`${d.spr}_walk`)
      ? `${d.spr}_walk`
      : this.anims.exists(d.spr)
        ? d.spr
        : null;
    if (anim) spr.play({ key: anim, startFrame: Math.floor(Math.random() * 4) });
    spr.setScale(d.sc || 1);
    const e: Enemy = {
      type,
      x,
      y,
      hp: d.hp * hm,
      maxhp: d.hp * hm,
      spd: d.spd * (1.02 + Math.random() * 0.22),
      dmg: d.dmg,
      r: d.r,
      xp: d.xp,
      boss: !!d.boss,
      kbx: 0,
      kby: 0,
      stun: 0,
      slow: 0,
      flash: 0,
      spr,
      ph: Math.random() * 6.28,
    };
    this.en.push(e);
    return e;
  }
  spawnRing(type: string) {
    const R = this.viewR(),
      a = Math.random() * Math.PI * 2;
    return this.spawn(type, this.p.x + Math.cos(a) * R, this.p.y + Math.sin(a) * R);
  }

  // ---------- combat helpers (silahlar bunları kullanır) ----------
  buildGrid() {
    this.grid.clear();
    for (const e of this.en) {
      if (e.dead) continue;
      const k = (Math.floor(e.x / 32) + 1000) * 4096 + Math.floor(e.y / 32) + 1000;
      let a = this.grid.get(k);
      if (!a) {
        a = [];
        this.grid.set(k, a);
      }
      a.push(e);
    }
  }
  query(x: number, y: number, r: number, fn: (e: Enemy) => void) {
    const x0 = Math.floor((x - r) / 32),
      x1 = Math.floor((x + r) / 32),
      y0 = Math.floor((y - r) / 32),
      y1 = Math.floor((y + r) / 32);
    for (let i = x0; i <= x1; i++)
      for (let j = y0; j <= y1; j++) {
        const a = this.grid.get((i + 1000) * 4096 + j + 1000);
        if (!a) continue;
        for (const e of a) {
          if (e.dead) continue;
          const dx = e.x - x,
            dy = e.y - y,
            rr = r + e.r;
          if (dx * dx + dy * dy < rr * rr) fn(e);
        }
      }
  }
  nearest(x: number, y: number, n: number, maxD: number) {
    return this.en
      .filter((e) => !e.dead && (e.x - x) ** 2 + (e.y - y) ** 2 < maxD * maxD)
      .sort((a, b) => (a.x - x) ** 2 + (a.y - y) ** 2 - ((b.x - x) ** 2 + (b.y - y) ** 2))
      .slice(0, n);
  }
  hit(e: Enemy, dmg: number, kx: number, ky: number) {
    if (e.dead) return;
    const d = dmg * this.p.dmgMul * (0.9 + Math.random() * 0.2);
    e.hp -= d;
    e.flash = 0.08;
    if (!e.boss && (kx || ky)) {
      const L = Math.hypot(kx, ky) || 1;
      e.kbx += (kx / L) * 60;
      e.kby += (ky / L) * 60;
    }
    const tx = this.add
      .text(e.x, e.y - 20, String(Math.round(d)), {
        fontFamily: '"Pixelify Sans"',
        fontSize: '8px',
        color: '#fff',
        stroke: '#121019',
        strokeThickness: 2,
        resolution: 4,
      })
      .setOrigin(0.5)
      .setDepth(1e6);
    this.tweens.add({ targets: tx, y: e.y - 32, alpha: 0, duration: 600, onComplete: () => tx.destroy() });
    if (e.hp <= 0) this.kill(e);
  }
  kill(e: Enemy) {
    if (e.dead) return;
    e.dead = true;
    this.p.kills++;
    const v = Math.max(1, Math.round(e.xp * (1 + this.t / 900)));
    const o = this.add
      .rectangle(e.x, e.y - 4, 3, 5, v >= 10 ? 0xffb020 : v >= 3 ? 0x5be0a3 : 0x5aa9ff)
      .setDepth(-1000);
    this.gems.push({ x: e.x, y: e.y - 4, v, o });
    const death = `${ED[e.type].spr}_death`;
    if (this.anims.exists(death)) {
      e.spr.play(death);
      e.spr.once('animationcomplete', () =>
        this.tweens.add({ targets: e.spr, alpha: 0, duration: 400, onComplete: () => e.spr.destroy() }),
      );
    } else e.spr.destroy();
  }
  damagePlayer(d: number) {
    this.p.hp -= d * this.p.dtk;
    this.p.hurt = 0.15;
  }

  // ---------- frame ----------
  update(_: number, ms: number) {
    if (this.over || this.choosing) return;
    const dt = Math.min(0.05, ms / 1000),
      p = this.p;
    this.rt += dt;
    this.t += dt * this.scale_;
    if (this.t >= T_END) return this.end(true);
    // spawn
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      const n = 1 + Math.floor(this.t / 130);
      for (let i = 0; i < n && this.en.length < 220; i++) this.spawnRing(pickType(this.t, this.rule));
      this.spawnT = Math.max(0.16, 1 - this.t * 0.001);
    }
    // input
    let ix = 0,
      iy = 0;
    if (this.joy) {
      const dx = this.joy.x - this.joy.ox,
        dy = this.joy.y - this.joy.oy,
        L = Math.hypot(dx, dy);
      if (L > 6) {
        const m = Math.min(1, L / 44);
        ix = (dx / L) * m;
        iy = (dy / L) * m;
      }
    }
    const K = this.keys,
      kx = (K.D.isDown || K.RIGHT.isDown ? 1 : 0) - (K.A.isDown || K.LEFT.isDown ? 1 : 0),
      ky = (K.S.isDown || K.DOWN.isDown ? 1 : 0) - (K.W.isDown || K.UP.isDown ? 1 : 0);
    if (kx || ky) {
      const L = Math.hypot(kx, ky);
      ix = kx / L;
      iy = ky / L;
    }
    p.moving = Math.hypot(ix, iy) > 0.05;
    if (p.moving) {
      p.x += ix * p.spd * dt;
      p.y += iy * p.spd * dt;
      if (Math.abs(ix) > 0.1) p.face = ix < 0 ? -1 : 1;
    }
    p.hp = Math.min(p.maxHp, p.hp + p.regen * dt);
    this.buildGrid();
    // weapons
    for (const id in this.w) {
      const W = WEAPONS[(WD[id].base as string) || id];
      if (W) {
        this.wt[id] = (this.wt[id] || 0) - dt;
        W(this, id, Math.min(this.w[id], WD[id].dmg.length) - 1, dt);
      }
    }
    // enemies
    let touch = 0;
    for (const e of this.en) {
      if (e.dead) continue;
      if (e.flash > 0) e.flash -= dt;
      if (e.stun > 0) {
        e.stun -= dt;
        continue;
      }
      let dx = p.x - e.x,
        dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      dx /= d;
      dy /= d;
      const sp = e.spd * (e.slow > 0 ? 0.55 : 1);
      if (e.slow > 0) e.slow -= dt;
      e.x += (dx * sp + e.kbx) * dt;
      e.y += (dy * sp + e.kby) * dt;
      const dec = Math.min(1, dt * 9);
      e.kbx -= e.kbx * dec;
      e.kby -= e.kby * dec;
      if (!e.boss && d > this.viewR() * 1.5) {
        const a = Math.random() * 6.28,
          R = this.viewR();
        e.x = p.x + Math.cos(a) * R;
        e.y = p.y + Math.sin(a) * R;
      }
      if (Math.hypot(p.x - e.x, (p.y - e.y) * 1.4) < e.r + 6) touch += e.dmg;
      e.spr
        .setPosition(Math.round(e.x), Math.round(e.y))
        .setFlipX(dx < 0)
        .setDepth(e.y);
      if (e.flash > 0) e.spr.setTintFill(0xffffff);
      else e.spr.clearTint();
    }
    // separation
    for (const a of this.grid.values())
      for (let i = 0; i < a.length; i++)
        for (let j = i + 1; j < a.length; j++) {
          const e = a[i],
            o = a[j];
          let dx = o.x - e.x,
            dy = o.y - e.y;
          const q = (e.r + o.r) * 0.8,
            d2 = dx * dx + dy * dy;
          if (d2 < q * q && d2 > 0.01) {
            const d = Math.sqrt(d2),
              pu = (q - d) * 0.5;
            dx /= d;
            dy /= d;
            e.x -= dx * pu;
            e.y -= dy * pu;
            o.x += dx * pu;
            o.y += dy * pu;
          }
        }
    this.en = this.en.filter((e) => !e.dead);
    if (touch > 0) {
      p.hp -= touch * dt * p.dtk;
      p.hurt = 0.12;
    }
    // gems
    for (const g of this.gems) {
      const dx = p.x - g.x,
        dy = p.y - 8 - g.y,
        d = Math.hypot(dx, dy) || 1;
      if (g.mag || d < p.magnet) {
        g.mag = true;
        g.sp = (g.sp || 60) + 400 * dt;
        const st = Math.min(g.sp * dt, d);
        g.x += (dx / d) * st;
        g.y += (dy / d) * st;
        g.o.setPosition(g.x, g.y);
      }
      if (d < 7) {
        p.xp += g.v * PERSONA[this.persona].xpMul;
        g.o.destroy();
        g.v = -1;
      }
    }
    this.gems = this.gems.filter((g) => g.v !== -1);
    // player sprite
    if (p.hurt > 0) p.hurt -= dt;
    const P = PERSONA[this.persona];
    const want = `${P.spr}_${p.moving ? 'walk' : 'idle'}`;
    if (
      this.ps.anims.currentAnim?.key !== want &&
      !(this.ps.anims.currentAnim?.key.endsWith('attack') && this.ps.anims.isPlaying)
    )
      this.ps.play(want, true);
    this.ps
      .setPosition(Math.round(p.x), Math.round(p.y))
      .setFlipX(p.face < 0)
      .setDepth(p.y)
      .setAlpha(p.hurt > 0 && Math.floor(this.rt * 30) % 2 === 0 ? 0.5 : 1);
    this.drawFx();
    this.chatter(dt);
    // death / level
    if (p.hp <= 0) {
      if (p.revive > 0) {
        p.revive--;
        p.hp = p.maxHp * 0.6;
      } else return this.end(false);
    }
    while (p.xp >= p.xpNext) {
      p.xp -= p.xpNext;
      p.level++;
      p.xpNext = xpNeed(p.level);
      this.pendingLv++;
    }
    if (this.pendingLv > 0 && !this.choosing) this.openLevelUp();
  }

  /** Konuşma balonları (SAY tablosu). */
  chatter(dt: number) {
    this.bubbleT -= dt;
    const cam = this.cameras.main.worldView;
    if (this.bubbleT <= 0) {
      this.bubbleT = 1.8 + Math.random() * 1.4;
      const vis = this.en.filter((e) => !e.boss && cam.contains(e.x, e.y));
      if (vis.length && this.bubbles.length < 3) {
        const e = pick(vis),
          L = SAY[e.type];
        if (L) {
          const txt = this.add
            .text(e.x, e.y - 36, pick(L), {
              fontFamily: 'Rubik',
              fontSize: '6px',
              color: '#1b1724',
              backgroundColor: '#f7f4ea',
              padding: { x: 3, y: 2 },
              resolution: 4,
            })
            .setOrigin(0.5, 1)
            .setDepth(2e6);
          this.bubbles.push({ e, t: 2.6, txt });
        }
      }
    }
    for (const b of this.bubbles) {
      b.t -= dt;
      if (b.e !== 'p') b.txt.setPosition(b.e.x, b.e.y - 36);
      if (b.t <= 0 || (b.e !== 'p' && b.e.dead)) {
        b.txt.destroy();
        b.t = -1;
      }
    }
    this.bubbles = this.bubbles.filter((b) => b.t > 0);
  }

  /** Silah efektleri tek bir Graphics katmanına çizilir (yay, halka, damga). */
  fx: { k: string; x: number; y: number; R: number; t: number; T: number; dir?: number }[] = [];
  drawFx() {
    const g = this.fxLayer;
    g.clear();
    for (const f of this.fx) f.t += this.game.loop.delta / 1000;
    this.fx = this.fx.filter((f) => f.t < f.T);
    for (const f of this.fx) {
      const a = 1 - f.t / f.T;
      if (f.k === 'arc') {
        g.lineStyle(2, 0xffffff, a);
        g.beginPath();
        g.arc(f.x, f.y, f.R * 0.8, f.dir! > 0 ? -1.2 : Math.PI - 1, f.dir! > 0 ? 1 : Math.PI + 1.2);
        g.strokePath();
      } else if (f.k === 'ring') {
        g.lineStyle(1, 0xdff4ff, a);
        g.strokeEllipse(f.x, f.y, f.R * 2 * (0.3 + f.t / f.T), f.R * 1.4 * (0.3 + f.t / f.T));
      } else if (f.k === 'stamp') {
        g.lineStyle(2, 0xd63a52, a);
        g.strokeRect(f.x - f.R, f.y - f.R * 0.7, f.R * 2, f.R * 1.4);
      } else if (f.k === 'aura') {
        g.fillStyle(0xc0392b, 0.12);
        g.fillEllipse(f.x, f.y, f.R * 2, f.R * 1.6);
      }
    }
  }

  // ---------- level up ----------
  rollOptions() {
    const out: { kind: string; id?: string; lv?: number; amt?: number }[] = [];
    const pool: { kind: string; id: string; lv: number; wg: number }[] = [];
    const wc = Object.keys(this.w).length;
    for (const id in WD) {
      if (WD[id].evo || !IMPLEMENTED.has(id)) continue;
      const lv = this.w[id] || 0;
      if (lv < 5 && (lv || wc < 6)) pool.push({ kind: 'w', id, lv, wg: lv ? 2.2 : 1 });
    }
    for (const id in PD) {
      const lv = this.pas[id] || 0;
      if (lv < 5) pool.push({ kind: 'p', id, lv, wg: lv ? 1.6 : 1 });
    }
    while (out.length < 3 && pool.length) {
      let r = Math.random() * pool.reduce((a, b) => a + b.wg, 0),
        k = 0;
      for (; k < pool.length - 1; k++) {
        r -= pool[k].wg;
        if (r <= 0) break;
      }
      out.push(pool.splice(k, 1)[0]);
    }
    while (out.length < 3) out.push({ kind: 'heal', amt: 40 });
    return out;
  }
  openLevelUp() {
    this.choosing = true;
    this.joy = null;
    this.events.emit('levelup', this.rollOptions());
  }
  choose(o: { kind: string; id?: string; amt?: number }) {
    if (o.kind === 'w') this.w[o.id!] = (this.w[o.id!] || 0) + 1;
    else if (o.kind === 'p') {
      this.pas[o.id!] = (this.pas[o.id!] || 0) + 1;
      this.recompute();
    } else this.p.hp = Math.min(this.p.maxHp, this.p.hp + (o.amt || 40));
    this.pendingLv--;
    this.choosing = false;
  }

  end(win: boolean) {
    if (this.over) return;
    this.over = true;
    const p = this.p;
    const total = Math.round(p.kills / 24 + p.level * 1.5 + (this.t / T_END) * 45 + (win ? 45 : 0));
    const S = Save.data;
    S.gold += total;
    S.earned += total;
    S.runs++;
    S.kills += p.kills;
    if (win) {
      S.wins++;
      S.day++;
    } else S.fesih++;
    Save.write();
    this.events.emit('over', { win, total });
  }
}
