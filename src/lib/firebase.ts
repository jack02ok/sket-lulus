/// <reference types="vite/client" />
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import toast from 'react-hot-toast';

// Default config from local file (used in AI Studio / Development)
import localConfig from '../../firebase-applet-config.json';

// Priority: 
// 1. Environment variables (if they are NOT the old project)
// 2. localConfig (provisioned by AI Studio)
const envProjectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
const preferredProjectId = (envProjectId && envProjectId !== 'skl-7d73a') ? envProjectId : localConfig.projectId;

const firebaseConfig = {
  apiKey: (preferredProjectId === envProjectId) ? (import.meta.env.VITE_FIREBASE_API_KEY || localConfig.apiKey) : localConfig.apiKey,
  authDomain: (preferredProjectId === envProjectId) ? (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || localConfig.authDomain) : localConfig.authDomain,
  projectId: preferredProjectId,
  storageBucket: (preferredProjectId === envProjectId) ? (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || localConfig.storageBucket) : localConfig.storageBucket,
  messagingSenderId: (preferredProjectId === envProjectId) ? (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || localConfig.messagingSenderId) : localConfig.messagingSenderId,
  appId: (preferredProjectId === envProjectId) ? (import.meta.env.VITE_FIREBASE_APP_ID || localConfig.appId) : localConfig.appId,
  measurementId: (preferredProjectId === envProjectId) ? (import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || localConfig.measurementId) : localConfig.measurementId,
};

const rawDatabaseId = import.meta.env.VITE_FIREBASE_DATABASE_ID || (localConfig as any).firestoreDatabaseId || '(default)';
const databaseId = rawDatabaseId === firebaseConfig.projectId ? '(default)' : rawDatabaseId;

console.log('--- FIREBASE CONNECTION INFO ---');
console.log('Active Project ID:', firebaseConfig.projectId);
console.log('Active Database ID:', databaseId);
if (firebaseConfig.projectId === 'skl-7d73a') {
  console.error('CRITICAL: App is still connected to the OLD project (skl-7d73a). Please check environment variables.');
} else {
  console.log('Successfully switched to project:', firebaseConfig.projectId);
}
console.log('--------------------------------');

const app = initializeApp(firebaseConfig);
export const db = databaseId === '(default)' ? getFirestore(app) : getFirestore(app, databaseId);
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
