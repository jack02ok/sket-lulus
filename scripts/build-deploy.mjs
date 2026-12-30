import { build, loadEnv } from 'vite';

const { VITE_FIREBASE_API_KEY } = loadEnv('production', process.cwd(), 'VITE_');
if (!VITE_FIREBASE_API_KEY?.trim()) {
  throw new Error('VITE_FIREBASE_API_KEY is required. Set the Firebase Web App API key for the deployment environment and rebuild.');
}

await build({ mode: 'production' });
