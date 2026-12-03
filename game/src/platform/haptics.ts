import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

/**
 * Titreşim — iPhone/Android'de Capacitor Haptics, web'de (destekliyorsa) navigator.vibrate.
 * Hasar titreşimi 0,4 sn'de birden sık değil. Kapatılabilir (of_haptics). Hata/izin yoksa sessizce geçer.
 */
const KEY = 'of_haptics';
let lastHurt = 0;
const safe = (p: Promise<unknown>) => void p.catch(() => {});

export const Haptic = {
  get on(): boolean {
    try {
      return localStorage.getItem(KEY) !== '0';
    } catch {
      return true;
    }
  },
  set on(v: boolean) {
    try {
      localStorage.setItem(KEY, v ? '1' : '0');
    } catch {
      /* özel mod */
    }
  },
  /** hasar aldın (hafif) */
  hurt() {
    if (!this.on) return;
    const now = performance.now();
    if (now - lastHurt < 400) return;
    lastHurt = now;
    safe(Haptics.impact({ style: ImpactStyle.Light }));
  },
  /** ulti hatırlatması (hafif, tek darbe) */
  light() {
    if (this.on) safe(Haptics.impact({ style: ImpactStyle.Light }));
  },
  /** terfi kartları (seçim) */
  select() {
    if (this.on) safe(Haptics.selectionChanged());
  },
  /** evrim, boss yenildi (orta) */
  medium() {
    if (this.on) safe(Haptics.impact({ style: ImpactStyle.Medium }));
  },
  /** boss geldi, GM atıldı (ağır) */
  heavy() {
    if (this.on) safe(Haptics.impact({ style: ImpactStyle.Heavy }));
  },
  win() {
    if (this.on) safe(Haptics.notification({ type: NotificationType.Success }));
  },
  lose() {
    if (this.on) safe(Haptics.notification({ type: NotificationType.Error }));
  },
};
