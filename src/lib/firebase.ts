/// <reference types="vite/client" />
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import toast from 'react-hot-toast';

// Default config from local file (used in AI Studio / Development)
import localConfig from '../../firebase-applet-config.json';

// Use environment variables (VITE_*) as primary source for Vercel/Production
// Fallback to localConfig if environment variables are not set
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || localConfig.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || localConfig.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || localConfig.projectId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || localConfig.storageBucket,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || localConfig.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || localConfig.appId,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || localConfig.measurementId,
};

const databaseId = import.meta.env.VITE_FIREBASE_DATABASE_ID || (localConfig as any).firestoreDatabaseId || '(default)';

// Use '(default)' if databaseId happens to be the projectId (common misconfiguration)
const finalDatabaseId = (databaseId === firebaseConfig.projectId) 
  ? '(default)' 
  : databaseId;

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, finalDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const signIn = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    if (result.user) {
      toast.success(`Selamat datang, ${result.user.displayName || 'Admin'}!`);
    }
  } catch (error: any) {
    console.error('Login error:', error);
    if (error.code === 'auth/popup-closed-by-user') {
      toast.error('Login dibatalkan.');
    } else {
      toast.error('Gagal masuk. Silakan coba lagi.');
    }
  }
};

export const signOut = async () => {
  try {
    await auth.signOut();
    toast.success('Berhasil keluar.');
  } catch (error) {
    toast.error('Gagal keluar.');
  }
};

async function testConnection() {
  try {
    // Only test connection if we have a real project ID and not a placeholder
    const isPlaceholder = !firebaseConfig.projectId || firebaseConfig.projectId.includes('YOUR_PROJECT_ID');
    if (!isPlaceholder) {
      await getDocFromServer(doc(db, 'test', 'connection'));
    }
  } catch (error: any) {
    // We silent this during development to avoid showing "offline" errors 
    // when the cause is actually just unconfigured domain or missing DB.
    console.debug("Firebase connection check (intended):", error.message);
  }
}
testConnection();
