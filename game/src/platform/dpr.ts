/** Cihaz piksel oranı (en çok 3): tuval CSS × DPR cihaz pikseliyle çizilir (platform/screen.ts). */
export const DPR = Math.min(3, Math.max(1, (typeof window !== 'undefined' && window.devicePixelRatio) || 1));
