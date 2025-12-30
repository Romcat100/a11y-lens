/**
 * License Key Validation
 *
 * Validates A11y Lens Pro license keys with the following format:
 * XXXX-XXXX-XXXX-XXXX
 *
 * Validation rules:
 * - Section 1: First char = day tens digit (0-3), must contain both '2' and 'Y'
 * - Section 2: First char = day ones digit (0-9), must contain both '0' and 'L'
 * - Section 3: First char = year (offset from 2025), must contain both '2' and 'L'
 * - Section 4: First char = month (1-9, A=10, B=11, C=12), must contain both '5' and 'A'
 *
 * This encodes "2025" and "YLLA" across the sections, plus expiration date (year/month/day).
 */

export interface LicenseValidationResult {
	valid: boolean;
	error?: string;
	expiryYear?: number;
	expiryMonth?: number;
	expiryDay?: number;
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
	const dayTensChar = sections[0]![0]!;
	const dayOnesChar = sections[1]![0]!;
	const yearChar = sections[2]![0]!;
	const monthChar = sections[3]![0]!;

	// Decode day (0-31)
	const dayTens = parseInt(dayTensChar, 10);
	const dayOnes = parseInt(dayOnesChar, 10);
	if (isNaN(dayTens) || isNaN(dayOnes)) {
		return { valid: false, error: 'Invalid license key' };
	}
	const expiryDay = dayTens * 10 + dayOnes;

	if (expiryDay < 1 || expiryDay > 31) {
		return { valid: false, error: 'Invalid license key' };
	}

	// Decode year (2025-2060)
	const yearOffset = yearChar >= '0' && yearChar <= '9'
		? parseInt(yearChar, 10)
		: yearChar.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
	const expiryYear = 2025 + yearOffset;

	// Decode month (1-12)
	const expiryMonth = monthChar >= '1' && monthChar <= '9'
		? parseInt(monthChar, 10)
		: monthChar.charCodeAt(0) - 'A'.charCodeAt(0) + 10;

	if (expiryMonth < 1 || expiryMonth > 12) {
		return { valid: false, error: 'Invalid license key' };
	}

	// Check if expired (key expires at the end of the expiry day)
	const expiryDate = new Date(expiryYear, expiryMonth - 1, expiryDay + 1);
	expiryDate.setHours(0, 0, 0, 0); // Start of the day after expiry

	const today = new Date();
	today.setHours(0, 0, 0, 0); // Start of today

	if (today >= expiryDate) {
		return { valid: false, error: 'License key has expired' };
	}

	return { valid: true, expiryYear, expiryMonth, expiryDay };
}

/**
 * Simple boolean check if a license key is valid
 * @param key - The license key to validate
 * @returns true if valid and not expired
 */
export function isValidLicenseKey(key: string): boolean {
	return validateLicenseKey(key).valid;
}

/**
 * Check if a license key is in the legacy format (XXXX-XXXX-XXXX-XXXX)
 * vs the new Lemon Squeezy UUID format (xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx)
 *
 * Legacy keys: 4 groups of 4 alphanumeric characters
 * New keys: UUID format (8-4-4-4-12 hex characters)
 *
 * @param key - The license key to check
 * @returns true if the key is in the legacy format
 */
export function isLegacyKey(key: string): boolean {
	if (!key) return false;

	// Legacy format: XXXX-XXXX-XXXX-XXXX (4 groups of 4)
	const legacyPattern = /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/i;

	// UUID format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx (8-4-4-4-12)
	const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

	// If it matches UUID, it's NOT legacy
	if (uuidPattern.test(key)) {
		return false;
	}

	// If it matches legacy format, it IS legacy
	return legacyPattern.test(key);
}
