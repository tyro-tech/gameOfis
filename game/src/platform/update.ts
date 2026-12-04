// T21 yeni sürüm algılama (tarayıcı tarafı). Kurallar saf modülde: systems/update-check.ts.
// - Bu paketin kimliği `__OFIS_BUILD__` (vite.config.ts define), sunucudaki `version.json` (aynı derleme yazar).
// - Kontrol: açılıştan kısa süre sonra, sonra her `checkMin` dakikada ve sekme/uygulama odağa dönünce (en az
//   `focusGapSec` arayla). İstek önbelleksiz (`no-store` + `?t=`); sw.js version.json'u önbelleğe almaz.
// - Service worker: `updatefound` da kontrolü tetikler; Yenile'de bekleyen worker varsa önce SKIP_WAITING, sonra reload.
// - Kayıt: Save her değişimde localStorage'a anında yazar; reload öncesi bir kez daha yazılır (Save.write).
import { Capacitor } from '@capacitor/core';
import UPD from '../data/update.json';
import { checksEnabled, isNewer, parseBuild, type BuildInfo } from '../systems/update-check';
import { Save } from '../systems/save';

declare const __OFIS_BUILD__: BuildInfo;

export interface UpdateText {
  title: string;
  sub: string;
  subPause: string;
  refresh: string;
  refreshing: string;
  keyHint: string;
}
export const UPDATE_TEXT = UPD.text as UpdateText;

const SKIP_KEY = 'of_upd_skip';

function readSkip(): string | null {
  try {
    return localStorage.getItem(SKIP_KEY);
  } catch {
    return null;
  }
}

export const Update = {
  /** bu paket */
  local: __OFIS_BUILD__,
  /** sunucuda bekleyen daha yeni sürüm (yoksa null) */
  pending: null as BuildInfo | null,
  /** oyuncunun kapattığı sürüm kimliği: o sürüm için bir daha sorulmaz */
  dismissed: readSkip(),
  enabled: false,
  /** kontrol sayısı (headless test okur) */
  checks: 0,
  last: 0,
  reg: null as ServiceWorkerRegistration | null,

  /** main.ts çağırır; kapalıysa (test, geliştirme, uygulama) hiçbir şey yapmaz, ağ isteği de yok. */
  start(): boolean {
    this.enabled = checksEnabled(location.search, {
      prod: import.meta.env.PROD,
      native: Capacitor.isNativePlatform(),
    });
    if (!this.enabled) return false;
    // kayıt bu paketten yeni şemalı (Save.locked: yazma kapalı): bildirimi hemen ara, "bir daha sorma" geçersiz
    if (Save.locked) this.dismissed = null;
    setTimeout(() => void this.check(), Save.locked ? 0 : UPD.firstDelaySec * 1000);
    setInterval(() => void this.check(), UPD.checkMin * 60 * 1000);
    const onFocus = () => {
      if (document.visibilityState !== 'visible') return;
      if (performance.now() - this.last >= UPD.focusGapSec * 1000) void this.check();
    };
    document.addEventListener('visibilitychange', onFocus);
    window.addEventListener('focus', onFocus);
    return true;
  },

  /** main.ts kayıttan sonra verir. Worker güncellemesi gelince sunucu sürümünü de oku (kimlik version.json'dan). */
  watchSw(reg: ServiceWorkerRegistration | null) {
    if (!reg || !this.enabled) return;
    this.reg = reg;
    reg.addEventListener('updatefound', () => void this.check());
    if (reg.waiting && navigator.serviceWorker.controller) void this.check();
  },

  async check() {
    if (!this.enabled) return;
    this.last = performance.now();
    this.checks++;
    void this.reg?.update().catch(() => {});
    try {
      const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const remote = parseBuild(await res.json());
      if (isNewer(this.local, remote)) this.pending = remote;
    } catch {
      /* çevrimdışı ya da bozuk yanıt: sessizce sonraki kontrole */
    }
  },

  /** Kapat: bu sürüm için bir daha sorma (yeni bir sürüm gelirse yine sorulur). */
  dismiss() {
    if (!this.pending) return;
    this.dismissed = this.pending.id;
    try {
      localStorage.setItem(SKIP_KEY, this.dismissed);
    } catch {
      /* özel mod: yalnız bu oturum */
    }
  },

  /** Yenile: kaydı yaz, bekleyen service worker'ı devreye al (en çok 1,5 sn bekle), sayfayı yeniden yükle. */
  async apply() {
    Save.write();
    const w = this.reg?.waiting;
    if (w && navigator.serviceWorker.controller) {
      await new Promise<void>((res) => {
        const to = setTimeout(res, 1500);
        navigator.serviceWorker.addEventListener('controllerchange', () => (clearTimeout(to), res()), {
          once: true,
        });
        w.postMessage({ type: 'SKIP_WAITING' });
      });
    }
    location.reload();
  },
};
