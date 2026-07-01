import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { useDocument, useCollection } from 'react-firebase-hooks/firestore';
import { db, getUserDoc, getUserCollection, auth } from '../lib/firebase';
import { QRCodeSVG } from 'qrcode.react';
import { Student, SchoolConfig, GraduationConfig, SKDecisionConfig } from '../types';
import { ChevronLeft, Printer, Download, Loader2, ExternalLink, RefreshCw, Plus, Trash2, Eye } from 'lucide-react';
import { cn, safeGeneratePDF } from '../lib/utils';
import { addActivityLog } from '../lib/activity';
import { useRef, useState, forwardRef, useEffect } from 'react';
import { GoogleDriveUploadButton } from '../components/GoogleDriveUploadButton';
import { PDFPreviewModal } from '../components/PDFPreviewModal';

export function PrintSK() {
  const navigate = useNavigate();
  const location = useLocation();
  const isRaw = location.pathname.startsWith('/print/sk-kasek');

  const [schoolDoc, schoolLoading] = useDocument(auth.currentUser ? getUserDoc('settings', 'school') : null);
  const [gradDoc, gradLoading] = useDocument(auth.currentUser ? getUserDoc('settings', 'graduation') : null);
  const [skDecisionDoc, skDecisionLoading] = useDocument(auth.currentUser ? getUserDoc('settings', 'sk_decision') : null);
  const [studentsValue, studentsLoading] = useCollection(auth.currentUser ? getUserCollection('students') : null);

  const [isExporting, setIsExporting] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const templateRef = useRef<HTMLDivElement>(null);

  const school = schoolDoc?.data() as SchoolConfig;
  const graduation = gradDoc?.data() as GraduationConfig;
  const skDecisionConfig = skDecisionDoc?.data() as SKDecisionConfig;
  const students = (studentsValue?.docs.map(doc => ({ id: doc.id, ...doc.data() } as Student)) || []).filter(s => s.isDraft !== true);
  const graduatedStudents = students.filter(s => s.graduated === 'LULUS');

  // Customizable fields
  const [letterNumber, setLetterNumber] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [decisionPlace, setDecisionPlace] = useState('');
  const [decisionDate, setDecisionDate] = useState('');
  const [plenoDate, setPlenoDate] = useState('29 Mei 2026');
  const [classLevel, setClassLevel] = useState('VI');

  // Layout states
  const [fontFamily, setFontFamily] = useState('font-serif');
  const [fontSize, setFontSize] = useState(11);
  const [paperSize, setPaperSize] = useState('A4');

  // Menimbang and Mengingat list
  const [menimbangList, setMenimbangList] = useState<string[]>([]);
  const [mengingatList, setMengingatList] = useState<string[]>([]);

  // Local sync once settings are fetched
  useEffect(() => {
    if (school && graduation) {
      if (!letterNumber) {
        setLetterNumber(skDecisionConfig?.letterNumber || graduation.skNumber || `400.3.11 / 125-${school.npsn || '20201367'}/2026`);
      }
      if (!academicYear) {
        setAcademicYear(skDecisionConfig?.academicYear || graduation.academicYear || '2025/2026');
      }
      if (!decisionPlace) {
        setDecisionPlace(skDecisionConfig?.decisionPlace || school.kabupaten ? (school.kabupaten.toLowerCase().includes('kabupaten') ? school.kabupaten : `Kabupaten ${school.kabupaten}`) : 'Kabupaten Bogor');
      }
      if (!decisionDate) {
        setDecisionDate(skDecisionConfig?.decisionDate || graduation.skDate || '2 Juni 2026');
      }
      if (skDecisionConfig?.plenoDate) {
        setPlenoDate(skDecisionConfig.plenoDate);
      }
      if (skDecisionConfig?.classLevel) {
        setClassLevel(skDecisionConfig.classLevel);
      } else {
        // Determine default class level based on scheme
        const scheme = school.semesterScheme || '9-12';
        if (scheme.includes('12')) {
          setClassLevel('VI'); // Primary default in template
        } else {
          setClassLevel('IX'); // Alternative standard
        }
      }
      if (skDecisionConfig?.layout) {
        setFontFamily(skDecisionConfig.layout.fontFamily || 'font-serif');
        setFontSize(skDecisionConfig.layout.fontSize || 11);
        setPaperSize(skDecisionConfig.layout.paperSize || 'F4');
      }
    }
  }, [school, graduation, skDecisionConfig]);

  // Default paragraphs derived from PDF
  useEffect(() => {
    if (school && academicYear && plenoDate && classLevel) {
      if (menimbangList.length === 0) {
        setMenimbangList(skDecisionConfig?.menimbangList || [
          'bahwa pendidikan merupakan proses pembentukan karakter, peningkatan kompetensi, serta pengembangan potensi peserta didik secara utuh dan berkelanjutan;',
          `bahwa peserta didik kelas ${classLevel} Tahun Ajaran ${academicYear} telah menyelesaikan seluruh program pembelajaran, mengikuti proses evaluasi satuan pendidikan, serta menunjukkan capaian kompetensi, sikap, pengetahuan, dan keterampilan sesuai ketentuan yang berlaku;`,
          `bahwa berdasarkan hasil rapat pleno dewan guru tentang penetapan kelulusan peserta didik yang dilaksanakan pada tanggal ${plenoDate}, seluruh proses penilaian telah dilaksanakan secara objektif, transparan, akuntabel dan berkeadilan;`,
          `bahwa berdasarkan pertimbangan sebagaimana dimaksud pada huruf a, huruf b dan huruf c, perlu menetapkan Surat Keputusan Kepala Sekolah tentang Penetapan Kelulusan Peserta Didik Tahun Ajaran ${academicYear};`
        ]);
      }
      if (mengingatList.length === 0) {
        setMengingatList(skDecisionConfig?.mengingatList || [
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
  }, [school, academicYear, plenoDate, classLevel, skDecisionConfig]);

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
      const urlFont = params.get('font');
      const urlSize = params.get('size');
      const urlPaper = params.get('paper');

      if (num) setLetterNumber(num);
      if (year) setAcademicYear(year);
      if (place) setDecisionPlace(place);
      if (date) setDecisionDate(date);
      if (pleno) setPlenoDate(pleno);
      if (lvl) setClassLevel(lvl);
      if (urlFont) setFontFamily(urlFont);
      if (urlSize) setFontSize(Number(urlSize));
      if (urlPaper) setPaperSize(urlPaper);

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
      lvl: classLevel,
      font: fontFamily,
      size: String(fontSize),
      paper: paperSize
    }).toString();

    window.open(`/print/sk-kasek?${params}`, '_blank');
  };

  const pdfOptions = {
    margin: 0,
    filename: `SK_Kelulusan_Kasek_${academicYear.replace(/\//g, '_')}.pdf`,
    image: { type: 'jpeg' as const, quality: 1.0 },
    html2canvas: { 
      scale: 1.5, // Optimized lower scale to prevent crash with 3-page canvas
      useCORS: true,
      logging: false,
      letterRendering: true,
      scrollX: 0,
      scrollY: 0
    },
    jsPDF: { 
      unit: 'mm', 
      format: (paperSize === 'F4' ? [215, 330] : paperSize === 'Letter' ? 'letter' : 'a4') as string | [number, number], 
      orientation: 'portrait' as const, 
      compress: true 
    },
    pagebreak: { mode: ['css', 'legacy'] }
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

    try {
      await safeGeneratePDF(element, pdfOptions);
    } catch (err) {
      console.error(err);
      alert('Gagal mengekspor PDF, silakan coba lagi.');
    } finally {
      setIsExporting(false);
    }
  };

  if (schoolLoading || gradLoading || studentsLoading || skDecisionLoading) {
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
          fontFamily={fontFamily}
          fontSize={fontSize}
          paperSize={paperSize}
          logoPosition={skDecisionConfig?.layout?.logoPosition}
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
            onClick={() => setIsPreviewOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-white border-2 border-blue-100 px-6 py-3 font-bold text-blue-700 shadow-sm transition-all hover:bg-blue-50 cursor-pointer"
          >
            <Eye className="h-5 w-5" />
            Pratinjau PDF
          </button>
          <button
            onClick={handleDownloadPDF}
            disabled={isExporting}
            className="flex items-center gap-2 rounded-xl bg-white border-2 border-gray-100 px-6 py-3 font-bold text-gray-700 shadow-sm transition-all hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
          >
            {isExporting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Download className="h-5 w-5" />}
            PDF
          </button>
          <GoogleDriveUploadButton
            elementRef={templateRef}
            filename={`SK_Kelulusan_Kasek_${academicYear.replace(/\//g, '_')}.pdf`}
            pdfOptions={pdfOptions}
            studentName="Surat Keputusan Kepala Sekolah"
            nisn=""
            documentType="SK Kepala Sekolah"
          />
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

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 print:block print:w-full print:p-0">
        {/* Editor sidebar */}
        <div className="lg:col-span-1 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-5 h-fit max-h-[85vh] overflow-y-auto print:hidden" data-html2canvas-ignore>
          <h2 className="text-sm font-bold text-gray-950 uppercase tracking-wider border-b pb-2">Pengaturan SK Kepala Sekolah</h2>
          
          {/* Layout & Paper Config (Managed dynamically via global Settings) */}
          <div className="bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl p-4 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400 space-y-2">
            <span className="font-bold text-slate-900 dark:text-slate-100 block text-xs">📐 Tata Letak & Ukuran Kertas</span>
            <p>Ukuran kertas (F4/A4), gaya huruf, ukuran font, margin halaman, dan QR Code sekarang diatur langsung secara terpusat melalui menu pengaturan.</p>
            <Link 
              to="/settings?tab=sk_decision" 
              className="mt-2 inline-flex items-center gap-1 font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 underline"
            >
              Ubah Desain di Pengaturan &rarr;
            </Link>
          </div>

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
        <div className="lg:col-span-3 flex justify-center p-4 rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 overflow-x-auto print:p-0 print:border-none print:shadow-none print:bg-white print:block print:w-full print:overflow-visible">
          <div className="py-2 print:p-0 print:w-full">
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
              fontFamily={fontFamily}
              fontSize={fontSize}
              paperSize={paperSize}
              logoPosition={skDecisionConfig?.layout?.logoPosition}
            />
          </div>
        </div>
      </div>

      <PDFPreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        elementRef={templateRef}
        pdfOptions={pdfOptions}
        title={`Pratinjau PDF SK Kelulusan`}
      />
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
  fontFamily?: string;
  fontSize?: number;
  paperSize?: string;
  logoPosition?: 'left' | 'right' | 'center';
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
  graduatedStudents,
  fontFamily = 'font-serif',
  fontSize = 11,
  paperSize = 'A4',
  logoPosition = 'left'
}, ref) => {
  const sortedGraduatedStudents = [...graduatedStudents].sort((a, b) => 
    (a.name || '').localeCompare(b.name || '', 'id')
  );

  const header = school.headerSettings || {
    fontSizeKab: 14,
    fontSizeDinas: 16,
    fontSizeSchool: 20,
    fontSizeAddress: 12,
    alignment: 'center',
    logoSize: 96
  };

  const fontStyle = fontFamily === 'font-sans' ? 'sans-serif' : fontFamily === 'font-mono' ? 'monospace' : 'serif';
  const getPaperDimensions = (size: string) => {
    switch (size) {
      case 'F4':
        return { width: '215mm', height: '330mm' };
      case 'Letter':
        return { width: '215.9mm', height: '279.4mm' };
      case 'A4':
      default:
        return { width: '210mm', height: '297mm' };
    }
  };
  const dims = getPaperDimensions(paperSize);

  const pageStyle = {
    width: dims.width,
    height: dims.height,
    padding: '15mm 20mm 15mm 20mm',
    fontFamily: fontStyle,
    boxSizing: 'border-box' as const,
    color: '#000000',
    lineHeight: '1.25'
  };

  const lampiranPageStyle = {
    width: dims.width,
    minHeight: dims.height,
    padding: '15mm 20mm 15mm 20mm',
    fontFamily: fontStyle,
    boxSizing: 'border-box' as const,
    color: '#000000',
    lineHeight: '1.25'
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
      <div className={cn(
        "flex border-b-4 border-double border-black pb-2 mb-4 gap-4",
        logoPosition === 'center' ? "flex-col items-center" :
        logoPosition === 'right' ? "flex-row-reverse items-center" : "flex-row items-center",
        header.alignment === 'center' ? "items-center" : "items-start"
      )} style={{ borderColor: '#000000' }}>
        {school.logoUrl && (
          <img
            referrerPolicy="no-referrer"
            src={school.logoUrl}
            alt="Logo"
            style={{ width: `${header.logoSize}px`, height: 'auto' }}
            className="print:block shrink-0 animate-fade-in"
          />
        )}
        <div className={cn(
          "flex-1 mt-1 text-black",
          (logoPosition === 'center' || header.alignment === 'center') ? "text-center" : "text-left"
        )} style={{ fontFamily: fontStyle }}>
          <div style={{ fontSize: `${header.fontSizeKab}px` }} className="font-bold uppercase leading-tight">
            PEMERINTAH {(school.kabupaten || '').toUpperCase()}
          </div>
          <div style={{ fontSize: `${header.fontSizeDinas}px` }} className="font-bold uppercase leading-tight">
            {(school.dinas || '').toUpperCase()}
          </div>
          <div style={{ fontSize: `${header.fontSizeSchool}px` }} className="font-black uppercase leading-tight">
            {(school.schoolName || '').toUpperCase()}
          </div>
          <div style={{ fontSize: `${header.fontSizeSchool - 6}px` }} className="font-bold uppercase leading-tight">
            KECAMATAN {(school.kecamatan || '').toUpperCase()}
          </div>
          <div style={{ fontSize: `${header.fontSizeAddress}px` }} className="italic text-xs leading-snug">
            {school.address} - Kodepos {school.zipCode}
          </div>
          {school.npsn || school.email ? (
            <div className={cn(
              "flex text-[10px] mt-0.5 font-sans gap-4 border-t border-black/10 pt-0.5",
              (logoPosition === 'center' || header.alignment === 'center') ? "justify-center" : "justify-start"
            )}>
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
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          body {
            -webkit-print-color-adjust: exact;
          }
          .page-break {
            page-break-before: always;
          }
          thead {
            display: table-header-group !important;
          }
          tr {
            break-inside: avoid !important;
          }
        }
        @page {
          size: ${paperSize === 'F4' ? '215mm 330mm' : paperSize === 'Letter' ? 'letter portrait' : 'A4 portrait'};
          margin: 0;
        }
      `}} />
      <div
        className="bg-white shadow-2xl border print:shadow-none print:border-none print:m-0 overflow-hidden break-inside-avoid relative"
        style={pageStyle}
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
            TAHUN PELAJARAN {academicYear}
          </div>
          <div className="mt-4 font-bold text-xs uppercase leading-relaxed">
            DENGAN RAHMAT TUHAN YANG MAHA ESA<br />
            KEPALA SEKOLAH, {school.schoolName.toUpperCase()}
          </div>
        </div>

        {/* Table of Contents: Menimbang & Mengingat */}
        <div className="space-y-2.5 leading-normal text-justify" style={{ fontSize: `${fontSize}px` }}>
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
          ...pageStyle,
          padding: '20mm 20mm 15mm 20mm'
        }}
      >
        <div className="text-center mb-6 font-bold tracking-widest text-xs uppercase">
          M E M U T U S K A N
        </div>

        {/* Decision details */}
        <div className="leading-relaxed space-y-4 text-justify select-none" style={{ fontSize: `${fontSize}px` }}>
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
        <div className="flex justify-end p-4 mt-6">
          <div className="text-center w-72 relative select-none" style={{ fontSize: `${fontSize}px` }}>
            <table className="w-full text-justify mb-3" style={{ fontSize: `${fontSize}px` }}>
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
            
            <p className="text-center font-bold mb-14">Kepala Sekolah,</p>

            <div className="relative mb-2 flex justify-center" style={{ height: `${school.signatureSpace ?? 80}px` }}>
              {school.signatureUrl && (
                <img src={school.signatureUrl} alt="Signature" className="absolute inset-0 h-full w-full object-contain z-10" />
              )}
              {school.stampUrl && (
                <img src={school.stampUrl} alt="Stamp" className="absolute -left-1 opacity-75 mix-blend-multiply z-20 h-full w-28 object-contain" />
              )}
            </div>

            <div className="w-fit mx-auto mt-6">
              <p className="font-bold underline">{school.principalName || '-'}</p>
            </div>
            <p className="text-[10px] mt-1">NIP. {school.principalNip || '-'}</p>
          </div>
        </div>
      </div>

      {/* -------------------- PAGE 3 (LAMPIRAN I) & SUBSEQUENT PAGES -------------------- */}
      {(() => {
        const getAppendixPages = (students: Student[]) => {
          const pages: Student[][] = [];
          const remaining = [...students];
          
          if (remaining.length === 0) {
            pages.push([]);
            return pages;
          }
          
          // If everything fits on a single page with signature
          if (remaining.length <= 16) {
            pages.push(remaining.splice(0, remaining.length));
            return pages;
          }
          
          // Page 1 of appendix: fits up to 22 students (no signature is on Page 1)
          pages.push(remaining.splice(0, 22));
          
          while (remaining.length > 0) {
            // If what's left fits on the last page WITH signature
            if (remaining.length <= 22) {
              pages.push(remaining.splice(0, remaining.length));
              break;
            } else {
              // Otherwise, fill a page without signature (up to 28 students)
              if (remaining.length - 28 < 4) {
                const take = Math.min(24, Math.ceil(remaining.length / 2));
                pages.push(remaining.splice(0, take));
              } else {
                pages.push(remaining.splice(0, 28));
              }
            }
          }
          return pages;
        };

        const appendixPages = getAppendixPages(sortedGraduatedStudents);

        return appendixPages.map((pageStudents, pageIdx) => {
          const isFirstAppendixPage = pageIdx === 0;
          const isLastAppendixPage = pageIdx === appendixPages.length - 1;
          const previousStudentsCount = appendixPages.slice(0, pageIdx).reduce((acc, curr) => acc + curr.length, 0);

          return (
            <div
              key={pageIdx}
              className="bg-white shadow-2xl border print:shadow-none print:border-none print:m-0 relative page-break overflow-hidden"
              style={{
                ...pageStyle,
                padding: '15mm 20mm 15mm 20mm'
              }}
            >
              {isFirstAppendixPage && (
                <div className="mb-6 select-none leading-relaxed border-b pb-3 flex justify-start">
                  <table className="text-left font-serif w-full" style={{ fontSize: `${fontSize - 1.5}px` }}>
                    <tbody>
                      <tr>
                        <td className="align-top pr-2 w-20">Lampiran</td>
                        <td className="align-top pr-2">:</td>
                        <td className="align-top font-bold">Surat Keputusan Penetapan Kelulusan Peserta Didik Tahun Ajaran {academicYear}</td>
                      </tr>
                      <tr>
                        <td className="align-top pr-2">Nomor</td>
                        <td className="align-top pr-2">:</td>
                        <td className="align-top font-bold">{letterNumber || '………………..,…………….'}</td>
                      </tr>
                      <tr>
                        <td className="align-top pr-2">Tanggal</td>
                        <td className="align-top pr-2">:</td>
                        <td className="align-top font-bold">{decisionDate}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              <div className="text-center mb-6">
                <h2 className="text-sm font-bold uppercase tracking-wider">
                  DAFTAR LULUSAN PESERTA DIDIK {isFirstAppendixPage ? '' : '(LANJUTAN)'}
                </h2>
              </div>

              {/* Student Table */}
              <div className="overflow-hidden border border-black rounded-sm mb-4 print:overflow-visible print:border-none">
                <table className="w-full border-collapse border border-black" style={{ fontSize: `${fontSize - 1}px` }}>
                  <thead className="bg-gray-50/10" style={{ display: 'table-header-group' }}>
                    <tr className="bg-gray-50/10">
                      <th className="border border-black py-2 px-1 text-center w-10 font-bold uppercase">NO</th>
                      <th className="border border-black py-2 px-2 text-center font-bold uppercase w-32">NISN</th>
                      <th className="border border-black py-2 px-2 text-center font-bold uppercase w-32">NIPD</th>
                      <th className="border border-black py-2 px-3 text-left font-bold uppercase">NAMA PESERTA DIDIK</th>
                      <th className="border border-black py-2 px-1 text-center w-12 font-bold uppercase">L/P</th>
                      <th className="border border-black py-2 px-2 text-center font-bold uppercase w-48 font-serif leading-tight">
                        KETERANGAN VERVAL *
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageStudents.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-24 text-center text-gray-400 font-semibold italic">
                          Belum ada siswa yang dinyatakan LULUS dalam sistem.
                        </td>
                      </tr>
                    ) : (
                      pageStudents.map((std, index) => {
                        const globalIndex = previousStudentsCount + index;
                        const getVervalValue = (val: string | undefined) => {
                          if (!val) return 'VALiD';
                          if (val.toUpperCase() === 'VALID') return 'VALiD';
                          return val;
                        };
                        return (
                          <tr key={std.id || globalIndex} className="align-middle">
                            <td className="border border-black text-center py-1.5">{globalIndex + 1}</td>
                            <td className="border border-black text-center py-1.5 font-mono">{std.nisn}</td>
                            <td className="border border-black text-center py-1.5 font-mono">{std.nipd || '-'}</td>
                            <td className="border border-black px-3 py-1.5 font-bold uppercase text-[11px] truncate" style={{ maxWidth: '280px' }}>{std.name}</td>
                            <td className="border border-black text-center py-1.5 font-medium">{std.gender || 'L'}</td>
                            <td className="border border-black text-center py-1.5 font-bold uppercase tracking-wide text-[10px]">{getVervalValue(std.verval)}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {isLastAppendixPage && (
                <>
                  {/* Footnote matching screenshot */}
                  <div className="text-[11px] italic text-gray-700 dark:text-gray-300 mb-6 font-serif select-none">
                    *) diisi VALID atau RESIDU, sesuai data DNS pada Manajemen Ijazah
                  </div>

                  {/* Footer Signature */}
                  <div className="flex justify-end p-4 mt-4">
                    <div className="text-center w-72 relative select-none" style={{ fontSize: `${fontSize}px` }}>
                      <p className="mb-14">Kepala Sekolah,</p>

                      <div className="relative mb-2 flex justify-center" style={{ height: `${school.signatureSpace ?? 64}px` }}>
                        {school.signatureUrl && (
                          <img src={school.signatureUrl} alt="Signature" className="absolute inset-0 h-full w-full object-contain z-10" />
                        )}
                        {school.stampUrl && (
                          <img src={school.stampUrl} alt="Stamp" className="absolute -left-1 opacity-75 mix-blend-multiply z-20 h-full w-28 object-contain" />
                        )}
                      </div>

                      <div className="w-fit mx-auto mt-4">
                        <p className="font-bold underline">{school.principalName || '-'}</p>
                      </div>
                      <p className="text-[10px] mt-1">NIP. {school.principalNip || '-'}</p>
                    </div>
                  </div>
                </>
              )}
            </div>
          );
        });
      })()}
    </div>
  );
});
