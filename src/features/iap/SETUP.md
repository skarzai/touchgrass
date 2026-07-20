# Leaf shop — IAP setup

Roadmap for turning the stubbed shop into a working purchase flow.
Total wall time: 2-3 dev days + 1-2 days for Apple review.

## Phase 1 — App Store Connect (you, ~30 min)

In App Store Connect, **My Apps → TouchGrass → Monetization → In-App Purchases → Manage**:

Create 4 **Consumable** products (NOT auto-renewable subscriptions — those have stricter rules):

| Reference name | Product ID | Price tier | Display name |
|---|---|---|---|
| 100 Leaves | `com.safee.TouchGrass.leaves.100` | Tier 1 ($0.99) | 100 Leaves 🍃 |
| 500 Leaves | `com.safee.TouchGrass.leaves.500` | Tier 4 ($3.99) | 500 Leaves 🌿 |
| 1500 Leaves | `com.safee.TouchGrass.leaves.1500` | Tier 10 ($9.99) | 1500 Leaves 🌳 |
| 5000 Leaves | `com.safee.TouchGrass.leaves.5000` | Tier 25 ($24.99) | 5000 Leaves 🪴 |

For each product:
- Add a screenshot (the shop UI tile is fine)
- Set a localized description ("Speeds up planting and unlocks rare seeds in The Market.")
- Submit each one for review with the next app build

The product IDs above match `LEAF_PRODUCTS` in `leafShop.ts` — if you change them in
App Store Connect, change them in code too.

## Phase 2 — Library install (~1 hour)

```bash
npm install --save react-native-iap
cd ios && bundle exec pod install
```

Add the `In-App Purchase` capability to the BrainRot target:
- Xcode → BrainRot → Signing & Capabilities → `+ Capability` → In-App Purchase

Verify the entitlements file picked it up:
```xml
<key>com.apple.developer.in-app-payments</key>
<array/>  <!-- merchant IDs go here only for Apple Pay, not for IAP -->
```

(For pure IAP consumables, just enabling the capability is enough — no merchant ID needed.)

## Phase 3 — Replace the stub (~half a day)

Open `src/features/iap/leafShop.ts` and replace the four stubbed functions:

```ts
import RNIap, {
  type Product,
  type Purchase,
  purchaseUpdatedListener,
  purchaseErrorListener,
} from 'react-native-iap';

// fetchProducts:
const skus = LEAF_PRODUCTS.map(p => p.id);
const storekitProducts = await RNIap.getProducts({skus});
return LEAF_PRODUCTS.map(p => {
  const remote = storekitProducts.find(sk => sk.productId === p.id);
  return {
    ...p,
    priceUsd: remote?.localizedPrice ?? p.priceUsd,
  };
});

// purchaseLeaves:
return new Promise(resolve => {
  const purchaseUpdate = purchaseUpdatedListener(async (purchase: Purchase) => {
    // Validate receipt (server-side ideally; for v1, trust StoreKit)
    const product = LEAF_PRODUCTS.find(p => p.id === purchase.productId);
    if (product) {
      grantLeaves(product.leaves, 'iap');
      await RNIap.finishTransaction({purchase, isConsumable: true});
      purchaseUpdate.remove();
      purchaseError.remove();
      resolve({ok: true, leavesGranted: product.leaves, productId: purchase.productId});
    }
  });
  const purchaseError = purchaseErrorListener(err => {
    purchaseUpdate.remove();
    purchaseError.remove();
    if (err.code === 'E_USER_CANCELLED') {
      resolve({ok: false, reason: 'cancelled'});
    } else {
      resolve({ok: false, reason: 'error', message: err.message});
    }
  });
  RNIap.requestPurchase({sku: productId});
});

// isShopAvailable:
return Platform.OS === 'ios';  // bump to true once initialization is verified
```

Don't forget to call `RNIap.initConnection()` once at app launch and
`RNIap.endConnection()` on app teardown — handle those in `App.tsx`.

## Phase 4 — Receipt validation (production-readiness, ~half a day)

For v1 we trust StoreKit's `purchaseUpdatedListener`. That's fine for
soft-launch but exposes the app to refund fraud (user buys 5000 leaves,
refunds via Apple, keeps the leaves). For real production:

1. Capture `purchase.transactionReceipt` (base64 string)
2. POST it to a tiny Cloudflare Worker / Vercel Function
3. Worker calls Apple's `/verifyReceipt` endpoint with shared secret
4. On success, return signed grant; on failure, return error
5. Client only credits leaves on signed-grant response

For TouchGrass v1 — skip server validation. Add it before the app gets
real revenue volume.

## Phase 5 — Shop UI

`LeafShopModal.tsx` (TODO — to be drafted) should:
- Show 4 product tiles with `localizedPrice`, `leaves` count, badge
- Disable buy buttons when `isShopAvailable() === false` (show "Coming soon")
- "Restore Purchases" button at the bottom (REQUIRED by App Review)
- Open from Garden tab "Buy Leaves" CTA next to the leaf counter
- Show success animation + confetti on grant
- Error handling: distinguish cancelled (silent) from error (alert)

## Phase 6 — Apple review compliance checklist

Before submitting:
- [ ] Privacy policy mentions IAP and that no personal data is sent for purchases
- [ ] App description mentions "Offers In-App Purchases"
- [ ] All purchases tagged as Consumable in App Store Connect
- [ ] "Restore Purchases" button visible on the shop screen
- [ ] No use of "real money" / "buy" language outside the actual purchase button
  (Apple wants "Get" or "Purchase Coins" framing — never "Pay $X")
- [ ] Shop UI explains what leaves do (avoids "vague consumable" rejection)
- [ ] App still functions without IAP (rejection class: "consumables required to use core features")

The last bullet is the trickiest — leaves are the core garden currency.
Mitigate by:
1. Generous free leaves (focus sessions = 5 leaves, daily 1 leaf check-in)
2. IAP is a SHORTCUT, not a paywall
3. Document this in the App Review notes when submitting

## Phase 7 — Soft-launch checklist

- [ ] Test in sandbox (App Store Connect → Users and Access → Sandbox Testers)
- [ ] Verify each tier purchases and grants correctly
- [ ] Test cancel flow (no leaves granted, no error toast)
- [ ] Test interrupted purchase (kill app mid-purchase, re-launch — pending should resolve)
- [ ] Test restore on a fresh install (consumables won't restore but the button shouldn't crash)
- [ ] Verify analytics fire `purchase_completed` events
