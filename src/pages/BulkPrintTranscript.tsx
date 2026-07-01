import React, { useState, useEffect, useRef } from 'react';
import { useCollection, useDocument } from 'react-firebase-hooks/firestore';
import { query, orderBy } from 'firebase/firestore';
import { db, getUserCollection, getUserDoc } from '../lib/firebase';
import { Student, SchoolConfig, GraduationConfig, TranscriptConfig } from '../types';
import { TranscriptTemplate } from './PrintTranscript';
import { Printer, Loader2, Search, CheckCircle2, Circle, FileText, ExternalLink, Download, Archive } from 'lucide-react';
import { cn, safeGeneratePDF, generateBulkPDFsToZip } from '../lib/utils';
import { addActivityLog } from '../lib/activity';
import { useLocation, useSearchParams } from 'react-router-dom';
import { GoogleDriveUploadButton } from '../components/GoogleDriveUploadButton';
import { useKeyboardShortcut } from '../hooks/useKeyboardShortcut';

export function BulkPrintTranscript() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const isRaw = location.pathname.startsWith('/print/transcript-bulk');
  const idsFromUrl = searchParams.get('ids')?.split(',') || [];

  const [studentsValue, loading] = useCollection(query(getUserCollection('students'), orderBy('name', 'asc')));
  const [schoolDoc, schoolLoading] = useDocument(getUserDoc('settings', 'school'));
  const [transDoc, transLoading] = useDocument(getUserDoc('settings', 'transcript'));
  const [gradDoc, gradLoading] = useDocument(getUserDoc('settings', 'graduation'));

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set(idsFromUrl));
  const [searchTerm, setSearchTerm] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);
  const pdfExportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (idsFromUrl.length > 0) {
      setSelectedIds(new Set(idsFromUrl));
    }
  }, [searchParams.get('ids')]);

  const students = (studentsValue?.docs.map(doc => ({ id: doc.id, ...doc.data() } as Student)) || []).filter(s => s.isDraft !== true);
  const school = schoolDoc?.data() as SchoolConfig;
  const transcript = transDoc?.data() as TranscriptConfig;
  const grad = gradDoc?.data() as GraduationConfig;

  useEffect(() => {
    if (isRaw && !loading && !schoolLoading && !transLoading && !gradLoading && school && transcript && grad && selectedIds.size > 0) {
      const timer = setTimeout(() => {
        window.print();
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [isRaw, loading, schoolLoading, transLoading, gradLoading, school, transcript, grad, selectedIds.size]);

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.nisn.includes(searchTerm)
  );

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const selectAll = () => {
    setSelectedIds(new Set(students.map(s => s.id!)));
  };

  const deselectAll = () => {
    setSelectedIds(new Set());
  };

  const selectedStudents = students.filter(s => selectedIds.has(s.id!));

  const layout = transcript?.layout || { paperSize: 'A4', orientation: 'portrait' };

  const renderedTemplates = React.useMemo(() => {
    if (!school || !transcript) return null;
    return selectedStudents.map((student, idx) => (
      <div key={student.id} className={cn("relative break-before-page break-inside-avoid bg-white")}>
        <TranscriptTemplate student={student} school={school} transcript={transcript} grad={grad} />
      </div>
    ));
  }, [selectedStudents, school, transcript, grad]);

  const renderedPreviewTemplates = React.useMemo(() => {
    if (!school || !transcript) return null;
    return selectedStudents.map((student, idx) => (
      <div key={student.id} className={cn("relative shadow-2xl print:shadow-none bg-white break-before-page break-inside-avoid", idx > 0 ? "" : "")}>
        <TranscriptTemplate student={student} school={school} transcript={transcript} grad={grad} />
        <div className="preview-only absolute -top-6 -right-6 h-12 w-12 flex items-center justify-center rounded-full bg-white shadow-xl text-xs font-black text-gray-900 ring-4 ring-gray-100 print:hidden" data-html2canvas-ignore>
          {idx + 1}
        </div>
      </div>
    ));
  }, [selectedStudents, school, transcript, grad]);

  const pdfOptions = {
    margin: 0,
    filename: `Transkrip_Masal_${new Date().toLocaleDateString('id-ID')}.pdf`,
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
      format: (layout.paperSize === 'F4' ? [215, 330] : 'a4') as string | [number, number], 
      orientation: (layout.orientation || 'portrait') as 'portrait' | 'landscape',
      compress: true
    },
    pagebreak: { mode: 'css' as const, before: '.break-before-page' }
  };

  const handleDownloadPDF = async () => {
    if (!pdfExportRef.current || selectedStudents.length === 0 || !transcript) return;
    
    setIsExporting(true);
    addActivityLog(
      'PRINT_TRANSCRIPT',
      'print',
      `Mengunduh PDF Transkrip Massal`,
      `Sebanyak ${selectedStudents.length} siswa.`
    );
    const element = pdfExportRef.current;
    
    try {
      await safeGeneratePDF(element, pdfOptions);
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
    if (!pdfExportRef.current || selectedStudents.length === 0 || !transcript) return;
    setIsExportingZip(true);
    addActivityLog(
      'PRINT_TRANSCRIPT',
      'print',
      `Mengunduh ZIP Transkrip Massal`,
      `Sebanyak ${selectedStudents.length} siswa.`
    );
    
    const zipOptions = {
      ...pdfOptions,
      pagebreak: { mode: 'css' as const }
    };
    
    const filenames = selectedStudents.map(student => `Transkrip_${student.name.replace(/\s+/g, '_')}.pdf`);
    
    try {
      await generateBulkPDFsToZip(
        pdfExportRef.current,
        filenames,
        zipOptions,
        `Transkrip_Individu_Masal_${new Date().toISOString().split('T')[0]}.zip`,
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
    window.open(`/print/transcript-bulk?${params}`, '_blank');
  };

  const handlePrint = () => {
    if (selectedStudents.length > 0) {
      addActivityLog(
        'PRINT_TRANSCRIPT',
        'print',
        `Mencetak Transkrip Massal`,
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

  if (loading || schoolLoading || transLoading || gradLoading) return (
    <div className="flex h-64 items-center justify-center text-gray-400">
      <Loader2 className="h-8 w-8 animate-spin" />
    </div>
  );

  if (isRaw) {
    return (
      <div ref={printRef} className="bg-white block">
        {selectedStudents.map((student, idx) => (
          <div key={student.id} className={cn("relative break-before-page break-inside-avoid", idx === 0 ? "mt-0" : "")}>
            {school && transcript ? (
              <TranscriptTemplate student={student} school={school} transcript={transcript} grad={grad} />
            ) : null}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b pb-6 print:hidden md:flex-row md:items-center md:justify-between" data-html2canvas-ignore>
        <div>
          <h1 className="text-3xl font-black tracking-tight text-gray-900">Cetak Transkrip Masal</h1>
          <p className="text-gray-500 font-medium">Pilih siswa yang ingin dicetak transkrip nilainya.</p>
        </div>
        
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center rounded-lg border bg-white p-1 shadow-sm">
            <button onClick={selectAll} className="px-4 py-2 text-xs font-bold uppercase text-gray-600 hover:bg-gray-50 transition-colors">Semua</button>
            <div className="h-4 w-px bg-gray-200" />
            <button onClick={deselectAll} className="px-4 py-2 text-xs font-bold uppercase text-gray-600 hover:bg-gray-50 transition-colors">Kosongkan</button>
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

          <GoogleDriveUploadButton
            elementRef={pdfExportRef}
            filename={`Transkrip_Masal_${new Date().toLocaleDateString('id-ID').replace(/\//g, '-')}.pdf`}
            pdfOptions={pdfOptions}
            studentName="Ekspor Massal Transkrip"
            nisn=""
            documentType="Transkrip Massal"
            disabled={selectedIds.size === 0}
          />

          <a 
            href={selectedIds.size > 0 ? `/print/transcript-bulk?ids=${idsParam}` : '#'}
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
            className="flex items-center gap-2 rounded-lg bg-green-600 px-6 py-2 font-bold text-white shadow-lg transition-all hover:bg-green-700 active:scale-95 disabled:opacity-50 disabled:grayscale disabled:scale-100"
          >
            <Printer className="h-5 w-5" />
            Cetak ({selectedIds.size})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 print:block lg:grid-cols-4">
        <div className="space-y-4 print:hidden lg:col-span-1" data-html2canvas-ignore>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Cari siswa..." 
              className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="max-h-[600px] space-y-2 overflow-y-auto rounded-2xl border bg-white p-3 shadow-sm custom-scrollbar">
            {filteredStudents.length === 0 ? (
              <div className="p-8 text-center text-xs font-medium text-gray-400">Siswa tidak ditemukan</div>
            ) : filteredStudents.map((s) => (
              <button
                key={s.id}
                onClick={() => toggleSelect(s.id!)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg p-3 text-left transition-all",
                  selectedIds.has(s.id!) ? "bg-green-50 ring-1 ring-green-200" : "hover:bg-gray-50 bg-white"
                )}
              >
                {selectedIds.has(s.id!) ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-green-600" />
                ) : (
                  <Circle className="h-5 w-5 shrink-0 text-gray-300" />
                )}
                <div className="overflow-hidden">
                  <p className={cn("truncate text-sm font-bold", selectedIds.has(s.id!) ? "text-green-900" : "text-gray-900")}>
                    {s.name}
                  </p>
                  <p className="text-[10px] font-mono text-gray-400">{s.nisn}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3">
          {selectedIds.size === 0 ? (
            <div className="flex flex-col items-center justify-center py-32 rounded-3xl border-2 border-dashed border-gray-100 bg-gray-50/30 text-center animate-in fade-in zoom-in-95 print:hidden">
              <div className="rounded-full bg-white p-6 shadow-xl mb-6">
                <FileText className="h-16 w-16 text-gray-200" />
              </div>
              <h3 className="text-xl font-bold text-gray-500">Belum ada siswa terpilih</h3>
              <p className="max-w-xs text-sm text-gray-400 mt-2">Pilih daftar siswa di sebelah kiri untuk melihat pratinjau transkrip yang akan dicetak.</p>
            </div>
          ) : (
              <div ref={printRef} className="space-y-8 flex flex-col items-center p-8 rounded-3xl border print:border-none print:p-0 print:bg-white print:hidden" style={{ backgroundColor: 'rgba(243, 244, 246, 0.1)' }}>
                <div className="mb-4 text-xs font-bold uppercase tracking-widest text-green-500 print:hidden px-4 py-2 rounded-full border border-green-100 shadow-sm" style={{ backgroundColor: 'rgba(240, 253, 244, 1)' }} data-html2canvas-ignore>
                  Pratinjau Dokumen ({selectedIds.size} Lembar)
                </div>
                {renderedPreviewTemplates || <div className="p-8 text-red-500">Mohon lengkapi pengaturan sekolah.</div>}
              </div>
          )}
        </div>
      </div>

      {/* Hidden container specifically for clean combined PDF export */}
      <div className="fixed left-0 top-0 w-0 h-0 overflow-hidden pointer-events-none print:static print:w-auto print:h-auto print:overflow-visible print:pointer-events-auto" data-html2canvas-ignore="true">
        <div 
          ref={pdfExportRef} 
          className="bg-white block"
          style={{ width: layout?.paperSize === 'F4' ? '816px' : '794px' }}
        >
          {renderedTemplates}
        </div>
      </div>
    </div>
  );
}
