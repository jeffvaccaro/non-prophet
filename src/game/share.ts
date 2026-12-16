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
      // User cancelled or share unsupported — fall back to clipboard
    }
  }
  return (await copyText(text)) ? 'copied' : 'failed';
}
