import type { CapacitorConfig } from '@capacitor/cli';

// iOS/Android paketi. appId geçici: mağazaya çıkmadan önce yayıncı hesabıyla birlikte kesinleşmeli
// (GDD → "Kararlar ve açık sorular": yayıncı hesabı kişisel mi, şirket mi).
const config: CapacitorConfig = {
  appId: 'tr.ofis.plazasurvivors',
  appName: 'OF!İŞ',
  webDir: 'dist',
  backgroundColor: '#29233a',
  ios: {
    // güvenli alanı oyun kendisi yönetiyor (viewport-fit=cover + platform/safearea.ts)
    contentInset: 'never',
    backgroundColor: '#29233a',
  },
};

export default config;
