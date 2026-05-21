import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Settings, GraduationCap, Printer, LogOut, Menu, X, FileText, Mail, ShieldCheck } from 'lucide-react';
import { auth, signOut } from '../lib/firebase';
import { cn } from '../lib/utils';

export function Layout({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { name: 'Dashboard', path: '/', icon: Home },
    { name: 'Siswa', path: '/students', icon: GraduationCap },
    { name: 'Masal SKL', path: '/bulk-print', icon: Printer },
    { name: 'Masal Transkrip', path: '/bulk-print-transcript', icon: FileText },
    { name: 'Masal Amplop', path: '/bulk-print-envelope', icon: Mail },
    { name: 'Masal SKKB', path: '/bulk-print-skkb', icon: ShieldCheck },
    { name: 'Pengaturan', path: '/settings', icon: Settings },
  ];

  return (
    <div className="flex min-h-screen bg-gray-50 font-sans">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/50 transition-opacity lg:hidden" 
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-xl transition-transform lg:static lg:block lg:translate-x-0 print:hidden",
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
        data-html2canvas-ignore
      >
        <div className="flex h-full flex-col">
          <div className="flex h-20 items-center justify-between border-b px-6">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-blue-600 p-2 text-white">
                <GraduationCap className="h-6 w-6" />
              </div>
              <span className="text-xl font-black tracking-tight text-gray-900">APP SKL PRO</span>
            </div>
            <button className="lg:hidden" onClick={() => setIsSidebarOpen(false)}>
              <X className="h-6 w-6 text-gray-400" />
            </button>
          </div>

          <nav className="flex-1 space-y-1 p-4">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors",
                    isActive 
                      ? "bg-blue-50 text-blue-700" 
                      : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  )}
                  onClick={() => setIsSidebarOpen(false)}
                >
                  <item.icon className={cn("h-5 w-5", isActive ? "text-blue-600" : "text-gray-400")} />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          <div className="border-t p-4">
            <div className="mb-4 flex items-center gap-3 px-2">
              <img 
                src={auth.currentUser?.photoURL || ''} 
                alt="Profile" 
                className="h-8 w-8 rounded-full bg-gray-200" 
              />
              <div className="flex-1 overflow-hidden">
                <p className="truncate text-sm font-semibold text-gray-900">{auth.currentUser?.displayName}</p>
                <p className="truncate text-xs text-gray-500">{auth.currentUser?.email}</p>
              </div>
            </div>
            <button 
              onClick={signOut}
              className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
            >
              <LogOut className="h-5 w-5" />
              Keluar
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1">
        {/* Header */}
        <header 
          className="sticky top-0 z-30 flex h-20 items-center justify-between border-b bg-white/80 px-6 backdrop-blur-md lg:hidden print:hidden"
          data-html2canvas-ignore
        >
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-blue-600 p-2 text-white">
              <GraduationCap className="h-6 w-6" />
            </div>
            <span className="text-xl font-black tracking-tight text-gray-900">SKL PRO</span>
          </div>
          <button onClick={() => setIsSidebarOpen(true)}>
            <Menu className="h-6 w-6 text-gray-600" />
          </button>
        </header>

        <div className="flex-1 px-6 py-8">
          {children}
        </div>

        {/* Footer */}
        <footer 
          className="border-t bg-white px-6 py-8 print:hidden"
          data-html2canvas-ignore
        >
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 md:flex-row">
            <div className="text-center md:text-left">
              <p className="text-sm text-gray-500">
                &copy; {new Date().getFullYear()} <span className="font-semibold text-gray-900">App SKL Pro</span>. Seluruh Hak Cipta Dilindungi.
              </p>
            </div>
            <div className="text-center md:text-right">
              <p className="text-xs font-medium text-gray-400">
                Dikembangkan oleh:
              </p>
              <p className="text-sm font-semibold text-gray-700">
                Jaka Saputra & Aziz Zulkarnain
              </p>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
