import { describe, it, expect } from 'vitest';
import { formatIndonesianDate } from './utils';

describe('formatIndonesianDate', () => {
  it('should return "-" for empty or undefined input', () => {
    expect(formatIndonesianDate(undefined)).toBe('-');
    expect(formatIndonesianDate('')).toBe('-');
  });

  it('should format YYYY-MM-DD correctly', () => {
    expect(formatIndonesianDate('2023-12-01')).toBe('1 Desember 2023');
    expect(formatIndonesianDate('2024-01-15')).toBe('15 Januari 2024');
  });

  it('should format YYYY/MM/DD correctly', () => {
    expect(formatIndonesianDate('2023/12/01')).toBe('1 Desember 2023');
    expect(formatIndonesianDate('2024/01/15')).toBe('15 Januari 2024');
  });

  it('should format DD-MM-YYYY correctly', () => {
    expect(formatIndonesianDate('01-12-2023')).toBe('1 Desember 2023');
    expect(formatIndonesianDate('15-01-2024')).toBe('15 Januari 2024');
  });

  it('should format DD/MM/YYYY correctly', () => {
    expect(formatIndonesianDate('01/12/2023')).toBe('1 Desember 2023');
    expect(formatIndonesianDate('15/01/2024')).toBe('15 Januari 2024');
  });

  it('should return original string for invalid format', () => {
    expect(formatIndonesianDate('2023.12.01')).toBe('2023.12.01');
    expect(formatIndonesianDate('invalid-date')).toBe('invalid-date');
  });
});
