# Non-Prophet — Monetization & Store Flip Guide

Non-Prophet ships with a unified billing layer (`src/game/billing.ts`) that runs cleanly in **Free Preview Mode** until you add real checkout links or native App Store / Google Play IDs.

## Canonical Non-Consumable SKUs

| SKU | Item | Suggested Price |
|---|---|---|
| `np_bundle_all` | All-Access Mega-Steward Bundle (unlocks all 8 items) | **$3.99** |
| `np_halo_neon` | Megachurch Neon Halo (20% slower Doves/Drones + bigger hitbox) | $0.99 |
| `np_halo_crown` | Televangelist Sunburst Crown (25s Soul Booms) | $1.99 |
| `np_halo_prism` | Stained-Glass Prism Halo (80% offline · 12h cap) | $1.99 |
| `np_fork_gold` | 24K Gold Pitchfork (instant Devil Mode + −20% Poach CDs) | $1.99 |
| `np_fork_chrome` | Executive Obsidian Fork (−25% Rebuke & Press CDs) | $0.99 |
| `np_theme_stained` | Midnight Stained Glass (−15% Faith decay, +15% Charisma gain) | $1.99 |
| `np_theme_velvet` | Red Velvet Auditorium (+15% Dove/Drone/VIP payouts) | $1.99 |
| `np_keepsake_thankyou` | Supporter Thank-You Note (`1×/2×` Speed toggle + certificate) | $2.99 |

---

## Option A — Flip Web Store Live with Stripe Payment Links (No Backend Required)

1. In your **Stripe Dashboard → Payment Links**, create a Payment Link for `np_bundle_all` ($3.99) and any individual SKUs you want to sell.
2. On each Payment Link's **After payment** tab, choose **Don't show confirmation page → Redirect to your website** and set the URL to:
   ```
   https://jeffvaccaro.github.io/non-prophet/?purchased=<SKU>
   ```
   Example for the All-Access Bundle:
   ```
   https://jeffvaccaro.github.io/non-prophet/?purchased=np_bundle_all
   ```
3. In your GitHub repo (**Settings → Secrets and variables → Actions → Variables**), add a repository variable named `VITE_STRIPE_LINKS` containing JSON:
   ```json
   {
     "np_bundle_all": "https://buy.stripe.com/your_bundle_link",
     "np_halo_neon": "https://buy.stripe.com/your_neon_link"
   }
   ```
4. Re-run the GitHub Pages workflow (or push a commit). The Blessings Store automatically switches from **Free Preview Mode** to **Live Checkout** for every configured SKU!

---

## Option B — Native Mobile (Apple App Store & Google Play via Capacitor)

Create the exact same non-consumable product IDs (`np_bundle_all`, `np_halo_neon`, etc.) in **App Store Connect** and **Google Play Console** (optionally via **RevenueCat**), then register the native purchase adapter via `registerNativeBillingAdapter()` from `src/game/billing.ts`. **Restore Purchases** is already wired in `Blessings.svelte` to satisfy Apple Guideline 3.1.1.
