import { defineConfig } from "astro/config";

// Static site. English at the root, Tamil under /ta/.
export default defineConfig({
  site: "https://apps.samtechbuilds.com",
  trailingSlash: "always",
  build: { format: "directory" },
  output: "static",
});
