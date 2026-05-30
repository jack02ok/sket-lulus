import React, { useState } from 'react';
import { Cloud, Loader2 } from 'lucide-react';
import { getCachedAccessToken, connectGoogleDrive, setCachedAccessToken } from '../lib/firebase';
import { safeGeneratePDFBlob } from '../lib/utils';
import { addActivityLog } from '../lib/activity';
import toast from 'react-hot-toast';

interface GoogleDriveUploadButtonProps {
  elementRef: React.RefObject<HTMLDivElement | null>;
  filename: string;
  pdfOptions: any;
  studentName?: string;
  nisn?: string;
  documentType: string; // e.g. "SKL", "Transkrip", "SKNR", "SKKB", "Amplop"
  disabled?: boolean;
}

export function GoogleDriveUploadButton({
  elementRef,
  filename,
  pdfOptions,
  studentName,
  nisn,
  documentType,
  disabled = false,
}: GoogleDriveUploadButtonProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleUploadToDrive = async () => {
    if (disabled) return;
    if (!elementRef.current) {
      toast.error('Konten dokumen tidak ditemukan.');
      return;
    }

    setIsExporting(true);
    let token = getCachedAccessToken();

    try {
      if (!token) {
        toast.loading('Menghubungkan ke Google Drive...', { id: 'drive-upload' });
        token = await connectGoogleDrive();
        if (!token) {
          toast.dismiss('drive-upload');
          setIsExporting(false);
          return;
        }
      }

      toast.loading('Menyusun PDF...', { id: 'drive-upload' });
      const blob = await safeGeneratePDFBlob(elementRef.current, pdfOptions);

      toast.loading('Mengunggah ke Google Drive...', { id: 'drive-upload' });

      // Construct multipart related body
      const boundary = 'foo_bar_skl_pro';
      const delimiter = `\r\n--${boundary}\r\n`;
      const closeDelim = `\r\n--${boundary}--`;
      
      const metadata = {
        name: filename,
        mimeType: 'application/pdf',
      };
      
      const part1 = `${delimiter}Content-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n${delimiter}Content-Type: application/pdf\r\n\r\n`;
      const part2 = blob;
      const part3 = `\r\n${closeDelim}`;
      
      const multipartBody = new Blob([part1, part2, part3], { type: `multipart/related; boundary=${boundary}` });
      
      let uploadResponse = await fetch(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': `multipart/related; boundary=${boundary}`,
          },
          body: multipartBody,
        }
      );

      // Handle 401 error (token expired or unauthorized)
      if (uploadResponse.status === 401) {
        setCachedAccessToken(null); // Clear expired token
        toast.loading('Sesi Drive habis. Menghubungkan ulang...', { id: 'drive-upload' });
        token = await connectGoogleDrive();
        if (!token) {
          toast.dismiss('drive-upload');
          setIsExporting(false);
          return;
        }

        // Retry upload with new token
        uploadResponse = await fetch(
          'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': `multipart/related; boundary=${boundary}`,
            },
            body: multipartBody,
          }
        );
      }

      if (!uploadResponse.ok) {
        const errorText = await uploadResponse.text();
        throw new Error(`Google Drive API error: ${errorText}`);
      }

      const uploadData = await uploadResponse.json();
      console.log('Google Drive upload success:', uploadData);

      // Successfully uploaded! Add activity log
      await addActivityLog(
        'DRIVE_EXPORT',
        'print',
        `Ekspor Google Drive [${documentType}]: ${studentName || 'Dokumen'}`,
        `Nama File: ${filename}, NISN: ${nisn || '-'}`
      );

      toast.success('Berhasil diunggah ke Google Drive!', { id: 'drive-upload' });
    } catch (error: any) {
      console.error('Error uploading to Google Drive:', error);
      toast.error(`Gagal mengunggah ke Google Drive: ${error.message || error}`, { id: 'drive-upload' });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <button
      onClick={handleUploadToDrive}
      disabled={disabled || isExporting}
      className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 shadow-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Cloud className="h-4 w-4" />}
      {isExporting ? 'Mengunggah...' : 'Ekspor ke Drive'}
    </button>
  );
}
