<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/c230bc6a-f2e2-4a47-aa92-f7da78ad97de

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set `VITE_FIREBASE_API_KEY` in `.env.local` to the API key from your Firebase Web App configuration. If you use a different Firebase project, set the matching `VITE_FIREBASE_*` values. Set `GEMINI_API_KEY` for Gemini API calls.
3. Run the app:
   `npm run dev`

## Vercel deployment

Set `VITE_FIREBASE_API_KEY` for each Vercel environment you deploy to (Production and Preview), then redeploy. Vercel runs `npm run build:deploy`, which rejects a build with a missing or blank key.

## Integrasi Superapp SD (draft)
Rancangan adapter v1, validasi impor dan rencana transisi QR: [docs/INTEGRATION_SUPERAPP.md](docs/INTEGRATION_SUPERAPP.md). Belum siap aktivasi produksi.

Uji lokal tanpa proyek Firebase nyata: Node 24, Java 21, npm ci, npm run lint, npx vitest run src/lib/utils.test.ts, node --test tests/integration/graduation.test.mjs, dan Firestore emulator demo (lihat workflow integration-check.yml).
