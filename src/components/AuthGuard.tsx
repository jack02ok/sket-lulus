import React from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, signIn } from '../lib/firebase';
import { LogIn } from 'lucide-react';

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const [user, loading, error] = useAuthState(auth);

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-gray-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-gray-50 p-4 font-sans">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
          <div className="mb-6 flex justify-center">
            <div className="rounded-full bg-blue-100 p-4">
              <LogIn className="h-8 w-8 text-blue-600" />
            </div>
          </div>
          <h1 className="mb-2 text-center text-2xl font-bold text-gray-900">Admin SKL SD</h1>
          <p className="mb-8 text-center text-gray-600">Silakan masuk dengan akun Google Anda untuk mengelola SKL.</p>
          <button
            onClick={signIn}
            className="flex w-full items-center justify-center gap-3 rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition-colors hover:bg-blue-700 active:scale-[0.98]"
          >
            Masuk dengan Google
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
