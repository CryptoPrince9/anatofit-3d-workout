# AnatoFit — Android App Bundle (`.aab`) & Google Play Store Deployment Guide

## 1. Running on Mobile Devices Immediately (Development & Preview)

### Method A: Instant Mobile Wi-Fi / Installable Android PWA (`0` Setup)
1. Double-click **`AnatoFit.lnk`** on your Desktop (or run `npm run preview:web` inside `D:\Antigravity\scratch\anatofit`).
2. Tap **📱 Mobile Wi-Fi** in the top bar to view your computer's LAN URL (e.g., `http://192.168.1.x:4782`).
3. Open that URL in **Chrome on your Android phone** (or Safari on iOS) on the same Wi-Fi network.
4. Tap **⋮ → Add to Home screen / Install app** to install **AnatoFit** as a standalone, full-screen portrait mobile app with offline Service Worker caching, Screen Wake Lock, haptic vibration, and 60 FPS 3D touch-rotatable muscle highlighting.

### Method B: Native React Native Mobile App (Expo Go / Android USB Device)
```powershell
cd D:\Antigravity\scratch\anatofit
npm install
# Scan the QR code from your Android phone using Expo Go:
npx expo start --lan
# Or compile and install a full native Android build with native AdMob SDK via USB debugging:
npx expo run:android
```

---

## 2. Step-by-Step Checklist for Compiling the Signed Android App Bundle (`.aab`)

### Step 1: Configure Firebase & Google AdMob Production Credentials
1. Create a Firebase project at `https://console.firebase.google.com`.
2. Enable **Authentication** (Anonymous + Google Sign-In), **Cloud Firestore**, and **Cloud Storage**.
3. Deploy the hardened security rules:
   ```powershell
   npx -y firebase-tools@latest deploy --only firestore:rules,storage
   ```
4. Register Android package `com.anatofit.homeworkout` in Firebase Console and download `google-services.json` (keep local—already excluded in `.gitignore`).
5. Create an Android app in **Google AdMob** (`https://admob.google.com`) and generate 3 Ad Units:
   - **Anchored Adaptive Banner** (`EXPO_PUBLIC_ADMOB_BANNER_UNIT_ID`)
   - **Interstitial** (`EXPO_PUBLIC_ADMOB_INTERSTITIAL_UNIT_ID`)
   - **Rewarded Video** (`EXPO_PUBLIC_ADMOB_REWARDED_UNIT_ID`)
6. Replace the test `androidAppId` inside `app.json` (`plugins -> react-native-google-mobile-ads -> androidAppId`) with your real `ca-app-pub-xxxxxxxxxxxxxxxx~yyyyyyyyyy` App ID, and add `app-ads.txt` to the root of your developer domain.

### Step 2: Build Signed Release `.aab` (Cloud EAS or Local Gradle)
- **Option 1 — Cloud Build via Expo EAS (Recommended on Windows without Android Studio):**
  ```powershell
  npm install -g eas-cli
  eas login
  eas credentials --platform android   # Generates & backs up your Upload Keystore safely
  eas build --platform android --profile production
  ```
  Downloads a signed `application-<id>.aab` targeting Android API 35+ (Google Play 2026 target requirement).

- **Option 2 — Local Offline Gradle `.aab` Build:**
  ```powershell
  npx expo prebuild --platform android --clean
  keytool -genkeypair -v -storetype PKCS12 -keystore anatofit-upload.keystore -alias anatofit-key -keyalg RSA -keysize 2048 -validity 10000
  # Configure signingConfigs.release in android/app/build.gradle using gradle.properties (never commit keystore!)
  cd android
  .\gradlew.bat bundleRelease
  ```
  Output path: `android/app/build/outputs/bundle/release/app-release.aab`.

### Step 3: Google Play Console Pre-Launch Verification
1. Enable **Play App Signing** in Play Console (`Setup -> App signing`).
2. Upload the `.aab` to **Internal Testing** first, then **Closed Testing** (note: personal Play developer accounts created after Nov 2023 require 12+ opted-in testers for 14 continuous days before Production access).
3. Inspect the **Pre-launch report** (Firebase Test Lab automated crawl) to verify zero ANRs/crashes, dark-mode contrast ratios, and minimum 48dp touch target compliance across Android screen sizes.

---

## 3. ASO-Optimized Google Play Store Listing Metadata

- **App Title (30 chars max — 29 chars used):**
  `AnatoFit: 3D Home Workout`

- **Short Description (80 chars max — 79 chars used):**
  `No equipment home workout & 3D anatomy fitness guide, plus exercises for seniors`

- **Full Description (ASO Keyword-Integrated, <= 4,000 chars):**
  > **See Every Muscle You Train — Right From Your Living Room.**
  >
  > **AnatoFit: 3D Home Workout** is a 100% free **no equipment** bodyweight training app designed for Kids & Teens, Adults, and Older Adults. Unlike generic timer apps, AnatoFit features an interactive **anatomy fitness** player with real-time 3D animations that illuminate your exact working muscles—glowing **crimson red for primary movers** and **amber orange for secondary stabilizers**—so you master safe form and build a powerful mind-muscle connection on every rep.
  >
  > **WHY ANATOFIT STANDS OUT**
  > • **Interactive 3D Muscle Highlighting:** Swipe 360° around the 3D human anatomy model during squats, push-ups, planks, bridges, and balance drills to see which muscles fire in real time.
  > • **True No Equipment Home Workout:** Never buy dumbbells or machines. Every routine uses pure bodyweight or everyday household items you already own—a sturdy kitchen chair for sit-to-stands and dips, a flat wall for incline push-ups and wall sits, or a rolled bath towel for isometric back rows.
  > • **Customized 4-Week Programs for Every Age:**
  >   - **Exercises for Seniors (60+):** Joint-gentle chair squats, wall push-ups, posture rows, and single-leg fall-prevention balance marches with extra-large text and easy buttons.
  >   - **Adults (18–59):** Progressive calisthenics, muscle sculpting, core conditioning, and metabolic intervals.
  >   - **Kids & Teens (7–17):** Fun, spine-safe athletic coordination, agility, and posture habits.
  > • **Streaks, Calendar History & Level-Up XP:** Stay consistent with daily streak tracking, 7-day visual calendars, workout history logs, and 10 Athlete Ranks.
  > • **Lightweight & Offline-Ready:** Smart 60 MB animation caching and procedural 3D rendering keep app size tiny and working smoothly even on low Wi-Fi.
  >
  > Download **AnatoFit** today and start your personalized 4-week **home workout**—zero gym membership, **no equipment**, safe for every generation.

---

## 4. Privacy Policy, COPPA / Families & Data Safety Requirements

Because AnatoFit is **ad-supported (AdMob)** AND **collects user age group (`kids_teens`, `adults`, `seniors`)** to serve age-appropriate workouts:

1. **Neutral Age Screen & Zero Behavioral Tracking for Minors (Google Play Families & COPPA / GDPR-K):**
   - Onboarding asks for age neutrally without nudging users to claim they are 18+.
   - When `kids_teens` (under 18) is selected, `adMobService.ts` **delays measurement initialization** (`delayAppMeasurementInit: true`) and enforces:
     - `tagForChildDirectedTreatment: true`
     - `tagForUnderAgeOfConsent: true`
     - `maxAdContentRating: MaxAdContentRating.G`
     - `requestNonPersonalizedAdsOnly: true` (blocks Android Advertising ID `AD_ID` behavioral profiling for minors).
2. **EU/UK/Swiss Consent Management (UMP SDK):**
   - Enable Google's IAB TCF v2.2 consent message in **AdMob -> Privacy & messaging -> European regulations** for adult users (`18+`).
3. **Google Play Data Safety Form Declarations:**
   - **Personal Info -> Age / Demographic Group:** Collected, Optional/App Functionality (used strictly to tailor safe exercise selection and enforce child-safe ad flags; never sold).
   - **Health & Fitness -> Workout History & Streaks:** Collected, Encrypted in transit (TLS), Deletable by user.
   - **Device or Other IDs:** Collected by Google Mobile Ads SDK for fraud prevention, frequency capping, and (for consented adults only) ad relevance.
4. **Mandatory In-App & Web Account/Data Deletion:**
   - Implemented in `src/services/firebaseService.ts` (`deleteAllUserDataAndAccount()`) and permitted in `firestore.rules` (`allow delete: if request.auth.uid == userId`).
5. **Medical Disclaimer:**
   - Include a clear health notice in Onboarding/Store Listing advising users (especially seniors or individuals with cardiovascular/orthopedic conditions) to consult a physician before starting a new exercise regimen.
