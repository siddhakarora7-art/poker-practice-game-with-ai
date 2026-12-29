# Nightriver, the phone app

Android and iPhone versions of the game in the folder above. Both wrap the same code with [Capacitor](https://capacitorjs.com). `build.mjs` bundles the 3D engine, fonts and artwork, so the app works with no internet connection.

Needs Node 24 or newer.

```
cd app
npm ci
npm run sync       # rebuild the game and copy it into both projects
npm run android    # open in Android Studio
npm run ios        # open in Xcode (Mac only)
```

Android test build without Android Studio: `cd android && ./gradlew assembleDebug`. The file appears in `android/app/build/outputs/apk/debug/`.

- `src/native.js`: vibration, back button, keep-awake, full screen, saving to phone storage
- `src/app.css`: styles only the app needs
- `resources/`: icon and splash originals
- `capacitor.config.json`: app name and id (`com.nightriver.poker`). The id can't change once the app is in a store.

Signing keys never belong in this repository. `.gitignore` already leaves them out.
