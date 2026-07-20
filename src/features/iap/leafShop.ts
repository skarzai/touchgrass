// ─── Leaf Shop — IAP API surface ─────────────────────────────────────────────
//
// This module is the SHIM the rest of the app codes against. It defines the
// product catalog, the purchase / restore methods, and the leaf-granting
// hand-off into GardenGrid. Today the implementation is a stub that returns
// `unsupported` everywhere — flipping it on requires:
//
//   1. `npm install --save react-native-iap` + `pod install`
//   2. Configure 4 consumable products in App Store Connect
//      (see ./SETUP.md for the exact product IDs and pricing tiers)
//   3. Replace the stub implementation in `purchaseLeaves()` and
//      `restorePurchases()` with the real react-native-iap calls.
//
// The shape below is what the SHOP UI (LeafShopModal.tsx) calls into. By
// keeping it stable across the stub→real transition, we can ship the UI
// today (gracefully degraded) and turn the IAP on once App Store Connect
// products clear review.

import {GardenGrid} from '../garden/gardenGridState';

/**
 * Leaf product tiers. Each tier maps to a consumable IAP product in
 * App Store Connect. Product IDs are stable strings used by both
 * StoreKit and our analytics.
 */
export interface LeafProduct {
  id: string;             // App Store Connect product ID
  leaves: number;         // Number of leaves granted on successful purchase
  priceUsd: string;       // Display-only fallback (real localized price comes from StoreKit)
  badge?: 'best_value' | 'most_popular';
  emoji: string;
}

export const LEAF_PRODUCTS: LeafProduct[] = [
  {
    id: 'com.safee.TouchGrass.leaves.100',
    leaves: 100,
    priceUsd: '$0.99',
    emoji: '🍃',
  },
  {
    id: 'com.safee.TouchGrass.leaves.500',
    leaves: 500,
    priceUsd: '$3.99',
    badge: 'most_popular',
    emoji: '🌿',
  },
  {
    id: 'com.safee.TouchGrass.leaves.1500',
    leaves: 1500,
    priceUsd: '$9.99',
    emoji: '🌳',
  },
  {
    id: 'com.safee.TouchGrass.leaves.5000',
    leaves: 5000,
    priceUsd: '$24.99',
    badge: 'best_value',
    emoji: '🪴',
  },
];

export type PurchaseResult =
  | {ok: true; leavesGranted: number; productId: string}
  | {ok: false; reason: 'cancelled' | 'unsupported' | 'pending' | 'error'; message?: string};

/**
 * Fetch product metadata (localized price, etc.) from StoreKit. The
 * stub returns the static catalog; the real implementation queries
 * react-native-iap and merges in `localizedPrice` and `currency`.
 */
export async function fetchProducts(): Promise<LeafProduct[]> {
  // STUB: replace with `await RNIap.getProducts({skus: LEAF_PRODUCTS.map(p => p.id)})`
  return LEAF_PRODUCTS;
}

/**
 * Initiate a purchase. Always settles — never throws — so the UI can
 * just check `ok` and surface a single dialog.
 */
export async function purchaseLeaves(productId: string): Promise<PurchaseResult> {
  const product = LEAF_PRODUCTS.find(p => p.id === productId);
  if (!product) {
    return {ok: false, reason: 'error', message: 'Unknown product'};
  }

  // STUB. When real:
  //   1. await RNIap.requestPurchase({sku: productId})
  //   2. Listen for purchaseUpdatedListener
  //   3. Validate receipt (Apple sandbox vs production)
  //   4. Call grantLeaves(product.leaves)
  //   5. Call RNIap.finishTransaction(purchase, isConsumable: true)
  return {ok: false, reason: 'unsupported', message: 'IAP not yet enabled'};
}

/**
 * Apple requires a "Restore Purchases" button on every IAP screen.
 * For consumables this restores nothing (consumables are one-shot by
 * design), but the button must exist or App Review will reject.
 *
 * If we add non-consumable products later (e.g. "Pro" subscription,
 * permanent accessories), this is where they'd be re-granted.
 */
export async function restorePurchases(): Promise<{
  ok: boolean;
  restoredCount: number;
}> {
  // STUB: replace with `await RNIap.getAvailablePurchases()` then re-grant.
  return {ok: true, restoredCount: 0};
}

/**
 * Hand-off into the garden state. Single-source-of-truth for granting
 * leaves so analytics, achievements, and audit logs can hook here later.
 */
export function grantLeaves(count: number, source: 'iap' | 'reward' = 'iap'): number {
  if (count <= 0) return 0;
  const updated = GardenGrid.awardLeaves(count);
  // Future: log {source, count, timestamp} to a purchases table for
  // refund-handling and parental-control reports.
  return updated.leaves ?? 0;
}

/**
 * True when StoreKit is available and configured. The shop UI uses
 * this to gate the buy buttons (showing a "coming soon" state when
 * false) and to skip the purchase listeners on Android until parity.
 */
export function isShopAvailable(): boolean {
  // STUB: when real, check Platform.OS === 'ios' && RNIap is initialized.
  return false;
}
