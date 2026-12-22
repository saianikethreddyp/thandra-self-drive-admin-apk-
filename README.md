# Thandra Admin (React Native)

The admin panel as a native Expo app (iOS and Android). It replaces the old web admin panel and its Capacitor Android wrapper, and uses the same Firebase project and the same Firestore data.

## Features (same as the web panel)

- **PIN lock:** the PIN is the `pin` field of Firestore `config/admin`. 4 wrong attempts lock it for 15 minutes on that phone. It unlocks in memory only, so it locks again when the app is closed. **Lock** in the top bar locks it at once.
- **Bookings:** live list, newest first. Filter by hub and trip start date, search by car plate, phone or name. Tap one for the full details and the searchable contacts directory. Delete a booking.
- **Export PDF** (new on mobile): in a booking, builds the customer profile with all uploaded contacts as a PDF and opens the share sheet. Deletion requests do not remove exported files, so delete those copies yourself.
- **Ads:** pick an image from the photo library (hosted on ImgBB), optional link, always on or a date range. Turn ads on or off, or delete them.
- **Deletion Requests:** Pending / Completed / Rejected. **Delete & mark completed** deletes the matching bookings and closes the request in one batch. **Reject** closes it with a reason. The Deletions tab count turns red when a request is overdue (7 business days).

## Setup

```bash
cd ~/Desktop/thandra/thandra-admin-rn
npm install
cp config.example.ts config.ts   # then fill in the Firebase settings and imgbbApiKey
npx expo start
```

`config.ts` is git-ignored. It currently holds the same Firebase settings the web panel used; `imgbbApiKey` is empty, so fill it in to upload ads.

## Build

**GitHub Actions** (`.github/workflows/build.yml`): every push and pull request typechecks the app and bundles it for iOS and Android. Pushes to `main` (and **Run workflow**) also build an Android APK: open the repository → **Actions** → the latest run → **Artifacts** → `thandra-admin-apk`. It is signed with the debug key, which is fine for installing directly; a Play Store upload needs a release keystore. Artifacts are kept for 30 days.

The APK job needs the repository secret `ADMIN_CONFIG_TS`, the full contents of `config.ts` (Settings → Secrets and variables → Actions):

```bash
gh secret set ADMIN_CONFIG_TS < config.ts
```

Without the secret the typecheck job still passes, using `config.example.ts`. The old `ADMIN_CONFIG_JS` secret is no longer used and can be deleted.

**EAS** (for iOS or a store build):

```bash
npm i -g eas-cli && eas login
eas build -p android --profile preview
eas build -p ios
```

`config.ts` is git-ignored, so for EAS cloud builds add it as an EAS secret file.

## Security note

As with the web panel, the PIN only hides the screen. Firestore protection comes from your rules, and PIN mode needs rules that let the app read `config/admin` and read and delete `bookings`. The stricter alternative, `firestore.rules` in this folder, needs Firebase Authentication logins and does **not** work with PIN mode, so do not publish it unless you switch the panel to logins.
