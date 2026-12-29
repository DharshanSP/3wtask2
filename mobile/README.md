# Chatter Mobile (React Native CLI - Android)

See the [root README](../README.md) for full setup, API and socket documentation.

Quick start:

```powershell
npm install
npm run android
```

Default backend URL: `http://10.0.2.2:5000` (Android emulator). Use **Server settings** on the login screen to change it for a physical device.

Build standalone APK:

```powershell
$env:JAVA_HOME = "C:\path\to\jdk-17"
$env:ANDROID_HOME = "C:\path\to\android-sdk"
cd android
.\gradlew.bat assembleRelease
```

Prebuilt APK: `../apk/ChatMobile-release.apk`.
