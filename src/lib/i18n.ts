import en from "../i18n/en.json";
import ta from "../i18n/ta.json";

export const LANGS = ["en", "ta"] as const;
export type Lang = (typeof LANGS)[number];
const dict: Record<Lang, Record<string, string>> = { en, ta };

/** Translate a UI key. Missing keys fail loudly at build time instead of shipping blanks. */
export function t(lang: Lang, key: string, vars: Record<string, string | number> = {}): string {
  const s = dict[lang][key];
  if (s === undefined) throw new Error(`Missing ${lang} translation: ${key}`);
  // Placeholders without a value are kept (e.g. "{n} apps" filled in later by the page script).
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

/** English lives at the root, Tamil under /ta/. `p` is a root-relative path like "/apps/". */
export const href = (lang: Lang, p = "/") => (lang === "en" ? p : `/ta${p}`);

/** Static paths for the optional [...lang] segment: undefined = English (root), "ta" = Tamil. */
export const langPaths = () => [{ params: { lang: undefined } }, { params: { lang: "ta" } }];
export const langOf = (param: string | undefined): Lang => (param === "ta" ? "ta" : "en");

/** Strip the /ta prefix to get the same page in the other language. */
export const otherLangHref = (lang: Lang, pathname: string) => {
  const base = lang === "ta" ? pathname.replace(/^\/ta(?=\/|$)/, "") || "/" : pathname;
  return lang === "ta" ? base : `/ta${base}`;
};
