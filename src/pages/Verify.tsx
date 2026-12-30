import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { doc, getDocFromServer } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { readLegacyAlias, readPublicVerification, isVerificationToken, type PublicVerification } from '../lib/verification';
import { CheckCircle2, ShieldAlert, Loader2 } from 'lucide-react';

export function VerifySKL() {
  const { token, userId, studentId } = useParams<{token: string; userId: string; studentId: string}>();
  const [result, setResult] = useState<PublicVerification|null>(null);
  const [loading, setLoading] = useState(true);
  const legacy = !!(userId && studentId);
  useEffect(() => {
    let current = true;
    setLoading(true); setResult(null);
    async function resolve() {
      try {
        let key=token;
        if (userId && studentId) {
          const alias=await getDocFromServer(doc(db,'legacySklVerification',userId,'students',studentId));
          key=readLegacyAlias(alias.data());
        }
        if (!isVerificationToken(key)) return;
        const snap=await getDocFromServer(doc(db,'publicSklVerification',key));
        if (current) setResult(readPublicVerification(snap.data()));
      } catch { /* Fail closed: no fallback to private student or settings paths. */ }
      finally { if (current) setLoading(false); }
    }
    void resolve();
    return () => { current=false; };
  },[token,userId,studentId]);

  return <main className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center p-4">
    <section className="w-full max-w-md rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 p-8 text-center space-y-4">
      {loading ? <><Loader2 className="mx-auto animate-spin" /><p>Memeriksa catatan verifikasi...</p></> :
      result ? <><CheckCircle2 className="mx-auto text-green-600 h-10 w-10" />
        <h1 className="text-xl font-bold">Catatan penerbitan ditemukan</h1>
        <p>NPSN: {result.schoolNpsn}</p><p>Jenis: {result.kind}</p><p>Tanggal penerbitan: {result.issuedDate}</p>
        <p className="text-sm text-gray-600">Catatan ini tidak membuktikan isi salinan dokumen. Cocokkan dokumen asli dengan sekolah penerbit.</p>
        {legacy && <p className="text-sm">Tautan lama: konfirmasi jenis dan revisi dokumen kepada operator.</p>}
      </> : <><ShieldAlert className="mx-auto text-amber-600 h-10 w-10" />
        <h1 className="text-xl font-bold">Verifikasi belum tersedia</h1>
        <p className="text-sm text-gray-600">{legacy ? 'Kode QR lama memerlukan pemutakhiran catatan penerbitan. Hubungi operator sekolah untuk verifikasi atau penggantian dokumen.' : 'Catatan tidak tersedia, dicabut, atau koneksi gagal. Hubungi operator sekolah.'}</p>
      </>}
    </section>
  </main>;
}
