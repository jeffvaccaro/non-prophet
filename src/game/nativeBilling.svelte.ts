import { Capacitor } from '@capacitor/core';
import { NativePurchases, PURCHASE_TYPE, type Transaction } from '@capgo/native-purchases';
import { ALL_SKUS, registerNativeBillingAdapter, setNativeLocalizedPrices } from './billing';
import { cosmetics } from './cosmetics.svelte';

let started = false;
let latestPastorName = 'Pastor';

/** Reactive live store catalog status so Blessings.svelte updates instantly when Google Play / StoreKit responds. */
export const nativeStore = $state({
  ready: false,
  prices: {} as Record<string, string>,
  availableSkus: new Set<string>(),
});

/** Verify a store transaction is actively purchased (not Android PENDING "0" and not iOS refunded/revoked). */
function isValidTransaction(tx: Partial<Transaction> | null | undefined): tx is Transaction {
  if (!tx?.productIdentifier) return false;
  if (tx.revocationDate) return false;
  if (tx.purchaseState !== undefined && tx.purchaseState !== '1') return false;
  return true;
}

/** Ensure Android non-consumables are acknowledged so Google Play never auto-refunds after 3 days. */
async function ensureAndroidAcknowledged(tx: Transaction): Promise<void> {
  if (Capacitor.getPlatform() !== 'android') return;
  if (tx.isAcknowledged === false && tx.purchaseToken) {
    await NativePurchases.acknowledgePurchase({ purchaseToken: tx.purchaseToken }).catch(() => {});
  }
}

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

/** Retry store connection & catalog load (e.g. when opening Blessings after launching offline). */
export async function ensureNativeCatalog(pastorName?: string): Promise<boolean> {
  if (pastorName) latestPastorName = pastorName;
  if (!Capacitor.isNativePlatform()) return false;
  if (!started) {
    await initNativeBilling(latestPastorName);
    return nativeStore.ready;
  }
  if (!nativeStore.ready) {
    await refreshCatalog();
  }
  return nativeStore.ready;
}

/**
 * Direct native IAP bridge for Google Play Billing (Android) & Apple StoreKit 2 (iOS).
 * Zero third-party accounts, zero API keys, zero middleman fees.
 * Automatically activates paid Blessings as soon as Google Play / App Store returns active products.
 */
export async function initNativeBilling(pastorName: string): Promise<void> {
  if (pastorName) latestPastorName = pastorName;
  if (started || !Capacitor.isNativePlatform()) return;
  started = true;

  try {
    const { isBillingSupported } = await NativePurchases.isBillingSupported();
    if (!isBillingSupported) {
      started = false;
      return;
    }

    registerNativeBillingAdapter({
      async purchase(sku: string) {
        try {
          if (!nativeStore.availableSkus.has(sku)) await refreshCatalog();
          if (!nativeStore.availableSkus.has(sku)) {
            return { ok: false, error: 'This item is not active in the store yet. Please try again shortly.' };
          }
          const tx = await NativePurchases.purchaseProduct({
            productIdentifier: sku,
            productType: PURCHASE_TYPE.INAPP,
            quantity: 1,
            isConsumable: false,
            autoAcknowledgePurchases: true,
          });
          if (tx && tx.purchaseState !== undefined && tx.purchaseState !== '1') {
            return {
              ok: false,
              error: 'Purchase is pending approval. Your Blessing will unlock automatically once confirmed.',
            };
          }
          if (tx && tx.revocationDate) {
            return { ok: false, error: 'This purchase could not be verified.' };
          }
          if (tx) await ensureAndroidAcknowledged(tx);
          return { ok: true };
        } catch (err: unknown) {
          const msg = (err as { message?: string })?.message || '';
          const lower = msg.toLowerCase();
          if (lower.includes('pending')) {
            return {
              ok: false,
              error: 'Purchase is pending approval. Your Blessing will unlock automatically once confirmed.',
            };
          }
          // @capgo/native-purchases rejects with "Purchase is not purchased" on Android cancel
          const cancelled =
            lower.includes('cancel') ||
            lower.includes('user_canceled') ||
            lower.includes('not purchased');
          return {
            ok: false,
            cancelled,
            error: cancelled ? undefined : msg || 'Store purchase could not be completed.',
          };
        }
      },

      async restore() {
        try {
          // Only call restorePurchases() on iOS (AppStore.sync). On Android, plugin v7.19.3 leaves
          // its internal BillingClient semaphore open in restorePurchases(), whereas getPurchases()
          // queries Google Play directly and closes cleanly.
          if (Capacitor.getPlatform() === 'ios') {
            await NativePurchases.restorePurchases().catch(() => {});
          }
          const { purchases } = await NativePurchases.getPurchases({
            productType: PURCHASE_TYPE.INAPP,
          });
          const valid = purchases.filter(isValidTransaction);
          for (const tx of valid) {
            await ensureAndroidAcknowledged(tx);
          }
          const skus = Array.from(new Set(valid.map((tx) => tx.productIdentifier)));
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
        if (isValidTransaction(tx)) {
          cosmetics.grantBySku(tx.productIdentifier, latestPastorName, true, true);
        }
      }).catch(() => {});
    }

    await refreshCatalog();

    // Silently rehydrate previously purchased non-consumables on fresh install / device transfer
    try {
      const { purchases } = await NativePurchases.getPurchases({
        productType: PURCHASE_TYPE.INAPP,
      });
      for (const tx of purchases) {
        if (!isValidTransaction(tx)) continue;
        await ensureAndroidAcknowledged(tx);
        cosmetics.grantBySku(tx.productIdentifier, latestPastorName, true, true);
      }
    } catch {
      // ignore offline launch
    }
  } catch {
    started = false;
  }
}
