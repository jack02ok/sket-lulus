import { useCollection, useDocument } from 'react-firebase-hooks/firestore';
import { collection, query, orderBy, doc, setDoc } from 'firebase/firestore';
import { db, getUserCollection, getUserDoc } from '../lib/firebase';
import { Student, SchoolConfig, GraduationConfig, TranscriptConfig } from '../types';
import { Users, GraduationCap, CheckCircle, AlertCircle, FileText, Settings as SettingsIcon, Save } from 'lucide-react';
import { calculateAverage } from '../lib/utils';
import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';

export function Dashboard() {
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

  const stats = [
    { label: 'Total Siswa', value: students.length, icon: Users, color: 'text-blue-600', bg: 'bg-blue-100' },
    { label: 'Siswa Lulus', value: lulus, icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-100' },
    { label: 'Tidak Lulus', value: tidakLulus, icon: AlertCircle, color: 'text-red-600', bg: 'bg-red-100' },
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
          <div key={idx} className="rounded-2xl border bg-white p-6 shadow-sm transition-transform hover:-translate-y-1">
            <div className="flex items-center gap-4">
              <div className={`rounded-xl ${stat.bg} p-3`}>
                <stat.icon className={`h-6 w-6 ${stat.color}`} />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500 uppercase tracking-tight">{stat.label}</p>
                <p className="text-2xl font-black text-gray-900">{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="rounded-2xl border bg-white p-6 shadow-sm">
           <div className="mb-6 flex items-center justify-between">
              <h3 className="text-lg font-bold flex items-center gap-2">
                 <SettingsIcon className="h-5 w-5 text-blue-600" />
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
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-400">Bobot Rapor (%)</label>
                    <span className="text-sm font-black text-blue-600">{gradState?.weighting?.rapor || 70}%</span>
                 </div>
                 <input 
                   type="range" min="0" max="100" step="1"
                   value={gradState?.weighting?.rapor || 70}
                   onChange={e => {
                      const rapor = parseInt(e.target.value);
                      setGradState(prev => prev ? ({ ...prev, weighting: { rapor, us: 100 - rapor } }) : null);
                   }}
                   className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                 />
              </div>
              <div className="space-y-2">
                 <div className="flex justify-between items-center">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-400">Bobot US (%)</label>
                    <span className="text-sm font-black text-blue-600">{gradState?.weighting?.us || 30}%</span>
                 </div>
                 <input 
                   type="range" min="0" max="100" step="1"
                   value={gradState?.weighting?.us || 30}
                   onChange={e => {
                      const us = parseInt(e.target.value);
                      setGradState(prev => prev ? ({ ...prev, weighting: { us, rapor: 100 - us } }) : null);
                   }}
                   className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                 />
              </div>
           </div>
           
           <div className="mt-6 rounded-xl bg-blue-50 p-4">
              <p className="text-[11px] text-blue-700 leading-relaxed font-medium">
                Sesuai peraturan, nilai SKL dihitung dari rata-rata <b>Nilai Rapor</b> dan <b>Nilai Ujian Sekolah (US)</b>. 
                Anda dapat menyesuaikan persentase masing-masing di atas.
              </p>
           </div>
        </div>

        <div className="rounded-2xl border bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-lg font-bold flex items-center gap-2">
             <FileText className="h-5 w-5 text-gray-400" />
             Langkah Penggunaan
          </h3>
          <ul className="space-y-4">
            <li className="flex gap-4">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-600">1</div>
              <p className="text-sm text-gray-600 font-medium">Buka menu <b>Pengaturan</b> untuk mengisi identitas sekolah dan tanda tangan.</p>
            </li>
            <li className="flex gap-4">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-600">2</div>
              <p className="text-sm text-gray-600 font-medium">Masuk ke menu <b>Siswa</b> untuk menambah data satu-persatu atau impor via CSV.</p>
            </li>
            <li className="flex gap-4">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-600">3</div>
              <p className="text-sm text-gray-600 font-medium">Klik ikon printer untuk <b>Cetak SKL</b> atau ikon dokumen untuk <b>Cetak Transkrip</b> pada daftar siswa.</p>
            </li>
            <li className="flex gap-4">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-600">4</div>
              <p className="text-sm text-gray-600 font-medium">Gunakan menu <b>Masal</b> untuk mencetak banyak dokumen sekaligus.</p>
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-blue-100 bg-blue-50/50 p-6">
          <h3 className="mb-2 text-lg font-bold text-blue-900">Tips Cetak</h3>
          <p className="text-sm text-blue-700 leading-relaxed mb-4 font-medium">
            Gunakan ukuran kertas <b>A4</b> saat mencetak. <br/>
            Pastikan header dan footer pada pengaturan browser (browser margins) dinonaktifkan agar format tetap rapi.
          </p>
          <div className="flex gap-2">
             <span className="rounded bg-blue-100 px-2 py-1 text-[10px] font-black uppercase text-blue-600">Kertas A4</span>
             <span className="rounded bg-blue-100 px-2 py-1 text-[10px] font-black uppercase text-blue-600">Margin Minimal</span>
             <span className="rounded bg-blue-100 px-2 py-1 text-[10px] font-black uppercase text-blue-600">Browser Chrome</span>
          </div>
        </div>
      </div>
    </div>
  );
}
