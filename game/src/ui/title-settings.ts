import type Phaser from 'phaser';
import { Haptic } from '../platform/haptics';
import { MORNING, type PersonaId } from '../data';
import { CutSettings } from '../systems/cuts';
import { RideSettings } from '../systems/flow';
import { Audio } from '../systems/audio';
import { Save } from '../systems/save';
import { openSettings } from './settings-panel';
import {
  Access,
  SHAKE_LABEL,
  BUBBLE_LABEL,
  BUBBLE_STEPS,
  stepBubble,
  SHAKE_STEPS,
  VFX_ALPHA_STEPS,
  exportSave,
  importSave,
  stepShake,
  stepVfxAlpha,
  vfxAlphaLabel,
} from './access';
import { Perf, applyFps } from '../platform/perf';
import { sideSetting } from './ulti-place';
import type { SettingRow } from './settings-panel';
import { KEY_HINT_LABEL, stepKeyHintMode } from './key-hint-pref';
import { canFullscreen, isFullscreen, toggleFullscreen } from '../platform/fullscreen';
import { layout } from '../platform/layout-host';
import { Flow } from '../systems/flow-director';
import { controlRows } from './control-settings';
import { SPEED_STEPS, speedLabel, stepSpeed } from './a11y-look';

/** Ses sekmesi: aç/kapa, müzik ve efekt düzeyi (5 adım), titreşim. Başlık Ayarlar'ı ve oyun içi mola paneli. */
export function soundRows(): SettingRow[] {
  return [
    {
      tab: 'Ses',
      icon: 'ses',
      label: 'Ses',
      on: () => !Audio.muted,
      onTap: () => {
        Audio.muted = !Audio.muted;
        if (Audio.muted) Audio.stopMusic();
      },
    },
    { tab: 'Ses', label: 'Müzik', level: { get: () => Audio.musicVol, set: (v) => (Audio.musicVol = v) } },
    {
      tab: 'Ses',
      label: 'Efektler',
      level: {
        get: () => Audio.sfxVol,
        set: (v) => {
          Audio.sfxVol = v;
          Audio.sfx('pick'); // örnek ses
        },
      },
    },
    {
      tab: 'Ses',
      icon: 'titresim',
      label: 'Titreşim',
      on: () => Haptic.on,
      onTap: () => {
        Haptic.on = !Haptic.on;
        Haptic.select();
      },
    },
  ];
}

/** Pil tasarrufu: kare hızı 30 (simülasyon sabit adımlı, oyun aynı hızda akar). */
export function perfRow(scene: Phaser.Scene, tab: string): SettingRow {
  return {
    tab,
    label: 'Pil tasarrufu',
    hint: '30 fps, daha az ısınma',
    on: () => Perf.saver,
    onTap: () => {
      Perf.saver = !Perf.saver;
      applyFps(scene.game);
    },
  };
}

/** Otomatik ulti (docs/ux/ulti-and-choices.md §4): başlıkta Oyun, molada Erişim sekmesi. Anında etkili. */
export function ultiAutoRow(tab: string): SettingRow {
  return {
    tab,
    label: 'Otomatik ulti',
    hint: 'çubuk dolunca kendiliğinden',
    on: () => Access.ultiAuto,
    onTap: () => (Access.ultiAuto = !Access.ultiAuto),
  };
}

/**
 * Taraf satırı. Dokunmatikte (F6B, Cenk 2026-12-10) "Joystick: Sağ / Sol": joystick tabanı seçilen alt köşede, ulti
 * otomatik karşı köşede (aynı `Access.ultiSide` kaydı, ters okunur: varsayılan joystick Sağ, ulti Sol). Fareyle
 * oynarken joystick yok: "Ulti düğmesi: Sol / Sağ" (Cenk 2026-12-01, solaklar). Anında etkili.
 */
export function ultiSideRow(tab: string, touch = layout.current.input === 'touch'): SettingRow {
  const flip = () => (Access.ultiSide = Access.ultiSide === 'L' ? 'R' : 'L'),
    s = sideSetting(touch);
  return {
    tab,
    label: s.label,
    ...(s.hint ? { hint: s.hint } : {}),
    step: { get: () => s.show(Access.ultiSide), prev: flip, next: flip, values: [s.show('L'), s.show('R')] },
  };
}

/**
 * Tuş ipuçları (docs/ux/layout-system.md §5): Hep / İlk 3 mesai (varsayılan) / Kapalı. Yalnız masaüstü düzeninde
 * anlamlı (ipuçları dokunmatikte zaten çizilmez); "Kapalı" başlık, Özlük, Sicil ve terfi satırlarını da gizler.
 * Oyun içi satır HUD yeniden kurulunca (sonraki mesai ya da düzen değişimi) güncellenir.
 */
export function keyHintRow(tab: string): SettingRow {
  return {
    tab,
    label: 'Tuş ipuçları',
    step: {
      get: () => KEY_HINT_LABEL[Access.keyHints],
      prev: () => (Access.keyHints = stepKeyHintMode(Access.keyHints, -1)),
      next: () => (Access.keyHints = stepKeyHintMode(Access.keyHints, 1)),
      values: Object.values(KEY_HINT_LABEL),
    },
  };
}

/**
 * Tam ekran anahtarı (§9; F, F11, Alt+Enter ile aynı): tarayıcı jest ister, dokunuşun içinden çağrılır. İstek
 * eşzamansız olduğundan anahtar istenen hâli gösterir; tarayıcı reddederse sonraki açılışta gerçeğe döner.
 */
export function fullscreenRow(tab: string): SettingRow {
  let want: boolean | null = null;
  return {
    tab,
    label: 'Tam ekran',
    hint: 'F11 ya da Alt+Enter',
    on: () => want ?? isFullscreen(),
    onTap: () => {
      want = !(want ?? isFullscreen());
      toggleFullscreen();
    },
  };
}

/**
 * "Ekran" sekmesi (Cenk 2026-12-18, VS kıyası öneri 6; tüm modlarda, hepsi varsayılanda bugünkü görünüm):
 * Hasar sayıları (açık), Yanıp sönmeyi azalt (kapalı), Efekt saydamlığı (%100), Kahraman hep üstte (kapalı).
 * Anında etkili: oyun değerleri her karede önbellekten okur (`ui/access.ts`).
 */
export function visualRows(tab: string): SettingRow[] {
  return [
    {
      tab,
      label: 'Hasar sayıları',
      on: () => Access.dmgNums,
      onTap: () => (Access.dmgNums = !Access.dmgNums),
    },
    {
      tab,
      label: 'Yanıp sönmeyi azalt',
      hint: 'flaş ve titreme yumuşar',
      on: () => Access.noFlash,
      onTap: () => (Access.noFlash = !Access.noFlash),
    },
    {
      tab,
      label: 'Efekt saydamlığı',
      hint: 'silah efektleri',
      step: {
        get: () => vfxAlphaLabel(Access.vfxAlpha),
        prev: () => (Access.vfxAlpha = stepVfxAlpha(Access.vfxAlpha, -1)), // ◀ daha opak
        next: () => (Access.vfxAlpha = stepVfxAlpha(Access.vfxAlpha, 1)), // ▶ daha saydam
        values: VFX_ALPHA_STEPS.map(vfxAlphaLabel),
      },
    },
    {
      tab,
      label: 'Kahraman hep üstte',
      on: () => Access.heroTop,
      onTap: () => (Access.heroTop = !Access.heroTop),
    },
    {
      // T34C: boss halkası, telgraf, kırılabilir halkası kalın + koyu çizgili
      tab,
      label: 'Yüksek kontrast',
      hint: 'halka ve uyarılar kalın',
      on: () => Access.hiContrast,
      onTap: () => (Access.hiContrast = !Access.hiContrast),
    },
    {
      // T34C: renkle ayrılan öğelere biçim (ui/a11y-look.ts biçim sözlüğü)
      tab,
      label: 'Renk körü yardımı',
      hint: 'renge ek biçim ve desen',
      on: () => Access.cbAid,
      onTap: () => (Access.cbAid = !Access.cbAid),
    },
  ];
}

/** Oyun hızı (T34C): ◀ %100 · %90 · %80 ▶; varsayılan %100, Günün Vakası'nda hep %100. Anında etkili. */
export function speedRow(tab: string): SettingRow {
  return {
    tab,
    label: 'Oyun hızı',
    hint: "Günün Vakası'nda %100",
    step: {
      get: () => speedLabel(Access.gameSpeed),
      prev: () => (Access.gameSpeed = stepSpeed(Access.gameSpeed, -1)), // ◀ daha hızlı
      next: () => (Access.gameSpeed = stepSpeed(Access.gameSpeed, 1)), // ▶ daha yavaş
      values: SPEED_STEPS.map(speedLabel),
    },
  };
}

/** Ekran sarsıntısı şiddeti (T33): ◀ Kapalı · Hafif · Tam ▶; varsayılan Tam (bugünkü). Anında etkili. */
export function shakeRow(tab: string): SettingRow {
  return {
    tab,
    label: 'Ekran sarsıntısı',
    step: {
      get: () => SHAKE_LABEL[Access.shakeLevel],
      prev: () => (Access.shakeLevel = stepShake(Access.shakeLevel, -1)),
      next: () => (Access.shakeLevel = stepShake(Access.shakeLevel, 1)),
      values: SHAKE_STEPS.map((l) => SHAKE_LABEL[l]),
    },
  };
}

/**
 * Büyük yazı (Erişim): balonlar, kartlar, ara sahneler ve HUD (T34A) ×1,25. `after`: oyun içinde HUD'u yeniden kur
 * (HUD v2 bölgeleri Büyük yazıyla büyür, `layout-host.syncSafe`).
 */
export function bigTextRow(tab: string, after?: () => void): SettingRow {
  return {
    tab,
    label: 'Büyük yazı',
    hint: 'balonlar, kartlar, HUD',
    on: () => Access.big,
    onTap: () => {
      Access.big = !Access.big;
      after?.();
    },
  };
}

/** Balon süresi (T34A): ◀ Normal · Uzun · Çok uzun ▶ (×1 / ×1,5 / ×2); varsayılan Normal. Sonraki balondan geçerli. */
export function bubbleRow(tab: string): SettingRow {
  return {
    tab,
    label: 'Balon süresi',
    step: {
      get: () => BUBBLE_LABEL[Access.bubbleLen],
      prev: () => (Access.bubbleLen = stepBubble(Access.bubbleLen, -1)),
      next: () => (Access.bubbleLen = stepBubble(Access.bubbleLen, 1)),
      values: BUBBLE_STEPS.map((l) => BUBBLE_LABEL[l]),
    },
  };
}

/** Oyun içi Ayarlar "Ekran" satırları (tam ekran, tuş ipuçları): yalnız masaüstü düzeninde (telefonda yok). */
export function screenRows(tab: string): SettingRow[] {
  if (layout.current.profile !== 'DESKTOP') return [];
  return [...(canFullscreen() ? [fullscreenRow(tab)] : []), keyHintRow(tab)];
}

/**
 * Başlıktaki Ayarlar paneli, beş sekme (Cenk 2026-12-01: "çok kalabalık"; ses düzeyleri ayrı sekmede):
 * - Oyun: gün içi ara sahneler, yolda oyna, otomatik ulti, ulti düğmesi (sol/sağ), pil tasarrufu, tuş ipuçları
 *   (yalnız masaüstü)
 * - Ses: aç/kapa, müzik ve efekt düzeyi, titreşim
 * - Erişim: büyük yazı, balon süresi, ekran sarsıntısı, metrobüs eğitimi, prolog, tek dokunuşla okut, açılışı yeniden izle
 *   (kart seçimi tek dokunuş; eski `of_hold` yok sayılır)
 * - Ekran: hasar sayıları, yanıp sönmeyi azalt, efekt saydamlığı, kahraman hep üstte, yüksek kontrast, renk körü
 *   yardımı (`visualRows`); Erişim'de oyun hızı (`speedRow`)
 * - Kayıt: yedekle, geri yükle, yeni oyun (kırmızı, iki dokunuş)
 */
export function titleSettings(scene: Phaser.Scene, W: number, H: number, persona: () => PersonaId) {
  let resetArmed = false,
    copied = false;
  const touch = layout.current.input === 'touch',
    ctl = controlRows('Kontrol', touch); // T34B
  const root = openSettings(
    scene,
    W,
    H,
    [
      ...soundRows(),
      {
        // sabah (prolog, sabah yolu) her zaman gelir; bu yalnız gün içi sahneler (boss öncesi, çay, akşam)
        tab: 'Oyun',
        icon: 'cay',
        label: 'Ara sahneler',
        hint: 'boss öncesi, çay molası, akşam',
        on: () => !CutSettings.skip,
        onTap: () => (CutSettings.skip = !CutSettings.skip),
      },
      {
        // her sabah kendi aracında kısa oynanabilir yolculuk (kapalıysa yalnız paneller)
        tab: 'Oyun',
        icon: 'yol',
        label: 'Yolda oyna',
        hint: 'sabah işe giderken kısa bölüm',
        on: () => RideSettings.on,
        onTap: () => (RideSettings.on = !RideSettings.on),
      },
      ultiAutoRow('Oyun'),
      // T34B: dokunmatikte "Joystick yeri" Kontrol sekmesinde, joystick türü ve hassasiyetle birlikte
      ...(touch ? [] : [ultiSideRow('Oyun', touch)]),
      ...(touch ? [ultiSideRow('Kontrol', touch)] : []),
      ...ctl.rows,
      perfRow(scene, 'Oyun'),
      ...(layout.current.profile === 'DESKTOP' ? [keyHintRow('Oyun')] : []),
      bigTextRow('Erişim'),
      bubbleRow('Erişim'),
      shakeRow('Erişim'),
      speedRow('Erişim'),
      ...visualRows('Ekran'),
      {
        tab: 'Erişim',
        icon: 'yol',
        label: 'Metrobüs eğitimi',
        hint: 'kontrolleri baştan göster',
        onTap: () => Flow.send(scene, { type: 'pickMode', mode: 'tutorial', persona: persona() }),
      },
      {
        // prolog yalnız ilk gün kendiliğinden oynar; buradan istenince baştan izlenir
        tab: 'Erişim',
        icon: 'folder',
        label: 'Prologu izle',
        onTap: () =>
          Flow.send(scene, {
            type: 'step',
            next: {
              scene: 'Cut',
              data: { list: MORNING, persona: persona(), next: { scene: 'Title', data: {} } },
            },
          }),
      },
      {
        // açılış (fırtına → yıldırım makineye → koşu, kart FO5) yalnız ilk kez tam oynar; buradan tam sürüm yeniden
        tab: 'Erişim',
        icon: 'folder',
        label: 'Açılışı yeniden izle',
        onTap: () => Flow.send(scene, { type: 'replayCover' }),
      },
      {
        // kayıt yedeği: iOS'ta WebView temizliğinde kayıt silinebilir (docs/ux/playtests/2026-11-30-revision-v1.md K2)
        tab: 'Kayıt',
        icon: 'rapor',
        label: 'Kaydı yedekle',
        hint: 'kodu kopyala, bir yere sakla',
        value: () => (copied ? 'kopyalandı ✓' : '›'),
        onTap: () => {
          const code = exportSave(Save.data);
          navigator.clipboard
            ?.writeText(code)
            .then(() => (copied = true))
            .catch(() => window.prompt('Bu kodu bir yere kaydet:', code));
          if (!navigator.clipboard) window.prompt('Bu kodu bir yere kaydet:', code);
        },
      },
      {
        tab: 'Kayıt',
        icon: 'folder',
        label: 'Yedeği geri yükle',
        hint: 'OFIS1: ile başlayan kod',
        onTap: () => {
          const code = window.prompt('Yedek kodunu yapıştır (OFIS1:…):');
          if (!code) return;
          const o = importSave(code);
          // Save.load: bu sürümden yeni şemalı yedek (ya da yazma kilidi) reddedilir; aynı uyarı
          if (!o || !Save.load(o))
            return void window.alert('Kod okunamadı. Tamamını kopyaladığından emin ol.');
          Flow.send(scene, { type: 'reload' });
        },
      },
      {
        // iki dokunuş: önce "emin misin?", sonra kayıt sıfırlanır ve başlık yeniden açılır
        tab: 'Kayıt',
        danger: true,
        label: 'Yeni oyun',
        hint: 'tüm ilerleme silinir',
        value: () => (resetArmed ? 'Emin misin? Bir daha bas' : '›'),
        onTap: () => {
          if (!resetArmed) return void (resetArmed = true);
          Save.reset();
          Flow.send(scene, { type: 'reload' });
        },
      },
    ],
    ['Oyun', 'Kontrol', 'Ses', 'Erişim', 'Ekran', 'Kayıt'],
  );
  ctl.attach(root);
}
