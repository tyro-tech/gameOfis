// T32 Survivor 09:00 açılış müziği önizlemesi: oyundaki sentez kodunun aynısı (`src/systems/opening-bell-synth.ts`)
// headless Chromium'da (--mute-audio, hoparlöre hiçbir şey gitmez) OfflineAudioContext ile WAV'a basılır. Rastgelelik
// tohumlu (aynı çıktı). Sayısal doğrulama: süre, tepe (dBFS, kırpılma yok, ≤ -1 dBFS), vuruş zamanları ve vuruşlar
// arası sessizlik (tepeye göre dB), riff girişi.
//   node game/tools/playtests/2026-12-20-intro-music-t32-render.mjs [klasör]   (SEED=7, SR=44100)
//   → <klasör>/opening-0900.wav, opening-0900.json
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(here, '../docs/generated/intro-music-t32'));
mkdirSync(OUT, { recursive: true });
const SEED = +(process.env.SEED || 7);
const SR = +(process.env.SR || 44100);

const bundle = await build({
  entryPoints: [path.join(here, 'src/systems/opening-bell-synth.ts')],
  bundle: true,
  format: 'iife',
  globalName: 'OB',
  write: false,
  target: 'es2020',
});
const code = bundle.outputFiles[0].text;

const browser = await chromium.launch({ args: ['--mute-audio', '--autoplay-policy=user-gesture-required'] });
let res;
try {
  const page = await browser.newPage();
  await page.setContent('<!doctype html><title>t32</title>');
  await page.addScriptTag({ content: code });
  res = await page.evaluate(
    async ({ SEED, SR }) => {
      const OB = window.OB;
      let s = SEED >>> 0;
      const rnd = () => {
        // mulberry32
        s = (s + 0x6d2b79f5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      const t0 = 0.05,
        dur = t0 + OB.endAt(),
        ac = new OfflineAudioContext(2, Math.ceil(dur * SR), SR);
      const v = OB.scheduleOpening(ac, ac.destination, t0, rnd);
      const buf = await ac.startRendering();
      const L = buf.getChannelData(0),
        R = buf.getChannelData(1),
        n = L.length;
      let peak = 0;
      for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
      // 16 bit PCM, stereo, araya geçmeli
      const pcm = new Int16Array(n * 2);
      for (let i = 0; i < n; i++) {
        pcm[2 * i] = Math.max(-32768, Math.min(32767, Math.round(L[i] * 32767)));
        pcm[2 * i + 1] = Math.max(-32768, Math.min(32767, Math.round(R[i] * 32767)));
      }
      // 50 ms pencere RMS (dBFS)
      const win = Math.round(SR * 0.05),
        rms = [];
      for (let a = 0; a + win <= n; a += win) {
        let e = 0;
        for (let i = a; i < a + win; i++) e += (L[i] * L[i] + R[i] * R[i]) / 2;
        rms.push(10 * Math.log10(e / win + 1e-12));
      }
      const u8 = new Uint8Array(pcm.buffer);
      let bin = '';
      for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode(...u8.subarray(i, i + 0x8000));
      return {
        b64: btoa(bin),
        frames: n,
        peak,
        rms,
        t0,
        strikes: OB.bellTimes(),
        riff: OB.riffAt(),
        handoff: v.handoff,
        end: v.end,
        bpm: OB.RIFF.bpm,
        key: OB.RIFF.key,
        notes: OB.RIFF.notes,
      };
    },
    { SEED, SR },
  );
} finally {
  await browser.close();
}

const data = Buffer.from(res.b64, 'base64');
const hdr = Buffer.alloc(44);
hdr.write('RIFF', 0);
hdr.writeUInt32LE(36 + data.length, 4);
hdr.write('WAVE', 8);
hdr.write('fmt ', 12);
hdr.writeUInt32LE(16, 16);
hdr.writeUInt16LE(1, 20); // PCM
hdr.writeUInt16LE(2, 22);
hdr.writeUInt32LE(SR, 24);
hdr.writeUInt32LE(SR * 4, 28);
hdr.writeUInt16LE(4, 32);
hdr.writeUInt16LE(16, 34);
hdr.write('data', 36);
hdr.writeUInt32LE(data.length, 40);
const wav = path.join(OUT, 'opening-0900.wav');
writeFileSync(wav, Buffer.concat([hdr, data]));

const db = (x) => +(20 * Math.log10(x + 1e-12)).toFixed(2);
const at = (sec) => res.rms[Math.max(0, Math.min(res.rms.length - 1, Math.floor(sec / 0.05)))];
const peakDb = db(res.peak);
// vuruşlar arası: her vuruştan hemen önceki 50 ms pencere (en sessiz an) ve vuruştan sonraki en yüksek pencere
const gaps = res.strikes.map((s, i) => {
  const t = res.t0 + s,
    hit = Math.max(at(t), at(t + 0.05), at(t + 0.1));
  return {
    i: i + 1,
    at: +t.toFixed(2),
    hitDb: +hit.toFixed(1),
    beforeDb: i ? +at(t - 0.06).toFixed(1) : null,
  };
});
const lead = at(0.02),
  tail = at(res.frames / SR - 0.06);
const report = {
  file: wav,
  sampleRate: SR,
  seconds: +(res.frames / SR).toFixed(2),
  peakDbfs: peakDb,
  clipped: res.peak >= 1,
  strikes: gaps,
  quietBetween: gaps.filter((g) => g.beforeDb !== null).map((g) => +(g.hitDb - g.beforeDb).toFixed(1)),
  riffAt: +(res.t0 + res.riff).toFixed(2),
  riffDb: +Math.max(...[0, 0.25, 0.5, 1, 2].map((d) => at(res.t0 + res.riff + d))).toFixed(1),
  handoff: +res.handoff.toFixed(2),
  leadDb: +lead.toFixed(1),
  tailDb: +tail.toFixed(1),
  riff: { key: res.key, bpm: res.bpm, notes: res.notes },
};
writeFileSync(path.join(OUT, 'opening-0900.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ...report, riff: undefined }, null, 2));
const bad = [];
if (report.clipped || peakDb > -1) bad.push(`tepe ${peakDb} dBFS (> -1)`);
if (report.seconds < 12 || report.seconds > 18) bad.push(`süre ${report.seconds} sn (12–18 dışında)`);
if (report.quietBetween.some((d) => d < 12)) bad.push('vuruşlar arası boşluk tepeden 12 dB az sessiz');
if (report.tailDb > -50) bad.push(`son ${report.tailDb} dB (sönmedi)`);
if (bad.length) {
  console.error('KIRMIZI: ' + bad.join('; '));
  process.exit(1);
}
console.log('YEŞİL');
