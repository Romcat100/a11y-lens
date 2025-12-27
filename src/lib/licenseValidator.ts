/**
 * License Key Validation
 *
 * Validates A11y Lens Pro license keys with the following format:
 * XXXX-XXXX-XXXX-XXXX
 *
 * Validation rules:
 * - Section 1: Must contain both '2' and 'Y'
 * - Section 2: Must contain both '0' and 'L'
 * - Section 3: First char = year (offset from 2025), must contain both '2' and 'L'
 * - Section 4: First char = month (1-9, A=10, B=11, C=12), must contain both '5' and 'A'
 *
 * This encodes "2025" and "YLLA" across the sections, plus expiration date.
 */

export interface LicenseValidationResult {
	valid: boolean;
	error?: string;
	expiryYear?: number;
	expiryMonth?: number;
}

/**
 * Validates a license key format and expiration
 * @param key - The license key to validate (will be uppercased)
 * @returns Validation result with error message if invalid
 */
export function validateLicenseKey(key: string): LicenseValidationResult {
	if (!key) {
		return { valid: false, error: 'License key is required' };
	}

	const upperKey = key.toUpperCase();

	// Validate format: XXXX-XXXX-XXXX-XXXX
	const pattern = /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
	if (!pattern.test(upperKey)) {
		return { valid: false, error: 'Invalid license key format' };
	}

	const sections = upperKey.split('-');
	if (sections.length !== 4) {
		return { valid: false, error: 'Invalid license key format' };
	}

	// Validate hidden pairs
	if (!sections[0]!.includes('2') || !sections[0]!.includes('Y')) {
		return { valid: false, error: 'Invalid license key' };
	}

	if (!sections[1]!.includes('0') || !sections[1]!.includes('L')) {
		return { valid: false, error: 'Invalid license key' };
	}

	if (!sections[2]!.includes('2') || !sections[2]!.includes('L')) {
		return { valid: false, error: 'Invalid license key' };
	}

	if (!sections[3]!.includes('5') || !sections[3]!.includes('A')) {
		return { valid: false, error: 'Invalid license key' };
	}

	// Decode and validate expiration
	const yearChar = sections[2]![0]!;
	const monthChar = sections[3]![0]!;

	const yearOffset = yearChar >= '0' && yearChar <= '9'
		? parseInt(yearChar, 10)
		: yearChar.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
	const expiryYear = 2025 + yearOffset;

	const expiryMonth = monthChar >= '1' && monthChar <= '9'
		? parseInt(monthChar, 10)
		: monthChar.charCodeAt(0) - 'A'.charCodeAt(0) + 10;

	if (expiryMonth < 1 || expiryMonth > 12) {
		return { valid: false, error: 'Invalid license key' };
	}

	// Check if expired
	const now = new Date();
	const currentYear = now.getFullYear();
	const currentMonth = now.getMonth() + 1;

	if (expiryYear < currentYear) {
		return { valid: false, error: 'License key has expired' };
	}

	if (expiryYear === currentYear && expiryMonth < currentMonth) {
		return { valid: false, error: 'License key has expired' };
	}

	return { valid: true, expiryYear, expiryMonth };
}

/**
 * Simple boolean check if a license key is valid
 * @param key - The license key to validate
 * @returns true if valid and not expired
 */
export function isValidLicenseKey(key: string): boolean {
	return validateLicenseKey(key).valid;
}
