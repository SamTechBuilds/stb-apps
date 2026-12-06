import type { Lang } from "./i18n";

export type Status = "In Development" | "Completed" | "Available" | "Update Available" | "Temporarily Unavailable";
type Bi<T> = Record<Lang, T>;
export interface Screenshot { src: string; alt: Bi<string>; }
export interface App {
  slug: string; name: string; packageId: string | null; status: Status; category: string; order: number;
  tagline: Bi<string>; summary: Bi<string>; features: Bi<string[]>;
  languages: Lang[]; free: boolean; ads: boolean; offline: boolean;
  icon: string | null; screenshots: Screenshot[]; permissions: Bi<string[]> | null;
}
export interface Release {
  version: string; versionCode: number; date: string; apkUrl: string; sha256: string;
  sizeBytes: number; minAndroid: string; signed: true; notes: Bi<string[]>;
  /** Optional backup copy of the same file (Google Drive). Never the only way to download. */
  mirrorUrl?: string;
}

const appFiles = import.meta.glob<{ default: App }>("../../catalog/apps/*.json", { eager: true });
const relFiles = import.meta.glob<{ default: { slug: string; releases: Release[] } }>("../../catalog/releases/*.json", { eager: true });

export const apps: App[] = Object.values(appFiles).map((m) => m.default).sort((a, b) => a.order - b.order);
const releases = new Map(Object.values(relFiles).map((m) => [m.default.slug, m.default.releases]));

/** Newest first. Only validated, signed GitHub Releases ever reach this list (scripts/validate-catalog.mjs). */
export const releasesOf = (slug: string): Release[] =>
  [...(releases.get(slug) ?? [])].sort((a, b) => b.versionCode - a.versionCode);
export const latest = (slug: string): Release | undefined => releasesOf(slug)[0];
export const categories = [...new Set(apps.map((a) => a.category))];
export const statuses = [...new Set(apps.map((a) => a.status))];

export const statusCode: Record<Status, string> = { "In Development": "dev", "Completed": "done", "Available": "live", "Update Available": "update", "Temporarily Unavailable": "off" };
/** A download is offered only for these statuses, and only with a validated release. */
export const downloadable = (s: Status) => s === "Available" || s === "Update Available";
export const REPO = "SamTechBuilds/stb-freetools-releases"; // public APK distribution repository
export const releaseNotesUrl = (slug: string, version: string) => `https://github.com/${REPO}/releases/tag/${slug}-v${version}`;
export const TELEGRAM = "https://t.me/SamTechBuilds";
export const fmtSize = (b: number) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : b >= 1024 ? `${Math.round(b / 1024)} KB` : `${b} bytes`);
export const fmtDate = (iso: string, lang: Lang) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString(lang === "ta" ? "ta-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
