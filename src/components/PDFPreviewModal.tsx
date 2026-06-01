import React, { useState, useEffect } from 'react';
import { X, Loader2, Download, Printer, AlertTriangle } from 'lucide-react';
import { safeGeneratePDFBlob } from '../lib/utils';

interface PDFPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  elementRef: React.RefObject<HTMLDivElement | null>;
  pdfOptions: any;
  title?: string;
}

export function PDFPreviewModal({
  isOpen,
  onClose,
  elementRef,
  pdfOptions,
  title = "Pratinjau PDF"
}: PDFPreviewModalProps) {
  const [pdfUrl, setPdfUrl] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    let url = '';
    
    setLoading(true);
    setError(false);
    setPdfUrl('');

    // Small delay to let rendering settle, then generate the PDF blob
    const timer = setTimeout(async () => {
      if (!elementRef.current) {
        setError(true);
        setLoading(false);
        return;
      }

      try {
        const blob = await safeGeneratePDFBlob(elementRef.current, pdfOptions);
        if (active) {
          url = URL.createObjectURL(blob);
          setPdfUrl(url);
          setLoading(false);
        }
      } catch (err) {
        console.error("Gagal membuat pratinjau PDF:", err);
        if (active) {
          setError(true);
          setLoading(false);
        }
      }
    }, 500);

    return () => {
      active = false;
      clearTimeout(timer);
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [isOpen, elementRef, pdfOptions]);

  if (!isOpen) return null;

  const handleDownload = () => {
    if (!pdfUrl) return;
    const a = document.createElement('a');
    a.href = pdfUrl;
    a.download = pdfOptions.filename || 'dokumen.pdf';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handlePrint = () => {
    if (!pdfUrl) return;
    const iframe = document.getElementById('pdf-preview-iframe') as HTMLIFrameElement;
    if (iframe && iframe.contentWindow) {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } else {
      window.print();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="relative flex flex-col w-full max-w-5xl h-[90vh] bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-100 animate-in fade-in duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
          <div>
            <h3 className="text-base font-bold text-gray-900 tracking-tight">{title}</h3>
            <p className="text-xs text-gray-500 mt-0.5">Tampilan pratinjau sebelum dicetak atau diunduh</p>
          </div>
          
          <div className="flex items-center gap-3">
            {!loading && !error && pdfUrl && (
              <>
                <button
                  onClick={handlePrint}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 hover:text-gray-900 transition-all hover:cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak
                </button>
                <button
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-blue-600 rounded-lg hover:bg-blue-700 hover:shadow-md active:scale-95 transition-all hover:cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Unduh PDF
                </button>
              </>
            )}
            <button
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors hover:cursor-pointer"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 min-h-0 bg-gray-100 flex items-center justify-center relative">
          {loading && (
            <div className="flex flex-col items-center gap-3 text-gray-500">
              <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
              <div className="text-sm font-semibold tracking-wide">Menyiapkan Pratinjau PDF...</div>
              <p className="text-xs text-gray-400 max-w-sm text-center">Data siswa sedang dikonversi ke format PDF dengan margin, ukuran kertas, dan font yang disesuaikan.</p>
            </div>
          )}

          {error && (
            <div className="flex flex-col items-center gap-3 text-red-500 p-6 max-w-md text-center">
              <AlertTriangle className="w-12 h-12 text-rose-500" />
              <div className="text-base font-bold text-gray-900">Gagal Membuat Pratinjau</div>
              <p className="text-xs text-gray-500">
                Terjadi kesalahan teknis saat merender pratinjau dokumen ini. Anda tetap dapat mencetak secara langsung atau mencoba kembali.
              </p>
              <button
                onClick={onClose}
                className="mt-2 px-4 py-2 text-xs font-semibold text-white bg-gray-800 rounded-lg hover:bg-gray-900 shadow-xs active:scale-95 transition-all"
              >
                Kembali
              </button>
            </div>
          )}

          {!loading && !error && pdfUrl && (
            <iframe
              id="pdf-preview-iframe"
              src={pdfUrl}
              className="w-full h-full border-none"
              title="PDF Metadata Preview"
            />
          )}
        </div>

        {/* Footer info (only visible on large screens) */}
        <div className="hidden sm:flex items-center justify-between px-6 py-3 border-t border-gray-150 bg-white text-[10px] text-gray-400 font-mono">
          <span>Kertas: {pdfOptions.jsPDF?.format ? String(pdfOptions.jsPDF.format).toUpperCase() : 'A4'} | Orientasi: {pdfOptions.jsPDF?.orientation || 'portrait'}</span>
          <span>Sistem Penetapan Kelulusan Digital</span>
        </div>
      </div>
    </div>
  );
}
