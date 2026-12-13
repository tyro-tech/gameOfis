import type Phaser from 'phaser';
import { Haptic } from '../platform/haptics';
import { MORNING, type PersonaId } from '../data';
import { CutSettings } from '../systems/cuts';
import { RideSettings } from '../systems/flow';
import { Audio } from '../systems/audio';
import { Save } from '../systems/save';
import { openSettings } from './settings-panel';
import { Access, exportSave, importSave } from './access';
import { Perf, applyFps } from '../platform/perf';
import { sideSetting } from './ulti-place';
import type { SettingRow } from './settings-panel';
import { KEY_HINT_LABEL, stepKeyHintMode } from './key-hint-pref';
import { canFullscreen, isFullscreen, toggleFullscreen } from '../platform/fullscreen';
import { layout } from '../platform/layout-host';
import { Flow } from '../systems/flow-director';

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
    step: { get: () => s.show(Access.ultiSide), prev: flip, next: flip },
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

/** Oyun içi Ayarlar "Ekran" sekmesi: yalnız masaüstü düzeninde (telefonda sekme hiç yok, düzen bugünkü gibi). */
export function screenRows(tab: string): SettingRow[] {
  if (layout.current.profile !== 'DESKTOP') return [];
  return [...(canFullscreen() ? [fullscreenRow(tab)] : []), keyHintRow(tab)];
}

/**
 * Başlıktaki Ayarlar paneli, dört sekme (Cenk 2026-12-01: "çok kalabalık"; ses düzeyleri ayrı sekmede):
 * - Oyun: gün içi ara sahneler, yolda oyna, otomatik ulti, ulti düğmesi (sol/sağ), pil tasarrufu, tuş ipuçları
 *   (yalnız masaüstü)
 * - Ses: aç/kapa, müzik ve efekt düzeyi, titreşim
 * - Erişim: büyük yazı, ekran sarsıntısı, metrobüs eğitimi, prolog, tek dokunuşla okut, açılışı yeniden izle
 *   (kart seçimi tek dokunuş; eski `of_hold` yok sayılır)
 * - Kayıt: yedekle, geri yükle, yeni oyun (kırmızı, iki dokunuş)
 */
export function titleSettings(
  scene: Phaser.Scene,
  W: number,
  H: number,
  persona: () => PersonaId,
  /**
   * T6: plaza ana menüsünden (CoverScene) açılınca akış henüz `cover`'da: menü gerektiren satırlar (eğitim, prolog)
   * gizlenir, "Açılışı yeniden izle" ve kayıt yenileme sahnenin kendi yoluyla (`replay`, `reload`).
   */
  cover?: { replay: () => void; reload: () => void },
) {
  let resetArmed = false,
    copied = false;
  const reload = () => (cover ? cover.reload() : Flow.send(scene, { type: 'reload' }));
  const menuOnly = (r: SettingRow) => (cover ? [] : [r]);
  return openSettings(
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
      ultiSideRow('Oyun'),
      perfRow(scene, 'Oyun'),
      ...(layout.current.profile === 'DESKTOP' ? [keyHintRow('Oyun')] : []),
      {
        tab: 'Erişim',
        label: 'Büyük yazı',
        hint: 'balonlar, kartlar, ara sahneler',
        on: () => Access.big,
        onTap: () => (Access.big = !Access.big),
      },
      {
        tab: 'Erişim',
        label: 'Ekran sarsıntısı',
        on: () => Access.shake,
        onTap: () => (Access.shake = !Access.shake),
      },
      ...menuOnly({
        tab: 'Erişim',
        icon: 'yol',
        label: 'Metrobüs eğitimi',
        hint: 'kontrolleri baştan göster',
        onTap: () => Flow.send(scene, { type: 'pickMode', mode: 'tutorial', persona: persona() }),
      }),
      ...menuOnly({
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
      }),
      {
        // açılış (fırtına → yıldırım makineye → koşu, kart FO5) yalnız ilk kez tam oynar; buradan tam sürüm yeniden
        tab: 'Erişim',
        icon: 'folder',
        label: 'Açılışı yeniden izle',
        onTap: () => (cover ? cover.replay() : Flow.send(scene, { type: 'replayCover' })),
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
          reload();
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
          reload();
        },
      },
    ],
    ['Oyun', 'Ses', 'Erişim', 'Kayıt'],
  );
}
