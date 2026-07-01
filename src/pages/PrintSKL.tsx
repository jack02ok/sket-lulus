import { useParams, Link, useLocation, useNavigate } from 'react-router-dom';
import { useDocument } from 'react-firebase-hooks/firestore';
import { doc } from 'firebase/firestore';
import { db, getUserDoc, auth } from '../lib/firebase';
import { QRCodeSVG } from 'qrcode.react';
import { Student, SchoolConfig, GraduationConfig, SKDecisionConfig } from '../types';
import { ChevronLeft, Printer, Download, Edit, ExternalLink, FileJson, Loader2, Mail, Eye } from 'lucide-react';
import { calculateAverage, formatGrade, calculateSubjectFinal, cn, safeGeneratePDF, getActiveSubjects } from '../lib/utils';
import { addActivityLog } from '../lib/activity';
import { useRef, useEffect, useState } from 'react';

import { StudentModal } from '../components/StudentModal';
import { GoogleDriveUploadButton } from '../components/GoogleDriveUploadButton';
import { PDFPreviewModal } from '../components/PDFPreviewModal';
import { useKeyboardShortcut } from '../hooks/useKeyboardShortcut';

export function PrintSKL() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const isRaw = location.pathname.startsWith('/print/skl/');
  
  const [studentDoc, studentLoading] = useDocument(id ? getUserDoc('students', id) : null);
  const [schoolDoc] = useDocument(getUserDoc('settings', 'school'));
  const [gradDoc] = useDocument(getUserDoc('settings', 'graduation'));
  
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const templateRef = useRef<HTMLDivElement>(null);

  const student = studentDoc?.data() as Student;
  const school = schoolDoc?.data() as SchoolConfig;
  const grad = gradDoc?.data() as GraduationConfig;

  useEffect(() => {
    if (isRaw && !studentLoading && student && school && grad) {
      // Small delay to ensure styles and images are loaded
      const timer = setTimeout(() => {
        window.print();
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [isRaw, studentLoading, student, school, grad]);

  if (student) {
    student.id = id;
  }

  const handlePrint = () => {
    if (student) {
      addActivityLog(
        'PRINT_SKL',
        'print',
        `Mencetak SKL Siswa: ${student.name}`,
        `NISN: ${student.nisn || '-'}`
      );
    }
    window.print();
  };

  const handleOpenNewTab = () => {
    window.open(`/print/skl/${id}`, '_blank');
  };

  const layout = grad?.layout || { paperSize: 'A4', orientation: 'portrait' };
  const pdfOptions = {
    margin: 0,
    filename: student ? `SKL_${student.name.replace(/\s+/g, '_')}.pdf` : 'SKL.pdf',
    image: { type: 'jpeg' as const, quality: 1.0 },
    html2canvas: { 
      scale: 4,
      useCORS: true, 
      logging: false,
      letterRendering: true,
      scrollX: 0,
      scrollY: 0
    },
    jsPDF: { 
      unit: 'mm', 
      format: (layout.paperSize === 'F4' ? [215, 330] : 'a4') as string | [number, number], 
      orientation: (layout.orientation || 'portrait') as 'portrait' | 'landscape',
      compress: true
    }
  };

  const handleDownloadPDF = async () => {
    if (!templateRef.current || !student) return;
    
    setIsExporting(true);
    addActivityLog(
      'PRINT_SKL',
      'print',
      `Mengunduh PDF SKL Siswa: ${student.name}`,
      `NISN: ${student.nisn || '-'}`
    );
    const element = templateRef.current;
    
    try {
      await safeGeneratePDF(element, pdfOptions);
    } catch (error) {
      console.error('PDF Export Error:', error);
      alert('Gagal mengekspor PDF. Silakan coba lagi.');
    } finally {
      setIsExporting(false);
    }
  };

  useKeyboardShortcut(['ctrl', 'p'], (e) => {
    e.preventDefault();
    handlePrint();
  }, isEditModalOpen);

  useKeyboardShortcut(['ctrl', 's'], (e) => {
    e.preventDefault();
    handleDownloadPDF();
  }, isEditModalOpen || isExporting);

  if (!id) return <div>Invalid ID</div>;
  if (studentLoading) return <div>Loading...</div>;
  if (!student || !school || !grad) return <div>Data tidak ditemukan atau belum dikonfigurasi di Pengaturan.</div>;

  if (isRaw) {
    return (
      <div className="flex justify-center bg-gray-50 min-h-screen">
        <SKLTemplate ref={templateRef} student={student} school={school} grad={grad} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb back link */}
      <div className="print:hidden" data-html2canvas-ignore>
        <Link to="/students" className="inline-flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-gray-900 transition-colors">
          <ChevronLeft className="h-4 w-4" />
          Kembali ke Data Siswa
        </Link>
      </div>

      {/* Control Panel Card for SKL Preview */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-6 shadow-sm print:hidden" data-html2canvas-ignore>
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-4 max-w-2xl flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
                Mode Pratinjau Aktif
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
                SKL Kelas 6 SD
              </span>
            </div>
            
            <div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                Pratinjau Kelulusan (SKL) — {student?.name}
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
                Silakan periksa tampilan akhir SKL di bawah ini sebelum proses pencetakan dimulai. Anda dapat mengubah data langsung melalui tombol <strong>Edit Data</strong> apabila ditemukan kesalahan.
              </p>
            </div>

            {/* Checklist Verifikasi Mandiri */}
            <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-100 dark:border-gray-800">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 block mb-2.5">
                Daftar Periksa Kelayakan Dokumen (Verifikasi Mandiri):
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="flex items-start gap-2.5 text-xs text-gray-600 dark:text-gray-300 cursor-pointer select-none">
                  <input type="checkbox" className="mt-0.5 h-3.5 w-3.5 rounded border-gray-300 dark:border-gray-700 text-blue-600 focus:ring-blue-500 dark:bg-gray-800" />
                  <span>Biodata Siswa (Nama Kapital, TTL, NISN, NIPD)</span>
                </label>
                <label className="flex items-start gap-2.5 text-xs text-gray-600 dark:text-gray-300 cursor-pointer select-none">
                  <input type="checkbox" className="mt-0.5 h-3.5 w-3.5 rounded border-gray-300 dark:border-gray-700 text-blue-600 focus:ring-blue-500 dark:bg-gray-800" />
                  <span>Nilai Tiap Mata Pelajaran & Rata-rata SKL</span>
                </label>
                <label className="flex items-start gap-2.5 text-xs text-gray-600 dark:text-gray-300 cursor-pointer select-none">
                  <input type="checkbox" className="mt-0.5 h-3.5 w-3.5 rounded border-gray-300 dark:border-gray-700 text-blue-600 focus:ring-blue-500 dark:bg-gray-800" />
                  <span>Kop Surat, No. SK, & Tanggal Terbit SKL</span>
                </label>
                <label className="flex items-start gap-2.5 text-xs text-gray-600 dark:text-gray-300 cursor-pointer select-none">
                  <input type="checkbox" className="mt-0.5 h-3.5 w-3.5 rounded border-gray-300 dark:border-gray-700 text-blue-600 focus:ring-blue-500 dark:bg-gray-800" />
                  <span>Tanda Tangan & Stempel Kepala Sekolah / QR Code</span>
                </label>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 w-full lg:w-72">
            {/* Main Actions */}
            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={() => setIsEditModalOpen(true)}
                className="flex items-center justify-center gap-2 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/20 px-4 py-2.5 text-sm font-semibold text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-950/40 shadow-sm transition-colors cursor-pointer"
                title="Kembali ke formulir edit jika terdapat kesalahan data"
              >
                <Edit className="h-4 w-4" />
                Edit Data
              </button>
              <button 
                onClick={handlePrint}
                className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-md transition-all active:scale-95 cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                Cetak SKL
              </button>
            </div>

            {/* Secondary Actions */}
            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={() => setIsPreviewOpen(true)}
                className="flex items-center justify-center gap-2 rounded-xl border border-blue-200 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-950/10 px-3 py-2 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:bg-blue-100/50 dark:hover:bg-blue-950/30 transition-colors cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" />
                Pratinjau PDF
              </button>
              <button 
                onClick={handleDownloadPDF}
                disabled={isExporting}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-xl border border-orange-200 dark:border-orange-900/50 bg-orange-50/50 dark:bg-orange-950/10 px-3 py-2 text-xs font-semibold text-orange-700 dark:text-orange-400 hover:bg-orange-100/50 dark:hover:bg-orange-950/30 transition-colors cursor-pointer",
                  isExporting && "opacity-50 cursor-not-allowed"
                )}
              >
                {isExporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                Simpan PDF
              </button>
            </div>

            {/* Utility Actions */}
            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={() => navigate(`/print-envelope/${id}`)}
                className="flex items-center justify-center gap-2 rounded-xl border border-indigo-100 dark:border-indigo-900/30 bg-indigo-50/30 dark:bg-indigo-950/10 px-3 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-400 hover:bg-indigo-100/30 dark:hover:bg-indigo-950/20 transition-colors cursor-pointer"
              >
                <Mail className="h-3.5 w-3.5" />
                Cetak Amplop
              </button>
              <GoogleDriveUploadButton
                elementRef={templateRef}
                filename={`SKL_${student.name.replace(/\s+/g, '_')}.pdf`}
                pdfOptions={pdfOptions}
                studentName={student.name}
                nisn={student.nisn}
                documentType="SKL"
              />
            </div>

            <button 
              onClick={handleOpenNewTab}
              className="flex items-center justify-center gap-2 rounded-xl border border-gray-250 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Preview Tab Baru
            </button>
          </div>
        </div>
      </div>

      {/* Visual Canvas containing the document sheet */}
      <div className="flex justify-center p-4 min-h-[11in] print:p-0 print:m-0 rounded-2xl border border-dashed border-gray-200 dark:border-gray-750 overflow-x-auto bg-gray-50/50 dark:bg-gray-900/20">
         <div className="py-8">
            <SKLTemplate ref={templateRef} student={student} school={school} grad={grad} />
         </div>
      </div>

      {isEditModalOpen && (
        <StudentModal student={student} onClose={() => setIsEditModalOpen(false)} />
      )}

      <PDFPreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        elementRef={templateRef}
        pdfOptions={pdfOptions}
        title={`Pratinjau PDF SKL - ${student?.name || ''}`}
      />
    </div>
  );
}

import { forwardRef } from 'react';

export const SKLTemplate = forwardRef<HTMLDivElement, { student: Student, school: SchoolConfig, grad: GraduationConfig, userId?: string }>(({ student, school, grad, userId }, ref) => {
  const ownerUid = userId || auth.currentUser?.uid || 'verify';
  const skDecisionDocRef = ownerUid !== 'verify' ? doc(db, 'users', ownerUid, 'settings', 'sk_decision') : null;
  const [skDecisionDoc] = useDocument(skDecisionDocRef);
  const skDecision = skDecisionDoc?.data() as SKDecisionConfig | undefined;

  const activeSubjects = getActiveSubjects(school);
  const activeKeys = activeSubjects.map(sub => sub.key);
  const scheme = school?.semesterScheme || '9-12';
  const avg = calculateAverage(student.grades, grad?.weighting, scheme, activeKeys);
  const studentId = student.id || 'placeholder';
  const verificationUrl = `${window.location.origin}/verify/${ownerUid}/${studentId}`;
  const qrValue = `NISN: ${student.nisn || ''}\nVerifikasi: ${verificationUrl}`;
  
  const displaySklNumber = student.sklNumber?.trim() || grad?.sklNumber || "...................";

  const finalSkNumber = skDecision?.letterNumber || grad?.skNumber || "...................";
  const finalSkDate = skDecision?.decisionDate || grad?.skDate || "..............";
  const finalAcademicYear = skDecision?.academicYear || grad?.academicYear || "........";

  const layout = grad?.layout || { 
    fontSize: 14, 
    showGrades: true, 
    useColor: false,
    paperSize: 'A4',
    orientation: 'portrait',
    margins: { top: 20, right: 20, bottom: 20, left: 20 },
    fontFamily: 'serif',
    lineHeight: 1.25
  };

  const getMarginStyle = (val: number | undefined) => {
    if (val === undefined) return '20mm';
    const num = Number(val);
    return num <= 5 ? `${num * 25.4}mm` : `${num}mm`;
  };

  const paperStyles = {
    A4: { width: '210mm', height: '297mm' },
    F4: { width: '215mm', height: '330mm' }
  };

  const currentPaper = paperStyles[layout.paperSize as keyof typeof paperStyles] || paperStyles.A4;
  const isLandscape = layout.orientation === 'landscape';
  const header = school.headerSettings || {
    fontSizeKab: 14,
    fontSizeDinas: 16,
    fontSizeSchool: 24,
    fontSizeAddress: 12,
    fontFamily: 'sans-serif',
    alignment: 'center',
    logoSize: 96
  };

  const renderGradeRow = (id: number, label: string, subjectKey: string) => {
    const grade = student.grades[subjectKey];
    // Safety check for legacy data if any
    const final = (typeof grade === 'number') ? grade : calculateSubjectFinal(grade, grad?.weighting, scheme);
    return (
      <tr key={subjectKey}>
        <td className="border border-black p-1.5 text-center" style={{ borderColor: '#000000' }}>{id}</td>
        <td className="border border-black px-4 text-left font-normal" style={{ borderColor: '#000000' }}>{label}</td>
        <td className="border border-black p-1.5 text-center" style={{ borderColor: '#000000' }}>{formatGrade(final)}</td>
      </tr>
    );
  };

  return (
    <div 
      ref={ref}
      className={cn(
        "bg-white shadow-2xl border print:shadow-none print:border-none print:m-0 overflow-hidden break-inside-avoid relative",
        layout.useColor ? "" : "grayscale"
      )} 
      style={{ 
        width: isLandscape ? currentPaper.height : currentPaper.width,
        height: isLandscape ? currentPaper.width : currentPaper.height,
        padding: `${getMarginStyle(layout?.margins?.top)} ${getMarginStyle(layout?.margins?.right)} ${getMarginStyle(layout?.margins?.bottom)} ${getMarginStyle(layout?.margins?.left)}`,
        fontSize: `${layout.fontSize}px`,
        fontFamily: layout.fontFamily || 'serif',
        lineHeight: layout.lineHeight || 1.25,
        boxSizing: 'border-box',
        color: '#000000',
        backgroundColor: '#ffffff'
      }}
    >
      {/* Decorative page edges for preview */}
      <div className="absolute top-0 left-0 w-full h-1 print:hidden" style={{ backgroundColor: '#f3f4f6' }} data-html2canvas-ignore />
      <div className="absolute top-0 left-0 w-1 h-full print:hidden" style={{ backgroundColor: '#f3f4f6' }} data-html2canvas-ignore />
      
      <style dangerouslySetInnerHTML={{ __html: `
        @page {
          size: ${layout.paperSize === 'A4' ? 'A4' : '215mm 330mm'} ${layout.orientation};
          margin: 0;
        }
        @media print {
          body { margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .break-before-page { break-before: page; page-break-before: always; }
          .break-inside-avoid { break-inside: avoid; page-break-inside: avoid; }
        }
      `}} />
      {/* KOP SURAT */}
      {school.useFullHeaderImage && school.fullHeaderUrl ? (
        <div className="mb-6 border-b-4 border-double border-black pb-2" style={{ borderColor: '#000000' }}>
          <img 
            src={school.fullHeaderUrl} 
            alt="Kop Surat" 
            className="w-full h-auto object-contain"
            style={{ maxHeight: '1.5in' }}
          />
        </div>
      ) : (
        <div className={cn(
          "flex border-b-4 border-double border-black pb-2 mb-6 gap-4",
          (layout?.logoPosition || 'left') === 'center' ? "flex-col items-center" :
          (layout?.logoPosition || 'left') === 'right' ? "flex-row-reverse items-center" : "flex-row items-center",
          header.alignment === 'center' ? "items-center" : "items-start"
        )} style={{ borderColor: '#000000' }}>
          {school.logoUrl && (
            <img 
              src={school.logoUrl} 
              alt="Logo" 
              className="object-contain" 
              style={{ 
                height: `${header.logoSize}px`, 
                width: `${header.logoSize}px` 
              }} 
            />
          )}
          <div className={cn(
            "flex-1 w-full",
            ((layout?.logoPosition || 'left') === 'center' || header.alignment === 'center') ? "text-center" : "text-left",
          )} style={{ fontFamily: header.fontFamily }}>
            <h2 className="font-bold uppercase" style={{ fontSize: `${header.fontSizeKab}px` }}>{school.kabupaten}</h2>
            <h2 className="font-bold uppercase" style={{ fontSize: `${header.fontSizeDinas}px` }}>{school.dinas}</h2>
            <h1 className="font-black uppercase tracking-tight" style={{ fontSize: `${header.fontSizeSchool}px` }}>{school.schoolName}</h1>
            <h2 className="font-bold uppercase" style={{ fontSize: `${header.fontSizeAddress + 4}px` }}>Kecamatan {school.kecamatan}</h2>
            <p className="italic font-sans" style={{ fontSize: `${header.fontSizeAddress}px` }}>{school.address}</p>
            <div className="flex justify-between text-[10px] mt-1 italic font-sans font-normal border-t border-black/20 pt-1" style={{ borderTopColor: 'rgba(0,0,0,0.2)' }}>
               <span>NSS : {school.nss}</span>
               <span>NPSN : {school.npsn}</span>
               <span>Email : {school.email}</span>
            </div>
          </div>
        </div>
      )}

      {/* JUDUL */}
      <div className="text-center mb-6">
        <h3 className="text-lg font-bold border-b border-black pb-1.5 w-fit mx-auto uppercase" style={{ borderBottomColor: '#000000' }}>Surat Keterangan Kelulusan</h3>
        <p className="text-sm font-medium">Nomor : {displaySklNumber}</p>
      </div>

      <p className="mb-4 text-justify leading-relaxed">
        Berdasarkan Surat Keputusan Kepala Sekolah Nomor {finalSkNumber} tanggal {finalSkDate} tentang 
        Penetapan Kelulusan Peserta Didik Tahun Pelajaran {finalAcademicYear}, menerangkan bahwa :
      </p>

      {/* DATA DIRI */}
      <table className="w-full mb-6">
        <tbody>
          <tr>
            <td className="w-64 py-1 text-left">Nama Lengkap</td>
            <td className="w-4 py-1 text-left">:</td>
            <td className="py-1 text-left font-bold">{student.name.toUpperCase()}</td>
          </tr>
          <tr>
            <td className="py-1 text-left">Tempat, Tanggal Lahir</td>
            <td className="py-1 text-left">:</td>
            <td className="py-1 text-left">{student.birthPlace}, {student.birthDate}</td>
          </tr>
          <tr>
            <td className="py-1 text-left">Nomor Induk Siswa Nasional</td>
            <td className="py-1 text-left">:</td>
            <td className="py-1 text-left tracking-wider">{student.nisn}</td>
          </tr>
          {student.nipd && (
            <tr>
              <td className="py-1 text-left">Nomor Induk Peserta Didik (NIPD)</td>
              <td className="py-1 text-left">:</td>
              <td className="py-1 text-left tracking-wider">{student.nipd}</td>
            </tr>
          )}
          <tr>
            <td className="py-1 text-left">Dinyatakan</td>
            <td className="py-1 text-left">:</td>
            <td className="py-1 text-left font-bold text-lg">{student.graduated}</td>
          </tr>
        </tbody>
      </table>

      {layout.showGrades && (
        <>
          <p className="mb-2 text-justify">Dengan rincian nilai sebagai berikut</p>

          {/* TABEL NILAI */}
          <table className="w-full border-collapse border border-black mb-6 text-center text-[0.9em]" style={{ borderColor: '#000000' }}>
            <thead style={{ backgroundColor: '#f3f4f6' }}>
              <tr>
                <th className="border border-black px-2 py-2 w-12 text-center font-bold" style={{ borderColor: '#000000' }}>No.</th>
                <th className="border border-black px-4 py-2 text-center font-bold" style={{ borderColor: '#000000' }}>Mata Pelajaran</th>
                <th className="border border-black px-4 py-2 w-28 text-center font-bold" style={{ borderColor: '#000000' }}>Nilai</th>
              </tr>
            </thead>
            <tbody className="font-medium">
              {activeSubjects.map((sub, idx) => renderGradeRow(idx + 1, sub.label, sub.key))}
              <tr style={{ fontWeight: 'bold' }}>
                <td className="border border-black p-1.5" style={{ borderColor: '#000000' }}></td>
                <td className="border border-black px-4 py-1.5 text-right font-bold" style={{ borderColor: '#000000' }}>Rata - rata</td>
                <td className="border border-black p-1.5 text-center font-bold" style={{ borderColor: '#000000' }}>{formatGrade(avg)}</td>
              </tr>
            </tbody>
          </table>
        </>
      )}

      <p className="mb-4 text-justify leading-relaxed">
        Demikian surat keterangan ini dibuat, untuk dapat dipergunakan sebagaimana mestinya dan berlaku sampai 
        diterbitkannya ijazah.
      </p>

      {/* TTD SECTION & QR CODE */}
      <div className="flex justify-between items-end px-8 mt-6">
        {/* QR Code Verification */}
        {layout?.showQrCode !== false ? (
          <div className="flex flex-col items-center text-center gap-1.5" style={{ minWidth: '100px' }}>
            <QRCodeSVG 
              value={qrValue} 
              size={72} 
              level="M" 
            />
            <span className="text-[9px] text-gray-500 leading-tight">
              Verifikasi SKL<br />NISN: {student.nisn}
            </span>
          </div>
        ) : (
          <div style={{ minWidth: '100px' }}></div>
        )}

        {/* Signature */}
        <div className="text-center w-64 relative">
          <p>{grad.sklDate}</p>
          <p className="mb-4">Kepala,</p>
          
          <div className="relative mb-4 flex justify-center" style={{ height: `${school.signatureSpace ?? 96}px` }}>
            {school.signatureUrl && (
              <img 
                src={school.signatureUrl} 
                alt="Signature" 
                className="absolute inset-0 h-full w-full object-contain z-10" 
              />
            )}
            {school.stampUrl && (
              <img 
                src={school.stampUrl} 
                alt="Stamp" 
                className="absolute -left-12 inset-y-0 h-full w-32 object-contain opacity-80 mix-blend-multiply z-20" 
              />
            )}
          </div>

          <div className="w-fit mx-auto mt-6">
            <p className="font-bold underline">{school.principalName}</p>
            {school.principalNip && <p className="text-xs">NIP. {school.principalNip}</p>}
          </div>
        </div>
      </div>
    </div>
  );
});
