// Verify that every listed release matches the file actually published on GitHub Releases:
// downloads each APK from its apkUrl and compares SHA-256 and size with the catalogue.
//   npm run release:sync            (all apps)
//   npm run release:sync -- stashmap
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const only = process.argv[2];
let bad = 0, checked = 0;
for (const f of readdirSync(join(ROOT, "catalog/releases")).filter((f) => f.endsWith(".json"))) {
  const { slug, releases } = JSON.parse(readFileSync(join(ROOT, "catalog/releases", f), "utf8"));
  if (only && slug !== only) continue;
  for (const r of releases) {
    checked++;
    const res = await fetch(r.apkUrl, { redirect: "follow" });
    if (!res.ok) { console.error(`✗ ${slug} ${r.version}: HTTP ${res.status} for ${r.apkUrl}`); bad++; continue; }
    const buf = Buffer.from(await res.arrayBuffer());
    const sha = createHash("sha256").update(buf).digest("hex");
    if (sha !== r.sha256 || buf.length !== r.sizeBytes) { console.error(`✗ ${slug} ${r.version}: published file differs (sha ${sha}, ${buf.length} bytes)`); bad++; }
    else console.log(`✓ ${slug} ${r.version}: matches (${buf.length} bytes)`);
  }
}
console.log(checked ? `${checked - bad}/${checked} releases verified.` : "No releases listed yet.");
process.exit(bad ? 1 : 0);
