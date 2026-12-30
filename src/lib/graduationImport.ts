import type { Student, SubjectGrade } from '../types';
type Scheme = '7-11' | '7-12' | '9-12';
export const SEMESTERS: Record<Scheme, readonly number[]> = {
  '7-11':[7,8,9,10,11], '7-12':[7,8,9,10,11,12], '9-12':[9,10,11,12],
};
const blank = (v:unknown) => v == null || (typeof v === 'string' && v.trim() === '');

export function isValidGrade(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100;
}

export function readGraduationStatus(value:unknown, existing?:unknown):Student['graduated'] {
  const candidate=blank(value)?existing:value;
  const status=typeof candidate==='string'?candidate.trim().toUpperCase():'';
  if(status!=='LULUS'&&status!=='TIDAK LULUS') throw new Error('Status kelulusan wajib LULUS atau TIDAK LULUS.');
  return status;
}
export function readGrade(value:unknown,existing?:unknown):number {
  const candidate=blank(value)?existing:value;
  const normalized=typeof candidate==='string'?candidate.trim().replace(',','.'):candidate;
  if(typeof normalized==='string'&&!/^\d+(?:\.\d+)?$/.test(normalized)) throw new Error('Nilai wajib angka 0–100.');
  const grade=typeof normalized==='string'?Number(normalized):normalized;
  if (!isValidGrade(grade)) throw new Error('Nilai wajib angka 0–100.');
  return grade;
}
export function optionalGrade(value:unknown,existing?:unknown):number|undefined {
  if(blank(value)&&blank(existing)) return undefined;
  return readGrade(value,existing);
}
export function importSubjectGrade(key:string,scheme:Scheme,get:(field:string)=>unknown,existing?:Partial<SubjectGrade>):SubjectGrade {
  const rapor={...existing?.rapor};
  for(const semester of SEMESTERS[scheme]){
    const field=('s'+semester) as keyof SubjectGrade['rapor'];
    rapor[field]=readGrade(get(key+'_'+field),rapor[field]);
  }
  return {rapor:rapor as SubjectGrade['rapor'],us:readGrade(get(key+'_us'),existing?.us)};
}
/** A draft is never eligible for official SKL printing. */
export function canPrintSkl(student:Pick<Student,'isDraft'|'graduated'>|undefined):boolean {
  return !!student && student.isDraft!==true && (student.graduated==='LULUS'||student.graduated==='TIDAK LULUS');
}
