# STB Apps

Android app discovery and APK downloads from Sam Tech Builds — https://apps.samtechbuilds.com

Independent from the main website (www.samtechbuilds.com): own repository, own Vercel project.
Astro + TypeScript, static output, English (root) and Tamil (`/ta/`). No accounts, no analytics.

## Develop

```
npm install
npm run dev        # http://localhost:4321
npm run build      # validates the catalogue, then builds to dist/
```

## Catalogue

- `catalog/apps/<slug>.json` — one file per app: name, package ID, status, category, and English + Tamil
  tagline, summary and features. `icon` and `screenshots` must point to real files in `public/apps/<slug>/`
  taken from the app itself (no mock-ups).
- `catalog/releases/<slug>.json` — signed releases published on GitHub Releases.
- UI text: `src/i18n/en.json` and `src/i18n/ta.json` (same keys; the build fails on a missing key).

`npm run build` runs `scripts/validate-catalog.mjs` first. The build fails if:
- an app is `Available` without a release, `Update Available` without two releases, or `In Development` with releases;
- a backup `mirrorUrl` is not a Google Drive link;
- a release URL is not `github.com/SamTechBuilds/stb-freetools-releases/releases/download/<slug>-v<version>/…apk`;
- a release lacks SHA-256, size, versionCode, minimum Android, `signed: true` or notes in both languages;
- an icon or screenshot file is missing.

Statuses: `In Development`, `Available`, `Update Available`, `Temporarily Unavailable`. A Download button appears
only for `Available` / `Update Available` apps with a verified release. `Temporarily Unavailable` hides downloads.

## Adding an app

1. Copy an existing file in `catalog/apps/`, set a new slug and `order`.
2. Add `catalog/releases/<slug>.json` with `{ "slug": "<slug>", "releases": [] }`.
3. Add the category label to both i18n files (`cat.<category>`) if it is new.
4. `npm run build`.

## Releasing an APK

See [RELEASING.md](RELEASING.md).
