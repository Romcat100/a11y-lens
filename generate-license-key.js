#!/usr/bin/env node

/**
 * License Key Generator for A11y Lens
 *
 * ⚠️  TESTING ONLY - NOT FOR PRODUCTION USE
 *
 * This script is included in the repository for development and testing purposes only.
 * In production, license keys should be generated server-side with proper validation,
 * revocation capabilities, and secure key management.
 *
 * TODO: Move to private server infrastructure before commercial release.
 *
 * Format: XXXX-XXXX-XXXX-XXXX
 *
 * Hidden validation:
 * - Section 1: First char = day tens digit (0-3), must contain both '2' and 'Y'
 * - Section 2: First char = day ones digit (0-9), must contain both '0' and 'L'
 * - Section 3: First char = year (offset from 2025), must contain both '2' and 'L'
 * - Section 4: First char = month (1-9, A=10, B=11, C=12), must contain both '5' and 'A'
 *
 * This encodes "2025" and "YLLA" across the sections, plus expiration date (year/month/day).
 */

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

/**
 * Generate a random character from the allowed set
 */
function randomChar() {
	return CHARS[Math.floor(Math.random() * CHARS.length)];
}

/**
 * Shuffle an array in place
 */
function shuffle(array) {
	for (let i = array.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[array[i], array[j]] = [array[j], array[i]];
	}
	return array;
}

/**
 * Generate a 4-character section that must contain both required characters
 */
function generateSection(char1, char2) {
	// Start with the two required characters
	const section = [char1, char2];

	// Fill remaining 2 positions with random characters
	section.push(randomChar());
	section.push(randomChar());

	// Shuffle to randomize positions of required characters
	shuffle(section);

	return section.join('');
}

/**
 * Encode year as single character
 * @param {number} year - Full year (e.g., 2026)
 * @returns {string} - Single character (0-9, A-Z)
 */
function encodeYear(year) {
	const offset = year - 2025;
	if (offset < 0 || offset > 35) {
		throw new Error(`Year ${year} out of range (2025-2060)`);
	}
	return offset < 10 ? offset.toString() : String.fromCharCode('A'.charCodeAt(0) + offset - 10);
}

/**
 * Encode month as single character
 * @param {number} month - Month (1-12)
 * @returns {string} - Single character (1-9, A=10, B=11, C=12)
 */
function encodeMonth(month) {
	if (month < 1 || month > 12) {
		throw new Error(`Month ${month} out of range (1-12)`);
	}
	return month <= 9 ? month.toString() : String.fromCharCode('A'.charCodeAt(0) + month - 10);
}

/**
 * Generate a complete valid license key
 * @param {number} expiryYear - Full year (e.g., 2026)
 * @param {number} expiryMonth - Month (1-12)
 * @param {number} expiryDay - Day (1-31)
 */
function generateLicenseKey(expiryYear, expiryMonth, expiryDay) {
	if (expiryDay < 1 || expiryDay > 31) {
		throw new Error(`Day ${expiryDay} out of range (1-31)`);
	}

	// Encode day as two digits
	const dayTens = Math.floor(expiryDay / 10).toString();
	const dayOnes = (expiryDay % 10).toString();

	// Section 1: Day tens at position 0, then 2, Y, and random (last 3 shuffled)
	const section1Rest = ['2', 'Y', randomChar()];
	shuffle(section1Rest);
	const section1 = dayTens + section1Rest.join('');

	// Section 2: Day ones at position 0, then 0, L, and random (last 3 shuffled)
	const section2Rest = ['0', 'L', randomChar()];
	shuffle(section2Rest);
	const section2 = dayOnes + section2Rest.join('');

	// Section 3: Year at position 0, then 2, L, and random (last 3 shuffled)
	const yearChar = encodeYear(expiryYear);
	const section3Rest = ['2', 'L', randomChar()];
	shuffle(section3Rest);
	const section3 = yearChar + section3Rest.join('');

	// Section 4: Month at position 0, then 5, A, and random (last 3 shuffled)
	const monthChar = encodeMonth(expiryMonth);
	const section4Rest = ['5', 'A', randomChar()];
	shuffle(section4Rest);
	const section4 = monthChar + section4Rest.join('');

	return `${section1}-${section2}-${section3}-${section4}`;
}

/**
 * Validate a license key (for testing)
 */
function validateLicenseKey(key) {
	const pattern = /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
	if (!pattern.test(key)) return false;

	const sections = key.split('-');
	if (sections.length !== 4) return false;

	// Section 1: must contain both '2' and 'Y'
	if (!sections[0].includes('2') || !sections[0].includes('Y')) return false;

	// Section 2: must contain both '0' and 'L'
	if (!sections[1].includes('0') || !sections[1].includes('L')) return false;

	// Section 3: must contain both '2' and 'L'
	if (!sections[2].includes('2') || !sections[2].includes('L')) return false;

	// Section 4: must contain both '5' and 'A'
	if (!sections[3].includes('5') || !sections[3].includes('A')) return false;

	// Decode expiration
	const dayTensChar = sections[0][0];
	const dayOnesChar = sections[1][0];
	const yearChar = sections[2][0];
	const monthChar = sections[3][0];

	// Decode day
	const dayTens = parseInt(dayTensChar, 10);
	const dayOnes = parseInt(dayOnesChar, 10);
	if (isNaN(dayTens) || isNaN(dayOnes)) return false;
	const expiryDay = dayTens * 10 + dayOnes;
	if (expiryDay < 1 || expiryDay > 31) return false;

	// Decode year
	const yearOffset = yearChar >= '0' && yearChar <= '9'
		? parseInt(yearChar, 10)
		: yearChar.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
	const expiryYear = 2025 + yearOffset;

	// Decode month
	const expiryMonth = monthChar >= '1' && monthChar <= '9'
		? parseInt(monthChar, 10)
		: monthChar.charCodeAt(0) - 'A'.charCodeAt(0) + 10;

	if (expiryMonth < 1 || expiryMonth > 12) return false;

	// Check if expired (key expires at the end of the expiry day)
	const expiryDate = new Date(expiryYear, expiryMonth - 1, expiryDay + 1);
	expiryDate.setHours(0, 0, 0, 0);

	const today = new Date();
	today.setHours(0, 0, 0, 0);

	if (today >= expiryDate) return false;

	return true;
}

/**
 * Decode expiration date from key (for display)
 */
function decodeExpiration(key) {
	const sections = key.split('-');
	const dayTensChar = sections[0][0];
	const dayOnesChar = sections[1][0];
	const yearChar = sections[2][0];
	const monthChar = sections[3][0];

	// Decode day
	const dayTens = parseInt(dayTensChar, 10);
	const dayOnes = parseInt(dayOnesChar, 10);
	const day = dayTens * 10 + dayOnes;

	// Decode year
	const yearOffset = yearChar >= '0' && yearChar <= '9'
		? parseInt(yearChar, 10)
		: yearChar.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
	const year = 2025 + yearOffset;

	// Decode month
	const month = monthChar >= '1' && monthChar <= '9'
		? parseInt(monthChar, 10)
		: monthChar.charCodeAt(0) - 'A'.charCodeAt(0) + 10;

	return { year, month, day };
}

// CLI interface
const args = process.argv.slice(2);

if (args.length < 3) {
	console.error('Usage: node generate-license-key.js <year> <month> <day> [count]');
	console.error('  year:  Expiry year (2025-2060)');
	console.error('  month: Expiry month (1-12)');
	console.error('  day:   Expiry day (1-31)');
	console.error('  count: Number of keys to generate (default: 1)');
	console.error('');
	console.error('Examples:');
	console.error('  node generate-license-key.js 2026 1 27      # Expires Jan 27, 2026');
	console.error('  node generate-license-key.js 2026 1 27 10   # Generate 10 keys');
	console.error('');
	console.error('Note: Keys expire at the end of the specified day (11:59:59 PM)');
	process.exit(1);
}

const expiryYear = parseInt(args[0], 10);
const expiryMonth = parseInt(args[1], 10);
const expiryDay = parseInt(args[2], 10);
const count = args[3] ? parseInt(args[3], 10) : 1;

if (isNaN(expiryYear) || expiryYear < 2025 || expiryYear > 2060) {
	console.error(`Error: Year must be between 2025 and 2060 (got ${args[0]})`);
	process.exit(1);
}

if (isNaN(expiryMonth) || expiryMonth < 1 || expiryMonth > 12) {
	console.error(`Error: Month must be between 1 and 12 (got ${args[1]})`);
	process.exit(1);
}

if (isNaN(expiryDay) || expiryDay < 1 || expiryDay > 31) {
	console.error(`Error: Day must be between 1 and 31 (got ${args[2]})`);
	process.exit(1);
}

if (isNaN(count) || count < 1) {
	console.error(`Error: Count must be a positive number (got ${args[3]})`);
	process.exit(1);
}

const monthNames = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
console.log(`Generating ${count} key${count > 1 ? 's' : ''} expiring ${monthNames[expiryMonth]} ${expiryDay}, ${expiryYear}...\n`);

for (let i = 0; i < count; i++) {
	const key = generateLicenseKey(expiryYear, expiryMonth, expiryDay);

	// Validate to ensure correctness
	if (!validateLicenseKey(key)) {
		console.error(`ERROR: Generated invalid key: ${key}`);
		process.exit(1);
	}

	const decoded = decodeExpiration(key);
	console.log(`${key}  (expires ${decoded.year}-${String(decoded.month).padStart(2, '0')}-${String(decoded.day).padStart(2, '0')})`);
}

console.log(`\n✓ Generated ${count} valid key${count > 1 ? 's' : ''}`);
