import { describe, it, expect } from 'vitest';
import { formatIndonesianDate, calculateSubjectFinal } from './utils';

describe('utils', () => {
  describe('formatIndonesianDate', () => {
    it('should return "-" if date string is empty or undefined', () => {
      expect(formatIndonesianDate(undefined)).toBe('-');
      expect(formatIndonesianDate('')).toBe('-');
    });

    it('should parse YYYY-MM-DD format correctly', () => {
      expect(formatIndonesianDate('2023-01-15')).toBe('15 Januari 2023');
      expect(formatIndonesianDate('2024-12-05')).toBe('5 Desember 2024');
      expect(formatIndonesianDate('2024-08-17')).toBe('17 Agustus 2024');
    });

    it('should parse YYYY/MM/DD format correctly', () => {
      expect(formatIndonesianDate('2023/02/10')).toBe('10 Februari 2023');
      expect(formatIndonesianDate('2024/11/01')).toBe('1 November 2024');
    });

    it('should parse DD/MM/YYYY format correctly', () => {
      expect(formatIndonesianDate('15/03/2023')).toBe('15 Maret 2023');
      expect(formatIndonesianDate('05/10/2024')).toBe('5 Oktober 2024');
    });

    it('should parse DD-MM-YYYY format correctly', () => {
      expect(formatIndonesianDate('20-04-2023')).toBe('20 April 2023');
      expect(formatIndonesianDate('01-09-2024')).toBe('1 September 2024');
    });

    it('should return the original string if format is unsupported', () => {
      expect(formatIndonesianDate('2023.01.15')).toBe('2023.01.15');
      expect(formatIndonesianDate('invalid-date')).toBe('invalid-date');
    });
  });

  describe('calculateSubjectFinal', () => {
    it('should return 0 if subject or subject.rapor is missing', () => {
      expect(calculateSubjectFinal(undefined)).toBe(0);
      expect(calculateSubjectFinal({} as any)).toBe(0);
    });

    it('should return the number directly if subject is a number', () => {
      expect(calculateSubjectFinal(85.5)).toBe(85.5);
    });

    it('should calculate correctly for 7-12 scheme', () => {
      const subject = {
        rapor: { s7: 80, s8: 82, s9: 85, s10: 88, s11: 90, s12: 92 },
        us: 95
      };
      // Avg: (80+82+85+88+90+92)/6 = 517/6 = 86.1666...
      // wRapor: 0.7, wUs: 0.3
      // Final: (86.1666... * 0.7) + (95 * 0.3) = 60.3166... + 28.5 = 88.8166...
      const expectedAvg = (80 + 82 + 85 + 88 + 90 + 92) / 6;
      const expectedFinal = (expectedAvg * 0.7) + (95 * 0.3);
      expect(calculateSubjectFinal(subject, undefined, '7-12')).toBeCloseTo(expectedFinal, 4);
    });

    it('should calculate correctly for 7-11 scheme', () => {
      const subject = {
        rapor: { s7: 80, s8: 82, s9: 85, s10: 88, s11: 90, s12: 92 },
        us: 95
      };
      // Avg: (80+82+85+88+90)/5 = 425/5 = 85
      // wRapor: 0.7, wUs: 0.3
      // Final: (85 * 0.7) + (95 * 0.3) = 59.5 + 28.5 = 88
      const expectedAvg = (80 + 82 + 85 + 88 + 90) / 5;
      const expectedFinal = (expectedAvg * 0.7) + (95 * 0.3);
      expect(calculateSubjectFinal(subject, undefined, '7-11')).toBeCloseTo(expectedFinal, 4);
    });

    it('should calculate correctly for 9-12 scheme (default)', () => {
      const subject = {
        rapor: { s7: 80, s8: 82, s9: 85, s10: 88, s11: 90, s12: 92 },
        us: 95
      };
      // Avg: (85+88+90+92)/4 = 355/4 = 88.75
      // wRapor: 0.7, wUs: 0.3
      // Final: (88.75 * 0.7) + (95 * 0.3) = 62.125 + 28.5 = 90.625
      const expectedAvg = (85 + 88 + 90 + 92) / 4;
      const expectedFinal = (expectedAvg * 0.7) + (95 * 0.3);
      expect(calculateSubjectFinal(subject)).toBeCloseTo(expectedFinal, 4);
      expect(calculateSubjectFinal(subject, undefined, '9-12')).toBeCloseTo(expectedFinal, 4);
    });

    it('should calculate correctly with custom weightings', () => {
      const subject = {
        rapor: { s9: 85, s10: 88, s11: 90, s12: 92 },
        us: 95
      };
      // Avg: (85+88+90+92)/4 = 355/4 = 88.75
      // wRapor: 0.6, wUs: 0.4
      // Final: (88.75 * 0.6) + (95 * 0.4) = 53.25 + 38 = 91.25
      const expectedAvg = (85 + 88 + 90 + 92) / 4;
      const expectedFinal = (expectedAvg * 0.6) + (95 * 0.4);
      const weighting = { rapor: 60, us: 40 };
      expect(calculateSubjectFinal(subject, weighting)).toBeCloseTo(expectedFinal, 4);
    });

    it('should handle missing values correctly (defaulting to 0)', () => {
       const subject = {
        rapor: { s9: 85, s10: 88 }, // Missing s11, s12
        us: undefined
      };
      // Avg: (85+88+0+0)/4 = 173/4 = 43.25
      // wRapor: 0.7, wUs: 0.3
      // Final: (43.25 * 0.7) + (0 * 0.3) = 30.275
      const expectedAvg = (85 + 88) / 4;
      const expectedFinal = (expectedAvg * 0.7) + 0;
      expect(calculateSubjectFinal(subject as any)).toBeCloseTo(expectedFinal, 4);
    });
  });
});
