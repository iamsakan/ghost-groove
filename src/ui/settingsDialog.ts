import { hapticsSupported } from '../audio/haptics.ts';
import { cleanName } from '../game/challenge.ts';
import type { Language } from '../i18n/languages.ts';
import type { Settings } from '../storage/save.ts';
import { byId, prepareDialog } from './dom.ts';

/** What the dialog shows: the settings after defaults have been filled in. */
export interface CurrentSettings {
  sound: boolean;
  haptics: boolean;
  reducedMotion: boolean;
  language: Language;
  playerName: string;
}

/** The settings dialog. Every change is reported at once, so there is no save button. */
export class SettingsDialog {
  private readonly dialog = byId<HTMLDialogElement>('settings-dialog');
  private readonly sound = byId<HTMLInputElement>('setting-sound');
  private readonly haptics = byId<HTMLInputElement>('setting-haptics');
  private readonly motion = byId<HTMLInputElement>('setting-motion');
  private readonly languages = this.dialog.querySelectorAll<HTMLInputElement>('[name="language"]');
  private readonly name = byId<HTMLInputElement>('setting-name');

  constructor(onChange: (change: Partial<Settings>) => void) {
    prepareDialog(this.dialog);
    byId('haptics-row').hidden = !hapticsSupported;
    this.sound.addEventListener('change', () => onChange({ sound: this.sound.checked }));
    this.haptics.addEventListener('change', () => onChange({ haptics: this.haptics.checked }));
    this.motion.addEventListener('change', () => onChange({ reducedMotion: this.motion.checked }));
    for (const option of this.languages) {
      option.addEventListener('change', () => onChange({ language: option.value as Language }));
    }
    // Saved while typing, so closing the dialog in any way keeps the name.
    this.name.addEventListener('input', () => onChange({ playerName: cleanName(this.name.value) }));
  }

  open(current: CurrentSettings): void {
    this.sound.checked = current.sound;
    this.haptics.checked = current.haptics;
    this.motion.checked = current.reducedMotion;
    for (const option of this.languages) option.checked = option.value === current.language;
    this.name.value = current.playerName;
    this.dialog.showModal();
  }
}
