# Thandra Admin Web

The web admin panel for Thandra Self Drive Cars. It replaces the admin panel that used to be hidden inside the app, and uses the same Firebase project.

## What it does

- **Bookings:** every booking, newest first. Filter by hub and trip start date, search by car plate, phone or name. Click a booking for full details (Aadhaar, licence, address, trip, emergency reference) and the searchable contacts directory uploaded with it. Delete a booking.
- **Ads:** upload an ad image (hosted on ImgBB) with an optional link, either always on or for a date range. Turn ads on or off, or delete them. The app shows active ads to customers.
- **Deletion Requests:** requests from the app's "Delete My Data" form, in Pending, Completed and Rejected tabs. For each pending request it lists the bookings with the same phone number (matched after removing spaces, +91 and a leading 0) and the deadline (7 business days). **Delete & mark completed** deletes those bookings and closes the request in one step: either both happen or nothing changes. **Reject** closes it with a reason. The menu count turns red when a request is overdue.

## Unlocking

The panel unlocks with the same admin PIN as the old in-app admin panel: the `pin` field of the Firestore document `config/admin`. After 4 wrong attempts it locks for 15 minutes in that browser. **Lock** in the top bar locks it again; closing the tab also locks it.

**Security note:** the PIN only hides the screen. The database itself is protected by your Firestore rules, not by the PIN. With PIN mode the rules must let anyone read `config/admin` and read and delete `bookings`, which means anyone with the app's Firebase key could do the same without the panel. `firestore.rules` in this folder is the stricter alternative; it needs Firebase Authentication logins and does **not** work with PIN mode, so don't publish it unless you switch the panel back to logins.

## Run it

```bash
cd ~/Desktop/thandra/thandra-admin-web
python3 -m http.server 8080
```

Open http://localhost:8080 and enter the PIN. It has to be opened through `localhost` (not by double-clicking the file), because the browser blocks the page's code when it is opened as a file.

`config.js` holds the Firebase settings copied from the app's `.env.local`, plus `imgbbApiKey` for ad uploads (empty in `.env.local`, so fill it in to upload ads). It is git-ignored.

## Android app (Capacitor)

The same `index.html` is packaged as an Android app, **Thandra Admin** (`com.thandracars.admin`), with Capacitor. The web version above keeps working; the app is just a wrapper around it. It needs internet (Firebase is loaded from Google's CDN, and Firestore is online anyway).

One-time setup on the Mac (Java 21 and the Android command-line tools are already installed through Homebrew):

```bash
export JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home
export PATH="$JAVA_HOME/bin:$PATH"
sdkmanager --sdk_root=$HOME/Library/Android/sdk --licenses     # read and accept Google's SDK licenses
```

The first build then downloads the Android SDK parts it needs (platform 37, build tools) by itself.

Build the APK (run after every change to `index.html` or `config.js`):

```bash
cd ~/Desktop/thandra/thandra-admin-web
npm install          # first time only
npm run apk          # creates thandra-admin.apk in this folder
```

Install it: send `thandra-admin.apk` to the admin's phone (WhatsApp, Drive or USB), open it and allow "Install unknown apps". No Play Store needed. To update, build again and install over the old one.

Notes:
- `config.js` (Firebase settings, ImgBB key) is packed inside the APK. Fill in `imgbbApiKey` before building if the admin will upload ads.
- The PIN lock works as on the web. The 4-attempt lockout is stored on the phone. The panel locks again when the app is closed (swiped away), not when it is only minimised.
- This is a debug-signed APK, fine for installing directly. A Play Store upload would need a release keystore (`./gradlew bundleRelease`).

## Download the APK from GitHub

Every push to `main` builds the APK in GitHub Actions (**Build Android APK** workflow). To get it: open the repository on GitHub → **Actions** → the latest successful run → **Artifacts** → `thandra-admin-apk` (a zip containing `thandra-admin.apk`). To build without pushing, use **Run workflow** on the workflow's page. Artifacts are kept for 30 days.

The workflow needs the repository secret `ADMIN_CONFIG_JS`, containing the full contents of `config.js` (Settings → Secrets and variables → Actions). After changing `config.js`, update the secret: `gh secret set ADMIN_CONFIG_JS < config.js`.
