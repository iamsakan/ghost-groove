import type { Texts } from '../i18n/languages.ts';

/** Names of the entries that are plain text, so a fixed element can show them. */
type PlainText = { [Key in keyof Texts]: Texts[Key] extends string ? Key : never }[keyof Texts];

/** Finds an element that must exist in index.html. A typo fails loudly right at the start. */
export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element #${id}`);
  return element as T;
}

/** Calls `handler` when the button is tapped, clicked, or pressed with the keyboard. */
export function onTap(id: string, handler: () => void): void {
  byId(id).addEventListener('click', handler);
}

/** Restarts a CSS animation, even if it is still running. */
export function replayAnimation(element: HTMLElement, className: string): void {
  element.classList.remove(className);
  // Reading a size makes the browser notice that the class was gone.
  void element.offsetWidth;
  element.classList.add(className);
}

/**
 * Fills in all fixed texts. In index.html, data-text="play" marks an element whose content is
 * translated, and data-label="pause" one whose screen reader label is.
 */
export function applyTexts(texts: Texts): void {
  for (const element of document.querySelectorAll<HTMLElement>('[data-text]')) {
    element.textContent = texts[element.dataset.text as PlainText];
  }
  for (const element of document.querySelectorAll<HTMLElement>('[data-label]')) {
    element.setAttribute('aria-label', texts[element.dataset.label as PlainText]);
  }
}

/** Connects the close button, and closes the dialog on a tap outside of it. */
export function prepareDialog(dialog: HTMLDialogElement): void {
  dialog.querySelector('[data-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    // The dark area around the dialog counts as the dialog element itself.
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    const isInside =
      event.clientX >= box.left &&
      event.clientX <= box.right &&
      event.clientY >= box.top &&
      event.clientY <= box.bottom;
    if (!isInside) dialog.close();
  });
}
