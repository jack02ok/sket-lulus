import type { Student, SubjectGrade } from '../types';
import { SEMESTERS } from './graduationImport';

const studentColumns = [
  { key: 'name', label: 'Nama Lengkap' },
  { key: 'nisn', label: 'NISN' },
  { key: 'nipd', label: 'NIPD' },
  { key: 'gender', label: 'L/P (L/P)' },
  { key: 'verval', label: 'Keterangan Verval' },
  { key: 'birthPlace', label: 'Tempat Lahir' },
  { key: 'birthDate', label: 'Tanggal Lahir' },
  { key: 'parentName', label: 'Nama Orang Tua / Wali' },
  { key: 'graduated', label: 'Status Kelulusan (LULUS/TIDAK LULUS)' },
  { key: 'examNumber', label: 'Nomor Peserta Ujian' },
  { key: 'diplomaNumber', label: 'Nomor Ijazah' },
  { key: 'sklNumber', label: 'Nomor SKL' },
  { key: 'tkaLiterasi', label: 'TKA Literasi' },
  { key: 'tkaNumerasi', label: 'TKA Numerasi' },
] as const;

export function normalizeExcelHeader(header: string) {
  return header.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function getStudentExcelColumns(
  scheme: keyof typeof SEMESTERS,
  subjects: readonly { key: string; label: string }[],
) {
  const baseColumns = studentColumns.map(({ key, label }) => ({
    key,
    label,
    value: (student: Student) => student[key] ?? '',
  }));
  const gradeColumns = subjects.flatMap(subject => {
    const label = subject.label
      .replace('Pendidikan Agama & Budi Pekerti', 'PABP')
      .replace('Pendidikan ', '')
      .replace('Muatan Lokal ', '');
    const semesterColumns = SEMESTERS[scheme].map(semester => {
      const field = `s${semester}` as keyof SubjectGrade['rapor'];
      return {
        key: `${subject.key}_${field}`,
        label: `${label} SMT ${semester}`,
        value: (student: Student) => student.grades?.[subject.key]?.rapor?.[field] ?? '',
      };
    });
    return [...semesterColumns, {
      key: `${subject.key}_us`,
      label: `${label} US`,
      value: (student: Student) => student.grades?.[subject.key]?.us ?? '',
    }];
  });
  const labelCounts = new Map<string, number>();
  for (const column of gradeColumns) {
    const label = normalizeExcelHeader(column.label);
    labelCounts.set(label, (labelCounts.get(label) ?? 0) + 1);
  }
  return [
    ...baseColumns,
    ...gradeColumns.map(column => labelCounts.get(normalizeExcelHeader(column.label)) === 1
      ? column
      : { ...column, label: column.key }),
  ];
}
