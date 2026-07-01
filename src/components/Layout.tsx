import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Settings, GraduationCap, Printer, LogOut, Menu, X, FileText, Mail, ShieldCheck, Sun, Moon, Bell, Clock, User, Trash, PlusCircle, Edit, Info, Activity, ChevronRight } from 'lucide-react';
import { auth, signOut, getUserCollection } from '../lib/firebase';
import { cn } from '../lib/utils';
import { useTheme } from './ThemeContext';
import { useCollection } from 'react-firebase-hooks/firestore';
import { query, orderBy, limit } from 'firebase/firestore';
import { ActivityLog } from '../types';

function formatLogTime(isoString: string) {
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    }) + ', ' + d.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
    });
  } catch (e) {
    return isoString;
  }
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);
  const [isBellOpen, setIsBellOpen] = useState(false);
  const [activeBellTab, setActiveBellTab] = useState<'updates' | 'activity'>('updates');
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();

  const [logsValue] = useCollection(
    query(getUserCollection('logs'), orderBy('timestamp', 'desc'), limit(15))
  );
  const logs = logsValue?.docs.map(doc => ({ id: doc.id, ...doc.data() } as ActivityLog)) || [];

  const navItems = [
    { name: 'Dashboard', path: '/', icon: Home },
    { name: 'Siswa', path: '/students', icon: GraduationCap },
    { name: 'Masal SKL', path: '/bulk-print', icon: Printer },
    { name: 'Masal Transkrip', path: '/bulk-print-transcript', icon: FileText },
    { name: 'Masal SKNR', path: '/bulk-print-sknr', icon: FileText },
    { name: 'Masal SKNPD', path: '/bulk-print-sknpd', icon: FileText },
    { name: 'Masal Amplop', path: '/bulk-print-envelope', icon: Mail },
    { name: 'Masal SKKB', path: '/bulk-print-skkb', icon: ShieldCheck },
    { name: 'SK Kelulusan', path: '/print-sk', icon: FileText },
    { name: 'Pengaturan', path: '/settings', icon: Settings },
    { name: 'Versi & Pembaruan', path: '/updates', icon: Info },
  ];

  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-gray-950 font-sans transition-colors duration-200">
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
          "fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-gray-900 border-r border-gray-100 dark:border-gray-800/80 shadow-xl transition-all duration-300 print:hidden",
          isSidebarOpen ? "translate-x-0" : "-translate-x-full",
          isDesktopSidebarOpen ? "lg:static lg:translate-x-0 lg:block" : "lg:fixed lg:-translate-x-full lg:hidden"
        )}
        data-html2canvas-ignore
      >
        <div className="flex h-full flex-col">
          <div className="flex h-20 items-center justify-between border-b border-gray-100 dark:border-gray-800 px-6">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-blue-600 p-2 text-white">
                <GraduationCap className="h-6 w-6" />
              </div>
              <span className="text-xl font-black tracking-tight text-gray-900 dark:text-white block truncate">APP SKL PRO</span>
            </div>
            <button className="lg:hidden" onClick={() => setIsSidebarOpen(false)}>
              <X className="h-6 w-6 text-gray-400 dark:text-gray-500" />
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
                      ? "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 font-bold" 
                      : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-200"
                  )}
                  onClick={() => setIsSidebarOpen(false)}
                >
                  <item.icon className={cn("h-5 w-5 shrink-0", isActive ? "text-blue-600 dark:text-blue-500" : "text-gray-400")} />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* Sidebar Footer / Version Info */}
          <div className="p-4 border-t border-gray-100 dark:border-gray-800 bg-gray-55/40 dark:bg-gray-950/20">
            <Link to="/updates" className="flex items-center justify-between rounded-xl p-3 hover:bg-gray-100 dark:hover:bg-gray-800/60 transition-all border border-transparent hover:border-gray-200/20 group">
              <div className="flex items-center gap-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 group-hover:bg-blue-600 group-hover:text-white transition-all">
                  <Info className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[11px] font-black text-gray-850 dark:text-gray-200">SKL Pro v3.9.3</p>
                  <p className="text-[9px] font-semibold text-gray-450 dark:text-gray-550 mt-0.5">Rilis Teraktif</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-gray-300 group-hover:text-gray-550 dark:group-hover:text-gray-450 group-hover:translate-x-0.5 transition-all" />
            </Link>
          </div>

        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 flex flex-col">
        {/* Header (Unified for Desktop & Mobile) */}
        <header 
          className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-gray-100 dark:border-gray-800 bg-white/80 dark:bg-gray-900/80 px-6 backdrop-blur-md print:hidden"
          data-html2canvas-ignore
        >
          {/* Header Left: Sidebar Toggle + App Branding */}
          <div className="flex items-center gap-4">
            <button 
              onClick={() => {
                if (window.innerWidth < 1024) {
                  setIsSidebarOpen(!isSidebarOpen);
                } else {
                  setIsDesktopSidebarOpen(!isDesktopSidebarOpen);
                }
              }}
              className="rounded-lg p-2.5 text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-100 transition-colors border border-gray-100/50 dark:border-gray-850"
              title="Sembunyikan/Tampilkan Menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            
            <div className={cn(
              "flex items-center gap-2 transition-all duration-300",
              isDesktopSidebarOpen ? "lg:opacity-0 lg:pointer-events-none lg:-translate-x-4" : "lg:opacity-100 lg:translate-x-0"
            )}>
              <div className="rounded-lg bg-blue-600 p-1.5 text-white shadow-md shadow-blue-500/10">
                <GraduationCap className="h-5 w-5" />
              </div>
              <span className="text-base font-black tracking-tight text-gray-950 dark:text-white">SKL PRO</span>
            </div>
          </div>

          {/* Header Right: Notification Bell popup + Dark/Light Mode switch + User Info */}
          <div className="flex items-center gap-3">
            
            {/* Notification & Logs system with interactive dropdown */}
            <div className="relative">
              <button 
                onClick={() => setIsBellOpen(!isBellOpen)}
                className={cn(
                  "relative rounded-lg p-2.5 text-gray-500 hover:bg-gray-100 hover:text-gray-150 dark:text-gray-450 dark:hover:bg-gray-800/80 dark:hover:text-gray-100 transition-colors border border-gray-100/50 dark:border-gray-850",
                  isBellOpen && "bg-blue-50/50 dark:bg-blue-955/35 text-blue-600 dark:text-blue-400 border-blue-100/50 dark:border-blue-900/30"
                )}
                title="Sistem & Aktivitas Log"
              >
                <Bell className="h-5 w-5" />
                <span className="absolute top-[3px] right-[3px] flex h-2.5 w-2.5 rounded-full bg-blue-600 dark:bg-blue-400 ring-2 ring-white dark:ring-gray-900 animate-pulse" />
              </button>

              {/* Bell dropdown modal markup */}
              {isBellOpen && (
                <>
                  <div className="fixed inset-0 z-40 bg-transparent" onClick={() => setIsBellOpen(false)} />
                  <div className="absolute right-0 top-full mt-3 z-50 w-96 max-w-[calc(100vw-2rem)] rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-2xl p-4 ring-1 ring-black/5 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-3 mb-3">
                      <div>
                        <h4 className="font-extrabold text-xs text-gray-900 dark:text-white flex items-center gap-1.5 uppercase tracking-wide">
                          <Bell className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                          Log & Pembaruan
                        </h4>
                        <p className="text-[9px] text-gray-400 dark:text-gray-500 font-bold mt-0.5">TERINTEGRASI SISTEM SKL PRO</p>
                      </div>
                      <button 
                        onClick={() => setIsBellOpen(false)}
                        className="rounded-full p-1 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-300 dark:text-gray-600 transition-colors"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Navigation Tabs */}
                    <div className="flex gap-1 rounded-lg bg-gray-55 dark:bg-gray-950 p-1 mb-3">
                      <button
                        onClick={() => setActiveBellTab('updates')}
                        className={cn(
                          "flex-1 text-center py-1.5 rounded-md text-[11px] font-black tracking-wide transition-all uppercase flex items-center justify-center gap-1.5",
                          activeBellTab === 'updates'
                            ? "bg-white dark:bg-gray-900 text-blue-600 dark:text-blue-400 shadow-sm border border-gray-100/50 dark:border-gray-800/50"
                            : "text-gray-500 hover:text-gray-900 dark:hover:text-gray-205"
                        )}
                      >
                        <Info className="h-3.5 w-3.5" />
                        Pembaruan
                      </button>
                      <button
                        onClick={() => setActiveBellTab('activity')}
                        className={cn(
                          "flex-1 text-center py-1.5 rounded-md text-[11px] font-black tracking-wide transition-all uppercase flex items-center justify-center gap-1.5",
                          activeBellTab === 'activity'
                            ? "bg-white dark:bg-gray-900 text-blue-600 dark:text-blue-400 shadow-sm border border-gray-100/50 dark:border-gray-800/50"
                            : "text-gray-500 hover:text-gray-900 dark:hover:text-gray-205"
                        )}
                      >
                        <Activity className="h-3.5 w-3.5" />
                        Aktivitas User
                      </button>
                    </div>

                    {/* Tab 1 content: Sistem Update Info */}
                    {activeBellTab === 'updates' && (
                      <div className="space-y-3.5 max-h-[340px] overflow-y-auto pr-1">
                        <div className="rounded-xl bg-blue-50/50 dark:bg-blue-950/20 p-3.5 border border-blue-100/50 dark:border-blue-900/40">
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-xs font-black text-blue-700 dark:text-blue-300">v3.9.3-Release (Rilis Terbaru)</span>
                            <span className="text-[9px] bg-emerald-500/10 px-2 py-0.5 rounded text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-black uppercase tracking-wider">Aktif</span>
                          </div>
                          <ul className="text-[11px] text-gray-600 dark:text-gray-400 list-disc list-inside space-y-1 font-medium leading-relaxed">
                            <li><b>Pintasan Keyboard Global:</b> Tambahan pintasan <code>Ctrl + P</code> untuk cetak dan <code>Ctrl + S</code> untuk simpan/unduh PDF atau ZIP di seluruh menu cetak satuan maupun massal.</li>
                            <li><b>Pencarian Cepat Dasbor:</b> Tekan <code>Ctrl + S</code> di dasbor siswa untuk menyorot kolom pencarian secara instan.</li>
                            <li><b>Keselarasan Transkrip:</b> Perbaikan layout tabel transkrip nilai agar menyajikan daftar mata pelajaran secara presisi sesuai dengan pengaturan mata pelajaran aktif tanpa memaksakan baris kosong tambahan.</li>
                          </ul>
                        </div>

                        <div className="border-l-2 border-blue-500 pl-3 py-0.5 ml-1">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-black text-gray-800 dark:text-gray-200">v3.8.0-Release</p>
                            <span className="text-[10px] text-gray-400 dark:text-gray-550 font-mono">25 Juni 2026</span>
                          </div>
                          <ul className="text-[11px] text-gray-550 dark:text-gray-400 list-disc list-inside mt-1 leading-relaxed font-semibold">
                            <li><b>Dokumen Baru SKNPD:</b> Penambahan menu terpisah untuk mencetak Surat Keterangan Nilai Peserta Didik (SKNPD) dengan penyajian Nilai Rapor Semester 7-11 dan Nilai TKA (Tes Kemampuan Akademik).</li>
                            <li><b>Bidang Input Nilai TKA:</b> Penambahan formulir input Nilai TKA Literasi dan Numerasi pada halaman edit data siswa secara interaktif.</li>
                            <li><b>Ekspor/Impor Excel TKA:</b> Dukungan otomatis dalam Format Impor & Edit Siswa untuk memetakan, mengunggah, dan mengunduh Nilai TKA Literasi serta Numerasi secara massal dengan mulus.</li>
                          </ul>
                        </div>

                        <div className="border-l-2 border-blue-500 pl-3 py-0.5 ml-1">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-black text-gray-800 dark:text-gray-200">v3.7.0-Release</p>
                            <span className="text-[10px] text-gray-400 dark:text-gray-550 font-mono">2 Juni 2026</span>
                          </div>
                          <ul className="text-[11px] text-gray-550 dark:text-gray-400 list-disc list-inside mt-1 leading-relaxed font-semibold">
                            <li><b>Kustomisasi Posisi Logo Kop:</b> Penempatan posisi logo secara dinamis (Kiri, Tengah, Kanan) via menu Pengaturan.</li>
                            <li><b>Koreksi Cetak Lampiran SK:</b> Penataan baris tabel terpisah multi-halaman berulang secara otomatis dan presisi tanpa tumpang tindih.</li>
                          </ul>
                        </div>

                        <div className="border-l-2 border-blue-500 pl-3 py-0.5 ml-1">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-black text-gray-800 dark:text-gray-200">v3.6.0-Release</p>
                            <span className="text-[10px] text-gray-400 dark:text-gray-550 font-mono">1 Juni 2026</span>
                          </div>
                          <p className="text-[11px] text-gray-550 dark:text-gray-400 mt-1 leading-relaxed font-semibold">
                            Optimasi unduh PDF massal stabil (anti blank), penyertaan micro-delay 200ms saat rendering cetak massal demi kelancaran memori browser, serta integrasi panel pratinjau PDF interaktif bawaan.
                          </p>
                        </div>

                        <div className="border-l-2 border-blue-500 pl-3 py-0.5 ml-1">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-black text-gray-800 dark:text-gray-200">v3.5.0-Release</p>
                            <span className="text-[10px] text-gray-400 dark:text-gray-550 font-mono">1 Juni 2026</span>
                          </div>
                          <p className="text-[11px] text-gray-550 dark:text-gray-400 mt-1 leading-relaxed font-semibold">
                            Sistem Cadangan & Pemulihan database (Backup & Restore JSON) mandiri serta penyelarasan cerdas Nomor SKL secara dinamis menggunakan Nomor Rujukan Utama di Pengaturan.
                          </p>
                        </div>

                        <div className="border-l-2 border-blue-500 pl-3 py-0.5 ml-1">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-black text-gray-800 dark:text-gray-200">v3.4.3-Release</p>
                            <span className="text-[10px] text-gray-400 dark:text-gray-550 font-mono">1 Juni 2026</span>
                          </div>
                          <p className="text-[11px] text-gray-550 dark:text-gray-400 mt-1 leading-relaxed font-semibold">
                            Manajemen mata pelajaran umum & muatan lokal (mulok) secara dinamis, disinkronkan langsung ke form input nilai siswa, SKL, Transkrip, dan SKNR secara real-time.
                          </p>
                        </div>

                        <div className="border-l-2 border-blue-500 pl-3 py-0.5 ml-1">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-black text-gray-800 dark:text-gray-200">v3.4.2-Release</p>
                            <span className="text-[10px] text-gray-400 dark:text-gray-550 font-mono">31 Mei 2026</span>
                          </div>
                          <p className="text-[11px] text-gray-550 dark:text-gray-400 mt-1 leading-relaxed font-semibold">
                            Sistem penataan daftar siswa lulus (lampiran SK) mengalir multi-halaman & rujukan nomor rujukan SKL diselaraskan merujuk SK Kelulusan Kasek.
                          </p>
                        </div>

                        <div className="border-l-2 border-blue-500 pl-3 py-0.5 ml-1">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-black text-gray-800 dark:text-gray-200">v3.4.1-Release</p>
                            <span className="text-[10px] text-gray-400 dark:text-gray-550 font-mono">31 Mei 2026</span>
                          </div>
                          <p className="text-[11px] text-gray-550 dark:text-gray-400 mt-1 leading-relaxed font-semibold">
                            Sistem tanda tangan kasek dibersihkan dari coretan garis luar teks bawaan browser, pembersih visual PDF striping shadow dan border, serta integrasi digital Google Drive.
                          </p>
                        </div>

                        <div className="border-l-2 border-blue-500 pl-3 py-0.5 ml-1">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-black text-gray-800 dark:text-gray-200">v3.4.0-Release</p>
                            <span className="text-[10px] text-gray-400 dark:text-gray-550 font-mono">29 Mei 2026</span>
                          </div>
                          <p className="text-[11px] text-gray-550 dark:text-gray-400 mt-1 leading-relaxed font-semibold">
                            Konfigurasi terpusat (SK Kepala Sekolah & SKNR), kustomisasi penuh layout (ukuran kertas, font, margin, orientasi) di menu Pengaturan, penambahan kolom Orang Tua/Wali, dan pembaruan unduh/impor Excel cerdas.
                          </p>
                        </div>

                        <div className="border-l-2 border-blue-500 pl-3 py-0.5 ml-1">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-black text-gray-800 dark:text-gray-200">v3.3.0-Release</p>
                            <span className="text-[10px] text-gray-400 dark:text-gray-550 font-mono">25 Mei 2026</span>
                          </div>
                          <p className="text-[11px] text-gray-550 dark:text-gray-400 mt-1 leading-relaxed font-semibold">
                            Fitur cetak masal baru Cetak SKNR Masal/Kolektif, dokumen resmi Surat Keputusan (SK) Kepala Sekolah, dan optimalisasi mode gelap.
                          </p>
                        </div>

                        <div className="border-l-2 border-blue-500 pl-3 py-0.5 ml-1">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-black text-gray-800 dark:text-gray-200">v3.2.0-Alpha</p>
                            <span className="text-[10px] text-gray-400 dark:text-gray-550 font-mono">20 Mei 2026</span>
                          </div>
                          <p className="text-[11px] text-gray-550 dark:text-gray-400 mt-1 leading-relaxed font-semibold">
                            Skema input baru (Semester 7 sampai 11), tampilan form nilai dinamis, dan penyelarasan rata-rata kalkulasi SKL & transkrip.
                          </p>
                        </div>

                        <div className="border-l-2 border-emerald-500 pl-3 py-0.5 ml-1">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-black text-gray-800 dark:text-gray-200">v3.1.0-Release</p>
                            <span className="text-[10px] text-gray-400 dark:text-gray-550 font-mono">15 Mei 2026</span>
                          </div>
                          <p className="text-[11px] text-gray-550 dark:text-gray-400 mt-1 leading-relaxed font-semibold">
                            Sistem Log Aktivitas untuk mencatat riwayat cetak digital secara real-time.
                          </p>
                        </div>

                        <div className="border-l-2 border-gray-200 dark:border-gray-800 pl-3 py-0.5 ml-1">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-black text-gray-400 dark:text-gray-500">v3.0.0-Release</p>
                            <span className="text-[10px] text-gray-400 dark:text-gray-550 font-mono">10 Mei 2026</span>
                          </div>
                          <p className="text-[11px] text-gray-400/85 dark:text-gray-500 mt-1 leading-relaxed font-semibold">
                            Peluncuran resmi platform SKL Pro berbasis cloud database Firestore terkompilasi.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Tab 2 content: Firebase real-time user activity logs */}
                    {activeBellTab === 'activity' && (
                      <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                        {logs.length === 0 ? (
                          <div className="flex flex-col items-center justify-center text-center py-10 text-gray-400 dark:text-gray-600">
                            <Clock className="h-7 w-7 mb-1.5 text-gray-300 dark:text-gray-750" />
                            <p className="text-xs font-bold">Belum Ada Aktivitas Tercatat</p>
                          </div>
                        ) : (
                          logs.map((log, index) => {
                            const isPrint = log.category === 'print';
                            const isDelete = log.action?.includes('DELETE');
                            const isCreate = log.action?.includes('CREATE') || log.action?.includes('IMPORT');
                            
                            let IconComp = Clock;
                            let iconBg = 'bg-gray-100 dark:bg-gray-800 text-gray-500';
                            
                            if (isPrint) {
                              IconComp = Printer;
                              iconBg = 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-100/30';
                            } else if (isDelete) {
                              IconComp = Trash;
                              iconBg = 'bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-100/30';
                            } else if (isCreate) {
                              IconComp = PlusCircle;
                              iconBg = 'bg-green-50 dark:bg-green-950/40 text-green-600 dark:text-green-400 border border-green-100/30';
                            } else {
                              IconComp = Edit;
                              iconBg = 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-100/30';
                            }

                            return (
                              <div key={log.id || index} className="flex gap-3 items-start p-2 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-all border border-transparent hover:border-gray-50 dark:hover:border-gray-800/50">
                                <span className={cn("h-7 w-7 rounded-full flex items-center justify-center shrink-0 shadow-sm", iconBg)}>
                                  <IconComp className="h-3.5 w-3.5" />
                                </span>
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-bold text-gray-900 dark:text-gray-100 leading-normal">{log.title}</p>
                                  {log.details && <p className="text-[10px] text-gray-450 dark:text-gray-500 leading-normal mt-0.5 truncate">{log.details}</p>}
                                  <div className="flex justify-between items-center mt-1 text-[9px] text-gray-400 font-bold uppercase tracking-wide">
                                    <span>Oleh {log.actor?.name || 'User'}</span>
                                    <span className="font-mono text-[9px] lowercase font-normal">{formatLogTime(log.timestamp)}</span>
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Centralized Light/Dark Toggle Mode button placed on Top Header as requested */}
            <button 
              onClick={toggleTheme}
              className="rounded-lg p-2.5 text-gray-500 hover:bg-gray-100 hover:text-gray-950 dark:text-gray-450 dark:hover:bg-gray-800/80 dark:hover:text-gray-100 transition-all border border-gray-100/50 dark:border-gray-850"
              title={theme === 'dark' ? "Ganti ke Mode Terang" : "Ganti ke Mode Gelap"}
            >
              {theme === 'dark' ? (
                <Sun className="h-5 w-5 text-amber-500 animate-spin-slow" />
              ) : (
                <Moon className="h-5 w-5 text-blue-600" />
              )}
            </button>

            {/* User Profile Badge (Interactive Dropdown) */}
            <div className="relative">
              <button 
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                className="flex items-center gap-2.5 border-l border-gray-100 dark:border-gray-800 pl-4 focus:outline-none focus:ring-0 active:scale-95 transition-transform cursor-pointer"
                title="Sistem Menu & Akun"
              >
                <img 
                  src={auth.currentUser?.photoURL || ''} 
                  alt="Profile" 
                  className="h-8.5 w-8.5 rounded-full bg-blue-50 dark:bg-gray-850 border-2 border-white dark:border-gray-800 hover:border-blue-450 dark:hover:border-blue-500 shadow-sm shrink-0 transition-colors" 
                />
                <div className="hidden sm:block text-left shrink-0 max-w-[120px]">
                  <p className="truncate text-xs font-bold text-gray-900 dark:text-white leading-none">{auth.currentUser?.displayName}</p>
                  <div className="flex items-center gap-1 mt-0.5">
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[9px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest leading-none">PANGKALAN</span>
                  </div>
                </div>
              </button>

              {isProfileOpen && (
                <>
                  <div className="fixed inset-0 z-40 bg-transparent" onClick={() => setIsProfileOpen(false)} />
                  <div className="absolute right-0 top-full mt-3 z-50 w-64 rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-2xl p-4 ring-1 ring-black/5 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100 dark:border-gray-800">
                      <img 
                        src={auth.currentUser?.photoURL || ''} 
                        alt="Profile" 
                        className="h-9 w-9 rounded-full bg-blue-50 dark:bg-gray-850 border border-gray-100 dark:border-gray-800 shrink-0" 
                      />
                      <div className="overflow-hidden">
                        <p className="truncate text-xs font-bold text-gray-900 dark:text-white leading-normal">{auth.currentUser?.displayName}</p>
                        <p className="truncate text-[10px] text-gray-450 dark:text-gray-550 mt-0.5 leading-none">{auth.currentUser?.email}</p>
                      </div>
                    </div>
                    
                    <div className="pt-2">
                      <button 
                        onClick={() => {
                          setIsProfileOpen(false);
                          signOut();
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-black uppercase tracking-wider text-red-650 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all border border-transparent hover:border-red-100/40 dark:hover:border-red-900/10"
                      >
                        <LogOut className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                        Keluar Akun
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

          </div>
        </header>

        <div className="flex-1 px-6 py-8">
          {children}
        </div>

        {/* Footer */}
        <footer 
          className="border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900/50 px-6 py-8 print:hidden"
          data-html2canvas-ignore
        >
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 md:flex-row">
            <div className="text-center md:text-left">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                &copy; {new Date().getFullYear()} <span className="font-semibold text-gray-900 dark:text-white">App SKL Pro</span>. Seluruh Hak Cipta Dilindungi.
              </p>
            </div>
            <div className="text-center md:text-right">
              <p className="text-xs font-medium text-gray-400">
                Dikembangkan oleh:
              </p>
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                Jaka Saputra & Aziz Zukarnain
              </p>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
