import { useCollection, useDocument } from 'react-firebase-hooks/firestore';
import { collection, query, orderBy, doc, setDoc } from 'firebase/firestore';
import { db, getUserCollection, getUserDoc } from '../lib/firebase';
import { Student, SchoolConfig, GraduationConfig, TranscriptConfig } from '../types';
import { Users, GraduationCap, CheckCircle, AlertCircle, FileText, Settings as SettingsIcon, Save, BarChart3 } from 'lucide-react';
import { calculateAverage, formatGrade } from '../lib/utils';
import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useTheme } from '../components/ThemeContext';

export function Dashboard() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [studentsValue] = useCollection(getUserCollection('students'));
  const [schoolDoc] = useDocument(getUserDoc('settings', 'school'));
  const [gradDoc] = useDocument(getUserDoc('settings', 'graduation'));
  const [transDoc] = useDocument(getUserDoc('settings', 'transcript'));
  
  const [gradState, setGradState] = useState<GraduationConfig | null>(null);
  const [transState, setTransState] = useState<TranscriptConfig | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (gradDoc?.exists()) {
      setGradState(gradDoc.data() as GraduationConfig);
    }
    if (transDoc?.exists()) {
      setTransState(transDoc.data() as TranscriptConfig);
    }
  }, [gradDoc, transDoc]);

  const handleSaveWeighting = async () => {
    if (!gradState) return;
    setIsSaving(true);
    try {
      await setDoc(getUserDoc('settings', 'graduation'), gradState);
      if (transState) {
        await setDoc(getUserDoc('settings', 'transcript'), {
          ...transState,
          weighting: gradState.weighting
        });
      }
    } finally {
      setIsSaving(false);
    }
  };
  
  const students = studentsValue?.docs.map(doc => doc.data() as Student) || [];
  const lulus = students.filter(s => s.graduated === 'LULUS').length;
  const tidakLulus = students.length - lulus;
  
  const school = schoolDoc?.data() as SchoolConfig;

  // Calculate student average statistics for distribution chart
  const averages = students
    .map(s => {
      if (!s.grades) return 0;
      return calculateAverage(s.grades, gradState?.weighting);
    })
    .filter(val => val > 0 && !isNaN(val));

  const bins = [
    { range: '< 70', min: 0, max: 70, count: 0 },
    { range: '70 - 75', min: 70, max: 75, count: 0 },
    { range: '75 - 80', min: 75, max: 80, count: 0 },
    { range: '80 - 85', min: 80, max: 85, count: 0 },
    { range: '85 - 90', min: 85, max: 90, count: 0 },
    { range: '90 - 95', min: 90, max: 95, count: 0 },
    { range: '95 - 100', min: 95, max: 101, count: 0 },
  ];

  averages.forEach(avg => {
    for (const bin of bins) {
      if (avg >= bin.min && avg < bin.max) {
        bin.count++;
        break;
      }
    }
  });

  const highestAvg = averages.length > 0 ? Math.max(...averages) : 0;
  const lowestAvg = averages.length > 0 ? Math.min(...averages) : 0;
  const overallAvg = averages.length > 0 ? averages.reduce((sum, val) => sum + val, 0) / averages.length : 0;

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="rounded-xl border border-gray-150 dark:border-gray-800 bg-white dark:bg-gray-850 p-3 shadow-lg text-xs leading-relaxed text-gray-800 dark:text-gray-150">
          <p className="font-bold text-gray-500 dark:text-gray-400 mb-1">Rentang Rata-Rata: {data.range}</p>
          <p className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-semibold">
            <span className="h-2 w-2 rounded-full bg-blue-600 dark:bg-blue-400"></span>
            Jumlah: <span className="font-extrabold">{data.count} Siswa</span>
          </p>
          <p className="text-gray-400 dark:text-gray-500 font-medium">
            Proporsi: {((data.count / (students.length || 1)) * 100).toFixed(1)}%
          </p>
        </div>
      );
    }
    return null;
  };

  const stats = [
    { label: 'Total Siswa', value: students.length, icon: Users, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-100 dark:bg-blue-950/40' },
    { label: 'Siswa Lulus', value: lulus, icon: CheckCircle, color: 'text-green-600 dark:text-green-400', bg: 'bg-green-100 dark:bg-green-950/40' },
    { label: 'Tidak Lulus', value: tidakLulus, icon: AlertCircle, color: 'text-red-600 dark:text-red-400', bg: 'bg-red-100 dark:bg-red-950/40' },
  ];

  return (
    <div className="space-y-8">
      <div className="rounded-3xl bg-[#1556fc] p-8 text-white shadow-2xl relative overflow-hidden">
        <div className="relative z-10">
          <h2 className="mb-2 text-sm font-bold uppercase tracking-widest text-blue-200">Selamat Datang di</h2>
          <h1 className="text-4xl font-black tracking-tight">{school?.schoolName || 'SKL PRO DASHBOARD'}</h1>
          <p className="mt-4 max-w-lg text-blue-100 opacity-90">
            Kelola dan cetak Surat Keterangan Kelulusan dengan mudah dan cepat. Pastikan data siswa sudah benar sebelum mencetak.
          </p>
          <div className="mt-8 flex gap-4">
            <Link to="/students" className="rounded-full bg-white px-6 py-3 font-bold text-blue-600 transition-all hover:scale-105 active:scale-95 shadow-md">
              Mulai Kelola Siswa
            </Link>
            <Link to="/settings" className="rounded-full bg-blue-500 px-6 py-3 font-bold text-white transition-all hover:bg-blue-400 shadow-md">
              Atur Format
            </Link>
          </div>
        </div>
        <GraduationCap className="absolute -bottom-12 -right-12 h-64 w-64 text-blue-500 opacity-20" />
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {stats.map((stat, idx) => (
          <div key={idx} className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-sm transition-transform hover:-translate-y-1">
            <div className="flex items-center gap-4">
              <div className={`rounded-xl ${stat.bg} p-3`}>
                <stat.icon className={`h-6 w-6 ${stat.color}`} />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-tight">{stat.label}</p>
                <p className="text-2xl font-black text-gray-900 dark:text-white">{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Visualisasi Sebaran Nilai Rata-Rata */}
      <div className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-sm">
        <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 dark:border-gray-800 pb-4">
          <div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              Sebaran Rata-Rata Nilai Siswa
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 font-medium">
              Distribusi akumulasi nilai seluruh siswa berdasarkan rentang predikat (gabungan Rapor & Ujian Sekolah)
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="rounded-xl bg-blue-50/75 dark:bg-blue-950/45 px-4 py-2 border border-blue-100/50 dark:border-blue-900/40">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Nilai Tertinggi</span>
              <span className="text-base font-black text-blue-700 dark:text-blue-300">{formatGrade(highestAvg)}</span>
            </div>
            <div className="rounded-xl bg-indigo-50/75 dark:bg-indigo-950/45 px-4 py-2 border border-indigo-100/50 dark:border-indigo-900/40">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Rata-Rata Sekolah</span>
              <span className="text-base font-black text-indigo-700 dark:text-indigo-300">{formatGrade(overallAvg)}</span>
            </div>
            <div className="rounded-xl bg-amber-50/75 dark:bg-amber-950/45 px-4 py-2 border border-amber-100/50 dark:border-amber-900/40">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 font-bold">Nilai Terendah</span>
              <span className="text-base font-black text-amber-700 dark:text-amber-300">{formatGrade(lowestAvg)}</span>
            </div>
          </div>
        </div>

        {averages.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center text-center p-6 bg-gray-50/40 dark:bg-gray-800/20 rounded-xl border border-dashed border-gray-200 dark:border-gray-700">
            <Users className="h-10 w-10 text-gray-300 dark:text-gray-700 mb-2" />
            <p className="text-sm font-bold text-gray-600 dark:text-gray-400">Belum Ada Data Nilai Siswa</p>
            <p className="text-xs text-gray-400 dark:text-gray-500 max-w-sm mt-1 leading-relaxed">
              Silakan input nilai rapor dan US untuk siswa agar visualisasi sebaran nilai dapat ditampilkan secara otomatis di sini.
            </p>
          </div>
        ) : (
          <div className="h-72 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bins} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1556fc" stopOpacity={0.95}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.4}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#374151' : '#f3f4f6'} />
                <XAxis 
                  dataKey="range" 
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: isDark ? '#9ca3af' : '#6b7280', fontSize: 11, fontWeight: 600 }}
                />
                <YAxis 
                  tickLine={false} 
                  axisLine={false}
                  tick={{ fill: isDark ? '#9ca3af' : '#6b7280', fontSize: 11, fontWeight: 600 }}
                  allowDecimals={false}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: isDark ? 'rgba(59, 130, 246, 0.08)' : 'rgba(59, 130, 246, 0.04)' }} />
                <Bar 
                  dataKey="count" 
                  fill="url(#colorCount)" 
                  radius={[5, 5, 0, 0]} 
                  maxBarSize={50}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-sm">
           <div className="mb-6 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                 <SettingsIcon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                 Pembobotan Nilai SKL
              </h3>
              <button 
                onClick={handleSaveWeighting}
                disabled={isSaving}
                className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white transition-all hover:bg-blue-700 disabled:opacity-50"
              >
                {isSaving ? <span className="h-3 w-3 animate-spin border-2 border-white border-t-transparent rounded-full" /> : <Save className="h-3 w-3" />}
                Simpan
              </button>
           </div>
           
           <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                 <div className="flex justify-between items-center">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">Bobot Rapor (%)</label>
                    <span className="text-sm font-black text-blue-600 dark:text-blue-400">{gradState?.weighting?.rapor || 70}%</span>
                 </div>
                 <input 
                   type="range" min="0" max="100" step="1"
                   value={gradState?.weighting?.rapor || 70}
                   onChange={e => {
                      const rapor = parseInt(e.target.value);
                      setGradState(prev => prev ? ({ ...prev, weighting: { rapor, us: 100 - rapor } }) : null);
                   }}
                   className="w-full h-2 bg-gray-200 dark:bg-gray-800 rounded-lg appearance-none cursor-pointer accent-blue-600"
                 />
              </div>
              <div className="space-y-2">
                 <div className="flex justify-between items-center">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">Bobot US (%)</label>
                    <span className="text-sm font-black text-blue-600 dark:text-blue-400">{gradState?.weighting?.us || 30}%</span>
                 </div>
                 <input 
                   type="range" min="0" max="100" step="1"
                   value={gradState?.weighting?.us || 30}
                   onChange={e => {
                      const us = parseInt(e.target.value);
                      setGradState(prev => prev ? ({ ...prev, weighting: { us, rapor: 100 - us } }) : null);
                   }}
                   className="w-full h-2 bg-gray-200 dark:bg-gray-800 rounded-lg appearance-none cursor-pointer accent-blue-600"
                 />
              </div>
           </div>
           
           <div className="mt-6 rounded-xl bg-blue-50 dark:bg-blue-950/25 p-4 border border-blue-100/10 dark:border-blue-900/20">
              <p className="text-[11px] text-blue-700 dark:text-blue-300 leading-relaxed font-medium">
                 Sesuai peraturan, nilai SKL dihitung dari rata-rata <b>Nilai Rapor</b> dan <b>Nilai Ujian Sekolah (US)</b>. 
                 Anda dapat menyesuaikan persentase masing-masing di atas.
              </p>
           </div>
        </div>

        <div className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-sm">
          <h3 className="mb-4 text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <FileText className="h-5 w-5 text-gray-400" />
              Langkah Penggunaan
          </h3>
          <ul className="space-y-4">
            <li className="flex gap-4">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-950/60 text-xs font-bold text-blue-600 dark:text-blue-400">1</div>
              <p className="text-sm text-gray-600 dark:text-gray-300 font-medium">Buka menu <b>Pengaturan</b> untuk mengisi identitas sekolah dan tanda tangan.</p>
            </li>
            <li className="flex gap-4">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-950/60 text-xs font-bold text-blue-600 dark:text-blue-400">2</div>
              <p className="text-sm text-gray-600 dark:text-gray-300 font-medium">Masuk ke menu <b>Siswa</b> untuk menambah data satu-persatu atau impor via CSV.</p>
            </li>
            <li className="flex gap-4">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-950/60 text-xs font-bold text-blue-600 dark:text-blue-400">3</div>
              <p className="text-sm text-gray-600 dark:text-gray-300 font-medium">Klik ikon printer untuk <b>Cetak SKL</b> atau ikon dokumen untuk <b>Cetak Transkrip</b> pada daftar siswa.</p>
            </li>
            <li className="flex gap-4">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-950/60 text-xs font-bold text-blue-600 dark:text-blue-400">4</div>
              <p className="text-sm text-gray-600 dark:text-gray-300 font-medium">Gunakan menu <b>Masal</b> untuk mencetak banyak dokumen sekaligus.</p>
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-blue-100 dark:border-blue-900/40 bg-blue-50/50 dark:bg-[#111e40] p-6 shadow-sm">
          <h3 className="mb-2 text-lg font-bold text-blue-900 dark:text-blue-300">Tips Cetak</h3>
          <p className="text-sm text-blue-700 dark:text-blue-400 leading-relaxed mb-4 font-medium">
            Gunakan ukuran kertas <b>A4</b> saat mencetak. <br/>
            Pastikan header dan footer pada pengaturan browser (browser margins) dinonaktifkan agar format tetap rapi.
          </p>
          <div className="flex gap-2">
             <span className="rounded bg-blue-100 dark:bg-blue-950/50 px-2 py-1 text-[10px] font-black uppercase text-blue-600 dark:text-blue-400">Kertas A4</span>
             <span className="rounded bg-blue-100 dark:bg-blue-950/50 px-2 py-1 text-[10px] font-black uppercase text-blue-600 dark:text-blue-400">Margin Minimal</span>
             <span className="rounded bg-blue-100 dark:bg-blue-950/50 px-2 py-1 text-[10px] font-black uppercase text-blue-600 dark:text-blue-400">Browser Chrome</span>
          </div>
        </div>
      </div>
    </div>
  );
}
