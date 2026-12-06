# Android signing — one permanent key per app family

Android only installs an update over an existing app when **both are signed with the same key**.
Losing the key means users must uninstall to update. So the key is created once, carefully, and
backed up — never a throwaway key, and never in a public repository.

## 1. Create the permanent keystore (on your PC, once)

With Android Studio installed, `keytool` comes with its bundled JDK
(Windows: `C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe`).

```
keytool -genkeypair -v -keystore stb-release.jks -alias stb -keyalg RSA -keysize 4096 -validity 10000
```

It asks for the passwords and your name/organisation (for example `Sam Tech Builds, Chennai, IN`).
Android Studio's *Build > Generate Signed App Bundle / APK > Create new…* does the same with a form.

- Use a long, unique password and store it in a password manager.
- Keep the `.jks` file **outside** any project folder (for example `D:\STB-Keys\stb-release.jks`).
- Make two offline backups (an encrypted USB drive and a private, encrypted cloud copy).
- Never commit it, paste it into chat, or put it in Google Drive download folders.
  The repositories' `.gitignore` already ignores `*.jks`, `*.keystore` and `keystore.properties`.

One key can sign all STB FreeTools apps; each app still has its own package ID.

## 2. Sign locally (simplest)

Android Studio: *Build > Generate Signed App Bundle / APK > APK > release*, choose the keystore.
Then check it with Android's own tool (from `Android/Sdk/build-tools/<version>/`):

```
apksigner verify --verbose --print-certs app-release.apk
aapt2 dump badging app-release.apk        # package name, versionCode, versionName, minSdkVersion
```

Record the certificate SHA-256 digest from `--print-certs`; every future release must show the same one.

## 3. Sign in GitHub Actions (optional)

Use `android-release.yml` in this folder inside the **private** app repository.

1. Convert the keystore to base64 on your PC (PowerShell):
   `[Convert]::ToBase64String([IO.File]::ReadAllBytes("D:\STB-Keys\stb-release.jks")) | Set-Clipboard`
2. In the app repository on github.com: *Settings > Secrets and variables > Actions > New repository secret*.
   Add `ANDROID_KEYSTORE_BASE64` (paste), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
   Type the values directly into GitHub; they are never shown again or printed in logs.
3. *Actions > Android release build > Run workflow*. Download the `signed-apk` artifact, check
   `badging.txt` and the certificate, then publish it as described in `RELEASING.md`.

## Existing APKs

An APK that is unsigned can be signed with `apksigner` without rebuilding (after `zipalign`).
A debug-signed APK should **not** be re-signed for release: rebuild it as a release build instead
(debug builds are debuggable and use a debug configuration). An APK already signed with a different
key cannot become an update for that key's installs.
