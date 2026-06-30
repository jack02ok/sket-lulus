import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

import { SubjectGrade, CustomSubject, SchoolConfig } from '../types';

export const DEFAULT_SUBJECTS: CustomSubject[] = [
  { key: 'pabp', label: 'Pendidikan Agama dan Budi Pekerti', isMulok: false },
  { key: 'pancasila', label: 'Pendidikan Pancasila', isMulok: false },
  { key: 'indonesia', label: 'Bahasa Indonesia', isMulok: false },
  { key: 'matematika', label: 'Matematika', isMulok: false },
  { key: 'ipas', label: 'Ilmu Pengetahuan Alam dan Sosial', isMulok: false },
  { key: 'pjok', label: 'Pendidikan Jasmani Olahraga dan Kesehatan', isMulok: false },
  { key: 'seni', label: 'Seni dan Budaya', isMulok: false },
  { key: 'inggris', label: 'Bahasa Inggris', isMulok: false },
  { key: 'mulok', label: 'Muatan Lokal Bahasa Sunda', isMulok: true }
];

export function getActiveSubjects(schoolConfig?: any): CustomSubject[] {
  if (schoolConfig?.customSubjects && Array.isArray(schoolConfig.customSubjects) && schoolConfig.customSubjects.length > 0) {
    return schoolConfig.customSubjects;
  }
  return DEFAULT_SUBJECTS;
}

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
  scheme: '7-11' | '7-12' | '9-12' = '9-12',
  activeKeys?: string[]
): number {
  if (!grades) return 0;
  const keys = activeKeys || ['pabp', 'pancasila', 'indonesia', 'matematika', 'ipas', 'pjok', 'seni', 'inggris', 'mulok'];
  let sum = 0;
  let count = 0;
  keys.forEach(key => {
    const val = grades[key];
    if (val !== undefined) {
      sum += calculateSubjectFinal(val, weighting, scheme);
      count++;
    }
  });
  return count > 0 ? sum / count : 0;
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

function oklabToRgb(l: number, a: number, b: number): [number, number, number] {
  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.2914855480 * b;

  const l_cube = l_ * l_ * l_;
  const m_cube = m_ * m_ * m_;
  const s_cube = s_ * s_ * s_;

  const r = +4.0767416621 * l_cube - 3.3077115913 * m_cube + 0.2309699292 * s_cube;
  const g = -1.2684380046 * l_cube + 2.6097574011 * m_cube - 0.3413193965 * s_cube;
  const b_val = -0.0041960863 * l_cube - 0.7034186147 * m_cube + 1.7076218008 * s_cube;

  const toSRGB = (c: number) => {
    const clamped = Math.max(0, Math.min(1, c));
    return clamped <= 0.0031308
      ? Math.round(clamped * 12.92 * 255)
      : Math.round((1.055 * Math.pow(clamped, 1 / 2.4) - 0.055) * 255);
  };

  return [toSRGB(r), toSRGB(g), toSRGB(b_val)];
}

function oklchToOklab(l: number, c: number, h: number): [number, number, number] {
  const hRad = (h * Math.PI) / 180;
  const a = c * Math.cos(hRad);
  const b = c * Math.sin(hRad);
  return [l, a, b];
}

function colorSpaceReplacer(str: string): string {
  if (typeof str !== 'string') return str;
  const lower = str.toLowerCase();
  if (!lower.includes('oklch') && !lower.includes('oklab')) return str;

  let resolved = str;

  // Replace oklch(...)
  resolved = resolved.replace(/oklch\(([^)]+)\)/gi, (match, content) => {
    try {
      const parts = content.trim().split(/[\s,/\s]+/);
      const cleanParts = parts.filter(p => p !== '');
      if (cleanParts.length < 3) return match;

      let lVal = parseFloat(cleanParts[0]);
      if (cleanParts[0].includes('%')) lVal = lVal / 100;

      let cVal = parseFloat(cleanParts[1]);
      if (cleanParts[1].includes('%')) cVal = cVal / 100;

      let hVal = parseFloat(cleanParts[2]);

      let alpha = 1;
      if (cleanParts.length >= 4) {
        alpha = parseFloat(cleanParts[3]);
        if (cleanParts[3].includes('%')) alpha = alpha / 100;
      }

      const [labL, labA, labB] = oklchToOklab(lVal, cVal, hVal);
      const [r, g, b_val] = oklabToRgb(labL, labA, labB);

      if (alpha === 1) {
        return `rgb(${r}, ${g}, ${b_val})`;
      } else {
        return `rgba(${r}, ${g}, ${b_val}, ${alpha})`;
      }
    } catch (e) {
      return match;
    }
  });

  // Replace oklab(...)
  resolved = resolved.replace(/oklab\(([^)]+)\)/gi, (match, content) => {
    try {
      const parts = content.trim().split(/[\s,/\s]+/);
      const cleanParts = parts.filter(p => p !== '');
      if (cleanParts.length < 3) return match;

      let lVal = parseFloat(cleanParts[0]);
      if (cleanParts[0].includes('%')) lVal = lVal / 100;

      let aVal = parseFloat(cleanParts[1]);
      if (cleanParts[1].includes('%')) aVal = aVal / 100;

      let bVal = parseFloat(cleanParts[2]);
      if (cleanParts[2].includes('%')) bVal = bVal / 100;

      let alpha = 1;
      if (cleanParts.length >= 4) {
        alpha = parseFloat(cleanParts[3]);
        if (cleanParts[3].includes('%')) alpha = alpha / 100;
      }

      const [r, g, b_val] = oklabToRgb(lVal, aVal, bVal);

      if (alpha === 1) {
        return `rgb(${r}, ${g}, ${b_val})`;
      } else {
        return `rgba(${r}, ${g}, ${b_val}, ${alpha})`;
      }
    } catch (e) {
      return match;
    }
  });

  return resolved;
}

interface SavedRule {
  sheet: CSSStyleSheet;
  index: number;
  cssText: string;
}

/**
 * Standardized PDFGenerator Service
 * Handles consistent pre-processing, asset loading detection, font ready checks, 
 * monkey-patches, and styling fixes to eliminate blank documents.
 */
export class PDFGenerator {
  /**
   * Waits for fonts and images internal elements, applies styling overrides and getComputedStyle patches
   */
  static async prepareAndReady(element: HTMLElement): Promise<() => void> {
    // 1. Wait for document fonts to be fully loaded as standard practice
    try {
      if (typeof document !== 'undefined' && 'fonts' in document) {
        await document.fonts.ready;
      }
    } catch (e) {
      console.warn('PDFGenerator: Error waiting for document fonts:', e);
    }

    // 2. Wait for all target image elements inside to be fully loaded and decoded
    try {
      const images = Array.from(element.querySelectorAll('img'));
      await Promise.all(images.map(img => {
        if (img.complete) {
          if (typeof img.decode === 'function') {
            return img.decode().catch(() => {});
          }
          return Promise.resolve();
        }
        return new Promise<void>((resolve) => {
          img.addEventListener('load', () => resolve(), { once: true });
          img.addEventListener('error', () => resolve(), { once: true });
          // Fallback after 2.5s if image never responds
          setTimeout(resolve, 2500);
        });
      }));
    } catch (e) {
      console.warn('PDFGenerator: Error waiting for page images:', e);
    }

    // 3. A standard 350ms delay to allow DOM calculations, reflows, and lazy assets to settle perfectly
    await new Promise(resolve => setTimeout(resolve, 350));

    const originalGetComputedStyle = window.getComputedStyle;

    // 4. Pre-process stylesheets (recursively translate oklab/oklch colors directly in active CSSRules without deleting/breaking layers or media queries)
    try {
      if (!(window as any).__oklabPatched) {
        const processRules = (rules: CSSRuleList) => {
          for (let j = 0; j < rules.length; j++) {
            const rule = rules[j];
            if (rule instanceof CSSStyleRule) {
              try {
                const style = rule.style;
                for (let k = 0; k < style.length; k++) {
                  const propName = style[k];
                  const val = style.getPropertyValue(propName);
                  if (val && (val.toLowerCase().includes('oklab') || val.toLowerCase().includes('oklch'))) {
                    style.setProperty(propName, colorSpaceReplacer(val));
                  }
                }
              } catch (e) {
                // Ignore individual rule errors
              }
            } else if ('cssRules' in rule && rule.cssRules) {
              try {
                processRules(rule.cssRules as CSSRuleList);
              } catch (e) {
                // Ignore group rule errors
              }
            }
          }
        };

        for (let i = 0; i < document.styleSheets.length; i++) {
          const sheet = document.styleSheets[i];
          try {
            if (sheet.cssRules) {
              processRules(sheet.cssRules);
            }
          } catch (e) {
            // Ignored for cross-origin sheets
          }
        }
        (window as any).__oklabPatched = true;
      }
    } catch (e) {
      console.error('PDFGenerator: Error pre-processing stylesheets:', e);
    }

    // 5. Monkey-patch getComputedStyle to substitute oklab/oklch colors dynamically globally for all queried elements (cloned or main)
    try {
      // @ts-ignore
      window.getComputedStyle = function (elt: Element, pseudoElt?: string | null) {
        const style = originalGetComputedStyle.call(window, elt, pseudoElt);
        return new Proxy(style, {
          get(target, prop, receiver) {
            if (typeof prop !== 'string') {
              return Reflect.get(target, prop);
            }
            if (prop === 'getPropertyValue') {
              const origMethod = target[prop as keyof typeof target];
              return function(propertyName: string) {
                const val = (origMethod as Function).call(target, propertyName);
                return colorSpaceReplacer(val);
              };
            }
            const val = Reflect.get(target, prop);
            if (typeof val === 'string') {
              return colorSpaceReplacer(val);
            }
            if (typeof val === 'function') {
              return val.bind(target);
            }
            return val;
          }
        }) as CSSStyleDeclaration;
      };
    } catch (e) {
      console.error('PDFGenerator: Error patching getComputedStyle:', e);
    }

    // 6. Strip heavy box-shadow boundaries that can cause canvas glitching
    const affectedStyles: { el: HTMLElement; shadow: string; border: string; outline: string }[] = [];
    const stripPageStyles = (el: HTMLElement) => {
      if (el && (el.classList.contains('shadow-2xl') || el === element)) {
        affectedStyles.push({
          el,
          shadow: el.style.boxShadow,
          border: el.style.border,
          outline: el.style.outline
        });
        el.style.boxShadow = 'none';
        el.style.border = 'none';
        el.style.outline = 'none';
      }
      for (let i = 0; i < el.children.length; i++) {
        const child = el.children[i] as HTMLElement;
        if (child && child.nodeType === 1) {
          stripPageStyles(child);
        }
      }
    };
    stripPageStyles(element);

    // 7. Align absolute positioning safely so html2pdf captures document coordinates from 0,0 relative origin
    const hadAbsolute = element.classList.contains('absolute') || element.style.position === 'absolute' || element.style.left.includes('-') || element.style.top.includes('-');
    const origStyleLeft = element.style.left;
    const origStyleTop = element.style.top;
    const origStylePosition = element.style.position;

    if (hadAbsolute) {
      element.style.position = 'relative';
      element.style.left = '0px';
      element.style.top = '0px';
    }

    // Return restorer logic
    return () => {
      if (hadAbsolute) {
        element.style.position = origStylePosition;
        element.style.left = origStyleLeft;
        element.style.top = origStyleTop;
      }

      window.getComputedStyle = originalGetComputedStyle;

      for (const item of affectedStyles) {
        item.el.style.boxShadow = item.shadow;
        item.el.style.border = item.border;
        item.el.style.outline = item.outline;
      }
    };
  }

  /**
   * Generates a PDF and triggers standard browser client download
   */
  static async generate(element: HTMLElement, options: any): Promise<void> {
    // @ts-ignore
    const html2pdf = (await import('html2pdf.js')).default;
    const restore = await this.prepareAndReady(element);
    try {
      await html2pdf().from(element).set(options).save();
    } finally {
      restore();
    }
  }

  /**
   * Generates a PDF as a Blob
   */
  static async generateBlob(element: HTMLElement, options: any): Promise<Blob> {
    // @ts-ignore
    const html2pdf = (await import('html2pdf.js')).default;
    const restore = await this.prepareAndReady(element);
    try {
      const blob = await html2pdf().from(element).set(options).output('blob');
      return blob;
    } finally {
      restore();
    }
  }
}

export async function safeGeneratePDF(
  element: HTMLElement,
  options: any
): Promise<void> {
  await PDFGenerator.generate(element, options);
}

export async function safeGeneratePDFBlob(
  element: HTMLElement,
  options: any
): Promise<Blob> {
  return await PDFGenerator.generateBlob(element, options);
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
    
    // Consistent micro-delay giving viewport and garbage collector breathers
    await new Promise(resolve => setTimeout(resolve, 200));
    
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

