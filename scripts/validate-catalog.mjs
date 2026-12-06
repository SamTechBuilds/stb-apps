// Fails the build if the catalogue could show something untrue:
// a download without a verified GitHub Release, a missing checksum/size, a status outside the
// agreed vocabulary, or an icon/screenshot file that does not exist.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const REPO = "SamTechBuilds/stb-freetools-releases"; // public APK distribution repository
// "Completed" = built, but its release is not verified yet: shown without a download.
const STATUSES = ["In Development", "Completed", "Available", "Update Available", "Temporarily Unavailable"];
const LANGS = ["en", "ta"];
const errors = [];
const err = (f, m) => errors.push(`${f}: ${m}`);
const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const bilingual = (f, o, k) => LANGS.forEach((l) => { if (!o?.[k]?.[l] || (Array.isArray(o[k][l]) && !o[k][l].length)) err(f, `${k}.${l} is missing`); });

const appsDir = join(ROOT, "catalog/apps");
const slugs = new Set();
for (const file of readdirSync(appsDir).filter((f) => f.endsWith(".json"))) {
  const f = `catalog/apps/${file}`;
  const a = read(join(appsDir, file));
  if (!/^[a-z0-9-]+$/.test(a.slug) || `${a.slug}.json` !== file) err(f, "slug must match the file name (lowercase, a-z 0-9 -)");
  if (slugs.has(a.slug)) err(f, "duplicate slug"); slugs.add(a.slug);
  if (!a.name) err(f, "name is missing");
  // packageId may be null until confirmed from the app itself; a released app must have it.
  if (a.packageId !== null && !/^com\.samtechbuilds\.[a-z0-9_]+$/.test(a.packageId || "")) err(f, "packageId must be com.samtechbuilds.<app> or null");
  if (!STATUSES.includes(a.status)) err(f, `status must be one of: ${STATUSES.join(", ")}`);
  ["tagline", "summary", "features"].forEach((k) => bilingual(f, a, k));
  if (a.features && a.features.en?.length !== a.features.ta?.length) err(f, "features.en and features.ta must have the same number of items");
  if (a.icon && !existsSync(join(ROOT, "public", a.icon))) err(f, `icon file not found: public${a.icon}`);
  for (const s of a.screenshots || []) {
    if (!s.src || !existsSync(join(ROOT, "public", s.src))) err(f, `screenshot not found: public${s.src}`);
    if (!s.alt?.en || !s.alt?.ta) err(f, `screenshot ${s.src} needs alt.en and alt.ta`);
  }

  const rf = `catalog/releases/${a.slug}.json`;
  const rp = join(ROOT, rf);
  if (!existsSync(rp)) { err(rf, "missing (use { \"slug\": ..., \"releases\": [] } if nothing is released)"); continue; }
  const rel = read(rp);
  if (rel.slug !== a.slug) err(rf, "slug does not match the app");
  for (const [i, r] of (rel.releases || []).entries()) {
    const at = `${rf} releases[${i}]`;
    if (!/^\d+\.\d+\.\d+$/.test(r.version || "")) err(at, "version must be x.y.z");
    if (!Number.isInteger(r.versionCode) || r.versionCode < 1) err(at, "versionCode must be a positive integer");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date || "")) err(at, "date must be YYYY-MM-DD");
    const prefix = `https://github.com/${REPO}/releases/download/${a.slug}-v${r.version}/`;
    if (!(r.apkUrl || "").startsWith(prefix) || !r.apkUrl.endsWith(".apk")) err(at, `apkUrl must be a .apk under ${prefix}`);
    if (!/^[a-f0-9]{64}$/.test(r.sha256 || "")) err(at, "sha256 must be 64 lowercase hex characters");
    if (!Number.isInteger(r.sizeBytes) || r.sizeBytes <= 0) err(at, "sizeBytes must be a positive integer");
    if (!r.minAndroid) err(at, "minAndroid is required (for example \"7.0\")");
    if (r.signed !== true) err(at, "only signed release builds can be listed (signed: true)");
    LANGS.forEach((l) => { if (!r.notes?.[l]?.length) err(at, `notes.${l} is required`); });
    if (r.mirrorUrl !== undefined && !/^https:\/\/drive\.google\.com\//.test(r.mirrorUrl)) err(at, "mirrorUrl must be a https://drive.google.com/ link (backup copy of the same file)");
  }
  const codes = (rel.releases || []).map((r) => r.versionCode);
  if (new Set(codes).size !== codes.length) err(rf, "duplicate versionCode");
  const n = (rel.releases || []).length;
  if (a.status === "Available" && n < 1) err(f, "status Available requires at least one verified release");
  if (a.status === "Update Available" && n < 2) err(f, "status Update Available requires a newer release on top of an earlier one");
  if ((a.status === "Available" || a.status === "Update Available") && !a.packageId) err(f, "a released app needs its confirmed packageId");
  if (a.status === "Completed" && n) err(f, "has releases but status is Completed (use Available once the release is verified)");
  if (a.status === "In Development" && n) err(f, "has releases but status is In Development (use Available, or Temporarily Unavailable to pause downloads)");
}

if (errors.length) { console.error(`Catalogue check failed (${errors.length}):\n- ` + errors.join("\n- ")); process.exit(1); }
console.log(`Catalogue OK: ${slugs.size} apps checked.`);
