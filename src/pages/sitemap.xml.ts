import type { APIRoute } from "astro";
import { apps } from "../lib/catalog";

const pages = ["/", "/apps/", "/download-help/", "/about/", "/support/", "/privacy/", ...apps.map((a) => `/apps/${a.slug}/`)];
export const GET: APIRoute = ({ site }) => {
  const u = (p: string) => new URL(p, site).href;
  const body = pages.map((p) => `  <url><loc>${u(p)}</loc>
    <xhtml:link rel="alternate" hreflang="en" href="${u(p)}"/>
    <xhtml:link rel="alternate" hreflang="ta" href="${u(`/ta${p}`)}"/>
  </url>
  <url><loc>${u(`/ta${p}`)}</loc>
    <xhtml:link rel="alternate" hreflang="en" href="${u(p)}"/>
    <xhtml:link rel="alternate" hreflang="ta" href="${u(`/ta${p}`)}"/>
  </url>`).join("\n");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${body}
</urlset>
`, { headers: { "Content-Type": "application/xml" } });
};
