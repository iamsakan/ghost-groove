/**
 * Opens the share sheet of the phone. Where there is none, the text is copied instead.
 * Returns true if it was copied, so the button can say so.
 */
export async function shareOrCopy(text: string): Promise<boolean> {
  const url = window.location.origin + window.location.pathname;
  if (navigator.share) {
    try {
      await navigator.share({ text, url });
      return false;
    } catch (error) {
      // The player closed the share sheet. That is an answer, not a problem.
      if (error instanceof DOMException && error.name === 'AbortError') return false;
    }
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    return true;
  } catch {
    return false;
  }
}
