# AnatoFit 3D: Zero-Equipment Home Workout

![AnatoFit 3D Preview](docs/og-preview.png)

**Launch Instantly in Browser:** https://cryptoprince9.github.io/anatofit-3d-workout/  
**Download Signed Android APK (v1.0.1, 53 KB):** https://github.com/CryptoPrince9/anatofit-3d-workout/releases/latest

AnatoFit 3D is a free home workout app built for kids, adults, and seniors who want to train safely without gym equipment. Every movement pairs a real-time 3D anatomical viewer (highlighting primary movers in red and stabilizer muscles in orange) with step-by-step form and breathing cues.

## What You Get

- **Real-time 3D muscle highlighting:** Rotate the 3D WebGL figure to see which primary and stabilizer muscles drive each phase of an exercise, along with joint-safety notes.
- **Zero gym equipment required:** Every exercise uses strictly bodyweight or everyday household props (a sturdy chair, a flat wall, or a bath towel).
- **Adaptive 4-week (28-day) programs across 3 age groups:**
  - **Kids & Teens:** Spine-safe coordination, posture, and agility drills.
  - **Adults:** Progressive calisthenics, core strength, and metabolic conditioning.
  - **Seniors:** Zero-impact chair sit-to-stand, wall push-ups, isometric holds, and fall-prevention balance work.
- **Native Android features (v1.0.1 — 53 KB APK):**
  - Local **SQLite workout journal** (`HistoryActivity`) with CSV export and system share.
  - **Foreground `WorkoutTimerService`** with lockscreen/notification Pause and Stop controls plus countdown chimes.
  - **Reboot-persistent daily reminders** powered by Android `AlarmManager`.
- **Works offline without an account:** Open the PWA in any mobile or desktop browser, or install the lightweight signed Android APK directly.

## Install on Android

1. Download `AnatoFit-v1.0.1-release.apk` from [GitHub Releases](https://github.com/CryptoPrince9/anatofit-3d-workout/releases/latest).
2. Or track automatic updates using [Obtainium](https://obtainium.imranr.dev/) by adding `https://github.com/CryptoPrince9/anatofit-3d-workout`.

## Local Development

```bash
npm install
npm test
npm run preview:web
```

## Privacy Policy

Read the privacy policy at https://cryptoprince9.github.io/anatofit-3d-workout/privacy-policy.html.
