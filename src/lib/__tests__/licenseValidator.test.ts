import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { validateLicenseKey, isValidLicenseKey } from '../licenseValidator';

describe('licenseValidator', () => {
	describe('validateLicenseKey', () => {
		beforeEach(() => {
			vi.useFakeTimers();
			// Test date: June 15, 2025 at noon (avoids timezone issues)
			vi.setSystemTime(new Date(2025, 5, 15, 12, 0, 0));
		});

		afterEach(() => {
			vi.useRealTimers();
		});

		/**
		 * Key format: XXXX-XXXX-XXXX-XXXX
		 * Section 1: [day tens][2][Y][random]
		 * Section 2: [day ones][0][L][random]
		 * Section 3: [year offset][2][L][random]
		 * Section 4: [month][5][A][random]
		 *
		 * Example: 2Y5A-7L0B-1L2C-8A5D
		 *   Day: 27, Year: 2026 (offset 1), Month: 8 (August)
		 *   Expires: Aug 27, 2026
		 */

		describe('format validation', () => {
			it('should reject empty string', () => {
				const result = validateLicenseKey('');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('License key is required');
			});

			it('should reject invalid format (wrong pattern)', () => {
				const result = validateLicenseKey('INVALID');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key format');
			});

			it('should reject key with too few characters', () => {
				const result = validateLicenseKey('2Y5-0L7-2L9-5A3');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key format');
			});

			it('should reject key with too many characters', () => {
				const result = validateLicenseKey('2Y5AA-0L7BB-2L9CC-5A3DD');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key format');
			});

			it('should reject key with special characters', () => {
				const result = validateLicenseKey('2Y5@-0L7B-2L9C-5A3D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key format');
			});

			it('should reject key without dashes', () => {
				const result = validateLicenseKey('2Y5A0L7B2L9C5A3D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key format');
			});

			it('should accept valid format', () => {
				// Day 27, Year 2027 (offset 2), Month 8 (August)
				const result = validateLicenseKey('2Y5A-7L0B-2L9C-8A5D');
				expect(result.valid).toBe(true);
			});

			it('should be case-insensitive (lowercase)', () => {
				const result = validateLicenseKey('2y5a-7l0b-2l9c-8a5d');
				expect(result.valid).toBe(true);
			});

			it('should be case-insensitive (mixed case)', () => {
				const result = validateLicenseKey('2y5A-7L0b-2L9c-8a5D');
				expect(result.valid).toBe(true);
			});
		});

		describe('hidden pair validation - section 1', () => {
			it('should reject if section 1 missing "2"', () => {
				// Section 1 missing '2'
				const result = validateLicenseKey('1Y5A-7L0B-2L9C-8A5D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});

			it('should reject if section 1 missing "Y"', () => {
				// Section 1 missing 'Y'
				const result = validateLicenseKey('2Z5A-7L0B-2L9C-8A5D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});

			it('should accept section 1 with both "2" and "Y"', () => {
				// Day 27, valid key (first char must be day tens = 2)
				const result = validateLicenseKey('2YA5-7L0B-2L9C-8A5D');
				expect(result.valid).toBe(true);
			});
		});

		describe('hidden pair validation - section 2', () => {
			it('should reject if section 2 missing "0"', () => {
				// Section 2 missing '0'
				const result = validateLicenseKey('2Y5A-7L1B-2L9C-8A5D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});

			it('should reject if section 2 missing "L"', () => {
				// Section 2 missing 'L'
				const result = validateLicenseKey('2Y5A-70MB-2L9C-8A5D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});

			it('should accept section 2 with both "0" and "L"', () => {
				// Day 27, valid key (first char must be day ones = 7)
				const result = validateLicenseKey('2Y5A-7L0B-2L9C-8A5D');
				expect(result.valid).toBe(true);
			});
		});

		describe('hidden pair validation - section 3', () => {
			it('should reject if section 3 missing "2"', () => {
				// Section 3 missing '2'
				const result = validateLicenseKey('2Y5A-7L0B-1L9C-8A5D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});

			it('should reject if section 3 missing "L"', () => {
				// Section 3 missing 'L'
				const result = validateLicenseKey('2Y5A-7L0B-2M9C-8A5D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});

			it('should accept section 3 with both "2" and "L"', () => {
				// Day 27, valid key
				const result = validateLicenseKey('2Y5A-7L0B-L29C-8A5D');
				expect(result.valid).toBe(true);
			});
		});

		describe('hidden pair validation - section 4', () => {
			it('should reject if section 4 missing "5"', () => {
				// Section 4 missing '5'
				const result = validateLicenseKey('2Y5A-7L0B-2L9C-8A6D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});

			it('should reject if section 4 missing "A"', () => {
				// Section 4 missing 'A'
				const result = validateLicenseKey('2Y5A-7L0B-2L9C-85BD');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});

			it('should accept section 4 with both "5" and "A"', () => {
				// Day 27, valid key
				const result = validateLicenseKey('2Y5A-7L0B-2L9C-A85D');
				expect(result.valid).toBe(true);
			});
		});

		describe('day validation', () => {
			it('should accept valid day 1', () => {
				// Day 01, Aug 2027
				const result = validateLicenseKey('0Y2A-1L0B-2L9C-8A5D');
				expect(result.valid).toBe(true);
				expect(result.expiryDay).toBe(1);
			});

			it('should accept valid day 15', () => {
				// Day 15, Aug 2027
				const result = validateLicenseKey('1Y2A-5L0B-2L9C-8A5D');
				expect(result.valid).toBe(true);
				expect(result.expiryDay).toBe(15);
			});

			it('should accept valid day 31', () => {
				// Day 31, Aug 2027
				const result = validateLicenseKey('3Y2A-1L0B-2L9C-8A5D');
				expect(result.valid).toBe(true);
				expect(result.expiryDay).toBe(31);
			});

			it('should reject day 0 (invalid)', () => {
				// Day 00 (invalid)
				const result = validateLicenseKey('0Y2A-0L9B-2L9C-8A5D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});

			it('should reject day 32 (out of range)', () => {
				// Day 32 (invalid)
				const result = validateLicenseKey('3Y2A-2L0B-2L9C-8A5D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});

			it('should reject non-numeric day tens', () => {
				// First char of section 1 must be numeric
				const result = validateLicenseKey('AY2B-5L0C-2L9D-8A5E');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});

			it('should reject non-numeric day ones', () => {
				// First char of section 2 must be numeric
				const result = validateLicenseKey('1Y2A-XL0B-2L9C-8A5D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});
		});

		describe('expiration validation - day granularity', () => {
			// Current test date: June 15, 2025

			it('should accept key expiring today (end of day)', () => {
				// Expires June 15, 2025 (today)
				const result = validateLicenseKey('1Y2A-5L0B-0L2C-6A5D');
				expect(result.valid).toBe(true);
				expect(result.expiryYear).toBe(2025);
				expect(result.expiryMonth).toBe(6);
				expect(result.expiryDay).toBe(15);
			});

			it('should accept key expiring tomorrow', () => {
				// Expires June 16, 2025
				const result = validateLicenseKey('1Y2A-6L0B-0L2C-6A5D');
				expect(result.valid).toBe(true);
				expect(result.expiryYear).toBe(2025);
				expect(result.expiryMonth).toBe(6);
				expect(result.expiryDay).toBe(16);
			});

			it('should reject key that expired yesterday', () => {
				// Expired June 14, 2025
				const result = validateLicenseKey('1Y2A-4L0B-0L2C-6A5D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('License key has expired');
			});

			it('should accept key expiring later this month', () => {
				// Expires June 30, 2025
				const result = validateLicenseKey('3Y2A-0L9B-0L2C-6A5D');
				expect(result.valid).toBe(true);
				expect(result.expiryDay).toBe(30);
			});

			it('should reject key expired earlier this month', () => {
				// Expired June 1, 2025
				const result = validateLicenseKey('0Y2A-1L0B-0L2C-6A5D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('License key has expired');
			});

			it('should accept key expiring next month', () => {
				// Expires July 15, 2025
				const result = validateLicenseKey('1Y2A-5L0B-0L2C-7A5D');
				expect(result.valid).toBe(true);
				expect(result.expiryMonth).toBe(7);
				expect(result.expiryDay).toBe(15);
			});

			it('should reject key expired last month', () => {
				// Expired May 15, 2025
				const result = validateLicenseKey('1Y2A-5L0B-0L2C-5A9D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('License key has expired');
			});

			it('should accept key expiring far in future', () => {
				// Expires Dec 31, 2027
				const result = validateLicenseKey('3Y2A-1L0B-2L9C-CA5D');
				expect(result.valid).toBe(true);
				expect(result.expiryYear).toBe(2027);
				expect(result.expiryMonth).toBe(12);
				expect(result.expiryDay).toBe(31);
			});
		});

		describe('expiration validation - letter months', () => {
			it('should accept month A (October = 10)', () => {
				// Day 27, Oct 2027
				const result = validateLicenseKey('2Y5A-7L0B-2L9C-A5BD');
				expect(result.valid).toBe(true);
				expect(result.expiryYear).toBe(2027);
				expect(result.expiryMonth).toBe(10);
				expect(result.expiryDay).toBe(27);
			});

			it('should accept month B (November = 11)', () => {
				// Day 27, Nov 2027
				const result = validateLicenseKey('2Y5A-7L0B-2L9C-B5AD');
				expect(result.valid).toBe(true);
				expect(result.expiryMonth).toBe(11);
				expect(result.expiryDay).toBe(27);
			});

			it('should accept month C (December = 12)', () => {
				// Day 27, Dec 2027
				const result = validateLicenseKey('2Y5A-7L0B-2L9C-C5A3');
				expect(result.valid).toBe(true);
				expect(result.expiryMonth).toBe(12);
				expect(result.expiryDay).toBe(27);
			});

			it('should reject month D (13, invalid)', () => {
				// Month 13 (invalid)
				const result = validateLicenseKey('2Y5A-7L0B-2L9C-D5AB');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});

			it('should reject month 0 (invalid)', () => {
				// Month 0 (invalid)
				const result = validateLicenseKey('2Y5A-7L0B-2L2C-05AB');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});
		});

		describe('expiration validation - year offset', () => {
			it('should handle year offset 0 (2025)', () => {
				// Day 20, July 2025
				const result = validateLicenseKey('2Y5A-0L7B-0L2C-7A5D');
				expect(result.valid).toBe(true);
				expect(result.expiryYear).toBe(2025);
				expect(result.expiryMonth).toBe(7);
				expect(result.expiryDay).toBe(20);
			});

			it('should handle year offset 1 (2026)', () => {
				// Day 20, Aug 2026
				const result = validateLicenseKey('2Y5A-0L7B-1L2C-8A5D');
				expect(result.valid).toBe(true);
				expect(result.expiryYear).toBe(2026);
				expect(result.expiryDay).toBe(20);
			});

			it('should handle year offset 9 (2034)', () => {
				// Day 20, Aug 2034
				const result = validateLicenseKey('2Y5A-0L7B-9L2C-8A5D');
				expect(result.valid).toBe(true);
				expect(result.expiryYear).toBe(2034);
			});

			it('should handle year offset A (2035)', () => {
				// Day 20, Aug 2035
				const result = validateLicenseKey('2Y5A-0L7B-AL2C-8A5D');
				expect(result.valid).toBe(true);
				expect(result.expiryYear).toBe(2035);
			});

			it('should handle year offset Z (2060)', () => {
				// Day 20, Aug 2060
				const result = validateLicenseKey('2Y5A-0L7B-ZL2C-8A5D');
				expect(result.valid).toBe(true);
				expect(result.expiryYear).toBe(2060);
			});
		});

		describe('expiration validation - past years', () => {
			it('should reject key expired in previous year', () => {
				vi.setSystemTime(new Date('2026-01-15'));
				// Expired Dec 20, 2025
				const result = validateLicenseKey('2Y5A-0L7B-0L2C-CA5D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('License key has expired');
			});

			it('should reject key expired years ago', () => {
				vi.setSystemTime(new Date('2030-01-01'));
				// Expired Jan 20, 2025
				const result = validateLicenseKey('2Y5A-0L7B-0L2C-1A5D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('License key has expired');
			});
		});

		describe('edge cases', () => {
			it('should handle characters at different positions in sections', () => {
				// Different orderings of required chars (shuffled positions 2-4)
				// Day 09, month 7, year 2026
				const result1 = validateLicenseKey('0Y2A-9L0B-1L2C-7A56');
				// Day 09, month 7, year 2026
				const result2 = validateLicenseKey('0AY2-9B0L-1C2L-765A');
				// Day 09, month 12, year 2026
				const result3 = validateLicenseKey('0AY2-9B0L-1C2L-C5A6');
				expect(result1.valid).toBe(true);
				expect(result2.valid).toBe(true);
				expect(result3.valid).toBe(true);
			});

			it('should reject month 0 (invalid)', () => {
				// Day 21, month 0 (invalid)
				const result = validateLicenseKey('2Y11-1L00-2L11-05AB');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});

			it('should preserve all validation result properties', () => {
				// Day 30, Dec 2028
				const result = validateLicenseKey('3Y02-0L9B-32LC-C5A9');
				expect(result).toMatchObject({
					valid: true,
					expiryYear: 2028,
					expiryMonth: 12,
					expiryDay: 30,
				});
			});
		});
	});

	describe('isValidLicenseKey', () => {
		beforeEach(() => {
			vi.useFakeTimers();
			// Test date: June 15, 2025 at noon (avoids timezone issues)
			vi.setSystemTime(new Date(2025, 5, 15, 12, 0, 0));
		});

		afterEach(() => {
			vi.useRealTimers();
		});

		it('should return true for valid unexpired key', () => {
			// Day 27, Aug 2027
			expect(isValidLicenseKey('2Y5A-7L0B-2L9C-8A5D')).toBe(true);
		});

		it('should return false for invalid format', () => {
			expect(isValidLicenseKey('INVALID')).toBe(false);
		});

		it('should return false for expired key', () => {
			// Expired Jan 20, 2025
			expect(isValidLicenseKey('2Y5A-0L7B-0L2C-1A5D')).toBe(false);
		});

		it('should return false for empty string', () => {
			expect(isValidLicenseKey('')).toBe(false);
		});

		it('should return false for missing hidden pairs', () => {
			expect(isValidLicenseKey('1Y5A-7L0B-2L9C-8A5D')).toBe(false);
		});

		it('should be case-insensitive', () => {
			expect(isValidLicenseKey('2y5a-7l0b-2l9c-8a5d')).toBe(true);
		});

		it('should return false for invalid day', () => {
			// Day 32 (invalid)
			expect(isValidLicenseKey('3Y2A-2L0B-2L9C-8A5D')).toBe(false);
		});

		it('should return true for key expiring today', () => {
			// Expires June 15, 2025 (today)
			expect(isValidLicenseKey('1Y2A-5L0B-0L2C-6A5D')).toBe(true);
		});

		it('should return false for key expired yesterday', () => {
			// Expired June 14, 2025
			expect(isValidLicenseKey('1Y2A-4L0B-0L2C-6A5D')).toBe(false);
		});
	});
});
