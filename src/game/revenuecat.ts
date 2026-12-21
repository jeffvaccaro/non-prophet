import { Capacitor } from '@capacitor/core';
import {
  LOG_LEVEL,
  PRODUCT_CATEGORY,
  PURCHASES_ERROR_CODE,
  Purchases,
  type PurchasesStoreProduct,
} from '@revenuecat/purchases-capacitor';
import {
  ALL_SKUS,
  isNativeStoreConfigured,
  registerNativeBillingAdapter,
  setNativeLocalizedPrices,
} from './billing';
import { cosmetics } from './cosmetics.svelte';
import { getDeviceId } from './leaderboard';

let started = false;
const productMap = new Map<string, PurchasesStoreProduct>();

function getApiKey(): string {
  const platform = Capacitor.getPlatform();
  const key =
    platform === 'ios'
      ? (import.meta.env.VITE_REVENUECAT_IOS_KEY as string | undefined)
      : platform === 'android'
        ? (import.meta.env.VITE_REVENUECAT_ANDROID_KEY as string | undefined)
        : '';
  return (key ?? '').trim();
}

async function fetchCatalog(): Promise<void> {
  try {
    const { products } = await Purchases.getProducts({
      productIdentifiers: ALL_SKUS,
      type: PRODUCT_CATEGORY.NON_SUBSCRIPTION,
    });
    const prices: Record<string, string> = {};
    for (const p of products) {
      // On Android, RevenueCat may return "<productId>:<basePlanId>" — index by both exact & base ID.
      const baseId = p.identifier.split(':')[0];
      productMap.set(p.identifier, p);
      productMap.set(baseId, p);
      if (p.priceString) {
        prices[p.identifier] = p.priceString;
        prices[baseId] = p.priceString;
      }
    }
    if (Object.keys(prices).length > 0) setNativeLocalizedPrices(prices);
  } catch {
    // Store offline or products still propagating in Play Console / App Store Connect
  }
}

/**
 * Initialize RevenueCat native IAP bridge on Android / iOS when API keys are configured.
 * Safe no-op on web and in Free-only / debug sideload builds without RevenueCat keys.
 */
export async function initNativeBilling(pastorName: string): Promise<void> {
  if (started || !Capacitor.isNativePlatform() || !isNativeStoreConfigured()) return;
  const apiKey = getApiKey();
  if (!apiKey) return;
  started = true;

  try {
    if (import.meta.env.DEV) {
      await Purchases.setLogLevel({ level: LOG_LEVEL.DEBUG }).catch(() => {});
    }
    await Purchases.configure({
      apiKey,
      appUserID: getDeviceId(),
    });

    registerNativeBillingAdapter({
      async purchase(sku: string) {
        try {
          if (!productMap.has(sku)) await fetchCatalog();
          const product = productMap.get(sku);
          if (!product) {
            return { ok: false, error: 'This item is not yet active in the store. Please try again shortly.' };
          }
          await Purchases.purchaseStoreProduct({ product });
          return { ok: true };
        } catch (err: unknown) {
          const e = err as { code?: string; userCancelled?: boolean; message?: string };
          const cancelled =
            Boolean(e?.userCancelled) || e?.code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR;
          return {
            ok: false,
            cancelled,
            error: cancelled ? undefined : e?.message || 'Store purchase could not be completed.',
          };
        }
      },

      async restore() {
        try {
          const { customerInfo } = await Purchases.restorePurchases();
          const skus = (customerInfo.allPurchasedProductIdentifiers ?? []).map((id) => id.split(':')[0]);
          return { ok: true, skus };
        } catch (err: unknown) {
          const e = err as { message?: string };
          return { ok: false, skus: [], error: e?.message || 'Could not contact the store to restore purchases.' };
        }
      },
    });

    await fetchCatalog();

    // Silently sync any previously owned non-consumables on fresh installs / device transfers
    try {
      const { customerInfo } = await Purchases.getCustomerInfo();
      const owned = (customerInfo.allPurchasedProductIdentifiers ?? []).map((id) => id.split(':')[0]);
      for (const sku of owned) {
        cosmetics.grantBySku(sku, pastorName, true);
      }
    } catch {
      // ignore offline launch
    }
  } catch {
    started = false;
  }
}
