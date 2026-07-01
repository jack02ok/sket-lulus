import { useCollection, useDocument } from 'react-firebase-hooks/firestore';
import { collection, query, orderBy, doc, setDoc, limit } from 'firebase/firestore';
import { db, getUserCollection, getUserDoc } from '../lib/firebase';
import { Student, SchoolConfig, GraduationConfig, TranscriptConfig, ActivityLog } from '../types';
import { Users, GraduationCap, CheckCircle, AlertCircle, FileText, Settings as SettingsIcon, Save, BarChart3, AlertTriangle, CheckCircle2, ArrowRight, Search, History, Clock, User, PlusCircle, Trash, Edit, Printer, Download, Database } from 'lucide-react';
import { calculateAverage, formatGrade, getActiveSubjects } from '../lib/utils';
import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useTheme } from '../components/ThemeContext';

function formatLogTime(isoString: string) {
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch (e) {
    return isoString;
  }
}

export function Dashboard() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [studentsValue] = useCollection(getUserCollection('students'));
  const [logsValue] = useCollection(
    query(getUserCollection('logs'), orderBy('timestamp', 'desc'), limit(15))
  );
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
  const logs = logsValue?.docs.map(doc => ({ id: doc.id, ...doc.data() } as ActivityLog)) || [];
  const lulus = students.filter(s => s.graduated === 'LULUS').length;
  const tidakLulus = students.length - lulus;
  
  const school = schoolDoc?.data() as SchoolConfig;

  // Validation States
  const [valSearch, setValSearch] = useState('');
  const [valFilter, setValFilter] = useState<'all' | 'bio' | 'grade'>('all');
  const [visibleValCount, setVisibleValCount] = useState(5);

  const activeSubjects = getActiveSubjects(school);
  const activeKeys = activeSubjects.map(sub => sub.key);

  // Helper to check for specific issues
  const getStudentIssues = (student: Student, scheme: '7-11' | '7-12' | '9-12') => {
    const list: { type: 'bio' | 'grade'; msg: string }[] = [];
    
    if (student.isDraft) {
      list.push({ type: 'bio', msg: 'Siswa dalam status DRAF' });
    }
    // Bio
    if (!student.name?.trim()) list.push({ type: 'bio', msg: 'Nama Kosong' });
    if (!student.nisn?.trim()) list.push({ type: 'bio', msg: 'NISN Kosong' });
    if (!student.birthPlace?.trim()) list.push({ type: 'bio', msg: 'Tempat Lahir Kosong' });
    if (!student.birthDate?.trim()) list.push({ type: 'bio', msg: 'Tanggal Lahir Kosong' });

    // Grades
    if (!student.grades) {
      list.push({ type: 'grade', msg: 'Seluruh Nilai Kosong' });
    } else {
      for (const sub of activeSubjects) {
        const key = sub.key;
        const g = student.grades[key];
        const label = sub.label;
        if (!g) {
          list.push({ type: 'grade', msg: `Nilai ${label} Kosong` });
          continue;
        }

        if (g.us === 0 || g.us === undefined || isNaN(g.us)) {
          list.push({ type: 'grade', msg: `US ${label} 0` });
        }

        const semesters = scheme === '7-12' 
          ? ['s7', 's8', 's9', 's10', 's11', 's12'] 
          : scheme === '7-11'
            ? ['s7', 's8', 's9', 's10', 's11']
            : ['s9', 's10', 's11', 's12'];

        for (const s of semesters) {
          const val = g.rapor?.[s as keyof typeof g.rapor];
          if (val === 0 || val === undefined || isNaN(val)) {
            list.push({ type: 'grade', msg: `Rapor ${s.toUpperCase()} ${label} 0` });
          }
        }
      }
    }

    return list;
  };

  const scheme = school?.semesterScheme || '9-12';

  const processedIssues = students.map(s => {
    const issuesList = getStudentIssues(s, scheme);
    return {
      student: s,
      issues: issuesList,
      bioCount: issuesList.filter(i => i.type === 'bio').length,
      gradeCount: issuesList.filter(i => i.type === 'grade').length,
    };
  }).filter(item => item.issues.length > 0);

  const filteredIssues = processedIssues
    .filter(item => {
      // search filter
      if (valSearch.trim()) {
        const searchLower = valSearch.toLowerCase();
        const matchesName = item.student.name?.toLowerCase().includes(searchLower);
        const matchesNisn = item.student.nisn?.toLowerCase().includes(searchLower);
        const matchesReason = item.issues.some(i => i.msg.toLowerCase().includes(searchLower));
        if (!matchesName && !matchesNisn && !matchesReason) return false;
      }

      // type filter
      if (valFilter === 'bio') return item.bioCount > 0;
      if (valFilter === 'grade') return item.gradeCount > 0;
      return true;
    });

  // Calculate student average statistics for distribution chart
  const averages = students
    .map(s => {
      if (!s.grades) return 0;
      return calculateAverage(s.grades, gradState?.weighting, school?.semesterScheme || '9-12', activeKeys);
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
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-800 p-3 shadow-lg text-xs leading-relaxed text-gray-800 dark:text-gray-200">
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

  // Grouping Options and Logic for TKA (Literasi & Numerasi)
  const [tkaGroupKey, setTkaGroupKey] = useState<'class' | 'angkatan' | 'status' | 'place'>('class');

  const getStudentGroup = (student: Student) => {
    if (tkaGroupKey === 'class') {
      const nipdText = student.nipd || '';
      const examText = student.examNumber || '';
      
      const p1 = /\b(IX|VIII|VII|XII|XI|X|VI|V|IV|III|II|I)[-\s.]?(A|B|C|D|E|F|G|H|I|J|\d)\b/i;
      const m1 = nipdText.match(p1) || examText.match(p1);
      if (m1) return m1[0].toUpperCase();

      const p2 = /\b(Kelas|Rombel|Kls)\s*([a-zA-Z0-9-]+)/i;
      const m2 = nipdText.match(p2) || examText.match(p2);
      if (m2) return m2[0].toUpperCase();

      const p3 = /\b([789]|10|11|12)\s*([a-zA-Z])\b/i;
      const m3 = nipdText.match(p3) || examText.match(p3);
      if (m3) return m3[0].toUpperCase().replace(/\s+/, '-');

      if (nipdText.includes('/')) {
        const parts = nipdText.split('/');
        const roman = parts.find(p => /^(IX|VIII|VII|XII|XI|X|VI|V|IV)$/i.test(p.trim()));
        if (roman) return roman.trim().toUpperCase();
        
        const letter = parts.find(p => p.trim().length === 1 && /[A-Z]/i.test(p.trim()));
        if (letter) return `Kelas ${letter.trim().toUpperCase()}`;
      }

      return 'Format Lain (Umum)';
    }

    if (tkaGroupKey === 'angkatan') {
      if (student.nisn && student.nisn.length >= 10) {
        const prefix = student.nisn.substring(0, 2);
        const yr = parseInt(prefix);
        if (!isNaN(yr)) {
          const birthYear = yr > 50 ? 1900 + yr : 2000 + yr;
          return `Lahir ${birthYear}`;
        }
      }
      
      if (student.birthDate) {
        const match = student.birthDate.match(/\b(20\d\d|19\d\d)\b/);
        if (match) return `Lahir ${match[0]}`;
      }
      
      return 'Angkatan Lain';
    }

    if (tkaGroupKey === 'status') {
      return student.graduated || 'BELUM DITENTUKAN';
    }

    if (tkaGroupKey === 'place') {
      if (student.birthPlace && student.birthPlace.trim()) {
        const clean = student.birthPlace.trim().toLowerCase();
        return clean.charAt(0).toUpperCase() + clean.slice(1);
      }
      return 'Luar Daerah';
    }

    return 'Umum';
  };

  const tkaGroupedData: Record<string, { count: number; sumLit: number; sumNum: number }> = {};

  students.forEach(s => {
    const group = getStudentGroup(s);
    const lit = s.tkaLiterasi || 0;
    const num = s.tkaNumerasi || 0;

    if (!tkaGroupedData[group]) {
      tkaGroupedData[group] = { count: 0, sumLit: 0, sumNum: 0 };
    }
    
    tkaGroupedData[group].count++;
    tkaGroupedData[group].sumLit += lit;
    tkaGroupedData[group].sumNum += num;
  });

  const tkaChartData = Object.entries(tkaGroupedData)
    .map(([group, val]) => {
      const avgLit = val.count > 0 ? parseFloat((val.sumLit / val.count).toFixed(2)) : 0;
      const avgNum = val.count > 0 ? parseFloat((val.sumNum / val.count).toFixed(2)) : 0;
      return {
        group,
        "Literasi": avgLit,
        "Numerasi": avgNum,
        "Siswa": val.count,
      };
    })
    .sort((a, b) => a.group.localeCompare(b.group));

  const studentsWithTka = students.filter(s => (s.tkaLiterasi && s.tkaLiterasi > 0) || (s.tkaNumerasi && s.tkaNumerasi > 0));
  const countWithTka = studentsWithTka.length;
  
  const overallTkaLit = countWithTka > 0 
    ? parseFloat((studentsWithTka.reduce((sum, s) => sum + (s.tkaLiterasi || 0), 0) / countWithTka).toFixed(2))
    : 0;
    
  const overallTkaNum = countWithTka > 0 
    ? parseFloat((studentsWithTka.reduce((sum, s) => sum + (s.tkaNumerasi || 0), 0) / countWithTka).toFixed(2))
    : 0;

  const highestTkaLit = students.length > 0 ? Math.max(...students.map(s => s.tkaLiterasi || 0)) : 0;
  const highestTkaNum = students.length > 0 ? Math.max(...students.map(s => s.tkaNumerasi || 0)) : 0;
  const highestIndividualTka = Math.max(highestTkaLit, highestTkaNum);

  const CustomTkaTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-800 p-3 shadow-lg text-xs leading-relaxed text-gray-800 dark:text-gray-200 font-sans">
          <p className="font-bold text-gray-400 dark:text-gray-500 mb-2 pb-1 border-b border-gray-100 dark:border-gray-800 uppercase tracking-wide text-[10px]">
            Grup: {data.group}
          </p>
          <div className="space-y-1">
            <p className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-semibold">
              <span className="h-2 w-2 rounded-full bg-blue-600 dark:bg-blue-400"></span>
              Rata-Rata Literasi: <span className="font-extrabold">{data.Literasi}</span>
            </p>
            <p className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
              <span className="h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-400"></span>
              Rata-Rata Numerasi: <span className="font-extrabold">{data.Numerasi}</span>
            </p>
            <p className="text-gray-400 dark:text-gray-500 font-medium text-[10px] pt-1">
              Jumlah: {data.Siswa} Siswa
            </p>
          </div>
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
          <div className="mt-8 flex flex-wrap gap-4">
            <Link to="/students" className="rounded-full bg-white px-6 py-3 font-bold text-blue-600 transition-all hover:scale-105 active:scale-95 shadow-md">
              Mulai Kelola Siswa
            </Link>
            <Link to="/print-sk" className="rounded-full bg-indigo-500 px-6 py-3 font-bold text-white transition-all hover:bg-indigo-400 shadow-md">
              Cetak SK Kelulusan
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

      {/* Pusat Kendali Validasi & Kelengkapan Data Siswa */}
      {students.length > 0 && (
        <div id="student-data-validation-card" className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-sm">
          <div className="mb-4 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 dark:border-gray-800 pb-4">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <AlertCircle className={`h-5 w-5 ${processedIssues.length > 0 ? 'text-amber-500 animate-pulse' : 'text-green-500'}`} />
                Pusat Validasi & Kelengkapan Data Siswa
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 font-medium">
                Pemeriksaan otomatis untuk mendeteksi biodata kosong atau nilai bernilai 0 (nol) agar hasil cetak dokumen (SKL & Transkrip) valid.
              </p>
            </div>
            
            {processedIssues.length === 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 dark:bg-green-950/40 px-3 py-1 text-xs font-bold text-green-700 dark:text-green-300 border border-green-100/50 dark:border-green-900/40 uppercase tracking-wide">
                <CheckCircle2 className="h-4 w-4" /> Semua Data Lengkap
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 dark:bg-amber-950/40 px-3 py-1 text-xs font-bold text-amber-700 dark:text-amber-300 border border-amber-100/50 dark:border-amber-900/40 uppercase tracking-wide">
                <AlertTriangle className="h-4 w-4 text-amber-500" /> {processedIssues.length} Siswa Perlu Diperbaiki
              </span>
            )}
          </div>

          {processedIssues.length === 0 ? (
            <div className="flex flex-col md:flex-row items-center gap-5 p-4 rounded-xl bg-green-50/40 dark:bg-green-950/10 border border-green-100/40 dark:border-green-900/20">
              <div className="rounded-full bg-green-100 dark:bg-green-900/30 p-3 text-green-600 dark:text-green-400">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="text-left">
                <h4 className="text-sm font-bold text-gray-900 dark:text-white">Integritas Data Sempurna (100% Siap Cetak)!</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 leading-relaxed font-medium">
                  Seluruh data siswa saat ini telah terisi dengan lengkap. Semua nama, NISN, tempat lahir, tanggal lahir, beserta nilai rapor ({scheme === '7-12' ? 'Semester 7-12' : scheme === '7-11' ? 'Semester 7-11' : 'Semester 9-12'}) dan US tidak ada yang bernilai 0 (nol).
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Search & Filter Controls */}
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Cari nama siswa atau jenis masalah..."
                    value={valSearch}
                    onChange={(e) => {
                      setValSearch(e.target.value);
                      setVisibleValCount(5);
                    }}
                    className="w-full pl-9 pr-4 py-1.5 text-xs font-semibold rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/50 text-gray-700 dark:text-gray-200 placeholder-gray-400 focus:border-blue-500 outline-none transition-all"
                  />
                </div>

                <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                  <button
                    onClick={() => { setValFilter('all'); setVisibleValCount(5); }}
                    className={`px-3 py-1.5 text-[10px] uppercase font-bold tracking-wider rounded-lg border transition-all whitespace-nowrap ${
                      valFilter === 'all'
                        ? 'bg-blue-600 border-blue-600 text-white shadow-sm shadow-blue-100 dark:shadow-none'
                        : 'border-gray-200 dark:border-gray-800 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                    }`}
                  >
                    Semua ({processedIssues.length})
                  </button>
                  <button
                    onClick={() => { setValFilter('all'); setValFilter('bio'); setVisibleValCount(5); }}
                    className={`px-3 py-1.5 text-[10px] uppercase font-bold tracking-wider rounded-lg border transition-all whitespace-nowrap ${
                      valFilter === 'bio'
                        ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                        : 'border-gray-200 dark:border-gray-800 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                    }`}
                  >
                    Biodata Kosong ({processedIssues.filter(i => i.bioCount > 0).length})
                  </button>
                  <button
                    onClick={() => { setValFilter('all'); setValFilter('grade'); setVisibleValCount(5); }}
                    className={`px-3 py-1.5 text-[10px] uppercase font-bold tracking-wider rounded-lg border transition-all whitespace-nowrap ${
                      valFilter === 'grade'
                        ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                        : 'border-gray-200 dark:border-gray-800 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                    }`}
                  >
                    Nilai 0 / Kosong ({processedIssues.filter(i => i.gradeCount > 0).length})
                  </button>
                </div>
              </div>

              {/* Warning List */}
              <div className="divide-y divide-gray-100 dark:divide-gray-800 border border-gray-100/80 dark:border-gray-800/80 rounded-xl overflow-hidden bg-gray-50/20 dark:bg-gray-950/10">
                {filteredIssues.length === 0 ? (
                  <div className="p-6 text-center text-gray-400 text-xs font-semibold">
                    Tidak ada siswa bermasalah yang cocok dengan pencarian / filter Anda.
                  </div>
                ) : (
                  filteredIssues.slice(0, visibleValCount).map(({ student, issues }) => (
                    <div key={student.id || student.nisn} className="p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:bg-gray-50/50 dark:hover:bg-gray-900/30 transition-colors">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-gray-900 dark:text-white">{student.name}</span>
                          <span className="text-[10px] font-mono text-gray-400 dark:text-gray-500 uppercase">NISN: {student.nisn || 'Tidak ada'}</span>
                        </div>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {issues.map((iss, iIdx) => (
                            <span
                              key={iIdx}
                              className={`inline-flex px-1.5 py-0.5 rounded text-[9px] font-bold tracking-tight ${
                                iss.type === 'bio'
                                  ? 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border border-amber-100/50 dark:border-amber-900/20'
                                  : 'bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 border border-red-100/50 dark:border-red-900/20'
                              }`}
                            >
                              {iss.msg}
                            </span>
                          ))}
                        </div>
                      </div>

                      <Link
                        to="/students"
                        className="flex items-center gap-1 text-[11px] font-black text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 hover:underline shrink-0 group transition-all"
                      >
                        Perbaiki Data
                        <ArrowRight className="h-3 w-3 transform group-hover:translate-x-0.5 transition-transform" />
                      </Link>
                    </div>
                  ))
                )}
              </div>

              {/* Pagination Controls */}
              {filteredIssues.length > 5 && (
                <div className="flex justify-center pt-2">
                  {visibleValCount < filteredIssues.length ? (
                    <button
                      onClick={() => setVisibleValCount(prev => prev + 5)}
                      className="px-4 py-1.5 text-xs font-bold text-blue-600 hover:text-blue-800 hover:bg-blue-50 dark:text-blue-400 dark:hover:text-blue-300 dark:hover:bg-blue-950/20 border border-blue-200 dark:border-blue-900 rounded-lg transition-all"
                    >
                      Lihat {filteredIssues.length - visibleValCount} Siswa Lagi...
                    </button>
                  ) : (
                    <button
                      onClick={() => setVisibleValCount(5)}
                      className="px-4 py-1.5 text-xs font-bold text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-800 rounded-lg transition-all"
                    >
                      Sembunyikan
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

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

      {/* Visualisasi Rata-Rata TKA (Literasi & Numerasi) per Kelas/Angkatan */}
      <div className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-sm">
        <div className="mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-100 dark:border-gray-800 pb-4">
          <div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              Sains & Hasil Tes Kompetensi Akademik (TKA)
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 font-medium">
              Rata-rata pencapaian TKA Literasi dan Numerasi siswa yang dikelompokkan secara cerdas.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {/* Group selector */}
            <div className="flex items-center gap-2 mr-2">
              <span className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wide">Pengelompokan:</span>
              <select
                value={tkaGroupKey}
                onChange={(e) => setTkaGroupKey(e.target.value as any)}
                className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800 py-1 px-2.5 text-xs font-bold text-gray-700 dark:text-gray-200 outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="class">Kelas / Rombel (Deteksi Otomatis)</option>
                <option value="angkatan">Angkatan Lahir (Tahun)</option>
                <option value="status">Status Kelulusan</option>
                <option value="place">Daerah Lahir (Sektor Wilayah)</option>
              </select>
            </div>

            {/* School level averages */}
            <div className="rounded-xl bg-blue-50/75 dark:bg-blue-950/45 px-3 py-1.5 border border-blue-100/50 dark:border-blue-900/40 text-[11px] font-bold">
              <span className="block text-[8px] uppercase text-blue-600 dark:text-blue-400 tracking-wider">Rata Literasi</span>
              <span className="text-sm font-black text-blue-700 dark:text-blue-300">{overallTkaLit}</span>
            </div>
            <div className="rounded-xl bg-emerald-50/75 dark:bg-emerald-950/45 px-3 py-1.5 border border-emerald-100/50 dark:border-emerald-900/40 text-[11px] font-bold">
              <span className="block text-[8px] uppercase text-emerald-600 dark:text-emerald-400 tracking-wider">Rata Numerasi</span>
              <span className="text-sm font-black text-emerald-700 dark:text-emerald-300">{overallTkaNum}</span>
            </div>
            <div className="rounded-xl bg-purple-50/75 dark:bg-purple-950/45 px-3 py-1.5 border border-purple-100/50 dark:border-purple-900/40 text-[11px] font-bold">
              <span className="block text-[8px] uppercase text-purple-600 dark:text-purple-400 tracking-wider">Skor TKA Teratas</span>
              <span className="text-sm font-black text-purple-700 dark:text-purple-300">{highestIndividualTka}</span>
            </div>
          </div>
        </div>

        {students.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center text-center p-6 bg-gray-50/40 dark:bg-gray-800/20 rounded-xl border border-dashed border-gray-200 dark:border-gray-700">
            <Users className="h-10 w-10 text-gray-300 dark:text-gray-700 mb-2" />
            <p className="text-sm font-bold text-gray-600 dark:text-gray-400">Belum Ada Data Siswa</p>
            <p className="text-xs text-gray-400 dark:text-gray-500 max-w-sm mt-1 leading-relaxed">
              Silakan tambahkan data siswa beserta nilai TKA mereka agar visualisasi grafik bar dapat digambarkan disini.
            </p>
          </div>
        ) : countWithTka === 0 ? (
          <div className="flex flex-col items-center justify-center text-center p-8 bg-amber-50/40 dark:bg-amber-950/10 rounded-xl border border-dashed border-amber-200 dark:border-amber-900/40 my-4">
            <AlertTriangle className="h-10 w-10 text-amber-500 mb-2 animate-bounce" />
            <p className="text-sm font-bold text-amber-700 dark:text-amber-400">Nilai TKA Semua Siswa Masih Kosong</p>
            <p className="text-xs text-amber-600 dark:text-amber-500 max-w-md mt-1 leading-relaxed font-semibold">
              Saran: Nilai TKA Literasi dan TKA Numerasi saat ini masih bernilai 0 atau kosong untuk semua siswa Anda. Anda dapat mengisinya di halaman <b>Siswa</b> (tombol edit) atau mengimpor file CSV/Excel dengan memetakan kolom TKA Literasi dan TKA Numerasi.
            </p>
          </div>
        ) : (
          <div>
            <div className="h-80 w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={tkaChartData} margin={{ top: 15, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#374151' : '#f3f4f6'} />
                  <XAxis 
                    dataKey="group" 
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: isDark ? '#9ca3af' : '#6b7280', fontSize: 11, fontWeight: 600 }}
                  />
                  <YAxis 
                    tickLine={false} 
                    axisLine={false}
                    tick={{ fill: isDark ? '#9ca3af' : '#6b7280', fontSize: 11, fontWeight: 600 }}
                    domain={[0, 100]}
                  />
                  <Tooltip content={<CustomTkaTooltip />} cursor={{ fill: isDark ? 'rgba(59, 130, 246, 0.08)' : 'rgba(59, 130, 246, 0.04)' }} />
                  <Legend verticalAlign="top" height={36} iconType="circle" />
                  <Bar 
                    dataKey="Literasi" 
                    name="TKA Literasi" 
                    fill="#3b82f6" 
                    radius={[4, 4, 0, 0]} 
                    maxBarSize={30}
                  />
                  <Bar 
                    dataKey="Numerasi" 
                    name="TKA Numerasi" 
                    fill="#10b981" 
                    radius={[4, 4, 0, 0]} 
                    maxBarSize={30}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-4 leading-relaxed font-semibold italic">
              * Catatan: Rata-rata dihitung berdasarkan nilai TKA riil (&gt; 0) guna menjaga ketepatan statistik kelompok.
            </p>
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
