# FURMA Android Mobile Application

## 1. Architecture Overview

FURMA's Android application is built as a hardened native container powered by **Capacitor 8** wrapping our Claude-designed React 19 & TypeScript frontend. The app operates in field conditions across rural and urban Ethiopia (specifically Ambo and Oromia Region), combining native hardware sensors with resilient offline fallbacks.

```
FURMA/
└── frontend/
    ├── src/
    │   ├── services/
    │   │   ├── mobile.ts       # Unified native & web sensor bridge (GPS + Camera)
    │   │   ├── solana.ts       # Solana Devnet attestation & escrow release service
    │   │   └── api.ts          # REST client to Node.js backend
    │   └── pages/
    │       ├── citizen/        # Geotagged incident reporting & photo evidence
    │       └── verifier/       # GPS proximity validation & flowing water video capture
    ├── android/                # Native Android Studio & Gradle project
    │   ├── app/
    │   │   ├── src/main/
    │   │   │   ├── AndroidManifest.xml   # Runtime permissions & hardware features
    │   │   │   ├── res/                  # FURMA dark theme palette & splash screens
    │   │   │   └── assets/public/        # Compiled web bundle
    │   │   └── build.gradle
    │   ├── build.gradle
    │   ├── variables.gradle    # compileSdkVersion 36, targetSdkVersion 36
    │   └── local.properties    # Android SDK path
    └── capacitor.config.ts     # Android scheme, splash screen, & plugin settings
```

---

## 2. Native Capabilities & Permissions

The Android package is configured in `frontend/android/app/src/main/AndroidManifest.xml` with the necessary hardware sensors for field infrastructure verification:

| Permission | Hardware Target | Purpose |
|------------|-----------------|---------|
| `android.permission.ACCESS_FINE_LOCATION` | GPS Chipset | Acquires sub-5m coordinate fix for water point geotagging |
| `android.permission.ACCESS_COARSE_LOCATION` | Cell / Wi-Fi | Rapid initial location lock in rural settings |
| `android.permission.CAMERA` | Rear Camera Sensor | Incident damage photography & 60-second flowing water video capture |
| `android.permission.RECORD_AUDIO` | Microphone | Audio capture during continuous water flow recording |
| `android.permission.INTERNET` | Mobile Data / Wi-Fi | Backend API communication & Solana Devnet transaction dispatch |
| `android.permission.ACCESS_NETWORK_STATE` | Radio State | Detects network availability and switches between online/cached modes |
| `android.permission.READ_MEDIA_IMAGES` | Gallery Storage | Attaching existing field inspection photographs |
| `android.permission.READ_MEDIA_VIDEO` | Video Storage | Attaching proof-of-restoration video clips |

---

## 3. Solana Devnet Proof of Restoration

Field verifications and milestone escrow disbursements interact with the **Solana Devnet Memo Program** (`MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr`):

1. **Physical Restoration Attestation**:
   - Authorized verifiers record water flow rate (L/min), GPS proximity, and video proof hash.
   - The Solana transaction is signed and broadcast with the recent Devnet blockhash.
   - A clickable badge links directly to the **Solana Explorer**:
     `https://explorer.solana.com/tx/{signature}?cluster=devnet`

2. **Conditional Escrow Disbursement**:
   - Released strictly when:
     - Repair evidence has been submitted by technician
     - Independent verifier has recorded flowing water
     - Zero open disputes exist
   - Disburses funding directly on Solana Devnet.

---

## 4. Building & Running the Android App

### Prerequisites
- Node.js `v20+` (Installed: `v24.12.0`)
- Java JDK `21+` or `24` (Installed: `Java 24.0.2`)
- Android SDK Platform `android-36` & Build-Tools `36.0.0` (Installed: `%LOCALAPPDATA%\Android\Sdk`)

### Step-by-Step Build

1. **Build Web Production Bundle:**
   ```powershell
   cd frontend
   npm run build
   ```

2. **Sync Web Bundle to Android Assets:**
   ```powershell
   npx cap sync android
   ```

3. **Build Android Debug APK (via Gradle CLI):**
   ```powershell
   cd android
   .\gradlew.bat assembleDebug
   ```
   Output APK: `frontend/android/app/build/outputs/apk/debug/app-debug.apk`

4. **Run in Android Studio or Physical Device:**
   ```powershell
   npx cap open android
   # Or install APK directly via adb:
   adb install -r frontend/android/app/build/outputs/apk/debug/app-debug.apk
   ```
