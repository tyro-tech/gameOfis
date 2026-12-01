import type Phaser from 'phaser';
import { Haptic } from '../platform/haptics';
import { MORNING, type PersonaId } from '../data';
import { CutSettings } from '../systems/cuts';
import { RideSettings } from '../systems/flow';
import { Audio } from '../systems/audio';
import { Save } from '../systems/save';
import { openSettings } from './settings-panel';
import { Access, exportSave, importSave } from './access';

/** Başlıktaki ⚙️ Ayarlar paneli (ses, titreşim, ara sahneler, prolog, yeni oyun, yedek, eğitim). */
export function titleSettings(scene: Phaser.Scene, W: number, H: number, persona: () => PersonaId) {
  let resetArmed = false,
    copied = false;
  openSettings(scene, W, H, [
    {
      label: '🔊 Ses',
      value: () => (Audio.muted ? 'kapalı' : 'açık'),
      onTap: () => {
        Audio.muted = !Audio.muted;
        if (Audio.muted) Audio.stopMusic();
      },
    },
    {
      label: '📳 Titreşim',
      value: () => (Haptic.on ? 'açık' : 'kapalı'),
      onTap: () => {
        Haptic.on = !Haptic.on;
        Haptic.select();
      },
    },
    {
      // sabah (prolog, sabah yolu) her zaman gelir; bu yalnız gün içi sahneler (boss öncesi, çay, akşam)
      label: '🎬 Gün içi ara sahneler',
      value: () => (CutSettings.skip ? 'kapalı' : 'açık'),
      onTap: () => (CutSettings.skip = !CutSettings.skip),
    },
    {
      // prolog yalnız ilk gün kendiliğinden oynar; buradan istenince baştan izlenir
      label: '📖 Prologu izle',
      onTap: () =>
        scene.scene.start('Cut', {
          list: MORNING,
          persona: persona(),
          next: { scene: 'Title', data: {} },
        }),
    },
    {
      // iki dokunuş: önce "emin misin?", sonra kayıt sıfırlanır ve başlık yeniden açılır
      label: '🔄 Yeni oyun',
      value: () => (resetArmed ? '⚠️ Emin misin?' : 'sıfırla ›'),
      onTap: () => {
        if (!resetArmed) return void (resetArmed = true);
        Save.reset();
        scene.scene.start('Title');
      },
    },
    {
      // her sabah kendi aracında kısa oynanabilir yolculuk (kapalıysa yalnız paneller)
      label: '🚌 Yolda oyna',
      value: () => (RideSettings.on ? 'açık' : 'kapalı'),
      onTap: () => (RideSettings.on = !RideSettings.on),
    },
    {
      // erişilebilirlik (REVIZYON-V1 L1)
      label: '🫨 Ekran sarsıntısı',
      value: () => (Access.shake ? 'açık' : 'kapalı'),
      onTap: () => (Access.shake = !Access.shake),
    },
    {
      label: '🔠 Yazı boyutu',
      value: () => (Access.big ? 'büyük' : 'normal'),
      onTap: () => (Access.big = !Access.big),
    },
    {
      // kayıt yedeği: iOS'ta WebView temizliğinde kayıt silinebilir (REVIZYON-V1 K2)
      label: '💾 Kaydı yedekle',
      value: () => (copied ? 'kopyalandı ✓' : 'kodu kopyala ›'),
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
      label: '📥 Yedeği geri yükle',
      value: () => 'kodu yapıştır ›',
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
      label: '🎓 Metrobüs eğitimi',
      onTap: () => scene.scene.start('Game', { persona: persona(), tutorial: true }),
    },
  ]);
}
