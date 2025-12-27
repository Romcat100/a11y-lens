import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { validateLicenseKey, isValidLicenseKey } from '../licenseValidator';

describe('licenseValidator', () => {
	describe('validateLicenseKey', () => {
		beforeEach(() => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2025-06-15'));
		});

		afterEach(() => {
			vi.useRealTimers();
		});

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
				const result = validateLicenseKey('2Y5A-0L7B-2L9C-5A3D');
				expect(result.valid).toBe(true);
			});

			it('should be case-insensitive (lowercase)', () => {
				const result = validateLicenseKey('2y5a-0l7b-2l9c-5a3d');
				expect(result.valid).toBe(true);
			});

			it('should be case-insensitive (mixed case)', () => {
				const result = validateLicenseKey('2y5A-0L7b-2L9c-5a3D');
				expect(result.valid).toBe(true);
			});
		});

		describe('hidden pair validation - section 1', () => {
			it('should reject if section 1 missing "2"', () => {
				const result = validateLicenseKey('1Y5A-0L7B-2L9C-5A3D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});

			it('should reject if section 1 missing "Y"', () => {
				const result = validateLicenseKey('2Z5A-0L7B-2L9C-5A3D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});

			it('should accept section 1 with both "2" and "Y"', () => {
				const result = validateLicenseKey('Y25A-0L7B-2L9C-5A3D');
				expect(result.valid).toBe(true);
			});
		});

		describe('hidden pair validation - section 2', () => {
			it('should reject if section 2 missing "0"', () => {
				const result = validateLicenseKey('2Y5A-1L7B-2L9C-5A3D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});

			it('should reject if section 2 missing "L"', () => {
				const result = validateLicenseKey('2Y5A-0M7B-2L9C-5A3D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});

			it('should accept section 2 with both "0" and "L"', () => {
				const result = validateLicenseKey('2Y5A-L07B-2L9C-5A3D');
				expect(result.valid).toBe(true);
			});
		});

		describe('hidden pair validation - section 3', () => {
			it('should reject if section 3 missing "2"', () => {
				const result = validateLicenseKey('2Y5A-0L7B-1L9C-5A3D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});

			it('should reject if section 3 missing "L"', () => {
				const result = validateLicenseKey('2Y5A-0L7B-2M9C-5A3D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});

			it('should accept section 3 with both "2" and "L"', () => {
				const result = validateLicenseKey('2Y5A-0L7B-L29C-5A3D');
				expect(result.valid).toBe(true);
			});
		});

		describe('hidden pair validation - section 4', () => {
			it('should reject if section 4 missing "5"', () => {
				const result = validateLicenseKey('2Y5A-0L7B-2L9C-6A3D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});

			it('should reject if section 4 missing "A"', () => {
				const result = validateLicenseKey('2Y5A-0L7B-2L9C-5B3D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});

			it('should accept section 4 with both "5" and "A"', () => {
				const result = validateLicenseKey('2Y5A-0L7B-2L9C-A53D');
				expect(result.valid).toBe(true);
			});
		});

		describe('expiration validation - numeric months', () => {
			it('should accept valid unexpired key (month 5)', () => {
				const result = validateLicenseKey('2Y5A-0L7B-2L9C-5A3D');
				expect(result.valid).toBe(true);
				expect(result.expiryYear).toBe(2027);
				expect(result.expiryMonth).toBe(5);
			});

			it('should accept key expiring in current month', () => {
				const result = validateLicenseKey('2Y5A-0L7B-0L2C-6A5D');
				expect(result.valid).toBe(true);
				expect(result.expiryYear).toBe(2025);
				expect(result.expiryMonth).toBe(6);
			});

			it('should reject expired key (past month)', () => {
				const result = validateLicenseKey('2Y5A-0L7B-0L2C-1A5D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('License key has expired');
			});

			it('should accept key expiring in future month (same year)', () => {
				const result = validateLicenseKey('2Y5A-0L7B-0L2C-9A5D');
				expect(result.valid).toBe(true);
				expect(result.expiryMonth).toBe(9);
			});
		});

		describe('expiration validation - letter months', () => {
			it('should accept month A (October = 10)', () => {
				const result = validateLicenseKey('2Y5A-0L7B-2L9C-A5BD');
				expect(result.valid).toBe(true);
				expect(result.expiryYear).toBe(2027);
				expect(result.expiryMonth).toBe(10);
			});

			it('should accept month B (November = 11)', () => {
				const result = validateLicenseKey('2Y5A-0L7B-2L9C-B5AD');
				expect(result.valid).toBe(true);
				expect(result.expiryMonth).toBe(11);
			});

			it('should accept month C (December = 12)', () => {
				const result = validateLicenseKey('2Y5A-0L7B-2L9C-C5A3');
				expect(result.valid).toBe(true);
				expect(result.expiryMonth).toBe(12);
			});

			it('should reject month D (13, invalid)', () => {
				const result = validateLicenseKey('2Y5A-0L7B-2L9C-D5AB');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});

			it('should reject month 0 (invalid)', () => {
				const result = validateLicenseKey('2Y5A-0L7B-2L2C-05AB');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('Invalid license key');
			});
		});

		describe('expiration validation - year offset', () => {
			it('should handle year offset 0 (2025)', () => {
				const result = validateLicenseKey('2Y5A-0L7B-0L2C-7A5D');
				expect(result.valid).toBe(true);
				expect(result.expiryYear).toBe(2025);
				expect(result.expiryMonth).toBe(7);
			});

			it('should handle year offset 1 (2026)', () => {
				const result = validateLicenseKey('2Y5A-0L7B-1L2C-5A3D');
				expect(result.valid).toBe(true);
				expect(result.expiryYear).toBe(2026);
			});

			it('should handle year offset 9 (2034)', () => {
				const result = validateLicenseKey('2Y5A-0L7B-9L2C-5A3D');
				expect(result.valid).toBe(true);
				expect(result.expiryYear).toBe(2034);
			});

			it('should handle year offset A (2035)', () => {
				const result = validateLicenseKey('2Y5A-0L7B-AL2C-5A3D');
				expect(result.valid).toBe(true);
				expect(result.expiryYear).toBe(2035);
			});

			it('should handle year offset Z (2060)', () => {
				const result = validateLicenseKey('2Y5A-0L7B-ZL2C-5A3D');
				expect(result.valid).toBe(true);
				expect(result.expiryYear).toBe(2060);
			});
		});

		describe('expiration validation - past years', () => {
			it('should reject key expired in 2024', () => {
				vi.setSystemTime(new Date('2026-01-01'));
				const result = validateLicenseKey('2Y5A-0L7B-0L2C-1A5D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('License key has expired');
			});

			it('should reject key expired years ago', () => {
				vi.setSystemTime(new Date('2030-01-01'));
				const result = validateLicenseKey('2Y5A-0L7B-0L2C-1A5D');
				expect(result.valid).toBe(false);
				expect(result.error).toBe('License key has expired');
			});
		});

		describe('edge cases', () => {
			it('should handle characters at different positions', () => {
				const result1 = validateLicenseKey('Y2A7-L0B9-L2C8-A567');
				const result2 = validateLicenseKey('7AY2-9B0L-8C2L-765A');
				const result3 = validateLicenseKey('7AY2-9B0L-8C2L-C5A6');
				expect(result1.valid).toBe(true);
				expect(result2.valid).toBe(true);
				expect(result3.valid).toBe(true);
			});

			it('should handle minimum valid key (all required chars)', () => {
				const result = validateLicenseKey('2Y11-0L11-2L11-05AB');
				expect(result.valid).toBe(false); // Month 0 is invalid
			});

			it('should preserve both validation result properties', () => {
				const result = validateLicenseKey('2Y5A-0L7B-32LC-C5A9');
				expect(result).toMatchObject({
					valid: true,
					expiryYear: 2028,
					expiryMonth: 12,
				});
			});
		});
	});

	describe('isValidLicenseKey', () => {
		beforeEach(() => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2025-06-15'));
		});

		afterEach(() => {
			vi.useRealTimers();
		});

		it('should return true for valid unexpired key', () => {
			expect(isValidLicenseKey('2Y5A-0L7B-2L9C-5A3D')).toBe(true);
		});

		it('should return false for invalid format', () => {
			expect(isValidLicenseKey('INVALID')).toBe(false);
		});

		it('should return false for expired key', () => {
			expect(isValidLicenseKey('2Y5A-0L7B-0L2C-1A5D')).toBe(false);
		});

		it('should return false for empty string', () => {
			expect(isValidLicenseKey('')).toBe(false);
		});

		it('should return false for missing hidden pairs', () => {
			expect(isValidLicenseKey('1Y5A-0L7B-2L9C-5A3D')).toBe(false);
		});

		it('should be case-insensitive', () => {
			expect(isValidLicenseKey('2y5a-0l7b-2l9c-5a3d')).toBe(true);
		});
	});
});
