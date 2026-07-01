import React, { useState } from 'react';
import { Info, GitBranch, ArrowRight, CheckCircle2, ChevronRight, Zap, RefreshCw, AlertTriangle, ShieldCheck, Bug, Search, Sparkles } from 'lucide-react';
import { cn } from '../lib/utils';

interface UpdateItem {
  version: string;
  date: string;
  type: 'major' | 'minor' | 'patch';
  status: 'active' | 'previous';
  title: string;
  description: string;
  changes: {
    category: 'fitur' | 'perbaikan' | 'optimasi' | 'keamanan';
    text: string;
  }[];
}

const UPDATE_LOGS: UpdateItem[] = [
  {
    version: "v3.9.3-Release",
    date: "30 Juni 2026",
    type: "patch",
    status: "active",
    title: "Integrasi Pintasan Keyboard & Sinkronisasi Transkrip",
    description: "Implementasi pintasan keyboard global untuk mempercepat alur kerja pencetakan serta perbaikan keselarasan baris transkrip nilai.",
    changes: [
      { category: 'fitur', text: 'Penerapan pintasan keyboard Ctrl + P (Cetak) dan Ctrl + S (Simpan/Unduh PDF atau ZIP) di semua modul pencetakan satuan maupun cetak massal.' },
      { category: 'fitur', text: 'Penerapan pintasan Ctrl + S di dasbor siswa untuk menyorot kolom pencarian secara instan.' },
      { category: 'perbaikan', text: 'Perbaikan baris tabel Transkrip Nilai agar menyajikan daftar mata pelajaran secara presisi sesuai dengan pengaturan mata pelajaran aktif tanpa memaksakan baris kosong tambahan.' },
      { category: 'optimasi', text: 'Penyediaan modal cetak massal terpadu langsung dari tabel siswa utama untuk mempercepat akses cetak berbagai format dokumen.' }
    ]
  },
  {
    version: "v3.9.2-Release",
    date: "30 Juni 2026",
    type: "patch",
    status: "previous",
    title: "Pembedaan Tanggal Kelulusan & Transkrip",
    description: "Pemisahan tanggal kelulusan formal dan tanggal penandatanganan transkrip nilai sesuai dengan preferensi tata usaha.",
    changes: [
      { category: 'fitur', text: 'Pembedaan eksplisit antara Tanggal Kelulusan (mengikuti Tanggal Terbit SKL di pangkalan data kelulusan) dan Tanggal Transkrip (mengikuti tanggal cetak dokumen transkrip yang diatur di Pengaturan Transkrip Nilai).' },
      { category: 'optimasi', text: 'Pembaruan render real-time di Tab Pengaturan, Cetak Satuan, dan Cetak Massal Transkrip untuk menyelaraskan pemisahan kedua tanggal ini secara akurat.' }
    ]
  },
  {
    version: "v3.9.1-Release",
    date: "30 Juni 2026",
    type: "patch",
    status: "previous",
    title: "Pembaruan Transkrip & Layout",
    description: "Kustomisasi tambahan pada spasi tanda tangan Kepala Sekolah di dokumen transkrip dan penyelarasan format transkrip sesuai regulasi.",
    changes: [
      { category: 'fitur', text: 'Penambahan slider pengaturan jarak ruang tanda tangan Kepala Sekolah khusus untuk dokumen Transkrip Nilai di tab Pengaturan.' },
      { category: 'perbaikan', text: 'Penyelarasan nama-nama mata pelajaran standar (misal: "Pendidikan Agama dan Budi Pekerti", "Ilmu Pengetahuan Alam dan Sosial", "Pendidikan Jasmani Olahraga dan Kesehatan", "Seni dan Budaya").' },
      { category: 'perbaikan', text: 'Penyusunan otomatis baris Muatan Lokal hingga genap 11 baris pada tabel nilai transkrip untuk estetika dokumen.' }
    ]
  },
  {
    version: "v3.9.0-Release",
    date: "28 Juni 2026",
    type: "minor",
    status: "previous",
    title: "Optimasi Cetak Massal Anti-Blank",
    description: "Sistem pengalihan cetak langsung ke tab browser baru demi keandalan memori browser.",
    changes: [
      { category: 'optimasi', text: 'Sistem cetak massal otomatis mengalihkan aksi cetak langsung ke tab browser baru untuk menjaga keandalan memori browser dan mencegah lembar kosong (Anti-Blank).' },
      { category: 'perbaikan', text: 'Koreksi letak tabel SKNPD dengan penyesuaian ruang padding sel tabel (py-1) agar teks tidak menempel pada garis sel.' }
    ]
  },
  {
    version: "v3.8.0-Release",
    date: "25 Juni 2026",
    type: "minor",
    status: "previous",
    title: "Integrasi SKNPD & Nilai TKA",
    description: "Menu terpisah Surat Keterangan Nilai Peserta Didik (SKNPD) serta pengisian Nilai TKA.",
    changes: [
      { category: 'fitur', text: 'Penambahan menu cetak massal terpisah untuk SKNPD dengan penyajian Nilai Rapor Semester 7-11 dan Nilai TKA.' },
      { category: 'fitur', text: 'Penambahan bidang input Nilai TKA Literasi & Numerasi pada form edit siswa secara dinamis.' },
      { category: 'optimasi', text: 'Dukungan ekspor/impor file Excel untuk memetakan Nilai TKA Literasi dan Numerasi secara massal dengan aman.' }
    ]
  },
  {
    version: "v3.7.0-Release",
    date: "2 Juni 2026",
    type: "minor",
    status: "previous",
    title: "Posisi Logo Kop & Penataan Lampiran SK",
    description: "Kustomisasi posisi logo kop sekolah secara dinamis dan optimalisasi lampiran SK Kasek.",
    changes: [
      { category: 'fitur', text: 'Pilihan posisi logo kop surat secara dinamis (Kiri, Tengah, Kanan) langsung melalui tab Pengaturan.' },
      { category: 'perbaikan', text: 'Sistem penataan daftar siswa lulus (lampiran SK) mengalir multi-halaman secara rapi tanpa tumpang tindih.' }
    ]
  },
  {
    version: "v3.6.0-Release",
    date: "1 Juni 2026",
    type: "minor",
    status: "previous",
    title: "Unduh PDF Stabil & Mode Pratinjau",
    description: "Peningkatan kualitas ekspor PDF menggunakan micro-delay cerdas.",
    changes: [
      { category: 'optimasi', text: 'Penyertaan micro-delay 200ms saat rendering PDF massal untuk menghindari lag atau lembar kosong di browser berspesifikasi rendah.' },
      { category: 'fitur', text: 'Integrasi panel pratinjau PDF interaktif bawaan (PDFPreviewModal) sebelum mencetak.' }
    ]
  },
  {
    version: "v3.5.0-Release",
    date: "1 Juni 2026",
    type: "minor",
    status: "previous",
    title: "Sistem Cadangan Mandiri & Rujukan Nomor SKL",
    description: "Dukungan Backup & Restore database secara instan serta sinkronisasi nomor dokumen.",
    changes: [
      { category: 'fitur', text: 'Fitur Cadangan & Pemulihan database (Backup & Restore JSON) untuk perlindungan data mandiri.' },
      { category: 'optimasi', text: 'Sinkronisasi cerdas Nomor SKL secara dinamis menggunakan Nomor Rujukan Utama di Pengaturan.' }
    ]
  },
  {
    version: "v3.4.3-Release",
    date: "1 Juni 2026",
    type: "patch",
    status: "previous",
    title: "Daftar Mata Pelajaran Dinamis",
    description: "Manajemen kurikulum sekolah secara mandiri langsung terintegrasi dengan database.",
    changes: [
      { category: 'fitur', text: 'Manajemen mata pelajaran umum & muatan lokal (mulok) secara dinamis, disinkronkan langsung ke form input nilai siswa.' }
    ]
  },
  {
    version: "v3.0.0-Release",
    date: "10 Mei 2026",
    type: "major",
    status: "previous",
    title: "Rilis Resmi Platform SKL Pro",
    description: "Peluncuran resmi sistem administrasi kelulusan terintegrasi cloud database.",
    changes: [
      { category: 'fitur', text: 'Peluncuran resmi platform SKL Pro berbasis cloud database Firestore.' },
      { category: 'keamanan', text: 'Penerapan aturan keamanan berlapis dan isolasi data per akun pangkalan sekolah.' }
    ]
  }
];

export function Updates() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<'all' | 'major' | 'minor' | 'patch'>('all');

  const filteredUpdates = UPDATE_LOGS.filter(item => {
    const matchesSearch = item.version.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.changes.some(c => c.text.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesType = selectedType === 'all' || item.type === selectedType;
    return matchesSearch && matchesType;
  });

  const getCategoryBadge = (category: string) => {
    switch (category) {
      case 'fitur':
        return <span className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200/30 text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider">Fitur Baru</span>;
      case 'perbaikan':
        return <span className="bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200/30 text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider">Perbaikan</span>;
      case 'optimasi':
        return <span className="bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200/30 text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider">Optimasi</span>;
      case 'keamanan':
        return <span className="bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border border-purple-200/30 text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider">Keamanan</span>;
      default:
        return null;
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 p-4 md:p-8 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-650 to-indigo-700 p-8 md:p-12 text-white shadow-2xl shadow-blue-500/10">
        <div className="absolute right-0 top-0 h-64 w-64 translate-x-12 -translate-y-12 rounded-full bg-white/5 blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-4 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-black uppercase tracking-wider backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            Catatan Rilis & Log Sistem
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Riwayat Versi & Pembaruan</h1>
          <p className="text-sm md:text-base text-blue-100 font-medium leading-relaxed">
            Ikuti perjalanan pengembangan aplikasi <b>SKL Pro</b>. Kami terus melakukan pembaruan berkala untuk menjamin stabilitas cetak, kustomisasi layout, dan kepatuhan terhadap format regulasi sekolah nasional.
          </p>
        </div>
      </div>

      {/* Control Filters */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800/80 p-4 rounded-2xl shadow-sm">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 dark:text-gray-500" />
          <input
            type="text"
            placeholder="Cari pembaruan atau fitur..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-gray-200 dark:border-gray-850 bg-gray-50 dark:bg-gray-950 py-2.5 pl-10 pr-4 text-xs font-semibold text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:border-blue-500 focus:bg-white dark:focus:bg-gray-900 focus:outline-none transition-all shadow-inner"
          />
        </div>

        {/* Filters */}
        <div className="flex gap-1.5 overflow-x-auto w-full md:w-auto p-1 bg-gray-100/60 dark:bg-gray-950/60 rounded-xl border border-gray-200/40 dark:border-gray-850/40 shrink-0">
          {[
            { id: 'all', label: 'Semua Rilis' },
            { id: 'major', label: 'Major' },
            { id: 'minor', label: 'Minor' },
            { id: 'patch', label: 'Patch' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setSelectedType(tab.id as any)}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap",
                selectedType === tab.id
                  ? "bg-white dark:bg-gray-900 text-blue-600 dark:text-blue-400 shadow-sm border border-gray-200/10 dark:border-gray-800/10"
                  : "text-gray-500 hover:text-gray-900 dark:hover:text-gray-205"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Timeline View */}
      <div className="relative border-l border-gray-200 dark:border-gray-800 pl-6 md:pl-8 ml-4 md:ml-6 space-y-12">
        {filteredUpdates.length === 0 ? (
          <div className="text-center py-16 bg-white dark:bg-gray-900 rounded-2xl border border-dashed border-gray-200 dark:border-gray-800">
            <Info className="h-10 w-10 text-gray-300 dark:text-gray-650 mx-auto mb-3" />
            <h3 className="text-base font-bold text-gray-800 dark:text-gray-200">Tidak Ada Log Pembaruan</h3>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Coba sesuaikan kata kunci pencarian atau filter tipe rilis Anda.</p>
          </div>
        ) : (
          filteredUpdates.map((item, index) => {
            const isActive = item.status === 'active';
            return (
              <div key={item.version} className="relative group animate-in slide-in-from-left duration-300" style={{ animationDelay: `${index * 50}ms` }}>
                {/* Timeline Node Icon */}
                <div className={cn(
                  "absolute -left-[35px] md:-left-[43px] top-1.5 flex h-[18px] w-[18px] items-center justify-center rounded-full border-4 bg-white dark:bg-gray-950 transition-all duration-300 group-hover:scale-110",
                  isActive 
                    ? "border-blue-600 dark:border-blue-500 shadow-lg shadow-blue-500/20" 
                    : "border-gray-300 dark:border-gray-750 group-hover:border-blue-500"
                )}>
                  {isActive && <div className="h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-500" />}
                </div>

                {/* Main Card */}
                <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800/85 p-6 rounded-2xl shadow-sm hover:shadow-md transition-all">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-gray-100 dark:border-gray-850 pb-4 mb-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-black text-gray-900 dark:text-white">{item.title}</h2>
                        <span className={cn(
                          "px-2.5 py-0.5 rounded-full text-[10px] font-black border uppercase tracking-wider shrink-0",
                          isActive
                            ? "bg-blue-55 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border-blue-200/50"
                            : "bg-gray-50 dark:bg-gray-950 text-gray-500 dark:text-gray-400 border-gray-200/30 dark:border-gray-800/30"
                        )}>
                          {item.version}
                        </span>
                        {isActive && (
                          <span className="bg-emerald-500/10 px-2 py-0.5 rounded-full text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[9px] font-black uppercase tracking-wider">
                            Aktif Terbaru
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-gray-400 dark:text-gray-500">{item.date}</p>
                    </div>

                    <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 self-start md:self-center">
                      <GitBranch className="h-3.5 w-3.5" />
                      <span>{item.type} rilis</span>
                    </div>
                  </div>

                  <p className="text-xs font-medium text-gray-600 dark:text-gray-300 leading-relaxed mb-4">
                    {item.description}
                  </p>

                  {/* Bullet Changes */}
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400 dark:text-gray-500">Rincian Perubahan :</h4>
                    <div className="grid grid-cols-1 gap-2.5">
                      {item.changes.map((change, cIdx) => (
                        <div key={cIdx} className="flex gap-3 items-start bg-gray-50/50 dark:bg-gray-950/40 p-3 rounded-xl border border-gray-100/50 dark:border-gray-850/50">
                          <span className="mt-0.5 shrink-0">{getCategoryBadge(change.category)}</span>
                          <p className="text-xs text-gray-700 dark:text-gray-300 font-medium leading-relaxed">{change.text}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
