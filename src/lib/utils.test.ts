import { describe, it, expect } from 'vitest';
import { formatIndonesianDate } from './utils';

describe('formatIndonesianDate', () => {
  describe('happy paths', () => {
    it('formats YYYY-MM-DD correctly', () => {
      expect(formatIndonesianDate('2023-01-15')).toBe('15 Januari 2023');
      expect(formatIndonesianDate('2024-12-31')).toBe('31 Desember 2024');
    });

    it('formats YYYY/MM/DD correctly', () => {
      expect(formatIndonesianDate('2023/02/20')).toBe('20 Februari 2023');
      expect(formatIndonesianDate('2024/11/05')).toBe('5 November 2024');
    });

    it('formats DD-MM-YYYY correctly', () => {
      expect(formatIndonesianDate('10-03-2023')).toBe('10 Maret 2023');
      expect(formatIndonesianDate('01-10-2024')).toBe('1 Oktober 2024');
    });

    it('formats DD/MM/YYYY correctly', () => {
      expect(formatIndonesianDate('15/04/2023')).toBe('15 April 2023');
      expect(formatIndonesianDate('09/09/2024')).toBe('9 September 2024');
    });
  });

  describe('edge cases', () => {
    it('handles undefined input by returning "-"', () => {
      expect(formatIndonesianDate(undefined)).toBe('-');
    });

    it('handles empty string by returning "-"', () => {
      expect(formatIndonesianDate('')).toBe('-');
    });

    it('handles out of bounds month (e.g. 13) by falling back to month number', () => {
       expect(formatIndonesianDate('2023-13-15')).toBe('15 13 2023');
    });
  });

  describe('error conditions and fallbacks', () => {
    it('returns the original string if format is completely invalid', () => {
      expect(formatIndonesianDate('not-a-date')).toBe('not-a-date');
      expect(formatIndonesianDate('2023-1-15')).toBe('2023-1-15'); // missing leading zero
      expect(formatIndonesianDate('15-1-2023')).toBe('15-1-2023'); // missing leading zero
    });

    it('returns original string for mismatched digits', () => {
      expect(formatIndonesianDate('202-01-15')).toBe('202-01-15');
      expect(formatIndonesianDate('15-01-202')).toBe('15-01-202');
    });

    it('returns original string for leading or trailing spaces without parsing', () => {
      // The current regexes strictly look for ^...$, so trailing/leading spaces will fail the match
      expect(formatIndonesianDate(' 2023-01-15')).toBe(' 2023-01-15');
      expect(formatIndonesianDate('2023-01-15 ')).toBe('2023-01-15 ');
    });
  });
});
