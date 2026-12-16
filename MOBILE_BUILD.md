# Non-Prophet — Mobile Build Guide (Android & iOS via Capacitor)

Non-Prophet is wrapped with **Capacitor** (`com.jeffvaccaro.nonprophet`, App Name: **Non-Prophet**) with native **Haptics**, **Local Push Notifications** (offline collection reminders), **Dark Status Bar**, and **Safe-Area Insets** already wired in (`src/game/native.ts` & `capacitor.config.ts`).

---

## Quick Commands

| Command | What it does |
|---|---|
| `npm run cap:sync` | Runs `vite build` and copies `dist/` + plugin config into both `android/` and `ios/` |
| `npm run cap:android` | Builds, syncs, and opens `android/` in **Android Studio** |
| `npm run cap:ios` | Builds, syncs, and opens `ios/` in **Xcode** (macOS) |

---

## Building for Android (Windows / macOS)

1. Install **Android Studio** (includes Android SDK & Gradle).
2. Create a local `.env` with your live Supabase vars (matching your GitHub Actions vars) before running `npm run cap:sync`:
   ```env
   VITE_SUPABASE_URL=https://kxxrqfutsazddegvzjoi.supabase.co
   VITE_SUPABASE_ANON_KEY=<your_publishable_key>
   ```
3. Run:
   ```bash
   npm run cap:android
   ```
4. In Android Studio: wait for Gradle sync, pick an Emulator or plugged-in Android phone, and click **▶ Run** (or **Build → Generate Signed App Bundle / APK** for Google Play Console).

---

## Building for iOS (macOS + Xcode)

1. On a Mac with **Xcode** (and CocoaPods/SPM) installed, pull this repo and run:
   ```bash
   npm ci
   npm run cap:ios
   ```
2. In Xcode: select the `App` target → **Signing & Capabilities** → pick your Apple Developer Team → press **▶ Run** on Simulator or iPhone (or **Product → Archive** to upload to TestFlight / App Store Connect).

---

## Store Submission Checklist

- **App Icons & Splash Screens:** Generate 1024×1024 app icon (golden Art Deco sunburst star-and-halo on `#14110f`) using `@capacitor/assets` (`npx capacitor-assets generate`).
- **In-App Purchases:** See [backend/MONETIZATION.md](./backend/MONETIZATION.md) for the canonical SKUs (`np_bundle_all`, `np_halo_neon`, etc.) and `registerNativeBillingAdapter()` hook in `src/game/billing.ts`. **Restore Purchases** is already built into the Blessings Store (Apple Guideline 3.1.1).
- **Content & Tone:** Universal spiritual-empire satire with zero real scripture citations and zero Christian-specific crosses — clean for Apple App Store & Google Play review.
