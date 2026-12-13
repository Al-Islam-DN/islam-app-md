# ImanFitness Android app

Native Android wrapper for ImanFitness. The real app stays hosted on
Lovable at <https://islam-app-md.lovable.app> — this Android app loads
that site full-screen and adds Android permissions plus native
Firebase push. Updating the Lovable site updates what the Android app
shows; no new APK is needed for web changes.

- Package: `com.alislammd.imanfitnesss` (same as the Play Store app)
- Version: 1.0.7 (versionCode 10007)
- Code: `android/` (plain Java + WebView + Firebase Messaging)
- Play Store: Dawud already uploaded the signed v1.0.7 AAB to Play.
  This GitHub wrapper now matches that AAB's permissions + Firebase.
- Build: **not built yet, on purpose** (Dawud said do not build the
  APK/AAB yet). The GitHub Actions workflow file is not in the repo
  yet either, so there is no APK download until Dawud says build.

## Firebase / push notifications

- `android/app/google-services.json` was extracted from Dawud's
  signed Play AAB (`base/assets/google-services.json`). Project:
  `imanfitness---athan-and-quran` — the same Firebase project behind
  Lovable's Firebase Cloud Messaging connector. Package matches
  `com.alislammd.imanfitnesss`. This file is public Firebase client
  config, not a secret; it contains no signing key or password.
- Gradle: `com.google.gms.google-services` plugin 4.4.2 (compatible
  with Android Gradle Plugin 8.7.3) + Firebase BOM 33.5.1 +
  `firebase-messaging`.
- `ImanFirebaseMessagingService` receives FCM messages, shows them
  on the high-importance **Prayer alerts** channel, and tapping opens
  the app. Notification and data payloads (`title`/`body`) both work.
- **Token registration status:** the native FCM token is fetched on
  launch, refreshed on token rotation and after reboot, and stored
  on-device (`PushTokenStore`). It is **not yet registered with the
  Lovable backend**, because device registration there
  (`registerPushDevice`) requires a signed-in Supabase session — the
  native shell has no user session and must not invent an endpoint.
  The token is exposed to the Lovable site only through a
  host-checked JS bridge (`window.ImanFitnessAndroid.getFcmToken()`,
  only on `islam-app-md.lovable.app`) so the web app can register it
  after sign-in with the existing authenticated server function.
  That small Lovable-side bridge call is the remaining backend step.
  Until then, web push on the Lovable site works as before, and
  native push can be tested by sending a test message to the device
  token from the Firebase console.

## Permissions (matched to the Play AAB v1.0.7)

| Permission | Why / when requested |
| --- | --- |
| Internet + network state | Load the Lovable-hosted app |
| Notifications (Android 13+ runtime) | Prayer/Athan alerts via FCM; asked on first launch |
| Fine + coarse location (runtime) | Accurate prayer times; asked only when the web app requests geolocation |
| Background location (runtime) | Keep prayer times accurate while traveling; **never auto-asked** — explanation dialog first, only after fine location is granted, triggered by the site via `ImanFitnessAndroid.requestBackgroundLocation()` |
| Exact alarm (`SCHEDULE_EXACT_ALARM`) | Exact-time Athan; user grants in system settings via `ImanFitnessAndroid.requestExactAlarm()`. Native alarm scheduling itself is not built yet |
| Receive boot completed | Refresh FCM token after reboot (`BootReceiver`) |
| Foreground service + media playback + location types | Declared to match the AAB. **No foreground-service component exists in this wrapper yet** — Play still needs the foreground-service declaration + demo video before a Play release relies on these |
| Ignore battery optimizations | Keep Athan on time; asked only via `ImanFitnessAndroid.requestBatteryOptimization()` |
| Full-screen intent | Full-screen Athan alert; restricted on Android 14+, Play policy applies |
| Camera + microphone + modify audio (runtime) | Web features that ask; granted to the page only after the Android runtime grant |
| Vibrate / wake lock | Alert vibration; keep Athan audio playing |

Play declaration risk, plainly: background location, exact alarm,
full-screen intent, and foreground-service permissions are all
policy-sensitive on Play. They are declared here because Dawud's
Play AAB already declares them and he asked to match it. A future
Play release built from this wrapper needs the matching Play Console
declarations (and a real foreground-service/alarm implementation)
or those permissions should be removed before submission.

## Honest limits

- **No APK/AAB has been built from this wrapper yet** (Dawud's
  instruction). Code is compile-checked by review only; first real
  compile proof comes when he allows a build.
- **Debug-signed sideload APK** (when built) cannot update a Play
  Store install — different signing key. A Play release needs the
  original upload key, kept outside this repo. **Never commit a
  keystore or its password**, even though Dawud said he does not
  mind sharing it: anyone with it can sign fake updates.
- **Native Athan background alarms are not built yet.** Exact-alarm
  and boot permissions/helpers are in place, but there is no native
  schedule store, so `BootReceiver` only refreshes the FCM token —
  it does not fake alarm rescheduling.
- The app needs internet; offline it shows a retry screen.

## Build locally (only when Dawud says build)

Needs JDK 17 and Gradle 8.9 (no wrapper jar is committed):

```sh
gradle -p android assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```
