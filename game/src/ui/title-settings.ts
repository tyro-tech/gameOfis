import type Phaser from 'phaser';
import { Haptic } from '../platform/haptics';
import { MORNING, type PersonaId } from '../data';
import { CutSettings } from '../systems/cuts';
import { RideSettings } from '../systems/flow';
import { Audio } from '../systems/audio';
import { Save } from '../systems/save';
import { openSettings } from './settings-panel';
import { Access, exportSave, importSave } from './access';

/**
 * Başlıktaki Ayarlar paneli, üç sekme (Cenk 2026-12-01: "çok kalabalık"):
 * - Oyun: ses, titreşim, gün içi ara sahneler, yolda oyna
 * - Erişim: büyük yazı, ekran sarsıntısı, metrobüs eğitimi, prolog
 * - Kayıt: yedekle, geri yükle, yeni oyun (kırmızı, iki dokunuş)
 */
export function titleSettings(scene: Phaser.Scene, W: number, H: number, persona: () => PersonaId) {
  let resetArmed = false,
    copied = false;
  openSettings(
    scene,
    W,
    H,
    [
      {
        tab: 'Oyun',
        icon: 'ses',
        label: 'Ses',
        on: () => !Audio.muted,
        onTap: () => {
          Audio.muted = !Audio.muted;
          if (Audio.muted) Audio.stopMusic();
        },
      },
      {
        tab: 'Oyun',
        icon: 'titresim',
        label: 'Titreşim',
        on: () => Haptic.on,
        onTap: () => {
          Haptic.on = !Haptic.on;
          Haptic.select();
        },
      },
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
      {
        tab: 'Erişim',
        icon: 'yol',
        label: 'Metrobüs eğitimi',
        hint: 'kontrolleri baştan göster',
        onTap: () => scene.scene.start('Game', { persona: persona(), tutorial: true }),
      },
      {
        // prolog yalnız ilk gün kendiliğinden oynar; buradan istenince baştan izlenir
        tab: 'Erişim',
        icon: 'folder',
        label: 'Prologu izle',
        onTap: () =>
          scene.scene.start('Cut', {
            list: MORNING,
            persona: persona(),
            next: { scene: 'Title', data: {} },
          }),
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
          if (!o) return void window.alert('Kod okunamadı. Tamamını kopyaladığından emin ol.');
          Save.load(o);
          scene.scene.start('Title');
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
          scene.scene.start('Title');
        },
      },
    ],
    ['Oyun', 'Erişim', 'Kayıt'],
  );
}
