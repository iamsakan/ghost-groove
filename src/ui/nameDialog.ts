import { cleanName } from '../game/challenge.ts';
import { byId, prepareDialog } from './dom.ts';

/**
 * Asks for the name that friends see in a challenge link. It appears only the first time a
 * challenge is shared; later the name is changed in the settings.
 */
export class NameDialog {
  private readonly dialog = byId<HTMLDialogElement>('name-dialog');
  private readonly input = byId<HTMLInputElement>('name-input');
  private onDone: (name: string) => void = () => {};

  constructor() {
    prepareDialog(this.dialog);
    // The form closes the dialog by itself. Closing it any other way means "not now".
    byId('name-form').addEventListener('submit', () => this.onDone(cleanName(this.input.value)));
  }

  /** `onDone` receives the cleaned name, which may be empty. */
  open(onDone: (name: string) => void): void {
    this.onDone = onDone;
    this.input.value = '';
    this.dialog.showModal();
  }
}
