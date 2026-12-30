import type { Student, SubjectGrade } from '../types';
import { isValidGrade, SEMESTERS } from './graduationImport';

export function getStudentIssues(
  student: Student,
  scheme: keyof typeof SEMESTERS,
  subjects: readonly { key: string; label: string }[],
) {
  const issues: { type: 'bio' | 'grade'; msg: string }[] = [];
  if (student.isDraft) issues.push({ type: 'bio', msg: 'Siswa dalam status DRAF' });
  if (!student.name?.trim()) issues.push({ type: 'bio', msg: 'Nama Kosong' });
  if (!student.nisn?.trim()) issues.push({ type: 'bio', msg: 'NISN Kosong' });
  if (!student.birthPlace?.trim()) issues.push({ type: 'bio', msg: 'Tempat Lahir Kosong' });
  if (!student.birthDate?.trim()) issues.push({ type: 'bio', msg: 'Tanggal Lahir Kosong' });
  if (student.graduated !== 'LULUS' && student.graduated !== 'TIDAK LULUS') {
    issues.push({ type: 'bio', msg: 'Status kelulusan belum valid' });
  }

  if (!student.grades) {
    issues.push({ type: 'grade', msg: 'Seluruh Nilai Kosong' });
    return issues;
  }

  for (const { key, label } of subjects) {
    const grade = student.grades[key];
    if (!grade) {
      issues.push({ type: 'grade', msg: `Nilai ${label} Kosong` });
      continue;
    }
    if (!isValidGrade(grade.us)) {
      issues.push({ type: 'grade', msg: `US ${label} kosong atau di luar rentang 0–100` });
    }
    for (const semester of SEMESTERS[scheme]) {
      const field = `s${semester}` as keyof SubjectGrade['rapor'];
      if (!isValidGrade(grade.rapor?.[field])) {
        issues.push({ type: 'grade', msg: `Rapor semester ${semester} ${label} kosong atau di luar rentang 0–100` });
      }
    }
  }
  return issues;
}
