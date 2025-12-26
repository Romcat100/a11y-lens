/**
 * Generate placeholder icons for development.
 * Run with: node scripts/generate-icons.js
 *
 * Creates simple blue circle icons at required sizes.
 * Replace these with proper branded icons before release.
 */

import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const iconsDir = join(__dirname, '..', 'public', 'icons');

// Minimal PNG encoder for simple solid-color icons
function createPNG(size, r, g, b) {
	const width = size;
	const height = size;

	// PNG signature
	const signature = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

	// IHDR chunk
	const ihdr = createChunk('IHDR', [
		...uint32(width),
		...uint32(height),
		8, // bit depth
		2, // color type (RGB)
		0, // compression
		0, // filter
		0, // interlace
	]);

	// IDAT chunk (image data)
	const rawData = [];
	const centerX = width / 2;
	const centerY = height / 2;
	const radius = (width / 2) - 1;

	for (let y = 0; y < height; y++) {
		rawData.push(0); // filter byte
		for (let x = 0; x < width; x++) {
			const dx = x - centerX + 0.5;
			const dy = y - centerY + 0.5;
			const dist = Math.sqrt(dx * dx + dy * dy);

			if (dist <= radius) {
				rawData.push(r, g, b); // Blue circle
			} else {
				rawData.push(255, 255, 255); // White background
			}
		}
	}

	const compressed = deflateSync(new Uint8Array(rawData));
	const idat = createChunk('IDAT', [...compressed]);

	// IEND chunk
	const iend = createChunk('IEND', []);

	return Buffer.from([...signature, ...ihdr, ...idat, ...iend]);
}

function uint32(n) {
	return [(n >> 24) & 0xFF, (n >> 16) & 0xFF, (n >> 8) & 0xFF, n & 0xFF];
}

function createChunk(type, data) {
	const typeBytes = type.split('').map(c => c.charCodeAt(0));
	const length = uint32(data.length);
	const crcData = [...typeBytes, ...data];
	const crc = crc32(crcData);
	return [...length, ...typeBytes, ...data, ...uint32(crc)];
}

function crc32(data) {
	let crc = 0xFFFFFFFF;
	for (const byte of data) {
		crc ^= byte;
		for (let i = 0; i < 8; i++) {
			crc = (crc >>> 1) ^ (crc & 1 ? 0xEDB88320 : 0);
		}
	}
	return (crc ^ 0xFFFFFFFF) >>> 0;
}

// Simple deflate implementation (uncompressed blocks only)
function deflateSync(data) {
	const result = [];
	const maxBlockSize = 65535;

	for (let i = 0; i < data.length; i += maxBlockSize) {
		const isLast = i + maxBlockSize >= data.length;
		const block = data.slice(i, Math.min(i + maxBlockSize, data.length));
		const len = block.length;

		result.push(isLast ? 0x01 : 0x00); // BFINAL + BTYPE
		result.push(len & 0xFF, (len >> 8) & 0xFF); // LEN
		result.push((~len) & 0xFF, ((~len) >> 8) & 0xFF); // NLEN
		result.push(...block);
	}

	// Adler-32 checksum
	let a = 1, b = 0;
	for (const byte of data) {
		a = (a + byte) % 65521;
		b = (b + a) % 65521;
	}
	const adler = ((b << 16) | a) >>> 0;

	return new Uint8Array([
		0x78, 0x01, // zlib header
		...result,
		(adler >> 24) & 0xFF, (adler >> 16) & 0xFF, (adler >> 8) & 0xFF, adler & 0xFF
	]);
}

// Create icons directory if needed
if (!existsSync(iconsDir)) {
	mkdirSync(iconsDir, { recursive: true });
}

// Generate icons at required sizes
// Using a nice blue color: #3B82F6 (59, 130, 246)
const sizes = [16, 32, 48, 128];

for (const size of sizes) {
	const png = createPNG(size, 59, 130, 246);
	writeFileSync(join(iconsDir, `icon-${size}.png`), png);
	console.log(`Created icon-${size}.png`);
}

console.log('Placeholder icons generated successfully!');
