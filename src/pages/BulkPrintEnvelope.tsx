import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { useCollection, useDocument } from 'react-firebase-hooks/firestore';
import { query, orderBy } from 'firebase/firestore';
import { db, getUserCollection, getUserDoc } from '../lib/firebase';
import { Student, SchoolConfig, EnvelopeConfig } from '../types';
import { ChevronLeft, Printer, Download, Search, Loader2, FileJson, ExternalLink, Archive } from 'lucide-react';
import { useRef, useState, useEffect, forwardRef, useMemo } from 'react';
import { cn, safeGeneratePDF, generateBulkPDFsToZip } from '../lib/utils';

import { DEFAULT_ENVELOPE_CONFIG } from './PrintEnvelope';
import { addActivityLog } from '../lib/activity';
import { useKeyboardShortcut } from '../hooks/useKeyboardShortcut';

export function BulkPrintEnvelope() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const idsFromUrl = searchParams.get('ids')?.split(',') || [];
  
  const [studentsSnapshot, loading] = useCollection(
    query(getUserCollection('students'), orderBy('name', 'asc'))
  );
  const [schoolDoc, schoolLoading] = useDocument(getUserDoc('settings', 'school'));
  const [envDoc, envLoading] = useDocument(getUserDoc('settings', 'envelope'));
  
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set(idsFromUrl));
  const [searchTerm, setSearchTerm] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);
  const pdfExportRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const isRaw = location.pathname.startsWith('/print/envelope-bulk');

  const students = studentsSnapshot?.docs.map(doc => ({ id: doc.id, ...doc.data() } as Student)) || [];
  const school = schoolDoc?.data() as SchoolConfig;
  const envelope = (envDoc?.data() as EnvelopeConfig) || DEFAULT_ENVELOPE_CONFIG;

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.nisn.includes(searchTerm)
  );

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredStudents.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredStudents.map(s => s.id!)));
    }
  };

  const selectedStudents = students.filter(s => selectedIds.has(s.id!));

  const renderedTemplates = useMemo(() => {
    if (!school || !envelope) return null;
    return selectedStudents.map((student, idx) => (
      <div key={student.id} className={cn("relative break-inside-avoid bg-white", idx > 0 ? "break-before-page" : "mt-0")}>
        <EnvelopeTemplate student={student} school={school} config={envelope} />
      </div>
    ));
  }, [selectedStudents, school, envelope]);

  useEffect(() => {
    if (isRaw && !loading && !schoolLoading && !envLoading && school && envelope && selectedIds.size > 0) {
      const timer = setTimeout(() => {
        window.print();
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [isRaw, loading, schoolLoading, envLoading, school, envelope, selectedIds.size]);

  const handleDownloadPDF = async () => {
    if (!pdfExportRef.current || selectedStudents.length === 0) return;
    
    setIsExporting(true);
    const element = pdfExportRef.current;
    
    const opt = {
      margin: 0,
      filename: `Amplop_Masal_${new Date().toLocaleDateString('id-ID')}.pdf`,
      image: { type: 'jpeg' as const, quality: 1.0 },
      html2canvas: { 
        scale: 2, 
        useCORS: true, 
        logging: false,
        letterRendering: true,
        backgroundColor: '#ffffff'
      },
      jsPDF: { 
        unit: 'mm', 
        format: envelope.layout.paperSize === '230x110' ? ([230, 110] as [number, number]) : (envelope.layout.paperSize as any),
        orientation: envelope.layout.orientation,
        compress: true
      },
      pagebreak: { mode: 'css' as const, before: '.break-before-page' }
    };
    
    try {
      await safeGeneratePDF(element, opt);
    } catch (err) {
      console.error(err);
      alert('Gagal mendownload PDF');
    } finally {
      setIsExporting(false);
    }
  };

  const [isExportingZip, setIsExportingZip] = useState(false);
  const [zipProgress, setZipProgress] = useState<{ current: number, total: number } | null>(null);

  const handleDownloadZIP = async () => {
    if (!pdfExportRef.current || selectedStudents.length === 0) return;
    setIsExportingZip(true);
    
    const zipOptions = {
      margin: 0,
      image: { type: 'jpeg' as const, quality: 1.0 },
      html2canvas: { 
        scale: 2, 
        useCORS: true, 
        logging: false,
        letterRendering: true,
        backgroundColor: '#ffffff'
      },
      jsPDF: { 
        unit: 'mm', 
        format: envelope.layout.paperSize === '230x110' ? ([230, 110] as [number, number]) : (envelope.layout.paperSize as any),
        orientation: envelope.layout.orientation,
        compress: true
      },
      pagebreak: { mode: 'css' as const }
    };
    
    const filenames = selectedStudents.map(student => `Amplop_${student.name.replace(/\s+/g, '_')}.pdf`);
    
    try {
      await generateBulkPDFsToZip(
        pdfExportRef.current,
        filenames,
        zipOptions,
        `Amplop_Individu_Masal_${new Date().toISOString().split('T')[0]}.zip`,
        (current, total) => setZipProgress({ current, total })
      );
    } catch (err) {
      console.error(err);
      alert('Gagal mendownload ZIP');
    } finally {
      setIsExportingZip(false);
      setZipProgress(null);
    }
  };

  const handleOpenNewTab = () => {
    const params = new URLSearchParams({
      ids: Array.from(selectedIds).join(',')
    }).toString();
    window.open(`/print/envelope-bulk?${params}`, '_blank');
  };

  const handlePrint = () => {
    if (selectedStudents.length > 0) {
      addActivityLog(
        'PRINT_ENVELOPE_BULK',
        'print',
        `Mencetak Amplop Massal`,
        `Sebanyak ${selectedStudents.length} siswa.`
      );
    }
    handleOpenNewTab();
  };

  useKeyboardShortcut(['ctrl', 'p'], (e) => {
    e.preventDefault();
    if (selectedIds.size > 0) {
      handlePrint();
    }
  });

  useKeyboardShortcut(['ctrl', 's'], (e) => {
    e.preventDefault();
    if (selectedIds.size > 0 && !isExportingZip) {
      handleDownloadZIP();
    }
  });

  const idsParam = Array.from(selectedIds).join(',');

  if (isRaw) {
    return (
      <div ref={printRef} className="mx-auto space-y-8 flex flex-col items-center bg-white">
        {selectedStudents.map((student, idx) => (
          <div key={student.id} className={cn(
            "print:m-0 bg-white",
            idx > 0 && "break-before-page"
          )}>
            <EnvelopeTemplate student={student} school={school} config={envelope} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="sticky top-0 z-20 flex items-center justify-between border-b bg-white/80 px-6 py-4 backdrop-blur-md print:hidden" data-html2canvas-ignore>
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="rounded-full p-2 hover:bg-gray-100 transition-colors">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <h1 className="text-xl font-bold text-gray-900">Cetak Amplop Masal</h1>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="relative mr-4">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Cari nama/NISN..."
              className="w-64 rounded-lg border border-gray-200 py-2 pl-10 pr-4 text-sm outline-none ring-blue-500 transition-all focus:ring-2"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <button 
            disabled={selectedIds.size === 0 || isExporting}
            onClick={handleDownloadPDF}
            className="flex items-center gap-2 rounded-lg border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-bold text-orange-700 hover:bg-orange-100 shadow-sm transition-all disabled:opacity-50 hover:cursor-pointer"
          >
            {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {isExporting ? 'Proses...' : `PDF (${selectedIds.size})`}
          </button>

          <button 
            disabled={selectedIds.size === 0 || isExportingZip || isExporting}
            onClick={handleDownloadZIP}
            className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-bold text-blue-700 hover:bg-blue-100 shadow-sm transition-all disabled:opacity-50 hover:cursor-pointer"
          >
            {isExportingZip ? <Loader2 className="h-4 w-4 animate-spin" /> : <Archive className="h-4 w-4" />}
            {isExportingZip 
              ? (zipProgress ? `Zip (${zipProgress.current}/${zipProgress.total})...` : 'Proses ZIP...') 
              : `ZIP (${selectedIds.size})`}
          </button>

          <a 
            href={selectedIds.size > 0 ? `/print/envelope-bulk?ids=${idsParam}` : '#'}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "flex items-center gap-2 rounded-lg border bg-white px-4 py-2 text-sm font-bold text-gray-700 hover:bg-gray-50 shadow-sm transition-all",
              selectedIds.size === 0 && "opacity-50 pointer-events-none"
            )}
          >
            <ExternalLink className="h-4 w-4" />
            Tab Baru
          </a>

          <button 
            disabled={selectedIds.size === 0}
            onClick={handlePrint}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2 text-sm font-bold text-white shadow-md transition-all hover:bg-blue-700 hover:shadow-lg active:scale-95 disabled:bg-gray-300"
          >
            <Printer className="h-4 w-4" />
            Cetak ({selectedIds.size})
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden p-6 gap-6">
        {/* Student Selector Sidebar */}
        <div className="w-80 overflow-y-auto rounded-2xl border bg-white p-4 shadow-sm print:hidden" data-html2canvas-ignore>
          <div className="mb-4 flex items-center justify-between border-b pb-4">
            <span className="text-sm font-bold text-gray-700">{selectedIds.size} Terpilih</span>
            <button onClick={toggleSelectAll} className="text-xs font-semibold text-blue-600 hover:underline">
              {selectedIds.size === filteredStudents.length ? 'Batal Semua' : 'Pilih Semua'}
            </button>
          </div>
          
          <div className="space-y-1">
            {loading || schoolLoading || envLoading ? (
              <div className="py-8 text-center text-gray-400">Loading data...</div>
            ) : filteredStudents.map(student => (
              <label 
                key={student.id} 
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-lg p-3 transition-all hover:bg-gray-50",
                  selectedIds.has(student.id!) && "bg-blue-50/50 ring-1 ring-blue-100"
                )}
              >
                <input 
                  type="checkbox" 
                  className="h-4 w-4 rounded border-gray-300 text-blue-600 accent-blue-600"
                  checked={selectedIds.has(student.id!)}
                  onChange={() => toggleSelect(student.id!)}
                />
                <div className="flex-1 overflow-hidden">
                  <div className="truncate text-sm font-bold text-gray-900">{student.name}</div>
                  <div className="text-[10px] text-gray-500">{student.nisn}</div>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Preview Area */}
        <div className="flex-1 overflow-y-auto rounded-2xl border border-dashed p-8 shadow-inner print:p-0 print:m-0 print:border-none print:shadow-none print:bg-white print:overflow-visible" style={{ backgroundColor: 'rgba(243, 244, 246, 0.5)' }}>
          {selectedStudents.length === 0 ? (
            <div className="flex h-full items-center justify-center text-gray-400">
              Pilih siswa di sebelah kiri untuk melihat pratinjau.
            </div>
          ) : (
            <div ref={printRef} className="mx-auto space-y-8 flex flex-col items-center">
              {renderedTemplates}
            </div>
          )}
        </div>
      </div>

      {/* Hidden container specifically for clean combined PDF export */}
      <div className="fixed left-0 top-0 w-0 h-0 overflow-hidden pointer-events-none" data-html2canvas-ignore="true">
        <div 
          ref={pdfExportRef} 
          className="bg-white block"
          style={{ width: envelope?.layout?.paperSize === '230x110' ? '869px' : (envelope?.layout?.paperSize === 'A4' ? '794px' : '816px') }}
        >
          {renderedTemplates}
        </div>
      </div>
    </div>
  );
}

const EnvelopeTemplate = ({ student, school, config }: { student: Student; school: SchoolConfig; config: EnvelopeConfig }) => {
  const header = school.headerSettings || {
    fontSizeKab: 14,
    fontSizeDinas: 16,
    fontSizeSchool: 24,
    fontSizeAddress: 12,
    fontFamily: 'sans-serif',
    alignment: 'center',
    logoSize: 96
  };

  const paperWidth = config.layout.paperSize === '230x110' ? '230mm' : (config.layout.paperSize === 'A4' ? '210mm' : '215mm');
  const paperHeight = config.layout.paperSize === '230x110' ? '110mm' : (config.layout.paperSize === 'A4' ? '297mm' : '330mm');

  return (
    <div 
      className={cn(
        "bg-white shadow-2xl border print:shadow-none print:border-none print:m-0 overflow-hidden break-inside-avoid relative",
        !config.layout.useColor && "print:grayscale"
      )}
      style={{ 
        width: config.layout.orientation === 'landscape' ? paperWidth : paperHeight,
        height: config.layout.orientation === 'landscape' ? paperHeight : paperWidth,
        padding: `${config.layout.margins.top}mm ${config.layout.margins.right}mm ${config.layout.margins.bottom}mm ${config.layout.margins.left}mm`,
        fontFamily: config.layout.fontFamily,
        boxSizing: 'border-box',
        color: '#000000',
        backgroundColor: '#ffffff'
      }}
    >
      <style dangerouslySetInnerHTML={{ __html: `
        @page {
          size: ${config.layout.paperSize === '230x110' ? '230mm 110mm' : config.layout.paperSize} ${config.layout.orientation};
          margin: 0;
        }
      `}} />

      {/* School Header */}
      {school.useEnvelopeHeaderImage && school.envelopeHeaderUrl ? (
        <div 
          style={{ 
            height: `${config.layout.fullHeaderHeight}mm`,
            marginTop: `${config.layout.headerMarginTop ?? 0}mm`,
            marginBottom: `${config.layout.headerMarginBottom ?? 6}mm`,
            marginLeft: `${config.layout.headerMarginLeft ?? 0}mm`,
            width: `${config.layout.headerWidthPercent ?? 100}%`,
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
            height: `${config.layout.fullHeaderHeight}mm`,
            marginTop: `${config.layout.headerMarginTop ?? 0}mm`,
            marginBottom: `${config.layout.headerMarginBottom ?? 6}mm`,
            marginLeft: `${config.layout.headerMarginLeft ?? 0}mm`,
            width: `${config.layout.headerWidthPercent ?? 100}%`,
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
          (config.layout.logoPosition || 'left') === 'center' ? "flex-col items-center" :
          (config.layout.logoPosition || 'left') === 'right' ? "flex-row-reverse items-center" : "flex-row items-center",
          header.alignment === 'center' ? "items-center" : "items-start"
        )} style={{ borderColor: '#000000' }}>
          <div className={cn(
            "flex w-full gap-4",
            (config.layout.logoPosition || 'left') === 'center' ? "flex-col items-center" :
            (config.layout.logoPosition || 'left') === 'right' ? "flex-row-reverse items-center" : "flex-row items-center",
            header.alignment === 'center' ? "items-center" : "items-start"
          )}>
            {config.layout.showLogo && school.logoUrl && (
              <img 
                referrerPolicy="no-referrer"
                src={school.logoUrl} 
                alt="Logo" 
                style={{ width: `${config.layout.logoSize}px`, height: 'auto' }}
                className="print:block"
              />
            )}
            <div className={cn(
              "flex-1 w-full",
              ((config.layout.logoPosition || 'left') === 'center' || header.alignment === 'center') ? "text-center" : "text-left"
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
          top: `${config.recipient.paddingTop}mm`,
          left: `${config.recipient.paddingLeft}mm`,
          boxSizing: 'border-box'
        }}
      >
        <div className="w-full">
           <div className="pl-4 py-2 text-left">
              <p style={{ fontSize: `${config.layout.fontSize}px` }} className="uppercase font-bold text-gray-700 mb-1 leading-tight">Kepada Yth.</p>
              <h2 style={{ fontSize: `${config.recipient.fontSize}px` }} className="font-bold uppercase border-b border-black pb-1 mb-2 inline-block whitespace-nowrap">
                {student.name}
              </h2>
              <p style={{ fontSize: `${config.layout.fontSize}px` }} className="font-mono leading-tight">No. Peserta: <span className="font-bold">{student.examNumber || '-'}</span></p>
              <p style={{ fontSize: `${config.layout.fontSize}px` }} className="font-mono leading-tight">NISN: <span className="font-bold">{student.nisn}</span></p>
              {student.nipd && <p style={{ fontSize: `${config.layout.fontSize}px` }} className="font-mono leading-tight">NIPD: <span className="font-bold">{student.nipd}</span></p>}
           </div>
        </div>
      </div>
    </div>
  );
};
