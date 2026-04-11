# FiTusion

FiTusion is a Vite + React frontend with an Express API for gym memberships, attendance, storefront ordering, AI coaching, and community experiences.

## What changed

- Fixed the blank-screen boot issue by mounting the frontend inside `AuthProvider`, `StoreProvider`, an app router, and an `ErrorBoundary`.
- Added route handling for the storefront, dashboard pages, AI tools, community pages, and dream-physique subroutes.
- Made the backend safer for split deployment:
  - production auth cookies now support cross-site Vercel frontend -> Render backend traffic
  - the API no longer assumes a frontend bundle exists on the server
- Added SEO basics:
  - stronger default metadata in [`client/index.html`](client/index.html)
  - runtime SEO tags for important routes
  - product-level metadata and structured data
  - generated `robots.txt` and `sitemap.xml`
  - `site.webmanifest`
- Added deployment config:
  - [`vercel.json`](vercel.json)
  - [`render.yaml`](render.yaml)
  - [`.env.example`](.env.example)

## Local development

Install dependencies at the repo root:

```bash
npm install
```

Create a local env file from the example:

```bash
copy .env.example .env
```

Run frontend and backend together:

```bash
npm run dev
```

Frontend: `http://localhost:3001`

Backend health check: `http://localhost:5000/api/health`

## Build commands

Frontend build:

```bash
npm run build:client
```

Backend build:

```bash
npm run build:server
```

Full build:

```bash
npm run build
```

## Vercel frontend

Deploy the frontend from the repo root, not from the nested `client/` package. The root Vite config already uses `client/` as the frontend source directory.

Recommended Vercel settings:

- Framework preset: `Vite`
- Root directory: `.`
- Build command: `npm run vercel-build`
- Output directory: `dist/public`

Required frontend env vars:

- `VITE_API_BASE_URL=https://your-render-api.onrender.com/api/v1`
- `VITE_SITE_URL=https://your-frontend-domain.vercel.app`
- `VITE_GOOGLE_CLIENT_ID=...` if Google sign-in is enabled

## Render backend

You can use [`render.yaml`](render.yaml) or configure the service manually.

Recommended Render settings:

- Root directory: `.`
- Build command: `npm run render-build`
- Start command: `npm run start`
- Health check path: `/api/health`

Required backend env vars:

- `NODE_ENV=production`
- `FRONTEND_URL=https://your-frontend-domain.vercel.app`
- `CORS_ORIGIN=https://your-frontend-domain.vercel.app`
- `MONGODB_URI=...`
- `JWT_SECRET=...`
- `JWT_REFRESH_SECRET=...`
- `COOKIE_SAME_SITE=none`
- `COOKIE_SECURE=true`
- `GOOGLE_CLIENT_ID=...` and `GOOGLE_CLIENT_SECRET=...` if Google sign-in is enabled

If you use Google OAuth, also set:

- `GOOGLE_REDIRECT_URI=https://your-render-api.onrender.com/api/v1/auth/callback/google`

## SEO notes

This repo now includes the basics Google expects to crawl a public site cleanly, but no code change can guarantee immediate ranking or instant appearance in search results.

After deployment you should still:

1. Set a real production value for `VITE_SITE_URL`
2. Make sure `robots.txt` and `sitemap.xml` are accessible on the frontend domain
3. Submit the sitemap in Google Search Console
4. Request indexing for the homepage after launch

## Useful files

- Frontend entry: [`client/src/main.tsx`](client/src/main.tsx)
- App router: [`client/src/App.tsx`](client/src/App.tsx)
- SEO helper: [`client/src/components/Seo.tsx`](client/src/components/Seo.tsx)
- API server: [`server/index.ts`](server/index.ts)
- Auth cookie config: [`server/utils/auth.ts`](server/utils/auth.ts)
