import React, { useState, useEffect, useRef } from 'react';
import { useCollection, useDocument } from 'react-firebase-hooks/firestore';
import { query, orderBy } from 'firebase/firestore';
import { db, getUserCollection, getUserDoc } from '../lib/firebase';
import { Student, SchoolConfig, SKNRConfig } from '../types';
import { SKNRTemplate } from './PrintSKNR';
import { Printer, Loader2, Search, CheckCircle2, Circle, FileText, ExternalLink, Download, RefreshCw, Archive } from 'lucide-react';
import { cn, safeGeneratePDF, generateBulkPDFsToZip } from '../lib/utils';
import { addActivityLog } from '../lib/activity';
import { useLocation, useSearchParams } from 'react-router-dom';
import { GoogleDriveUploadButton } from '../components/GoogleDriveUploadButton';
import { useKeyboardShortcut } from '../hooks/useKeyboardShortcut';

export function BulkPrintSKNR() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const isRaw = location.pathname.startsWith('/print/sknr-bulk');
  const idsFromUrl = searchParams.get('ids')?.split(',') || [];

  const [studentsValue, loading] = useCollection(query(getUserCollection('students'), orderBy('name', 'asc')));
  const [schoolDoc, schoolLoading] = useDocument(getUserDoc('settings', 'school'));
  const [sknrDoc, sknrLoading] = useDocument(getUserDoc('settings', 'sknr'));

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set(idsFromUrl));
  const [searchTerm, setSearchTerm] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);
  const pdfExportRef = useRef<HTMLDivElement>(null);

  // States for user-controlled letter parameters
  const [letterNumber, setLetterNumber] = useState('');
  const [parentName, setParentName] = useState('');
  const [letterDate, setLetterDate] = useState('');
  const [placeName, setPlaceName] = useState('');

  const students = (studentsValue?.docs.map(doc => ({ id: doc.id, ...doc.data() } as Student)) || []).filter(s => s.isDraft !== true);
  const school = schoolDoc?.data() as SchoolConfig;
  const sknrConfig = sknrDoc?.data() as SKNRConfig;

  // Initialize and load configurations
  useEffect(() => {
    if (school) {
      if (!placeName) {
        setPlaceName(sknrConfig?.placeName || (school.kabupaten ? (school.kabupaten.toLowerCase().includes('kabupaten') ? school.kabupaten : `Kabupaten ${school.kabupaten}`) : 'Kabupaten Bogor'));
      }
      if (!letterDate) {
        if (sknrConfig?.letterDate) {
          setLetterDate(sknrConfig.letterDate);
        } else {
          const d = new Date();
          const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
          setLetterDate(`${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`);
        }
      }
      if (!letterNumber) {
        setLetterNumber(sknrConfig?.letterNumber || `400.3.11 / 129-${school.npsn || '20201367'}/2026`);
      }
    }
  }, [school, sknrConfig]);

  // Sync parameters from URL query when opened in a new tab (raw print)
  useEffect(() => {
    if (isRaw) {
      const params = new URLSearchParams(window.location.search);
      const urlNum = params.get('letterNumber');
      const urlP = params.get('parentName');
      const urlDate = params.get('letterDate');
      const urlPlace = params.get('placeName');

      if (urlNum) setLetterNumber(urlNum);
      if (urlP) setParentName(urlP);
      if (urlDate) setLetterDate(urlDate);
      if (urlPlace) setPlaceName(urlPlace);
    }
  }, [isRaw]);

  useEffect(() => {
    if (idsFromUrl.length > 0) {
      setSelectedIds(new Set(idsFromUrl));
    }
  }, [searchParams.get('ids')]);

  useEffect(() => {
    if (isRaw && !loading && !schoolLoading && school && selectedIds.size > 0) {
      const timer = setTimeout(() => {
        window.print();
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [isRaw, loading, schoolLoading, school, selectedIds.size]);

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

  const paperSizeLayout = sknrConfig?.layout?.paperSize || 'A4';

  const renderedTemplates = React.useMemo(() => {
    if (!school) return null;
    return selectedStudents.map((student, idx) => (
      <div key={student.id} className={cn("relative break-inside-avoid bg-white", idx > 0 ? "break-before-page" : "mt-0")}>
        <SKNRTemplate 
          student={student} 
          school={school} 
          letterNumber={letterNumber} 
          parentName={parentName} 
          letterDate={letterDate} 
          placeName={placeName} 
        />
      </div>
    ));
  }, [selectedStudents, school, letterNumber, parentName, letterDate, placeName]);

  const pdfOptions = {
    margin: 0,
    filename: `SKNR_Masal_${new Date().toLocaleDateString('id-ID')}.pdf`,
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
      format: (paperSizeLayout === 'F4' ? [215, 330] : paperSizeLayout === 'Letter' ? 'letter' : 'a4') as string | [number, number], 
      orientation: 'portrait' as const,
      compress: true
    },
    pagebreak: { mode: 'css' as const, before: '.break-before-page' }
  };

  const handleDownloadPDF = async () => {
    if (!pdfExportRef.current || selectedStudents.length === 0) return;
    
    setIsExporting(true);
    addActivityLog(
      'PRINT_SKNR_BULK',
      'print',
      `Mengunduh PDF SKNR Massal`,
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
    if (!pdfExportRef.current || selectedStudents.length === 0) return;
    setIsExportingZip(true);
    addActivityLog(
      'PRINT_SKNR_BULK',
      'print',
      `Mengunduh ZIP SKNR Massal`,
      `Sebanyak ${selectedStudents.length} siswa.`
    );
    
    const zipOptions = {
      ...pdfOptions,
      pagebreak: { mode: 'css' as const }
    };
    
    const filenames = selectedStudents.map(student => `SKNR_${student.name.replace(/\s+/g, '_')}.pdf`);
    
    try {
      await generateBulkPDFsToZip(
        pdfExportRef.current,
        filenames,
        zipOptions,
        `SKNR_Individu_Masal_${new Date().toISOString().split('T')[0]}.zip`,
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

  const handlePrint = () => {
    if (selectedStudents.length > 0) {
      addActivityLog(
        'PRINT_SKNR_BULK',
        'print',
        `Mencetak SKNR Massal`,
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

  const handleOpenNewTab = () => {
    const params = new URLSearchParams({
      ids: Array.from(selectedIds).join(','),
      letterNumber,
      parentName,
      letterDate,
      placeName
    }).toString();

    window.open(`/print/sknr-bulk?${params}`, '_blank');
  };

  if (loading || schoolLoading || sknrLoading) return (
    <div className="flex h-64 items-center justify-center text-gray-400">
      <Loader2 className="h-8 w-8 animate-spin" />
    </div>
  );

  if (isRaw) {
    return (
      <div ref={printRef} className="bg-white block">
        {selectedStudents.map((student, idx) => (
          <div key={student.id} className={cn("relative break-before-page break-inside-avoid bg-white", idx === 0 ? "mt-0" : "")}>
            {school ? (
              <SKNRTemplate 
                student={student} 
                school={school} 
                letterNumber={letterNumber} 
                parentName={parentName} 
                letterDate={letterDate} 
                placeName={placeName} 
              />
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
          <h1 className="text-3xl font-black tracking-tight text-gray-900 uppercase">Input & Cetak SKNR Masal</h1>
          <p className="text-gray-500 font-medium">Pilih siswa yang ingin dicetak SKNR-nya.</p>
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
            filename={`SKNR_Masal_${new Date().toLocaleDateString('id-ID').replace(/\//g, '-')}.pdf`}
            pdfOptions={pdfOptions}
            studentName="Ekspor Massal SKNR"
            nisn=""
            documentType="SKNR Massal"
            disabled={selectedIds.size === 0}
          />

          <button
            onClick={handleOpenNewTab}
            disabled={selectedIds.size === 0}
            className={cn(
              "flex items-center gap-2 rounded-lg border bg-white px-4 py-2 text-sm font-bold text-gray-700 hover:bg-gray-50 shadow-sm transition-all",
              selectedIds.size === 0 && "opacity-50 pointer-events-none"
            )}
          >
            <ExternalLink className="h-4 w-4" />
            Tab Baru
          </button>

          <button 
            disabled={selectedIds.size === 0}
            onClick={handlePrint}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2 font-bold text-white shadow-lg transition-all hover:bg-blue-700 active:scale-95 disabled:opacity-50"
          >
            <Printer className="h-5 w-5" />
            Cetak ({selectedIds.size})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 print:block lg:grid-cols-12">
        {/* Editor controls & list on the left */}
        <div className="lg:col-span-4 space-y-6 print:hidden" data-html2canvas-ignore>
          {/* Quick Settings */}
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-5">
            <h2 className="text-sm font-bold text-gray-950 uppercase tracking-wider border-b pb-2">Pengaturan Redaksi SKNR</h2>
            
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Nomor Surat</label>
              <input
                type="text"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 timeline-none outline-none"
                value={letterNumber}
                onChange={e => setLetterNumber(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Tempat Penerbitan</label>
              <input
                type="text"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 timeline-none outline-none"
                value={placeName}
                onChange={e => setPlaceName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Tanggal Cetak Surat</label>
              <input
                type="text"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 timeline-none outline-none"
                value={letterDate}
                onChange={e => setLetterDate(e.target.value)}
              />
            </div>

            <button
              onClick={() => {
                setLetterNumber(`400.3.11 / 129-${school?.npsn || '20201367'}/2026`);
                setPlaceName(school?.kabupaten ? (school.kabupaten.toLowerCase().includes('kabupaten') ? school.kabupaten : `Kabupaten ${school.kabupaten}`) : 'Kabupaten Bogor');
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

          {/* Student selection container */}
          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <div className="mb-4 relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input 
                type="text" 
                placeholder="Cari nama atau NISN..." 
                className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-4 text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="max-h-[350px] space-y-1 overflow-y-auto pr-2 custom-scrollbar">
              {filteredStudents.length === 0 ? (
                <div className="p-8 text-center text-xs font-medium text-gray-400">Siswa tidak ditemukan</div>
              ) : filteredStudents.map((s) => (
                <button
                  key={s.id}
                  onClick={() => toggleSelect(s.id!)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-xl px-4 py-3 transition-all",
                    selectedIds.has(s.id!) ? "bg-blue-50 text-blue-700 ring-2 ring-blue-600/10" : "hover:bg-gray-50 text-gray-600"
                  )}
                >
                  <div className="text-left overflow-hidden">
                    <p className="text-sm font-black uppercase leading-tight truncate max-w-[150px]">
                      {s.name}
                    </p>
                    <p className="text-[10px] font-mono text-gray-400">NISN: {s.nisn}</p>
                  </div>
                  {selectedIds.has(s.id!) ? (
                    <CheckCircle2 className="h-5 w-5 text-blue-600 shrink-0" />
                  ) : (
                    <Circle className="h-5 w-5 text-gray-300 shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Preview Area */}
        <div className="lg:col-span-8">
          {selectedIds.size === 0 ? (
            <div className="flex flex-col items-center justify-center py-32 rounded-3xl border-2 border-dashed border-gray-100 bg-gray-50/30 text-center animate-in fade-in zoom-in-95 print:hidden">
              <div className="rounded-full bg-white p-6 shadow-xl mb-6">
                <FileText className="h-16 w-16 text-gray-200" />
              </div>
              <h3 className="text-xl font-bold text-gray-500">Belum ada siswa terpilih</h3>
              <p className="max-w-xs text-sm text-gray-400 mt-2">Pilih daftar siswa di sebelah kiri untuk melihat pratinjau SKNR yang akan dicetak.</p>
            </div>
          ) : (
              <div ref={printRef} className="space-y-8 flex flex-col items-center p-8 rounded-3xl border print:border-none print:p-0 print:bg-white print:hidden" style={{ backgroundColor: 'rgba(243, 244, 246, 0.1)' }}>
                <div className="mb-4 text-xs font-bold uppercase tracking-widest text-blue-500 print:hidden px-4 py-2 rounded-full border border-blue-100 shadow-sm" style={{ backgroundColor: 'rgba(239, 246, 255, 1)' }} data-html2canvas-ignore>
                  Pratinjau Dokumen ({selectedIds.size} Lembar)
                </div>
                {selectedStudents.map((student, idx) => (
                  <div key={student.id} className={cn("relative shadow-2xl print:shadow-none bg-white break-before-page break-inside-avoid", idx > 0 ? "mt-8 print:mt-0" : "")}>
                    {school ? (
                      <SKNRTemplate 
                        student={student} 
                        school={school} 
                        letterNumber={letterNumber} 
                        parentName={parentName} 
                        letterDate={letterDate} 
                        placeName={placeName} 
                      />
                    ) : (
                      <div className="p-8 text-red-500">Mohon lengkapi pengaturan sekolah.</div>
                    )}
                    <div className="preview-only absolute -top-6 -right-6 h-12 w-12 flex items-center justify-center rounded-full bg-white shadow-xl text-xs font-black text-gray-900 ring-4 ring-gray-100 print:hidden" data-html2canvas-ignore>
                      {idx + 1}
                    </div>
                  </div>
                ))}
              </div>
          )}
        </div>
      </div>

      {/* Hidden container specifically for clean combined PDF export */}
      <div className="fixed left-0 top-0 w-0 h-0 overflow-hidden pointer-events-none print:static print:w-auto print:h-auto print:overflow-visible print:pointer-events-auto" data-html2canvas-ignore="true">
        <div 
          ref={pdfExportRef} 
          className="bg-white block"
          style={{ width: paperSizeLayout === 'F4' || paperSizeLayout === 'Letter' ? '816px' : '794px' }}
        >
          {renderedTemplates}
        </div>
      </div>
    </div>
  );
}
