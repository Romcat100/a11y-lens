import { describe, it, expect } from 'vitest';
import type { AxeResults } from 'axe-core';
import {
	createMessage,
	isScanSuccess,
	isScanError,
	type ScanRequest,
	type ScanSuccess,
	type ScanError,
	type HighlightAllRequest,
} from '../messages';

describe('messages', () => {
	describe('createMessage', () => {
		it('should create a typed ScanRequest message', () => {
			const message = createMessage<ScanRequest>({
				type: 'SCAN_REQUEST',
				wcagLevel: 'wcag21aa',
			});

			expect(message).toEqual({
				type: 'SCAN_REQUEST',
				wcagLevel: 'wcag21aa',
			});
		});

		it('should create a typed ScanSuccess message', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			const message = createMessage<ScanSuccess>({
				type: 'SCAN_SUCCESS',
				results: mockResults,
			});

			expect(message.type).toBe('SCAN_SUCCESS');
			expect(message.results).toBe(mockResults);
		});

		it('should create a typed ScanError message', () => {
			const message = createMessage<ScanError>({
				type: 'SCAN_ERROR',
				error: 'Test error',
			});

			expect(message).toEqual({
				type: 'SCAN_ERROR',
				error: 'Test error',
			});
		});

		it('should preserve all message properties', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			const message = createMessage<HighlightAllRequest>({
				type: 'HIGHLIGHT_ALL',
				results: mockResults,
			});

			expect(message.type).toBe('HIGHLIGHT_ALL');
			expect(message.results).toEqual(mockResults);
		});
	});

	describe('isScanSuccess', () => {
		it('should return true for valid ScanSuccess message', () => {
			const message = {
				type: 'SCAN_SUCCESS',
				results: {
					violations: [],
					url: 'https://example.com',
					timestamp: '2025-06-15T10:00:00Z',
				} as AxeResults,
			};

			expect(isScanSuccess(message)).toBe(true);
		});

		it('should return false for ScanError message', () => {
			const message = {
				type: 'SCAN_ERROR',
				error: 'Test error',
			};

			expect(isScanSuccess(message)).toBe(false);
		});

		it('should return false for other message types', () => {
			const message = {
				type: 'SCAN_REQUEST',
				wcagLevel: 'wcag21aa',
			};

			expect(isScanSuccess(message)).toBe(false);
		});

		it('should return false for null', () => {
			expect(isScanSuccess(null)).toBe(false);
		});

		it('should return false for undefined', () => {
			expect(isScanSuccess(undefined)).toBe(false);
		});

		it('should return false for empty object', () => {
			expect(isScanSuccess({})).toBe(false);
		});

		it('should return false for object without type', () => {
			expect(isScanSuccess({ results: {} })).toBe(false);
		});

		it('should return false for primitive values', () => {
			expect(isScanSuccess('SCAN_SUCCESS')).toBe(false);
			expect(isScanSuccess(123)).toBe(false);
			expect(isScanSuccess(true)).toBe(false);
		});
	});

	describe('isScanError', () => {
		it('should return true for valid ScanError message', () => {
			const message = {
				type: 'SCAN_ERROR',
				error: 'Test error message',
			};

			expect(isScanError(message)).toBe(true);
		});

		it('should return false for ScanSuccess message', () => {
			const message = {
				type: 'SCAN_SUCCESS',
				results: {} as AxeResults,
			};

			expect(isScanError(message)).toBe(false);
		});

		it('should return false for other message types', () => {
			const message = {
				type: 'HIGHLIGHT_ALL',
				results: {} as AxeResults,
			};

			expect(isScanError(message)).toBe(false);
		});

		it('should return false for null', () => {
			expect(isScanError(null)).toBe(false);
		});

		it('should return false for undefined', () => {
			expect(isScanError(undefined)).toBe(false);
		});

		it('should return false for empty object', () => {
			expect(isScanError({})).toBe(false);
		});

		it('should return false for object without type', () => {
			expect(isScanError({ error: 'test' })).toBe(false);
		});

		it('should return false for primitive values', () => {
			expect(isScanError('SCAN_ERROR')).toBe(false);
			expect(isScanError(456)).toBe(false);
			expect(isScanError(false)).toBe(false);
		});
	});

	describe('type guards - edge cases', () => {
		it('should handle malformed objects', () => {
			const malformed = {
				type: 'SCAN_SUCCESS',
				// Missing results property
			};

			// Type guard should still work based on type alone
			expect(isScanSuccess(malformed)).toBe(true);
		});

		it('should handle objects with extra properties', () => {
			const extra = {
				type: 'SCAN_ERROR',
				error: 'Test',
				extraProp: 'should be ignored',
			};

			expect(isScanError(extra)).toBe(true);
		});

		it('should be case-sensitive for type', () => {
			expect(isScanSuccess({ type: 'scan_success' })).toBe(false);
			expect(isScanError({ type: 'scan_error' })).toBe(false);
		});

		it('should handle array inputs', () => {
			expect(isScanSuccess([])).toBe(false);
			expect(isScanError([{ type: 'SCAN_ERROR' }])).toBe(false);
		});
	});
});
