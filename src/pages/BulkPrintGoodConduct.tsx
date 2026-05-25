import React, { useState, useRef } from 'react';
import { useCollection, useDocument } from 'react-firebase-hooks/firestore';
import { query, orderBy } from 'firebase/firestore';
import { db, getUserCollection, getUserDoc } from '../lib/firebase';
import { Student, SchoolConfig, GoodConductConfig } from '../types';
import { SKKBTemplate } from './PrintGoodConduct';
import { Printer, Loader2, Search, CheckCircle2, Circle, GraduationCap, ShieldCheck, Download, ExternalLink } from 'lucide-react';
import { cn } from '../lib/utils';
import { useSearchParams, useLocation } from 'react-router-dom';
import html2pdf from 'html2pdf.js';

export function BulkPrintGoodConduct() {
  const [searchParams] = useSearchParams();
  const idsFromUrl = searchParams.get('ids')?.split(',') || [];

  const [studentsSnapshot, loading] = useCollection(
    query(getUserCollection('students'), orderBy('name', 'asc'))
  );
  const [schoolDoc, schoolLoading] = useDocument(getUserDoc('settings', 'school'));
  const [skkbDoc, skkbLoading] = useDocument(getUserDoc('settings', 'good_conduct'));
  
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set(idsFromUrl));
  const [searchTerm, setSearchTerm] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);
  const pdfExportRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const isRaw = location.pathname.startsWith('/print/skkb-bulk');

  const students = studentsSnapshot?.docs.map(doc => ({ id: doc.id, ...doc.data() } as Student)) || [];
  const school = schoolDoc?.data() as SchoolConfig;
  const config = skkbDoc?.data() as GoodConductConfig;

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

  const selectedStudents = students.filter(s => selectedIds.has(s.id!));

  React.useEffect(() => {
    if (isRaw && !loading && !schoolLoading && !skkbLoading && school && config && selectedIds.size > 0) {
      const timer = setTimeout(() => {
        window.print();
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [isRaw, loading, schoolLoading, skkbLoading, school, config, selectedIds.size]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    if (!pdfExportRef.current || selectedStudents.length === 0 || !config) return;
    
    setIsExporting(true);
    const element = pdfExportRef.current;

    const opt = {
      margin: 0,
      filename: `SKKB_Masal_${new Date().toISOString().split('T')[0]}.pdf`,
      image: { type: 'jpeg' as const, quality: 1.0 },
      html2canvas: { 
        scale: 2, 
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      },
      jsPDF: { 
        unit: 'mm', 
        format: 'a4', 
        orientation: 'portrait' as const,
        compress: true
      },
      pagebreak: { mode: ['css'], before: '.break-before-page' }
    };
    
    try {
      await html2pdf().from(element).set(opt).save();
    } catch (err) {
      console.error(err);
      alert('Gagal mendownload PDF');
    } finally {
      setIsExporting(false);
    }
  };

  const idsParam = Array.from(selectedIds).join(',');

  if (isRaw) {
    return (
      <div ref={printRef} className="bg-white block">
        {selectedStudents.map((student, idx) => (
          <div key={student.id} className={cn(
             "bg-white",
             idx > 0 && "break-before-page"
          )}>
            <SKKBTemplate student={student} school={school} config={config} />
          </div>
        ))}
      </div>
    );
  }

  if (loading || schoolLoading || skkbLoading) return (
    <div className="flex h-64 items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
    </div>
  );

  if (!school || !config) return (
    <div className="p-12 text-center bg-white rounded-3xl border border-dashed text-gray-400">
      <GraduationCap className="h-12 w-12 mx-auto mb-4 opacity-20" />
      <p className="font-bold">Konfigurasi Belum Lengkap</p>
      <p className="text-sm">Silakan lengkapi pengaturan sekolah dan format SKKB di menu Pengaturan.</p>
    </div>
  );

  return (
    <div className="space-y-8 pb-20 animate-in fade-in duration-700">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between print:hidden" data-html2canvas-ignore>
        <div>
          <h1 className="text-3xl font-black tracking-tight text-gray-900 uppercase">
            Cetak Masal <span className="text-blue-600">SKKB</span>
          </h1>
          <p className="mt-1 text-sm font-medium text-gray-500">
            Selected {selectedIds.size} of {students.length} students
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={handleDownloadPDF}
            disabled={isExporting || selectedIds.size === 0}
            className="flex items-center gap-2 rounded-xl bg-white border-2 border-gray-100 px-6 py-3 font-bold text-gray-700 shadow-sm transition-all hover:bg-gray-50 disabled:opacity-50"
          >
            {isExporting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Download className="h-5 w-5" />}
            Download PDF
          </button>
          <a 
            href={selectedIds.size > 0 ? `/print/skkb-bulk?ids=${idsParam}` : '#'}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "flex items-center gap-2 rounded-xl bg-white border-2 border-gray-100 px-6 py-3 font-bold text-gray-700 shadow-sm transition-all",
              selectedIds.size === 0 && "opacity-50 pointer-events-none"
            )}
          >
            <ExternalLink className="h-5 w-5" />
            Tab Baru
          </a>

          <button 
            onClick={handlePrint}
            disabled={selectedIds.size === 0}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-8 py-3 font-bold text-white shadow-lg shadow-blue-200 transition-all hover:bg-blue-700 disabled:opacity-50 active:scale-95"
          >
            <Printer className="h-5 w-5" />
            Cetak ({selectedIds.size})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 print:hidden" data-html2canvas-ignore>
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <div className="mb-4 relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Cari nama atau NISN..."
                className="w-full rounded-xl border-2 border-gray-50 bg-gray-50 py-2.5 pl-10 pr-4 text-sm font-bold outline-none ring-blue-600 transition-all focus:border-blue-600 focus:bg-white focus:ring-1"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="mb-4 flex items-center justify-between border-b pb-4">
              <button 
                onClick={selectAll}
                className="text-xs font-black text-blue-600 uppercase hover:underline"
              >
                Pilih Semua
              </button>
              <button 
                onClick={() => setSelectedIds(new Set())}
                className="text-xs font-black text-gray-400 uppercase hover:underline"
              >
                Hapus Semua
              </button>
            </div>

            <div className="max-h-[500px] space-y-1 overflow-y-auto pr-2 custom-scrollbar">
              {filteredStudents.map((student) => (
                <button
                  key={student.id}
                  onClick={() => toggleSelect(student.id!)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-xl px-4 py-3 transition-all",
                    selectedIds.has(student.id!) 
                      ? "bg-blue-50 text-blue-700 ring-2 ring-blue-600/10" 
                      : "hover:bg-gray-50 text-gray-600"
                  )}
                >
                  <div className="text-left">
                    <p className="text-sm font-black uppercase leading-tight truncate max-w-[150px]">
                      {student.name}
                    </p>
                    <p className="text-[10px] font-bold opacity-60">NISN: {student.nisn}</p>
                  </div>
                  {selectedIds.has(student.id!) ? (
                    <CheckCircle2 className="h-5 w-5 text-blue-600" />
                  ) : (
                    <Circle className="h-5 w-5 text-gray-300" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-8">
          <div className="flex flex-col items-center gap-8 rounded-2xl border-4 border-dashed bg-gray-100/50 p-12">
            {selectedStudents.length === 0 ? (
              <div className="text-center">
                <ShieldCheck className="mx-auto h-16 w-16 text-gray-200" />
                <h3 className="mt-4 text-lg font-black text-gray-400 uppercase tracking-widest">Pilih Siswa Untuk Dilihat</h3>
                <p className="text-sm text-gray-400 font-medium">Pratinjau akan muncul secara otomatis di sini</p>
              </div>
            ) : (
              <div className="w-full space-y-12">
                 <div className="flex justify-center">
                    <div className="scale-[0.5] origin-top shadow-2xl">
                      <SKKBTemplate student={selectedStudents[0]} school={school} config={config!} />
                    </div>
                 </div>
                 <p className="text-center text-sm font-bold text-gray-400 italic">
                    Menampilkan {selectedStudents.length} dokumen yang siap cetak.
                 </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {selectedStudents.length > 0 && config && (
        <div ref={printRef} className="hidden print:block">
          {selectedStudents.map((student, idx) => (
            <div key={student.id} className={cn(
               idx > 0 && "break-before-page"
            )}>
              <SKKBTemplate student={student} school={school} config={config} />
            </div>
          ))}
        </div>
      )}

      {/* Hidden container specifically for clean combined PDF export */}
      <div 
        ref={pdfExportRef} 
        className="absolute left-[-9999px] top-[-9999px] bg-white block w-full"
        style={{ width: '100%', position: 'absolute' }}
      >
        {selectedStudents.map((student, idx) => (
          <div key={student.id} className={cn("relative bg-white break-before-page break-inside-avoid")}>
            <SKKBTemplate student={student} school={school} config={config} />
          </div>
        ))}
      </div>
    </div>
  );
}
