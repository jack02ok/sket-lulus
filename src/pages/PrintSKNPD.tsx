import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { useDocument } from 'react-firebase-hooks/firestore';
import { db, getUserDoc, auth } from '../lib/firebase';
import { QRCodeSVG } from 'qrcode.react';
import { Student, SchoolConfig, SKNPDConfig } from '../types';
import { ChevronLeft, Printer, Download, Loader2, ExternalLink, RefreshCw, Eye } from 'lucide-react';
import { cn, safeGeneratePDF, getActiveSubjects } from '../lib/utils';
import { addActivityLog } from '../lib/activity';
import { useRef, useState, forwardRef, useEffect } from 'react';
import { GoogleDriveUploadButton } from '../components/GoogleDriveUploadButton';
import { PDFPreviewModal } from '../components/PDFPreviewModal';
import { useKeyboardShortcut } from '../hooks/useKeyboardShortcut';

export function PrintSKNPD() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const isRaw = location.pathname.startsWith('/print/sknpd/');

  const [studentDoc, studentLoading] = useDocument(id && auth.currentUser ? getUserDoc('students', id) : null);
  const [schoolDoc, schoolLoading] = useDocument(auth.currentUser ? getUserDoc('settings', 'school') : null);
  const [sknpdDoc, sknpdLoading] = useDocument(auth.currentUser ? getUserDoc('settings', 'sknpd') : null);

  const [isExporting, setIsExporting] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const templateRef = useRef<HTMLDivElement>(null);

  // States for user-controlled letter parameters
  const [letterNumber, setLetterNumber] = useState('');
  const [parentName, setParentName] = useState('');
  const [letterDate, setLetterDate] = useState('');
  const [placeName, setPlaceName] = useState('');

  // Layout states
  const [fontFamily, setFontFamily] = useState('font-serif');
  const [fontSize, setFontSize] = useState(11);
  const [paperSize, setPaperSize] = useState('A4');

  const student = studentDoc?.data() as Student;
  const school = schoolDoc?.data() as SchoolConfig;
  const sknpdConfig = sknpdDoc?.data() as SKNPDConfig;

  // Set default letter date & place once data loaded
  useEffect(() => {
    if (school) {
      if (!placeName) {
        setPlaceName(sknpdConfig?.placeName || (school.kabupaten ? (school.kabupaten.toLowerCase().includes('kabupaten') ? school.kabupaten : `Kabupaten ${school.kabupaten}`) : 'Kabupaten Bogor'));
      }
      if (!letterDate) {
        if (sknpdConfig?.letterDate) {
          setLetterDate(sknpdConfig.letterDate);
        } else {
          const d = new Date();
          const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
          setLetterDate(`${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`);
        }
      }
      if (!letterNumber) {
        setLetterNumber(sknpdConfig?.letterNumber || `400.3.11 / 130-${school.npsn || '20201367'}/2026`);
      }
      if (sknpdConfig?.layout) {
        setFontFamily(sknpdConfig.layout.fontFamily || 'font-serif');
        setFontSize(sknpdConfig.layout.fontSize || 11);
        setPaperSize(sknpdConfig.layout.paperSize || 'A4');
      }
    }
  }, [school, sknpdConfig]);

  useEffect(() => {
    if (student) {
      if (!parentName) setParentName(student.parentName || '');
    }
  }, [student]);

  useEffect(() => {
    if (isRaw && !studentLoading && student && school) {
      const timer = setTimeout(() => {
        window.print();
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [isRaw, studentLoading, student, school]);

  const handlePrint = () => {
    if (student) {
      addActivityLog(
        'PRINT_SKNPD',
        'print',
        `Mencetak SKNPD Siswa: ${student.name}`,
        `NISN: ${student.nisn || '-'}`
      );
    }
    window.print();
  };

  const handleOpenNewTab = () => {
    const queryParams = new URLSearchParams({
      letterNumber,
      parentName,
      letterDate,
      placeName,
      font: fontFamily,
      size: String(fontSize),
      paper: paperSize
    }).toString();
    window.open(`/print/sknpd/${id}?${queryParams}`, '_blank');
  };

  const pdfOptions = {
    margin: 0,
    filename: student ? `SKNPD_${student.name.replace(/\s+/g, '_')}.pdf` : 'SKNPD.pdf',
    image: { type: 'jpeg' as const, quality: 1.0 },
    html2canvas: { 
      scale: 2,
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
    }
  };

  const handleDownloadPDF = async () => {
    if (!templateRef.current || !student) return;

    setIsExporting(true);
    addActivityLog(
      'PRINT_SKNPD',
      'print',
      `Mengunduh PDF SKNPD Siswa: ${student.name}`,
      `NISN: ${student.nisn || '-'}`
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

  useKeyboardShortcut(['ctrl', 'p'], (e) => {
    e.preventDefault();
    handlePrint();
  });

  useKeyboardShortcut(['ctrl', 's'], (e) => {
    e.preventDefault();
    handleDownloadPDF();
  }, isExporting);

  // Handle parameters from URL query when opened in a new tab (raw print)
  useEffect(() => {
    if (isRaw) {
      const params = new URLSearchParams(window.location.search);
      const urlNum = params.get('letterNumber');
      const urlP = params.get('parentName');
      const urlDate = params.get('letterDate');
      const urlPlace = params.get('placeName');
      const urlFont = params.get('font');
      const urlSize = params.get('size');
      const urlPaper = params.get('paper');

      if (urlNum) setLetterNumber(urlNum);
      if (urlP) setParentName(urlP);
      if (urlDate) setLetterDate(urlDate);
      if (urlPlace) setPlaceName(urlPlace);
      if (urlFont) setFontFamily(urlFont);
      if (urlSize) setFontSize(Number(urlSize));
      if (urlPaper) setPaperSize(urlPaper);
    }
  }, [isRaw]);

  if (studentLoading || schoolLoading || sknpdLoading) {
    return (
      <div className="flex h-64 items-center justify-center text-gray-400">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!student || !school) {
    return <div className="p-8 text-center bg-white rounded-2xl border">Data tidak ditemukan. Silakan cek Pengaturan.</div>;
  }

  if (isRaw) {
    return (
      <div className="flex justify-center bg-gray-55 min-h-screen p-8 print:p-0">
        <SKNPDTemplate
          ref={templateRef}
          student={student}
          school={school}
          letterNumber={letterNumber}
          parentName={parentName}
          letterDate={letterDate}
          placeName={placeName}
          fontFamily={fontFamily}
          fontSize={fontSize}
          paperSize={paperSize}
          logoPosition={sknpdConfig?.layout?.logoPosition}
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
            className="group flex items-center gap-2 text-sm font-bold text-gray-500 transition-colors hover:text-pink-600"
          >
            <ChevronLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            Kembali
          </button>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-gray-900 uppercase">
            Print <span className="text-pink-600">Surat Keterangan Nilai Peserta Didik (SKNPD)</span>
          </h1>
          <p className="text-gray-500 font-medium">{student.name} • {student.nisn}</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsPreviewOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-white border-2 border-pink-100 px-6 py-3 font-bold text-pink-700 shadow-sm transition-all hover:bg-pink-50 cursor-pointer"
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
            filename={`SKNPD_${student.name.replace(/\s+/g, '_')}.pdf`}
            pdfOptions={pdfOptions}
            studentName={student.name}
            nisn={student.nisn}
            documentType="SKNPD"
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
            className="flex items-center gap-2 rounded-xl bg-pink-600 px-8 py-3 font-bold text-white shadow-lg shadow-pink-200 transition-all hover:bg-pink-700 hover:shadow-pink-300 active:scale-95 cursor-pointer"
          >
            <Printer className="h-5 w-5" />
            Cetak Sekarang
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 print:block print:w-full print:p-0">
        {/* Editor controls on the left */}
        <div className="lg:col-span-1 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-5 h-fit print:hidden" data-html2canvas-ignore>
          <h2 className="text-sm font-bold text-gray-950 uppercase tracking-wider border-b pb-2">Pengaturan Redaksi SKNPD</h2>

          <div className="bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl p-4 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400 space-y-2">
            <span className="font-bold text-slate-900 dark:text-slate-100 block text-xs">📐 Desain & Tata Letak</span>
            <p>Konfigurasi desain diwarisi secara otomatis untuk kecocokan ideal. Anda dapat mengatur nomor surat dan detail penerbitan di bawah ini.</p>
          </div>
          
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Nomor Surat</label>
            <input
              type="text"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold focus:border-pink-500 focus:ring-1 focus:ring-pink-500 outline-none"
              value={letterNumber}
              onChange={e => setLetterNumber(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Tempat Penerbitan</label>
            <input
              type="text"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold focus:border-pink-500 focus:ring-1 focus:ring-pink-500 outline-none"
              value={placeName}
              onChange={e => setPlaceName(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Tanggal Cetak Surat</label>
            <input
              type="text"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold focus:border-pink-500 focus:ring-1 focus:ring-pink-500 outline-none"
              value={letterDate}
              onChange={e => setLetterDate(e.target.value)}
            />
          </div>

          <button
            onClick={() => {
              setLetterNumber(sknpdConfig?.letterNumber || `400.3.11 / 130-${school.npsn || '20201367'}/2026`);
              setPlaceName(sknpdConfig?.placeName || (school.kabupaten ? (school.kabupaten.toLowerCase().includes('kabupaten') ? school.kabupaten : `Kabupaten ${school.kabupaten}`) : 'Kabupaten Bogor'));
              const d = new Date();
              const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
              setLetterDate(`${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`);
            }}
            className="flex items-center justify-center gap-2 w-full rounded-xl bg-gray-50 border border-gray-200 py-2.5 text-xs font-bold text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-all cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reset ke Default
          </button>
        </div>

        {/* Template Preview */}
        <div className="lg:col-span-3 flex justify-center p-4 rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 overflow-x-auto print:p-0 print:border-none print:shadow-none print:bg-white print:block print:w-full print:overflow-visible">
          <div className="py-2 print:p-0 print:w-full">
            <SKNPDTemplate
              ref={templateRef}
              student={student}
              school={school}
              letterNumber={letterNumber}
              parentName={parentName}
              letterDate={letterDate}
              placeName={placeName}
              fontFamily={fontFamily}
              fontSize={fontSize}
              paperSize={paperSize}
              logoPosition={sknpdConfig?.layout?.logoPosition}
            />
          </div>
        </div>
      </div>

      <PDFPreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        elementRef={templateRef}
        pdfOptions={pdfOptions}
        title={`Pratinjau PDF SKNPD - ${student?.name || ''}`}
      />
    </div>
  );
}

interface SKNPDTemplateProps {
  student: Student;
  school: SchoolConfig;
  letterNumber: string;
  parentName: string;
  letterDate: string;
  placeName: string;
  userId?: string;
  fontFamily?: string;
  fontSize?: number;
  paperSize?: string;
  logoPosition?: 'left' | 'right' | 'center';
}

export const SKNPDTemplate = forwardRef<HTMLDivElement, SKNPDTemplateProps>(({
  student,
  school,
  letterNumber,
  parentName,
  letterDate,
  placeName,
  userId,
  fontFamily = 'font-serif',
  fontSize = 11,
  paperSize = 'A4',
  logoPosition = 'left'
}, ref) => {
  const ownerUid = userId || auth.currentUser?.uid || 'verify';
  const studentId = student.id || 'placeholder';
  const verificationUrl = `${window.location.origin}/verify/${ownerUid}/${studentId}`;
  const qrValue = `NISN: ${student.nisn || ''}\nVerifikasi SKNPD: ${verificationUrl}`;

  const header = school.headerSettings || {
    fontSizeKab: 14,
    fontSizeDinas: 16,
    fontSizeSchool: 20,
    fontSizeAddress: 12,
    alignment: 'center',
    logoSize: 96
  };

  // Surat Keterangan Nilai Peserta Didik uses exactly Semesters 7 to 11
  const semesters = [7, 8, 9, 10, 11];
  const totalSemesters = semesters.length;
  const semesterText = "Semester 7, 8, 9, 10, dan 11";

  const activeSubjects = getActiveSubjects(school);

  // Calculate grades per subject
  const gradesData = activeSubjects.map(sub => {
    const key = sub.key;
    const sGrade = (student.grades as any)?.[key];
    const semValues = semesters.map(semNum => {
      const val = sGrade?.rapor?.[`s${semNum}`];
      return typeof val === 'number' ? val : 0;
    });

    const sum = semValues.reduce((a, b) => a + b, 0);
    const avg = semValues.length > 0 ? sum / semValues.length : 0;

    return {
      key,
      label: sub.label,
      semValues,
      sum,
      avg
    };
  });

  // Calculate Column Totals (Bottom Rows)
  const colSums = semesters.map((_, colIdx) => {
    return gradesData.reduce((tot, s) => tot + s.semValues[colIdx], 0);
  });
  const grandSumTotal = gradesData.reduce((tot, s) => tot + s.sum, 0);
  const grandAvgSum = gradesData.reduce((tot, s) => tot + s.avg, 0);

  // Calculate Averages for Bottom Rows
  const colAverages = colSums.map(sum => gradesData.length > 0 ? sum / gradesData.length : 0);
  const grandAverageSumOfAverages = gradesData.length > 0 ? grandAvgSum / gradesData.length : 0;

  const formatWithComma = (num: number) => {
    return num.toFixed(2).replace('.', ',');
  };

  const fontStyle = fontFamily === 'font-sans' ? 'sans-serif' : fontFamily === 'font-mono' ? 'monospace' : 'serif';
  const getPaperDimensions = (size: string) => {
    switch (size) {
      case 'F4':
        return { width: '215mm', height: '328mm' };
      case 'Letter':
        return { width: '215.9mm', height: '277.4mm' };
      case 'A4':
      default:
        return { width: '210mm', height: '295mm' };
    }
  };
  const dims = getPaperDimensions(paperSize);

  const pageStyle = {
    width: dims.width,
    height: dims.height,
    padding: '10mm 15mm 10mm 15mm', // Slightly more compact padding to prevent page overflow
    fontFamily: fontStyle,
    boxSizing: 'border-box' as const,
    color: '#000000',
    lineHeight: '1.2'
  };

  return (
    <div
      ref={ref}
      className="bg-white shadow-2xl border print:shadow-none print:border-none print:m-0 overflow-hidden break-inside-avoid relative pointer-events-none select-none text-black"
      style={pageStyle}
    >
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          body {
            -webkit-print-color-adjust: exact;
          }
        }
        @page {
          size: ${paperSize === 'F4' ? '215mm 330mm' : paperSize === 'Letter' ? 'letter portrait' : 'A4 portrait'};
          margin: 0;
        }
      `}} />

      {/* School Header with borderline */}
      {school.useFullHeaderImage && school.fullHeaderUrl ? (
        <div className="mb-2 pb-0.5 border-b-4 border-double border-black" style={{ borderColor: '#000000' }}>
          <img
            referrerPolicy="no-referrer"
            src={school.fullHeaderUrl}
            alt="Kop Surat"
            className="w-full h-auto object-contain"
            style={{ maxHeight: '1.3in' }}
          />
        </div>
      ) : (
        <div className={cn(
          "flex pb-0.5 mb-2 border-b-4 border-double border-black gap-4",
          logoPosition === 'center' ? "flex-col items-center" :
          logoPosition === 'right' ? "flex-row-reverse items-center" : "flex-row items-center",
          header.alignment === 'center' ? "items-center" : "items-start"
        )} style={{ borderColor: '#000000' }}>
          {school.logoUrl && (
            <img
              referrerPolicy="no-referrer"
              src={school.logoUrl}
              alt="Logo"
              style={{ width: `${header.logoSize - 8}px`, height: 'auto' }}
              className="print:block shrink-0"
            />
          )}
          <div className={cn(
            "flex-1 mt-0.5",
            (logoPosition === 'center' || header.alignment === 'center') ? "text-center" : "text-left"
          )} style={{ fontFamily: fontStyle }}>
            <div style={{ fontSize: `${header.fontSizeKab - 1}px` }} className="font-bold uppercase leading-tight">
              PEMERINTAH {(school.kabupaten || '').toUpperCase()}
            </div>
            <div style={{ fontSize: `${header.fontSizeDinas - 1}px` }} className="font-bold uppercase leading-tight">
              {(school.dinas || '').toUpperCase()}
            </div>
            <div style={{ fontSize: `${header.fontSizeSchool - 2}px` }} className="font-black uppercase leading-tight">
              {(school.schoolName || '').toUpperCase()}
            </div>
            <div style={{ fontSize: `${header.fontSizeSchool - 6}px` }} className="font-bold uppercase leading-tight">
              KECAMATAN {(school.kecamatan || '').toUpperCase()}
            </div>
            <div style={{ fontSize: `${header.fontSizeAddress - 1}px` }} className="italic text-[11px] leading-snug">
              {school.address} - Kodepos {school.zipCode}
            </div>
            {school.npsn || school.email ? (
              <div className={cn(
                "flex text-[9px] mt-0.5 font-sans gap-4 border-t border-black/10 pt-0.5",
                (logoPosition === 'center' || header.alignment === 'center') ? "justify-center" : "justify-start"
              )} style={{ borderTopColor: 'rgba(0,0,0,0.1)' }}>
                {school?.nss && <span>NSS : {school.nss}</span>}
                <span>NPSN : {school.npsn}</span>
                <span>Pos-el : {school.email}</span>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Title */}
      <div className="text-center mb-2">
        <h2 className="font-bold uppercase underline decoration-1.5 underline-offset-4 tracking-wide" style={{ fontSize: `${fontSize + 1}px` }}>SURAT KETERANGAN NILAI PESERTA DIDIK</h2>
        <p className="font-medium" style={{ fontSize: `${fontSize}px` }}>Nomor : {letterNumber || '-'}</p>
      </div>

      {/* Opening statement */}
      <div className="mb-1.5 leading-relaxed text-justify" style={{ fontSize: `${fontSize}px` }}>
        Yang bertanda tangan di bawah ini, Kepala {school.schoolName} Kecamatan {school.kecamatan} {school.kabupaten} Provinsi Jawa Barat, menerangkan bahwa :
      </div>

      {/* Meta profile */}
      <div className="pl-6 mb-2" style={{ fontSize: `${fontSize}px` }}>
        <table className="w-full">
          <tbody>
            <tr className="align-top">
              <td className="w-56 py-[1px]">Nama</td>
              <td className="w-4 py-[1px]">:</td>
              <td className="py-[1px] font-bold uppercase">{student.name}</td>
            </tr>
            <tr className="align-top">
              <td className="py-[1px]">Tempat, Tanggal Lahir</td>
              <td className="py-[1px]">:</td>
              <td className="py-[1px]">{student.birthPlace}, {student.birthDate}</td>
            </tr>
            <tr className="align-top">
              <td className="py-[1px]">Nama Orang tua / wali</td>
              <td className="py-[1px]">:</td>
              <td className="py-[1px]">{student.parentName || parentName || '-'}</td>
            </tr>
            <tr className="align-top">
              <td className="py-[1px]">Nomor Induk Siswa (NIS)</td>
              <td className="py-[1px]">:</td>
              <td className="py-[1px]">{student.nipd || '-'}</td>
            </tr>
            <tr className="align-top">
              <td className="py-[1px]">Nomor Induk Siswa Nasional (NISN)</td>
              <td className="py-[1px]">:</td>
              <td className="py-[1px] font-mono">{student.nisn}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Mid statement */}
      <div className="mb-1.5 font-semibold" style={{ fontSize: `${fontSize}px` }}>
        Menerangkan bahwa hasil nilai rapor {semesterText} dan nilai Tes Kemampuan Akademik (TKA) sebagai berikut:
      </div>

      {/* Rapor grade table */}
      <table className="w-full border-collapse border border-black mb-1.5" style={{ fontSize: `${fontSize - 1.5}px` }}>
        <thead>
          <tr className="bg-gray-50/10">
            <th rowSpan={2} className="border border-black px-1.5 py-[1px] text-center w-8">No</th>
            <th rowSpan={2} className="border border-black px-3 py-[1px] text-center font-bold">Mata Pelajaran</th>
            <th colSpan={totalSemesters} className="border border-black px-2 py-[1px] text-center font-bold">Nilai Rapor</th>
            <th rowSpan={2} className="border border-black px-2 py-[1px] text-center w-20 font-bold">Jumlah</th>
            <th rowSpan={2} className="border border-black px-2 py-[1px] text-center w-20 font-bold">Rata-rata</th>
          </tr>
          <tr className="bg-gray-50/10">
            {semesters.map(num => (
              <th key={num} className="border border-black py-[1px] px-1 text-center w-12 font-bold">{num}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {gradesData.map((row, idx) => (
            <tr key={row.key} className="align-middle">
              <td className="border border-black text-center py-1">{idx + 1}</td>
              <td className="border border-black px-2 py-1 font-medium">{row.label}</td>
              {row.semValues.map((val, cellIdx) => (
                <td key={cellIdx} className="border border-black text-center py-1 font-mono">{formatWithComma(val)}</td>
              ))}
              <td className="border border-black text-center font-bold py-1 font-mono">{formatWithComma(row.sum)}</td>
              <td className="border border-black text-center font-bold py-1 font-mono">{formatWithComma(row.avg)}</td>
            </tr>
          ))}

          {/* Bottom Total Rows */}
          <tr className="font-bold">
            <td colSpan={2} className="border border-black text-center py-1 uppercase tracking-wider">Total</td>
            {colSums.map((sumVal, cellIdx) => (
              <td key={cellIdx} className="border border-black text-center py-1 font-mono">{formatWithComma(sumVal)}</td>
            ))}
            <td className="border border-black text-center font-mono py-1">{grandSumTotal > 0 ? formatWithComma(grandSumTotal) : '0'}</td>
            <td className="border border-black text-center font-mono py-1">{grandAvgSum > 0 ? formatWithComma(grandAvgSum) : '0,00'}</td>
          </tr>
          <tr className="font-bold">
            <td colSpan={2} className="border border-black text-center py-1 uppercase tracking-wider">Total Rata-rata</td>
            {colAverages.map((avgVal, cellIdx) => (
              <td key={cellIdx} className="border border-black text-center py-1 font-mono">{formatWithComma(avgVal)}</td>
            ))}
            <td className="border border-black text-center font-mono py-1">{grandSumTotal > 0 ? formatWithComma(grandSumTotal / semesters.length) : '0'}</td>
            <td className="border border-black text-center font-mono py-1">{grandAverageSumOfAverages > 0 ? formatWithComma(grandAverageSumOfAverages) : '0,00'}</td>
          </tr>
        </tbody>
      </table>

      {/* TKA Scores Table */}
      <div className="mb-2">
        <p className="font-bold mb-0.5" style={{ fontSize: `${fontSize}px` }}>Nilai Tes Kemampuan Akademik (TKA):</p>
        <table className="w-80 border-collapse border border-black" style={{ fontSize: `${fontSize - 1}px` }}>
          <thead>
            <tr className="bg-gray-55/10">
              <th className="border border-black px-2 py-[1px] text-center w-12 font-bold">No</th>
              <th className="border border-black px-3 py-[1px] text-left font-bold">Bidang Tes / Kemampuan</th>
              <th className="border border-black px-2 py-[1px] text-center w-24 font-bold">Skor Nilai</th>
            </tr>
          </thead>
          <tbody>
            <tr className="align-middle">
              <td className="border border-black text-center py-1">1</td>
              <td className="border border-black px-3 py-1 font-semibold">TKA Literasi</td>
              <td className="border border-black text-center font-mono font-bold py-1 text-pink-600">{formatWithComma(student.tkaLiterasi ?? 0)}</td>
            </tr>
            <tr className="align-middle">
              <td className="border border-black text-center py-1">2</td>
              <td className="border border-black px-3 py-1 font-semibold">TKA Numerasi</td>
              <td className="border border-black text-center font-mono font-bold py-1 text-pink-600">{formatWithComma(student.tkaNumerasi ?? 0)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Closing Statement */}
      <div className="mb-2.5 leading-relaxed text-justify" style={{ fontSize: `${fontSize}px` }}>
        Demikian Surat Keterangan ini dibuat dengan sebenarnya agar dapat dipergunakan sebagaimana mestinya.
      </div>

      {/* Signature & QR code */}
      <div className="flex justify-between items-end mt-2 px-4">
        {/* QR Code Verification */}
        <div className="flex flex-col items-center text-center gap-1" style={{ minWidth: '90px' }}>
          <QRCodeSVG
            value={qrValue}
            size={56}
            level="M"
          />
          <span className="text-[7.5px] text-gray-400 font-sans leading-tight">
            Verifikasi SKNPD<br />NISN: {student.nisn}
          </span>
        </div>

        {/* Signature */}
        <div className="text-center w-72 relative select-none" style={{ fontSize: `${fontSize}px` }}>
          <p>{placeName || 'Kabupaten Bogor'}, {letterDate}</p>
          <p className="mb-1">Kepala Sekolah,</p>

          <div className="relative mb-1 flex justify-center" style={{ height: `${school.signatureSpace ?? 70}px` }}>
            {school.signatureUrl && (
              <img src={school.signatureUrl} alt="Signature" className="absolute inset-0 h-full w-full object-contain z-10" />
            )}
            {school.stampUrl && (
              <img src={school.stampUrl} alt="Stamp" className="absolute -left-4 inset-y-0 h-full w-24 object-contain opacity-75 mix-blend-multiply z-20 animate-fade-in" />
            )}
          </div>

          <div className="w-fit mx-auto mt-4">
            <p className="font-bold underline">{school.principalName || '-'}</p>
          </div>
          <p className="text-xs mt-0.5">NIP. {school.principalNip || '-'}</p>
        </div>
      </div>
    </div>
  );
});
