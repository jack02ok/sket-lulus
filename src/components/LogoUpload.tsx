import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Upload, X, Image as ImageIcon, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react';
import { cn } from '../lib/utils';

interface LogoUploadProps {
  label: string;
  currentUrl?: string;     // The local draft state URL (base64 or remote URL)
  persistedUrl?: string;   // The actual URL stored in Firestore (loaded from db)
  onLogoChange: (base64: string) => void;
  onRemove: () => void;
}

export function LogoUpload({ label, currentUrl, persistedUrl, onLogoChange, onRemove }: LogoUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Determine saving status
  const hasLogo = !!currentUrl;
  const isDraft = hasLogo && currentUrl !== persistedUrl;

  const processFile = (file: File) => {
    setErrorMsg(null);

    // Validate type
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Tipe file tidak valid. Harap pilih gambar (JPEG, PNG, SVG, WebP).');
      return;
    }

    // Validate size (800KB safe Firestore document string storage limit)
    if (file.size > 800 * 1024) {
      const sizeInMb = (file.size / (1024 * 1024)).toFixed(2);
      setErrorMsg(`Ukuran file terlalu besar (${sizeInMb} MB). Maksimal 800 KB agar dapat disimpan di basis data sekolah.`);
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result;
      if (typeof result === 'string') {
        onLogoChange(result);
      } else {
        setErrorMsg('Gagal memproses file gambar.');
      }
    };
    reader.onerror = () => {
      setErrorMsg('Gagal membaca file.');
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
    // Clear input value so same file can be selected again
    e.target.value = '';
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="space-y-3" id="school-logo-drag-drop-component">
      <div className="flex items-center justify-between">
        <label className="text-xs font-black uppercase tracking-wider text-gray-500">{label}</label>
        
        {/* Status indicator badges */}
        <AnimatePresence mode="wait">
          {hasLogo && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.2 }}
            >
              {isDraft ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/40 px-2.5 py-0.5 text-[10px] font-black text-amber-600 dark:text-amber-400 border border-amber-200/50 dark:border-amber-900/30 animate-pulse">
                  <RefreshCw className="h-2.5 w-2.5 animate-spin" />
                  Pratinjau (Belum Disimpan)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 text-[10px] font-black text-emerald-600 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-900/30">
                  <CheckCircle className="h-2.5 w-2.5" />
                  Logo Tersimpan di DB
                </span>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={triggerFileInput}
        className={cn(
          "relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-all duration-300 cursor-pointer min-h-[160px]",
          isDragging 
            ? "border-blue-500 bg-blue-50/50 dark:bg-blue-950/20 scale-[1.01] shadow-md shadow-blue-100 dark:shadow-none" 
            : hasLogo 
              ? isDraft 
                ? "border-amber-300 bg-amber-50/10 dark:bg-amber-950/5 hover:border-amber-400" 
                : "border-blue-200 bg-blue-50/5 dark:bg-blue-950/5 hover:border-blue-300 hover:bg-blue-50/10"
              : "border-gray-200 bg-gray-50 dark:bg-gray-900/40 hover:border-gray-300 hover:bg-gray-100/50 dark:hover:bg-gray-900/60"
        )}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="image/*"
          className="hidden"
        />

        {/* Inner Content states with animations */}
        <AnimatePresence mode="wait">
          {hasLogo ? (
            <motion.div
              key="preview-state"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex flex-col md:flex-row items-center gap-5 w-full"
              onClick={(e) => e.stopPropagation()} // Prevent refiring input trigger
            >
              <div className="relative group/logo">
                <div className="h-24 w-24 rounded-xl bg-white dark:bg-gray-850 p-2 shadow-sm border border-gray-100 dark:border-gray-800 flex items-center justify-center overflow-hidden">
                  <img
                    src={currentUrl}
                    alt="Logo Preview"
                    className="h-full w-full object-contain"
                  />
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove();
                  }}
                  className="absolute -top-2.5 -right-2.5 rounded-full bg-red-500 p-1.5 text-white shadow-md hover:bg-red-600 active:scale-90 opacity-0 scale-75 group-hover/logo:opacity-100 group-hover/logo:scale-100 pointer-events-none group-hover/logo:pointer-events-auto transition-all duration-200"
                  title="Hapus Logo"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex-1 text-center md:text-left space-y-1">
                <h4 className="text-sm font-extrabold text-gray-800 dark:text-gray-250">Pratinjau Logo Sekolah</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 leading-normal">
                  {isDraft 
                    ? "Berhasil diunggah ke pratinjau. Klik 'Simpan Semua' di pojok kanan atas untuk menyimpannya di database Firestore." 
                    : "Logo sekolah tersimpan aktif. Anda dapat menyeret gambar baru untuk menggantikannya secara langsung."
                  }
                </p>
                <div className="pt-1.5 flex flex-wrap justify-center md:justify-start gap-2">
                  <button
                    type="button"
                    onClick={triggerFileInput}
                    className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                  >
                    Ganti Gambar
                  </button>
                  {isDraft && (
                    <span className="text-[10px] font-black text-amber-500 uppercase tracking-tight">
                      • Belum Tersimpan
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="upload-zone-state"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-2 py-4"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                <Upload className="h-6 w-6 animate-pulse" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-750 dark:text-gray-300">
                  Tarik & Lepas gambar logo di sini
                </p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                  Atau klik untuk melampirkan secara manual
                </p>
              </div>
              <p className="text-[10px] text-gray-400 font-medium pt-1">
                PNG, JPEG, SVG, atau WebP (Maks. 800 KB)
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Visual Overlay on Drag Active */}
        <AnimatePresence>
          {isDragging && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-blue-500/10 dark:bg-blue-500/5 rounded-2xl flex items-center justify-center border-2 border-blue-500"
            >
              <div className="bg-white dark:bg-gray-900 px-4 py-2 rounded-xl shadow-lg border border-blue-100 dark:border-blue-950 flex items-center gap-2">
                <Upload className="h-4 w-4 text-blue-600 animate-bounce" />
                <span className="text-xs font-bold text-blue-600">Lepaskan untuk Menerapkan Logo</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Error messages banner */}
      <AnimatePresence>
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="rounded-xl bg-red-50 dark:bg-red-950/35 border border-red-200/50 dark:border-red-900/30 p-3 flex gap-2.5 items-start mt-2"
          >
            <AlertCircle className="h-4 w-4 text-red-650 dark:text-red-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-xs font-bold text-red-850 dark:text-red-300 leading-normal">{errorMsg}</p>
            </div>
            <button
              onClick={() => setErrorMsg(null)}
              className="text-red-400 hover:text-red-500 transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
