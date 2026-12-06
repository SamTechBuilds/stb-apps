// Add a signed release to the catalogue from the APK file you are about to publish.
// Computes SHA-256 and size from the real file, writes catalog/releases/<slug>.json and prints
// the GitHub CLI command that uploads the same file to the matching release tag.
//
//   npm run release:add -- --slug unitwise --apk path/to/unitwise-1.0.0.apk \
//     --version 1.0.0 --version-code 1 --min-android 7.0 \
//     --notes-en "First release" --notes-ta "முதல் வெளியீடு"
//
// Run it only on a SIGNED release build. The keystore never leaves your PC and is never committed.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { basename, join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const REPO = "SamTechBuilds/stb-freetools-releases"; // public APK distribution repository
const args = {};
for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, "")] = process.argv[i + 1];
const need = ["slug", "apk", "version", "version-code", "min-android", "notes-en", "notes-ta"];
const missing = need.filter((k) => !args[k]);
if (missing.length) { console.error(`Missing: ${missing.map((k) => "--" + k).join(" ")}`); process.exit(1); }
const { slug, apk, version } = args;
if (!existsSync(join(ROOT, "catalog/apps", `${slug}.json`))) { console.error(`Unknown app: ${slug}`); process.exit(1); }
if (!existsSync(apk) || !apk.endsWith(".apk")) { console.error(`APK not found: ${apk}`); process.exit(1); }

const buf = readFileSync(apk);
if (buf.subarray(0, 2).toString() !== "PK") { console.error("That file is not an APK (zip) archive."); process.exit(1); }
// A signed APK carries a v2/v3 signing block ("APK Sig Block 42") or a v1 META-INF signature.
const signed = buf.includes(Buffer.from("APK Sig Block 42")) || /META-INF\/[^/]+\.(RSA|EC|DSA)/.test(buf.toString("latin1"));
if (!signed) { console.error("No APK signature found. Build a signed release (not a debug or unsigned build)."); process.exit(1); }

const file = `${slug}-${version}.apk`;
const tag = `${slug}-v${version}`;
const entry = {
  version, versionCode: Number(args["version-code"]), date: new Date().toISOString().slice(0, 10),
  apkUrl: `https://github.com/${REPO}/releases/download/${tag}/${file}`,
  sha256: createHash("sha256").update(buf).digest("hex"), sizeBytes: statSync(apk).size,
  minAndroid: args["min-android"], signed: true,
  notes: { en: args["notes-en"].split("|").map((s) => s.trim()), ta: args["notes-ta"].split("|").map((s) => s.trim()) },
};
const relPath = join(ROOT, "catalog/releases", `${slug}.json`);
const rel = JSON.parse(readFileSync(relPath, "utf8"));
if (rel.releases.some((r) => r.version === version || r.versionCode === entry.versionCode)) { console.error("That version or versionCode is already listed."); process.exit(1); }
rel.releases.unshift(entry);
writeFileSync(relPath, JSON.stringify(rel, null, 2) + "\n");

console.log(`Added ${slug} ${version} (${entry.sizeBytes} bytes, sha256 ${entry.sha256})`);
console.log(`\nNext:\n 1. Rename or copy the APK to ${file} (the name must match the URL).`);
console.log(` 2. gh release create ${tag} "${file}" --repo ${REPO} --title "${slug} ${version}" --notes "${entry.notes.en.join("; ")}"`);
console.log(` 3. Set "status": "Available" (or "Update Available" for a newer version) in catalog/apps/${slug}.json, run npm run build, then commit.`);
console.log(` 4. After deploying, run: npm run release:sync -- ${slug} to confirm the published file matches.`);
