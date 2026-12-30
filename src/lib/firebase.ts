/// <reference types="vite/client" />
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { getFirestore, doc, collection, getDocFromServer } from 'firebase/firestore';
import toast from 'react-hot-toast';

// Default config from local file (used in AI Studio / Development)
import localConfig from '../../firebase-applet-config.json';

// Priority: 
// 1. Environment variables (if they are NOT the old project)
// 2. localConfig (provisioned by AI Studio)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || localConfig.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || localConfig.projectId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || localConfig.storageBucket,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || localConfig.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || localConfig.appId,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || localConfig.measurementId,
};

if (!firebaseConfig.apiKey) {
  console.warn('Firebase API Key is missing. Please set VITE_FIREBASE_API_KEY in your environment variables.');
}

const rawDatabaseId = import.meta.env.VITE_FIREBASE_DATABASE_ID || (localConfig as any).firestoreDatabaseId || '(default)';
const databaseId = rawDatabaseId === firebaseConfig.projectId ? '(default)' : rawDatabaseId;

const app = initializeApp(firebaseConfig);
export const db = databaseId === '(default)' ? getFirestore(app) : getFirestore(app, databaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('https://www.googleapis.com/auth/drive.file');

// Cache the access token in memory
let cachedAccessToken: string | null = null;

export const getCachedAccessToken = () => cachedAccessToken;
export const setCachedAccessToken = (token: string | null) => {
  cachedAccessToken = token;
};

/**
 * Returns a collection reference scoped to the current authenticated user.
 * Path should be relative to the user document: e.g. "students"
 */
export const getUserCollection = (path: string) => {
  if (!auth.currentUser) throw new Error('User not authenticated');
  return collection(db, 'users', auth.currentUser.uid, path);
};

/**
 * Returns a document reference scoped to the current authenticated user.
 * Path parts: e.g. "settings", "school"
 */
export const getUserDoc = (coll: string, docId: string) => {
  if (!auth.currentUser) throw new Error('User not authenticated');
  return doc(db, 'users', auth.currentUser.uid, coll, docId);
};

export const signIn = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (credential?.accessToken) {
      cachedAccessToken = credential.accessToken;
    }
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

export const connectGoogleDrive = async (): Promise<string | null> => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Gagal mendapatkan token akses Google Drive.');
    }
    cachedAccessToken = credential.accessToken;
    toast.success('Google Drive berhasil dihubungkan!');
    return cachedAccessToken;
  } catch (error: any) {
    console.error('Error connecting Google Drive:', error);
    if (error.code === 'auth/popup-closed-by-user') {
      toast.error('Koneksi Google Drive dibatalkan.');
    } else {
      toast.error('Gagal menghubungkan Google Drive.');
    }
    return null;
  }
};

export const signOut = async () => {
  try {
    await auth.signOut();
    cachedAccessToken = null;
    toast.success('Berhasil keluar.');
  } catch (error) {
    toast.error('Gagal keluar.');
  }
};

// Reset access token when out of auth state
auth.onAuthStateChanged((user) => {
  if (!user) {
    cachedAccessToken = null;
  }
});
