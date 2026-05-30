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

interface SavedRule {
  sheet: CSSStyleSheet;
  index: number;
  cssText: string;
}

export async function safeGeneratePDF(
  element: HTMLElement,
  options: any
): Promise<void> {
  // @ts-ignore
  const html2pdf = (await import('html2pdf.js')).default;
  const oklabRules: SavedRule[] = [];

  try {
    for (let i = 0; i < document.styleSheets.length; i++) {
      const sheet = document.styleSheets[i];
      try {
        if (!sheet.cssRules) continue;
        
        // Go backwards to prevent index shifting when deleting
        for (let j = sheet.cssRules.length - 1; j >= 0; j--) {
          const rule = sheet.cssRules[j];
          if (
            rule.cssText.includes('oklab') || 
            rule.cssText.includes('oklch')
          ) {
            oklabRules.push({
              sheet,
              index: j,
              cssText: rule.cssText
            });
            sheet.deleteRule(j);
          }
        }
      } catch (e) {
        // Ignored for cross-origin or restricted stylesheet access
      }
    }
  } catch (e) {
    console.error('Error pre-processing stylesheets for pdf generation:', e);
  }

  try {
    await html2pdf().from(element).set(options).save();
  } finally {
    // Restore rules in the forward/ascending order of their original indices
    // Reverse array because it was pushed in descending order (backwards iteration)
    for (const saved of oklabRules.reverse()) {
      try {
        saved.sheet.insertRule(saved.cssText, saved.index);
      } catch (e) {
        // Ignored if insertion fails
      }
    }
  }
}

export async function safeGeneratePDFBlob(
  element: HTMLElement,
  options: any
): Promise<Blob> {
  // @ts-ignore
  const html2pdf = (await import('html2pdf.js')).default;
  const oklabRules: SavedRule[] = [];

  try {
    for (let i = 0; i < document.styleSheets.length; i++) {
      const sheet = document.styleSheets[i];
      try {
        if (!sheet.cssRules) continue;
        
        // Go backwards to prevent index shifting when deleting
        for (let j = sheet.cssRules.length - 1; j >= 0; j--) {
          const rule = sheet.cssRules[j];
          if (
            rule.cssText.includes('oklab') || 
            rule.cssText.includes('oklch')
          ) {
            oklabRules.push({
              sheet,
              index: j,
              cssText: rule.cssText
            });
            sheet.deleteRule(j);
          }
        }
      } catch (e) {
        // Ignored for cross-origin or restricted stylesheet access
      }
    }
  } catch (e) {
    console.error('Error pre-processing stylesheets for pdf generation:', e);
  }

  try {
    const blob = await html2pdf().from(element).set(options).output('blob');
    return blob;
  } finally {
    for (const saved of oklabRules.reverse()) {
      try {
        saved.sheet.insertRule(saved.cssText, saved.index);
      } catch (e) {
        // Ignored if insertion fails
      }
    }
  }
}

export async function generateBulkPDFsToZip(
  parent: HTMLElement,
  filenames: string[],
  options: any,
  zipFilename: string,
  onProgress?: (current: number, total: number) => void
): Promise<void> {
  // @ts-ignore
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();
  const children = Array.from(parent.children) as HTMLElement[];
  const total = children.length;

  for (let i = 0; i < total; i++) {
    const child = children[i];
    const filename = filenames[i] || `Document_${i + 1}.pdf`;
    
    if (onProgress) {
      onProgress(i + 1, total);
    }
    
    const childOptions = {
      ...options,
      filename
    };
    
    const blob = await safeGeneratePDFBlob(child, childOptions);
    zip.file(filename, blob);
  }
  
  const content = await zip.generateAsync({ type: 'blob' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(content);
  link.download = zipFilename;
  link.click();
  URL.revokeObjectURL(link.href);
}

export function formatIndonesianDate(dateStr: string | undefined): string {
  if (!dateStr) return '-';
  
  // Try parsing YYYY-MM-DD
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    const [_, year, month, day] = match;
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const monthIndex = parseInt(month, 10) - 1;
    const monthName = months[monthIndex] || month;
    return `${parseInt(day, 10)} ${monthName} ${year}`;
  }
  
  // Try parsing YYYY/MM/DD
  const slashMatch = dateStr.match(/^(\d{4})\/(\d{2})\/(\d{2})$/);
  if (slashMatch) {
    const [_, year, month, day] = slashMatch;
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const monthIndex = parseInt(month, 10) - 1;
    const monthName = months[monthIndex] || month;
    return `${parseInt(day, 10)} ${monthName} ${year}`;
  }

  // Try parsing DD/MM/YYYY or DD-MM-YYYY
  const indonesianMatch = dateStr.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
  if (indonesianMatch) {
    const [_, day, month, year] = indonesianMatch;
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const monthIndex = parseInt(month, 10) - 1;
    const monthName = months[monthIndex] || month;
    return `${parseInt(day, 10)} ${monthName} ${year}`;
  }
  
  return dateStr;
}

