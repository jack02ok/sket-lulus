import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { useDocument, useCollection } from 'react-firebase-hooks/firestore';
import { db, getUserDoc, getUserCollection, auth } from '../lib/firebase';
import { QRCodeSVG } from 'qrcode.react';
import { Student, SchoolConfig, GraduationConfig } from '../types';
import { ChevronLeft, Printer, Download, Loader2, ExternalLink, RefreshCw, Plus, Trash2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { addActivityLog } from '../lib/activity';
import { useRef, useState, forwardRef, useEffect } from 'react';
import html2pdf from 'html2pdf.js';

export function PrintSK() {
  const navigate = useNavigate();
  const location = useLocation();
  const isRaw = location.pathname.startsWith('/print/sk-kasek');

  const [schoolDoc, schoolLoading] = useDocument(getUserDoc('settings', 'school'));
  const [gradDoc, gradLoading] = useDocument(getUserDoc('settings', 'graduation'));
  const [studentsValue, studentsLoading] = useCollection(getUserCollection('students'));

  const [isExporting, setIsExporting] = useState(false);
  const templateRef = useRef<HTMLDivElement>(null);

  const school = schoolDoc?.data() as SchoolConfig;
  const graduation = gradDoc?.data() as GraduationConfig;
  const students = studentsValue?.docs.map(doc => ({ id: doc.id, ...doc.data() } as Student)) || [];
  const graduatedStudents = students.filter(s => s.graduated === 'LULUS');

  // Customizable fields
  const [letterNumber, setLetterNumber] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [decisionPlace, setDecisionPlace] = useState('');
  const [decisionDate, setDecisionDate] = useState('');
  const [plenoDate, setPlenoDate] = useState('29 Mei 2026');
  const [classLevel, setClassLevel] = useState('VI');

  // Menimbang and Mengingat list
  const [menimbangList, setMenimbangList] = useState<string[]>([]);
  const [mengingatList, setMengingatList] = useState<string[]>([]);

  // Local sync once settings are fetched
  useEffect(() => {
    if (school && graduation) {
      if (!letterNumber) {
        setLetterNumber(graduation.skNumber || `400.3.11 / 125-${school.npsn || '20201367'}/2026`);
      }
      if (!academicYear) {
        setAcademicYear(graduation.academicYear || '2025/2026');
      }
      if (!decisionPlace) {
        setDecisionPlace(school.kabupaten ? (school.kabupaten.toLowerCase().includes('kabupaten') ? school.kabupaten : `Kabupaten ${school.kabupaten}`) : 'Kabupaten Bogor');
      }
      if (!decisionDate) {
        setDecisionDate(graduation.skDate || '2 Juni 2026');
      }
      
      // Determine default class level based on scheme
      const scheme = school.semesterScheme || '9-12';
      if (scheme.includes('12')) {
        setClassLevel('VI'); // Primary default in template
      } else {
        setClassLevel('IX'); // Alternative standard
      }
    }
  }, [school, graduation]);

  // Default paragraphs derived from PDF
  useEffect(() => {
    if (school && academicYear && plenoDate && classLevel) {
      if (menimbangList.length === 0) {
        setMenimbangList([
          'bahwa pendidikan merupakan proses pembentukan karakter, peningkatan kompetensi, serta pengembangan potensi peserta didik secara utuh dan berkelanjutan;',
          `bahwa peserta didik kelas ${classLevel} Tahun Ajaran ${academicYear} telah menyelesaikan seluruh program pembelajaran, mengikuti proses evaluasi satuan pendidikan, serta menunjukkan capaian kompetensi, sikap, pengetahuan, dan keterampilan sesuai ketentuan yang berlaku;`,
          `bahwa berdasarkan hasil rapat pleno dewan guru tentang penetapan kelulusan peserta didik yang dilaksanakan pada tanggal ${plenoDate}, seluruh proses penilaian telah dilaksanakan secara objektif, transparan, akuntabel dan berkeadilan;`,
          `bahwa berdasarkan pertimbangan sebagaimana dimaksud pada huruf a, huruf b dan huruf c, perlu menetapkan Surat Keputusan Kepala Sekolah tentang Penetapan Kelulusan Peserta Didik Tahun Ajaran ${academicYear};`
        ]);
      }
      if (mengingatList.length === 0) {
        setMengingatList([
          'Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional;',
          'Peraturan Pemerintah Nomor 57 Tahun 2021 tentang Standar Nasional Pendidikan sebagaimana telah diubah melalui Peraturan Pemerintah Nomor 4 Tahun 2022;',
          'Peraturan Menteri Pendidikan Dasar dan Menengah Nomor 10 Tahun 2025 tentang Standar Kompetensi Lulusan;',
          'Peraturan Menteri Pendidikan, Kebudayaan, Riset dan Teknologi Republik Indonesia Nomor 21 tahun 2022 tentang Standar Penilaian Pendidikan;',
          'Peraturan Menteri Pendidikan Dasar dan Menengah Nomor 13 Tahun 2025 tentang Kurikulum;',
          'Peraturan Menteri Pendidikan, Kebudayaan, Riset dan Teknologi Republik Indonesia Nomor 58 Tahun 2024 tentang Ijazah Jenjang Pendidikan Dasar dan Menengah;',
          `Kalender Pendidikan Tahun Ajaran ${academicYear};`,
          `Hasil Rapat Dewan Guru ${school.schoolName.toUpperCase()} Kecamatan ${school.kecamatan}, tanggal ${plenoDate} tentang Penetapan Kelulusan Peserta Didik Tahun Ajaran ${academicYear}.`
        ]);
      }
    }
  }, [school, academicYear, plenoDate, classLevel]);

  // Synchronize dynamic variables into arrays on change
  const handleResetToDefault = () => {
    if (!school) return;
    const year = graduation?.academicYear || '2025/2026';
    const plDate = '29 Mei 2026';
    const lvl = (school.semesterScheme || '9-12').includes('12') ? 'VI' : 'IX';

    setLetterNumber(graduation?.skNumber || `400.3.11 / 125-${school.npsn || '20201367'}/2026`);
    setAcademicYear(year);
    setDecisionDate(graduation?.skDate || '2 Juni 2026');
    setDecisionPlace(school.kabupaten ? (school.kabupaten.toLowerCase().includes('kabupaten') ? school.kabupaten : `Kabupaten ${school.kabupaten}`) : 'Kabupaten Bogor');
    setPlenoDate(plDate);
    setClassLevel(lvl);

    setMenimbangList([
      'bahwa pendidikan merupakan proses pembentukan karakter, peningkatan kompetensi, serta pengembangan potensi peserta didik secara utuh dan berkelanjutan;',
      `bahwa peserta didik kelas ${lvl} Tahun Ajaran ${year} telah menyelesaikan seluruh program pembelajaran, mengikuti proses evaluasi satuan pendidikan, serta menunjukkan capaian kompetensi, sikap, pengetahuan, dan keterampilan sesuai ketentuan yang berlaku;`,
      `bahwa berdasarkan hasil rapat pleno dewan guru tentang penetapan kelulusan peserta didik yang dilaksanakan pada tanggal ${plDate}, seluruh proses penilaian telah dilaksanakan secara objektif, transparan, akuntabel dan berkeadilan;`,
      `bahwa berdasarkan pertimbangan sebagaimana dimaksud pada huruf a, huruf b dan huruf c, perlu menetapkan Surat Keputusan Kepala Sekolah tentang Penetapan Kelulusan Peserta Didik Tahun Ajaran ${year};`
    ]);

    setMengingatList([
      'Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional;',
      'Peraturan Pemerintah Nomor 57 Tahun 2021 tentang Standar Nasional Pendidikan sebagaimana telah diubah melalui Peraturan Pemerintah Nomor 4 Tahun 2022;',
      'Peraturan Menteri Pendidikan Dasar dan Menengah Nomor 10 Tahun 2025 tentang Standar Kompetensi Lulusan;',
      'Peraturan Menteri Pendidikan, Kebudayaan, Riset dan Teknologi Republik Indonesia Nomor 21 tahun 2022 tentang Standar Penilaian Pendidikan;',
      'Peraturan Menteri Pendidikan Dasar dan Menengah Nomor 13 Tahun 2025 tentang Kurikulum;',
      'Peraturan Menteri Pendidikan, Kebudayaan, Riset dan Teknologi Republik Indonesia Nomor 58 Tahun 2024 tentang Ijazah Jenjang Pendidikan Dasar dan Menengah;',
      `Kalender Pendidikan Tahun Ajaran ${year};`,
      `Hasil Rapat Dewan Guru ${school.schoolName.toUpperCase()} Kecamatan ${school.kecamatan}, tanggal ${plDate} tentang Penetapan Kelulusan Peserta Didik Tahun Ajaran ${year}.`
    ]);
  };

  // Sync parameters from URL query if available
  useEffect(() => {
    if (isRaw) {
      const params = new URLSearchParams(window.location.search);
      const num = params.get('num');
      const year = params.get('year');
      const place = params.get('place');
      const date = params.get('date');
      const pleno = params.get('pleno');
      const lvl = params.get('lvl');

      if (num) setLetterNumber(num);
      if (year) setAcademicYear(year);
      if (place) setDecisionPlace(place);
      if (date) setDecisionDate(date);
      if (pleno) setPlenoDate(pleno);
      if (lvl) setClassLevel(lvl);

      const cachedMenimbang = localStorage.getItem('print_sk_menimbang');
      if (cachedMenimbang) {
        try { setMenimbangList(JSON.parse(cachedMenimbang)); } catch(e){}
      }
      const cachedMengingat = localStorage.getItem('print_sk_mengingat');
      if (cachedMengingat) {
        try { setMengingatList(JSON.parse(cachedMengingat)); } catch(e){}
      }
    }
  }, [isRaw]);

  // Raw print auto-trigger
  useEffect(() => {
    if (isRaw && !schoolLoading && !gradLoading && !studentsLoading && school) {
      const timer = setTimeout(() => {
        window.print();
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [isRaw, schoolLoading, gradLoading, studentsLoading, school]);

  const handlePrint = () => {
    addActivityLog(
      'PRINT_SK_DECISION',
      'print',
      'Mencetak Surat Keputusan Kelulusan Kepala Sekolah',
      `Tahun Ajaran: ${academicYear}`
    );
    window.print();
  };

  const handleOpenNewTab = () => {
    // Cache text lists in local storage so they don't exceed URL limits
    localStorage.setItem('print_sk_menimbang', JSON.stringify(menimbangList));
    localStorage.setItem('print_sk_mengingat', JSON.stringify(mengingatList));

    const params = new URLSearchParams({
      num: letterNumber,
      year: academicYear,
      place: decisionPlace,
      date: decisionDate,
      pleno: plenoDate,
      lvl: classLevel
    }).toString();

    window.open(`/print/sk-kasek?${params}`, '_blank');
  };

  const handleDownloadPDF = async () => {
    if (!templateRef.current) return;
    setIsExporting(true);
    addActivityLog(
      'DOWNLOAD_SK_DECISION',
      'print',
      'Mengunduh PDF Surat Keputusan Kelulusan Kepala Sekolah',
      `Tahun Ajaran: ${academicYear}`
    );

    const element = templateRef.current;
    const opt = {
      margin: 0,
      filename: `SK_Kelulusan_Kasek_${academicYear.replace(/\//g, '_')}.pdf`,
      image: { type: 'jpeg' as const, quality: 1.0 },
      html2canvas: { scale: 3, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' as const, compress: true }
    };

    try {
      await html2pdf().from(element).set(opt).save();
    } catch (err) {
      console.error(err);
      alert('Gagal mengekspor PDF, silakan coba lagi.');
    } finally {
      setIsExporting(false);
    }
  };

  if (schoolLoading || gradLoading || studentsLoading) {
    return (
      <div className="flex h-64 items-center justify-center text-gray-400">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!school) {
    return <div className="p-8 text-center bg-white rounded-2xl border">Data tidak ditemukan. Silakan isi Pengaturan Sekolah.</div>;
  }

  if (isRaw) {
    return (
      <div className="flex justify-center bg-gray-50 min-h-screen p-8 print:p-0">
        <SKTemplate
          ref={templateRef}
          school={school}
          letterNumber={letterNumber}
          academicYear={academicYear}
          decisionPlace={decisionPlace}
          decisionDate={decisionDate}
          plenoDate={plenoDate}
          classLevel={classLevel}
          menimbangList={menimbangList}
          mengingatList={mengingatList}
          graduatedStudents={graduatedStudents}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 animate-in fade-in duration-700 pb-20">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between print:hidden" data-html2canvas-ignore>
        <div>
          <button
            onClick={() => navigate(-1)}
            className="group flex items-center gap-2 text-sm font-bold text-gray-500 transition-colors hover:text-blue-600"
          >
            <ChevronLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            Kembali
          </button>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-gray-900 dark:text-white uppercase">
            Surat Keputusan <span className="text-blue-600">Kepala Sekolah (SK Kelulusan)</span>
          </h1>
          <p className="text-gray-500 font-medium">SK Penetapan Kelulusan • {academicYear}</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleDownloadPDF}
            disabled={isExporting}
            className="flex items-center gap-2 rounded-xl bg-white border-2 border-gray-100 px-6 py-3 font-bold text-gray-700 shadow-sm transition-all hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
          >
            {isExporting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Download className="h-5 w-5" />}
            PDF
          </button>
          <button
            onClick={handleOpenNewTab}
            className="flex items-center gap-2 rounded-xl bg-white border-2 border-gray-100 px-6 py-3 font-bold text-gray-700 shadow-sm transition-all hover:bg-gray-50 cursor-pointer"
          >
            <ExternalLink className="h-5 w-5" />
            Preview Tab Baru
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-8 py-3 font-bold text-white shadow-lg shadow-blue-200 transition-all hover:bg-blue-700 hover:shadow-blue-300 active:scale-95 cursor-pointer"
          >
            <Printer className="h-5 w-5" />
            Cetak SK
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 print:hidden" data-html2canvas-ignore>
        {/* Editor sidebar */}
        <div className="lg:col-span-1 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-5 h-fit max-h-[85vh] overflow-y-auto">
          <h2 className="text-sm font-bold text-gray-950 uppercase tracking-wider border-b pb-2">Pengaturan SK Kepala Sekolah</h2>
          
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Nomor SK Kelulusan</label>
            <input
              type="text"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
              value={letterNumber}
              onChange={e => setLetterNumber(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Tahun Ajaran</label>
            <input
              type="text"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
              value={academicYear}
              onChange={e => setAcademicYear(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Kelas</label>
            <input
              type="text"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
              value={classLevel}
              onChange={e => setClassLevel(e.target.value)}
              placeholder="VI atau IX atau XII"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Tempat Penetapan</label>
            <input
              type="text"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
              value={decisionPlace}
              onChange={e => setDecisionPlace(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Tanggal penetapan SK</label>
            <input
              type="text"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
              value={decisionDate}
              onChange={e => setDecisionDate(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Tanggal Rapat Pleno</label>
            <input
              type="text"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
              value={plenoDate}
              onChange={e => setPlenoDate(e.target.value)}
            />
          </div>

          {/* Menimbang list editing */}
          <div className="space-y-2 pt-2 border-t">
            <div className="flex justify-between items-center">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Butir Menimbang</label>
              <button
                type="button"
                onClick={() => setMenimbangList([...menimbangList, ''])}
                className="p-1 rounded-md text-blue-600 hover:bg-blue-50 transition-all"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-1.5">
              {menimbangList.map((item, idx) => (
                <div key={idx} className="flex gap-1.5 items-start">
                  <span className="text-[11px] font-bold text-gray-500 mt-2">{String.fromCharCode(97 + idx)}.</span>
                  <textarea
                    rows={2}
                    className="flex-1 rounded-lg border border-gray-200 px-2 py-1 text-[10px] font-semibold text-gray-700 outline-none focus:border-blue-500"
                    value={item}
                    onChange={e => {
                      const updated = [...menimbangList];
                      updated[idx] = e.target.value;
                      setMenimbangList(updated);
                    }}
                  />
                  <button
                    onClick={() => {
                      const updated = menimbangList.filter((_, i) => i !== idx);
                      setMenimbangList(updated);
                    }}
                    className="p-1 text-red-500 hover:bg-red-50 rounded-md mt-1 shrink-0"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Mengingat list editing */}
          <div className="space-y-2 pt-2 border-t font-sans">
            <div className="flex justify-between items-center">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Butir Mengingat</label>
              <button
                type="button"
                onClick={() => setMengingatList([...mengingatList, ''])}
                className="p-1 rounded-md text-blue-600 hover:bg-blue-50 transition-all"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-1.5">
              {mengingatList.map((item, idx) => (
                <div key={idx} className="flex gap-1.5 items-start">
                  <span className="text-[11px] font-bold text-gray-500 mt-2">{idx + 1}.</span>
                  <textarea
                    rows={2}
                    className="flex-1 rounded-lg border border-gray-200 px-2 py-1 text-[10px] font-semibold text-gray-700 outline-none focus:border-blue-500"
                    value={item}
                    onChange={e => {
                      const updated = [...mengingatList];
                      updated[idx] = e.target.value;
                      setMengingatList(updated);
                    }}
                  />
                  <button
                    onClick={() => {
                      const updated = mengingatList.filter((_, i) => i !== idx);
                      setMengingatList(updated);
                    }}
                    className="p-1 text-red-500 hover:bg-red-50 rounded-md mt-1 shrink-0"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={handleResetToDefault}
            className="flex items-center justify-center gap-2 w-full rounded-xl bg-gray-50 border border-gray-200 py-2.5 text-xs font-bold text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-all"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reset ke Default
          </button>
        </div>

        {/* Preview window */}
        <div className="lg:col-span-3 flex justify-center p-4 rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 overflow-x-auto">
          <div className="py-2">
            <SKTemplate
              ref={templateRef}
              school={school}
              letterNumber={letterNumber}
              academicYear={academicYear}
              decisionPlace={decisionPlace}
              decisionDate={decisionDate}
              plenoDate={plenoDate}
              classLevel={classLevel}
              menimbangList={menimbangList}
              mengingatList={mengingatList}
              graduatedStudents={graduatedStudents}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

interface SKTemplateProps {
  school: SchoolConfig;
  letterNumber: string;
  academicYear: string;
  decisionPlace: string;
  decisionDate: string;
  plenoDate: string;
  classLevel: string;
  menimbangList: string[];
  mengingatList: string[];
  graduatedStudents: Student[];
}

export const SKTemplate = forwardRef<HTMLDivElement, SKTemplateProps>(({
  school,
  letterNumber,
  academicYear,
  decisionPlace,
  decisionDate,
  plenoDate,
  classLevel,
  menimbangList,
  mengingatList,
  graduatedStudents
}, ref) => {
  const header = school.headerSettings || {
    fontSizeKab: 14,
    fontSizeDinas: 16,
    fontSizeSchool: 20,
    fontSizeAddress: 12,
    alignment: 'center',
    logoSize: 96
  };

  // Render header kop surat
  const renderHeader = () => {
    if (school.useFullHeaderImage && school.fullHeaderUrl) {
      return (
        <div className="mb-4 border-b-4 border-double border-black pb-2" style={{ borderColor: '#000000' }}>
          <img
            referrerPolicy="no-referrer"
            src={school.fullHeaderUrl}
            alt="Kop Surat"
            className="w-full h-auto object-contain"
            style={{ maxHeight: '1.3in' }}
          />
        </div>
      );
    }
    return (
      <div className="flex border-b-4 border-double border-black pb-2 mb-4 items-center gap-4 text-center" style={{ borderColor: '#000000' }}>
        {school.logoUrl && (
          <img
            referrerPolicy="no-referrer"
            src={school.logoUrl}
            alt="Logo"
            style={{ width: `${header.logoSize}px`, height: 'auto' }}
            className="print:block shrink-0 animate-fade-in"
          />
        )}
        <div className="flex-1 mt-1 font-serif text-black">
          <div style={{ fontSize: `${header.fontSizeKab}px` }} className="font-bold uppercase leading-tight text-center">
            PEMERINTAH {school.kabupaten.toUpperCase()}
          </div>
          <div style={{ fontSize: `${header.fontSizeDinas}px` }} className="font-bold uppercase leading-tight text-center">
            {school.dinas.toUpperCase()}
          </div>
          <div style={{ fontSize: `${header.fontSizeSchool}px` }} className="font-black uppercase leading-tight text-center">
            {school.schoolName.toUpperCase()}
          </div>
          <div style={{ fontSize: `${header.fontSizeSchool - 6}px` }} className="font-bold uppercase leading-tight text-center">
            KECAMATAN {school.kecamatan.toUpperCase()}
          </div>
          <div style={{ fontSize: `${header.fontSizeAddress}px` }} className="italic text-xs leading-snug text-center">
            {school.address} - Kodepos {school.zipCode}
          </div>
          {school.npsn || school.email ? (
            <div className="flex justify-center text-[10px] mt-0.5 font-sans gap-4 border-t border-black/10 pt-0.5 text-center">
              {school?.nss && <span>NSS : {school.nss}</span>}
              <span>NPSN : {school.npsn}</span>
              <span>Pos-el : {school.email}</span>
            </div>
          ) : null}
        </div>
      </div>
    );
  };

  return (
    <div ref={ref} className="space-y-8 select-none pointer-events-none print:space-y-0 text-black">
      {/* -------------------- PAGE 1 -------------------- */}
      <div
        className="bg-white shadow-2xl border print:shadow-none print:border-none print:m-0 overflow-hidden break-inside-avoid relative"
        style={{
          width: '210mm',
          height: '297mm',
          padding: '15mm 20mm 15mm 20mm',
          fontFamily: 'serif',
          boxSizing: 'border-box',
          color: '#000000',
          lineHeight: '1.25'
        }}
      >
        <style dangerouslySetInnerHTML={{ __html: `
          @media print {
            body {
              -webkit-print-color-adjust: exact;
            }
            .page-break {
              page-break-before: always;
            }
          }
        `}} />

        {renderHeader()}

        {/* Title */}
        <div className="text-center mb-6 mt-2">
          <h2 className="text-sm font-bold uppercase tracking-wide leading-tight">SURAT KEPUTUSAN KEPALA SEKOLAH</h2>
          <p className="text-sm font-medium">Nomor : {letterNumber || '-'}</p>
          <div className="mt-4 font-bold uppercase text-xs tracking-widest leading-normal">
            TENTANG<br />
            PENETAPAN KELULUSAN PESERTA DIDIK<br />
            TAUKUN AJARAN {academicYear}
          </div>
          <div className="mt-4 font-bold text-xs uppercase leading-relaxed">
            DENGAN RAHMAT TUHAN YANG MAHA ESA<br />
            KEPALA SEKOLAH, {school.schoolName.toUpperCase()}
          </div>
        </div>

        {/* Table of Contents: Menimbang & Mengingat */}
        <div className="space-y-2.5 text-[11px] leading-normal text-justify">
          {/* Menimbang */}
          <div className="grid grid-cols-12 gap-1 select-none">
            <div className="col-span-2 font-bold focus:outline-none">Menimbang :</div>
            <div className="col-span-10 space-y-2">
              {menimbangList.map((item, idx) => (
                <div key={idx} className="flex gap-2">
                  <span className="font-bold w-4 shrink-0">{String.fromCharCode(97 + idx)}.</span>
                  <p className="flex-1 text-justify">{item}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Mengingat */}
          <div className="grid grid-cols-12 gap-1 pt-2 border-t border-dashed border-gray-100 select-none">
            <div className="col-span-2 font-bold focus:outline-none">Mengingat :</div>
            <div className="col-span-10 space-y-2">
              {mengingatList.map((item, idx) => (
                <div key={idx} className="flex gap-2">
                  <span className="font-bold w-4 shrink-0">{idx + 1}.</span>
                  <p className="flex-1 text-justify">{item}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* -------------------- PAGE 2 -------------------- */}
      <div
        className="bg-white shadow-2xl border print:shadow-none print:border-none print:m-0 overflow-hidden break-inside-avoid relative page-break"
        style={{
          width: '210mm',
          height: '297mm',
          padding: '20mm 20mm 15mm 20mm',
          fontFamily: 'serif',
          boxSizing: 'border-box',
          color: '#000000',
          lineHeight: '1.25'
        }}
      >
        <div className="text-center mb-6 font-bold tracking-widest text-xs uppercase">
          M E M U T U S K A N
        </div>

        {/* Decision details */}
        <div className="text-[11px] leading-relaxed space-y-4 text-justify select-none">
          <div className="grid grid-cols-12 gap-1">
            <div className="col-span-2 font-bold">Menetapkan :</div>
          </div>

          <div className="grid grid-cols-12 gap-1 items-start">
            <div className="col-span-2 font-bold pl-4">Kesatu :</div>
            <p className="col-span-10">Penetapan Kelulusan Peserta Didik Tahun Ajaran {academicYear}</p>
          </div>

          <div className="grid grid-cols-12 gap-1 items-start">
            <div className="col-span-2 font-bold pl-4">Kedua :</div>
            <p className="col-span-10">
              Peserta didik sebagaimana dimaksud pada diktum Kesatu dinyatakan <span className="font-bold">" LULUS "</span> pada tahun Ajaran {academicYear} tercantum dalam lampiran I keputusan ini
            </p>
          </div>

          <div className="grid grid-cols-12 gap-1 items-start">
            <div className="col-span-2 font-bold pl-4">Ketiga :</div>
            <div className="col-span-10 space-y-1.5">
              <p>Penetapan kelulusan peserta didik dilakukan dengan mempertimbangkan:</p>
              <div className="space-y-1 pl-4">
                <div className="flex gap-2">
                  <span className="font-semibold w-4 shrink-0">a.</span>
                  <p className="flex-1">penyelesaian seluruh program pembelajaran;</p>
                </div>
                <div className="flex gap-2">
                  <span className="font-semibold w-4 shrink-0">b.</span>
                  <p className="flex-1">capaian kompetensi peserta didik sesuai Standar Kompetensi Lulusan;</p>
                </div>
                <div className="flex gap-2">
                  <span className="font-semibold w-4 shrink-0">c.</span>
                  <p className="flex-1">hasil penilaian sumatif dan asesmen yang diselenggarakan oleh satuan pendidikan;</p>
                </div>
                <div className="flex gap-2">
                  <span className="font-semibold w-4 shrink-0">d.</span>
                  <p className="flex-1">sikap/perilaku minimal baik, dan</p>
                </div>
                <div className="flex gap-2">
                  <span className="font-semibold w-4 shrink-0">e.</span>
                  <p className="flex-1 font-medium">hasil Keputusan rapat pleno dewan guru;</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-1 items-start">
            <div className="col-span-2 font-bold pl-4">Keempat :</div>
            <p className="col-span-10 text-justify">
              Keputusan ini menjadi dasar dalam penerbitan ijazah, surat keterangan lulus, transkrip nilai dan dokumen pendidikan lainnya dengan ketentuan yang berlaku;
            </p>
          </div>

          <div className="grid grid-cols-12 gap-1 items-start">
            <div className="col-span-2 font-bold pl-4">Kelima :</div>
            <p className="col-span-10 text-justify">
              Kepala Sekolah bertanggung jawab penuh terhadap kebenaran data peserta didik, proses penetapan kelulusan, serta penerbitan dokumen kelulusan;
            </p>
          </div>

          <div className="grid grid-cols-12 gap-1 items-start">
            <div className="col-span-2 font-bold pl-4">Keenam :</div>
            <p className="col-span-10 text-justify">
              Apabila di kemudian hari terdapat kekeliruan dalam Keputusan ini akan dilakukan perbaikan sebagaimana mestinya;
            </p>
          </div>

          <div className="grid grid-cols-12 gap-1 items-start">
            <div className="col-span-2 font-bold pl-4">Ketujuh :</div>
            <p className="col-span-10 text-justify">
              Keputusan ini mulai berlaku pada tanggal ditetapkan.
            </p>
          </div>
        </div>

        {/* Signature Box */}
        <div className="flex justify-end p-4 mt-16 font-serif">
          <div className="text-center w-72 text-xs relative select-none">
            <table className="w-full text-justify text-xs mb-3">
              <tbody>
                <tr>
                  <td className="w-24">Ditetapkan di</td>
                  <td className="px-1">:</td>
                  <td>{decisionPlace}</td>
                </tr>
                <tr>
                  <td>Pada tanggal</td>
                  <td className="px-1">:</td>
                  <td>{decisionDate}</td>
                </tr>
              </tbody>
            </table>
            
            <p className="text-center font-bold mb-10">Kepala Sekolah,</p>

            <div className="relative h-20 mb-2 flex justify-center">
              {school.signatureUrl && (
                <img src={school.signatureUrl} alt="Signature" className="absolute inset-0 h-full w-full object-contain z-10" />
              )}
              {school.stampUrl && (
                <img src={school.stampUrl} alt="Stamp" className="absolute -left-1 opacity-75 mix-blend-multiply z-20 h-full w-28 object-contain" />
              )}
            </div>

            <p className="font-bold border-b border-black w-fit mx-auto mt-6" style={{ borderBottomColor: '#000000' }}>{school.principalName || '-'}</p>
            <p className="text-[10px] mt-0.5">NIP. {school.principalNip || '-'}</p>
          </div>
        </div>
      </div>

      {/* -------------------- PAGE 3 (LAMPIRAN I) -------------------- */}
      <div
        className="bg-white shadow-2xl border print:shadow-none print:border-none print:m-0 overflow-hidden break-inside-avoid relative page-break"
        style={{
          width: '210mm',
          height: '297mm',
          padding: '15mm 20mm 15mm 20mm',
          fontFamily: 'serif',
          boxSizing: 'border-box',
          color: '#000000',
          lineHeight: '1.25'
        }}
      >
        <div className="text-right text-[10px] italic leading-relaxed border-b pb-2 mb-6 select-none font-serif">
          LAMPIRAN I KEPUTUSAN KEPALA SEKOLAH <br />
          NOMOR : {letterNumber} <br />
          TENTANG : PENETAPAN KELULUSAN PESERTA DIDIK TAHUN AJARAN {academicYear}
        </div>

        <div className="text-center mb-6">
          <h2 className="text-xs font-bold uppercase tracking-wider">
            DAFTAR PESERTA DIDIK YANG DINYATAKAN LULUS
          </h2>
          <p className="text-xs font-medium uppercase mt-1">
            {school.schoolName} TAHUN AJARAN {academicYear}
          </p>
        </div>

        {/* Student Table */}
        <div className="overflow-hidden min-h-[140mm] border border-black rounded-sm mb-4">
          <table className="w-full border-collapse border border-black text-[10px] font-serif">
            <thead>
              <tr className="bg-gray-50/10">
                <th className="border border-black py-2 px-1 text-center w-8">No</th>
                <th className="border border-black py-2 px-3 text-left font-bold w-1/3">Nama Lengkap</th>
                <th className="border border-black py-2 px-3 text-center font-bold">Tempat, Tanggal Lahir</th>
                <th className="border border-black py-2 px-2 text-center font-bold w-28">NISN</th>
                <th className="border border-black py-2 px-2 text-center font-bold w-24">Keterangan</th>
              </tr>
            </thead>
            <tbody>
              {graduatedStudents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-24 text-center text-gray-400 font-semibold italic">
                    Belum ada siswa yang dinyatakan LULUS dalam sistem.
                  </td>
                </tr>
              ) : (
                graduatedStudents.slice(0, 20).map((std, index) => (
                  <tr key={std.id || index} className="align-middle">
                    <td className="border border-black text-center py-1.5">{index + 1}</td>
                    <td className="border border-black px-3 py-1.5 font-bold uppercase">{std.name}</td>
                    <td className="border border-black px-3 py-1.5 text-center">{std.birthPlace}, {std.birthDate}</td>
                    <td className="border border-black text-center py-1.5 font-mono font-medium">{std.nisn}</td>
                    <td className="border border-black text-center py-1.5 font-bold text-green-600 uppercase">LULUS</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          {graduatedStudents.length > 20 && (
            <div className="p-3 text-[9px] text-gray-400 italic text-center font-sans">
              Menampilkan {20} dari {graduatedStudents.length} siswa yang lulus. Gunakan preview Tab Baru untuk mencetak keseluruhan lampiran dokumen.
            </div>
          )}
        </div>

        {/* Footer Signature */}
        <div className="flex justify-end p-4 mt-8 font-serif">
          <div className="text-center w-72 text-xs relative select-none">
            <p className="mb-8">Kepala Sekolah,</p>

            <div className="relative h-16 mb-2 flex justify-center">
              {school.signatureUrl && (
                <img src={school.signatureUrl} alt="Signature" className="absolute inset-0 h-full w-full object-contain z-10" />
              )}
              {school.stampUrl && (
                <img src={school.stampUrl} alt="Stamp" className="absolute -left-1 opacity-75 mix-blend-multiply z-20 h-full w-28 object-contain" />
              )}
            </div>

            <p className="font-bold border-b border-black w-fit mx-auto mt-4" style={{ borderBottomColor: '#000000' }}>{school.principalName || '-'}</p>
            <p className="text-[10px] mt-0.5">NIP. {school.principalNip || '-'}</p>
          </div>
        </div>
      </div>
    </div>
  );
});
