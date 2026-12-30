import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import './index.css';

function StartupError() {
  return (
    <main role="alert" className="flex min-h-screen items-center justify-center p-6">
      <section className="max-w-md space-y-3">
        <h1 className="text-xl font-bold">SKL Pro belum bisa dibuka</h1>
        <p>Coba muat ulang halaman. Jika masalah berlanjut, hubungi operator sekolah.</p>
        <button className="rounded-md border px-4 py-2" onClick={() => window.location.reload()}>
          Muat ulang
        </button>
      </section>
    </main>
  );
}

const root = createRoot(document.getElementById('root')!, {
  onUncaughtError(error: unknown) {
    queueMicrotask(() => showStartupError(error));
  },
});

function showStartupError(error: unknown) {
  console.error('SKL Pro could not start:', error);
  root.render(<StartupError />);
}

import('./App.tsx').then(({default: App}) => {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}, showStartupError);
