// T21 "yeni sürüm" bildirimi: saf kurallar (DOM/Phaser yok, birim testli). Tarayıcı tarafı: platform/update.ts,
// gösterim: scenes/UpdateScene.ts. Build her derlemede `version.json` yazar (vite.config.ts `versionFile`); aynı
// bilgi pakete `__OFIS_BUILD__` olarak gömülür. Sunucudaki daha yeniyse oyuncuya yalnız güvenli anda sorulur.

export interface BuildInfo {
  /** derleme kimliği: `<sha>.<zaman>`; aynı sha iki kez derlense de ayrışır */
  id: string;
  sha: string;
  /** ISO zaman (derleme anı) */
  time: string;
}

/** Ağdan gelen `version.json`'u doğrula; bozuk/eksik → null (bildirim çıkmaz). */
export function parseBuild(o: unknown): BuildInfo | null {
  if (!o || typeof o !== 'object') return null;
  const r = o as Record<string, unknown>;
  if (typeof r.id !== 'string' || !r.id || typeof r.time !== 'string') return null;
  if (!Number.isFinite(Date.parse(r.time))) return null;
  return { id: r.id, sha: typeof r.sha === 'string' ? r.sha : '', time: r.time };
}

/**
 * Sunucudaki sürüm bu paketten yeni mi: kimlik farklı VE derleme zamanı ileride. Zaman geride ise (CDN'in eski
 * kopyası, geri alınmış yayın) sorulmaz: oyuncuyu eski sürüme "güncellemeye" çağırmayız.
 */
export function isNewer(local: BuildInfo, remote: BuildInfo | null): boolean {
  if (!remote || remote.id === local.id) return false;
  const a = Date.parse(local.time),
    b = Date.parse(remote.time);
  return Number.isFinite(a) && Number.isFinite(b) && b > a;
}

/**
 * Kontrol açık mı. Test/sessiz kipte (`?test`, `?silent`) hiç kontrol yok; headless test yalnız `?updtest` ile açar.
 * Geliştirme sunucusu (version.json yok) ve iPhone/Android uygulaması (paket yerel, sürüm mağazadan) kapalı.
 */
export function checksEnabled(search: string, env: { prod: boolean; native: boolean }): boolean {
  const q = new URLSearchParams(search);
  if (q.has('updtest')) return true;
  if (q.has('test') || q.has('silent')) return false;
  return env.prod && !env.native;
}

/** Bildirimin çıkabileceği yer: başlık, mola, gün sonu tutanağı; geri kalanı (mesai, ara sahne, açılış) 'busy'. */
export type UpdCtx = 'title' | 'pause' | 'over' | 'busy';

/** Sahne durumu (UpdateScene her 250 ms okur). */
export interface SceneState {
  title: boolean;
  game: boolean;
  /** başlık dışında açık olabilecek tam ekranlar (ara sahne, kapak, tanıtım, gündem, dükkân, sicil) ya da modal panel */
  other: boolean;
  paused: boolean;
  /** gün sonu tutanağı açıldı (GameScene 'over' olayı; akşam ara sahnesinden sonra gelir) */
  overShown: boolean;
}

export function ctxOf(s: SceneState): UpdCtx {
  if (s.other) return 'busy';
  if (s.game) return s.paused ? 'pause' : s.overShown ? 'over' : 'busy';
  return s.title ? 'title' : 'busy';
}

/** Gösterilsin mi: bekleyen yeni sürüm var, oyuncu bunu kapatmadı ve an güvenli. Mesai sırasında bekler. */
export function shouldShow(pending: BuildInfo | null, dismissed: string | null, ctx: UpdCtx): boolean {
  return !!pending && pending.id !== dismissed && ctx !== 'busy';
}
