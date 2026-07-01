import { useParams, Link, useLocation, useNavigate } from 'react-router-dom';
import { useDocument } from 'react-firebase-hooks/firestore';
import { doc } from 'firebase/firestore';
import { db, getUserDoc, auth } from '../lib/firebase';
import { QRCodeSVG } from 'qrcode.react';
import { Student, SchoolConfig, GraduationConfig, TranscriptConfig } from '../types';
import { ChevronLeft, Printer, Download, Edit, ExternalLink, FileJson, Loader2, Eye, Mail } from 'lucide-react';
import { calculateAverage, formatGrade, calculateSubjectFinal, cn, safeGeneratePDF, getActiveSubjects } from '../lib/utils';
import { addActivityLog } from '../lib/activity';
import { useRef, useEffect, useState, forwardRef } from 'react';

import { StudentModal } from '../components/StudentModal';
import { GoogleDriveUploadButton } from '../components/GoogleDriveUploadButton';
import { PDFPreviewModal } from '../components/PDFPreviewModal';
import { useKeyboardShortcut } from '../hooks/useKeyboardShortcut';

export function PrintTranscript() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const isRaw = location.pathname.startsWith('/print/transcript/');
  
  const [studentDoc, studentLoading] = useDocument(id ? getUserDoc('students', id) : null);
  const [schoolDoc, schoolLoading] = useDocument(getUserDoc('settings', 'school'));
  const [transDoc, transLoading] = useDocument(getUserDoc('settings', 'transcript'));
  const [gradDoc, gradLoading] = useDocument(getUserDoc('settings', 'graduation'));
  
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const templateRef = useRef<HTMLDivElement>(null);

  const student = studentDoc?.data() as Student;
  const school = schoolDoc?.data() as SchoolConfig;
  const transcript = transDoc?.data() as TranscriptConfig;
  const grad = gradDoc?.data() as GraduationConfig;

  useEffect(() => {
    if (isRaw && !studentLoading && !schoolLoading && !transLoading && !gradLoading && student && school && transcript && grad) {
      const timer = setTimeout(() => {
        window.print();
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [isRaw, studentLoading, schoolLoading, transLoading, gradLoading, student, school, transcript, grad]);

  if (student) {
    student.id = id;
  }

  const handlePrint = () => {
    if (student) {
      addActivityLog(
        'PRINT_TRANSCRIPT',
        'print',
        `Mencetak Transkrip Siswa: ${student.name}`,
        `NISN: ${student.nisn || '-'}`
      );
    }
    window.print();
  };

  const handleOpenNewTab = () => {
    window.open(`/print/transcript/${id}`, '_blank');
  };

  const transcriptLayout = transcript?.layout || { paperSize: 'A4', orientation: 'portrait' };
  const pdfOptions = {
    margin: 0,
    filename: student ? `Transkrip_${student.name.replace(/\s+/g, '_')}.pdf` : 'Transkrip.pdf',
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
      format: (transcriptLayout.paperSize === 'F4' ? [215, 330] : 'a4') as string | [number, number], 
      orientation: (transcriptLayout.orientation || 'portrait') as 'portrait' | 'landscape',
      compress: true
    }
  };

  const handleDownloadPDF = async () => {
    if (!templateRef.current || !student || !transcript) return;
    
    setIsExporting(true);
    addActivityLog(
      'PRINT_TRANSCRIPT',
      'print',
      `Mengunduh PDF Transkrip Siswa: ${student.name}`,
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
  if (studentLoading || schoolLoading || transLoading || gradLoading) return <div className="flex h-screen items-center justify-center">Loading...</div>;
  if (!student || !school || !transcript) return <div>Data tidak ditemukan atau belum dikonfigurasi di Pengaturan.</div>;

  if (isRaw) {
    return (
      <div className="flex justify-center bg-gray-50 min-h-screen">
        <TranscriptTemplate ref={templateRef} student={student} school={school} transcript={transcript} grad={grad} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden" data-html2canvas-ignore>
        <Link to="/students" className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors">
          <ChevronLeft className="h-4 w-4" />
          Kembali ke Data Siswa
        </Link>
        <div className="flex flex-wrap gap-2">
          <button 
            onClick={() => setIsEditModalOpen(true)}
            className="flex items-center gap-2 rounded-lg border bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 shadow-sm transition-colors border-gray-200"
          >
            <Edit className="h-4 w-4" />
            Edit
          </button>
          <button 
            onClick={() => navigate(`/print-envelope/${id}`)}
            className="flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 shadow-sm transition-colors"
          >
            <Mail className="h-4 w-4" />
            Cetak Amplop
          </button>
          <button 
            onClick={() => setIsPreviewOpen(true)}
            className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100 shadow-sm transition-colors"
          >
            <Eye className="h-4 w-4" />
            Pratinjau PDF
          </button>
          <button 
            onClick={handleDownloadPDF}
            disabled={isExporting}
            className={cn(
              "flex items-center gap-2 rounded-lg border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-semibold text-orange-700 hover:bg-orange-100 shadow-sm transition-colors",
              isExporting && "opacity-50 cursor-not-allowed"
            )}
          >
            {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {isExporting ? 'Memproses...' : 'Simpan PDF'}
          </button>
          <GoogleDriveUploadButton
            elementRef={templateRef}
            filename={`Transkrip_${student.name.replace(/\s+/g, '_')}.pdf`}
            pdfOptions={pdfOptions}
            studentName={student.name}
            nisn={student.nisn}
            documentType="Transkrip"
          />
          <button 
            onClick={handleOpenNewTab}
            className="flex items-center gap-2 rounded-lg border bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 shadow-sm transition-colors"
          >
            <ExternalLink className="h-4 w-4" />
            Preview Tab Baru
          </button>
          <button 
            onClick={handlePrint}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2 text-sm font-semibold text-white hover:bg-blue-700 shadow-md transition-all active:scale-95"
          >
            <Printer className="h-4 w-4" />
            Cetak Transkrip
          </button>
        </div>
      </div>

      <div className="flex justify-center p-4 min-h-[11in] print:p-0 print:m-0 rounded-2xl border border-dashed border-gray-200 overflow-x-auto" style={{ backgroundColor: 'rgba(243, 244, 246, 0.5)' }}>
         <div className="py-8">
            <TranscriptTemplate ref={templateRef} student={student} school={school} transcript={transcript} grad={grad} />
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
        title={`Pratinjau PDF Transkrip Nilai - ${student?.name || ''}`}
      />
    </div>
  );
}

export const TranscriptTemplate = forwardRef<HTMLDivElement, { student: Student, school: SchoolConfig, transcript: TranscriptConfig, grad?: GraduationConfig, userId?: string }>(({ student, school, transcript, grad, userId }, ref) => {
  const activeSubjects = getActiveSubjects(school);
  const ownerUid = userId || auth.currentUser?.uid || 'verify';
  const studentId = student.id || 'placeholder';
  const verificationUrl = `${window.location.origin}/verify/${ownerUid}/${studentId}`;
  const qrValue = `NISN: ${student.nisn || ''}\nVerifikasi: ${verificationUrl}`;

  const layout = transcript?.layout || { 
    fontSize: 14, 
    useColor: false,
    paperSize: 'A4',
    orientation: 'portrait',
    margins: { top: 20, right: 20, bottom: 20, left: 20 },
    fontFamily: 'serif'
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

  const scheme = school?.semesterScheme || '9-12';

  const renderGradeRow = (id: number, label: string, subjectKey?: string) => {
    if (!subjectKey) {
      return (
        <tr key={`empty-${id}`}>
          <td className="border border-black p-1.5 text-center" style={{ borderColor: '#000000' }}>{id}</td>
          <td className="border border-black px-4 py-1.5 text-left" style={{ borderColor: '#000000' }}>{label}</td>
          <td className="border border-black text-center font-bold" style={{ borderColor: '#000000' }}></td>
        </tr>
      );
    }
    const grade = student.grades[subjectKey];
    const final = (typeof grade === 'number') ? grade : calculateSubjectFinal(grade, transcript?.weighting, scheme);
    return (
      <tr key={subjectKey}>
        <td className="border border-black p-1.5 text-center" style={{ borderColor: '#000000' }}>{id}</td>
        <td className="border border-black px-4 py-1.5 text-left" style={{ borderColor: '#000000' }}>{label}</td>
        <td className="border border-black text-center font-bold" style={{ borderColor: '#000000' }}>{formatGrade(final)}</td>
      </tr>
    );
  };

  const rowsToRender = activeSubjects;

  const actualScores = activeSubjects
    .map(sub => {
      const grade = student.grades[sub.key];
      if (grade === undefined) return null;
      return (typeof grade === 'number') ? grade : calculateSubjectFinal(grade, transcript?.weighting, scheme);
    })
    .filter((score): score is number => score !== null);

  const averageScore = actualScores.length > 0
    ? actualScores.reduce((sum, score) => sum + score, 0) / actualScores.length
    : 0;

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
        lineHeight: 1.2,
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
        }
      `}} />
      
      {/* HEADER SECTION (Same as SKL) */}
      {school.useFullHeaderImage && school.fullHeaderUrl ? (
        <div className="mb-6 border-b-4 border-black pb-2" style={{ borderColor: '#000000' }}>
          <img 
            src={school.fullHeaderUrl} 
            alt="Kop Surat" 
            className="w-full h-auto object-contain"
            style={{ maxHeight: '1.5in' }}
          />
        </div>
      ) : (
        <div className={cn(
          "flex border-b-4 border-black pb-2 mb-6 gap-4",
          (layout?.logoPosition || 'left') === 'center' ? "flex-col items-center" :
          (layout?.logoPosition || 'left') === 'right' ? "flex-row-reverse items-center" : "flex-row items-center",
          header.alignment === 'center' ? "items-center" : "items-start"
        )} style={{ borderColor: '#000000' }}>
          {school.logoUrl && (
            <img 
              src={school.logoUrl} 
              alt="Logo" 
              className="object-contain" 
              style={{ height: `${header.logoSize}px`, width: `${header.logoSize}px` }} 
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

      {/* TRANSCRIPT TITLE */}
      <div className="text-center mb-4">
        <h3 className="text-xl font-bold uppercase tracking-wider">TRANSKRIP NILAI</h3>
        <p className="text-sm font-medium">Nomor : {transcript?.skNumber || '..............................................'}</p>
      </div>

      {/* TRANSCRIPT METADATA TABLE */}
      <table className="w-full mb-6 text-sm">
        <tbody>
          <tr>
            <td className="py-1" style={{ width: '260px' }}>Satuan Pendidikan</td>
            <td className="w-4 py-1">:</td>
            <td className="py-1">{school.schoolName}</td>
          </tr>
          <tr>
            <td className="py-1" style={{ width: '260px' }}>Nomor Pokok Sekolah Nasional</td>
            <td className="py-1">:</td>
            <td className="py-1">{school.npsn}</td>
          </tr>
          <tr>
            <td className="py-1" style={{ width: '260px' }}>Nama Lengkap</td>
            <td className="py-1">:</td>
            <td className="py-1 font-bold">{student.name.toUpperCase()}</td>
          </tr>
          <tr>
            <td className="py-1" style={{ width: '260px' }}>Tempat, Tanggal Lahir</td>
            <td className="py-1">:</td>
            <td className="py-1">{student.birthPlace}, {student.birthDate}</td>
          </tr>
          <tr>
            <td className="py-1" style={{ width: '260px' }}>Nomor Induk Siswa Nasional</td>
            <td className="py-1">:</td>
            <td className="py-1">{student.nisn}</td>
          </tr>
          <tr>
            <td className="py-1" style={{ width: '260px' }}>Nomor Ijazah</td>
            <td className="py-1">:</td>
            <td className="py-1">{student.diplomaNumber || '......................................................................'}</td>
          </tr>
          <tr>
            <td className="py-1" style={{ width: '260px' }}>Tanggal Kelulusan</td>
            <td className="py-1">:</td>
            <td className="py-1">{transcript?.transcriptDate || '30 Juni 2025'}</td>
          </tr>
        </tbody>
      </table>

      {/* GRADES TABLE */}
      <table className="w-full border-2 border-black mb-8 text-[0.95em]" style={{ borderColor: '#000000' }}>
        <thead className="font-bold">
          <tr>
            <th className="border border-black px-2 py-2 w-12 text-center" style={{ borderColor: '#000000' }}>No.</th>
            <th className="border border-black px-4 py-2 text-center" style={{ borderColor: '#000000' }}>Mata Pelajaran</th>
            <th className="border border-black px-4 py-2 w-32 text-center" style={{ borderColor: '#000000' }}>Nilai</th>
          </tr>
        </thead>
        <tbody>
          {rowsToRender.map((sub, idx) => renderGradeRow(idx + 1, sub.label, sub.key))}
          <tr className="font-bold">
            <td className="border border-black p-1.5 text-center" style={{ borderColor: '#000000' }}></td>
            <td className="border border-black px-4 py-1.5 text-right font-bold" style={{ borderColor: '#000000' }}>Rata - rata</td>
            <td className="border border-black text-center font-black" style={{ borderColor: '#000000' }}>{formatGrade(averageScore)}</td>
          </tr>
        </tbody>
      </table>

      {/* FOOTER / SIGNATURE SECTION */}
      <div className="flex justify-between items-end mt-12 px-8">
        {/* QR Code Verification */}
        {layout?.showQrCode !== false ? (
          <div className="flex flex-col items-center text-center gap-1.5" style={{ minWidth: '100px' }}>
            <QRCodeSVG 
              value={qrValue} 
              size={72} 
              level="M" 
            />
            <span className="text-[9px] text-gray-400 leading-tight">
              Verifikasi Transkrip<br />NISN: {student.nisn}
            </span>
          </div>
        ) : (
          <div style={{ minWidth: '100px' }}></div>
        )}

        {/* Signature */}
        <div className="text-center w-72 relative select-none">
          <p>{transcript?.location || '-'}, {transcript?.transcriptDate || '-'}</p>
          <p className="mb-4">Kepala,</p>
          
          <div className="relative mb-4 flex justify-center" style={{ height: `${transcript?.layout?.signatureSpace ?? school.signatureSpace ?? 96}px` }}>
            {school.signatureUrl && (
              <img src={school.signatureUrl} alt="Signature" className="absolute inset-0 h-full w-full object-contain z-10" />
            )}
            {school.stampUrl && (
              <img src={school.stampUrl} alt="Stamp" className="absolute -left-8 inset-y-0 h-full w-32 object-contain opacity-80 mix-blend-multiply z-20" />
            )}
          </div>

          <div className="w-fit mx-auto mt-6">
            <p className="font-bold">{school.principalName || '-'}</p>
          </div>
          <p className="mt-1">NIP. {school.principalNip || '-'}</p>
        </div>
      </div>
    </div>
  );
});
