// Yük payı (QA, T19): duvar saatine bağlı süre eşiklerini makine yükünden ayırır; gerçek yavaşlamayı kaçırmaz.
// Sorun: headless Chromium yazılım (SwiftShader) çizimiyle koşar; ofiste paralel bot/Chromium koşuları varken
// oyun 3-8 kare/sn'ye iner, açılış boşta 5,8 sn iken 9-17 sn sürer ve sabit eşikler düşerdi.
// Yöntem: eşik, makinenin ölçülen aşırı yüküyle ölçeklenir (üst sınırlı). Çarpan = yük ortalaması / çekirdek sayısı
// (os.loadavg), koşunun başında ve her ölçüm anında örneklenir, en büyüğü alınır; [1, SCALE_CAP] aralığında.
//   - Boş makinede (yük < çekirdek) çarpan 1: eşik değişmez, gerileme sert yakalanır.
//   - eşik = sabit + (taban − sabit) × çarpan. "sabit": testin kendi bilinçli beklemeleri ve yükten bağımsız ölçülen
//     #boot yüklemesi; yalnız kalan pay ölçeklenir.
// Neden sayfa içi kalibrasyon işi değil (denendi, elendi; kanıt T19 raporunda):
//   - CPU döngüsü (4e7 Math.imul, ~90 ms): 30 yakıcı + yük ort. 38'de çarpan 1,0 çıktı; yavaşlayan şey tek iş
//     parçacıklı ALU değil, çizim/GPU süreci ve sahne kurulumu.
//   - Oyunun kare medyanı: tekrar açılış 12,9 sn sürerken medyan 67 ms (çarpan 1,0); yavaşlama uzun karelerde,
//     medyan görmüyor.
// Yük ortalaması çok yüklü makinede gecikmeli (1 dk) olur; bu yön güvenli (eşik gevşek kalır, yanlış kırmızı yok).
// Konteynerde loadavg ana makineyi gösterebilir; elle ezmek için OFIS_LOAD_SCALE=<çarpan>.
// Gerileme enjeksiyonu (kanıt için): OFIS_INJECT=delay:<ms> (JS paketi ms geç gelir, ağ/IO gerilemesi),
// spin:<ms> (sayfa açılışında ana iş parçacığı ms kilitlenir), cpu:<N> (CDP CPU yavaşlatma, N kat).
import os from 'node:os';

/** çarpan üst sınırı: makine bundan fazla yüklüyse eşik daha fazla gevşemez, uyarı yazılır */
export const SCALE_CAP = +process.env.OFIS_SCALE_CAP || 5;

/** şu anki aşırı yük: 1 dk yük ortalaması / mantıksal çekirdek */
export const hostLoad = () => os.loadavg()[0] / (os.availableParallelism?.() ?? os.cpus().length);

/** yük örnekleyici: sample() ile örnekle, scale() en büyük örneğin [1, cap] kırpılmışı */
export function createLoadProbe(log = console.log) {
  const samples = [];
  const forced = +process.env.OFIS_LOAD_SCALE || 0;
  const probe = {
    sample() {
      samples.push(forced || hostLoad());
      return probe;
    },
    /** tüm örneklerin en büyüğü, [1, SCALE_CAP] */
    scale(label = '') {
      const raw = Math.max(1, ...samples);
      const k = Math.min(SCALE_CAP, raw);
      log(
        `     yük payı${label ? ` (${label})` : ''}: yük/çekirdek ${raw.toFixed(2)} → çarpan ×${k.toFixed(2)}${forced ? ' (elle)' : ''}`,
      );
      if (raw > SCALE_CAP)
        log(`     UYARI: makine çok yüklü (×${raw.toFixed(1)} > ×${SCALE_CAP}); eşik üst sınırda`);
      return k;
    },
    /** yeni bölüm: örnekleri sıfırlar */
    reset() {
      samples.length = 0;
      return probe.sample();
    },
  };
  return probe;
}

/** eşik: sabit pay aynen, kalanı çarpanla */
export const scaled = (base, fixed, scale) => Math.round(fixed + (base - fixed) * scale);

/** gerileme enjeksiyonu (OFIS_INJECT): sayfa açılmadan önce uygulanır; ad "delay:4000" gibi */
export async function applyInject(ctx, pg, spec = process.env.OFIS_INJECT || '') {
  const [kind, arg] = spec.split(':');
  const n = +arg || 0;
  if (kind === 'delay') {
    await ctx.route(/\/assets\/index-.*\.js/, (r) => setTimeout(() => r.continue(), n));
  } else if (kind === 'spin') {
    await pg.addInitScript((ms) => {
      document.addEventListener('DOMContentLoaded', () => {
        const e = performance.now() + ms;
        while (performance.now() < e);
      });
    }, n);
  } else if (kind === 'cpu') {
    const cdp = await ctx.newCDPSession(pg);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: n });
  } else if (spec) throw new Error('OFIS_INJECT bilinmiyor: ' + spec);
  return spec || null;
}
