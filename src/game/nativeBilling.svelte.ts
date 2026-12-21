import { Capacitor } from '@capacitor/core';
import { NativePurchases, PURCHASE_TYPE } from '@capgo/native-purchases';
import { ALL_SKUS, registerNativeBillingAdapter, setNativeLocalizedPrices } from './billing';
import { cosmetics } from './cosmetics.svelte';

let started = false;

/** Reactive live store catalog status so Blessings.svelte updates instantly when Google Play / StoreKit responds. */
export const nativeStore = $state({
  ready: false,
  prices: {} as Record<string, string>,
  availableSkus: new Set<string>(),
});

async function refreshCatalog(): Promise<number> {
  try {
    const { products } = await NativePurchases.getProducts({
      productIdentifiers: ALL_SKUS,
      productType: PURCHASE_TYPE.INAPP,
    });
    const nextPrices: Record<string, string> = {};
    const nextSkus = new Set<string>();
    for (const p of products) {
      const id = p.identifier;
      nextSkus.add(id);
      if (p.priceString) nextPrices[id] = p.priceString;
    }
    if (nextSkus.size > 0) {
      nativeStore.prices = { ...nativeStore.prices, ...nextPrices };
      nativeStore.availableSkus = nextSkus;
      nativeStore.ready = true;
      setNativeLocalizedPrices(nextPrices);
    }
    return nextSkus.size;
  } catch {
    return 0;
  }
}

/**
 * Direct native IAP bridge for Google Play Billing (Android) & Apple StoreKit 2 (iOS).
 * Zero third-party accounts, zero API keys, zero middleman fees.
 * Automatically activates paid Blessings as soon as Google Play / App Store returns active products.
 */
export async function initNativeBilling(pastorName: string): Promise<void> {
  if (started || !Capacitor.isNativePlatform()) return;
  started = true;

  try {
    const { isBillingSupported } = await NativePurchases.isBillingSupported();
    if (!isBillingSupported) return;

    registerNativeBillingAdapter({
      async purchase(sku: string) {
        try {
          if (!nativeStore.availableSkus.has(sku)) await refreshCatalog();
          if (!nativeStore.availableSkus.has(sku)) {
            return { ok: false, error: 'This item is not active in the store yet. Please try again shortly.' };
          }
          await NativePurchases.purchaseProduct({
            productIdentifier: sku,
            productType: PURCHASE_TYPE.INAPP,
            quantity: 1,
            isConsumable: false,
            autoAcknowledgePurchases: true,
          });
          return { ok: true };
        } catch (err: unknown) {
          const msg = (err as { message?: string })?.message || '';
          const lower = msg.toLowerCase();
          const cancelled = lower.includes('cancel') || lower.includes('user_canceled');
          return {
            ok: false,
            cancelled,
            error: cancelled ? undefined : msg || 'Store purchase could not be completed.',
          };
        }
      },

      async restore() {
        try {
          await NativePurchases.restorePurchases().catch(() => {});
          const { purchases } = await NativePurchases.getPurchases({
            productType: PURCHASE_TYPE.INAPP,
          });
          const skus = Array.from(new Set(purchases.map((tx) => tx.productIdentifier).filter(Boolean)));
          return { ok: true, skus };
        } catch (err: unknown) {
          const msg = (err as { message?: string })?.message;
          return { ok: false, skus: [], error: msg || 'Could not contact the store to restore purchases.' };
        }
      },
    });

    // Listen for StoreKit 2 deferred/Ask-to-Buy completions on iOS
    if (Capacitor.getPlatform() === 'ios') {
      void NativePurchases.addListener('transactionUpdated', (tx) => {
        if (tx.productIdentifier) cosmetics.grantBySku(tx.productIdentifier, pastorName, true);
      }).catch(() => {});
    }

    await refreshCatalog();

    // Silently rehydrate previously purchased non-consumables on fresh install / device transfer
    try {
      const { purchases } = await NativePurchases.getPurchases({
        productType: PURCHASE_TYPE.INAPP,
      });
      for (const tx of purchases) {
        if (tx.productIdentifier) cosmetics.grantBySku(tx.productIdentifier, pastorName, true);
      }
    } catch {
      // ignore offline launch
    }
  } catch {
    started = false;
  }
}
