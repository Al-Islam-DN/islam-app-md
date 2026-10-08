# ImanFitness

Add an advanced Athan Notification and Customization system to the app.

Key Requirements:
1. MUAZZIN SELECTION: Create a dropdown settings menu for the user to choose their preferred Athan voice. Include:
   - Masjid al-Haram (Makkah - Sheikh Ali Mulla)
   - Al-Masjid an-Nabawi (Madinah)
   - Al-Aqsa Mosque (Jerusalem)
   - Sheikh Mishary Rashid Alafasy
   Map these choices to high-quality public .mp3 streaming URLs.

2. PRE-ATHAN WARNING (BEEP SOUND): 
   - Set up a system check that triggers exactly 10 seconds before the countdown timer hits 0:00 for the next prayer.
   - When triggered, use the HTML5 Web Audio API to synthesize a crisp electronic "BEEP, BEEP, BEEP" tone sequence locally (e.g., three short 440Hz oscillator beep bursts spaced 0.5 seconds apart).

3. FULL ATHAN PLAYBACK:
   - Immediately after the third beep finishes and the prayer countdown hits exactly 0:00, fire the chosen Muazzin's Athan .mp3 stream.
   - Display a clean overlay on the screen saying "Time for [Prayer Name] - Athan playing..." with a large stop/dismiss button.

4. PERMISSIONS & SERVICE WORKER:
   - Implement a clean "Enable Notifications & Sound" onboarding button on the home screen. Explain to the user that this permission is required so the device can play the warning beeps and Athan in the background.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://islam-app-md.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/3d464398-28ff-5d01-8ed1-d9d520414765).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
