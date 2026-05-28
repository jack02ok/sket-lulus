import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

import { SubjectGrade } from '../types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatGrade(grade: number | undefined): string {
  if (grade === undefined || isNaN(grade)) return '0,00';
  return grade.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function calculateSubjectFinal(
  subject: SubjectGrade | number | undefined, 
  weighting?: { rapor: number, us: number },
  scheme: '7-11' | '7-12' | '9-12' = '9-12'
): number {
  if (typeof subject === 'number') return subject;
  if (!subject || !subject.rapor) return 0;
  
  const wRapor = weighting ? weighting.rapor / 100 : 0.7;
  const wUs = weighting ? weighting.us / 100 : 0.3;

  let raporAvg = 0;
  if (scheme === '7-12') {
    raporAvg = (
      (subject.rapor.s7 || 0) +
      (subject.rapor.s8 || 0) +
      (subject.rapor.s9 || 0) + 
      (subject.rapor.s10 || 0) + 
      (subject.rapor.s11 || 0) + 
      (subject.rapor.s12 || 0)
    ) / 6;
  } else if (scheme === '7-11') {
    raporAvg = (
      (subject.rapor.s7 || 0) +
      (subject.rapor.s8 || 0) +
      (subject.rapor.s9 || 0) + 
      (subject.rapor.s10 || 0) + 
      (subject.rapor.s11 || 0)
    ) / 5;
  } else {
    raporAvg = (
      (subject.rapor.s9 || 0) + 
      (subject.rapor.s10 || 0) + 
      (subject.rapor.s11 || 0) + 
      (subject.rapor.s12 || 0)
    ) / 4;
  }
  return (raporAvg * wRapor) + ((subject.us || 0) * wUs);
}

export function calculateAverage(
  grades: Record<string, SubjectGrade | number>, 
  weighting?: { rapor: number, us: number },
  scheme: '7-11' | '7-12' | '9-12' = '9-12'
): number {
  const subjects = Object.values(grades);
  if (subjects.length === 0) return 0;
  const finalGrades = subjects.map(s => calculateSubjectFinal(s, weighting, scheme));
  return finalGrades.reduce((a, b) => a + b, 0) / finalGrades.length;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null, auth: any) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
