# Zero-Cost ($0) Android Store Publishing & Ad Revenue Playbook — AnatoFit 3D

Everything required to publish **AnatoFit 3D (`com.anatofit.homeworkout`)** for **$0.00** (bypassing Google Play's $25 fee) and collect real ad payouts is compiled and ready in `D:\Antigravity\scratch\anatofit\store-release\`.

---

## 1. Ready-to-Upload Store Submission Bundle (`store-release/`)

| Requirement | Ready File / Live URL |
| :--- | :--- |
| **Production-Signed Release APK** | `D:\Antigravity\scratch\anatofit\store-release\AnatoFit-v1.0.0-release.apk` *(Signed with `CN=AnatoFit Mobile Publisher`, API 24–34, V2+V3 verified)* |
| **512×512 Hi-Res Store Icon** | `store-release\graphics\icon-512x512.png` |
| **114×114 Amazon Small Icon** | `store-release\graphics\icon-114x114.png` |
| **1024×500 Feature Graphic** | `store-release\graphics\feature-graphic-1024x500.png` |
| **1280×720 Amazon Promo Banner** | `store-release\graphics\amazon-banner-1280x720.png` |
| **Phone Screenshots (1080×1920)** | `screenshot-1-workout-player-1080x1920.png`, `screenshot-2-4week-streaks-1080x1920.png`, `screenshot-3-all-ages-1080x1920.png` |
| **Live HTTPS Developer Website** | `https://cryptoprince9.github.io/anatofit-3d-workout/` |
| **Live HTTPS Privacy Policy URL** | `https://cryptoprince9.github.io/anatofit-3d-workout/privacy-policy.html` |
| **Live `app-ads.txt` URL** | `https://cryptoprince9.github.io/anatofit-3d-workout/app-ads.txt` |
| **Live GitHub Release APK** | `https://github.com/CryptoPrince9/anatofit-3d-workout/releases/latest` |

---

## 2. Publish to the Top 4 Free ($0) Android App Stores (15 Minutes Total)

### Store #1: Amazon Appstore ($0 Fee — Unlocks Official Google AdMob!)
> **Why do this first:** Google AdMob officially accepts **Amazon Appstore** for App Readiness Review—meaning you get full Google AdMob monetization **without paying $25 for Google Play**.
1. Sign up free at `https://developer.amazon.com/apps-and-games`.
2. Click **Add a New App → Android** → Title: `AnatoFit: 3D Home Workout` → Category: `Health & Fitness`.
3. Paste Privacy Policy URL: `https://cryptoprince9.github.io/anatofit-3d-workout/privacy-policy.html`.
4. Upload `icon-114x114.png`, `icon-512x512.png`, `amazon-banner-1280x720.png`, and the 3 `1080x1920` screenshots from `store-release\graphics\`.
5. Upload `store-release\AnatoFit-v1.0.0-release.apk` under **APK Files**, set Pricing to **Free**, complete Content Rating, and click **Submit App**.

### Store #2: Uptodown Developer Console ($0 Fee — 130M+ Monthly Android Users)
1. Register free at `https://developers.uptodown.com`.
2. Click **Add Software → Android**, upload `AnatoFit-v1.0.0-release.apk`, `icon-512x512.png`, `feature-graphic-1024x500.png`, and the 3 screenshots.
3. Uptodown automatically indexes your app on Google Search for high-intent `"3D home workout APK"` & `"no equipment fitness APK"` queries.

### Store #3: Aptoide Connect ($0 Fee — Distributes Across OEM & Partner Stores)
1. Register free at `https://connect.aptoide.com`.
2. Upload `AnatoFit-v1.0.0-release.apk` + graphics from `store-release\graphics\`. Free apps are distributed across Aptoide's 250M+ user partner network at $0 cost.

### Store #4: Samsung Galaxy Store ($0 Fee — Also Supported by Google AdMob!)
1. Register free at `https://seller.samsungapps.com` (complete free Seller Identity check).
2. Upload `AnatoFit-v1.0.0-release.apk`, `icon-512x512.png`, screenshots, and Privacy Policy URL.

*(Bonus: Because `AnatoFit-v1.0.0-release.apk` is already published on **GitHub Releases**, any Android user using **Obtainium** can already install and auto-update your app directly from `https://github.com/CryptoPrince9/anatofit-3d-workout`!)*

---

## 3. How to Turn On Live Ad Payouts (Zero APK Rebuild Needed!)

`AnatoFit-v1.0.0-release.apk` has a **Remote Live Ad Router (`monetization.js`)** built in that fetches `https://cryptoprince9.github.io/anatofit-3d-workout/monetization-config.json` automatically whenever a user opens the app.

### Fastest Payout Option A — Instant Crypto / USDT Banners via AADS ($0, No Store Wait)
1. Go to `https://aads.com` → **Create an Ad Unit** → Choose **Application / Site**.
2. Page URL: `https://cryptoprince9.github.io/anatofit-3d-workout/` · Size: `320x50`.
3. Set Withdrawals to your USDT wallet (`0x32C2c16b8821dE40F1d71FB67b050542F87f58F8`).
4. Copy your numeric AADS Unit ID (e.g. `2345678`) and run:
   ```powershell
   cd D:\Antigravity\scratch\anatofit
   node scripts/configure_ads.mjs --aads=2345678
   git add docs/monetization-config.json web-preview/monetization-config.json
   git commit -m "Activate live AADS banner unit" && git push
   ```
   Every installed Android APK and Web PWA user immediately starts rendering live paid banners!

### High-eCPM Option B — Monetag Interstitial & Rewarded SmartLink ($5 Min Payout)
1. Sign up free at `https://monetag.com` → Add site `https://cryptoprince9.github.io/anatofit-3d-workout/`.
2. Create a **Vignette Banner / In-Page Zone** and a **Direct Link** (for Rewarded 3D Anatomy Unlocks).
3. Run:
   ```powershell
   node scripts/configure_ads.mjs --monetag-zone=YOUR_ZONE_ID --monetag-reward=https://YOUR_DIRECT_LINK
   git commit -am "Activate Monetag interstitial and rewarded zones" && git push
   ```

### Mainstream Fiat Option C — Google AdMob Linked to Free Amazon Appstore
1. Once Amazon Appstore approves your free listing, open `https://admob.google.com` → **Apps → Add App → Android → Yes, listed on a supported app store → Select Amazon Appstore**.
2. Copy your `pub-XXXXXXXXXXXXXXXX` Publisher ID and run:
   ```powershell
   node scripts/configure_ads.mjs --admob-pub=pub-XXXXXXXXXXXXXXXX
   git commit -am "Publish AdMob app-ads.txt" && git push
   ```
3. Put your AdMob Banner, Interstitial, and Rewarded Unit IDs into `.env` and run `npx expo prebuild --platform android` when publishing v1.1.0 of the React Native native AdMob build.
