# Privacy Policy — AnatoFit: 3D Home Workout

**Effective Date:** November 27, 2026

AnatoFit ("we", "our", or "the App") provides zero-equipment home fitness programs for children/teens, adults, and seniors. This Privacy Policy explains what data we collect, how we protect younger and older users, and your deletion rights.

## 1. Information We Collect
- **Age Group & Fitness Level (App Functionality):** During onboarding, you select an age bracket (`Kids & Teens`, `Adults`, or `Seniors`) and fitness level (`Beginner`, `Intermediate`, `Advanced`) solely to generate joint-safe 4-week bodyweight workouts and configure age-appropriate ad protections. We do **not** collect full date of birth, street address, phone number, or government ID.
- **Workout Progress & Streaks:** Completed workout timestamps, duration, XP, and unlocked 3D anatomy IDs are stored under a pseudonymous Firebase user ID (`uid`) encrypted in transit and at rest.
- **Advertising & Diagnostics (Google AdMob):** We use the Google Mobile Ads SDK to keep AnatoFit free.

## 2. Children & Teen Privacy Protections (COPPA & GDPR-K)
When a user selects the **Kids & Teens** profile:
- Personalized behavioral advertising and cross-app remarketing are **strictly disabled** (`requestNonPersonalizedAdsOnly = true`).
- Ad requests are tagged with `tagForChildDirectedTreatment = true` and `tagForUnderAgeOfConsent = true`.
- Ad creative ratings are restricted to **General Audiences (`G`)** from Google Play Certified Ad Networks only.

## 3. Data Sharing & Retention
We never sell personal or fitness data to third-party data brokers. Data is retained only while your profile remains active.

## 4. Data & Account Deletion Rights
You may permanently erase your profile, 4-week programs, and workout history at any time from **Profile -> Delete My Data** inside the app (powered by `deleteAllUserDataAndAccount()`), or by emailing `privacy@anatofit.app`.

## 5. Health & Fitness Disclaimer
AnatoFit provides educational anatomical illustrations and general bodyweight fitness guidance, not medical advice. Consult a qualified healthcare provider before beginning any exercise routine.
