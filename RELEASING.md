# Releasing an app

APKs are hosted on **GitHub Releases** of the public repository [SamTechBuilds/stb-freetools-releases](https://github.com/SamTechBuilds/stb-freetools-releases) (not here, not in the Vercel deployment). Its docs/RELEASE-PROCESS.md is the full checklist.
Signing happens on your PC or in a private app repository's GitHub Actions (see `docs/android/SIGNING.md`);
the keystore and its passwords are never committed or uploaded here.

Optional backup: upload the **same APK** to Google Drive (*Share > Anyone with the link > Viewer*) and add its
link as `"mirrorUrl"` in the release entry. GitHub Releases stays the primary download.
Announce the release on Telegram (https://t.me/SamTechBuilds) with a link to the app page.

1. **Build a signed release APK** in the app's own project (for the React/Vite/Capacitor apps:
   `npm run build`, `npx cap sync android`, then Android Studio → *Build → Generate Signed App Bundle / APK →
   APK → release* with your keystore). Increase `versionCode` and `versionName` first.
2. **Add it to the catalogue** (computes SHA-256 and size from the file and refuses unsigned APKs):
   ```
   npm run release:add -- --slug unitwise --apk "D:/path/app-release.apk" --version 1.0.0 \
     --version-code 1 --min-android 7.0 --notes-en "First release" --notes-ta "முதல் வெளியீடு"
   ```
   Use `|` to separate several notes: `--notes-en "Faster search|Bug fixes"`.
3. **Publish the same file** with the command the script prints, for example:
   ```
   gh release create unitwise-v1.0.0 unitwise-1.0.0.apk --repo SamTechBuilds/stb-freetools-releases --title "unitwise 1.0.0"
   ```
   The file name must be exactly `<slug>-<version>.apk`. GitHub's web UI (*Releases → Draft a new release*,
   tag `unitwise-v1.0.0`) works too.
4. Set `"status": "Available"` (first release) or `"Update Available"` (newer version) in `catalog/apps/<slug>.json`; add the real icon and screenshots to
   `public/apps/<slug>/` and list them in the app file; list the app's permissions (from its
   AndroidManifest) under `permissions` in English and Tamil.
5. `npm run build`, commit and push. Vercel redeploys.
6. **Verify** the published file matches the catalogue: `npm run release:sync -- unitwise`.
