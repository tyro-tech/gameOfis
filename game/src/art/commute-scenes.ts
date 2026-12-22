import type { SceneEnv, SceneFn } from './cutscenes.js';
import { ptext, seeded } from './cutscenes.js';

/**
 * Sabah yolu sahneleri (160×90, ara sahne tuvali): karakterin kendi ulaşımı (data/commute.json → ride.sc).
 * art/cutscenes.js'teki sahnelere eklenir (CutScene, katalog). Hava (yağmur/güneş) her sahnenin üstüne
 * CutScene.drawPanel'de bindirilir (weather()).
 */
const px = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};

/** sabah gökyüzü + uzakta plazalar + yol */
function city(g: CanvasRenderingContext2D, t: number, ev = false, road = '#2a2d3e') {
  const sky = g.createLinearGradient(0, 0, 0, 60);
  sky.addColorStop(0, ev ? '#0f0c24' : '#2b2a55');
  sky.addColorStop(1, ev ? '#5a2a4a' : '#ff9a5a');
  g.fillStyle = sky;
  g.fillRect(0, 0, 160, 60);
  const r = seeded(11);
  for (let i = 0; i < 9; i++) {
    const x = ((i * 23 - t * 6) % 200) + 200 - 20,
      h = 18 + r() * 26;
    px(g, (x % 200) - 20, 60 - h, 16, h, '#1d2040');
    for (let k = 0; k < 6; k++)
      if (r() < 0.6) px(g, (x % 200) - 17 + (k % 2) * 6, 62 - h + 4 + k * 4, 2, 1, '#ffd84d');
  }
  px(g, 0, 60, 160, 30, road);
  for (let i = 0; i < 8; i++) px(g, ((i * 24 - t * 50) % 192) + 192 - 16, 74, 10, 1, '#c3c9d2');
}

export function commuteScenes(env: SceneEnv): Record<string, SceneFn> {
  const { FR, personaFr } = env;
  const head = (g: CanvasRenderingContext2D, x: number, y: number, t: number) => {
    // pencereden görünen kahraman: karenin üst yarısı
    const f = personaFr('idle', t, 0.25);
    // v2 karesi 3 px uzun: baş tepesi aynı satırda kalır
    g.drawImage(f, 0, f.oy ? f.oy - 3 : 0, f.width, 20, x - (f.ox ?? 0), y, f.width, 20);
  };
  const crowdHeads = (
    g: CanvasRenderingContext2D,
    x0: number,
    y: number,
    n: number,
    gap: number,
    t: number,
  ) => {
    for (let i = 0; i < n; i++) {
      const fr = FR[i % 3 ? 'zombie' : 'yalaka'].idle,
        f = fr[Math.floor(t * 3 + i) % fr.length].n;
      g.globalAlpha = 0.75;
      g.drawImage(f, 0, 0, f.width, 18, x0 + i * gap, y + (i % 2), f.width, 18);
      g.globalAlpha = 1;
    }
  };
  /** yandan araç gövdesi + pencereler; kahraman `heroAt` numaralı pencerede */
  const vehicle = (
    g: CanvasRenderingContext2D,
    t: number,
    o: {
      x: number;
      w: number;
      h: number;
      body: string;
      dark: string;
      win: number;
      heroAt: number;
      sign?: string;
    },
  ) => {
    const y = 72 - o.h + Math.round(Math.sin(t * 14) * 0.6);
    px(g, o.x + 2, 72, o.w - 4, 3, 'rgba(0,0,0,.35)');
    px(g, o.x, y, o.w, o.h, o.body);
    px(g, o.x, y + o.h - 5, o.w, 5, o.dark);
    const ww = Math.floor((o.w - 8) / o.win);
    for (let i = 0; i < o.win; i++) {
      const wx = o.x + 4 + i * ww;
      px(g, wx, y + 5, ww - 3, 14, '#0f1428');
      if (i === o.heroAt) head(g, wx + Math.floor((ww - 3) / 2) - 20, y + 3, t);
      else crowdHeads(g, wx - 14, y + 3, 1, 0, t + i);
      px(g, wx, y + 5, ww - 3, 1, 'rgba(255,255,255,.25)');
    }
    for (const wx of [o.x + 10, o.x + o.w - 16]) {
      px(g, wx, 72, 7, 4, '#0b0c12');
      px(g, wx + 2, 73, 3, 2, '#5b6577');
    }
    if (o.sign) {
      px(g, o.x + o.w - 34, y - 6, 32, 7, '#0b0c12');
      ptext(g, o.sign, o.x + o.w - 32, y - 5, '#ffb35a');
    }
  };
  return {
    // Pınar: belediye otobüsü, kalabalık; o arka pencerede telefonla
    bus(g, t, o) {
      city(g, t, o.ev);
      vehicle(g, t, {
        x: 14,
        w: 132,
        h: 32,
        body: '#3e78c9',
        dark: '#2a5596',
        win: 6,
        heroAt: 3,
        sign: 'PLAZA',
      });
    },
    // Mahmut: sarı dolmuş, şoför "arkaya ilerleyelim"
    dolmus(g, t, o) {
      city(g, t, o.ev);
      vehicle(g, t, {
        x: 40,
        w: 84,
        h: 28,
        body: '#e6b422',
        dark: '#a97f12',
        win: 4,
        heroAt: 1,
        sign: 'ATAŞEHİR',
      });
    },
    // İbrahim: beyaz şirket servisi, on yıldır aynı koltuk
    servis(g, t, o) {
      city(g, t, o.ev);
      vehicle(g, t, {
        x: 34,
        w: 96,
        h: 30,
        body: '#e9edf3',
        dark: '#9aa6b8',
        win: 4,
        heroAt: 2,
        sign: 'PERSONEL',
      });
    },
    // yöneticiler: kendi arabası, trafik; fren lambaları yanıp söner
    traffic(g, t, o) {
      city(g, t * 0.1, o.ev);
      const blink = Math.floor(t * 3) % 2;
      const car = (x: number, y: number, c: string, hero = false) => {
        px(g, x + 1, y + 10, 30, 2, 'rgba(0,0,0,.35)');
        px(g, x, y + 3, 32, 8, c);
        px(g, x + 6, y - 3, 18, 7, c);
        px(g, x + 8, y - 2, 14, 5, '#0f1428');
        if (hero) head(g, x - 4, y - 8, t);
        px(g, x, y + 5, 2, 2, blink ? '#ff3b3b' : '#7a1d1d');
        px(g, x + 4, y + 10, 5, 3, '#0b0c12');
        px(g, x + 23, y + 10, 5, 3, '#0b0c12');
      };
      const cols = ['#5a5f73', '#8a3a3a', '#2f4f6e', '#6e6a4e', '#3e3e48'];
      for (let i = 0; i < 5; i++) car(4 + i * 36, 52, cols[i]);
      for (let i = 0; i < 5; i++) car(-12 + i * 36, 64, cols[(i + 2) % 5], i === 2);
    },
  };
}

/** Hava bindirmesi: yağmur çizgileri / sıcak güneş ışığı (sahne çiziminden sonra). */
export function weather(g: CanvasRenderingContext2D, t: number, wx?: string) {
  if (wx === 'rain') {
    g.fillStyle = 'rgba(20,30,60,.25)';
    g.fillRect(0, 0, 160, 90);
    for (let i = 0; i < 60; i++) {
      const x = (i * 37 + t * 40) % 160,
        y = (i * 23 + t * 160) % 90;
      px(g, x, y, 1, 4, 'rgba(170,190,255,.55)');
    }
  } else if (wx === 'sun') {
    const sun = g.createRadialGradient(140, 8, 2, 140, 8, 90);
    sun.addColorStop(0, 'rgba(255,220,120,.45)');
    sun.addColorStop(1, 'rgba(255,220,120,0)');
    g.fillStyle = sun;
    g.fillRect(0, 0, 160, 90);
  }
}
