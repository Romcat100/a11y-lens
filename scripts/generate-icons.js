/**
 * Generate A11y Lens extension icons.
 * Run with: node scripts/generate-icons.js
 *
 * Creates rounded blue square with white magnifying glass and checkmark.
 */

import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const iconsDir = join(__dirname, '..', 'public', 'icons');

// Blue color matching the extension theme
const BLUE = { r: 0, g: 86, b: 138 };
const WHITE = { r: 255, g: 255, b: 255 };

// Minimal PNG encoder with alpha channel
function createPNG(size) {
	const width = size;
	const height = size;

	// PNG signature
	const signature = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

	// IHDR chunk
	const ihdr = createChunk('IHDR', [
		...uint32(width),
		...uint32(height),
		8, // bit depth
		6, // color type (RGBA)
		0, // compression
		0, // filter
		0, // interlace
	]);

	// IDAT chunk (image data)
	const rawData = [];
	const scale = size / 128; // Scale all measurements based on size

	// Design parameters (scaled)
	const padding = 0; // No padding - fill the whole icon
	const cornerRadius = 20 * scale;
	const circleRadius = 35 * scale; // Bigger magnifying glass
	const circleX = width / 2 - 6 * scale;
	const circleY = height / 2 - 6 * scale;
	const handleLength = 26 * scale; // Bigger handle
	const handleWidth = 7 * scale;
	const circleThickness = 4 * scale; // Thinner stroke to match handle
	const checkSize = 48 * scale; // Big checkmark - nearly reaches inner diameter

	// Anti-aliasing: sample multiple points per pixel
	const samples = 3; // 3x3 supersampling
	const sampleStep = 1 / samples;

	for (let y = 0; y < height; y++) {
		rawData.push(0); // filter byte
		for (let x = 0; x < width; x++) {
			let blueWeight = 0;
			let whiteWeight = 0;
			let alphaWeight = 0;

			// Supersample the pixel
			for (let sy = 0; sy < samples; sy++) {
				for (let sx = 0; sx < samples; sx++) {
					const sampleX = x + (sx + 0.5) * sampleStep;
					const sampleY = y + (sy + 0.5) * sampleStep;

					// Rounded square background
					if (isInRoundedSquare(sampleX, sampleY, padding, width - padding, height - padding, cornerRadius)) {
						// Magnifying glass circle (outline)
						const distToCircle = Math.sqrt((sampleX - circleX) ** 2 + (sampleY - circleY) ** 2);

						if (Math.abs(distToCircle - circleRadius) < circleThickness) {
							whiteWeight++;
						}
						// Magnifying glass handle
						else if (isInHandle(sampleX, sampleY, circleX, circleY, circleRadius, handleLength, handleWidth, scale)) {
							whiteWeight++;
						}
						// Checkmark inside the circle
						else if (isInCheckmark(sampleX, sampleY, circleX, circleY, checkSize, scale)) {
							whiteWeight++;
						}
						// Blue background
						else {
							blueWeight++;
						}
					}
					// Transparent outside
					else {
						alphaWeight++;
					}
				}
			}

			const totalSamples = samples * samples;
			const blueRatio = blueWeight / totalSamples;
			const whiteRatio = whiteWeight / totalSamples;
			const alphaRatio = alphaWeight / totalSamples;

			// Blend colors based on sampling
			if (alphaRatio === 1) {
				// Fully transparent
				rawData.push(0, 0, 0, 0);
			} else if (alphaRatio > 0) {
				// Edge pixel - blend with transparency
				const alpha = Math.round((1 - alphaRatio) * 255);
				const r = Math.round((BLUE.r * blueRatio + WHITE.r * whiteRatio) / (1 - alphaRatio));
				const g = Math.round((BLUE.g * blueRatio + WHITE.g * whiteRatio) / (1 - alphaRatio));
				const b = Math.round((BLUE.b * blueRatio + WHITE.b * whiteRatio) / (1 - alphaRatio));
				rawData.push(r, g, b, alpha);
			} else {
				// Opaque pixel - blend blue and white
				const r = Math.round(BLUE.r * blueRatio + WHITE.r * whiteRatio);
				const g = Math.round(BLUE.g * blueRatio + WHITE.g * whiteRatio);
				const b = Math.round(BLUE.b * blueRatio + WHITE.b * whiteRatio);
				rawData.push(r, g, b, 255);
			}
		}
	}

	const compressed = deflateSync(new Uint8Array(rawData));
	const idat = createChunk('IDAT', [...compressed]);

	// IEND chunk
	const iend = createChunk('IEND', []);

	return Buffer.from([...signature, ...ihdr, ...idat, ...iend]);
}

function isInRoundedSquare(x, y, left, right, bottom, radius) {
	const top = left; // Assuming square

	// Check if inside rectangle bounds
	if (x < left || x > right || y < top || y > bottom) return false;

	// Check corners for rounding
	// Top-left
	if (x < left + radius && y < top + radius) {
		return Math.sqrt((x - (left + radius)) ** 2 + (y - (top + radius)) ** 2) <= radius;
	}
	// Top-right
	if (x > right - radius && y < top + radius) {
		return Math.sqrt((x - (right - radius)) ** 2 + (y - (top + radius)) ** 2) <= radius;
	}
	// Bottom-left
	if (x < left + radius && y > bottom - radius) {
		return Math.sqrt((x - (left + radius)) ** 2 + (y - (bottom - radius)) ** 2) <= radius;
	}
	// Bottom-right
	if (x > right - radius && y > bottom - radius) {
		return Math.sqrt((x - (right - radius)) ** 2 + (y - (bottom - radius)) ** 2) <= radius;
	}

	return true;
}

function isInHandle(x, y, circleX, circleY, circleRadius, handleLength, handleWidth, scale) {
	// Handle starts at bottom-right of circle at 45-degree angle
	const angle = Math.PI / 4; // 45 degrees
	const startX = circleX + circleRadius * Math.cos(angle);
	const startY = circleY + circleRadius * Math.sin(angle);
	const endX = startX + handleLength * Math.cos(angle);
	const endY = startY + handleLength * Math.sin(angle);

	// Distance from point to line segment
	const dx = endX - startX;
	const dy = endY - startY;
	const length = Math.sqrt(dx * dx + dy * dy);
	const t = Math.max(0, Math.min(1, ((x - startX) * dx + (y - startY) * dy) / (length * length)));
	const nearestX = startX + t * dx;
	const nearestY = startY + t * dy;
	const dist = Math.sqrt((x - nearestX) ** 2 + (y - nearestY) ** 2);

	return dist < handleWidth / 2;
}

function isInCheckmark(x, y, centerX, centerY, size, scale) {
	// Checkmark is drawn as two thick lines forming a check shape
	// Translate to checkmark coordinate system
	const cx = x - centerX;
	const cy = y - centerY;

	const thickness = 4.5 * scale; // Thicker lines for better visibility

	// Short stroke (bottom-left to middle)
	const x1 = -size * 0.3, y1 = 0;
	const x2 = -size * 0.05, y2 = size * 0.25;

	// Long stroke (middle to top-right)
	const x3 = x2, y3 = y2;
	const x4 = size * 0.35, y4 = -size * 0.3;

	return distToLineSegment(cx, cy, x1, y1, x2, y2) < thickness ||
	       distToLineSegment(cx, cy, x3, y3, x4, y4) < thickness;
}

function distToLineSegment(px, py, x1, y1, x2, y2) {
	const dx = x2 - x1;
	const dy = y2 - y1;
	const length = dx * dx + dy * dy;

	if (length === 0) return Math.sqrt((px - x1) ** 2 + (py - y1) ** 2);

	const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / length));
	const nearestX = x1 + t * dx;
	const nearestY = y1 + t * dy;

	return Math.sqrt((px - nearestX) ** 2 + (py - nearestY) ** 2);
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

// Generate icons at required sizes (Chrome extension standard sizes)
const sizes = [16, 32, 48, 128];

for (const size of sizes) {
	const png = createPNG(size);
	writeFileSync(join(iconsDir, `icon-${size}.png`), png);
	console.log(`Created icon-${size}.png`);
}

console.log('A11y Lens icons generated successfully!');
