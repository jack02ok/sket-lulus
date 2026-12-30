import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useSearchParams } from 'react-router-dom';
import { useDocument } from 'react-firebase-hooks/firestore';
import { doc, setDoc, serverTimestamp, getDoc, getDocs, writeBatch } from 'firebase/firestore';
import { db, auth, getUserDoc, getUserCollection } from '../lib/firebase';
import { SchoolConfig, GraduationConfig, Student, TranscriptConfig, EnvelopeConfig, GoodConductConfig, SKDecisionConfig, SKNRConfig, SKNPDConfig, CustomSubject } from '../types';
import { Save, School, Award, CheckCircle2, Layout as LayoutIcon, Image as ImageIcon, Loader2, Maximize2, Move, Type, Paperclip, X, FileText, Mail, Settings as SettingsIcon, ShieldCheck, Plus, Trash2, Sun, Moon, ArrowUp, ArrowDown, Pencil, RotateCcw, BookOpen, User, Database, Download, Upload, AlertTriangle, FileJson, Check } from 'lucide-react';
import { OperationType, handleFirestoreError, cn, DEFAULT_SUBJECTS } from '../lib/utils';
import { LogoUpload } from '../components/LogoUpload';
import { useTheme } from '../components/ThemeContext';
import { SKLTemplate } from './PrintSKL';
import { TranscriptTemplate } from './PrintTranscript';
import { EnvelopeTemplate } from './PrintEnvelope';
import { SKKBTemplate } from './PrintGoodConduct';
import { SKTemplate } from './PrintSK';
import { SKNRTemplate } from './PrintSKNR';
import { SKNPDTemplate } from './PrintSKNPD';
import { VisualMarginOverlay } from '../components/VisualMarginOverlay';

const sanitizeMarginsMm = (margins: { top: number, right: number, bottom: number, left: number } | undefined) => {
  if (!margins) return { top: 20, right: 20, bottom: 20, left: 20 };
  return {
    top: margins.top <= 5 ? Math.round(margins.top * 25.4) : margins.top,
    right: margins.right <= 5 ? Math.round(margins.right * 25.4) : margins.right,
    bottom: margins.bottom <= 5 ? Math.round(margins.bottom * 25.4) : margins.bottom,
    left: margins.left <= 5 ? Math.round(margins.left * 25.4) : margins.left,
  };
};

export function Settings() {
  const [schoolDoc, schoolLoading] = useDocument(getUserDoc('settings', 'school'));
  const [gradDoc, gradLoading] = useDocument(getUserDoc('settings', 'graduation'));
  const [transDoc, transLoading] = useDocument(getUserDoc('settings', 'transcript'));
  const [envDoc, envLoading] = useDocument(getUserDoc('settings', 'envelope'));
  const [skkbDoc, skkbLoading] = useDocument(getUserDoc('settings', 'good_conduct'));
  const [skDecisionDoc, skDecisionLoading] = useDocument(getUserDoc('settings', 'sk_decision'));
  const [sknrDoc, sknrLoading] = useDocument(getUserDoc('settings', 'sknr'));
  const [sknpdDoc, sknpdLoading] = useDocument(getUserDoc('settings', 'sknpd'));

  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<'school' | 'skl' | 'transcript' | 'envelope' | 'skkb' | 'sk_decision' | 'sknr' | 'sknpd' | 'backup'>('school');
  
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['school', 'skl', 'transcript', 'envelope', 'skkb', 'sk_decision', 'sknr', 'sknpd', 'backup'].includes(tabParam)) {
      setActiveTab(tabParam as any);
    }
  }, [searchParams]);

  const { theme, setTheme } = useTheme();

  const [showMarginOverlay, setShowMarginOverlay] = useState(true);

  const [schoolState, setSchoolState] = useState<SchoolConfig>({
    kabupaten: 'BOGOR',
    dinas: 'DINAS PENDIDIKAN',
    schoolName: 'SDN CIHERANG 04',
    semesterScheme: '9-12',
    kecamatan: 'DRAMAGA',
    zipCode: '',
    address: 'Jl. Ciherang Gede Desa Ciherang Kec. Dramaga Kab. Bogor',
    nss: '101020230011',
    npsn: '20230463',
    email: 'ciherang04dramaga@gmail.com',
    logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/Lambang_Kabupaten_Bogor.svg/1200px-Lambang_Kabupaten_Bogor.svg.png',
    headerSettings: {
      fontSizeKab: 14,
      fontSizeDinas: 16,
      fontSizeSchool: 24,
      fontSizeAddress: 12,
      fontFamily: 'sans-serif',
      alignment: 'center',
      logoSize: 96
    },
    fullHeaderUrl: '',
    envelopeHeaderUrl: '',
    useFullHeaderImage: false,
    useEnvelopeHeaderImage: false,
    principalName: 'Ukar, S.Pd.SD',
    principalNip: '196701011993011002',
    signatureSpace: 96
  });

  const [gradState, setGradState] = useState<GraduationConfig>({
    skNumber: '400.3.11/ 0.01-20230463',
    skDate: '2 Juni 2025',
    sklDate: '2 Juni 2025',
    academicYear: '2024/2025',
    weighting: {
      rapor: 70,
      us: 30
    },
    layout: {
      fontSize: 14,
      showGrades: true,
      useColor: false,
      paperSize: 'A4',
      orientation: 'portrait',
      margins: { top: 20, right: 20, bottom: 20, left: 20 },
      fontFamily: 'serif',
      lineHeight: 1.25,
      showQrCode: true,
      signatureSpace: 96
    }
  });

  const [transState, setTransState] = useState<TranscriptConfig>({
    skNumber: '400.3.11/ 0.01-20230463',
    transcriptDate: '30 Juni 2025',
    location: 'Kab. Bogor',
    layout: {
      fontSize: 14,
      useColor: false,
      paperSize: 'A4',
      orientation: 'portrait',
      margins: { top: 20, right: 20, bottom: 20, left: 20 },
      fontFamily: 'serif',
      showQrCode: true
    }
  });

  const [envState, setEnvState] = useState<EnvelopeConfig>({
    layout: {
      paperSize: '230x110', 
      orientation: 'landscape',
      margins: { top: 10, right: 10, bottom: 10, left: 10 },
      fontSize: 12,
      fontFamily: 'sans-serif',
      useColor: true,
      showLogo: true,
      fullHeaderHeight: 30,
      logoSize: 96,
      headerMarginTop: 0,
      headerMarginBottom: 6,
      headerMarginLeft: 0,
      headerWidthPercent: 100
    },
    recipient: {
      paddingLeft: 120,
      paddingTop: 50,
      fontSize: 16
    }
  });

  const [skkbState, setSkkbState] = useState<GoodConductConfig>({
    layout: {
      fontSize: 12,
      fontFamily: 'serif',
      showGrades: false,
      useColor: true,
      showQrCode: true
    },
    content: {
      letterNumber: '.../.../.../2026',
      openingText: 'Kepala Sekolah Dasar Negeri Pasir Angin 01 Kecamatan Megamendung Kabupaten Bogor, dengan ini menerangkan bahwa:',
      closingText: 'Demikian surat keterangan ini dibuat dengan sebenarnya agar dapat dipergunakan sebagaimana mestinya.',
      place: 'Megamendung',
      date: '2026-06-15'
    }
  });

  const [skDecisionState, setSkDecisionState] = useState<SKDecisionConfig>({
    letterNumber: '400.3.11/ 125-20230463/2026',
    academicYear: '2025/2026',
    decisionPlace: 'Pasir Angin',
    decisionDate: '2 Juni 2026',
    plenoDate: '29 Mei 2026',
    classLevel: 'VI',
    layout: {
      fontSize: 11,
      fontFamily: 'font-serif',
      paperSize: 'F4',
      orientation: 'portrait',
      margins: { top: 20, right: 20, bottom: 20, left: 20 },
      lineHeight: 1.25,
      showQrCode: true,
      useColor: true,
    },
    menimbangList: [
      'bahwa pendidikan merupakan proses pembentukan karakter, peningkatan kompetensi, serta pengembangan potensi peserta didik secara utuh dan berkelanjutan;',
      'bahwa peserta didik kelas VI Tahun Ajaran 2025/2026 telah menyelesaikan seluruh program pembelajaran, mengikuti proses evaluasi satuan pendidikan, serta menunjukkan capaian kompetensi, sikap, pengetahuan, dan keterampilan sesuai ketentuan yang berlaku;',
      'bahwa berdasarkan hasil rapat pleno dewan guru tentang penetapan kelulusan peserta didik yang dilaksanakan pada tanggal 29 Mei 2026, seluruh proses penilaian telah dilaksanakan secara objektif, transparan, akuntabel dan berkeadilan;',
      'bahwa berdasarkan pertimbangan sebagaimana dimaksud pada huruf a, huruf b dan huruf c, perlu menetapkan Surat Keputusan Kepala Sekolah tentang Penetapan Kelulusan Peserta Didik Tahun Ajaran 2025/2026;'
    ],
    mengingatList: [
      'Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional;',
      'Peraturan Pemerintah Nomor 57 Tahun 2021 tentang Standar Nasional Pendidikan sebagaimana telah diubah melalui Peraturan Pemerintah Nomor 4 Tahun 2022;',
      'Peraturan Menteri Pendidikan Dasar dan Menengah Nomor 10 Tahun 2025 tentang Standar Kompetensi Lulusan;',
      'Peraturan Menteri Pendidikan, Kebudayaan, Riset dan Teknologi Republik Indonesia Nomor 21 tahun 2022 tentang Standar Penilaian Pendidikan;',
      'Peraturan Menteri Pendidikan Dasar dan Menengah Nomor 13 Tahun 2025 tentang Kurikulum;',
      'Peraturan Menteri Pendidikan, Kebudayaan, Riset dan Teknologi Republik Indonesia Nomor 58 Tahun 2024 tentang Ijazah Jenjang Pendidikan Dasar dan Menengah;',
      'Kalender Pendidikan Tahun Ajaran 2025/2026;',
      'Hasil Rapat Dewan Guru SDN CIHERANG 04 Kecamatan DRAMAGA, tanggal 29 Mei 2026 tentang Penetapan Kelulusan Peserta Didik Tahun Ajaran 2025/2026.'
    ]
  });

  const [sknrState, setSknrState] = useState<SKNRConfig>({
    letterNumber: '400.3.11 / 129-20230463/2026',
    letterDate: '2 Juni 2026',
    placeName: 'Megamendung',
    layout: {
      fontSize: 12,
      fontFamily: 'font-serif',
      paperSize: 'A4',
      orientation: 'portrait',
      margins: { top: 20, right: 20, bottom: 20, left: 20 },
      useColor: true,
      showQrCode: true,
    }
  });

  const [sknpdState, setSknpdState] = useState<SKNPDConfig>({
    letterNumber: '400.3.11 / 130-20230463/2026',
    letterDate: '2 Juni 2026',
    placeName: 'Megamendung',
    layout: {
      fontSize: 11,
      fontFamily: 'font-serif',
      paperSize: 'A4',
      orientation: 'portrait',
      margins: { top: 12, right: 15, bottom: 12, left: 15 },
      useColor: true,
      showQrCode: true,
    }
  });

  const dummySubject = (val: number) => ({
    rapor: { s7: val + 2, s8: val + 1, s9: val, s10: val, s11: val, s12: val },
    us: val
  });

  const dummyStudent: Student = {
    name: 'CONTOH NAMA SISWA',
    nisn: '0123456789',
    birthPlace: 'BOGOR',
    birthDate: '1 JANUARI 2013',
    graduated: 'LULUS',
    grades: {
      pabp: dummySubject(90.5),
      pancasila: dummySubject(85.0),
      indonesia: dummySubject(88.75),
      matematika: dummySubject(82.0),
      ipas: dummySubject(84.5),
      pjok: dummySubject(86.0),
      seni: dummySubject(87.25),
      inggris: dummySubject(85.0),
      mulok: dummySubject(89.0)
    }
  };

  const [newSubName, setNewSubName] = useState('');
  const [newSubKey, setNewSubKey] = useState('');
  const [newSubIsMulok, setNewSubIsMulok] = useState(false);
  const [editingSubKey, setEditingSubKey] = useState<string | null>(null);

  const handleNameChange = (val: string) => {
    setNewSubName(val);
    if (!editingSubKey) {
      const keyVal = val.toLowerCase()
        .replace(/[^a-z0-9]/g, '_')
        .replace(/_+/g, '_')
        .replace(/^_+|_+$/g, '');
      setNewSubKey(keyVal);
    }
  };

  const getSubjectsList = () => {
    return schoolState.customSubjects || DEFAULT_SUBJECTS;
  };

  const handleAddOrEditSubject = () => {
    if (!newSubName.trim() || !newSubKey.trim()) {
      alert('Nama dan Kode database mata pelajaran tidak boleh kosong!');
      return;
    }

    const currentList = [...getSubjectsList()];

    if (editingSubKey) {
      const idx = currentList.findIndex(s => s.key === editingSubKey);
      if (idx !== -1) {
        currentList[idx] = {
          key: newSubKey,
          label: newSubName,
          isMulok: newSubIsMulok
        };
      }
      setEditingSubKey(null);
    } else {
      if (currentList.some(s => s.key === newSubKey)) {
        alert('Kode database mata pelajaran sudah digunakan! Gunakan kode unik lain.');
        return;
      }
      currentList.push({
        key: newSubKey,
        label: newSubName,
        isMulok: newSubIsMulok
      });
    }

    setSchoolState(prev => ({ ...prev, customSubjects: currentList }));
    setNewSubName('');
    setNewSubKey('');
    setNewSubIsMulok(false);
  };

  const handleStartEditSubject = (sub: CustomSubject) => {
    setEditingSubKey(sub.key);
    setNewSubName(sub.label);
    setNewSubKey(sub.key);
    setNewSubIsMulok(sub.isMulok);
  };

  const handleCancelEdit = () => {
    setEditingSubKey(null);
    setNewSubName('');
    setNewSubKey('');
    setNewSubIsMulok(false);
  };

  const [subjectToDelete, setSubjectToDelete] = useState<CustomSubject | null>(null);

  const handleDeleteSubject = (sub: CustomSubject) => {
    setSubjectToDelete(sub);
  };

  const handleMoveSubject = (index: number, direction: 'up' | 'down') => {
    const list = [...getSubjectsList()];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= list.length) return;

    const temp = list[index];
    list[index] = list[targetIdx];
    list[targetIdx] = temp;

    setSchoolState(prev => ({ ...prev, customSubjects: list }));
  };

  const [showSubjectResetConfirm, setShowSubjectResetConfirm] = useState(false);

  const handleResetSubjectsToDefault = () => {
    setShowSubjectResetConfirm(true);
  };

  const confirmResetSubjects = () => {
    setSchoolState(prev => ({ ...prev, customSubjects: DEFAULT_SUBJECTS }));
    handleCancelEdit();
    setShowSubjectResetConfirm(false);
  };

  const [showToast, setShowToast] = useState(false);

  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedBackup, setParsedBackup] = useState<any | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [restoreSuccess, setRestoreSuccess] = useState(false);

  const handleBackup = async () => {
    setIsBackingUp(true);
    try {
      // 1. Fetch settings documents
      const settingsKeys = ['school', 'graduation', 'transcript', 'envelope', 'good_conduct', 'sk_decision', 'sknr', 'sknpd'];
      const settingsData: Record<string, any> = {};
      
      for (const key of settingsKeys) {
        const docRef = getUserDoc('settings', key);
        const sSnap = await getDoc(docRef);
        if (sSnap.exists()) {
          settingsData[key] = sSnap.data();
        }
      }

      // 2. Fetch students
      const studentsColRef = getUserCollection('students');
      const studentsSnap = await getDocs(studentsColRef);
      const studentsData: any[] = [];
      studentsSnap.forEach(docSnap => {
        studentsData.push({
          id: docSnap.id,
          ...docSnap.data()
        });
      });

      const backupPayload = {
        version: "1.0",
        appName: "Sistem Kelulusan Siswa",
        backupDate: new Date().toISOString(),
        settings: settingsData,
        students: studentsData
      };

      const jsonString = JSON.stringify(backupPayload, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const downloadAnchor = document.createElement('a');
      downloadAnchor.href = url;
      downloadAnchor.download = `Backup_Sim_Lulus_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      document.body.removeChild(downloadAnchor);
      URL.revokeObjectURL(url);

      toast.success("Cadangan data berhasil diunduh!");
    } catch (err) {
      console.error("Backup failed:", err);
      toast.error("Gagal mencadangkan data.");
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      setParsedBackup(null);
      setRestoreError(null);
      return;
    }

    setSelectedFile(file);
    setRestoreError(null);
    setRestoreSuccess(false);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const json = JSON.parse(text);

        if (!json || typeof json !== 'object') {
          throw new Error("Format file JSON tidak standar.");
        }

        if (!json.settings && !json.students) {
          throw new Error("File tidak mengandung data pengaturan atau data siswa yang valid.");
        }

        setParsedBackup({
          version: json.version || "1.0",
          backupDate: json.backupDate || new Date().toISOString(),
          settings: json.settings || {},
          students: Array.isArray(json.students) ? json.students : []
        });
      } catch (err: any) {
        console.error(err);
        setRestoreError(err.message || "Gagal membaca atau menguraikan file JSON.");
        setParsedBackup(null);
      }
    };
    reader.readAsText(file);
  };

  const handleRestore = async () => {
    if (!parsedBackup) return;
    setIsRestoring(true);
    setRestoreError(null);

    try {
      const ts = serverTimestamp();
      const restorePromises: Promise<any>[] = [];

      // 1. Restore School settings if available
      if (parsedBackup.settings.school) {
        restorePromises.push(setDoc(getUserDoc('settings', 'school'), { ...parsedBackup.settings.school, updatedAt: ts }));
        setSchoolState(parsedBackup.settings.school);
      }

      // 2. Restore Graduation settings if available
      if (parsedBackup.settings.graduation) {
        restorePromises.push(setDoc(getUserDoc('settings', 'graduation'), { ...parsedBackup.settings.graduation, updatedAt: ts }));
        setGradState(parsedBackup.settings.graduation);
      }

      // 3. Restore Transcript settings if available
      if (parsedBackup.settings.transcript) {
        restorePromises.push(setDoc(getUserDoc('settings', 'transcript'), { ...parsedBackup.settings.transcript, updatedAt: ts }));
        setTransState(parsedBackup.settings.transcript);
      }

      // 4. Restore Envelope settings if available
      if (parsedBackup.settings.envelope) {
        restorePromises.push(setDoc(getUserDoc('settings', 'envelope'), { ...parsedBackup.settings.envelope, updatedAt: ts }));
        setEnvState(parsedBackup.settings.envelope);
      }

      // 5. Restore Good Conduct settings if available
      if (parsedBackup.settings.good_conduct) {
        restorePromises.push(setDoc(getUserDoc('settings', 'good_conduct'), { ...parsedBackup.settings.good_conduct, updatedAt: ts }));
        setSkkbState(parsedBackup.settings.good_conduct);
      }

      // 6. Restore SK Decision settings if available
      if (parsedBackup.settings.sk_decision) {
        restorePromises.push(setDoc(getUserDoc('settings', 'sk_decision'), { ...parsedBackup.settings.sk_decision, updatedAt: ts }));
        setSkDecisionState(parsedBackup.settings.sk_decision);
      }

      // 7. Restore SKNR settings if available
      if (parsedBackup.settings.sknr) {
        restorePromises.push(setDoc(getUserDoc('settings', 'sknr'), { ...parsedBackup.settings.sknr, updatedAt: ts }));
        setSknrState(parsedBackup.settings.sknr);
      }

      // 8. Restore SKNPD settings if available
      if (parsedBackup.settings.sknpd) {
        restorePromises.push(setDoc(getUserDoc('settings', 'sknpd'), { ...parsedBackup.settings.sknpd, updatedAt: ts }));
        setSknpdState(parsedBackup.settings.sknpd);
      }

      // 9. Restore Student records if available
      if (parsedBackup.students && parsedBackup.students.length > 0) {
        parsedBackup.students.forEach((student: any) => {
          const studentId = student.id;
          if (!studentId) {
            const newDocRef = doc(getUserCollection('students'));
            const cleanStudent = { ...student, updatedAt: ts };
            delete cleanStudent.id;
            restorePromises.push(setDoc(newDocRef, cleanStudent));
          } else {
            const studentDocRef = doc(db, 'users', auth.currentUser!.uid, 'students', studentId);
            restorePromises.push(setDoc(studentDocRef, { ...student, updatedAt: ts }));
          }
        });
      }

      if (restorePromises.length > 0) {
        await Promise.all(restorePromises);
      }

      setRestoreSuccess(true);
      setSelectedFile(null);
      setParsedBackup(null);
      toast.success("Pemulihan data berhasil diselesaikan!");
    } catch (err: any) {
      console.error("Restore failed:", err);
      setRestoreError(err.message || "Gagal memulihkan sebagian atau seluruh data.");
      toast.error("Gagal memulihkan data.");
    } finally {
      setIsRestoring(false);
    }
  };

  useEffect(() => {
    if (schoolDoc?.exists()) {
      const data = schoolDoc.data() as SchoolConfig;
      setSchoolState(prev => ({ 
        ...prev, 
        ...data,
        semesterScheme: data.semesterScheme || '9-12',
        headerSettings: { ...prev.headerSettings, ...data.headerSettings }
      }));
    }
    if (gradDoc?.exists()) {
      const data = gradDoc.data() as GraduationConfig;
      setGradState(prev => {
        const nextLayout = { ...prev.layout, ...data.layout };
        if (nextLayout.margins) {
          nextLayout.margins = sanitizeMarginsMm(nextLayout.margins);
        }
        return { 
          ...prev, 
          ...data,
          layout: nextLayout 
        };
      });
    }
    if (transDoc?.exists()) {
      const data = transDoc.data() as TranscriptConfig;
      setTransState(prev => {
        const nextLayout = { ...prev.layout, ...data.layout };
        if (nextLayout.margins) {
          nextLayout.margins = sanitizeMarginsMm(nextLayout.margins);
        }
        return { 
          ...prev, 
          ...data,
          layout: nextLayout 
        };
      });
    }
    if (envDoc?.exists()) {
      const data = envDoc.data() as EnvelopeConfig;
      setEnvState(prev => ({ 
        ...prev, 
        ...data,
        layout: { ...prev.layout, ...data.layout },
        recipient: { ...prev.recipient, ...data.recipient }
      }));
    }
    if (skkbDoc?.exists()) {
      const data = skkbDoc.data() as GoodConductConfig;
      setSkkbState(prev => ({ 
        ...prev, 
        ...data,
        layout: { ...prev.layout, ...data.layout },
        content: { ...prev.content, ...data.content }
      }));
    }
    if (skDecisionDoc?.exists()) {
      const data = skDecisionDoc.data() as SKDecisionConfig;
      setSkDecisionState(prev => {
        const nextLayout = { ...prev.layout, ...data.layout };
        if (nextLayout.margins) {
          nextLayout.margins = sanitizeMarginsMm(nextLayout.margins);
        }
        return { 
          ...prev, 
          ...data,
          layout: nextLayout,
          menimbangList: data.menimbangList || prev.menimbangList,
          mengingatList: data.mengingatList || prev.mengingatList
        };
      });
    }
    if (sknrDoc?.exists()) {
      const data = sknrDoc.data() as SKNRConfig;
      setSknrState(prev => {
        const nextLayout = { ...prev.layout, ...data.layout };
        if (nextLayout.margins) {
          nextLayout.margins = sanitizeMarginsMm(nextLayout.margins);
        }
        return { 
          ...prev, 
          ...data,
          layout: nextLayout
        };
      });
    }
    if (sknpdDoc?.exists()) {
      const data = sknpdDoc.data() as SKNPDConfig;
      setSknpdState(prev => {
        const nextLayout = { ...prev.layout, ...data.layout };
        if (nextLayout.margins) {
          nextLayout.margins = sanitizeMarginsMm(nextLayout.margins);
        }
        return { 
          ...prev, 
          ...data,
          layout: nextLayout
        };
      });
    }
  }, [schoolDoc, gradDoc, transDoc, envDoc, skkbDoc, skDecisionDoc, sknrDoc, sknpdDoc]);

  const handleFileUpload = (field: 'logoUrl' | 'stampUrl' | 'signatureUrl' | 'fullHeaderUrl' | 'envelopeHeaderUrl') => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check if it's an image
    if (!file.type.startsWith('image/')) {
      alert('Mohon pilih file gambar.');
      return;
    }

    if (file.size > 800000) { // Limit to 800KB for Firestore (Base64 adds ~33% overhead, doc limit 1MB)
      alert('Ukuran file terlalu besar. Maksimal 800KB agar bisa disimpan di database.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (evt) => {
      const base64 = evt.target?.result as string;
      setSchoolState(prev => ({ ...prev, [field]: base64 }));
    };
    reader.readAsDataURL(file);
    // Clear input so same file can be selected again
    e.target.value = '';
  };

  const handleRemoveFile = (field: 'logoUrl' | 'stampUrl' | 'signatureUrl' | 'fullHeaderUrl' | 'envelopeHeaderUrl') => {
    setSchoolState(prev => ({ ...prev, [field]: '' }));
  };

  const handleSave = async () => {
    try {
      const ts = serverTimestamp();
      const updatedGradState = {
        ...gradState,
        skNumber: skDecisionState.letterNumber || '',
        skDate: skDecisionState.decisionDate || '',
        academicYear: skDecisionState.academicYear || ''
      };

      await Promise.all([
        setDoc(getUserDoc('settings', 'school'), { ...schoolState, updatedAt: ts }),
        setDoc(getUserDoc('settings', 'graduation'), { ...updatedGradState, updatedAt: ts }),
        setDoc(getUserDoc('settings', 'transcript'), { ...transState, updatedAt: ts }),
        setDoc(getUserDoc('settings', 'envelope'), { ...envState, updatedAt: ts }),
        setDoc(getUserDoc('settings', 'good_conduct'), { ...skkbState, updatedAt: ts }),
        setDoc(getUserDoc('settings', 'sk_decision'), { ...skDecisionState, updatedAt: ts }),
        setDoc(getUserDoc('settings', 'sknr'), { ...sknrState, updatedAt: ts }),
        setDoc(getUserDoc('settings', 'sknpd'), { ...sknpdState, updatedAt: ts })
      ]);
      
      setGradState(updatedGradState);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'settings', auth);
    }
  };

  if (schoolLoading || gradLoading || transLoading || envLoading || skkbLoading || skDecisionLoading || sknrLoading || sknpdLoading) return (
    <div className="flex h-64 items-center justify-center text-gray-400">
      <Loader2 className="h-8 w-8 animate-spin" />
    </div>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-8 font-sans">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-gray-900">Pengaturan</h1>
          <p className="text-gray-500 font-medium">Sesuaikan format dokumen dan identitas sekolah.</p>
        </div>
        <button 
          onClick={handleSave}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-8 py-3 font-bold text-white shadow-xl shadow-blue-200 transition-all hover:bg-blue-700 active:scale-95"
        >
          <Save className="h-5 w-5" />
          Simpan Semua
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 bg-gray-50/80 dark:bg-gray-950/40 rounded-2xl border border-gray-200/60 dark:border-gray-800/50">
        <TabButton active={activeTab === 'school'} onClick={() => setActiveTab('school')} icon={School} label="Identitas Sekolah" />
        <TabButton active={activeTab === 'skl'} onClick={() => setActiveTab('skl')} icon={Award} label="Format SKL" />
        <TabButton active={activeTab === 'transcript'} onClick={() => setActiveTab('transcript')} icon={FileText} label="Format Transkrip" />
        <TabButton active={activeTab === 'sk_decision'} onClick={() => setActiveTab('sk_decision')} icon={SettingsIcon} label="Format SK Kasek" />
        <TabButton active={activeTab === 'sknr'} onClick={() => setActiveTab('sknr')} icon={CheckCircle2} label="Format SKNR" />
        <TabButton active={activeTab === 'sknpd'} onClick={() => setActiveTab('sknpd')} icon={FileText} label="Format SKNPD" />
        <TabButton active={activeTab === 'envelope'} onClick={() => setActiveTab('envelope')} icon={Mail} label="Format Amplop" />
        <TabButton active={activeTab === 'skkb'} onClick={() => setActiveTab('skkb')} icon={ShieldCheck} label="Format SKKB" />
        <TabButton active={activeTab === 'backup'} onClick={() => setActiveTab('backup')} icon={Database} label="Cadangan Data" />
      </div>

      <div className="space-y-8 animate-in fade-in duration-500">
        {activeTab === 'school' && (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="space-y-8">
              <div className="rounded-2xl border bg-white p-8 shadow-sm">
                <div className="mb-6 flex items-center gap-3 border-b pb-4">
                  <School className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Identitas Sekolah</h2>
                </div>
                <div className="space-y-6">
                  <Input label="Header Atas (KABUPATEN)" value={schoolState.kabupaten} onChange={v => setSchoolState({...schoolState, kabupaten: v})} />
                  <Input label="Dinas Pendidikan" value={schoolState.dinas} onChange={v => setSchoolState({...schoolState, dinas: v})} />
                  <Input label="Nama Sekolah" value={schoolState.schoolName} onChange={v => setSchoolState({...schoolState, schoolName: v})} />
                  <div className="grid grid-cols-2 gap-4">
                    <Input label="Kecamatan" value={schoolState.kecamatan} onChange={v => setSchoolState({...schoolState, kecamatan: v})} />
                    <Input label="Kodepos" value={schoolState.zipCode} onChange={v => setSchoolState({...schoolState, zipCode: v})} />
                  </div>
                  <Input label="Alamat Lengkap" value={schoolState.address} onChange={v => setSchoolState({...schoolState, address: v})} />
                  <div className="grid grid-cols-2 gap-4">
                    <Input label="NPSN" value={schoolState.npsn} onChange={v => setSchoolState({...schoolState, npsn: v})} />
                    <Input label="NSS" value={schoolState.nss} onChange={v => setSchoolState({...schoolState, nss: v})} />
                  </div>
                  <Input label="E-mail Sekolah" value={schoolState.email} onChange={v => setSchoolState({...schoolState, email: v})} />
                  
                  <div className="space-y-1">
                    <label className="text-xs font-black uppercase tracking-wider text-gray-500">Pilihan Semester Nilai Rapor</label>
                    <select
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-bold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all text-gray-700 bg-white"
                      value={schoolState.semesterScheme || '9-12'}
                      onChange={e => setSchoolState({...schoolState, semesterScheme: e.target.value as any})}
                    >
                      <option value="9-12">Semester 9-12 (Nilai Kelas 5 & 6)</option>
                      <option value="7-12">Semester 7-12 (Nilai Kelas 4, 5 & 6)</option>
                      <option value="7-11">Semester 7-11 (Nilai Kelas 4, 5 & Kelas 6 Smt 1)</option>
                    </select>
                    <p className="text-[10px] text-gray-500">Menentukan input semester raport siswa dan format perhitungan rata-rata nilai raport pada SKL serta transkrip.</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                    <Input label="Nama Kepala Sekolah" value={schoolState.principalName} onChange={v => setSchoolState({...schoolState, principalName: v})} />
                    <Input label="NIP Kepala Sekolah" value={schoolState.principalNip} onChange={v => setSchoolState({...schoolState, principalNip: v})} />
                  </div>

                  <div className="space-y-1 pt-4 border-t">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Jarak Tanda Tangan Kepala Sekolah (Semua Dokumen)</label>
                      <span className="text-xs font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">{schoolState.signatureSpace ?? 96} px</span>
                    </div>
                    <input 
                      type="range" min="20" max="240" step="4"
                      value={schoolState.signatureSpace ?? 96}
                      onChange={e => setSchoolState({
                        ...schoolState,
                        signatureSpace: parseInt(e.target.value) || 96
                      })}
                      className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                    />
                    <p className="text-[10px] text-gray-500">Mengatur area tinggi ruang tanda tangan Kepala Sekolah pada semua dokumen (SKL, Transkrip, SK, SKNR, Surat Kelakuan Baik).</p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border bg-white p-8 shadow-sm">
                <div className="mb-6 flex items-center gap-3 border-b pb-4">
                  <ImageIcon className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Kop & Media</h2>
                </div>
                <div className="space-y-6">
                  <div className="flex items-center justify-between pb-4 border-b">
                    <div>
                      <h3 className="text-sm font-bold text-gray-900">Gunakan Gambar Kop Lengkap</h3>
                      <p className="text-[10px] text-gray-500">Jika aktif, sistem menggunakan satu gambar penuh sebagai kop surat.</p>
                    </div>
                    <button 
                      onClick={() => setSchoolState({...schoolState, useFullHeaderImage: !schoolState.useFullHeaderImage})}
                      className={cn(
                        "relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none",
                        schoolState.useFullHeaderImage ? "bg-blue-600" : "bg-gray-200"
                      )}
                    >
                      <span className={cn(
                        "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                        schoolState.useFullHeaderImage ? "translate-x-6" : "translate-x-1"
                      )} />
                    </button>
                  </div>

                  {schoolState.useFullHeaderImage ? (
                    <FileUpload 
                      label="Gambar Kop Surat Lengkap" 
                      currentUrl={schoolState.fullHeaderUrl} 
                      onFileChange={handleFileUpload('fullHeaderUrl')}
                      onRemove={() => handleRemoveFile('fullHeaderUrl')}
                    />
                  ) : (
                    <>
                      <LogoUpload 
                        label="Logo Sekolah" 
                        currentUrl={schoolState.logoUrl} 
                        persistedUrl={schoolDoc?.data()?.logoUrl}
                        onLogoChange={(base64) => setSchoolState(prev => ({ ...prev, logoUrl: base64 }))}
                        onRemove={() => handleRemoveFile('logoUrl')}
                      />
                      <div className="space-y-1">
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Ukuran Logo (px)</label>
                          <span className="text-xs font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">{schoolState.headerSettings?.logoSize}px</span>
                        </div>
                        <input 
                          type="range" min="60" max="150" 
                          value={schoolState.headerSettings?.logoSize || 96}
                          onChange={e => setSchoolState({
                            ...schoolState,
                            headerSettings: { ...schoolState.headerSettings!, logoSize: parseInt(e.target.value) }
                          })}
                          className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-8">
              <div className="rounded-2xl border bg-white p-8 shadow-sm">
                <div className="mb-6 flex items-center gap-3 border-b pb-4">
                  <Type className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Custom Kop Surat</h2>
                </div>
                {!schoolState.useFullHeaderImage ? (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Jenis Font Kop</label>
                        <select 
                          className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                          value={schoolState.headerSettings?.fontFamily || 'sans-serif'}
                          onChange={e => setSchoolState({
                            ...schoolState,
                            headerSettings: { ...schoolState.headerSettings!, fontFamily: e.target.value }
                          })}
                        >
                          <option value="serif">Times New Roman (Serif)</option>
                          <option value="sans-serif">Arial / Helvetica (Sans-Serif)</option>
                          <option value="mono">Courier / Consolas (Monospace)</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Posisi Isi Kop</label>
                        <select 
                          className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                          value={schoolState.headerSettings?.alignment || 'center'}
                          onChange={e => setSchoolState({
                            ...schoolState,
                            headerSettings: { ...schoolState.headerSettings!, alignment: e.target.value as any }
                          })}
                        >
                          <option value="left">Rata Kiri</option>
                          <option value="center">Rata Tengah</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                      <FontSlider label="Font KABUPATEN" value={schoolState.headerSettings?.fontSizeKab || 14} min={10} max={24} onChange={v => setSchoolState({...schoolState, headerSettings: {...schoolState.headerSettings!, fontSizeKab: v}})} />
                      <FontSlider label="Font DINAS" value={schoolState.headerSettings?.fontSizeDinas || 16} min={10} max={28} onChange={v => setSchoolState({...schoolState, headerSettings: {...schoolState.headerSettings!, fontSizeDinas: v}})} />
                      <FontSlider label="Font SEKOLAH" value={schoolState.headerSettings?.fontSizeSchool || 24} min={12} max={36} onChange={v => setSchoolState({...schoolState, headerSettings: {...schoolState.headerSettings!, fontSizeSchool: v}})} />
                      <FontSlider label="Font ALAMAT" value={schoolState.headerSettings?.fontSizeAddress || 12} min={8} max={16} onChange={v => setSchoolState({...schoolState, headerSettings: {...schoolState.headerSettings!, fontSizeAddress: v}})} />
                    </div>
                  </div>
                ) : (
                  <div className="p-8 text-center border-2 border-dashed border-gray-200 rounded-xl bg-gray-50">
                    <LayoutIcon className="h-10 w-10 text-gray-300 mx-auto mb-2" />
                    <p className="text-xs font-bold text-gray-400">Pengaturan Custom Kop dinonaktifkan karena menggunakan Gambar Kop Lengkap.</p>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border bg-white p-8 shadow-sm">
                <div className="mb-6 flex items-center gap-3 border-b pb-4">
                  <ImageIcon className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Tanda Tangan & Stempel</h2>
                </div>
                <div className="space-y-6">
                  <FileUpload 
                    label="Tanda Tangan Kepala Sekolah" 
                    currentUrl={schoolState.signatureUrl} 
                    onFileChange={handleFileUpload('signatureUrl')}
                    onRemove={() => handleRemoveFile('signatureUrl')}
                  />
                  <FileUpload 
                    label="Stempel Sekolah (Cap)" 
                    currentUrl={schoolState.stampUrl} 
                    onFileChange={handleFileUpload('stampUrl')}
                    onRemove={() => handleRemoveFile('stampUrl')}
                  />
                </div>
              </div>

              <div className="rounded-2xl border bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800/80 p-8 shadow-sm">
                <div className="mb-6 flex items-center gap-3 border-b pb-4 border-gray-200 dark:border-gray-800">
                  <Sun className="h-6 w-6 text-blue-600 dark:text-amber-500" />
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Pilih Tema Aplikasi</h2>
                </div>
                <div className="space-y-4">
                  <p className="text-xs text-gray-500 dark:text-gray-400">Pilih tema tampilan untuk kenyamanan visual Anda selama menggunakan sistem ini.</p>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => setTheme('light')}
                      className={cn(
                        "flex flex-col items-center gap-3 p-4 rounded-xl border text-center transition-all",
                        theme === 'light'
                          ? "border-blue-600 bg-blue-50/50 text-blue-700 dark:bg-blue-950/20 dark:text-blue-300 dark:border-blue-500"
                          : "border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700 text-gray-600 dark:text-gray-400"
                      )}
                    >
                      <Sun className={cn("h-6 w-6", theme === 'light' ? "text-blue-600 dark:text-amber-500" : "text-gray-450")} />
                      <div className="space-y-0.5">
                        <p className="text-sm font-bold">Mode Terang</p>
                        <p className="text-[10px] text-gray-400 dark:text-gray-500">Nyaman di lingkungan terang</p>
                      </div>
                    </button>
                    
                    <button
                      onClick={() => setTheme('dark')}
                      className={cn(
                        "flex flex-col items-center gap-3 p-4 rounded-xl border text-center transition-all",
                        theme === 'dark'
                          ? "border-blue-500 bg-blue-950/40 text-blue-400 dark:text-blue-300 dark:border-blue-500"
                          : "border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700 text-gray-600 dark:text-gray-400"
                      )}
                    >
                      <Moon className={cn("h-6 w-6", theme === 'dark' ? "text-blue-400" : "text-gray-400")} />
                      <div className="space-y-0.5">
                        <p className="text-sm font-bold">Mode Gelap</p>
                        <p className="text-[10px] text-gray-450 dark:text-gray-500">Nyaman di kondisi kurang cahaya</p>
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Kolom Kanan: Manajemen Mata Pelajaran */}
            <div className="space-y-8 animate-in fade-in duration-500">
              <div className="rounded-2xl border bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 p-8 shadow-sm">
                <div className="mb-6 flex items-center justify-between border-b pb-4 border-gray-200 dark:border-gray-800">
                  <div className="flex items-center gap-3">
                    <BookOpen className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">Mata Pelajaran Kelulusan</h2>
                  </div>
                  <button
                    onClick={handleResetSubjectsToDefault}
                    title="Reset ke Default Kurikulum"
                    className="flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-2.5 py-1.5 text-[11px] font-bold text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset Default
                  </button>
                </div>

                <p className="text-xs text-gray-500 dark:text-gray-400 mb-6 leading-relaxed">
                  Kelola daftar mata pelajaran yang akan dicetak pada lembar Kelulusan (SKL, Transkrip, SKNR) dan form input nilai. Susun urutan dengan tombol panah.
                </p>

                {/* List mata pelajaran */}
                <div className="space-y-2 mb-8 max-h-[380px] overflow-y-auto pr-1">
                  {getSubjectsList().map((sub, index) => (
                    <div 
                      key={sub.key} 
                      className={cn(
                        "flex items-center justify-between p-3 rounded-xl border text-sm transition-all",
                        editingSubKey === sub.key
                          ? "border-blue-500 bg-blue-50/30 dark:bg-blue-950/10"
                          : "border-gray-150 dark:border-gray-850 bg-gray-50/50 dark:bg-gray-900/40"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        {/* Drag / Move buttons */}
                        <div className="flex flex-col gap-0.5">
                          <button
                            disabled={index === 0}
                            onClick={() => handleMoveSubject(index, 'up')}
                            className="text-gray-400 hover:text-gray-700 disabled:opacity-20 disabled:hover:text-gray-400 dark:hover:text-gray-200 transition-all pointer-events-auto cursor-pointer"
                            title="Pindahkan ke Atas"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            disabled={index === getSubjectsList().length - 1}
                            onClick={() => handleMoveSubject(index, 'down')}
                            className="text-gray-400 hover:text-gray-700 disabled:opacity-20 disabled:hover:text-gray-400 dark:hover:text-gray-200 transition-all pointer-events-auto cursor-pointer"
                            title="Pindahkan ke Bawah"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div>
                          <p className="font-bold text-gray-850 dark:text-gray-200">{sub.label}</p>
                          <p className="text-[10px] font-mono text-gray-450 dark:text-gray-500 mt-0.5">Key: {sub.key}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={cn(
                          "px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border",
                          sub.isMulok
                            ? "bg-amber-100/40 dark:bg-amber-950/10 text-amber-700 dark:text-amber-400 border-amber-200/40 dark:border-amber-900/30"
                            : "bg-blue-50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-300 border-blue-100 dark:border-blue-900/30"
                        )}>
                          {sub.isMulok ? 'Mulok' : 'Umum'}
                        </span>

                        <div className="flex items-center gap-1 border-l pl-2 dark:border-gray-800">
                          <button
                            onClick={() => handleStartEditSubject(sub)}
                            className="p-1 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-all cursor-pointer"
                            title="Edit Mata Pelajaran"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteSubject(sub)}
                            className="p-1 text-gray-400 hover:text-red-500 dark:hover:text-red-400 transition-all cursor-pointer"
                            title="Hapus Mata Pelajaran"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Form Tambah/Edit */}
                <div className="border-t pt-6 border-gray-150 dark:border-gray-800">
                  <h3 className="text-xs font-black uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-4">
                    {editingSubKey ? 'Ubah Mata Pelajaran' : 'Tambah Mata Pelajaran Baru'}
                  </h3>

                  <div className="space-y-4">
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-gray-500 block mb-1.5">Nama Mata Pelajaran</label>
                      <input
                        type="text"
                        value={newSubName}
                        onChange={e => handleNameChange(e.target.value)}
                        placeholder="Contoh: Bahasa Sunda, IPA, IPS"
                        className="w-full rounded-lg border border-gray-200 bg-gray-50 dark:bg-gray-950 px-3 py-2 text-sm font-semibold text-gray-800 dark:text-white transition-all focus:border-blue-500 focus:bg-white focus:outline-none border-gray-200 dark:border-gray-800"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-gray-500 block mb-1.5">
                        Kode Unik (Key Database / huruf kecil & tanpa spasi)
                      </label>
                      <input
                        type="text"
                        value={newSubKey}
                        onChange={e => setNewSubKey(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                        disabled={!!editingSubKey}
                        placeholder="Contoh: bhs_sunda, ipas"
                        className="w-full rounded-lg border border-gray-200 bg-gray-50 dark:bg-gray-950 disabled:bg-gray-100 dark:disabled:bg-gray-900 disabled:text-gray-400 px-3 py-2 text-sm font-semibold text-gray-800 dark:text-white transition-all focus:border-blue-500 focus:bg-white focus:outline-none border-gray-200 dark:border-gray-800"
                      />
                    </div>

                    <div className="flex items-center gap-2 py-2">
                      <input
                        type="checkbox"
                        id="newSubIsMulok"
                        checked={newSubIsMulok}
                        onChange={e => setNewSubIsMulok(e.target.checked)}
                        className="rounded border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-blue-600 focus:ring-blue-500 h-4 w-4"
                      />
                      <label htmlFor="newSubIsMulok" className="text-xs font-bold text-gray-600 dark:text-gray-400 cursor-pointer select-none">
                        Mata Pelajaran ini adalah Muatan Lokal (Mulok)
                      </label>
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <button
                        onClick={handleAddOrEditSubject}
                        className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 text-xs shadow-md transition-all active:scale-95 cursor-pointer"
                      >
                        {editingSubKey ? (
                          <>
                            <Save className="h-3.5 w-3.5" />
                            Simpan Perubahan
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            Tambah Pelajaran
                          </>
                        )}
                      </button>

                      {editingSubKey && (
                        <button
                          onClick={handleCancelEdit}
                          className="rounded-lg border border-gray-300 dark:border-gray-700 font-bold hover:bg-gray-50 dark:hover:bg-gray-800 px-4 py-2 text-xs text-gray-600 dark:text-gray-400 transition-all cursor-pointer"
                        >
                          Batal
                        </button>
                      )}
                    </div>
                  </div>
                </div>

              </div>
            </div>

          </div>
        )}

        {activeTab === 'skl' && (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="space-y-8">
              <div className="rounded-2xl border bg-white p-8 shadow-sm">
                <div className="mb-6 flex items-center gap-3 border-b pb-4">
                  <Award className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Keterangan Lulus (SKL)</h2>
                </div>
                <div className="space-y-6">
                  <Input label="Nomor SKL" value={gradState.sklNumber || ''} onChange={v => setGradState({...gradState, sklNumber: v})} placeholder="Contoh: 400.3.11/ 001-SD/ 2026" />
                  <Input label="Nomor SK Kelulusan" value={skDecisionState.letterNumber || ''} disabled={true} />
                  <Input label="Tanggal SK Kelulusan" value={skDecisionState.decisionDate || ''} disabled={true} />
                  <Input label="Tanggal Terbit SKL" value={gradState.sklDate || ''} onChange={v => setGradState({...gradState, sklDate: v})} />
                  <Input label="Tahun Pelajaran" value={skDecisionState.academicYear || ''} disabled={true} />

                  <div className="mt-4 rounded-xl bg-blue-50 border border-blue-100 p-4 text-xs text-blue-750 p-4 dark:bg-blue-950/20 dark:border-blue-900/30 dark:text-blue-300">
                    <p className="font-bold flex items-center gap-1.5 mb-1 text-[12px]">
                      <span className="inline-block h-2 w-2 rounded-full bg-blue-500 animate-pulse"></span>
                      Sinkronisasi Otomatis Aktif
                    </p>
                    <p className="leading-relaxed">
                      Nomor SK Kelulusan, Tanggal SK Kelulusan, dan Tahun Pelajaran sekarang terhubung secara otomatis dari tab <strong>Format SK Kasek</strong>. Anda cukup mengubahnya di sana, dan data akan sinkron otomatis ke dokumen SKL.
                    </p>
                  </div>
                </div>
              </div>

              <PrincipalSyncCard 
                principalName={schoolState.principalName} 
                principalNip={schoolState.principalNip} 
                onChangeName={v => setSchoolState({...schoolState, principalName: v})} 
                onChangeNip={v => setSchoolState({...schoolState, principalNip: v})} 
              />

              <div className="rounded-2xl border bg-white p-8 shadow-sm">
                <div className="mb-6 flex items-center gap-3 border-b pb-4">
                  <SettingsIcon className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Pembobotan Nilai</h2>
                </div>
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Bobot Rapor (%)</label>
                      <input 
                        type="number" 
                        value={gradState.weighting?.rapor || 70} 
                        onChange={e => {
                          const rapor = parseInt(e.target.value) || 0;
                          setGradState({...gradState, weighting: { rapor, us: 100 - rapor }});
                        }}
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Bobot US (%)</label>
                      <input 
                        type="number" 
                        value={gradState.weighting?.us || 30} 
                        onChange={e => {
                          const us = parseInt(e.target.value) || 0;
                          setGradState({...gradState, weighting: { us, rapor: 100 - us }});
                        }}
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border bg-white p-8 shadow-sm">
                <div className="mb-6 flex items-center gap-3 border-b pb-4">
                  <LayoutIcon className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Tata Letak (Layout)</h2>
                </div>
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Ukuran Kertas</label>
                      <select 
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                        value={gradState.layout?.paperSize || 'A4'}
                        onChange={e => setGradState({
                          ...gradState,
                          layout: { ...gradState.layout!, paperSize: e.target.value as any }
                        })}
                      >
                        <option value="A4">A4 (210 x 297 mm)</option>
                        <option value="F4">F4 / Folio (215 x 330 mm)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Orientasi</label>
                      <select 
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                        value={gradState.layout?.orientation || 'portrait'}
                        onChange={e => setGradState({
                          ...gradState,
                          layout: { ...gradState.layout!, orientation: e.target.value as any }
                        })}
                      >
                        <option value="portrait">Potret (Tegak)</option>
                        <option value="landscape">Lanskap (Mendatar)</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Margin Halaman (mm)</label>
                    <div className="grid grid-cols-4 gap-2">
                      {(['top', 'right', 'bottom', 'left'] as const).map(dir => (
                        <div key={dir}>
                          <input 
                            type="number" step="1"
                            className="w-full rounded-lg border bg-gray-50 px-2 py-2 text-center text-xs font-bold focus:bg-white outline-none"
                            value={gradState.layout?.margins?.[dir] || 0}
                            onChange={e => setGradState({
                              ...gradState,
                              layout: { ...gradState.layout!, margins: { ...gradState.layout!.margins!, [dir]: parseFloat(e.target.value) || 0 } }
                            })}
                          />
                          <p className="mt-1 text-center text-[10px] uppercase text-gray-400 font-bold">{dir === 'top' ? 'Atas' : dir === 'right' ? 'Kanan' : dir === 'bottom' ? 'Bawah' : 'Kiri'}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4 pt-2">
                    <ToggleSwitch label="Tampilkan Nilai" active={!!gradState.layout?.showGrades} onClick={() => setGradState({...gradState, layout: {...gradState.layout!, showGrades: !gradState.layout?.showGrades}})} />
                    <ToggleSwitch label="Warna Logo" active={!!gradState.layout?.useColor} onClick={() => setGradState({...gradState, layout: {...gradState.layout!, useColor: !gradState.layout?.useColor}})} />
                    <ToggleSwitch label="Tampilkan Kode QR Verifikasi" active={gradState.layout?.showQrCode !== false} onClick={() => setGradState({...gradState, layout: {...gradState.layout!, showQrCode: gradState.layout?.showQrCode === false ? true : false}})} />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Font Konten</label>
                      <select 
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                        value={gradState.layout?.fontFamily || 'serif'}
                        onChange={e => setGradState({
                          ...gradState,
                          layout: { ...gradState.layout!, fontFamily: e.target.value }
                        })}
                      >
                        <option value="serif">Times New Roman (Serif)</option>
                        <option value="sans-serif">Arial / Helvetica (Sans-Serif)</option>
                        <option value="mono">Courier / Consolas (Monospace)</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Posisi Logo</label>
                      <select 
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                        value={gradState.layout?.logoPosition || 'left'}
                        onChange={e => setGradState({
                          ...gradState,
                          layout: { ...gradState.layout!, logoPosition: e.target.value as any }
                        })}
                      >
                        <option value="left">Kiri</option>
                        <option value="center">Tengah</option>
                        <option value="right">Kanan</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <FontSlider label="Ukuran Huruf" value={gradState.layout?.fontSize || 14} min={10} max={24} onChange={v => setGradState({...gradState, layout: {...gradState.layout!, fontSize: v}})} />
                    <div className="space-y-1">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Jarak Baris</label>
                        <span className="text-xs font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">{gradState.layout?.lineHeight}</span>
                      </div>
                      <input 
                        type="range" min="1" max="2.5" step="0.05"
                        value={gradState.layout?.lineHeight || 1.25}
                        onChange={e => setGradState({
                          ...gradState,
                          layout: { ...gradState.layout!, lineHeight: parseFloat(e.target.value) || 1.25 }
                        })}
                        className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border bg-white p-8 shadow-sm">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b pb-4">
                <div className="flex items-center gap-3">
                  <Maximize2 className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Pratinjau SKL</h2>
                </div>
                <label className="flex items-center gap-2 cursor-pointer select-none bg-blue-50 hover:bg-blue-100/80 px-3 py-1.5 rounded-lg border border-blue-100 transition-colors">
                  <input 
                    type="checkbox" 
                    checked={showMarginOverlay} 
                    onChange={e => setShowMarginOverlay(e.target.checked)} 
                    className="rounded border-blue-300 text-blue-600 focus:ring-blue-400 h-4 w-4"
                  />
                  <span className="text-xs font-bold text-blue-800">
                    Tampilkan Panduan Margin
                  </span>
                </label>
              </div>
              <div className="flex justify-center bg-gray-100/30 p-6 rounded-xl overflow-hidden min-h-[400px]">
                <div className="scale-[0.4] origin-top shadow-2xl relative">
                  <SKLTemplate student={dummyStudent} school={schoolState} grad={gradState} />
                  {showMarginOverlay && (
                    <VisualMarginOverlay 
                      margins={gradState.layout?.margins} 
                      paperSize={gradState.layout?.paperSize || 'A4'} 
                      orientation={gradState.layout?.orientation || 'portrait'} 
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'transcript' && (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="space-y-8">
              <div className="rounded-2xl border bg-white p-8 shadow-sm">
                <div className="mb-6 flex items-center gap-3 border-b pb-4">
                  <FileText className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Detail Transkrip</h2>
                </div>
                <div className="space-y-6">
                  <Input label="Nomor Surat" value={transState.skNumber} onChange={v => setTransState({...transState, skNumber: v})} />
                  <Input label="Tempat Tanda Tangan" value={transState.location} onChange={v => setTransState({...transState, location: v})} />
                  <Input label="Tanggal Transkrip" value={transState.transcriptDate} onChange={v => setTransState({...transState, transcriptDate: v})} />
                </div>
              </div>

              <PrincipalSyncCard 
                principalName={schoolState.principalName} 
                principalNip={schoolState.principalNip} 
                onChangeName={v => setSchoolState({...schoolState, principalName: v})} 
                onChangeNip={v => setSchoolState({...schoolState, principalNip: v})} 
              />

              <div className="rounded-2xl border bg-white p-8 shadow-sm">
                <div className="mb-6 flex items-center gap-3 border-b pb-4">
                  <SettingsIcon className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Pembobotan Nilai</h2>
                </div>
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Bobot Rapor (%)</label>
                      <input 
                        type="number" 
                        value={transState.weighting?.rapor || 70} 
                        onChange={e => {
                          const rapor = parseInt(e.target.value) || 0;
                          setTransState({...transState, weighting: { rapor, us: 100 - rapor }});
                        }}
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Bobot US (%)</label>
                      <input 
                        type="number" 
                        value={transState.weighting?.us || 30} 
                        onChange={e => {
                          const us = parseInt(e.target.value) || 0;
                          setTransState({...transState, weighting: { us, rapor: 100 - us }});
                        }}
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border bg-white p-8 shadow-sm">
                <div className="mb-6 flex items-center gap-3 border-b pb-4">
                  <LayoutIcon className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Layout Transkrip</h2>
                </div>
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Ukuran Kertas</label>
                      <select 
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                        value={transState.layout?.paperSize || 'A4'}
                        onChange={e => setTransState({
                          ...transState,
                          layout: { ...transState.layout!, paperSize: e.target.value as any }
                        })}
                      >
                        <option value="A4">A4 (210 x 297 mm)</option>
                        <option value="F4">F4 / Folio (215 x 330 mm)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Orientasi</label>
                      <select 
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                        value={transState.layout?.orientation || 'portrait'}
                        onChange={e => setTransState({
                          ...transState,
                          layout: { ...transState.layout!, orientation: e.target.value as any }
                        })}
                      >
                        <option value="portrait">Potret (Tegak)</option>
                        <option value="landscape">Lanskap (Mendatar)</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Margin Halaman (mm)</label>
                    <div className="grid grid-cols-4 gap-2">
                      {(['top', 'right', 'bottom', 'left'] as const).map(dir => (
                        <div key={dir}>
                          <input 
                            type="number" step="1"
                            className="w-full rounded-lg border bg-gray-50 px-2 py-2 text-center text-xs font-bold focus:bg-white outline-none"
                            value={transState.layout?.margins?.[dir] || 0}
                            onChange={e => setTransState({
                              ...transState,
                              layout: { ...transState.layout!, margins: { ...transState.layout!.margins!, [dir]: parseFloat(e.target.value) || 0 } }
                            })}
                          />
                          <p className="mt-1 text-center text-[10px] uppercase text-gray-400 font-bold">{dir === 'top' ? 'Atas' : dir === 'right' ? 'Kanan' : dir === 'bottom' ? 'Bawah' : 'Kiri'}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4 pt-2">
                    <ToggleSwitch label="Gunakan Warna" active={!!transState.layout?.useColor} onClick={() => setTransState({...transState, layout: {...transState.layout!, useColor: !transState.layout?.useColor}})} />
                    <ToggleSwitch label="Tampilkan Kode QR Verifikasi" active={transState.layout?.showQrCode !== false} onClick={() => setTransState({...transState, layout: {...transState.layout!, showQrCode: transState.layout?.showQrCode === false ? true : false}})} />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Font Konten</label>
                      <select 
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                        value={transState.layout?.fontFamily || 'serif'}
                        onChange={e => setTransState({
                          ...transState,
                          layout: { ...transState.layout!, fontFamily: e.target.value }
                        })}
                      >
                        <option value="serif">Times New Roman (Serif)</option>
                        <option value="sans-serif">Arial / Helvetica (Sans-Serif)</option>
                        <option value="mono">Courier / Consolas (Monospace)</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Posisi Logo</label>
                      <select 
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                        value={transState.layout?.logoPosition || 'left'}
                        onChange={e => setTransState({
                          ...transState,
                          layout: { ...transState.layout!, logoPosition: e.target.value as any }
                        })}
                      >
                        <option value="left">Kiri</option>
                        <option value="center">Tengah</option>
                        <option value="right">Kanan</option>
                      </select>
                    </div>
                  </div>

                  <FontSlider label="Ukuran Huruf" value={transState.layout?.fontSize || 14} min={10} max={24} onChange={v => setTransState({...transState, layout: {...transState.layout!, fontSize: v}})} />

                  <div className="space-y-1 pt-4 border-t">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Jarak Tanda Tangan Kepala (Transkrip)</label>
                      <span className="text-xs font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">{transState.layout?.signatureSpace ?? schoolState.signatureSpace ?? 96} px</span>
                    </div>
                    <input 
                      type="range" min="20" max="240" step="4"
                      value={transState.layout?.signatureSpace ?? schoolState.signatureSpace ?? 96}
                      onChange={e => setTransState({
                        ...transState,
                        layout: {
                          ...transState.layout!,
                          signatureSpace: parseInt(e.target.value) || 96
                        }
                      })}
                      className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                    />
                    <p className="text-[10px] text-gray-500">Mengatur area tinggi ruang tanda tangan Kepala Sekolah khusus pada dokumen Transkrip Nilai.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border bg-white p-8 shadow-sm">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b pb-4">
                <div className="flex items-center gap-3">
                  <Maximize2 className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Pratinjau Transkrip</h2>
                </div>
                <label className="flex items-center gap-2 cursor-pointer select-none bg-blue-50 hover:bg-blue-100/80 px-3 py-1.5 rounded-lg border border-blue-100 transition-colors">
                  <input 
                    type="checkbox" 
                    checked={showMarginOverlay} 
                    onChange={e => setShowMarginOverlay(e.target.checked)} 
                    className="rounded border-blue-300 text-blue-600 focus:ring-blue-400 h-4 w-4"
                  />
                  <span className="text-xs font-bold text-blue-800">
                    Tampilkan Panduan Margin
                  </span>
                </label>
              </div>
              <div className="flex justify-center bg-gray-100/30 p-6 rounded-xl overflow-hidden min-h-[400px]">
                <div className="scale-[0.4] origin-top shadow-2xl relative">
                  <TranscriptTemplate student={dummyStudent} school={schoolState} transcript={transState} grad={gradState} />
                  {showMarginOverlay && (
                    <VisualMarginOverlay 
                      margins={transState.layout?.margins} 
                      paperSize={transState.layout?.paperSize || 'A4'} 
                      orientation={transState.layout?.orientation || 'portrait'} 
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'envelope' && (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="space-y-8">
              <div className="rounded-2xl border bg-white p-8 shadow-sm">
                <div className="mb-6 flex items-center gap-3 border-b pb-4">
                  <Mail className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Format Amplop</h2>
                </div>
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Ukuran Kertas</label>
                      <select 
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                        value={envState.layout.paperSize}
                        onChange={e => setEnvState({
                          ...envState,
                          layout: { ...envState.layout, paperSize: e.target.value }
                        })}
                      >
                        <option value="230x110">Amplop DL (230 x 110 mm)</option>
                        <option value="A4">A4 (210 x 297 mm)</option>
                        <option value="F4">F4 / Folio (215 x 330 mm)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Orientasi</label>
                      <select 
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                        value={envState.layout.orientation}
                        onChange={e => setEnvState({
                          ...envState,
                          layout: { ...envState.layout, orientation: e.target.value as any }
                        })}
                      >
                        <option value="portrait">Potret (Tegak)</option>
                        <option value="landscape">Lanskap (Mendatar)</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <ToggleSwitch label="Tampilkan Logo" active={envState.layout.showLogo} onClick={() => setEnvState({...envState, layout: {...envState.layout, showLogo: !envState.layout.showLogo}})} />
                    <ToggleSwitch label="Gunakan Warna" active={envState.layout.useColor} onClick={() => setEnvState({...envState, layout: {...envState.layout, useColor: !envState.layout.useColor}})} />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Font Konten</label>
                      <select 
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                        value={envState.layout.fontFamily}
                        onChange={e => setEnvState({
                          ...envState,
                          layout: { ...envState.layout, fontFamily: e.target.value }
                        })}
                      >
                        <option value="serif">Times New Roman (Serif)</option>
                        <option value="sans-serif">Arial / Helvetica (Sans-Serif)</option>
                        <option value="mono">Courier / Consolas (Monospace)</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Posisi Logo</label>
                      <select 
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                        value={envState.layout.logoPosition || 'left'}
                        onChange={e => setEnvState({
                          ...envState,
                          layout: { ...envState.layout, logoPosition: e.target.value as any }
                        })}
                      >
                        <option value="left">Kiri</option>
                        <option value="center">Tengah</option>
                        <option value="right">Kanan</option>
                      </select>
                    </div>
                  </div>

                  <FontSlider label="Ukuran Font Keterangan" value={envState.layout.fontSize} min={8} max={20} onChange={v => setEnvState({...envState, layout: {...envState.layout, fontSize: v}})} />

                  <div className="pt-4 border-t space-y-4">
                    <h3 className="text-sm font-bold text-gray-900 border-b pb-2">Kop Amplop Khusus</h3>
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-xs font-bold text-gray-900 uppercase">Gunakan Kop Amplop Khusus</h3>
                        <p className="text-[10px] text-gray-500">Gunakan gambar kop yang berbeda khusus untuk amplop.</p>
                      </div>
                      <button 
                        onClick={() => setSchoolState({...schoolState, useEnvelopeHeaderImage: !schoolState.useEnvelopeHeaderImage})}
                        className={cn(
                          "relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none",
                          schoolState.useEnvelopeHeaderImage ? "bg-blue-600" : "bg-gray-200"
                        )}
                      >
                        <span className={cn(
                          "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                          schoolState.useEnvelopeHeaderImage ? "translate-x-6" : "translate-x-1"
                        )} />
                      </button>
                    </div>

                    {schoolState.useEnvelopeHeaderImage && (
                      <div className="animate-in slide-in-from-top-2 duration-300">
                        <FileUpload 
                          label="Upload Kop Amplop" 
                          currentUrl={schoolState.envelopeHeaderUrl || ''} 
                          onFileChange={handleFileUpload('envelopeHeaderUrl')}
                          onRemove={() => handleRemoveFile('envelopeHeaderUrl')}
                        />
                      </div>
                    )}

                    {(schoolState.useEnvelopeHeaderImage || schoolState.useFullHeaderImage) && (
                      <div className="space-y-4 p-4 rounded-xl bg-blue-50/50 border border-blue-100/50 mt-4 animate-in fade-in slide-in-from-top-2 duration-300 text-left">
                        <h4 className="text-xs font-black uppercase tracking-wider text-blue-800">
                          Posisi Kop Khusus
                        </h4>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <div className="flex justify-between items-center">
                              <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Jarak Atas Kop (mm)</label>
                              <span className="text-xs font-black text-blue-700 bg-blue-100/60 px-1.5 py-0.5 rounded-md">{envState.layout.headerMarginTop ?? 0}mm</span>
                            </div>
                            <input 
                              type="range" min="0" max="50" 
                              value={envState.layout.headerMarginTop ?? 0}
                              onChange={e => setEnvState({
                                ...envState,
                                layout: { ...envState.layout, headerMarginTop: parseInt(e.target.value) }
                              })}
                              className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                            />
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between items-center">
                              <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Jarak Bawah Kop (mm)</label>
                              <span className="text-xs font-black text-blue-700 bg-blue-100/60 px-1.5 py-0.5 rounded-md">{envState.layout.headerMarginBottom ?? 6}mm</span>
                            </div>
                            <input 
                              type="range" min="0" max="50" 
                              value={envState.layout.headerMarginBottom ?? 6}
                              onChange={e => setEnvState({
                                ...envState,
                                layout: { ...envState.layout, headerMarginBottom: parseInt(e.target.value) }
                              })}
                              className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <div className="flex justify-between items-center">
                              <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Geser Horisontal (mm)</label>
                              <span className="text-xs font-black text-blue-700 bg-blue-100/60 px-1.5 py-0.5 rounded-md">{envState.layout.headerMarginLeft ?? 0}mm</span>
                            </div>
                            <input 
                              type="range" min="-50" max="50" 
                              value={envState.layout.headerMarginLeft ?? 0}
                              onChange={e => setEnvState({
                                ...envState,
                                layout: { ...envState.layout, headerMarginLeft: parseInt(e.target.value) }
                              })}
                              className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                            />
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between items-center">
                              <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Lebar Kop (%)</label>
                              <span className="text-xs font-black text-blue-700 bg-blue-100/60 px-1.5 py-0.5 rounded-md">{envState.layout.headerWidthPercent ?? 100}%</span>
                            </div>
                            <input 
                              type="range" min="50" max="100" 
                              value={envState.layout.headerWidthPercent ?? 100}
                              onChange={e => setEnvState({
                                ...envState,
                                layout: { ...envState.layout, headerWidthPercent: parseInt(e.target.value) }
                              })}
                              className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t space-y-4">
                    <h3 className="text-sm font-bold text-gray-900 border-b pb-2">Ukuran Kop Surat</h3>
                    {schoolState.useEnvelopeHeaderImage || schoolState.useFullHeaderImage ? (
                      <div className="space-y-1">
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-bold uppercase tracking-widest text-gray-400">Tinggi Kop Full (mm)</label>
                          <span className="text-xs font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">{envState.layout.fullHeaderHeight}mm</span>
                        </div>
                        <input 
                          type="range" min="10" max="100" 
                          value={envState.layout.fullHeaderHeight}
                          onChange={e => setEnvState({
                            ...envState,
                            layout: { ...envState.layout, fullHeaderHeight: parseInt(e.target.value) }
                          })}
                          className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                        />
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-bold uppercase tracking-widest text-gray-400">Ukuran Logo (px)</label>
                          <span className="text-xs font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">{envState.layout.logoSize}px</span>
                        </div>
                        <input 
                          type="range" min="40" max="200" 
                          value={envState.layout.logoSize}
                          onChange={e => setEnvState({
                            ...envState,
                            layout: { ...envState.layout, logoSize: parseInt(e.target.value) }
                          })}
                          className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border bg-white p-8 shadow-sm">
                <div className="mb-6 flex items-center gap-3 border-b pb-4">
                  <Move className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Posisi Penerima</h2>
                </div>
                <div className="space-y-6">
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Jarak dari Kiri (mm)</label>
                        <span className="text-xs font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">{envState.recipient.paddingLeft}mm</span>
                      </div>
                      <input 
                        type="range" min="0" max="150" 
                        value={envState.recipient.paddingLeft}
                        onChange={e => setEnvState({
                          ...envState,
                          recipient: { ...envState.recipient, paddingLeft: parseInt(e.target.value) }
                        })}
                        className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Jarak dari Atas (mm)</label>
                        <span className="text-xs font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">{envState.recipient.paddingTop}mm</span>
                      </div>
                      <input 
                        type="range" min="0" max="80" 
                        value={envState.recipient.paddingTop}
                        onChange={e => setEnvState({
                          ...envState,
                          recipient: { ...envState.recipient, paddingTop: parseInt(e.target.value) }
                        })}
                        className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                      />
                    </div>
                    <FontSlider label="Ukuran Nama Penerima" value={envState.recipient.fontSize} min={12} max={32} onChange={v => setEnvState({...envState, recipient: {...envState.recipient, fontSize: v}})} />
                  </div>
                </div>
              </div>
            </div>

            {/* Preview Section - to be implemented with common component or partial */}
            <div className="rounded-2xl border bg-white p-8 shadow-sm">
               <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b pb-4">
                  <div className="flex items-center gap-3">
                    <Maximize2 className="h-6 w-6 text-blue-600" />
                    <h2 className="text-xl font-bold text-gray-900">Pratinjau Amplop</h2>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer select-none bg-blue-50 hover:bg-blue-100/80 px-3 py-1.5 rounded-lg border border-blue-100 transition-colors">
                    <input 
                      type="checkbox" 
                      checked={showMarginOverlay} 
                      onChange={e => setShowMarginOverlay(e.target.checked)} 
                      className="rounded border-blue-300 text-blue-600 focus:ring-blue-400 h-4 w-4"
                    />
                    <span className="text-xs font-bold text-blue-800">
                      Tampilkan Panduan Margin
                    </span>
                  </label>
                </div>
                <p className="text-xs text-gray-400 mb-4 italic">Catatan: Tampilan pratinjau dikecilkan sesuai skala.</p>
                <div className="flex justify-center bg-gray-100/30 p-6 rounded-xl overflow-hidden min-h-[300px]">
                   <div className="scale-[0.4] origin-top shadow-2xl relative">
                      <EnvelopeTemplate student={dummyStudent} school={schoolState} config={envState} />
                      {showMarginOverlay && (
                        <VisualMarginOverlay 
                          margins={envState.layout?.margins} 
                          paperSize={envState.layout?.paperSize || '230x110'} 
                          orientation={envState.layout?.orientation || 'landscape'} 
                        />
                      )}
                   </div>
                </div>
            </div>
          </div>
        )}

        {activeTab === 'skkb' && (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="space-y-8">
              <div className="rounded-2xl border bg-white p-8 shadow-sm">
                <div className="mb-6 flex items-center gap-3 border-b pb-4">
                  <ShieldCheck className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Format SKKB</h2>
                </div>
                <div className="space-y-6">
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-400">Nomor Surat</label>
                    <input 
                      type="text" 
                      value={skkbState.content.letterNumber} 
                      onChange={e => setSkkbState({...skkbState, content: {...skkbState.content, letterNumber: e.target.value}})}
                      className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-400">Kalimat Pembuka</label>
                    <textarea 
                      rows={3}
                      value={skkbState.content.openingText} 
                      onChange={e => setSkkbState({...skkbState, content: {...skkbState.content, openingText: e.target.value}})}
                      className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-400">Kalimat Penutup</label>
                    <textarea 
                      rows={3}
                      value={skkbState.content.closingText} 
                      onChange={e => setSkkbState({...skkbState, content: {...skkbState.content, closingText: e.target.value}})}
                      className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <Input 
                      label="Tempat Penerbitan" 
                      value={skkbState.content.place} 
                      onChange={v => setSkkbState({...skkbState, content: {...skkbState.content, place: v}})} 
                    />
                    <Input 
                      label="Tanggal Penerbitan (misal: 08 Januari 2026)" 
                      value={skkbState.content.date} 
                      onChange={v => setSkkbState({...skkbState, content: {...skkbState.content, date: v}})} 
                    />
                  </div>
                </div>
              </div>

              <PrincipalSyncCard 
                principalName={schoolState.principalName} 
                principalNip={schoolState.principalNip} 
                onChangeName={v => setSchoolState({...schoolState, principalName: v})} 
                onChangeNip={v => setSchoolState({...schoolState, principalNip: v})} 
              />

              <div className="rounded-2xl border bg-white p-8 shadow-sm">
                <div className="mb-6 flex items-center gap-3 border-b pb-4">
                  <LayoutIcon className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Tata Letak (Layout)</h2>
                </div>
                <div className="space-y-6">
                  <div className="space-y-4">
                    <ToggleSwitch label="Gunakan Warna" active={skkbState.layout.useColor} onClick={() => setSkkbState({...skkbState, layout: {...skkbState.layout, useColor: !skkbState.layout.useColor}})} />
                    <ToggleSwitch label="Tampilkan Kode QR Verifikasi" active={skkbState.layout.showQrCode !== false} onClick={() => setSkkbState({...skkbState, layout: {...skkbState.layout, showQrCode: skkbState.layout.showQrCode === false ? true : false}})} />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Font Konten</label>
                      <select 
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                        value={skkbState.layout.fontFamily}
                        onChange={e => setSkkbState({
                          ...skkbState,
                          layout: { ...skkbState.layout, fontFamily: e.target.value }
                        })}
                      >
                        <option value="serif">Times New Roman (Serif)</option>
                        <option value="sans-serif">Arial / Helvetica (Sans-Serif)</option>
                        <option value="mono">Courier / Consolas (Monospace)</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Posisi Logo</label>
                      <select 
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                        value={skkbState.layout.logoPosition || 'left'}
                        onChange={e => setSkkbState({
                          ...skkbState,
                          layout: { ...skkbState.layout, logoPosition: e.target.value as any }
                        })}
                      >
                        <option value="left">Kiri</option>
                        <option value="center">Tengah</option>
                        <option value="right">Kanan</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Margin Halaman (mm)</label>
                    <div className="grid grid-cols-4 gap-2">
                      {(['top', 'right', 'bottom', 'left'] as const).map(dir => (
                        <div key={dir}>
                          <input 
                            type="number" step="1"
                            className="w-full rounded-lg border bg-gray-50 px-2 py-2 text-center text-xs font-bold focus:bg-white outline-none"
                            value={skkbState.layout?.margins?.[dir] || 20}
                            onChange={e => setSkkbState({
                              ...skkbState,
                              layout: { 
                                ...skkbState.layout, 
                                margins: { 
                                  ...(skkbState.layout.margins || { top: 20, right: 20, bottom: 20, left: 20 }), 
                                  [dir]: parseFloat(e.target.value) || 0 
                                } 
                              }
                            })}
                          />
                          <p className="mt-1 text-center text-[10px] uppercase text-gray-400 font-bold">{dir === 'top' ? 'Atas' : dir === 'right' ? 'Kanan' : dir === 'bottom' ? 'Bawah' : 'Kiri'}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <FontSlider label="Ukuran Font" value={skkbState.layout.fontSize} min={10} max={18} onChange={v => setSkkbState({...skkbState, layout: {...skkbState.layout, fontSize: v}})} />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border bg-white p-8 shadow-sm">
               <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b pb-4">
                  <div className="flex items-center gap-3">
                    <Maximize2 className="h-6 w-6 text-blue-600" />
                    <h2 className="text-xl font-bold text-gray-900">Pratinjau SKKB</h2>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer select-none bg-blue-50 hover:bg-blue-100/80 px-3 py-1.5 rounded-lg border border-blue-100 transition-colors">
                    <input 
                      type="checkbox" 
                      checked={showMarginOverlay} 
                      onChange={e => setShowMarginOverlay(e.target.checked)} 
                      className="rounded border-blue-300 text-blue-600 focus:ring-blue-400 h-4 w-4"
                    />
                    <span className="text-xs font-bold text-blue-800">
                      Tampilkan Panduan Margin
                    </span>
                  </label>
                </div>
                <p className="text-xs text-gray-400 mb-4 italic">Catatan: Tampilan pratinjau dikompresi.</p>
                <div className="flex justify-center bg-gray-100/30 p-6 rounded-xl overflow-hidden min-h-[300px]">
                   <div className="bg-white shadow-2xl origin-top scale-[0.4] relative" style={{ width: '210mm', height: '297mm' }}>
                      <SKKBTemplate student={dummyStudent} school={schoolState} config={skkbState} />
                      {showMarginOverlay && (
                        <VisualMarginOverlay 
                          margins={skkbState.layout?.margins} 
                          paperSize={skkbState.layout?.paperSize || 'A4'} 
                          orientation={skkbState.layout?.orientation || 'portrait'} 
                        />
                      )}
                   </div>
                </div>
            </div>
          </div>
        )}

        {activeTab === 'sk_decision' && (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="space-y-8">
              <div className="rounded-2xl border bg-white p-8 shadow-sm">
                <div className="mb-6 flex items-center gap-3 border-b pb-4">
                  <SettingsIcon className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Format SK Kasek (Keputusan Kepala Sekolah)</h2>
                </div>
                <div className="space-y-6">
                  <Input 
                    label="Nomor Surat Keputusan" 
                    value={skDecisionState.letterNumber} 
                    onChange={v => setSkDecisionState({...skDecisionState, letterNumber: v})} 
                  />
                  <Input 
                    label="Tahun Pelajaran" 
                    value={skDecisionState.academicYear} 
                    onChange={v => setSkDecisionState({...skDecisionState, academicYear: v})} 
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <Input 
                      label="Tempat Penetapan" 
                      value={skDecisionState.decisionPlace} 
                      onChange={v => setSkDecisionState({...skDecisionState, decisionPlace: v})} 
                    />
                    <Input 
                      label="Tanggal Penetapan SK" 
                      value={skDecisionState.decisionDate} 
                      onChange={v => setSkDecisionState({...skDecisionState, decisionDate: v})} 
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <Input 
                      label="Tanggal Rapat Pleno" 
                      value={skDecisionState.plenoDate} 
                      onChange={v => setSkDecisionState({...skDecisionState, plenoDate: v})} 
                    />
                    <Input 
                      label="Tingkat Kelas" 
                      value={skDecisionState.classLevel} 
                      onChange={v => setSkDecisionState({...skDecisionState, classLevel: v})} 
                    />
                  </div>
                </div>
              </div>

              <PrincipalSyncCard 
                principalName={schoolState.principalName} 
                principalNip={schoolState.principalNip} 
                onChangeName={v => setSchoolState({...schoolState, principalName: v})} 
                onChangeNip={v => setSchoolState({...schoolState, principalNip: v})} 
              />

              {/* Dynamic Lists Editor */}
              <div className="rounded-2xl border bg-white p-8 shadow-sm">
                <div className="mb-6 flex justify-between items-center border-b pb-4">
                  <h2 className="text-xl font-bold text-gray-900">Butir Menimbang</h2>
                  <button
                    onClick={() => setSkDecisionState({
                      ...skDecisionState,
                      menimbangList: [...skDecisionState.menimbangList, '']
                    })}
                    className="flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-600 hover:bg-blue-100 transition-all"
                  >
                    <Plus className="h-3.5 w-3.5" /> Tambah
                  </button>
                </div>
                <div className="space-y-4">
                  {skDecisionState.menimbangList.map((item, idx) => (
                    <div key={idx} className="flex gap-2.5 items-start">
                      <span className="text-sm font-bold text-gray-400 mt-2 shrink-0">{String.fromCharCode(97 + idx)}.</span>
                      <textarea
                        rows={2}
                        value={item}
                        onChange={e => {
                          const updated = [...skDecisionState.menimbangList];
                          updated[idx] = e.target.value;
                          setSkDecisionState({...skDecisionState, menimbangList: updated});
                        }}
                        className="flex-1 rounded-lg border bg-gray-50 px-3 py-1.5 text-xs font-semibold focus:bg-white focus:outline-none"
                      />
                      <button
                        onClick={() => {
                          const updated = skDecisionState.menimbangList.filter((_, i) => i !== idx);
                          setSkDecisionState({...skDecisionState, menimbangList: updated});
                        }}
                        className="rounded-lg bg-red-50 p-2 text-red-500 hover:bg-red-100 transition-colors mt-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border bg-white p-8 shadow-sm">
                <div className="mb-6 flex justify-between items-center border-b pb-4">
                  <h2 className="text-xl font-bold text-gray-900">Butir Mengingat</h2>
                  <button
                    onClick={() => setSkDecisionState({
                      ...skDecisionState,
                      mengingatList: [...skDecisionState.mengingatList, '']
                    })}
                    className="flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-600 hover:bg-blue-100 transition-all"
                  >
                    <Plus className="h-3.5 w-3.5" /> Tambah
                  </button>
                </div>
                <div className="space-y-4">
                  {skDecisionState.mengingatList.map((item, idx) => (
                    <div key={idx} className="flex gap-2.5 items-start">
                      <span className="text-sm font-bold text-gray-400 mt-2 shrink-0">{idx + 1}.</span>
                      <textarea
                        rows={2}
                        value={item}
                        onChange={e => {
                          const updated = [...skDecisionState.mengingatList];
                          updated[idx] = e.target.value;
                          setSkDecisionState({...skDecisionState, mengingatList: updated});
                        }}
                        className="flex-1 rounded-lg border bg-gray-50 px-3 py-1.5 text-xs font-semibold focus:bg-white focus:outline-none"
                      />
                      <button
                        onClick={() => {
                          const updated = skDecisionState.mengingatList.filter((_, i) => i !== idx);
                          setSkDecisionState({...skDecisionState, mengingatList: updated});
                        }}
                        className="rounded-lg bg-red-50 p-2 text-red-500 hover:bg-red-100 transition-colors mt-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Layout settings block */}
              <div className="rounded-2xl border bg-white p-8 shadow-sm">
                <div className="mb-6 flex items-center gap-3 border-b pb-4">
                  <LayoutIcon className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Tata Letak (Layout)</h2>
                </div>
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Ukuran Kertas</label>
                      <select 
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                        value={skDecisionState.layout.paperSize}
                        onChange={e => setSkDecisionState({
                          ...skDecisionState,
                          layout: { ...skDecisionState.layout, paperSize: e.target.value as any }
                        })}
                      >
                        <option value="A4">A4 (210 x 297 mm)</option>
                        <option value="F4">F4 / Folio (215 x 330 mm)</option>
                        <option value="Letter">Letter (215.9 x 279.4 mm)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Font Konten</label>
                      <select 
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                        value={skDecisionState.layout.fontFamily}
                        onChange={e => setSkDecisionState({
                          ...skDecisionState,
                          layout: { ...skDecisionState.layout, fontFamily: e.target.value }
                        })}
                      >
                        <option value="font-serif">Times New Roman (Serif)</option>
                        <option value="font-sans">Arial / Helvetica (Sans-Serif)</option>
                        <option value="font-mono">Courier / Consolas (Monospace)</option>
                      </select>
                    </div>

                    <div className="space-y-1 col-span-2 md:col-span-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Posisi Logo</label>
                      <select 
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                        value={skDecisionState.layout.logoPosition || 'left'}
                        onChange={e => setSkDecisionState({
                          ...skDecisionState,
                          layout: { ...skDecisionState.layout, logoPosition: e.target.value as any }
                        })}
                      >
                        <option value="left">Kiri</option>
                        <option value="center">Tengah</option>
                        <option value="right">Kanan</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <ToggleSwitch 
                      label="Gunakan Warna" 
                      active={!!skDecisionState.layout.useColor} 
                      onClick={() => setSkDecisionState({
                        ...skDecisionState,
                        layout: { ...skDecisionState.layout, useColor: !skDecisionState.layout.useColor }
                      })} 
                    />
                    <ToggleSwitch 
                      label="Tampilkan Kode QR Verifikasi" 
                      active={skDecisionState.layout.showQrCode !== false} 
                      onClick={() => setSkDecisionState({
                        ...skDecisionState,
                        layout: { ...skDecisionState.layout, showQrCode: skDecisionState.layout.showQrCode === false ? true : false }
                      })} 
                    />
                  </div>

                  <div className="space-y-3">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Margin Halaman (mm)</label>
                    <div className="grid grid-cols-4 gap-2">
                      {(['top', 'right', 'bottom', 'left'] as const).map(dir => (
                        <div key={dir}>
                          <input 
                            type="number" step="1"
                            className="w-full rounded-lg border bg-gray-50 px-2 py-2 text-center text-xs font-bold focus:bg-white outline-none"
                            value={skDecisionState.layout.margins?.[dir] || 20}
                            onChange={e => setSkDecisionState({
                              ...skDecisionState,
                              layout: { 
                                ...skDecisionState.layout, 
                                margins: { 
                                  ...(skDecisionState.layout.margins || { top: 20, right: 20, bottom: 20, left: 20 }), 
                                  [dir]: parseFloat(e.target.value) || 0 
                                } 
                              }
                            })}
                          />
                          <p className="mt-1 text-center text-[10px] uppercase text-gray-400 font-bold">{dir === 'top' ? 'Atas' : dir === 'right' ? 'Kanan' : dir === 'bottom' ? 'Bawah' : 'Kiri'}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <FontSlider 
                    label="Ukuran Font" 
                    value={skDecisionState.layout.fontSize} 
                    min={9} max={16} 
                    onChange={v => setSkDecisionState({
                      ...skDecisionState,
                      layout: { ...skDecisionState.layout, fontSize: v }
                    })} 
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border bg-white p-8 shadow-sm h-fit sticky top-6">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b pb-4">
                <div className="flex items-center gap-3">
                  <Maximize2 className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Pratinjau SK</h2>
                </div>
                <label className="flex items-center gap-2 cursor-pointer select-none bg-blue-50 hover:bg-blue-100/80 px-3 py-1.5 rounded-lg border border-blue-100 transition-colors">
                  <input 
                    type="checkbox" 
                    checked={showMarginOverlay} 
                    onChange={e => setShowMarginOverlay(e.target.checked)} 
                    className="rounded border-blue-300 text-blue-600 focus:ring-blue-400 h-4 w-4"
                  />
                  <span className="text-xs font-bold text-blue-800">
                    Tampilkan Panduan Margin
                  </span>
                </label>
              </div>
              <p className="text-xs text-gray-400 mb-4 italic">Catatan: Tampilan pratinjau dikompresi sesuai skala.</p>
              <div className="flex justify-center bg-gray-100/30 p-6 rounded-xl overflow-hidden min-h-[400px]">
                <div 
                  className="border border-gray-200 shadow-2xl overflow-hidden bg-white relative rounded-lg flex-shrink-0"
                  style={{ 
                    width: `calc(${skDecisionState.layout.paperSize === 'F4' ? '215mm' : skDecisionState.layout.paperSize === 'Letter' ? '215.9mm' : '210mm'} * 0.24)`,
                    height: `calc(${skDecisionState.layout.paperSize === 'F4' ? '330mm' : skDecisionState.layout.paperSize === 'Letter' ? '279.4mm' : '297mm'} * 0.24)`
                  }}
                >
                  <div className="absolute top-0 left-0 origin-top-left scale-[0.24] h-full w-full">
                    <SKTemplate 
                      school={schoolState}
                      letterNumber={skDecisionState.letterNumber}
                      academicYear={skDecisionState.academicYear}
                      decisionPlace={skDecisionState.decisionPlace}
                      decisionDate={skDecisionState.decisionDate}
                      plenoDate={skDecisionState.plenoDate}
                      classLevel={skDecisionState.classLevel}
                      menimbangList={skDecisionState.menimbangList}
                      mengingatList={skDecisionState.mengingatList}
                      graduatedStudents={[dummyStudent]}
                      fontFamily={skDecisionState.layout.fontFamily}
                      fontSize={skDecisionState.layout.fontSize}
                      paperSize={skDecisionState.layout.paperSize}
                    />
                    {showMarginOverlay && (
                      <VisualMarginOverlay 
                        margins={skDecisionState.layout?.margins} 
                        paperSize={skDecisionState.layout?.paperSize || 'A4'} 
                        orientation={skDecisionState.layout?.orientation || 'portrait'} 
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'sknr' && (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="space-y-8">
              <div className="rounded-2xl border bg-white p-8 shadow-sm">
                <div className="mb-6 flex items-center gap-3 border-b pb-4">
                  <CheckCircle2 className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Format SKNR (Nilai Rapor)</h2>
                </div>
                <div className="space-y-6">
                  <Input 
                    label="Nomor Surat Keterangan" 
                    value={sknrState.letterNumber} 
                    onChange={v => setSknrState({...sknrState, letterNumber: v})} 
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <Input 
                      label="Tempat Penerbitan" 
                      value={sknrState.placeName} 
                      onChange={v => setSknrState({...sknrState, placeName: v})} 
                    />
                    <Input 
                      label="Tanggal Surat" 
                      value={sknrState.letterDate} 
                      onChange={v => setSknrState({...sknrState, letterDate: v})} 
                    />
                  </div>
                </div>
              </div>

              <PrincipalSyncCard 
                principalName={schoolState.principalName} 
                principalNip={schoolState.principalNip} 
                onChangeName={v => setSchoolState({...schoolState, principalName: v})} 
                onChangeNip={v => setSchoolState({...schoolState, principalNip: v})} 
              />

              <div className="rounded-2xl border bg-white p-8 shadow-sm">
                <div className="mb-6 flex items-center gap-3 border-b pb-4">
                  <LayoutIcon className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Tata Letak (Layout)</h2>
                </div>
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Ukuran Kertas</label>
                      <select 
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                        value={sknrState.layout.paperSize}
                        onChange={e => setSknrState({
                          ...sknrState,
                          layout: { ...sknrState.layout, paperSize: e.target.value as any }
                        })}
                      >
                        <option value="A4">A4 (210 x 297 mm)</option>
                        <option value="F4">F4 / Folio (215 x 330 mm)</option>
                        <option value="Letter">Letter (215.9 x 279.4 mm)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Font Konten</label>
                      <select 
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                        value={sknrState.layout.fontFamily}
                        onChange={e => setSknrState({
                          ...sknrState,
                          layout: { ...sknrState.layout, fontFamily: e.target.value }
                        })}
                      >
                        <option value="font-serif">Times New Roman (Serif)</option>
                        <option value="font-sans">Arial / Helvetica (Sans-Serif)</option>
                        <option value="font-mono">Courier / Consolas (Monospace)</option>
                      </select>
                    </div>

                    <div className="space-y-1 col-span-2 md:col-span-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Posisi Logo</label>
                      <select 
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                        value={sknrState.layout.logoPosition || 'left'}
                        onChange={e => setSknrState({
                          ...sknrState,
                          layout: { ...sknrState.layout, logoPosition: e.target.value as any }
                        })}
                      >
                        <option value="left">Kiri</option>
                        <option value="center">Tengah</option>
                        <option value="right">Kanan</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <ToggleSwitch 
                      label="Gunakan Warna" 
                      active={!!sknrState.layout.useColor} 
                      onClick={() => setSknrState({
                        ...sknrState,
                        layout: { ...sknrState.layout, useColor: !sknrState.layout.useColor }
                      })} 
                    />
                    <ToggleSwitch 
                      label="Tampilkan Kode QR Verifikasi" 
                      active={sknrState.layout.showQrCode !== false} 
                      onClick={() => setSknrState({
                        ...sknrState,
                        layout: { ...sknrState.layout, showQrCode: sknrState.layout.showQrCode === false ? true : false }
                      })} 
                    />
                  </div>

                  <div className="space-y-3">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Margin Halaman (mm)</label>
                    <div className="grid grid-cols-4 gap-2">
                      {(['top', 'right', 'bottom', 'left'] as const).map(dir => (
                        <div key={dir}>
                          <input 
                            type="number" step="1"
                            className="w-full rounded-lg border bg-gray-50 px-2 py-2 text-center text-xs font-bold focus:bg-white outline-none"
                            value={sknrState.layout.margins?.[dir] || 20}
                            onChange={e => setSknrState({
                              ...sknrState,
                              layout: { 
                                ...sknrState.layout, 
                                margins: { 
                                  ...(sknrState.layout.margins || { top: 20, right: 20, bottom: 20, left: 20 }), 
                                  [dir]: parseFloat(e.target.value) || 0 
                                } 
                              }
                            })}
                          />
                          <p className="mt-1 text-center text-[10px] uppercase text-gray-400 font-bold">{dir === 'top' ? 'Atas' : dir === 'right' ? 'Kanan' : dir === 'bottom' ? 'Bawah' : 'Kiri'}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <FontSlider 
                    label="Ukuran Font" 
                    value={sknrState.layout.fontSize} 
                    min={9} max={16} 
                    onChange={v => setSknrState({
                      ...sknrState,
                      layout: { ...sknrState.layout, fontSize: v }
                    })} 
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border bg-white p-8 shadow-sm h-fit sticky top-6">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b pb-4">
                <div className="flex items-center gap-3">
                  <Maximize2 className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Pratinjau SKNR</h2>
                </div>
                <label className="flex items-center gap-2 cursor-pointer select-none bg-blue-50 hover:bg-blue-100/80 px-3 py-1.5 rounded-lg border border-blue-100 transition-colors">
                  <input 
                    type="checkbox" 
                    checked={showMarginOverlay} 
                    onChange={e => setShowMarginOverlay(e.target.checked)} 
                    className="rounded border-blue-300 text-blue-600 focus:ring-blue-400 h-4 w-4"
                  />
                  <span className="text-xs font-bold text-blue-800">
                    Tampilkan Panduan Margin
                  </span>
                </label>
              </div>
              <p className="text-xs text-gray-400 mb-4 italic">Catatan: Tampilan pratinjau dikompresi sesuai skala.</p>
              <div className="flex justify-center bg-gray-100/30 p-6 rounded-xl overflow-hidden min-h-[400px]">
                <div className="scale-[0.3] origin-top shadow-2xl relative">
                  <SKNRTemplate 
                    student={dummyStudent}
                    school={schoolState}
                    letterNumber={sknrState.letterNumber}
                    parentName="Erik Rustaman"
                    letterDate={sknrState.letterDate}
                    placeName={sknrState.placeName}
                    fontFamily={sknrState.layout.fontFamily}
                    fontSize={sknrState.layout.fontSize}
                    paperSize={sknrState.layout.paperSize}
                  />
                  {showMarginOverlay && (
                    <VisualMarginOverlay 
                      margins={sknrState.layout?.margins} 
                      paperSize={sknrState.layout?.paperSize || 'A4'} 
                      orientation={sknrState.layout?.orientation || 'portrait'} 
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'sknpd' && (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="space-y-8">
              <div className="rounded-2xl border bg-white p-8 shadow-sm">
                <div className="mb-6 flex items-center gap-3 border-b pb-4">
                  <FileText className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Format SKNPD</h2>
                </div>
                <div className="space-y-6">
                  <Input 
                    label="Nomor Surat Keterangan" 
                    value={sknpdState.letterNumber} 
                    onChange={v => setSknpdState({...sknpdState, letterNumber: v})} 
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <Input 
                      label="Tempat Penerbitan" 
                      value={sknpdState.placeName} 
                      onChange={v => setSknpdState({...sknpdState, placeName: v})} 
                    />
                    <Input 
                      label="Tanggal Surat (Titimangsa)" 
                      value={sknpdState.letterDate} 
                      onChange={v => setSknpdState({...sknpdState, letterDate: v})} 
                    />
                  </div>
                </div>
              </div>

              <PrincipalSyncCard 
                principalName={schoolState.principalName} 
                principalNip={schoolState.principalNip} 
                onChangeName={v => setSchoolState({...schoolState, principalName: v})} 
                onChangeNip={v => setSchoolState({...schoolState, principalNip: v})} 
              />

              <div className="rounded-2xl border bg-white p-8 shadow-sm">
                <div className="mb-6 flex items-center gap-3 border-b pb-4">
                  <LayoutIcon className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Tata Letak (Layout)</h2>
                </div>
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Ukuran Kertas</label>
                      <select 
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none active:scale-95"
                        value={sknpdState.layout.paperSize}
                        onChange={e => setSknpdState({
                          ...sknpdState,
                          layout: { ...sknpdState.layout, paperSize: e.target.value as any }
                        })}
                      >
                        <option value="A4">A4 (210 x 297 mm)</option>
                        <option value="F4">F4 / Folio (215 x 330 mm)</option>
                        <option value="Letter">Letter (215.9 x 279.4 mm)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Font Konten</label>
                      <select 
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                        value={sknpdState.layout.fontFamily}
                        onChange={e => setSknpdState({
                          ...sknpdState,
                          layout: { ...sknpdState.layout, fontFamily: e.target.value }
                        })}
                      >
                        <option value="font-serif">Times New Roman (Serif)</option>
                        <option value="font-sans">Arial / Helvetica (Sans-Serif)</option>
                        <option value="font-mono">Courier / Consolas (Monospace)</option>
                      </select>
                    </div>

                    <div className="space-y-1 col-span-2 md:col-span-1">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Posisi Logo</label>
                      <select 
                        className="w-full rounded-lg border bg-gray-50 px-3 py-2 text-sm font-bold focus:bg-white outline-none"
                        value={sknpdState.layout.logoPosition || 'left'}
                        onChange={e => setSknpdState({
                          ...sknpdState,
                          layout: { ...sknpdState.layout, logoPosition: e.target.value as any }
                        })}
                      >
                        <option value="left">Kiri</option>
                        <option value="center">Tengah</option>
                        <option value="right">Kanan</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <ToggleSwitch 
                      label="Gunakan Warna" 
                      active={!!sknpdState.layout.useColor} 
                      onClick={() => setSknpdState({
                        ...sknpdState,
                        layout: { ...sknpdState.layout, useColor: !sknpdState.layout.useColor }
                      })} 
                    />
                    <ToggleSwitch 
                      label="Tampilkan Kode QR Verifikasi" 
                      active={sknpdState.layout.showQrCode !== false} 
                      onClick={() => setSknpdState({
                        ...sknpdState,
                        layout: { ...sknpdState.layout, showQrCode: sknpdState.layout.showQrCode === false ? true : false }
                      })} 
                    />
                  </div>

                  <div className="space-y-3">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Margin Halaman (mm)</label>
                    <div className="grid grid-cols-4 gap-2">
                      {(['top', 'right', 'bottom', 'left'] as const).map(dir => (
                        <div key={dir}>
                          <input 
                            type="number" step="1"
                            className="w-full rounded-lg border bg-gray-50 px-2 py-2 text-center text-xs font-bold focus:bg-white outline-none"
                            value={sknpdState.layout.margins?.[dir] || 12}
                            onChange={e => setSknpdState({
                              ...sknpdState,
                              layout: { 
                                ...sknpdState.layout, 
                                margins: { 
                                  ...(sknpdState.layout.margins || { top: 12, right: 15, bottom: 12, left: 15 }), 
                                  [dir]: parseFloat(e.target.value) || 0 
                                } 
                              }
                            })}
                          />
                          <p className="mt-1 text-center text-[10px] uppercase text-gray-400 font-bold">{dir === 'top' ? 'Atas' : dir === 'right' ? 'Kanan' : dir === 'bottom' ? 'Bawah' : 'Kiri'}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <FontSlider 
                    label="Ukuran Font" 
                    value={sknpdState.layout.fontSize} 
                    min={9} max={16} 
                    onChange={v => setSknpdState({
                      ...sknpdState,
                      layout: { ...sknpdState.layout, fontSize: v }
                    })} 
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border bg-white p-8 shadow-sm h-fit sticky top-6">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b pb-4">
                <div className="flex items-center gap-3">
                  <Maximize2 className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">Pratinjau SKNPD</h2>
                </div>
                <label className="flex items-center gap-2 cursor-pointer select-none bg-blue-50 hover:bg-blue-100/80 px-3 py-1.5 rounded-lg border border-blue-100 transition-colors">
                  <input 
                    type="checkbox" 
                    checked={showMarginOverlay} 
                    onChange={e => setShowMarginOverlay(e.target.checked)} 
                    className="rounded border-blue-300 text-blue-600 focus:ring-blue-400 h-4 w-4"
                  />
                  <span className="text-xs font-bold text-blue-800">
                    Tampilkan Panduan Margin
                  </span>
                </label>
              </div>
              <p className="text-xs text-gray-400 mb-4 italic">Catatan: Tampilan pratinjau dikompresi sesuai skala.</p>
              <div className="flex justify-center bg-gray-100/30 p-6 rounded-xl overflow-hidden min-h-[400px]">
                <div className="scale-[0.3] origin-top shadow-2xl relative">
                  <SKNPDTemplate 
                    student={dummyStudent}
                    school={schoolState}
                    letterNumber={sknpdState.letterNumber}
                    parentName="Erik Rustaman"
                    letterDate={sknpdState.letterDate}
                    placeName={sknpdState.placeName}
                    fontFamily={sknpdState.layout.fontFamily}
                    fontSize={sknpdState.layout.fontSize}
                    paperSize={sknpdState.layout.paperSize}
                    logoPosition={sknpdState.layout.logoPosition}
                  />
                  {showMarginOverlay && (
                    <VisualMarginOverlay 
                      margins={sknpdState.layout?.margins} 
                      paperSize={sknpdState.layout?.paperSize || 'A4'} 
                      orientation={sknpdState.layout?.orientation || 'portrait'} 
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'backup' && (
          <div className="space-y-8 animate-in fade-in duration-300">
            {/* Header Card */}
            <div className="rounded-2xl border border-gray-200/80 dark:border-gray-800 bg-white dark:bg-gray-900 p-8 shadow-sm">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                  <Database className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Cadangan & Pemulihan Data</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
                    Kelola integritas data Anda. Anda dapat mengunduh salinan cadangan dari seluruh basis data (siswa dan pengaturan) untuk disimpan di komputer lokal Anda, atau memulihkan data tersebut kapan saja menggunakan file hasil cadangan.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
              {/* Export/Backup Column */}
              <div className="rounded-2xl border border-gray-200/80 dark:border-gray-800 bg-white dark:bg-gray-900 p-8 shadow-sm flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="mb-6 flex items-center gap-3 border-b dark:border-gray-800 pb-4">
                    <Download className="h-6 w-6 text-blue-600" />
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">1. Unduh Cadangan (Backup)</h3>
                  </div>
                  
                  <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                    Ekspor seluruh data sekolah, konfigurasi template surat, dan data lengkap seluruh registrasi siswa ke dalam satu dokumen file <strong className="text-blue-600 dark:text-blue-400">JSON</strong> yang aman.
                  </p>

                  <div className="rounded-xl bg-gray-50 dark:bg-gray-950/60 p-4 space-y-2 text-xs text-gray-600 dark:text-gray-400 border dark:border-gray-800/40">
                    <p className="font-bold text-gray-700 dark:text-gray-300">Data Yang Termasuk:</p>
                    <ul className="list-disc pl-4 space-y-1">
                      <li>Konfigurasi identitas sekolah & stempel</li>
                      <li>Setting layout untuk seluruh dokumen cetak</li>
                      <li>Seluruh database profil siswa lengkap</li>
                      <li>Seluruh input raihan nilai rapor & ujian siswa</li>
                    </ul>
                  </div>
                </div>

                <div className="mt-8">
                  <button
                    onClick={handleBackup}
                    disabled={isBackingUp}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 font-bold text-white shadow-xl shadow-blue-100 dark:shadow-none transition-all hover:bg-blue-700 hover:shadow-blue-200 active:scale-95 disabled:bg-blue-400 disabled:shadow-none dark:disabled:bg-blue-800"
                  >
                    {isBackingUp ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        Mengekspor Data...
                      </>
                    ) : (
                      <>
                        <Download className="h-5 w-5" />
                        Buat & Unduh File Cadangan
                      </>
                    )}
                  </button>
                  <p className="text-[11px] text-gray-400 dark:text-gray-500 text-center mt-2 italic">
                    Ekspor aman dalam format standar JSON.
                  </p>
                </div>
              </div>

              {/* Import/Restore Column */}
              <div className="rounded-2xl border border-gray-200/80 dark:border-gray-800 bg-white dark:bg-gray-900 p-8 shadow-sm flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="mb-6 flex items-center gap-3 border-b dark:border-gray-800 pb-4">
                    <Upload className="h-6 w-6 text-emerald-650" />
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">2. Pulihkan Data (Restore)</h3>
                  </div>

                  <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                    Unggah file cadangan berformat <strong className="text-emerald-600 dark:text-emerald-400">JSON</strong> untuk mengembalikan seluruh konfigurasi pengaturan dan memulihkan daftar basis siswa.
                  </p>

                  {/* Input File */}
                  <div className="relative flex items-center justify-center rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-800 p-6 hover:border-blue-500 transition-all bg-gray-50/50 dark:bg-gray-950/20">
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleFileChange}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                    <div className="text-center space-y-1.5 pointer-events-none">
                      <FileJson className="mx-auto h-8 w-8 text-gray-400 dark:text-gray-500 animate-pulse" />
                      <div className="text-xs font-bold text-gray-700 dark:text-gray-300">
                        {selectedFile ? selectedFile.name : "Klik untuk pilih file .json cadangan"}
                      </div>
                      <p className="text-[10px] text-gray-400 dark:text-gray-500">
                        {selectedFile ? `${(selectedFile.size / 1024).toFixed(1)} KB` : "Maksimal ukuran file 10MB"}
                      </p>
                    </div>
                  </div>

                  {/* File Validated Summary */}
                  {parsedBackup && (
                    <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30 p-4 text-xs text-emerald-850 dark:text-emerald-300 space-y-2 animate-in fade-in duration-200">
                      <p className="font-bold text-emerald-800 dark:text-emerald-400 flex items-center gap-1.5">
                        <Check className="h-4 w-4 text-emerald-600 bg-emerald-100 dark:bg-emerald-900/40 rounded-full p-0.5" />
                        File Terverifikasi & Siap Dipulihkan
                      </p>
                      <div className="grid grid-cols-2 gap-2 text-[11px] bg-white/70 dark:bg-gray-900/75 p-2.5 rounded-lg border border-emerald-200/40 dark:border-emerald-900/20">
                        <div>
                          <span className="text-gray-500 dark:text-gray-400 block">Tanggal Backup:</span>
                          <span className="font-mono font-bold text-gray-800 dark:text-gray-200">{new Date(parsedBackup.backupDate).toLocaleString('id-ID')}</span>
                        </div>
                        <div>
                          <span className="text-gray-500 dark:text-gray-400 block">Total Siswa:</span>
                          <span className="font-bold text-gray-800 dark:text-gray-200">{parsedBackup.students ? parsedBackup.students.length : 0} Siswa</span>
                        </div>
                      </div>
                      <div className="text-amber-700 dark:text-amber-400 flex items-start gap-1.5 text-[11px] leading-relaxed pt-1">
                        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400 animate-pulse" />
                        <span>Peringatan: Proses ini akan menimpa pengaturan sekolah Anda saat ini dan menulis ulang atau menambahkan data siswa. Pastikan file valid!</span>
                      </div>
                    </div>
                  )}

                  {/* Error Display */}
                  {restoreError && (
                    <div className="rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/30 p-4 text-xs text-red-700 dark:text-red-400 leading-relaxed flex items-start gap-2 animate-in fade-in duration-200">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-red-500 mt-0.5" />
                      <div>
                        <p className="font-bold">Gagal memvalidasi file:</p>
                        <p className="mt-0.5 text-[11px] font-medium">{restoreError}</p>
                      </div>
                    </div>
                  )}

                  {/* Restore Success Screen */}
                  {restoreSuccess && (
                    <div className="rounded-xl bg-green-50 dark:bg-green-950/20 border border-green-100 dark:border-green-900/30 p-4 text-xs text-green-800 dark:text-green-400 leading-relaxed flex items-start gap-2 animate-in fade-in duration-200">
                      <Check className="h-4 w-4 shrink-0 text-white bg-green-600 rounded-full p-0.5" />
                      <div>
                        <p className="font-bold">Pemulihan Sukses!</p>
                        <p className="mt-0.5 text-[11px] font-medium">Pengaturan dan data siswa berhasil dipulihkan dari salinan cadangan.</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-8">
                  <button
                    onClick={handleRestore}
                    disabled={!parsedBackup || isRestoring}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 font-bold text-white shadow-xl shadow-emerald-100 dark:shadow-none transition-all hover:bg-emerald-700 hover:shadow-emerald-200 active:scale-95 disabled:bg-gray-100 disabled:text-gray-400 dark:disabled:bg-gray-850 dark:disabled:text-gray-600 disabled:shadow-none disabled:cursor-not-allowed"
                  >
                    {isRestoring ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        Memulihkan Database ...
                      </>
                    ) : (
                      <>
                        <Upload className="h-5 w-5" />
                        Mulai Proses Pemulihan (Restore)
                      </>
                    )}
                  </button>
                  <p className="text-[11px] text-gray-400 dark:text-gray-500 text-center mt-2 italic">
                    Gunakan file cadangan resmi aplikasi ini (*.json).
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {showToast && (
        <div className="fixed bottom-8 right-8 z-50 flex items-center gap-3 rounded-2xl bg-gray-900 px-6 py-4 text-white shadow-2xl animate-in fade-in slide-in-from-right-8 duration-300">
          <div className="rounded-full bg-green-500 p-1">
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <span className="font-bold">Konfigurasi Berhasil Disimpan</span>
        </div>
      )}

      {showSubjectResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400">
              <RotateCcw className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-gray-905 dark:text-white mb-2">
              Konfirmasi Reset Mata Pelajaran
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 leading-relaxed">
              Apakah Anda yakin ingin mengembalikan daftar mata pelajaran ke pengaturan default kurikulum? Semua mata pelajaran kustom tambahan Anda akan terhapus secara permanen.
            </p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setShowSubjectResetConfirm(false)}
                className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                Batal
              </button>
              <button 
                onClick={confirmResetSubjects}
                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition-colors"
              >
                Ya, Reset ke Default
              </button>
            </div>
          </div>
        </div>
      )}

      {subjectToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400">
              <Trash2 className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-gray-905 dark:text-white mb-2">
              Hapus Mata Pelajaran
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 leading-relaxed">
              Apakah Anda yakin ingin menghapus mata pelajaran <span className="font-bold text-gray-900 dark:text-white">"{subjectToDelete.label}"</span>? Nilai siswa untuk mata pelajaran ini tidak akan ditampilkan pada dokumen cetak.
            </p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setSubjectToDelete(null)}
                className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                Batal
              </button>
              <button 
                onClick={() => {
                  const currentList = getSubjectsList().filter(s => s.key !== subjectToDelete.key);
                  setSchoolState(prev => ({ ...prev, customSubjects: currentList }));
                  if (editingSubKey === subjectToDelete.key) {
                    handleCancelEdit();
                  }
                  setSubjectToDelete(null);
                }}
                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition-colors"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TabButton({ active, onClick, icon: Icon, label }: { active: boolean, onClick: () => void, icon: any, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex flex-1 sm:flex-initial items-center justify-center sm:justify-start gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold transition-all rounded-xl outline-none border",
        active 
          ? "bg-blue-600 border-blue-600 text-white shadow-xl shadow-blue-500/10 dark:shadow-none" 
          : "bg-transparent border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-750 dark:hover:text-white hover:bg-white/60 dark:hover:bg-gray-800/30"
      )}
    >
      <Icon className={cn("h-4 w-4 shrink-0 transition-transform duration-200", active ? "text-white scale-110" : "text-gray-400 dark:text-gray-500")} />
      <span>{label}</span>
    </button>
  );
}

function ToggleSwitch({ label, active, onClick }: { label: string, active: boolean, onClick: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm font-bold text-gray-700">{label}</span>
      <button 
        onClick={onClick}
        className={cn(
          "h-6 w-11 rounded-full transition-colors relative shadow-inner",
          active ? "bg-blue-600" : "bg-gray-200"
        )}
      >
        <div className={cn(
          "absolute top-1 h-4 w-4 rounded-full bg-white transition-all shadow-md",
          active ? "left-6" : "left-1"
        )} />
      </button>
    </div>
  );
}

function FontSlider({ label, value, min, max, onChange }: { label: string, value: number, min: number, max: number, onChange: (v: number) => void }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between items-center">
        <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{label}</label>
        <span className="text-[10px] font-black text-blue-600">{value}px</span>
      </div>
      <input 
        type="range" min={min} max={max} 
        value={value}
        onChange={e => onChange(parseInt(e.target.value))}
        className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
      />
    </div>
  );
}

function ToggleButton({ active, onClick }: { active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "h-6 w-11 rounded-full transition-colors relative shadow-inner",
        active ? "bg-blue-600" : "bg-gray-200"
      )}
    >
      <div className={cn(
        "absolute top-1 h-4 w-4 rounded-full bg-white transition-all shadow-md",
        active ? "left-6" : "left-1"
      )} />
    </button>
  );
}

function FileUpload({ label, currentUrl, onFileChange, onRemove }: { label: string, currentUrl?: string, onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void, onRemove: () => void }) {
  return (
    <div className="space-y-2">
      <label className="text-xs font-bold uppercase tracking-wider text-gray-500">{label}</label>
      <div className={cn(
        "group relative flex items-center gap-4 rounded-xl border border-dashed p-4 transition-all",
        currentUrl ? "border-blue-200 bg-blue-50/30" : "border-gray-200 bg-gray-50 hover:bg-gray-100"
      )}>
        {currentUrl ? (
          <div className="relative">
            <img src={currentUrl} alt={label} className="h-16 w-16 rounded-lg object-contain bg-white p-1 shadow-sm border border-blue-100" />
            <button 
              onClick={onRemove}
              className="absolute -top-2 -right-2 rounded-full bg-red-500 p-1 text-white shadow-lg hover:bg-red-600 transition-colors z-30"
              title="Hapus Gambar"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-white shadow-sm border border-gray-100">
            <ImageIcon className="h-8 w-8 text-gray-200" />
          </div>
        )}
        <div className="flex-1 overflow-hidden">
          <p className="truncate text-sm font-bold text-gray-700">
            {currentUrl ? 'File Tersimpan' : 'Pilih File Gambar'}
          </p>
          <p className="text-[10px] text-gray-400 font-medium">{currentUrl ? 'Klik untuk ganti file' : 'Klik atau seret gambar ke sini'}</p>
          <input 
            type="file" 
            accept="image/*" 
            className="absolute inset-0 cursor-pointer opacity-0 z-20" 
            onChange={onFileChange}
          />
        </div>
      </div>
    </div>
  );
}

function Input({ label, value, onChange, placeholder, disabled }: { label: string, value: string, onChange?: (v: string) => void, placeholder?: string, disabled?: boolean }) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-bold uppercase tracking-wider text-gray-500">{label}</label>
      <input 
        type="text" 
        value={value || ''} 
        onChange={e => onChange?.(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className={cn(
          "w-full rounded-lg border px-3 py-2 text-sm font-medium transition-all focus:border-blue-500 focus:bg-white focus:outline-none",
          disabled 
            ? "border-gray-200 bg-gray-100 dark:bg-gray-850 text-gray-400 dark:text-gray-500 font-bold select-none cursor-not-allowed" 
            : "border-gray-200 bg-gray-50 text-gray-900 dark:text-white dark:bg-gray-900"
        )}
      />
    </div>
  );
}

function PrincipalSyncCard({ principalName, principalNip, onChangeName, onChangeNip }: { principalName: string, principalNip: string, onChangeName: (v: string) => void, onChangeNip: (v: string) => void }) {
  return (
    <div className="rounded-2xl border border-blue-100 bg-blue-50/10 dark:border-blue-900/40 dark:bg-blue-950/5 p-6 space-y-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
          <User className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-gray-900 dark:text-white flex flex-wrap items-center gap-2">
            Identitas Penandatangan Kepala Sekolah
            <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-2 py-0.5 text-[9px] font-bold text-green-700 dark:bg-green-950/30 dark:text-green-400 border border-green-200/50 dark:border-green-900/30">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse"></span>
              Sinkronisasi Seluruh Dokumen
            </span>
          </h3>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 leading-relaxed">
            Perubahan nama atau NIP di bidang ini akan langsung memperbarui identitas penandatangan di seluruh template cetak secara otomatis (SKL, Transkrip, SK Kasek, SKNR, dan SKKB).
          </p>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-1">
        <Input 
          label="Nama Kepala Sekolah" 
          value={principalName} 
          onChange={onChangeName} 
          placeholder="Contoh: Nama Lengkap, S.Pd."
        />
        <Input 
          label="NIP Kepala Sekolah" 
          value={principalNip} 
          onChange={onChangeNip} 
          placeholder="Contoh: 196701011993011002"
        />
      </div>
    </div>
  );
}

