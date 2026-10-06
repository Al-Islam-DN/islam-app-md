# SakinahSync Rebrand and Companion Features

## Goal
Turn the current Athan app into **SakinahSync**, preserve its existing prayer, Quran, alarm, and Islamic library features, and add the requested splash, support, Quran tools, Salah tracking, calendar, and Masjid Connect experiences in the same mobile-first emerald-and-gold design.

## Implementation

### 1. Stabilize and rebrand the app
- Fix the current tab-title build error before adding features.
- Replace the old Noor/Athan Pro naming in the page, full-screen Athan display, metadata, and install manifest with **SakinahSync**.
- Update browser/install colors to the emerald theme and keep the existing PWA/service worker behavior.
- Add a reusable brand sign-off with a small geometric star to every primary tab view.

### 2. Add the animated opening splash
- Create an original inline SVG brand mark combining a crescent, star, and minimal mosque silhouette.
- Show it immediately in a full-screen emerald layer with gold `SakinahSync`, `Made By Al-Islam MD`, and an accessible loading spinner.
- Animate the mark in over 1.5 seconds, keep the splash for exactly 3 seconds, then fade it away.
- Start saved-setting restoration, cached prayer-time lookup, and geolocation while the splash is visible; do not delay the splash if location is slow or denied.

### 3. Restructure navigation without losing existing features
- Keep a compact five-item mobile bottom navigation for Prayer, Quran, Tracker, Masjid, and More.
- Place Alarms, Hadiths, Duas, Names of Allah, Athan Display, and Notifications & Settings inside the More hub so all existing tools remain reachable without overcrowding the bottom bar.
- Preserve the current Athan playback overlay, custom alarms, Tasbih, prayer offsets, and Islamic content.

### 4. Upgrade Notifications & Settings
- Add a persisted **Pre-Salah Snooze Alert** switch.
- When enabled and alerts are unlocked, fire one notification and a vibration pattern exactly five minutes before the next enabled prayer; deduplicate it per prayer/day alongside the existing ten-second beeps.
- Add “Community Help & App Support” with the three requested accessible accordion answers.
- Add an interactive five-star rating and feature-request textarea with validation and a modal success confirmation: “JazakAllahu Khairan for helping us improve SakinahSync!”
- Keep feedback device-local because no account or submission destination was supplied.

### 5. Enhance the Quran Player
- Add a **Mic Simulation Engine** switch above player controls, with persisted Reverb Strength and Dry Input Level sliders.
- Process supported Quran streams through Web Audio dry/wet gain and a generated convolution impulse; gracefully retain normal playback if a stream blocks cross-origin audio processing.
- Add an **Ayah Memorization Toolkit** below the Surah directory with From Ayah, To Ayah, and 1–1000 iteration inputs, range validation, start/stop state, and progress.
- Use verse-level recitation audio for the selected Surah to play the chosen Ayah range in sequence and repeat it for the requested number of iterations; keep the existing full-Surah player and auto-next behavior separate.

### 6. Add Salah Tracker and Islamic Calendar
- Create a dedicated Tracker view with toggles for Fajr, Dhuhr, Asr, Maghrib, Isha, and Tahajjud/Optional for the current local date.
- Store dated completion records locally and show the current seven-day completion percentage.
- Add a navigable monthly calendar, defaulted to the current month, with Gregorian date and calculated Hijri day in every visible date cell and a clear today state.

### 7. Add Masjid Connect
- Create a dedicated searchable view with the “Local Masjids Near Me” field and three polished starter listings.
- Show each masjid’s distinct Iqamah schedule and upcoming community events.
- Add “Set as My Local Masjid”; persist the choice locally and mark the selected card.
- Surface the selected masjid and today’s Iqamah times on the Prayer view. These starter listings remain clearly presented as app examples rather than live directory results.

### 8. Design and component quality
- Refine the semantic emerald/gold tokens, shadows, motion, focus states, and compact card styling while preserving strong contrast.
- Use the existing shared Button, Switch, Slider, Accordion, input, textarea, and dialog controls for interactive UI.
- Keep all controls touch-friendly, labels readable at narrow widths, fixed overlays clear of the player/navigation, and animations reduced when the device requests reduced motion.

## Technical Structure
- Add focused components for the brand splash/sign-off, settings support, Salah tracker/calendar, and Masjid Connect instead of expanding the already-large home route further.
- Extend Quran playback state carefully so one audio element owns full-Surah playback and a separate controlled sequence owns memorization playback.
- Keep all new persistence namespaced in localStorage; no Lovable Cloud is needed for the requested device-local history, preferences, and feedback confirmation.
- Record the new component/state boundaries in `AGENTS.md`.

## Verification
- Confirm the preview builds with no TypeScript or runtime errors.
- Verify splash timing and fade, all navigation paths, feedback dialog, prayer/masjid persistence, weekly metric, calendar month changes, snooze deduplication, Quran controls, memorization start/stop, and install metadata.
- Test mobile and desktop layouts with screenshots, including bottom navigation, fixed Quran player, and full-screen overlays.
- Confirm the service worker remains disabled in preview and available in production output as previously configured.
