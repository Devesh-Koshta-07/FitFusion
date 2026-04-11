import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

dotenv.config({ path: path.join(projectRoot, ".env") });

const outputArg = process.argv[2];
const outputDirectory = outputArg
  ? path.resolve(projectRoot, outputArg)
  : path.join(projectRoot, "dist", "public");

const siteUrl = (
  process.env.VITE_SITE_URL ||
  process.env.FRONTEND_URL ||
  "http://localhost:3001"
)
  .trim()
  .replace(/\/$/, "");

const routes = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/store", changefreq: "daily", priority: "0.8" },
  { path: "/experiences", changefreq: "weekly", priority: "0.7" },
];

const lastmod = new Date().toISOString();

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes
  .map(
    (route) => `  <url>
    <loc>${siteUrl}${route.path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>
`;

const robots = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /dashboard
Disallow: /login
Disallow: /register

Sitemap: ${siteUrl}/sitemap.xml
`;

fs.mkdirSync(outputDirectory, { recursive: true });
fs.writeFileSync(path.join(outputDirectory, "sitemap.xml"), sitemap, "utf8");
fs.writeFileSync(path.join(outputDirectory, "robots.txt"), robots, "utf8");

console.log(`[seo] Generated sitemap.xml and robots.txt in ${outputDirectory}`);
