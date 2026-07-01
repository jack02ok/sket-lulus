import React, { useState } from 'react';
import { useDocument } from 'react-firebase-hooks/firestore';
import { addDoc, doc, updateDoc, serverTimestamp, collection } from 'firebase/firestore';
import { db, auth, getUserCollection, getUserDoc } from '../lib/firebase';
import { Student, SubjectGrade } from '../types';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import { OperationType, handleFirestoreError, calculateSubjectFinal, cn, getActiveSubjects } from '../lib/utils';
import { addActivityLog } from '../lib/activity';
import { SKLTemplate } from '../pages/PrintSKL';
import { useKeyboardShortcut } from '../hooks/useKeyboardShortcut';

const initialSubjectGrade = (): SubjectGrade => ({
  rapor: { s7: 0, s8: 0, s9: 0, s10: 0, s11: 0, s12: 0 },
  us: 0
});

export function StudentModal({ student, onClose }: { student: Student | null, onClose: () => void }) {
  const [schoolDoc] = useDocument(getUserDoc('settings', 'school'));
  const schoolConfig = schoolDoc?.exists() ? schoolDoc.data() : null;
  const [gradDoc] = useDocument(getUserDoc('settings', 'graduation'));
  const gradConfig = gradDoc?.exists() ? gradDoc.data() : null;
  const semesterScheme = (schoolConfig?.semesterScheme || '9-12') as '7-11' | '7-12' | '9-12';
  const activeSubjects = getActiveSubjects(schoolConfig);
  const raporWeight = gradConfig?.weighting?.rapor ?? 70;
  const usWeight = gradConfig?.weighting?.us ?? 30;

  const normalizeGrades = (grades: any) => {
    const normalized: Record<string, SubjectGrade> = {};
    activeSubjects.forEach(sub => {
      const key = sub.key;
      const val = grades?.[key];
      if (typeof val === 'number') {
        normalized[key] = {
          rapor: { s7: val, s8: val, s9: val, s10: val, s11: val, s12: val },
          us: val
        };
      } else if (val && val.rapor) {
        normalized[key] = {
          ...val,
          rapor: {
            s7: val.rapor.s7 !== undefined ? val.rapor.s7 : 0,
            s8: val.rapor.s8 !== undefined ? val.rapor.s8 : 0,
            s9: val.rapor.s9 !== undefined ? val.rapor.s9 : 0,
            s10: val.rapor.s10 !== undefined ? val.rapor.s10 : 0,
            s11: val.rapor.s11 !== undefined ? val.rapor.s11 : 0,
            s12: val.rapor.s12 !== undefined ? val.rapor.s12 : 0,
          }
        };
      } else {
        normalized[key] = initialSubjectGrade();
      }
    });
    return normalized;
  };

  const [formData, setFormData] = useState<Partial<Student>>(() => {
    if (student) {
      return {
        ...student,
        grades: {} // Will be filled below or on demand, but let's initialize it properly
      } as any;
    }
    return {
      name: '',
      nisn: '',
      nipd: '',
      examNumber: '',
      diplomaNumber: '',
      sklNumber: '',
      birthPlace: '',
      birthDate: '',
      parentName: '',
      graduated: 'LULUS',
      tkaLiterasi: 0,
      tkaNumerasi: 0,
      grades: {}
    };
  });

  // Since schoolConfig loads asynchronously, we should merge grades dynamically
  const initializedGrades = { ...formData.grades } as Record<string, SubjectGrade>;
  activeSubjects.forEach(sub => {
    if (!initializedGrades[sub.key]) {
      const val = student?.grades?.[sub.key];
      if (typeof val === 'number') {
        initializedGrades[sub.key] = {
          rapor: { s7: val, s8: val, s9: val, s10: val, s11: val, s12: val },
          us: val
        };
      } else if (val && val.rapor) {
        initializedGrades[sub.key] = {
          ...val,
          rapor: {
            s7: val.rapor.s7 !== undefined ? val.rapor.s7 : 0,
            s8: val.rapor.s8 !== undefined ? val.rapor.s8 : 0,
            s9: val.rapor.s9 !== undefined ? val.rapor.s9 : 0,
            s10: val.rapor.s10 !== undefined ? val.rapor.s10 : 0,
            s11: val.rapor.s11 !== undefined ? val.rapor.s11 : 0,
            s12: val.rapor.s12 !== undefined ? val.rapor.s12 : 0,
          }
        };
      } else {
        initializedGrades[sub.key] = initialSubjectGrade();
      }
    }
  });

  const handleSave = async (e: React.FormEvent, asDraft: boolean) => {
    e.preventDefault();
    if (!auth.currentUser) {
      toast.error('Anda harus masuk terlebih dahulu.');
      return;
    }

    if (!formData.name?.trim()) {
      toast.error('Nama lengkap minimal harus diisi.');
      return;
    }

    if (!asDraft && !formData.nisn?.trim()) {
      toast.error('NISN harus diisi untuk menyimpan data lengkap.');
      return;
    }

    try {
      const { id, ...dataToSave } = formData as any;
      const finalGrades = { ...initializedGrades };
      // Make sure all active subjects are fully saved
      activeSubjects.forEach(sub => {
        if (!finalGrades[sub.key]) {
          finalGrades[sub.key] = initialSubjectGrade();
        }
      });
      const finalData = {
        ...dataToSave,
        grades: finalGrades,
        isDraft: asDraft,
        updatedAt: serverTimestamp()
      };

      if (student?.id) {
        await updateDoc(getUserDoc('students', student.id), finalData);
        await addActivityLog(
          'STUDENT_UPDATE',
          'student',
          `Mengubah data siswa: ${formData.name}${asDraft ? ' (Draf)' : ''}`,
          `NISN: ${formData.nisn || '-'}`
        );
      } else {
        await addDoc(getUserCollection('students'), {
          ...finalData,
          createdAt: serverTimestamp()
        });
        await addActivityLog(
          'STUDENT_CREATE',
          'student',
          `Menambah siswa baru: ${formData.name}${asDraft ? ' (Draf)' : ''}`,
          `NISN: ${formData.nisn || '-'}`
        );
      }
      toast.success(asDraft ? 'Progres draf berhasil disimpan!' : 'Data siswa berhasil disimpan!');
      onClose();
    } catch (err) {
      handleFirestoreError(err, student ? OperationType.UPDATE : OperationType.CREATE, 'students', auth);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    handleSave(e, false);
  };

  useKeyboardShortcut(['ctrl', 's'], (e) => {
    e.preventDefault();
    handleSave(e, false);
  });

  const handleGradeChange = (subject: string, field: 'us' | 's7' | 's8' | 's9' | 's10' | 's11' | 's12', value: number) => {
    const subjectGrade = { ...(initializedGrades[subject] || initialSubjectGrade()) };

    if (field === 'us') {
      subjectGrade.us = value;
    } else {
      subjectGrade.rapor = { ...subjectGrade.rapor, [field]: value };
    }

    setFormData({
      ...formData,
      grades: {
        ...initializedGrades,
        [subject]: subjectGrade
      } as any
    });
  };

  const previewStudent: Student = {
    id: student?.id || 'temp-id',
    name: formData.name || 'NAMA SISWA',
    nisn: formData.nisn || '0000000000',
    nipd: formData.nipd || '00000000',
    examNumber: formData.examNumber || '0-00-00-00-000-000-0',
    diplomaNumber: formData.diplomaNumber || 'DN-00 DI 0000000',
    sklNumber: formData.sklNumber || '',
    birthPlace: formData.birthPlace || 'TEMPAT LAHIR',
    birthDate: formData.birthDate || '1 Januari 2005',
    parentName: formData.parentName || 'NAMA ORANG TUA/WALI',
    gender: formData.gender || 'L',
    verval: formData.verval || 'VALID',
    graduated: (formData.graduated || 'LULUS') as any,
    tkaLiterasi: formData.tkaLiterasi || 0,
    tkaNumerasi: formData.tkaNumerasi || 0,
    grades: initializedGrades as any,
    createdAt: student?.createdAt || { seconds: 0, nanoseconds: 0 } as any,
    updatedAt: student?.updatedAt || { seconds: 0, nanoseconds: 0 } as any,
  };

  const isLandscape = gradConfig?.layout?.orientation === 'landscape';
  const paperSize = gradConfig?.layout?.paperSize || 'A4';
  const baseWidth = paperSize === 'F4' ? 813 : 794;
  const baseHeight = paperSize === 'F4' ? 1247 : 1123;
  const templateWidth = isLandscape ? baseHeight : baseWidth;
  const templateHeight = isLandscape ? baseWidth : baseHeight;
  const scale = 0.45;
  const containerWidth = Math.round(templateWidth * scale);
  const containerHeight = Math.round(templateHeight * scale);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto pt-8 pb-12">
      <div className="w-full max-w-7xl rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-6 shadow-2xl mb-8">
        <div className="mb-6 flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-3">
          <h2 className="text-xl font-black text-gray-900 dark:text-white tracking-tight">
            {student ? 'Edit Data Siswa' : 'Tambah Siswa Baru'}
          </h2>
          <button onClick={onClose} className="rounded-full p-2 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 hover:text-gray-650 transition-colors">
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Form */}
          <div className="lg:col-span-7">
            <form onSubmit={handleSubmit} className="space-y-6 font-sans">
              <div className="bg-gray-50 dark:bg-gray-950 p-4 rounded-xl border border-gray-100 dark:border-gray-850/60">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-blue-600 dark:text-blue-400 mb-3">Informasi Identitas</h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Nama Lengkap</label>
                    <input 
                      type="text" 
                      className="w-full rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                      value={formData.name || ''}
                      onChange={e => setFormData({...formData, name: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">NISN</label>
                    <input 
                      type="text" 
                      className="w-full rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                      value={formData.nisn || ''}
                      onChange={e => setFormData({...formData, nisn: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">NIPD</label>
                    <input 
                      type="text" 
                      className="w-full rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                      value={formData.nipd || ''}
                      onChange={e => setFormData({...formData, nipd: e.target.value})}
                      placeholder="Nomor Induk Peserta Didik"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">L/P (Jenis Kelamin)</label>
                    <select 
                      className="w-full rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all cursor-pointer"
                      value={formData.gender || ''}
                      onChange={e => setFormData({...formData, gender: e.target.value})}
                    >
                      <option value="">Pilih</option>
                      <option value="L">L (Laki-laki)</option>
                      <option value="P">P (Perempuan)</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Keterangan Verval</label>
                    <input 
                      type="text" 
                      className="w-full rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                      value={formData.verval || ''}
                      onChange={e => setFormData({...formData, verval: e.target.value})}
                      placeholder="VALID / RESIDU"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Status Kelulusan</label>
                    <select 
                      className="w-full rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2 text-sm font-bold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all cursor-pointer"
                      value={formData.graduated || 'LULUS'}
                      onChange={e => setFormData({...formData, graduated: e.target.value as any})}
                    >
                      <option value="LULUS">LULUS</option>
                      <option value="TIDAK LULUS">TIDAK LULUS</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Tempat Lahir</label>
                    <input 
                      type="text" 
                      className="w-full rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                      value={formData.birthPlace || ''}
                      onChange={e => setFormData({...formData, birthPlace: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Tanggal Lahir</label>
                    <input 
                      type="text" 
                      placeholder="2 Mei 2013"
                      className="w-full rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                      value={formData.birthDate || ''}
                      onChange={e => setFormData({...formData, birthDate: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Nama Orang Tua / Wali</label>
                    <input 
                      type="text" 
                      className="w-full rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                      value={formData.parentName || ''}
                      onChange={e => setFormData({...formData, parentName: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">No. Peserta Ujian</label>
                    <input 
                      type="text" 
                      placeholder="X-XX-XX-X-XXX-XXX-X"
                      className="w-full rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                      value={formData.examNumber || ''}
                      onChange={e => setFormData({...formData, examNumber: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Nomor Ijazah</label>
                    <input 
                      type="text" 
                      className="w-full rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                      value={formData.diplomaNumber || ''}
                      onChange={e => setFormData({...formData, diplomaNumber: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1 col-span-1 md:col-span-1">
                    <label className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider flex items-center justify-between">
                      <span>Nomor SKL (Khusus)</span>
                      <span className="text-[9px] font-normal lowercase italic text-blue-600 dark:text-blue-400">opsional</span>
                    </label>
                    <input 
                      type="text" 
                      placeholder="Kosongkan jika ingin mengikuti SKL utama"
                      className="w-full rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all placeholder:text-[11px] placeholder:font-normal"
                      value={formData.sklNumber || ''}
                      onChange={e => setFormData({...formData, sklNumber: e.target.value})}
                    />
                  </div>
                </div>
              </div>

              <div className="bg-gray-55 dark:bg-gray-955 p-4 rounded-xl border border-gray-150 dark:border-gray-850/60 mt-4">
                <h3 className="text-[10px] font-extrabold uppercase tracking-widest text-[#cf2b70] dark:text-pink-400 mb-3 flex items-center gap-1">
                  <span>●</span> Nilai Tes Kemampuan Akademik (TKA)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">TKA Literasi</label>
                    <input 
                      type="number" 
                      step="0.01"
                      placeholder="0,00"
                      className="w-full rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                      value={formData.tkaLiterasi !== undefined ? formData.tkaLiterasi : ''}
                      onChange={e => setFormData({...formData, tkaLiterasi: parseFloat(e.target.value) || 0})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">TKA Numerasi</label>
                    <input 
                      type="number" 
                      step="0.01"
                      placeholder="0,00"
                      className="w-full rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                      value={formData.tkaNumerasi !== undefined ? formData.tkaNumerasi : ''}
                      onChange={e => setFormData({...formData, tkaNumerasi: parseFloat(e.target.value) || 0})}
                    />
                  </div>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm mt-4">
                <div className="bg-gray-55 dark:bg-gray-950 p-4 border-b border-gray-100 dark:border-gray-800">
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white border-l-4 border-blue-600 pl-3">Input Nilai Rapor & US</h3>
                  <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1 pl-4 uppercase tracking-widest font-bold">
                    Mengacu Pembobotan Nilai SKL: Rata-rata Rapor ({raporWeight}%) + US ({usWeight}%) ({semesterScheme === '7-12' ? 'Semester 7-12' : semesterScheme === '7-11' ? 'Semester 7-11' : 'Semester 9-12'})
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-gray-950 text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider border-b border-gray-100 dark:border-gray-800">
                        <th className="px-4 py-3 border-b border-gray-100 dark:border-gray-800">Mata Pelajaran</th>
                        {(semesterScheme === '7-12' || semesterScheme === '7-11') && (
                          <>
                            <th className="px-2 py-3 border-b border-gray-100 dark:border-gray-800 text-center bg-blue-50/50 dark:bg-blue-955/10">Smt 7</th>
                            <th className="px-2 py-3 border-b border-gray-100 dark:border-gray-800 text-center bg-blue-50/50 dark:bg-blue-955/10">Smt 8</th>
                          </>
                        )}
                        <th className="px-2 py-3 border-b border-gray-100 dark:border-gray-800 text-center bg-blue-50/50 dark:bg-blue-955/10">Smt 9</th>
                        <th className="px-2 py-3 border-b border-gray-100 dark:border-gray-800 text-center bg-blue-50/50 dark:bg-blue-955/10">Smt 10</th>
                        <th className="px-2 py-3 border-b border-gray-100 dark:border-gray-800 text-center bg-blue-50/50 dark:bg-blue-955/10">Smt 11</th>
                        {semesterScheme !== '7-11' && (
                          <th className="px-2 py-3 border-b border-gray-100 dark:border-gray-800 text-center bg-blue-50/50 dark:bg-blue-955/10">Smt 12</th>
                        )}
                        <th className="px-4 py-3 border-b border-gray-100 dark:border-gray-800 text-center bg-amber-50/50 dark:bg-amber-955/10 text-amber-700 dark:text-amber-450">US</th>
                        <th className="px-4 py-3 border-b border-gray-100 dark:border-gray-800 text-center bg-green-50/50 dark:bg-green-955/10 text-green-700 dark:text-green-400 border-l border-gray-100 dark:border-gray-850">AKHIR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-105 dark:divide-gray-800/80">
                      {activeSubjects.map((subject) => {
                        const key = subject.key;
                        const grade = (initializedGrades[key] || initialSubjectGrade()) as SubjectGrade;
                        const final = calculateSubjectFinal(grade, undefined, semesterScheme);
                        return (
                          <tr key={key} className="hover:bg-gray-50/40 dark:hover:bg-gray-850/20 transition-colors">
                            <td className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300 whitespace-nowrap">{subject.label}</td>
                            {(semesterScheme === '7-12' || semesterScheme === '7-11') && (
                              <>
                                <td className="px-1 py-1 bg-blue-50/10 dark:bg-blue-955/5">
                                  <input 
                                    type="number" step="0.01" className="w-16 mx-auto block rounded border border-gray-150 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white p-1.5 text-center focus:border-blue-400 focus:bg-white outline-none"
                                    value={grade.rapor.s7 || 0} onChange={e => handleGradeChange(key, 's7', parseFloat(e.target.value) || 0)}
                                  />
                                </td>
                                <td className="px-1 py-1 bg-blue-50/10 dark:bg-blue-955/5">
                                  <input 
                                    type="number" step="0.01" className="w-16 mx-auto block rounded border border-gray-150 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white p-1.5 text-center focus:border-blue-400 focus:bg-white outline-none"
                                    value={grade.rapor.s8 || 0} onChange={e => handleGradeChange(key, 's8', parseFloat(e.target.value) || 0)}
                                  />
                                </td>
                              </>
                            )}
                            <td className="px-1 py-1 bg-blue-50/10 dark:bg-blue-955/5">
                              <input 
                                type="number" step="0.01" className="w-16 mx-auto block rounded border border-gray-150 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white p-1.5 text-center focus:border-blue-400 focus:bg-white outline-none"
                                value={grade.rapor.s9} onChange={e => handleGradeChange(key, 's9', parseFloat(e.target.value) || 0)}
                              />
                            </td>
                            <td className="px-1 py-1 bg-blue-50/10 dark:bg-blue-955/5">
                              <input 
                                type="number" step="0.01" className="w-16 mx-auto block rounded border border-gray-150 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white p-1.5 text-center focus:border-blue-400 focus:bg-white outline-none"
                                value={grade.rapor.s10} onChange={e => handleGradeChange(key, 's10', parseFloat(e.target.value) || 0)}
                              />
                            </td>
                            <td className="px-1 py-1 bg-blue-50/10 dark:bg-blue-955/5">
                              <input 
                                type="number" step="0.01" className="w-16 mx-auto block rounded border border-gray-150 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white p-1.5 text-center focus:border-blue-400 focus:bg-white outline-none"
                                value={grade.rapor.s11} onChange={e => handleGradeChange(key, 's11', parseFloat(e.target.value) || 0)}
                              />
                            </td>
                            {semesterScheme !== '7-11' && (
                              <td className="px-1 py-1 bg-blue-50/10 dark:bg-blue-955/5">
                                <input 
                                  type="number" step="0.01" className="w-16 mx-auto block rounded border border-gray-150 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white p-1.5 text-center focus:border-blue-400 focus:bg-white outline-none"
                                  value={grade.rapor.s12} onChange={e => handleGradeChange(key, 's12', parseFloat(e.target.value) || 0)}
                                />
                              </td>
                            )}
                            <td className="px-2 py-1 bg-amber-50/10 dark:bg-amber-955/5">
                              <input 
                                type="number" step="0.01" className="w-20 mx-auto block bg-white dark:bg-gray-900 rounded border border-amber-200/55 dark:border-amber-900/40 p-1.5 text-center font-bold text-amber-700 dark:text-amber-450 focus:border-amber-400 focus:bg-white outline-none shadow-sm"
                                value={grade.us} onChange={e => handleGradeChange(key, 'us', parseFloat(e.target.value) || 0)}
                              />
                            </td>
                            <td className="px-4 py-3 text-center font-mono font-black text-green-700 dark:text-green-450 bg-green-50/30 dark:bg-green-955/10 border-l border-green-100 dark:border-green-900/30">
                              {final.toFixed(2).replace('.', ',')}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-6 mt-4 border-t border-gray-100 dark:border-gray-800">
                <button 
                  type="button" 
                  onClick={onClose}
                  className="rounded-lg border border-gray-200 dark:border-gray-710 text-gray-600 dark:text-gray-350 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white px-6 py-3 text-sm font-extrabold transition-all uppercase tracking-widest"
                >
                  Batal
                </button>
                <button 
                  type="button" 
                  onClick={(e) => handleSave(e, true)}
                  className="rounded-lg border border-blue-600 text-blue-600 dark:border-blue-500 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/20 px-6 py-3 text-sm font-bold active:scale-95 transition-all uppercase tracking-widest"
                >
                  Simpan sebagai Draf
                </button>
                <button 
                  type="submit"
                  className="rounded-lg bg-blue-600 px-8 py-3 text-sm font-bold text-white shadow-lg shadow-blue-200/40 dark:shadow-none hover:bg-blue-700 active:scale-95 transition-all uppercase tracking-widest"
                >
                  Simpan Data
                </button>
              </div>
            </form>
          </div>

          {/* Right Column: Real-Time Preview */}
          <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-4">
            <div className="rounded-2xl border border-gray-150 dark:border-gray-800 bg-gray-55/30 dark:bg-gray-900/40 p-4">
              <div className="mb-4 flex items-center justify-between border-b pb-3 border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-2">
                  <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <h3 className="text-xs font-black uppercase tracking-widest text-gray-700 dark:text-gray-300">Pratinjau SKL Real-Time</h3>
                </div>
                <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Skala {scale * 100}%</span>
              </div>

              <div className="flex justify-center bg-gray-100/50 dark:bg-gray-950/60 p-4 rounded-xl border border-gray-150 dark:border-gray-850 shadow-inner overflow-hidden">
                {schoolConfig && gradConfig ? (
                  <div 
                    className="relative overflow-hidden bg-white shadow-lg border border-gray-200 dark:border-gray-800 rounded-lg shrink-0" 
                    style={{ width: `${containerWidth}px`, height: `${containerHeight}px` }}
                  >
                    <div 
                      className="origin-top-left absolute top-0 left-0" 
                      style={{ 
                        width: `${templateWidth}px`, 
                        height: `${templateHeight}px`,
                        transform: `scale(${scale})`
                      }}
                    >
                      <SKLTemplate student={previewStudent} school={schoolConfig as any} grad={gradConfig as any} />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center text-center py-20 px-8 h-[505px]">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-3"></div>
                    <p className="text-xs text-gray-400 dark:text-gray-500 font-semibold">Memuat Konfigurasi Desain SKL...</p>
                  </div>
                )}
              </div>
              <p className="text-[10px] text-gray-400 dark:text-gray-500 italic mt-3 text-center">
                * Tampilan di atas disimulasikan sesuai format cetakan SKL nyata.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
