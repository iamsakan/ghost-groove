/** The address of the game itself, without a challenge in it. */
export function homeUrl(): string {
  return window.location.origin + window.location.pathname;
}

/**
 * Opens the share sheet of the phone. Where there is none, the text is copied instead.
 * Returns true if it was copied, so the button can say so.
 */
export async function shareOrCopy(text: string, url = homeUrl()): Promise<boolean> {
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

/**
 * Shares a picture through the share sheet. Where files cannot be shared, such as on most
 * computers, the picture is downloaded instead. Returns true if it was downloaded.
 */
export async function shareOrDownload(file: File): Promise<boolean> {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return false;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return false;
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  // The download needs the address a moment longer than the click.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
}
