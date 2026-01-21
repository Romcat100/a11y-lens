import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/preact';
import { useScreenshotCapture } from '../useScreenshotCapture';
import type { AxeResults } from 'axe-core';

describe('useScreenshotCapture', () => {
	beforeEach(() => {
		vi.clearAllMocks();

		// Mock chrome.runtime
		global.chrome = {
			...global.chrome,
			runtime: {
				...global.chrome?.runtime,
				sendMessage: vi.fn(),
				onMessage: {
					addListener: vi.fn(),
					removeListener: vi.fn(),
				},
			},
		} as unknown as typeof chrome;
	});

	const createMockResults = (violations: Array<{ id: string; nodes: Array<{ target: string[] }> }>): AxeResults => ({
		violations: violations.map((v) => ({
			id: v.id,
			impact: 'serious' as const,
			tags: [],
			description: 'Test violation',
			help: 'Test help',
			helpUrl: 'https://example.com',
			nodes: v.nodes.map((n) => ({
				target: n.target,
				html: '<div></div>',
				impact: 'serious' as const,
				any: [],
				all: [],
				none: [],
			})),
		})),
		passes: [],
		incomplete: [],
		inapplicable: [],
		url: 'https://example.com',
		timestamp: new Date().toISOString(),
		toolOptions: {},
		testEngine: { name: 'axe-core', version: '4.0.0' },
		testRunner: { name: 'vitest' },
		testEnvironment: { userAgent: 'test', windowWidth: 1024, windowHeight: 768 },
	});

	describe('initial state', () => {
		it('should have correct initial state', () => {
			const { result } = renderHook(() => useScreenshotCapture());

			expect(result.current.state).toEqual({
				isCapturing: false,
				progress: 0,
				total: 0,
				errors: [],
			});
		});
	});

	describe('captureScreenshots', () => {
		it('should return empty object for results with no violations', async () => {
			const { result } = renderHook(() => useScreenshotCapture());

			const emptyResults = createMockResults([]);

			let screenshots: Record<string, string> = {};
			await act(async () => {
				screenshots = await result.current.captureScreenshots(emptyResults);
			});

			expect(screenshots).toEqual({});
			expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
		});

		it('should return empty object for violations with no nodes', async () => {
			const { result } = renderHook(() => useScreenshotCapture());

			const resultsWithEmptyNodes = createMockResults([
				{ id: 'test-rule', nodes: [] },
			]);

			let screenshots: Record<string, string> = {};
			await act(async () => {
				screenshots = await result.current.captureScreenshots(resultsWithEmptyNodes);
			});

			expect(screenshots).toEqual({});
		});

		it('should set capturing state when starting capture', async () => {
			(chrome.runtime.sendMessage as ReturnType<typeof vi.fn>).mockImplementation(() =>
				new Promise(() => {}) // Never resolves - keeps capturing state
			);

			const { result } = renderHook(() => useScreenshotCapture());

			const mockResults = createMockResults([
				{ id: 'color-contrast', nodes: [{ target: ['#btn1'] }] },
			]);

			// Start capture but don't await
			act(() => {
				result.current.captureScreenshots(mockResults);
			});

			expect(result.current.state.isCapturing).toBe(true);
			expect(result.current.state.total).toBe(1);
			expect(result.current.state.progress).toBe(0);
		});

		it('should build correct selectors from violations', async () => {
			(chrome.runtime.sendMessage as ReturnType<typeof vi.fn>).mockResolvedValue({
				type: 'CAPTURE_SCREENSHOTS_COMPLETE',
				screenshots: {},
				errors: [],
			});

			const { result } = renderHook(() => useScreenshotCapture());

			const mockResults = createMockResults([
				{ id: 'color-contrast', nodes: [{ target: ['#btn1'] }, { target: ['#btn2'] }] },
				{ id: 'image-alt', nodes: [{ target: ['img.hero'] }] },
			]);

			await act(async () => {
				await result.current.captureScreenshots(mockResults);
			});

			expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
				type: 'CAPTURE_SCREENSHOTS',
				selectors: [
					{ selector: '#btn1', violationId: 'color-contrast', nodeIndex: 0 },
					{ selector: '#btn2', violationId: 'color-contrast', nodeIndex: 1 },
					{ selector: 'img.hero', violationId: 'image-alt', nodeIndex: 0 },
				],
				padding: 75,
			});
		});

		it('should use custom padding when provided', async () => {
			(chrome.runtime.sendMessage as ReturnType<typeof vi.fn>).mockResolvedValue({
				type: 'CAPTURE_SCREENSHOTS_COMPLETE',
				screenshots: {},
				errors: [],
			});

			const { result } = renderHook(() => useScreenshotCapture());

			const mockResults = createMockResults([
				{ id: 'test', nodes: [{ target: ['#el'] }] },
			]);

			await act(async () => {
				await result.current.captureScreenshots(mockResults, 100);
			});

			expect(chrome.runtime.sendMessage).toHaveBeenCalledWith(
				expect.objectContaining({ padding: 100 })
			);
		});

		it('should return screenshots from response', async () => {
			const mockScreenshots = {
				'color-contrast:0': 'data:image/png;base64,abc123',
				'color-contrast:1': 'data:image/png;base64,def456',
			};

			(chrome.runtime.sendMessage as ReturnType<typeof vi.fn>).mockResolvedValue({
				type: 'CAPTURE_SCREENSHOTS_COMPLETE',
				screenshots: mockScreenshots,
				errors: [],
			});

			const { result } = renderHook(() => useScreenshotCapture());

			const mockResults = createMockResults([
				{ id: 'color-contrast', nodes: [{ target: ['#btn1'] }, { target: ['#btn2'] }] },
			]);

			let screenshots: Record<string, string> = {};
			await act(async () => {
				screenshots = await result.current.captureScreenshots(mockResults);
			});

			expect(screenshots).toEqual(mockScreenshots);
		});

		it('should update state on successful capture', async () => {
			(chrome.runtime.sendMessage as ReturnType<typeof vi.fn>).mockResolvedValue({
				type: 'CAPTURE_SCREENSHOTS_COMPLETE',
				screenshots: { 'test:0': 'data:image/png;base64,abc' },
				errors: [],
			});

			const { result } = renderHook(() => useScreenshotCapture());

			const mockResults = createMockResults([
				{ id: 'test', nodes: [{ target: ['#el'] }] },
			]);

			await act(async () => {
				await result.current.captureScreenshots(mockResults);
			});

			expect(result.current.state.isCapturing).toBe(false);
			expect(result.current.state.progress).toBe(1);
			expect(result.current.state.errors).toEqual([]);
		});

		it('should capture errors from response', async () => {
			const mockErrors = [{ selector: '#missing', error: 'Element not found' }];

			(chrome.runtime.sendMessage as ReturnType<typeof vi.fn>).mockResolvedValue({
				type: 'CAPTURE_SCREENSHOTS_COMPLETE',
				screenshots: {},
				errors: mockErrors,
			});

			const { result } = renderHook(() => useScreenshotCapture());

			const mockResults = createMockResults([
				{ id: 'test', nodes: [{ target: ['#missing'] }] },
			]);

			await act(async () => {
				await result.current.captureScreenshots(mockResults);
			});

			expect(result.current.state.errors).toEqual(mockErrors);
		});

		it('should handle sendMessage errors', async () => {
			(chrome.runtime.sendMessage as ReturnType<typeof vi.fn>).mockRejectedValue(
				new Error('Extension context invalidated')
			);

			const { result } = renderHook(() => useScreenshotCapture());

			const mockResults = createMockResults([
				{ id: 'test', nodes: [{ target: ['#el'] }] },
			]);

			let screenshots: Record<string, string> = {};
			await act(async () => {
				screenshots = await result.current.captureScreenshots(mockResults);
			});

			expect(screenshots).toEqual({});
			expect(result.current.state.isCapturing).toBe(false);
			expect(result.current.state.errors).toEqual([
				{ selector: '', error: 'Extension context invalidated' },
			]);
		});

		it('should handle unexpected response type', async () => {
			(chrome.runtime.sendMessage as ReturnType<typeof vi.fn>).mockResolvedValue({
				type: 'UNEXPECTED_TYPE',
			});

			const { result } = renderHook(() => useScreenshotCapture());

			const mockResults = createMockResults([
				{ id: 'test', nodes: [{ target: ['#el'] }] },
			]);

			let screenshots: Record<string, string> = {};
			await act(async () => {
				screenshots = await result.current.captureScreenshots(mockResults);
			});

			expect(screenshots).toEqual({});
			expect(result.current.state.errors[0].error).toBe('Unexpected response type');
		});

		it('should skip non-string selectors', async () => {
			(chrome.runtime.sendMessage as ReturnType<typeof vi.fn>).mockResolvedValue({
				type: 'CAPTURE_SCREENSHOTS_COMPLETE',
				screenshots: {},
				errors: [],
			});

			const { result } = renderHook(() => useScreenshotCapture());

			// Create results with mixed selector types
			const mockResults: AxeResults = {
				...createMockResults([]),
				violations: [{
					id: 'test',
					impact: 'serious',
					tags: [],
					description: 'Test',
					help: 'Test',
					helpUrl: 'https://example.com',
					nodes: [
						{ target: ['#valid'], html: '', impact: 'serious', any: [], all: [], none: [] },
						{ target: [['iframe', '#nested']], html: '', impact: 'serious', any: [], all: [], none: [] }, // Array selector (iframe)
					],
				}],
			};

			await act(async () => {
				await result.current.captureScreenshots(mockResults);
			});

			// Should only include the string selector
			expect(chrome.runtime.sendMessage).toHaveBeenCalledWith(
				expect.objectContaining({
					selectors: [{ selector: '#valid', violationId: 'test', nodeIndex: 0 }],
				})
			);
		});

		it('should add and remove progress listener', async () => {
			(chrome.runtime.sendMessage as ReturnType<typeof vi.fn>).mockResolvedValue({
				type: 'CAPTURE_SCREENSHOTS_COMPLETE',
				screenshots: {},
				errors: [],
			});

			const { result } = renderHook(() => useScreenshotCapture());

			const mockResults = createMockResults([
				{ id: 'test', nodes: [{ target: ['#el'] }] },
			]);

			await act(async () => {
				await result.current.captureScreenshots(mockResults);
			});

			expect(chrome.runtime.onMessage.addListener).toHaveBeenCalled();
			expect(chrome.runtime.onMessage.removeListener).toHaveBeenCalled();
		});
	});

	describe('reset', () => {
		it('should reset state to initial values', async () => {
			(chrome.runtime.sendMessage as ReturnType<typeof vi.fn>).mockResolvedValue({
				type: 'CAPTURE_SCREENSHOTS_COMPLETE',
				screenshots: { 'test:0': 'data:image/png;base64,abc' },
				errors: [{ selector: '#x', error: 'error' }],
			});

			const { result } = renderHook(() => useScreenshotCapture());

			const mockResults = createMockResults([
				{ id: 'test', nodes: [{ target: ['#el'] }] },
			]);

			await act(async () => {
				await result.current.captureScreenshots(mockResults);
			});

			// Verify state changed
			expect(result.current.state.progress).toBe(1);

			// Reset
			act(() => {
				result.current.reset();
			});

			expect(result.current.state).toEqual({
				isCapturing: false,
				progress: 0,
				total: 0,
				errors: [],
			});
		});
	});
});
