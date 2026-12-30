import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import type { Student } from '../types';
import { importSubjectGrade, optionalGrade, readGraduationStatus, SEMESTERS } from './graduationImport';
import { getStudentExcelColumns } from './studentExcel';
import { getStudentIssues } from './studentValidation';

const subjects = [{ key: 'matematika', label: 'Matematika' }];
const student: Student = {
  name: 'Siswa Contoh',
  nisn: '0123456789',
  birthPlace: 'Bogor',
  birthDate: '2014-01-01',
  graduated: 'TIDAK LULUS',
  tkaLiterasi: 0,
  grades: {
    matematika: { rapor: { s7: 0, s8: 80, s9: 0, s10: 82.5, s11: 83, s12: 84 }, us: 0 },
  } as Student['grades'],
};

function readExportedStudent(scheme: keyof typeof SEMESTERS, record: Student) {
  const columns = getStudentExcelColumns(scheme, subjects);
  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.aoa_to_sheet([
    columns.map(column => column.label),
    columns.map(column => column.value(record)),
  ]);
  XLSX.utils.book_append_sheet(workbook, sheet, 'Template Siswa');
  const file = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' });
  const reloaded = XLSX.read(file, { raw: true });
  const [row] = XLSX.utils.sheet_to_json<Record<string, unknown>>(reloaded.Sheets['Template Siswa']);
  const labels = new Map(columns.map(({ key, label }) => [key, label]));
  return (key: string) => row[labels.get(key)!];
}

describe('impor ulang Excel siswa', () => {
  it.each(['7-11', '7-12', '9-12'] as const)('mempertahankan nilai dan status pada skema %s', scheme => {
    const getValue = readExportedStudent(scheme, student);
    const grade = importSubjectGrade('matematika', scheme, getValue, student.grades.matematika);

    expect(getValue('nisn')).toBe('0123456789');
    expect(readGraduationStatus(getValue('graduated'))).toBe('TIDAK LULUS');
    expect(grade).toEqual(student.grades.matematika);
    expect(optionalGrade(getValue('tkaLiterasi'))).toBe(0);
    expect(optionalGrade(getValue('tkaNumerasi'))).toBeUndefined();
    expect(getStudentIssues(student, scheme, subjects)).toEqual([]);
  });

  it('mempertahankan sel yang kosong dan mewajibkan pengisian data baru', () => {
    const incomplete = {
      ...student,
      graduated: undefined,
      grades: {
        matematika: {
          ...student.grades.matematika,
          rapor: { ...student.grades.matematika.rapor, s9: undefined },
        },
      },
    } as Student;
    const getValue = readExportedStudent('9-12', incomplete);

    expect(getValue('graduated')).toBe('');
    expect(getValue('matematika_s9')).toBe('');
    expect(getValue('matematika_us')).toBe(0);
    expect(() => readGraduationStatus(getValue('graduated'))).toThrow();
    expect(() => importSubjectGrade('matematika', '9-12', getValue)).toThrow();
    expect(readGraduationStatus(getValue('graduated'), student.graduated)).toBe('TIDAK LULUS');
    expect(importSubjectGrade('matematika', '9-12', getValue, student.grades.matematika).rapor.s9).toBe(0);
    expect(getStudentIssues(incomplete, '9-12', subjects).map(issue => issue.type)).toEqual(['bio', 'grade']);
  });

  it('memakai kode mapel sebagai judul kolom ketika nama kolom berbenturan', () => {
    const columns = getStudentExcelColumns('9-12', [
      { key: 'musik', label: 'Musik' },
      { key: 'mulok_musik', label: 'Muatan Lokal Musik' },
    ]);
    const headers = columns.map(column => column.label);

    expect(headers).toContain('musik_us');
    expect(headers).toContain('mulok_musik_us');
    expect(new Set(headers).size).toBe(headers.length);
  });
});
