import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { useDocument } from 'react-firebase-hooks/firestore';
import { doc } from 'firebase/firestore';
import { db, getUserDoc, auth } from '../lib/firebase';
import { QRCodeSVG } from 'qrcode.react';
import { Student, SchoolConfig, GoodConductConfig } from '../types';
import { ChevronLeft, Printer, Download, Loader2, Eye } from 'lucide-react';
import { cn, safeGeneratePDF, formatIndonesianDate } from '../lib/utils';
import { addActivityLog } from '../lib/activity';
import { useRef, useState, forwardRef, useEffect } from 'react';
import { GoogleDriveUploadButton } from '../components/GoogleDriveUploadButton';
import { PDFPreviewModal } from '../components/PDFPreviewModal';
import { useKeyboardShortcut } from '../hooks/useKeyboardShortcut';

export function PrintGoodConduct() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const isRaw = location.pathname.startsWith('/print/skkb/');
  
  const [studentDoc, studentLoading] = useDocument(id ? getUserDoc('students', id) : null);
  const [schoolDoc, schoolLoading] = useDocument(getUserDoc('settings', 'school'));
  const [skkbDoc, skkbLoading] = useDocument(getUserDoc('settings', 'good_conduct'));
  
  const [isExporting, setIsExporting] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const templateRef = useRef<HTMLDivElement>(null);

  const student = studentDoc?.data() as Student;
  const school = schoolDoc?.data() as SchoolConfig;
  const config = skkbDoc?.data() as GoodConductConfig;

  useEffect(() => {
    if (isRaw && !studentLoading && student && school && config) {
      const timer = setTimeout(() => {
        window.print();
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [isRaw, studentLoading, student, school, config]);

  const handlePrint = () => {
    if (student) {
      addActivityLog(
        'PRINT_SKKB',
        'print',
        `Mencetak SKKB/SKKB Siswa: ${student.name}`,
        `NISN: ${student.nisn || '-'}`
      );
    }
    window.print();
  };

  const pdfOptions = {
    margin: 0,
    filename: student ? `SKKB_${student.name.replace(/\s+/g, '_')}.pdf` : 'SKKB.pdf',
    image: { type: 'jpeg' as const, quality: 1.0 },
    html2canvas: { scale: 4, useCORS: true },
    jsPDF: { 
      unit: 'mm', 
      format: 'a4', 
      orientation: 'portrait' as const,
      compress: true
    }
  };

  const handleDownloadPDF = async () => {
    if (!templateRef.current || !student || !config) return;
    
    setIsExporting(true);
    addActivityLog(
      'PRINT_SKKB',
      'print',
      `Mengunduh PDF SKKB Siswa: ${student.name}`,
      `NISN: ${student.nisn || '-'}`
    );
    const element = templateRef.current;
    
    try {
      await safeGeneratePDF(element, pdfOptions);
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

  if (studentLoading || schoolLoading || skkbLoading) return (
    <div className="flex h-64 items-center justify-center text-gray-400">
      <Loader2 className="h-8 w-8 animate-spin" />
    </div>
  );

  if (!student || !school || !config) return <div className="p-8 text-center bg-white rounded-2xl border">Data tidak ditemukan. Silakan cek Pengaturan.</div>;

  if (isRaw) {
    return (
      <div className="flex justify-center bg-gray-50 min-h-screen p-8 print:p-0">
        <SKKBTemplate ref={templateRef} student={student} school={school} config={config} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 animate-in fade-in duration-700 pb-20">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between print:hidden" data-html2canvas-ignore>
        <div>
          <button 
            onClick={() => navigate(-1)}
            className="group flex items-center gap-2 text-sm font-bold text-gray-500 transition-colors hover:text-blue-600"
          >
            <ChevronLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            Kembali
          </button>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-gray-900 uppercase">
            Print <span className="text-blue-600">Surat Keterangan Kelakuan Baik</span>
          </h1>
          <p className="text-gray-500 font-medium">{student.name} • {student.nisn}</p>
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
            className="flex items-center gap-2 rounded-xl bg-white border-2 border-gray-100 px-6 py-3 font-bold text-gray-700 shadow-sm transition-all hover:bg-gray-50 disabled:opacity-50"
          >
            {isExporting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Download className="h-5 w-5" />}
            PDF
          </button>
          <GoogleDriveUploadButton
            elementRef={templateRef}
            filename={`SKKB_${student.name.replace(/\s+/g, '_')}.pdf`}
            pdfOptions={pdfOptions}
            studentName={student.name}
            nisn={student.nisn}
            documentType="SKKB"
          />
          <button 
            onClick={handlePrint}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-8 py-3 font-bold text-white shadow-lg shadow-blue-200 transition-all hover:bg-blue-700 hover:shadow-blue-300 active:scale-95"
          >
            <Printer className="h-5 w-5" />
            Cetak Sekarang
          </button>
        </div>
      </div>

      <div className="flex justify-center p-4 print:p-0 print:m-0 rounded-2xl border border-dashed border-gray-200" style={{ backgroundColor: 'rgba(243, 244, 246, 0.5)' }}>
         <div className="py-8">
            <SKKBTemplate ref={templateRef} student={student} school={school} config={config} />
         </div>
      </div>

      <PDFPreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        elementRef={templateRef}
        pdfOptions={pdfOptions}
        title={`Pratinjau PDF SKKB - ${student?.name || ''}`}
      />
    </div>
  );
}

export const SKKBTemplate = forwardRef<HTMLDivElement, { student: Student; school: SchoolConfig; config: GoodConductConfig; userId?: string }>(({ student, school, config, userId }, ref) => {
  const ownerUid = userId || auth.currentUser?.uid || 'verify';
  const studentId = student.id || 'placeholder';
  const verificationUrl = `${window.location.origin}/verify/${ownerUid}/${studentId}`;
  const qrValue = `NISN: ${student.nisn || ''}\nVerifikasi: ${verificationUrl}`;

  const layout = config?.layout || {
    fontSize: 12,
    fontFamily: 'serif',
    showGrades: false,
    useColor: true,
    margins: { top: 20, right: 20, bottom: 20, left: 20 }
  };
  const margins = layout.margins || { top: 20, right: 20, bottom: 20, left: 20 };

  const getMarginStyle = (val: number | undefined) => {
    if (val === undefined) return '20mm';
    const num = Number(val);
    return num <= 5 ? `${num * 25.4}mm` : `${num}mm`;
  };

  const content = config?.content || {
    letterNumber: '.../.../.../2026',
    openingText: 'Kepala Sekolah Dasar Negeri Pasir Angin 01 Kecamatan Megamendung Kabupaten Bogor, dengan ini menerangkan bahwa:',
    closingText: 'Demikian surat keterangan ini dibuat dengan sebenarnya agar dapat dipergunakan sebagaimana mestinya.',
    place: 'Megamendung',
    date: '2026-06-15'
  };
  const header = school.headerSettings || {
    fontSizeKab: 14,
    fontSizeDinas: 16,
    fontSizeSchool: 20,
    fontSizeAddress: 12,
    alignment: 'center',
    logoSize: 96
  };

  return (
    <div 
      ref={ref}
      className={cn(
        "bg-white shadow-2xl border print:shadow-none print:border-none print:m-0 overflow-hidden break-inside-avoid relative",
        !layout.useColor && "print:grayscale"
      )}
      style={{ 
        width: '210mm',
        height: '297mm',
        padding: `${getMarginStyle(margins.top)} ${getMarginStyle(margins.right)} ${getMarginStyle(margins.bottom)} ${getMarginStyle(margins.left)}`,
        fontFamily: layout.fontFamily === 'serif' ? 'serif' : (layout.fontFamily === 'mono' ? 'monospace' : 'sans-serif'),
        boxSizing: 'border-box',
        color: '#000000'
      }}
    >
      <style dangerouslySetInnerHTML={{ __html: `
        @page {
          size: A4 portrait;
          margin: 0;
        }
      `}} />

      {/* School Header */}
      {school.useFullHeaderImage && school.fullHeaderUrl ? (
        <div className="mb-6 border-b-4 border-double border-black pb-2" style={{ borderColor: '#000000' }}>
          <img 
            referrerPolicy="no-referrer"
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
          <div className={cn(
            "flex w-full gap-4",
            (layout?.logoPosition || 'left') === 'center' ? "flex-col items-center" :
            (layout?.logoPosition || 'left') === 'right' ? "flex-row-reverse items-center" : "flex-row items-center",
            header.alignment === 'center' ? "items-center" : "items-start"
          )}>
            {school.logoUrl && (
              <img 
                referrerPolicy="no-referrer"
                src={school.logoUrl} 
                alt="Logo" 
                style={{ width: `${header.logoSize}px`, height: 'auto' }}
                className="print:block"
              />
            )}
            <div className={cn(
              "flex-1 w-full",
              ((layout?.logoPosition || 'left') === 'center' || header.alignment === 'center') ? "text-center" : "text-left"
            )}>
              <div style={{ fontSize: `${header.fontSizeKab}px` }} className="font-bold uppercase leading-tight">
                PEMERINTAH {school.kabupaten}
              </div>
              <div style={{ fontSize: `${header.fontSizeDinas}px` }} className="font-bold uppercase leading-tight text-blue-900 print:text-black">
                DINAS PENDIDIKAN DAN KEBUDAYAAN
              </div>
              <div style={{ fontSize: `${header.fontSizeSchool}px` }} className="font-black uppercase leading-tight text-blue-950 print:text-black">
                {school.schoolName}
              </div>
              <div style={{ fontSize: `${header.fontSizeAddress}px` }} className="text-gray-600 print:text-black italic mt-1">
                {school.address} - Kodepos {school.zipCode}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="text-center mb-8">
        <h2 className="text-xl font-bold uppercase underline decoration-2 underline-offset-4">SURAT KETERANGAN KELAKUAN BAIK</h2>
        <p className="text-sm font-medium">Nomor: {content.letterNumber}</p>
      </div>

      <div className="space-y-6 text-justify mb-8" style={{ fontSize: `${layout.fontSize}pt`, lineHeight: 1.6 }}>
        <p>{content.openingText}</p>

        <div className="mx-auto w-[85%] space-y-3 my-8">
          <div className="flex">
            <span className="w-40 shrink-0">Nama Lengkap</span>
            <span className="mr-2">:</span>
            <span className="font-bold uppercase">{student.name}</span>
          </div>
          <div className="flex">
            <span className="w-40 shrink-0">NISN</span>
            <span className="mr-2">:</span>
            <span className="font-bold">{student.nisn}</span>
          </div>
          <div className="flex">
            <span className="w-40 shrink-0">NIPD</span>
            <span className="mr-2">:</span>
            <span className="font-bold">{student.nipd || '-'}</span>
          </div>
          <div className="flex">
            <span className="w-40 shrink-0">Tempat, Tanggal Lahir</span>
            <span className="mr-2">:</span>
            <span className="uppercase">{student.birthPlace}, {student.birthDate}</span>
          </div>
        </div>

        <p>
          Berdasarkan catatan yang ada pada kami, bahwa nama yang tersebut di atas selama menjadi siswa/i di 
          <span className="font-bold"> {school.schoolName}</span> berkelakuan baik dan tidak pernah terlibat dengan 
          masalah hukum atau narkoba, serta selalu mentaati peraturan yang berlaku di sekolah.
        </p>

        <p>{content.closingText}</p>
      </div>

      {/* TTD SECTION & QR CODE */}
      <div className="flex justify-between items-end mt-16 px-8">
        {/* QR Code Verification */}
        {layout?.showQrCode !== false ? (
          <div className="flex flex-col items-center text-center gap-1.5" style={{ minWidth: '100px' }}>
            <QRCodeSVG 
              value={qrValue} 
              size={72} 
              level="M" 
            />
            <span className="text-[9px] text-gray-400 leading-tight">
              Verifikasi SKKB<br />NISN: {student.nisn}
            </span>
          </div>
        ) : (
          <div style={{ minWidth: '100px' }}></div>
        )}

        {/* Signature */}
        <div className="w-64 text-center select-none">
          <div className="space-y-1">
            <p className="text-sm">{content.place}, {formatIndonesianDate(content.date) || school.headerSettings?.date || '-'}</p>
            <p className="text-sm font-bold">Kepala Sekolah,</p>
          </div>
          
          <div className="relative my-2 flex justify-center" style={{ height: `${school.signatureSpace ?? 96}px` }}>
            {school.signatureUrl && (
              <img src={school.signatureUrl} alt="Signature" className="absolute inset-0 h-full w-full object-contain z-10" />
            )}
            {school.stampUrl && (
              <img src={school.stampUrl} alt="Stamp" className="absolute -left-8 inset-y-0 h-full w-32 object-contain opacity-85 mix-blend-multiply z-20" />
            )}
          </div>
          
          <div className="space-y-1">
            <div className="w-fit mx-auto mt-6">
              <p className="text-base font-bold uppercase underline">{school.principalName || '-'}</p>
            </div>
            <p className="text-xs mt-1">NIP. {school.principalNip || '-'}</p>
          </div>
        </div>
      </div>
    </div>
  );
});
