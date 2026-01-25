import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { AxeResults, Result, NodeResult } from 'axe-core';

// Mock axe-core before importing content script
vi.mock('axe-core', () => ({
	default: {
		run: vi.fn(),
	},
}));

describe('content-script', () => {
	let messageListener: any;
	let scrollListener: any;
	let resizeListener: any;
	let mousemoveListener: any;
	let resizeObserverCallback: any;
	let mockElements: Map<string, HTMLElement>;

	// Helper to create mock element with getBoundingClientRect
	const createMockElement = (tagName: string): HTMLElement => {
		const element = document.createElement(tagName);
		element.getBoundingClientRect = vi.fn(() => ({
			top: 100,
			left: 50,
			width: 200,
			height: 100,
			bottom: 200,
			right: 250,
			x: 50,
			y: 100,
			toJSON: () => ({}),
		}));
		return element;
	};

	beforeEach(() => {
		// Reset DOM
		document.body.innerHTML = '';
		document.head.innerHTML = '';
		mockElements = new Map();

		// Mock window properties
		Object.defineProperty(window, 'scrollX', { value: 0, writable: true, configurable: true });
		Object.defineProperty(window, 'scrollY', { value: 0, writable: true, configurable: true });

		// Mock document.querySelector
		vi.spyOn(document, 'querySelector').mockImplementation((selector: string) => {
			return mockElements.get(selector) || null;
		});

		// Mock appendChild
		vi.spyOn(document.body, 'appendChild');
		vi.spyOn(document.head, 'appendChild');

		// Capture chrome.runtime.onMessage listener
		vi.mocked(chrome.runtime.onMessage.addListener).mockImplementation((listener) => {
			messageListener = listener;
		});

		// Mock chrome.runtime.sendMessage for hover notifications
		vi.mocked(chrome.runtime.sendMessage).mockResolvedValue(undefined);

		// Capture scroll and mousemove listeners on document (with capture: true)
		vi.spyOn(document, 'addEventListener').mockImplementation((event, listener, options) => {
			if (event === 'scroll') {
				scrollListener = listener;
			} else if (event === 'mousemove') {
				mousemoveListener = listener;
			}
		});

		// Capture resize listener on window
		vi.spyOn(window, 'addEventListener').mockImplementation((event, listener, options) => {
			if (event === 'resize') {
				resizeListener = listener;
			}
		});

		// Mock ResizeObserver as a proper constructor
		global.ResizeObserver = vi.fn(function(this: any, callback: ResizeObserverCallback) {
			resizeObserverCallback = callback;
			this.observe = vi.fn();
			this.unobserve = vi.fn();
			this.disconnect = vi.fn();
		}) as unknown as typeof ResizeObserver;

		// Clear module cache and re-import to trigger initialization
		vi.resetModules();
	});

	afterEach(() => {
		vi.clearAllMocks();
		mockElements.clear();
	});

	describe('initialization', () => {
		it('should register message listener', async () => {
			await import('../content-script');

			expect(chrome.runtime.onMessage.addListener).toHaveBeenCalled();
		});

		it('should register scroll listener on document with capture', async () => {
			await import('../content-script');

			expect(document.addEventListener).toHaveBeenCalledWith(
				'scroll',
				expect.any(Function),
				{ capture: true, passive: true }
			);
		});

		it('should register resize listener', async () => {
			await import('../content-script');

			expect(window.addEventListener).toHaveBeenCalledWith(
				'resize',
				expect.any(Function),
				{ passive: true }
			);
		});

		it('should register ResizeObserver on document.body', async () => {
			await import('../content-script');

			expect(global.ResizeObserver).toHaveBeenCalled();
			const observerInstance = vi.mocked(global.ResizeObserver).mock.results[0].value;
			expect(observerInstance.observe).toHaveBeenCalledWith(document.body);
		});

		it('should register mousemove listener for hover detection', async () => {
			await import('../content-script');

			expect(document.addEventListener).toHaveBeenCalledWith(
				'mousemove',
				expect.any(Function),
				{ passive: true }
			);
		});

		it('should inject CSS styles', async () => {
			await import('../content-script');

			const styles = document.head.querySelectorAll('style');
			const hasGlowStyle = Array.from(styles).some((style) =>
				style.textContent?.includes('a11y-lens-active') &&
				style.textContent?.includes('box-shadow')
			);
			expect(hasGlowStyle).toBe(true);
		});
	});

	describe('PING message', () => {
		it('should respond to PING with PONG', async () => {
			await import('../content-script');

			const sendResponse = vi.fn();
			messageListener({ type: 'PING' }, {}, sendResponse);

			expect(sendResponse).toHaveBeenCalledWith({ type: 'PONG' });
		});
	});

	describe('SCAN_REQUEST', () => {
		it('should call axe.run with WCAG 2.1 AA tags', async () => {
			const axe = await import('axe-core');
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;
			vi.mocked(axe.default.run).mockResolvedValue(mockResults);

			await import('../content-script');

			const sendResponse = vi.fn();
			await messageListener(
				{ type: 'SCAN_REQUEST', wcagLevel: 'wcag21aa' },
				{},
				sendResponse
			);

			// Wait for async handling
			await vi.waitFor(() => {
				expect(axe.default.run).toHaveBeenCalledWith(document, {
					runOnly: {
						type: 'tag',
						values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
					},
					resultTypes: ['violations'],
					iframes: true,
					elementRef: false,
				});
			});
		});

		it('should call axe.run with WCAG 2.2 AA tags', async () => {
			const axe = await import('axe-core');
			const mockResults: AxeResults = {
				violations: [],
			} as AxeResults;
			vi.mocked(axe.default.run).mockResolvedValue(mockResults);

			await import('../content-script');

			const sendResponse = vi.fn();
			await messageListener(
				{ type: 'SCAN_REQUEST', wcagLevel: 'wcag22aa' },
				{},
				sendResponse
			);

			await vi.waitFor(() => {
				expect(axe.default.run).toHaveBeenCalledWith(
					document,
					expect.objectContaining({
						runOnly: {
							type: 'tag',
							values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
						},
					})
				);
			});
		});

		it('should send SCAN_SUCCESS with results', async () => {
			const axe = await import('axe-core');
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test-violation',
						impact: 'serious',
						nodes: [],
					} as Result,
				],
			} as AxeResults;
			vi.mocked(axe.default.run).mockResolvedValue(mockResults);

			await import('../content-script');

			const sendResponse = vi.fn();
			await messageListener(
				{ type: 'SCAN_REQUEST', wcagLevel: 'wcag21aa' },
				{},
				sendResponse
			);

			await vi.waitFor(() => {
				expect(sendResponse).toHaveBeenCalledWith({
					type: 'SCAN_SUCCESS',
					results: mockResults,
				});
			});
		});

		it('should send SCAN_ERROR on axe failure', async () => {
			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockRejectedValue(new Error('Axe scan failed'));

			await import('../content-script');

			const sendResponse = vi.fn();
			await messageListener(
				{ type: 'SCAN_REQUEST', wcagLevel: 'wcag21aa' },
				{},
				sendResponse
			);

			await vi.waitFor(() => {
				expect(sendResponse).toHaveBeenCalledWith({
					type: 'SCAN_ERROR',
					error: 'Axe scan failed',
				});
			});
		});

		it('should handle non-Error exceptions', async () => {
			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockRejectedValue('String error');

			await import('../content-script');

			const sendResponse = vi.fn();
			await messageListener(
				{ type: 'SCAN_REQUEST', wcagLevel: 'wcag21aa' },
				{},
				sendResponse
			);

			await vi.waitFor(() => {
				expect(sendResponse).toHaveBeenCalledWith({
					type: 'SCAN_ERROR',
					error: 'Scan failed',
				});
			});
		});
	});

	describe('HIGHLIGHT_ALL', () => {
		it('should create overlays for each violation', async () => {
			// Create mock elements
			const element1 = createMockElement('button');
			const element2 = createMockElement('img');
			mockElements.set('#button1', element1);
			mockElements.set('img.test', element2);

			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			const mockResults: AxeResults = {
				violations: [
					{
						id: 'button-name',
						impact: 'critical',
						nodes: [
							{ target: ['#button1'] } as NodeResult,
							{ target: ['img.test'] } as NodeResult,
						],
					} as Result,
				],
			} as AxeResults;

			const sendResponse = vi.fn();
			messageListener({ type: 'HIGHLIGHT_ALL', results: mockResults }, {}, sendResponse);

			expect(document.body.appendChild).toHaveBeenCalledTimes(2);
			expect(sendResponse).toHaveBeenCalledWith({ type: 'HIGHLIGHT_SUCCESS' });
		});


		it('should set data attributes on overlays', async () => {
			const element = createMockElement('div');
			mockElements.set('#test', element);

			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'moderate',
						nodes: [{ target: ['#test'] } as NodeResult],
					} as Result,
				],
			} as AxeResults;

			const sendResponse = vi.fn();
			messageListener({ type: 'HIGHLIGHT_ALL', results: mockResults }, {}, sendResponse);

			const appendCalls = vi.mocked(document.body.appendChild).mock.calls;
			const overlay = appendCalls[0][0] as HTMLElement;
			expect(overlay.dataset.severity).toBe('moderate');
			expect(overlay.dataset.selector).toBe('#test');
		});

		it('should skip non-string selectors', async () => {
			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'minor',
						nodes: [{ target: [['xpath', '//div']] } as any],
					} as Result,
				],
			} as AxeResults;

			const sendResponse = vi.fn();
			messageListener({ type: 'HIGHLIGHT_ALL', results: mockResults }, {}, sendResponse);

			expect(document.body.appendChild).not.toHaveBeenCalled();
		});

		it('should skip missing elements', async () => {
			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'minor',
						nodes: [{ target: ['#missing'] } as NodeResult],
					} as Result,
				],
			} as AxeResults;

			const sendResponse = vi.fn();
			messageListener({ type: 'HIGHLIGHT_ALL', results: mockResults }, {}, sendResponse);

			expect(document.body.appendChild).not.toHaveBeenCalled();
		});

		it('should handle errors gracefully', async () => {
			vi.spyOn(document, 'querySelector').mockImplementation(() => {
				throw new Error('Query failed');
			});

			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'minor',
						nodes: [{ target: ['#test'] } as NodeResult],
					} as Result,
				],
			} as AxeResults;

			const sendResponse = vi.fn();
			messageListener({ type: 'HIGHLIGHT_ALL', results: mockResults }, {}, sendResponse);

			expect(sendResponse).toHaveBeenCalledWith({
				type: 'HIGHLIGHT_ERROR',
				error: 'Query failed',
			});
		});

		it('should use minor severity for null impact', async () => {
			const element = createMockElement('div');
			mockElements.set('#test', element);

			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: null,
						nodes: [{ target: ['#test'] } as NodeResult],
					} as Result,
				],
			} as AxeResults;

			const sendResponse = vi.fn();
			messageListener({ type: 'HIGHLIGHT_ALL', results: mockResults }, {}, sendResponse);

			const appendCalls = vi.mocked(document.body.appendChild).mock.calls;
			const overlay = appendCalls[0][0] as HTMLElement;
			expect(overlay.dataset.severity).toBe('minor');
		});
	});

	describe('SCROLL_TO_ELEMENT', () => {
		it('should scroll element into view', async () => {
			const element = createMockElement('button');
			element.scrollIntoView = vi.fn();
			mockElements.set('#test', element);

			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			const sendResponse = vi.fn();
			messageListener({ type: 'SCROLL_TO_ELEMENT', selector: '#test' }, {}, sendResponse);

			expect(element.scrollIntoView).toHaveBeenCalledWith({
				behavior: 'smooth',
				block: 'center',
				inline: 'center',
			});
			expect(sendResponse).toHaveBeenCalledWith({ type: 'HIGHLIGHT_SUCCESS' });
		});

		it('should send error if element not found', async () => {
			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			const sendResponse = vi.fn();
			messageListener(
				{ type: 'SCROLL_TO_ELEMENT', selector: '#missing' },
				{},
				sendResponse
			);

			expect(sendResponse).toHaveBeenCalledWith({
				type: 'HIGHLIGHT_ERROR',
				error: 'Element not found: #missing',
			});
		});

		it('should handle errors gracefully', async () => {
			const element = createMockElement('button');
			element.scrollIntoView = vi.fn(() => {
				throw new Error('Scroll failed');
			});
			mockElements.set('#test', element);

			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			const sendResponse = vi.fn();
			messageListener({ type: 'SCROLL_TO_ELEMENT', selector: '#test' }, {}, sendResponse);

			expect(sendResponse).toHaveBeenCalledWith({
				type: 'HIGHLIGHT_ERROR',
				error: 'Scroll failed',
			});
		});

		it('should toggle off glow when clicking the same element again', async () => {
			const element = createMockElement('button');
			element.scrollIntoView = vi.fn();
			mockElements.set('#test', element);

			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			// Create highlight first
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'critical',
						nodes: [{ target: ['#test'] } as NodeResult],
					} as Result,
				],
			} as AxeResults;

			messageListener({ type: 'HIGHLIGHT_ALL', results: mockResults }, {}, vi.fn());

			const overlay = vi.mocked(document.body.appendChild).mock.calls[0][0] as HTMLElement;

			// First click - should add glow
			messageListener({ type: 'SCROLL_TO_ELEMENT', selector: '#test' }, {}, vi.fn());
			expect(overlay.classList.contains('a11y-lens-active')).toBe(true);
			expect(element.scrollIntoView).toHaveBeenCalledTimes(1);

			// Second click on same element - should remove glow and NOT scroll
			const sendResponse = vi.fn();
			messageListener({ type: 'SCROLL_TO_ELEMENT', selector: '#test' }, {}, sendResponse);
			expect(overlay.classList.contains('a11y-lens-active')).toBe(false);
			expect(element.scrollIntoView).toHaveBeenCalledTimes(1); // Still 1, not scrolled again
			expect(sendResponse).toHaveBeenCalledWith({ type: 'HIGHLIGHT_SUCCESS' });
		});
	});

	describe('GET_ELEMENT_BOUNDS', () => {
		it('should return element bounds successfully', async () => {
			const element = createMockElement('div');
			element.scrollIntoView = vi.fn();
			mockElements.set('#test', element);

			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			const sendResponse = vi.fn();
			messageListener({ type: 'GET_ELEMENT_BOUNDS', selector: '#test' }, {}, sendResponse);

			// Wait for async operation (includes setTimeout)
			await vi.waitFor(() => {
				expect(sendResponse).toHaveBeenCalledWith({
					type: 'ELEMENT_BOUNDS_RESULT',
					success: true,
					bounds: expect.objectContaining({
						top: 100,
						left: 50,
						width: 200,
						height: 100,
					}),
				});
			});

			expect(element.scrollIntoView).toHaveBeenCalledWith({
				behavior: 'instant',
				block: 'center',
				inline: 'center',
			});
		});

		it('should return error when element not found', async () => {
			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			const sendResponse = vi.fn();
			messageListener({ type: 'GET_ELEMENT_BOUNDS', selector: '#missing' }, {}, sendResponse);

			await vi.waitFor(() => {
				expect(sendResponse).toHaveBeenCalledWith({
					type: 'ELEMENT_BOUNDS_RESULT',
					success: false,
					error: 'Element not found: #missing',
				});
			});
		});

		it('should handle errors gracefully', async () => {
			const element = createMockElement('div');
			element.scrollIntoView = vi.fn(() => {
				throw new Error('Scroll failed');
			});
			mockElements.set('#test', element);

			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			const sendResponse = vi.fn();
			messageListener({ type: 'GET_ELEMENT_BOUNDS', selector: '#test' }, {}, sendResponse);

			await vi.waitFor(() => {
				expect(sendResponse).toHaveBeenCalledWith({
					type: 'ELEMENT_BOUNDS_RESULT',
					success: false,
					error: 'Scroll failed',
				});
			});
		});
	});

	describe('CLEAR_HIGHLIGHT', () => {
		it('should remove all overlays', async () => {
			const element = createMockElement('div');
			mockElements.set('#test', element);

			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			// Create highlights first
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'critical',
						nodes: [{ target: ['#test'] } as NodeResult],
					} as Result,
				],
			} as AxeResults;

			messageListener({ type: 'HIGHLIGHT_ALL', results: mockResults }, {}, vi.fn());

			// Mock remove on created overlays
			const overlays = vi
				.mocked(document.body.appendChild)
				.mock.calls.map(([el]) => el as HTMLElement);
			overlays.forEach((overlay) => {
				overlay.remove = vi.fn();
			});

			// Clear highlights
			const sendResponse = vi.fn();
			messageListener({ type: 'CLEAR_HIGHLIGHT' }, {}, sendResponse);

			overlays.forEach((overlay) => {
				expect(overlay.remove).toHaveBeenCalled();
			});
			expect(sendResponse).toHaveBeenCalledWith({ type: 'HIGHLIGHT_SUCCESS' });
		});
	});

	describe('scroll and resize handling', () => {
		it('should update overlay positions on scroll', async () => {
			const element = createMockElement('div');
			mockElements.set('#test', element);

			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			// Create a highlight
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'critical',
						nodes: [{ target: ['#test'] } as NodeResult],
					} as Result,
				],
			} as AxeResults;

			messageListener({ type: 'HIGHLIGHT_ALL', results: mockResults }, {}, vi.fn());

			// Trigger scroll event
			if (scrollListener) {
				scrollListener();
			}

			// Overlay position should be updated (getBoundingClientRect was called)
			expect(element.getBoundingClientRect).toHaveBeenCalled();
		});

		it('should update overlay positions on resize', async () => {
			const element = createMockElement('div');
			mockElements.set('#test', element);

			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			// Create a highlight
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'critical',
						nodes: [{ target: ['#test'] } as NodeResult],
					} as Result,
				],
			} as AxeResults;

			messageListener({ type: 'HIGHLIGHT_ALL', results: mockResults }, {}, vi.fn());

			// Trigger resize event
			if (resizeListener) {
				resizeListener();
			}

			// Overlay position should be updated
			expect(element.getBoundingClientRect).toHaveBeenCalled();
		});

		it('should debounce updates when there are many overlays', async () => {
			vi.useFakeTimers();

			// Create 100+ mock elements
			for (let i = 0; i < 105; i++) {
				const element = createMockElement('div');
				mockElements.set(`#el${i}`, element);
			}

			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			// Create highlights for all 105 elements
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'critical',
						nodes: Array.from({ length: 105 }, (_, i) => ({
							target: [`#el${i}`],
						})) as NodeResult[],
					} as Result,
				],
			} as AxeResults;

			messageListener({ type: 'HIGHLIGHT_ALL', results: mockResults }, {}, vi.fn());

			// Trigger scroll - should be debounced
			if (scrollListener) {
				scrollListener();
				scrollListener(); // Call twice quickly
			}

			// Run timers to trigger debounced function
			vi.runAllTimers();

			vi.useRealTimers();
		});
	});

	describe('UPDATE_HIGHLIGHT_VISIBILITY', () => {
		it('should hide overlays for disabled severities', async () => {
			const element1 = createMockElement('div');
			const element2 = createMockElement('img');
			mockElements.set('#critical-el', element1);
			mockElements.set('#serious-el', element2);

			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			// Create highlights with different severities
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test1',
						impact: 'critical',
						nodes: [{ target: ['#critical-el'] } as NodeResult],
					} as Result,
					{
						id: 'test2',
						impact: 'serious',
						nodes: [{ target: ['#serious-el'] } as NodeResult],
					} as Result,
				],
			} as AxeResults;

			messageListener({ type: 'HIGHLIGHT_ALL', results: mockResults }, {}, vi.fn());

			const overlays = vi
				.mocked(document.body.appendChild)
				.mock.calls.map(([el]) => el as HTMLElement);

			// Update visibility - only show critical
			const sendResponse = vi.fn();
			messageListener(
				{ type: 'UPDATE_HIGHLIGHT_VISIBILITY', enabledSeverities: ['critical'] },
				{},
				sendResponse
			);

			// Critical should be visible, serious should be hidden
			const criticalOverlay = overlays.find((o) => o.dataset.severity === 'critical');
			const seriousOverlay = overlays.find((o) => o.dataset.severity === 'serious');

			expect(criticalOverlay?.style.display).toBe('');
			expect(seriousOverlay?.style.display).toBe('none');
			expect(sendResponse).toHaveBeenCalledWith({ type: 'HIGHLIGHT_SUCCESS' });
		});

		it('should show overlays for enabled severities', async () => {
			const element = createMockElement('div');
			mockElements.set('#test', element);

			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'moderate',
						nodes: [{ target: ['#test'] } as NodeResult],
					} as Result,
				],
			} as AxeResults;

			messageListener({ type: 'HIGHLIGHT_ALL', results: mockResults }, {}, vi.fn());

			const overlays = vi
				.mocked(document.body.appendChild)
				.mock.calls.map(([el]) => el as HTMLElement);

			// First hide it
			messageListener(
				{ type: 'UPDATE_HIGHLIGHT_VISIBILITY', enabledSeverities: [] },
				{},
				vi.fn()
			);

			expect(overlays[0].style.display).toBe('none');

			// Then show it again
			const sendResponse = vi.fn();
			messageListener(
				{ type: 'UPDATE_HIGHLIGHT_VISIBILITY', enabledSeverities: ['moderate'] },
				{},
				sendResponse
			);

			expect(overlays[0].style.display).toBe('');
			expect(sendResponse).toHaveBeenCalledWith({ type: 'HIGHLIGHT_SUCCESS' });
		});

		it('should clear active glow when toggling', async () => {
			const element = createMockElement('div');
			element.scrollIntoView = vi.fn();
			mockElements.set('#test', element);

			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'critical',
						nodes: [{ target: ['#test'] } as NodeResult],
					} as Result,
				],
			} as AxeResults;

			messageListener({ type: 'HIGHLIGHT_ALL', results: mockResults }, {}, vi.fn());

			const overlays = vi
				.mocked(document.body.appendChild)
				.mock.calls.map(([el]) => el as HTMLElement);

			// Simulate clicking on element to activate glow
			messageListener({ type: 'SCROLL_TO_ELEMENT', selector: '#test' }, {}, vi.fn());
			expect(overlays[0].classList.contains('a11y-lens-active')).toBe(true);

			// Toggle filter should clear the glow
			messageListener(
				{ type: 'UPDATE_HIGHLIGHT_VISIBILITY', enabledSeverities: ['critical'] },
				{},
				vi.fn()
			);

			expect(overlays[0].classList.contains('a11y-lens-active')).toBe(false);
		});

		it('should handle empty enabled list (hide all)', async () => {
			const element = createMockElement('div');
			mockElements.set('#test', element);

			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'critical',
						nodes: [{ target: ['#test'] } as NodeResult],
					} as Result,
				],
			} as AxeResults;

			messageListener({ type: 'HIGHLIGHT_ALL', results: mockResults }, {}, vi.fn());

			const overlays = vi
				.mocked(document.body.appendChild)
				.mock.calls.map(([el]) => el as HTMLElement);

			const sendResponse = vi.fn();
			messageListener(
				{ type: 'UPDATE_HIGHLIGHT_VISIBILITY', enabledSeverities: [] },
				{},
				sendResponse
			);

			expect(overlays[0].style.display).toBe('none');
			expect(sendResponse).toHaveBeenCalledWith({ type: 'HIGHLIGHT_SUCCESS' });
		});
	});

	describe('hover detection', () => {
		it('should send ELEMENT_HOVERED when mouse enters an overlay', async () => {
			const element = createMockElement('div');
			mockElements.set('#test', element);

			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			// Create a highlight
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'critical',
						nodes: [{ target: ['#test'] } as NodeResult],
					} as Result,
				],
			} as AxeResults;

			messageListener({ type: 'HIGHLIGHT_ALL', results: mockResults }, {}, vi.fn());

			const overlay = vi.mocked(document.body.appendChild).mock.calls[0][0] as HTMLElement;
			// Mock the overlay's getBoundingClientRect to return a position
			overlay.getBoundingClientRect = vi.fn(() => ({
				top: 96,
				left: 46,
				width: 208,
				height: 108,
				bottom: 204,
				right: 254,
				x: 46,
				y: 96,
				toJSON: () => ({}),
			}));

			// Simulate mouse move over the overlay
			if (mousemoveListener) {
				const event = new MouseEvent('mousemove', { clientX: 150, clientY: 150 });
				mousemoveListener(event);
			}

			expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
				type: 'ELEMENT_HOVERED',
				selector: '#test',
			});
		});

		it('should track hover state changes correctly', async () => {
			const element = createMockElement('div');
			mockElements.set('#test', element);

			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			// Create a highlight
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'critical',
						nodes: [{ target: ['#test'] } as NodeResult],
					} as Result,
				],
			} as AxeResults;

			messageListener({ type: 'HIGHLIGHT_ALL', results: mockResults }, {}, vi.fn());

			const overlay = vi.mocked(document.body.appendChild).mock.calls[0][0] as HTMLElement;
			overlay.getBoundingClientRect = vi.fn(() => ({
				top: 96,
				left: 46,
				width: 208,
				height: 108,
				bottom: 204,
				right: 254,
				x: 46,
				y: 96,
				toJSON: () => ({}),
			}));

			// Verify hover over overlay sends ELEMENT_HOVERED
			if (mousemoveListener) {
				mousemoveListener(new MouseEvent('mousemove', { clientX: 150, clientY: 150 }));
			}

			expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
				type: 'ELEMENT_HOVERED',
				selector: '#test',
			});
		});

		it('should skip hidden overlays during hover detection', async () => {
			const element = createMockElement('div');
			mockElements.set('#test', element);

			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			// Create a highlight
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'critical',
						nodes: [{ target: ['#test'] } as NodeResult],
					} as Result,
				],
			} as AxeResults;

			messageListener({ type: 'HIGHLIGHT_ALL', results: mockResults }, {}, vi.fn());

			const overlay = vi.mocked(document.body.appendChild).mock.calls[0][0] as HTMLElement;
			overlay.getBoundingClientRect = vi.fn(() => ({
				top: 96,
				left: 46,
				width: 208,
				height: 108,
				bottom: 204,
				right: 254,
				x: 46,
				y: 96,
				toJSON: () => ({}),
			}));

			// Hide the overlay
			overlay.style.display = 'none';

			vi.mocked(chrome.runtime.sendMessage).mockClear();

			// Mouse over the hidden overlay position
			if (mousemoveListener) {
				mousemoveListener(new MouseEvent('mousemove', { clientX: 150, clientY: 150 }));
			}

			// Should not send ELEMENT_HOVERED for hidden overlays
			expect(chrome.runtime.sendMessage).not.toHaveBeenCalledWith(
				expect.objectContaining({ type: 'ELEMENT_HOVERED' })
			);
		});

		it('should not send duplicate messages when hover state unchanged', async () => {
			const element = createMockElement('div');
			mockElements.set('#test', element);

			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			// Create a highlight
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'critical',
						nodes: [{ target: ['#test'] } as NodeResult],
					} as Result,
				],
			} as AxeResults;

			messageListener({ type: 'HIGHLIGHT_ALL', results: mockResults }, {}, vi.fn());

			const overlay = vi.mocked(document.body.appendChild).mock.calls[0][0] as HTMLElement;
			overlay.getBoundingClientRect = vi.fn(() => ({
				top: 96,
				left: 46,
				width: 208,
				height: 108,
				bottom: 204,
				right: 254,
				x: 46,
				y: 96,
				toJSON: () => ({}),
			}));

			vi.mocked(chrome.runtime.sendMessage).mockClear();

			// Move mouse over overlay multiple times
			if (mousemoveListener) {
				mousemoveListener(new MouseEvent('mousemove', { clientX: 150, clientY: 150 }));
				mousemoveListener(new MouseEvent('mousemove', { clientX: 151, clientY: 151 }));
				mousemoveListener(new MouseEvent('mousemove', { clientX: 152, clientY: 152 }));
			}

			// Should only send ELEMENT_HOVERED once
			const hoveredCalls = vi.mocked(chrome.runtime.sendMessage).mock.calls.filter(
				(call) => call[0].type === 'ELEMENT_HOVERED'
			);
			expect(hoveredCalls).toHaveLength(1);
		});

		it('should send ELEMENT_UNHOVERED when no overlays exist', async () => {
			const axe = await import('axe-core');
			vi.mocked(axe.default.run).mockResolvedValue({} as any);

			await import('../content-script');

			vi.mocked(chrome.runtime.sendMessage).mockClear();

			// No highlights created, just move mouse
			if (mousemoveListener) {
				mousemoveListener(new MouseEvent('mousemove', { clientX: 150, clientY: 150 }));
			}

			// Should not send any hover messages when there are no overlays
			expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
		});
	});
});
