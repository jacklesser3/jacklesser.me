// Preserve both extensionless URLs and existing .html URLs on GitHub Pages.
// Next's export also creates route directories for RSC payloads; an index
// document prevents those directories from masking their sibling HTML pages.
import { readdir, copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

async function visit(dir, route = "") {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && !entry.name.startsWith("_") && !entry.name.startsWith(".")) {
      await visit(path.join(dir, entry.name), path.join(route, entry.name));
    } else if (entry.isFile() && entry.name === "page.tsx" && route) {
      const destination = path.join("out", route);
      await mkdir(destination, { recursive: true });
      await copyFile(path.join("out", `${route}.html`), path.join(destination, "index.html"));
    }
  }
}
await visit("src/app");

// The cinematic homepage is a standalone document with its own motion and audio.
await import("./home/render.cjs");

// Standalone HTML bypasses the Next layout. Cover the final export, including
// new nested pages, while preserving the layout and homepage integrations.
const measurementId = "G-WZ5S3RRH03";
const analytics = `<script async src="https://www.googletagmanager.com/gtag/js?id=${measurementId}"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('js', new Date());
  gtag('config', '${measurementId}');
</script>`;

for (const file of await readdir("out", { recursive: true })) {
  if (!/\.html?$/i.test(file)) continue;
  const destination = path.join("out", file);
  let html = await readFile(destination, "utf8");
  const readingPage = /^(timeless|shelf|freedom-tech|freedom-from-tech)(\/index)?\.html$/.test(file)
    || html.includes("editorial-accessibility.css");
  if (readingPage && !html.includes('/season.js')) {
    html = html.replace(/<\/head>/i, '<link rel="stylesheet" href="/season.css"><script defer src="/season.js"></script></head>');
    await writeFile(destination, html);
  }
  // Keep the writing surface free of third-party analytics scripts.
  if (file === "writersblock/index.html" || html.includes(measurementId)) continue;
  if (!/<\/head>/i.test(html)) throw new Error(`Missing head in ${file}`);
  await writeFile(destination, html.replace(/<\/head>/i, analytics + "\n</head>"));
}
