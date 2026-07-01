import React, { useState, useEffect, useRef } from 'react';
import { useCollection, useDocument } from 'react-firebase-hooks/firestore';
import { query, orderBy } from 'firebase/firestore';
import { db, getUserCollection, getUserDoc } from '../lib/firebase';
import { Student, SchoolConfig, SKNPDConfig } from '../types';
import { SKNPDTemplate } from './PrintSKNPD';
import { Printer, Loader2, Search, CheckCircle2, Circle, FileText, ExternalLink, Download, RefreshCw, Archive } from 'lucide-react';
import { cn, safeGeneratePDF, generateBulkPDFsToZip } from '../lib/utils';
import { addActivityLog } from '../lib/activity';
import { useLocation, useSearchParams } from 'react-router-dom';
import { GoogleDriveUploadButton } from '../components/GoogleDriveUploadButton';
import { useKeyboardShortcut } from '../hooks/useKeyboardShortcut';

export function BulkPrintSKNPD() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const isRaw = location.pathname.startsWith('/print/sknpd-bulk');
  const idsFromUrl = searchParams.get('ids')?.split(',') || [];

  const [studentsValue, loading] = useCollection(query(getUserCollection('students'), orderBy('name', 'asc')));
  const [schoolDoc, schoolLoading] = useDocument(getUserDoc('settings', 'school'));
  const [sknpdDoc, sknpdLoading] = useDocument(getUserDoc('settings', 'sknpd'));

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
  const sknpdConfig = sknpdDoc?.data() as SKNPDConfig;

  // Initialize and load configurations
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
    }
  }, [school, sknpdConfig]);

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

  const paperSizeLayout = sknpdConfig?.layout?.paperSize || 'A4';

  const renderedTemplates = React.useMemo(() => {
    if (!school) return null;
    return selectedStudents.map((student, idx) => (
      <div key={student.id} className={cn("relative break-inside-avoid bg-white", idx > 0 ? "break-before-page" : "mt-0")}>
        <SKNPDTemplate 
          student={student} 
          school={school} 
          letterNumber={letterNumber} 
          parentName={student.parentName || ''} 
          letterDate={letterDate} 
          placeName={placeName} 
        />
      </div>
    ));
  }, [selectedStudents, school, letterNumber, letterDate, placeName]);

  const pdfOptions = {
    margin: 0,
    filename: `SKNPD_Masal_${new Date().toLocaleDateString('id-ID')}.pdf`,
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
      'PRINT_SKNPD_BULK',
      'print',
      `Mengunduh PDF SKNPD Massal`,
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
      'PRINT_SKNPD_BULK',
      'print',
      `Mengunduh ZIP SKNPD Massal`,
      `Sebanyak ${selectedStudents.length} siswa.`
    );
    
    const zipOptions = {
      ...pdfOptions,
      pagebreak: { mode: 'css' as const }
    };
    
    const filenames = selectedStudents.map(student => `SKNPD_${student.name.replace(/\s+/g, '_')}.pdf`);
    
    try {
      await generateBulkPDFsToZip(
        pdfExportRef.current,
        filenames,
        zipOptions,
        `SKNPD_Individu_Masal_${new Date().toISOString().split('T')[0]}.zip`,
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
        'PRINT_SKNPD_BULK',
        'print',
        `Mencetak SKNPD Massal`,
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

    window.open(`/print/sknpd-bulk?${params}`, '_blank');
  };

  if (loading || schoolLoading || sknpdLoading) return (
    <div className="flex h-64 items-center justify-center text-gray-400">
      <Loader2 className="h-8 w-8 animate-spin" />
    </div>
  );

  if (isRaw) {
    return (
      <div ref={printRef} className="bg-white block">
        {selectedStudents.map((student, idx) => (
          <div key={student.id} className={cn("relative break-inside-avoid bg-white", idx > 0 ? "break-before-page" : "mt-0")}>
            {school ? (
              <SKNPDTemplate 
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
          <h1 className="text-3xl font-black tracking-tight text-gray-900 uppercase">Cetak SKNPD Masal</h1>
          <p className="text-gray-500 font-medium">Pilih siswa yang ingin dicetak SKNPD-nya.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleDownloadZIP}
            disabled={isExportingZip || selectedIds.size === 0}
            className="flex items-center gap-2 rounded-xl bg-white border-2 border-gray-150 px-5 py-3 font-bold text-gray-600 shadow-sm transition-all hover:bg-gray-50 active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {isExportingZip ? <Loader2 className="h-4.5 w-4.5 animate-spin" /> : <Archive className="h-4.5 w-4.5" />}
            {isExportingZip ? `Mengekspor ZIP (${zipProgress?.current}/${zipProgress?.total})` : 'ZIP'}
          </button>
          <button
            onClick={handleDownloadPDF}
            disabled={isExporting || selectedIds.size === 0}
            className="flex items-center gap-2 rounded-xl bg-white border-2 border-slate-150 px-5 py-3 font-bold text-slate-700 shadow-sm transition-all hover:bg-slate-50 active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {isExporting ? <Loader2 className="h-4.5 w-4.5 animate-spin" /> : <Download className="h-4.5 w-4.5" />}
            PDF Gabungan
          </button>
          
          {school && selectedStudents.length > 0 && (
            <div className="hidden">
              <GoogleDriveUploadButton
                elementRef={pdfExportRef}
                filename={`SKNPD_Masal_${selectedStudents.length}_Siswa.pdf`}
                pdfOptions={pdfOptions}
                studentName={`Masal_${selectedStudents.length}_Siswa`}
                nisn="MASAL"
                documentType="SKNPD"
              />
            </div>
          )}

          <button
            onClick={handleOpenNewTab}
            disabled={selectedIds.size === 0}
            className="flex items-center gap-2 rounded-xl bg-white border-2 border-pink-100 px-5 py-3 font-bold text-pink-700 shadow-sm transition-all hover:bg-pink-50 active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            <ExternalLink className="h-4.5 w-4.5" />
            Buka di Tab Baru
          </button>
          <button
            onClick={handlePrint}
            disabled={selectedIds.size === 0}
            className="flex items-center gap-2 rounded-xl bg-pink-600 px-7 py-3 font-bold text-white shadow-lg shadow-pink-200 transition-all hover:bg-pink-700 active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            <Printer className="h-4.5 w-4.5" />
            Cetak ({selectedIds.size})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 print:block print:w-full lg:grid-cols-4" data-html2canvas-ignore>
        {/* Left Options panel */}
        <div className="space-y-6 lg:col-span-1 print:hidden" data-html2canvas-ignore>
          {/* Global Redaksi parameter variables */}
          <div className="space-y-4 rounded-2xl border border-gray-150 bg-white p-5 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 border-b pb-1.5 mb-2">Redaksi Surat Keterangan</h3>
            
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Nomor Surat (Contoh)</label>
              <input
                type="text"
                className="w-full rounded-lg border border-gray-250 px-3 py-2 text-xs font-semibold focus:border-pink-500 focus:ring-1 focus:ring-pink-500 outline-none"
                value={letterNumber}
                onChange={e => setLetterNumber(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Tempat Terbit</label>
              <input
                type="text"
                className="w-full rounded-lg border border-gray-250 px-3 py-2 text-xs font-semibold focus:border-pink-500 focus:ring-1 focus:ring-pink-500 outline-none"
                value={placeName}
                onChange={e => setPlaceName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Tanggal Surat</label>
              <input
                type="text"
                className="w-full rounded-lg border border-gray-250 px-3 py-2 text-xs font-semibold focus:border-pink-500 focus:ring-1 focus:ring-pink-500 outline-none"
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
              className="flex items-center justify-center gap-1.5 w-full rounded-lg bg-gray-50 border py-2.5 text-[10px] font-bold text-gray-400 hover:bg-gray-100 hover:text-gray-650 transition-all cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reset ke Default
            </button>
          </div>

          <div className="rounded-2xl border border-gray-150 bg-white p-5 shadow-sm space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 border-b pb-1.5">Daftar Penerima</h3>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Cari Siswa..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2 pl-9 pr-4 text-xs font-semibold placeholder-gray-400 focus:border-pink-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-pink-500"
              />
            </div>

            <div className="flex gap-2">
              <button onClick={selectAll} className="flex-1 rounded-lg border py-1.5 text-[10px] font-bold text-gray-600 hover:bg-gray-50">Semua</button>
              <button onClick={deselectAll} className="flex-1 rounded-lg border py-1.5 text-[10px] font-bold text-gray-600 hover:bg-gray-50">Kosongkan</button>
            </div>

            <div className="max-h-72 overflow-y-auto space-y-1 divide-y divide-gray-100 pr-1">
              {filteredStudents.map((student) => {
                const isSelected = selectedIds.has(student.id!);
                return (
                  <button
                    key={student.id}
                    onClick={() => toggleSelect(student.id!)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-all pointer-events-auto cursor-pointer",
                      isSelected 
                        ? "bg-pink-50/60 text-pink-850 font-bold" 
                        : "text-gray-650 hover:bg-gray-50"
                    )}
                  >
                    <span className="truncate">{student.name}</span>
                    {isSelected ? (
                      <CheckCircle2 className="h-4 w-4 text-pink-600" />
                    ) : (
                      <Circle className="h-4 w-4 text-gray-300" />
                    )}
                  </button>
                );
              })}
              {filteredStudents.length === 0 && (
                <p className="text-center text-xs py-4 text-gray-400 font-medium">Siswa tidak ditemukan</p>
              )}
            </div>
          </div>
        </div>

        {/* Right Preview area */}
        <div className="lg:col-span-3 flex justify-center p-4 rounded-3xl border border-dashed border-slate-200 bg-slate-50/50 max-h-screen overflow-y-auto print:hidden">
          {selectedStudents.length > 0 ? (
            <div className="relative pointer-events-none select-none print:w-full">
              <SKNPDTemplate 
                student={selectedStudents[0]} 
                school={school} 
                letterNumber={letterNumber} 
                parentName={selectedStudents[0].parentName || ''} 
                letterDate={letterDate} 
                placeName={placeName} 
              />
              <div className="absolute inset-0 bg-transparent flex items-center justify-center pointer-events-none p-4 select-none print:hidden" data-html2canvas-ignore>
                <span className="bg-pink-600/90 text-white text-xs font-black px-6 py-3.5 rounded-full shadow-2xl flex items-center gap-2 ring-4 ring-pink-50 tracking-wider uppercase">
                  <FileText className="h-4 w-4" />
                  Pratinjau Lembar Pertama dari {selectedStudents.length} Siswa
                </span>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center p-12 text-slate-400 bg-white border rounded-2xl w-full h-80">
              <FileText className="h-12 w-12 text-slate-300 stroke-1 mb-2 animate-pulse" />
              <p className="font-bold text-slate-800">Tidak ada siswa yang dipilih</p>
              <p className="text-xs text-slate-400 mt-1 max-w-xs text-center">Silakan tandai minimal satu siswa di panel sebelah kiri untuk memuat pratinjau lembar cetak.</p>
            </div>
          )}
        </div>
      </div>

      {/* Target element containing all pages bound sequentially for PDF rendering & zip exports */}
      <div className="absolute -left-[9999px] top-0 bg-white pointer-events-none select-none print:static print:left-auto print:top-auto print:w-auto print:pointer-events-auto print:select-auto" style={{ width: '210mm' }}>
        <div ref={pdfExportRef} className="bg-white block">
          {renderedTemplates}
        </div>
      </div>
    </div>
  );
}
