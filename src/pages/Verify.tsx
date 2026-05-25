import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Student, SchoolConfig, GraduationConfig } from '../types';
import { CheckCircle2, ShieldAlert, Loader2, Award, Calendar, School, UserCheck } from 'lucide-react';
import { SKLTemplate } from './PrintSKL';

export function VerifySKL() {
  const { userId, studentId } = useParams<{ userId: string; studentId: string }>();
  const [student, setStudent] = useState<Student | null>(null);
  const [school, setSchool] = useState<SchoolConfig | null>(null);
  const [grad, setGrad] = useState<GraduationConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchVerificationData() {
      if (!userId || !studentId) {
        setError('Parameter verifikasi tidak lengkap.');
        setLoading(false);
        return;
      }

      try {
        const studentRef = doc(db, 'users', userId, 'students', studentId);
        const studentSnap = await getDoc(studentRef);

        if (!studentSnap.exists()) {
          setError('Dokumen SKL tidak ditemukan atau tidak valid.');
          setLoading(false);
          return;
        }

        const studentData = studentSnap.data() as Student;
        studentData.id = studentId;
        setStudent(studentData);

        const schoolSnap = await getDoc(doc(db, 'users', userId, 'settings', 'school'));
        if (schoolSnap.exists()) {
          setSchool(schoolSnap.data() as SchoolConfig);
        }

        const gradSnap = await getDoc(doc(db, 'users', userId, 'settings', 'graduation'));
        if (gradSnap.exists()) {
          setGrad(gradSnap.data() as GraduationConfig);
        }
      } catch (err: any) {
        console.error('Error verifying SKL:', err);
        setError('Gagal memproses verifikasi. Silakan hubungi operator sekolah.');
      } finally {
        setLoading(false);
      }
    }

    fetchVerificationData();
  }, [userId, studentId]);

  if (loading) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-gray-50 dark:bg-gray-950 font-sans">
        <Loader2 className="h-10 w-10 text-blue-600 animate-spin mb-4" />
        <p className="text-gray-600 dark:text-gray-400 font-medium">Memverifikasi keaslian dokumen...</p>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-gray-50 dark:bg-gray-950 p-4 font-sans">
        <div className="w-full max-w-md rounded-2xl bg-white dark:bg-gray-900 border border-red-100 dark:border-red-950 p-8 shadow-xl text-center">
          <div className="mb-4 inline-flex rounded-full bg-red-100 dark:bg-red-950/45 p-4 text-red-600 dark:text-red-400">
            <ShieldAlert className="h-8 w-8" />
          </div>
          <h1 className="mb-2 text-xl font-extrabold text-gray-900 dark:text-white">Verifikasi Gagal</h1>
          <p className="text-gray-600 dark:text-gray-400 leading-relaxed mb-6">
            {error || 'Data surat keterangan kelulusan tidak ditemukan dalam sistem.'}
          </p>
          <div className="border-t border-gray-100 dark:border-gray-800 pt-6">
            <p className="text-xs text-gray-400 font-medium">
              Pastikan Anda men-scan kode QR resmi yang tercetak pada dokumen SKL asli.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 font-sans flex flex-col items-center justify-start py-10 px-4">
      <div className="w-full max-w-2xl bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-xl overflow-hidden mb-8">
        {/* Banner */}
        <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-8 text-white relative">
          <div className="absolute top-4 right-4 bg-white/20 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider backdrop-blur-sm">
            Official SKL
          </div>
          <div className="flex items-center gap-4">
            <div className="bg-white rounded-full p-2.5 text-green-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div>
              <h1 className="font-extrabold text-2xl tracking-tight">Dokumen Terverifikasi</h1>
              <p className="text-sm text-green-50 opacity-90 mt-0.5">Sistem Validasi Surat Keterangan Kelulusan Mandiri</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-8 space-y-6">
          <div>
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Sekolah Penerbit</span>
            <div className="flex items-center gap-3 mt-1.5">
              <div className="bg-blue-50 dark:bg-blue-950/40 p-2.5 rounded-xl text-blue-600 dark:text-blue-400">
                <School className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 dark:text-white text-base">{school?.schoolName || 'Institusi Terdaftar'}</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">NPSN: {school?.npsn || '-'}</p>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-100 dark:border-gray-800 pt-5">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Identitas Siswa</span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
              <div className="flex items-center gap-3">
                <div className="bg-emerald-50 dark:bg-emerald-950/40 p-2.5 rounded-xl text-emerald-600 dark:text-emerald-400">
                  <UserCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">Nama Lengkap</p>
                  <p className="font-bold text-gray-900 dark:text-white text-sm">{student.name.toUpperCase()}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="bg-indigo-50 dark:bg-indigo-950/40 p-2.5 rounded-xl text-indigo-600 dark:text-indigo-400">
                  <Award className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">NISN</p>
                  <p className="font-mono font-bold text-gray-900 dark:text-white text-sm">{student.nisn}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-100 dark:border-gray-800 pt-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Status Kelulusan</span>
                <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-100 dark:bg-green-950/60 text-green-700 dark:text-green-400 text-xs font-black rounded-lg">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {student.graduated}
                </div>
              </div>
              {grad && (
                <div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Tahun Ajaran</span>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-gray-900 dark:text-white">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    {grad.academicYear}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-gray-100 dark:border-gray-800 pt-6">
            <p className="text-xs text-gray-400 leading-relaxed text-center font-medium">
              Dokumen ini diverifikasi langsung dari basis data resmi sekolah menggunakan kunci pengaman unik. <br />
              Waktu Verifikasi Server: {new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}.
            </p>
          </div>
        </div>
      </div>

      {school && grad && (
        <div className="w-full flex flex-col items-center">
          <div className="mb-4">
            <h2 className="text-sm font-black uppercase text-gray-400 tracking-wider">Preview Dokumen Salinan Resmi</h2>
          </div>
          <div className="shadow-2xl border border-gray-100 dark:border-gray-800 rounded-xl bg-white overflow-x-auto max-w-full p-6">
            <SKLTemplate student={student} school={school} grad={grad} userId={userId} />
          </div>
        </div>
      )}
    </div>
  );
}
