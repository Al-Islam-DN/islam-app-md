# ImanFitness Android app

Native Android wrapper for ImanFitness. The real app stays hosted on
Lovable at <https://islam-app-md.lovable.app> — this Android app loads
that site full-screen and adds Android permissions (notifications,
location for prayer times). Updating the Lovable site updates what the
Android app shows; no new APK is needed for web changes.

- Package: `com.alislammd.imanfitnesss` (same as the Play Store app)
- Version: 1.0.7 (versionCode 10007, after Play bundle 10006 / 1.0.6)
- Code: `android/` (plain Java + WebView, no extra dependencies)
- Build: `.github/workflows/android.yml` (GitHub Actions)

## Download the APK

1. Open this repository on GitHub → **Actions** tab.
2. Open the latest **Build ImanFitness Android APK** run.
   (If there is no run yet, choose the workflow and click **Run workflow**.)
3. At the bottom, download the **ImanFitness-debug-apk** artifact.
4. Unzip it to get `ImanFitness-1.0.7-debug.apk`.

This repository is private, so downloading needs a GitHub account with
access to the repo.

## Install on a phone

1. Copy the APK to the phone and tap it.
2. Android will ask to allow installing from that app/browser
   ("Install unknown apps") — allow it for that one source.
3. Install, open **ImanFitness**, allow **Notifications** when asked.
   Location is asked when the app needs prayer times for your area.

## Permissions

| Permission | Why |
| --- | --- |
| Internet + network state | Load the Lovable-hosted app |
| Notifications (Android 13+ runtime) | Prayer-time / Athan alerts |
| Fine + coarse location (runtime) | Accurate local prayer times; asked only when the web app requests geolocation |
| Vibrate | Alert vibration |
| Wake lock | Keep Athan audio playing while the app is open |

Not included yet, on purpose: foreground-service and exact-alarm
permissions (they need matching native features plus Play Console
declarations), and camera/microphone (no feature needs them yet).

## Honest limits

- **Debug-signed sideload APK.** It installs next to / instead of the
  Play Store version only if the Play version is uninstalled first —
  it **cannot update** a Play Store install because the signing key
  is different. A Play release still needs the original upload key
  (kept outside this repo, never commit a keystore) and an AAB build.
- **Push notifications inside the APK are not wired yet.** The
  notification permission is declared and requested, but native push
  delivery needs Firebase `google-services.json` for package
  `com.alislammd.imanfitnesss` plus Firebase Cloud Messaging code in
  `android/`. That is the next step. Web push on the Lovable site is
  separate and unchanged.
- **Background Athan alarms are not native yet.** Alerts work while
  the app is open; exact-time background Athan needs the alarm /
  foreground-service work above.
- The app needs internet; offline it shows a retry screen.

## Build locally (optional)

Needs JDK 17 and Gradle 8.9 (no wrapper jar is committed):

```sh
gradle -p android assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```
