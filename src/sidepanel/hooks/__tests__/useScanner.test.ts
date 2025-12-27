import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/preact';
import type { AxeResults } from 'axe-core';
import { useScanner } from '../useScanner';

describe('useScanner', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe('initial state', () => {
		it('should start with idle status', () => {
			const { result } = renderHook(() => useScanner());

			expect(result.current.state).toEqual({
				status: 'idle',
				results: null,
				error: null,
				scannedWcagLevel: null,
			});
		});
	});

	describe('scan', () => {
		it('should transition to scanning state immediately', async () => {
			const { result } = renderHook(() => useScanner());

			expect(result.current.state.status).toBe('idle');

			// Mock sendMessage to delay so we can catch scanning state
			let resolveScan: any;
			const scanPromise = new Promise((resolve) => {
				resolveScan = resolve;
			});
			vi.mocked(chrome.runtime.sendMessage).mockReturnValueOnce(scanPromise as any);

			const callPromise = result.current.scan('wcag21aa');

			await waitFor(() => {
				expect(result.current.state.status).toBe('scanning');
			});

			// Resolve the scan
			resolveScan({ type: 'SCAN_SUCCESS', results: {} as any });
			await callPromise;
		});

		it('should handle successful scan', async () => {
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'critical',
						nodes: [{ target: ['#test'] }],
					},
				],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			vi.mocked(chrome.runtime.sendMessage).mockResolvedValueOnce({
				type: 'SCAN_SUCCESS',
				results: mockResults,
			});

			const { result } = renderHook(() => useScanner());

			await result.current.scan('wcag21aa');

			await waitFor(() => {
				expect(result.current.state.status).toBe('success');
			});

			expect(result.current.state.results).toEqual(mockResults);
			expect(result.current.state.error).toBeNull();
			expect(result.current.state.scannedWcagLevel).toBe('wcag21aa');
		});

		it('should send HIGHLIGHT_ALL message after successful scan', async () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			vi.mocked(chrome.runtime.sendMessage).mockResolvedValue({
				type: 'SCAN_SUCCESS',
				results: mockResults,
			});

			const { result } = renderHook(() => useScanner());

			await result.current.scan('wcag21aa');

			await waitFor(() => {
				expect(result.current.state.status).toBe('success');
			});

			expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
				type: 'HIGHLIGHT_ALL',
				results: mockResults,
			});
		});

		it('should handle scan error response', async () => {
			vi.mocked(chrome.runtime.sendMessage).mockResolvedValueOnce({
				type: 'SCAN_ERROR',
				error: 'Page not accessible',
			});

			const { result } = renderHook(() => useScanner());

			await result.current.scan('wcag21aa');

			await waitFor(() => {
				expect(result.current.state.status).toBe('error');
			});

			expect(result.current.state.error).toBe('Page not accessible');
			expect(result.current.state.results).toBeNull();
			expect(result.current.state.scannedWcagLevel).toBeNull();
		});

		it('should handle sendMessage exception', async () => {
			vi.mocked(chrome.runtime.sendMessage).mockRejectedValueOnce(
				new Error('Connection failed')
			);

			const { result } = renderHook(() => useScanner());

			await result.current.scan('wcag21aa');

			await waitFor(() => {
				expect(result.current.state.status).toBe('error');
			});

			expect(result.current.state.error).toBe('Connection failed');
			expect(result.current.state.results).toBeNull();
		});

		it('should handle non-Error exceptions', async () => {
			vi.mocked(chrome.runtime.sendMessage).mockRejectedValueOnce('String error');

			const { result } = renderHook(() => useScanner());

			await result.current.scan('wcag21aa');

			await waitFor(() => {
				expect(result.current.state.status).toBe('error');
			});

			expect(result.current.state.error).toBe('Scan failed');
		});

		it('should support wcag22aa level', async () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			vi.mocked(chrome.runtime.sendMessage).mockResolvedValue({
				type: 'SCAN_SUCCESS',
				results: mockResults,
			});

			const { result } = renderHook(() => useScanner());

			await result.current.scan('wcag22aa');

			await waitFor(() => {
				expect(result.current.state.status).toBe('success');
			});

			expect(result.current.state.scannedWcagLevel).toBe('wcag22aa');
		});

		it('should send correct message format', async () => {
			vi.mocked(chrome.runtime.sendMessage).mockResolvedValue({
				type: 'SCAN_SUCCESS',
				results: {} as AxeResults,
			});

			const { result } = renderHook(() => useScanner());

			await result.current.scan('wcag21aa');

			expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
				type: 'SCAN_REQUEST',
				wcagLevel: 'wcag21aa',
			});
		});

		it('should reset previous results when starting new scan', async () => {
			const firstResults: AxeResults = {
				violations: [{ id: 'first' }],
			} as AxeResults;

			vi.mocked(chrome.runtime.sendMessage).mockResolvedValue({
				type: 'SCAN_SUCCESS',
				results: firstResults,
			});

			const { result } = renderHook(() => useScanner());

			await result.current.scan('wcag21aa');

			await waitFor(() => {
				expect(result.current.state.status).toBe('success');
			});

			// Mock sendMessage to delay so we can catch scanning state
			let resolveScan: any;
			const scanPromise = new Promise((resolve) => {
				resolveScan = resolve;
			});
			vi.mocked(chrome.runtime.sendMessage).mockReturnValueOnce(scanPromise as any);

			// Start new scan
			const newScanPromise = result.current.scan('wcag21aa');

			await waitFor(() => {
				expect(result.current.state.status).toBe('scanning');
				expect(result.current.state.results).toBeNull();
				expect(result.current.state.error).toBeNull();
			});

			// Resolve the scan
			resolveScan({ type: 'SCAN_SUCCESS', results: {} as any });
			await newScanPromise;
		});
	});

	describe('highlightElement', () => {
		it('should send SCROLL_TO_ELEMENT message', async () => {
			const { result } = renderHook(() => useScanner());

			await result.current.highlightElement('#test-element');

			expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
				type: 'SCROLL_TO_ELEMENT',
				selector: '#test-element',
			});
		});

		it('should handle different selectors', async () => {
			const { result } = renderHook(() => useScanner());

			await result.current.highlightElement('.my-class');

			expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
				type: 'SCROLL_TO_ELEMENT',
				selector: '.my-class',
			});
		});

		it('should handle sendMessage errors gracefully', async () => {
			const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
			vi.mocked(chrome.runtime.sendMessage).mockRejectedValueOnce(
				new Error('Failed to send')
			);

			const { result } = renderHook(() => useScanner());

			await result.current.highlightElement('#test');

			expect(consoleErrorSpy).toHaveBeenCalledWith(
				'[A11y Lens] Failed to scroll to element:',
				expect.any(Error)
			);

			consoleErrorSpy.mockRestore();
		});
	});

	describe('clearHighlight', () => {
		it('should send CLEAR_HIGHLIGHT message', async () => {
			const { result } = renderHook(() => useScanner());

			await result.current.clearHighlight();

			expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
				type: 'CLEAR_HIGHLIGHT',
			});
		});

		it('should handle sendMessage errors gracefully', async () => {
			const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
			vi.mocked(chrome.runtime.sendMessage).mockRejectedValueOnce(
				new Error('Failed to clear')
			);

			const { result } = renderHook(() => useScanner());

			await result.current.clearHighlight();

			expect(consoleErrorSpy).toHaveBeenCalledWith(
				'[A11y Lens] Failed to clear highlight:',
				expect.any(Error)
			);

			consoleErrorSpy.mockRestore();
		});
	});

	describe('clearResults', () => {
		it('should reset state to idle', async () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			vi.mocked(chrome.runtime.sendMessage).mockResolvedValue({
				type: 'SCAN_SUCCESS',
				results: mockResults,
			});

			const { result } = renderHook(() => useScanner());

			await result.current.scan('wcag21aa');

			await waitFor(() => {
				expect(result.current.state.status).toBe('success');
			});

			result.current.clearResults();

			await waitFor(() => {
				expect(result.current.state).toEqual({
					status: 'idle',
					results: null,
					error: null,
					scannedWcagLevel: null,
				});
			});
		});

		it('should clear error state', async () => {
			vi.mocked(chrome.runtime.sendMessage).mockRejectedValueOnce(new Error('Test error'));

			const { result } = renderHook(() => useScanner());

			await result.current.scan('wcag21aa');

			await waitFor(() => {
				expect(result.current.state.status).toBe('error');
			});

			result.current.clearResults();

			await waitFor(() => {
				expect(result.current.state).toEqual({
					status: 'idle',
					results: null,
					error: null,
					scannedWcagLevel: null,
				});
			});
		});

		it('should be callable multiple times', () => {
			const { result } = renderHook(() => useScanner());

			result.current.clearResults();
			result.current.clearResults();

			expect(result.current.state.status).toBe('idle');
		});
	});

	describe('state machine', () => {
		it('should follow idle -> scanning -> success flow', async () => {
			const mockResults: AxeResults = {
				violations: [],
			} as AxeResults;

			// Mock sendMessage to delay so we can catch scanning state
			let resolveScan: any;
			const scanPromise = new Promise((resolve) => {
				resolveScan = resolve;
			});
			vi.mocked(chrome.runtime.sendMessage).mockReturnValueOnce(scanPromise as any);

			const { result } = renderHook(() => useScanner());

			expect(result.current.state.status).toBe('idle');

			const callPromise = result.current.scan('wcag21aa');

			await waitFor(() => {
				expect(result.current.state.status).toBe('scanning');
			});

			resolveScan({ type: 'SCAN_SUCCESS', results: mockResults });
			await callPromise;

			await waitFor(() => {
				expect(result.current.state.status).toBe('success');
			});
		});

		it('should follow idle -> scanning -> error flow', async () => {
			// Mock sendMessage to delay so we can catch scanning state
			let resolveScan: any;
			const scanPromise = new Promise((resolve) => {
				resolveScan = resolve;
			});
			vi.mocked(chrome.runtime.sendMessage).mockReturnValueOnce(scanPromise as any);

			const { result } = renderHook(() => useScanner());

			expect(result.current.state.status).toBe('idle');

			const callPromise = result.current.scan('wcag21aa');

			await waitFor(() => {
				expect(result.current.state.status).toBe('scanning');
			});

			resolveScan({ type: 'SCAN_ERROR', error: 'Test error' });
			await callPromise;

			await waitFor(() => {
				expect(result.current.state.status).toBe('error');
			});
		});

		it('should allow success -> idle -> scanning', async () => {
			vi.mocked(chrome.runtime.sendMessage).mockResolvedValue({
				type: 'SCAN_SUCCESS',
				results: {} as AxeResults,
			});

			const { result } = renderHook(() => useScanner());

			await result.current.scan('wcag21aa');

			await waitFor(() => {
				expect(result.current.state.status).toBe('success');
			});

			result.current.clearResults();

			await waitFor(() => {
				expect(result.current.state.status).toBe('idle');
			});

			// Mock sendMessage to delay so we can catch scanning state
			let resolveScan: any;
			const scanPromise = new Promise((resolve) => {
				resolveScan = resolve;
			});
			vi.mocked(chrome.runtime.sendMessage).mockReturnValueOnce(scanPromise as any);

			const newScanPromise = result.current.scan('wcag21aa');

			await waitFor(() => {
				expect(result.current.state.status).toBe('scanning');
			});

			resolveScan({ type: 'SCAN_SUCCESS', results: {} as any });
			await newScanPromise;
		});
	});
});
