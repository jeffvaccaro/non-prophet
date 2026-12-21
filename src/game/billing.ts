import { COSMETICS, cosmetics } from './cosmetics.svelte';
import { getDeviceId } from './leaderboard';

export type BillingMode = 'native' | 'stripe' | 'preview';

export const BUNDLE_SKU = 'np_bundle_all';
export const BUNDLE_PRICE = '$3.99';
export const ALL_SKUS: string[] = [
  BUNDLE_SKU,
  ...COSMETICS.map((c) => c.sku).filter((s): s is string => Boolean(s)),
];

export interface NativeBillingAdapter {
  purchase(sku: string): Promise<{ ok: boolean; cancelled?: boolean; error?: string }>;
  restore(): Promise<{ ok: boolean; skus: string[]; error?: string }>;
}

let nativeAdapter: NativeBillingAdapter | null = null;
let nativeLocalizedPrices: Record<string, string> = {};

/** Registered by the Capacitor RevenueCat bridge for Apple StoreKit 2 / Google Play Billing. */
export function registerNativeBillingAdapter(adapter: NativeBillingAdapter) {
  nativeAdapter = adapter;
}

/** Populate localized currency strings returned by App Store / Google Play (e.g. "$0.99", "€0,99"). */
export function setNativeLocalizedPrices(prices: Record<string, string>) {
  nativeLocalizedPrices = { ...nativeLocalizedPrices, ...prices };
}

export function getLocalizedPrice(sku: string, fallback: string): string {
  return nativeLocalizedPrices[sku] || fallback;
}

/** True when running on native mobile AND a RevenueCat key for this platform was compiled in. */
export function isNativeStoreConfigured(): boolean {
  if (!isNativePlatform()) return false;
  const cap = (window as unknown as { Capacitor?: { getPlatform?: () => string } }).Capacitor;
  const platform = cap?.getPlatform?.();
  if (platform === 'ios') return Boolean((import.meta.env.VITE_REVENUECAT_IOS_KEY as string | undefined)?.trim());
  if (platform === 'android') return Boolean((import.meta.env.VITE_REVENUECAT_ANDROID_KEY as string | undefined)?.trim());
  return false;
}

/** Parse optional VITE_STRIPE_LINKS JSON env var: {"np_bundle_all":"https://buy.stripe.com/..."} */
function loadStripeLinks(): Record<string, string> {
  const links: Record<string, string> = {};
  const raw = import.meta.env.VITE_STRIPE_LINKS as string | undefined;
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'string' && v.startsWith('https://')) links[k] = v;
      }
    } catch {
      // ignore malformed env JSON
    }
  }
  for (const item of COSMETICS) {
    if (item.sku && item.checkoutUrl && item.checkoutUrl.startsWith('https://')) {
      links[item.sku] = item.checkoutUrl;
    }
  }
  return links;
}

const STRIPE_LINKS = loadStripeLinks();

export function isNativePlatform(): boolean {
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

export function getBillingMode(): BillingMode {
  // Apple/Google compliance: NEVER fall back to Stripe external links or Free Preview inside a native app!
  if (isNativePlatform()) return 'native';
  if (Object.keys(STRIPE_LINKS).length > 0) return 'stripe';
  return 'preview';
}

export function hasCheckoutForSku(sku: string): boolean {
  if (getBillingMode() === 'native') return isNativeStoreConfigured();
  return Boolean(STRIPE_LINKS[sku]);
}

export async function purchaseSku(
  sku: string,
  pastorName: string
): Promise<{ ok: boolean; redirected?: boolean; msg: string }> {
  const mode = getBillingMode();

  // 1. Native mobile store (StoreKit / Google Play via Capacitor adapter)
  if (mode === 'native') {
    if (!nativeAdapter) {
      return { ok: false, msg: 'App Store connection is still initializing. Please try again in a moment.' };
    }
    const res = await nativeAdapter.purchase(sku);
    if (!res.ok) {
      return { ok: false, msg: res.cancelled ? 'Purchase cancelled.' : res.error || 'Purchase could not be completed.' };
    }
    const label = cosmetics.grantBySku(sku, pastorName, true);
    return { ok: true, msg: label ? `Unlocked ${label}!` : 'Purchase restored!' };
  }

  // 2. Web Stripe Payment Link (if configured for this SKU)
  const link = STRIPE_LINKS[sku];
  if (link) {
    const sep = link.includes('?') ? '&' : '?';
    const url = `${link}${sep}client_reference_id=${encodeURIComponent(getDeviceId())}`;
    window.location.href = url;
    return { ok: true, redirected: true, msg: 'Redirecting to secure Stripe checkout…' };
  }

  // 3. Free Preview Mode fallback (so friends web preview stays seamless)
  const label = cosmetics.grantBySku(sku, pastorName);
  return {
    ok: Boolean(label),
    msg: label ? `Unlocked ${label} (Free Preview)!` : 'Already owned.',
  };
}

/**
 * Handle return redirect from a Stripe Payment Link success URL:
 * Configure Stripe Payment Link success URL as:
 *   https://jeffvaccaro.github.io/non-prophet/?purchased=<sku>
 */
export function handleBillingReturnUrl(pastorName: string): string | null {
  try {
    const params = new URLSearchParams(location.search);
    const sku = params.get('purchased')?.trim();
    if (!sku) return null;
    const label = cosmetics.grantBySku(sku, pastorName, true);
    params.delete('purchased');
    const clean = params.toString();
    const nextUrl = `${location.pathname}${clean ? `?${clean}` : ''}${location.hash}`;
    history.replaceState(null, '', nextUrl);
    return label ? `✨ Thank you for supporting Non-Prophet! Unlocked ${label}.` : null;
  } catch {
    return null;
  }
}

/** Required by Apple App Store & Google Play guidelines: restore prior non-consumable IAPs. */
export async function restorePurchases(pastorName: string): Promise<{ ok: boolean; msg: string }> {
  if (getBillingMode() === 'native') {
    if (!nativeAdapter) return { ok: false, msg: 'App Store connection is still initializing. Please try again.' };
    const res = await nativeAdapter.restore();
    if (!res.ok) return { ok: false, msg: res.error || 'Could not contact the store to restore purchases.' };
    let restored = 0;
    for (const sku of res.skus) {
      if (cosmetics.grantBySku(sku, pastorName, true)) restored++;
    }
    return {
      ok: true,
      msg: restored > 0 ? `✓ Restored ${restored} Blessing${restored === 1 ? '' : 's'}!` : '✓ Store checked — all owned Blessings are already active.',
    };
  }

  const paidCount = cosmetics.paidOwnedCount;
  if (paidCount > 0) {
    return {
      ok: true,
      msg: `✓ Verified ${paidCount} active Blessing${paidCount === 1 ? '' : 's'} on this device.`,
    };
  }
  return {
    ok: true,
    msg: 'No purchases found on this browser. Use Settings (🔊) → Import Backup to move a web profile.',
  };
}
