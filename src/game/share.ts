/**
 * Cross-platform clipboard & share helper (safe for web, iOS WKWebView, and Android WebView).
 * Never calls window.prompt(), which fails or blocks poorly inside native WebViews.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

/** Share via native OS share sheet when available (mobile WebView / iOS / Android), otherwise copy to clipboard. */
export async function shareOrCopy(text: string, title = 'Non-Prophet'): Promise<'shared' | 'copied' | 'failed'> {
  const nav = navigator as Navigator & { share?: (data: { title?: string; text?: string }) => Promise<void> };
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  if (cap?.isNativePlatform?.() && typeof nav.share === 'function') {
    try {
      await nav.share({ title, text });
      return 'shared';
    } catch {
      // User cancelled or share unsupported; fall back to clipboard
    }
  }
  return (await copyText(text)) ? 'copied' : 'failed';
}

/** Share a generated PNG card via OS share sheet when supported, else download the PNG + copy fallback caption. */
export async function shareImageCard(
  blob: Blob,
  filename: string,
  title: string,
  fallbackText: string
): Promise<'shared' | 'downloaded' | 'failed'> {
  const file = new File([blob], filename, { type: 'image/png' });
  const nav = navigator as Navigator & {
    share?: (data: { title?: string; text?: string; files?: File[] }) => Promise<void>;
    canShare?: (data: { files?: File[] }) => boolean;
  };
  if (typeof nav.share === 'function' && (!nav.canShare || nav.canShare({ files: [file] }))) {
    try {
      await nav.share({ title, text: fallbackText, files: [file] });
      return 'shared';
    } catch (err) {
      // If the user explicitly dismissed the native share sheet, don't force a stray download.
      if (err instanceof DOMException && err.name === 'AbortError') return 'failed';
    }
  }
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    void copyText(fallbackText);
    return 'downloaded';
  } catch {
    return (await copyText(fallbackText)) ? 'downloaded' : 'failed';
  }
}
