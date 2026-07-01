import { useParams, useNavigate } from 'react-router-dom';
import { useDocument } from 'react-firebase-hooks/firestore';
import { doc } from 'firebase/firestore';
import { db, getUserDoc } from '../lib/firebase';
import { Student, SchoolConfig, EnvelopeConfig } from '../types';
import { ChevronLeft, Printer, Download, Loader2, Eye } from 'lucide-react';
import { useRef, useState, forwardRef } from 'react';
import { addActivityLog } from '../lib/activity';
import { cn, safeGeneratePDF } from '../lib/utils';
import { GoogleDriveUploadButton } from '../components/GoogleDriveUploadButton';
import { PDFPreviewModal } from '../components/PDFPreviewModal';
import { useKeyboardShortcut } from '../hooks/useKeyboardShortcut';

export const DEFAULT_ENVELOPE_CONFIG: EnvelopeConfig = {
  layout: {
    paperSize: '230x110',
    orientation: 'landscape',
    margins: { top: 10, right: 10, bottom: 10, left: 10 },
    fontSize: 12,
    fontFamily: 'sans-serif',
    useColor: true,
    showLogo: true,
    fullHeaderHeight: 30,
    logoSize: 96,
    headerMarginTop: 0,
    headerMarginBottom: 6,
    headerMarginLeft: 0,
    headerWidthPercent: 100
  },
  recipient: {
    paddingLeft: 120,
    paddingTop: 50,
    fontSize: 16
  }
};

export function PrintEnvelope() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [studentDoc, studentLoading] = useDocument(getUserDoc('students', id || 'placeholder'));
  const [schoolDoc, schoolLoading] = useDocument(getUserDoc('settings', 'school'));
  const [envDoc, envLoading] = useDocument(getUserDoc('settings', 'envelope'));
  
  const [isExporting, setIsExporting] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const templateRef = useRef<HTMLDivElement>(null);

  const student = studentDoc?.data() as Student;
  const school = schoolDoc?.data() as SchoolConfig;
  const envelope = (envDoc?.data() as EnvelopeConfig) || DEFAULT_ENVELOPE_CONFIG;

  if (studentLoading || schoolLoading || envLoading) return <div className="p-8 text-center text-gray-400">Memuat data...</div>;
  if (!student || !school) return <div className="p-8 text-center">Data tidak ditemukan.</div>;

  const handlePrint = () => {
    if (student) {
      addActivityLog(
        'PRINT_ENVELOPE',
        'print',
        `Mencetak Amplop Siswa: ${student.name}`,
        `NISN: ${student.nisn || '-'}`
      );
    }
    window.print();
  };

  const pdfOptions = envelope ? {
    margin: 0,
    filename: `Amplop_${student.name.replace(/\s+/g, '_')}.pdf`,
    image: { type: 'jpeg' as const, quality: 1.0 },
    html2canvas: { 
      scale: 4, 
      useCORS: true, 
      logging: false,
      letterRendering: true,
    },
    jsPDF: { 
      unit: 'mm', 
      format: envelope.layout.paperSize === '230x110' ? ([230, 110] as [number, number]) : (envelope.layout.paperSize as any),
      orientation: envelope.layout.orientation,
      compress: true
    }
  } : {};

  const handleDownloadPDF = async () => {
    if (!templateRef.current || !student || !envelope) return;
    
    setIsExporting(true);
    addActivityLog(
      'PRINT_ENVELOPE',
      'print',
      `Mengunduh PDF Amplop Siswa: ${student.name}`,
      `NISN: ${student.nisn || '-'}`
    );
    const element = templateRef.current;
    
    try {
      await safeGeneratePDF(element, pdfOptions);
    } catch (error) {
      console.error('PDF Export Error:', error);
      alert('Gagal mengekspor PDF.');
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

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white bg-opacity-80 px-6 py-4 backdrop-blur-md print:hidden" data-html2canvas-ignore>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(-1)}
            className="rounded-full p-2 hover:bg-gray-100 transition-colors"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-gray-900">Cetak Amplop</h1>
            <p className="text-xs text-gray-500">{student.name} • {student.nisn}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 w-max select-none">
          <button 
            onClick={() => setIsPreviewOpen(true)}
            className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100 shadow-sm transition-colors cursor-pointer"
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
            filename={`Amplop_${student.name.replace(/\s+/g, '_')}.pdf`}
            pdfOptions={pdfOptions}
            studentName={student.name}
            nisn={student.nisn}
            documentType="Amplop"
          />
          <button 
            onClick={handlePrint}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-md transition-all hover:bg-blue-700 hover:shadow-lg active:scale-95"
          >
            <Printer className="h-4 w-4" />
            Cetak Sekarang
          </button>
        </div>
      </div>

      <div className="flex justify-center p-4 print:p-0 print:m-0 rounded-2xl border border-dashed border-gray-200 mt-8 mx-4" style={{ backgroundColor: 'rgba(243, 244, 246, 0.5)' }}>
         <div className="py-8">
            <EnvelopeTemplate ref={templateRef} student={student} school={school} config={envelope} />
         </div>
      </div>

      <PDFPreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        elementRef={templateRef}
        pdfOptions={pdfOptions}
        title={`Pratinjau PDF Amplop - ${student?.name || ''}`}
      />
    </div>
  );
}

export const EnvelopeTemplate = forwardRef<HTMLDivElement, { student: Student; school: SchoolConfig; config: EnvelopeConfig }>(({ student, school, config }, ref) => {
  const layout = config?.layout || DEFAULT_ENVELOPE_CONFIG.layout;
  const recipient = config?.recipient || DEFAULT_ENVELOPE_CONFIG.recipient;
  
  const header = school.headerSettings || {
    fontSizeKab: 14,
    fontSizeDinas: 16,
    fontSizeSchool: 24,
    fontSizeAddress: 12,
    fontFamily: 'sans-serif',
    alignment: 'center',
    logoSize: 96
  };

  const paperWidth = layout.paperSize === '230x110' ? '230mm' : (layout.paperSize === 'A4' ? '210mm' : '215mm');
  const paperHeight = layout.paperSize === '230x110' ? '110mm' : (layout.paperSize === 'A4' ? '297mm' : '330mm');

  return (
    <div 
      ref={ref}
      className={cn(
        "bg-white shadow-2xl border print:shadow-none print:border-none print:m-0 overflow-hidden break-inside-avoid relative",
        !layout.useColor && "print:grayscale"
      )}
      style={{ 
        width: layout.orientation === 'landscape' ? paperWidth : paperHeight,
        height: layout.orientation === 'landscape' ? paperHeight : paperWidth,
        padding: `${layout.margins.top}mm ${layout.margins.right}mm ${layout.margins.bottom}mm ${layout.margins.left}mm`,
        fontFamily: layout.fontFamily,
        boxSizing: 'border-box',
        color: '#000000',
        backgroundColor: '#ffffff'
      }}
    >
      <style dangerouslySetInnerHTML={{ __html: `
        @page {
          size: ${layout.paperSize === '230x110' ? '230mm 110mm' : layout.paperSize} ${layout.orientation};
          margin: 0;
        }
      `}} />

      {/* School Header */}
      {school.useEnvelopeHeaderImage && school.envelopeHeaderUrl ? (
        <div 
          style={{ 
            height: `${layout.fullHeaderHeight}mm`,
            marginTop: `${layout.headerMarginTop ?? 0}mm`,
            marginBottom: `${layout.headerMarginBottom ?? 6}mm`,
            marginLeft: `${layout.headerMarginLeft ?? 0}mm`,
            width: `${layout.headerWidthPercent ?? 100}%`,
            borderColor: '#000000'
          }} 
          className="mx-auto border-b-4 border-double border-black pb-2 mb-4"
        >
          <img 
            referrerPolicy="no-referrer"
            src={school.envelopeHeaderUrl} 
            alt="Kop Amplop" 
            className="w-full h-full object-contain"
          />
        </div>
      ) : school.useFullHeaderImage && school.fullHeaderUrl ? (
        <div 
          style={{ 
            height: `${layout.fullHeaderHeight}mm`,
            marginTop: `${layout.headerMarginTop ?? 0}mm`,
            marginBottom: `${layout.headerMarginBottom ?? 6}mm`,
            marginLeft: `${layout.headerMarginLeft ?? 0}mm`,
            width: `${layout.headerWidthPercent ?? 100}%`,
            borderColor: '#000000'
          }}
          className="mx-auto border-b-4 border-double border-black pb-2 mb-4"
        >
          <img 
            referrerPolicy="no-referrer"
            src={school.fullHeaderUrl} 
            alt="Kop Surat" 
            className="w-full h-full object-contain"
          />
        </div>
      ) : (
        <div className={cn(
          "flex border-b-4 border-double border-black pb-2 mb-4 gap-4",
          (layout.logoPosition || 'left') === 'center' ? "flex-col items-center" :
          (layout.logoPosition || 'left') === 'right' ? "flex-row-reverse items-center" : "flex-row items-center",
          header.alignment === 'center' ? "items-center" : "items-start"
        )} style={{ borderColor: '#000000' }}>
          <div className={cn(
            "flex w-full gap-4",
            (layout.logoPosition || 'left') === 'center' ? "flex-col items-center" :
            (layout.logoPosition || 'left') === 'right' ? "flex-row-reverse items-center" : "flex-row items-center",
            header.alignment === 'center' ? "items-center" : "items-start"
          )}>
            {layout.showLogo && school.logoUrl && (
              <img 
                referrerPolicy="no-referrer"
                src={school.logoUrl} 
                alt="Logo" 
                style={{ width: `${layout.logoSize}px`, height: 'auto' }}
                className="print:block"
              />
            )}
            <div className={cn(
              "flex-1 w-full",
              ((layout.logoPosition || 'left') === 'center' || header.alignment === 'center') ? "text-center" : "text-left"
            )}>
              <div style={{ fontSize: `${header.fontSizeKab}px` }} className="font-bold uppercase leading-tight">
                PEMERINTAH {school.kabupaten}
              </div>
              <div style={{ fontSize: `${header.fontSizeDinas}px` }} className="font-bold uppercase leading-tight">
                DINAS PENDIDIKAN DAN KEBUDAYAAN
              </div>
              <div style={{ fontSize: `${header.fontSizeSchool}px` }} className="font-black uppercase leading-tight">
                {school.schoolName}
              </div>
              <div style={{ fontSize: `${header.fontSizeAddress}px` }} className="italic mt-1">
                {school.address} - Kodepos {school.zipCode}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recipient Details */}
      <div 
        className="absolute"
        style={{ 
          top: `${recipient.paddingTop}mm`,
          left: `${recipient.paddingLeft}mm`,
          boxSizing: 'border-box'
        }}
      >
        <div className="w-full">
           <div className="pl-4 py-2 text-left">
              <p style={{ fontSize: `${layout.fontSize}px` }} className="uppercase font-bold text-gray-700 mb-1 leading-tight">Kepada Yth.</p>
              <h2 style={{ fontSize: `${recipient.fontSize}px` }} className="font-bold uppercase border-b border-black pb-1 mb-2 inline-block whitespace-nowrap">
                {student.name}
              </h2>
              <p style={{ fontSize: `${layout.fontSize}px` }} className="font-mono leading-tight">No. Peserta: <span className="font-bold">{student.examNumber || '-'}</span></p>
              <p style={{ fontSize: `${layout.fontSize}px` }} className="font-mono leading-tight">NISN: <span className="font-bold">{student.nisn}</span></p>
              {student.nipd && <p style={{ fontSize: `${layout.fontSize}px` }} className="font-mono leading-tight">NIPD: <span className="font-bold">{student.nipd}</span></p>}
           </div>
        </div>
      </div>
    </div>
  );
});
