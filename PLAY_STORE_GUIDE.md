# Non-Prophet — Google Play Store Launch Guide

Everything in this repo is pre-configured for **Google Play Console** submission (`applicationId: com.jeffvaccaro.nonprophet`, Capacitor 7 Android wrapper, hosted Privacy Policy, and release `.aab` signing hooks).

---

## 1. One-Time Prerequisites
1. **Google Play Console Developer Account** (\$25 one-time registration at https://play.google.com/console).
2. **Android Studio** (or JDK 17+ with `keytool` and Android SDK CLI) installed locally if building the signed `.aab` on your machine — **OR** add the keystore secrets to GitHub Actions to build signed `.aab` bundles in the cloud.

---

## 2. Generate Your Upload Keystore (Do Once, Back Up Safely!)
Run this in PowerShell (outside the repo, e.g. `C:\Users\jeffv\non-prophet-upload-key.jks`):

```powershell
keytool -genkey -v `
  -keystore C:\Users\jeffv\non-prophet-upload-key.jks `
  -keyalg RSA -keysize 2048 -validity 10000 `
  -alias nonprophet-upload
```

> **IMPORTANT:** Keep the `.jks` file and passwords in a password manager (e.g. 1Password/Bitwarden). Never commit them to Git — `.gitignore` already blocks `*.jks`, `*.keystore`, and `android/keystore.properties`.

Create `android/keystore.properties` (gitignored):
```properties
storeFile=C:/Users/jeffv/non-prophet-upload-key.jks
storePassword=YOUR_STORE_PASSWORD
keyAlias=nonprophet-upload
keyPassword=YOUR_KEY_PASSWORD
```

---

## 3. Build the Signed Android App Bundle (`.aab`)
Google Play requires `.aab` (not `.apk`) for all new apps:

```powershell
npm run check
npm run cap:sync
cd android
.\gradlew bundleRelease
```

Your signed bundle will be at:
`android\app\build\outputs\bundle\release\app-release.aab`

*(Before each Play Store upload, bump `versionCode` by +1 and update `versionName` in `android/app/build.gradle`.)*

---

## 4. Store Listing Assets & Copy (Ready to Paste)
- **App Name:** `Non-Prophet`
- **Short Description (≤ 80 chars):**
  `Build a satirical spiritual empire from a strip mall to a global mega-campus.`
- **Full Description:**
  > Start with twelve folding chairs in a strip-mall storefront and preach your way to a global mega-campus in **Non-Prophet** — a sharp, satirical idle/clicker game about the business of big-stage charisma.
  >
  > - **Build & Grow:** Upgrade from folding chairs to wooden pews, concert lighting, stage pyro, TV networks, and a full staff of auto-preachers.
  > - **Press Your Luck Weekly Messages:** Read the crowd, dodge Whammies, push for double-or-nothing Encores, and land Miracles to win back lost souls.
  > - **3-Track Board Goals & Live Moments:** Chase 48+ goals, survive Hot Mics and Standing Ovations, snipe swooping drones and doves, and build ×5 Fervor combos.
  > - **The Gatekeeper's Final Audit:** Unlock 17+ endings based on what you *actually* did — community programs funded, scandals dodged, and choices made.
  > - **Play The Adversary (2:00 Devil Heist) & Live Leaderboards:** Compete globally or in Private Friend Groups on Souls Saved, Real Deals, and live ⚡ Boom Clicks.
- **Category:** `Games → Simulation` (or `Casual`)
- **App Icon (512×512 PNG):** `android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png` (or source icon in repo)
- **Feature Graphic (1024×500):** `public/art/play-feature-graphic.jpg`
- **Screenshots:** Take 4–6 vertical screenshots on your Galaxy S24 Ultra (Sanctuary Stage with pyro/lights, Press Your Luck Sermon board, 3-Track Goals Drawer, Devil Mode 2:00 Heist, Live Leaderboard, Gatekeeper Ending).
- **Privacy Policy URL:** `https://jeffvaccaro.github.io/non-prophet/privacy.html`

---

## 5. Google Play Console Declarations
- **Data Safety:**
  - *Does your app collect or share user data?* **Yes** (optional cloud leaderboard submissions).
  - *Data types:* **App info & performance / Device or other IDs** (anonymous random `np_...` device ID, used for App Functionality — leaderboard ownership & anti-spam cooldowns; encrypted in transit via HTTPS; not shared with advertisers).
  - *Data deletion:* Users can clear local data via in-game Reset or request leaderboard row deletion via the contact link in `privacy.html`.
- **Ads:** **No, my app does not contain ads.**
- **Content Rating (IARC):** Teen / 12+ (mild satirical humor, simulated risk/chance sermons with no real-money gambling, optional in-app purchases).
- **Sound Previews:** Automatically hidden in production builds (`import.meta.env.DEV` gated in `Header.svelte`), so players experience all sermon reactions and Easter egg music as a genuine surprise.

---

## 6. In-App Purchases (Google Play Billing)
- Currently `src/game/billing.ts` safely disables Stripe/Preview fallbacks on native mobile builds so the app passes store review cleanly even before IAP SKUs are activated.
- When ready to turn on live paid Blessings Store IAPs on Google Play:
  1. Create **One-time products** in Play Console matching the SKU IDs in `src/game/billing.ts` (including the `bundle_all_access` \$3.99 pack).
  2. Install `@revenuecat/purchases-capacitor` (recommended — handles both Google Play Billing v7 and iOS StoreKit 2 + Restore Purchases cleanly) or a Capacitor Google Play Billing plugin, and plug its `purchaseProduct()` / `restorePurchases()` into `src/game/billing.ts`.

---

## 7. Closed Testing → Production
Personal Google Play Console accounts require a **Closed Testing** track with at least **12 opted-in testers for 14 consecutive days** before unlocking Production release:
1. Upload `app-release.aab` to **Testing → Closed testing**.
2. Add 12+ friends/family Gmail addresses and share the opt-in link.
3. After 14 days of active opt-in, apply for Production access and launch!
