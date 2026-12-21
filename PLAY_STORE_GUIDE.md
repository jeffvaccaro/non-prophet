# Non-Prophet — Google Play & Apple App Store Launch Guide

Everything in this repo is pre-configured for **both** **Google Play Console** (Android `.aab`) and **Apple App Store Connect** (iOS `.ipa` via TestFlight) — including cloud-based CI builds so you **do not need Android Studio or a Mac** to publish!

- **Bundle ID / Application ID:** `com.webdad3solutionsllc.nonprophet`
- **Privacy Policy URL (live):** https://jeffvaccaro.github.io/non-prophet/privacy.html
- **Support URL (live, required by Apple):** https://jeffvaccaro.github.io/non-prophet/support.html
- **Play Feature Graphic (`1024×500`):** `public/art/play-feature-graphic.jpg`
- **iOS App Store Icon (`1024×1024` opaque RGB):** `ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`

---

## 1. LLC & Developer Accounts (One-Time Setup)
1. **Reinstate LLC to Active / Good Standing** on your state's Secretary of State portal.
2. **Confirm EIN** (old tax return / IRS CP 575, or call IRS Business line `1-800-829-4933` for a free Letter 147C).
3. **Request Free D-U-N-S Number** (after LLC is Active): https://developer.apple.com/enroll/duns-lookup/ (free, ~5–14 business days).
4. **Google Play Console Organization Account (\$25 one-time):** https://play.google.com/console — *skips the 12-tester / 14-day wait!*
5. **Apple Developer Program Organization Account (\$99/year):** https://developer.apple.com/programs/

---

## 2. Direct Native In-App Purchases (Google Play Billing + Apple StoreKit 2 — ZERO Third-Party Service!)
The app talks **directly** to Google Play Billing (Android) and Apple StoreKit 2 (iOS) via `@capgo/native-purchases` — **no RevenueCat account, no API keys, and \$0 middleman fees!**
- **Before your 9 products are active in Play Console / App Store Connect:** The app automatically runs cleanly as a **Free Edition** (zero dead buttons, zero Stripe links).
- **The instant you activate the 9 products in Google Play Console / App Store Connect:** The app automatically detects them on launch, shows live localized store currency prices, enables one-tap native checkout, and activates **🔄 Restore Purchases** — **zero rebuild required!**

### Exact 9 Non-Consumable Product SKUs (Create Identically in Play Console & App Store Connect)
| Product SKU | Type | Suggested Price | Unlocks |
| :--- | :--- | :--- | :--- |
| `np_bundle_all` | Non-Consumable | \$3.99 | All-Access Mega-Steward Bundle (everything below) |
| `np_halo_neon` | Non-Consumable | \$0.99 | Megachurch Neon Halo (+20% slower swoopers) |
| `np_halo_crown` | Non-Consumable | \$1.99 | Televangelist Sunburst Crown (+5s Soul Booms) |
| `np_halo_prism` | Non-Consumable | \$1.99 | Stained-Glass Prism Halo (80% / 12h offline cap) |
| `np_fork_gold` | Non-Consumable | \$1.99 | 24K Gold Pitchfork (instant Devil Mode + −20% raid cooldowns) |
| `np_fork_chrome` | Non-Consumable | \$0.99 | Executive Obsidian Fork (−25% Rebuke & Press cooldowns) |
| `np_theme_stained` | Non-Consumable | \$1.99 | Midnight Stained Glass (−15% faith decay, +15% charisma gain) |
| `np_theme_velvet` | Non-Consumable | \$1.99 | Red Velvet Auditorium (+15% swooper & VIP payouts) |
| `np_keepsake_thankyou` | Non-Consumable | \$2.99 | Supporter Thank-You Note (1×/2× game speed + certificate) |

---

## 3. Google Play Store — Cloud Signed Release (`.aab`)

### A. Generate Your Upload Keystore Once (Back Up Safely!)
Run in PowerShell (outside the repo, e.g. `C:\Users\jeffv\non-prophet-upload-key.jks`):
```powershell
keytool -genkey -v `
  -keystore C:\Users\jeffv\non-prophet-upload-key.jks `
  -keyalg RSA -keysize 2048 -validity 10000 `
  -alias nonprophet-upload
```
Convert it to Base64 for GitHub Secrets:
```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\Users\jeffv\non-prophet-upload-key.jks")) | Set-Clipboard
```

### B. Add 4 GitHub Repository Secrets
Under **GitHub Repo → Settings → Secrets and variables → Actions → Secrets**:
- `ANDROID_KEYSTORE_B64` (Base64 string copied above)
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS` (`nonprophet-upload`)
- `ANDROID_KEY_PASSWORD`

### C. Build & Download Signed `.aab` in the Cloud
1. Go to **GitHub → Actions → `Build Signed Android Release (.aab)` → Run workflow**.
2. Download the `Non-Prophet-GooglePlay-AAB` artifact (`app-release.aab`).
3. Upload `app-release.aab` in **Google Play Console → Release → Production**!

---

## 4. Apple App Store — Cloud Build & TestFlight Upload (Zero Mac Needed!)

### A. Test Compilation Right Now (No Apple Account Required!)
Go to **GitHub → Actions → `Build & Upload iOS (App Store / TestFlight)` → Run workflow** with `upload_testflight` **unchecked** to verify the Xcode iOS build compiles cleanly on `macos-15`.

### B. Add 7 GitHub Repository Secrets (Once Apple Developer Account Is Active)
1. In **Apple Developer Portal → Certificates, Identifiers & Profiles**:
   - Register App ID: `com.webdad3solutionsllc.nonprophet` (enable **In-App Purchase** capability if selling Blessings).
   - Create an **Apple Distribution** certificate (export as `.p12`, Base64-encode it).
   - Create an **App Store Connect** Provisioning Profile for `com.webdad3solutionsllc.nonprophet` (download `.mobileprovision`, Base64-encode it).
2. In **App Store Connect → Users and Access → Integrations → App Store Connect API**:
   - Create a key with **App Manager** role → download the `.p8` file, note the **Key ID** and **Issuer ID**.
3. Add these 7 secrets in **GitHub Repo → Settings → Secrets → Actions**:
   - `APPLE_TEAM_ID` (10-character Team ID from Apple Developer membership page)
   - `IOS_CERT_P12_B64` (Base64 of your `.p12` distribution certificate)
   - `IOS_CERT_PASSWORD` (password you set when exporting the `.p12`)
   - `IOS_PROVISION_PROFILE_B64` (Base64 of your `.mobileprovision` file)
   - `ASC_KEY_ID` (App Store Connect API Key ID)
   - `ASC_ISSUER_ID` (App Store Connect API Issuer ID)
   - `ASC_PRIVATE_KEY` (full text contents of `AuthKey_XXXX.p8`)

### C. Push Straight to Apple TestFlight
Go to **GitHub → Actions → `Build & Upload iOS (App Store / TestFlight)` → Run workflow** with **`upload_testflight: true`**. Your signed build lands directly in **App Store Connect → TestFlight** ready for review!

---

## 5. Store Listing Copy & Declarations (Ready to Paste for Both Stores)
- **App Name:** `Non-Prophet`
- **Subtitle (Apple, ≤ 30 chars):** `Satirical Empire Idle Clicker`
- **Short Description (Google, ≤ 80 chars):**
  `Build a satirical spiritual empire from a strip mall to a global mega-campus.`
- **Full Description:**
  > Start with twelve folding chairs in a strip-mall storefront and preach your way to a global mega-campus in **Non-Prophet** — a sharp, satirical idle/clicker game about the business of big-stage charisma.
  >
  > - **Build & Grow:** Upgrade from folding chairs to wooden pews, concert lighting, stage pyro, TV networks, a live stage band, and a full staff of auto-preachers.
  > - **Press Your Luck Weekly Messages:** Read the crowd, dodge Whammies, push for double-or-nothing Encores, and unlock the zero-Whammy Golden Miracle Bonus Wheel to win back lost souls.
  > - **3-Track Board Goals & Live Moments:** Chase fresh, non-stacking goals, survive Hot Mics and Standing Ovations, snipe swooping drones and doves, and build ×5 Fervor combos.
  > - **The Gatekeeper's Final Audit:** Unlock 17+ endings based on what you *actually* did — community programs funded, scandals dodged, and choices made.
  > - **Play The Adversary (2:00 Devil Heist) & Live Leaderboards:** Compete globally or in Private Friend Groups on Souls Saved, Real Deals, and live ⚡ Boom Clicks.
- **Category:** `Games → Simulation` (Secondary: `Casual`)
- **Age Rating:** `12+ / Teen` (mild satirical humor, simulated chance wheel with no real-money gambling)
- **Ads:** **No ads**
- **Privacy / Data Safety (Both Stores):**
  - *Collected (Not Linked to Identity, No Tracking):* Anonymous random `np_...` Device ID (for optional cloud leaderboards & anonymous RevenueCat purchase restoration) + user-entered fictional game display name.
  - *Encrypted in transit:* Yes (HTTPS).
  - *Export Compliance (Apple):* Already pre-declared in `Info.plist` (`ITSAppUsesNonExemptEncryption = false`).
