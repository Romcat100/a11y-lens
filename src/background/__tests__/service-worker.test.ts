import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('service-worker', () => {
	let messageListener: any;
	let tabRemovedListener: any;
	let tabUpdatedListeners: any[];

	beforeEach(() => {
		vi.clearAllMocks();
		tabUpdatedListeners = [];

		// Capture chrome.runtime.onMessage listener
		vi.mocked(chrome.runtime.onMessage.addListener).mockImplementation((listener) => {
			messageListener = listener;
		});

		// Capture chrome.tabs.onRemoved listener
		vi.mocked(chrome.tabs.onRemoved.addListener).mockImplementation((listener) => {
			tabRemovedListener = listener;
		});

		// Capture chrome.tabs.onUpdated listeners (there are multiple)
		vi.mocked(chrome.tabs.onUpdated.addListener).mockImplementation((listener) => {
			tabUpdatedListeners.push(listener);
		});

		// Clear module cache and re-import to trigger initialization
		vi.resetModules();
	});

	describe('initialization', () => {
		it('should set panel behavior', async () => {
			await import('../service-worker');

			expect(chrome.sidePanel.setPanelBehavior).toHaveBeenCalledWith({
				openPanelOnActionClick: true,
			});
		});

		it('should register message listener', async () => {
			await import('../service-worker');

			expect(chrome.runtime.onMessage.addListener).toHaveBeenCalled();
		});

		it('should register tab removed listener', async () => {
			await import('../service-worker');

			expect(chrome.tabs.onRemoved.addListener).toHaveBeenCalled();
		});

		it('should register tab updated listeners', async () => {
			await import('../service-worker');

			expect(chrome.tabs.onUpdated.addListener).toHaveBeenCalledTimes(2);
		});
	});

	describe('message handling', () => {
		it('should query for active tab', async () => {
			vi.mocked(chrome.tabs.query).mockResolvedValue([
				{ id: 123, active: true, url: 'https://example.com' } as any,
			]);
			vi.mocked(chrome.tabs.sendMessage).mockResolvedValue({
				type: 'SCAN_SUCCESS',
				results: {},
			});

			await import('../service-worker');

			const sendResponse = vi.fn();
			await messageListener(
				{ type: 'SCAN_REQUEST', wcagLevel: 'wcag21aa' },
				{},
				sendResponse
			);

			await vi.waitFor(() => {
				expect(chrome.tabs.query).toHaveBeenCalledWith({
					active: true,
					currentWindow: true,
				});
			});
		});

		it('should return error if no active tab', async () => {
			vi.mocked(chrome.tabs.query).mockResolvedValue([]);

			await import('../service-worker');

			const sendResponse = vi.fn();
			await messageListener(
				{ type: 'SCAN_REQUEST', wcagLevel: 'wcag21aa' },
				{},
				sendResponse
			);

			await vi.waitFor(() => {
				expect(sendResponse).toHaveBeenCalledWith({
					type: 'SCAN_ERROR',
					error: 'No active tab found',
				});
			});
		});

		it('should return error if tab has no id', async () => {
			vi.mocked(chrome.tabs.query).mockResolvedValue([
				{ active: true, url: 'https://example.com' } as any,
			]);

			await import('../service-worker');

			const sendResponse = vi.fn();
			await messageListener(
				{ type: 'SCAN_REQUEST', wcagLevel: 'wcag21aa' },
				{},
				sendResponse
			);

			await vi.waitFor(() => {
				expect(sendResponse).toHaveBeenCalledWith({
					type: 'SCAN_ERROR',
					error: 'No active tab found',
				});
			});
		});

		it('should forward message to content script', async () => {
			vi.mocked(chrome.tabs.query).mockResolvedValue([{ id: 123 } as any]);
			vi.mocked(chrome.tabs.sendMessage)
				.mockResolvedValueOnce({ type: 'PONG' }) // PING response
				.mockResolvedValueOnce({
					type: 'SCAN_SUCCESS',
					results: { violations: [] },
				});

			await import('../service-worker');

			const sendResponse = vi.fn();
			await messageListener(
				{ type: 'SCAN_REQUEST', wcagLevel: 'wcag21aa' },
				{},
				sendResponse
			);

			await vi.waitFor(() => {
				expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(123, {
					type: 'SCAN_REQUEST',
					wcagLevel: 'wcag21aa',
				});
			});
		});

		it('should return content script response', async () => {
			const mockResponse = {
				type: 'SCAN_SUCCESS',
				results: { violations: [{ id: 'test' }] },
			};

			vi.mocked(chrome.tabs.query).mockResolvedValue([{ id: 123 } as any]);
			vi.mocked(chrome.tabs.sendMessage)
				.mockResolvedValueOnce({ type: 'PONG' })
				.mockResolvedValueOnce(mockResponse);

			await import('../service-worker');

			const sendResponse = vi.fn();
			await messageListener(
				{ type: 'SCAN_REQUEST', wcagLevel: 'wcag21aa' },
				{},
				sendResponse
			);

			await vi.waitFor(() => {
				expect(sendResponse).toHaveBeenCalledWith(mockResponse);
			});
		});

		it('should handle message forwarding errors', async () => {
			vi.mocked(chrome.tabs.query).mockResolvedValue([{ id: 123 } as any]);
			vi.mocked(chrome.tabs.sendMessage)
				.mockResolvedValueOnce({ type: 'PONG' })
				.mockRejectedValueOnce(new Error('Connection error'));

			await import('../service-worker');

			const sendResponse = vi.fn();
			await messageListener(
				{ type: 'SCAN_REQUEST', wcagLevel: 'wcag21aa' },
				{},
				sendResponse
			);

			await vi.waitFor(() => {
				expect(sendResponse).toHaveBeenCalledWith({
					type: 'SCAN_ERROR',
					error: 'Connection error',
				});
			});
		});

		it('should handle non-Error exceptions', async () => {
			vi.mocked(chrome.tabs.query).mockResolvedValue([{ id: 123 } as any]);
			vi.mocked(chrome.tabs.sendMessage)
				.mockResolvedValueOnce({ type: 'PONG' })
				.mockRejectedValueOnce('String error');

			await import('../service-worker');

			const sendResponse = vi.fn();
			await messageListener(
				{ type: 'SCAN_REQUEST', wcagLevel: 'wcag21aa' },
				{},
				sendResponse
			);

			await vi.waitFor(() => {
				expect(sendResponse).toHaveBeenCalledWith({
					type: 'SCAN_ERROR',
					error: 'Unknown error',
				});
			});
		});
	});

	describe('content script injection', () => {
		it('should check if content script is already running', async () => {
			vi.mocked(chrome.tabs.query).mockResolvedValue([{ id: 123 } as any]);
			vi.mocked(chrome.tabs.sendMessage).mockResolvedValue({ type: 'PONG' });

			await import('../service-worker');

			const sendResponse = vi.fn();
			await messageListener(
				{ type: 'SCAN_REQUEST', wcagLevel: 'wcag21aa' },
				{},
				sendResponse
			);

			await vi.waitFor(() => {
				expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(123, { type: 'PING' });
			});
		});

		it('should not inject if script already running', async () => {
			vi.mocked(chrome.tabs.query).mockResolvedValue([{ id: 123 } as any]);
			vi.mocked(chrome.tabs.sendMessage).mockResolvedValue({ type: 'PONG' });

			await import('../service-worker');

			const sendResponse = vi.fn();
			await messageListener(
				{ type: 'SCAN_REQUEST', wcagLevel: 'wcag21aa' },
				{},
				sendResponse
			);

			await vi.waitFor(() => {
				expect(chrome.tabs.sendMessage).toHaveBeenCalled();
			});

			expect(chrome.scripting.executeScript).not.toHaveBeenCalled();
		});

		it('should inject script if not running', async () => {
			vi.mocked(chrome.tabs.query).mockResolvedValue([{ id: 123 } as any]);
			vi.mocked(chrome.tabs.sendMessage)
				.mockRejectedValueOnce(new Error('No response')) // PING fails
				.mockResolvedValueOnce({ type: 'SCAN_SUCCESS', results: {} }); // Actual message succeeds
			vi.mocked(chrome.scripting.executeScript).mockResolvedValue([]);

			await import('../service-worker');

			const sendResponse = vi.fn();
			await messageListener(
				{ type: 'SCAN_REQUEST', wcagLevel: 'wcag21aa' },
				{},
				sendResponse
			);

			await vi.waitFor(() => {
				expect(chrome.scripting.executeScript).toHaveBeenCalledWith({
					target: { tabId: 123, allFrames: false },
					files: ['content/content-script.js'],
				});
			});
		});

		it('should track injected tabs', async () => {
			vi.mocked(chrome.tabs.query).mockResolvedValue([{ id: 123 } as any]);
			vi.mocked(chrome.tabs.sendMessage)
				.mockRejectedValueOnce(new Error('No response'))
				.mockResolvedValueOnce({ type: 'SCAN_SUCCESS', results: {} })
				.mockResolvedValueOnce({ type: 'PONG' }) // Second call should use PING
				.mockResolvedValueOnce({ type: 'SCAN_SUCCESS', results: {} });
			vi.mocked(chrome.scripting.executeScript).mockResolvedValue([]);

			await import('../service-worker');

			// First message - should inject
			const sendResponse1 = vi.fn();
			await messageListener(
				{ type: 'SCAN_REQUEST', wcagLevel: 'wcag21aa' },
				{},
				sendResponse1
			);

			await vi.waitFor(() => {
				expect(chrome.scripting.executeScript).toHaveBeenCalledTimes(1);
			});

			// Second message to same tab - should not inject again
			const sendResponse2 = vi.fn();
			await messageListener(
				{ type: 'SCAN_REQUEST', wcagLevel: 'wcag21aa' },
				{},
				sendResponse2
			);

			await vi.waitFor(() => {
				expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(123, { type: 'PING' });
			});

			// Should still only have injected once
			expect(chrome.scripting.executeScript).toHaveBeenCalledTimes(1);
		});
	});

	describe('tab lifecycle', () => {
		it('should clear session storage on URL change', async () => {
			await import('../service-worker');

			// Simulate URL change
			tabUpdatedListeners[1](
				123,
				{ url: 'https://example.com/new-page' },
				{} as any
			);

			await vi.waitFor(() => {
				expect(chrome.storage.session.remove).toHaveBeenCalledWith('scanResults_123');
			});
		});

		it('should not clear storage if URL did not change', async () => {
			await import('../service-worker');

			// Simulate update without URL change
			tabUpdatedListeners[1](123, { status: 'complete' }, {} as any);

			expect(chrome.storage.session.remove).not.toHaveBeenCalled();
		});
	});

	describe('message types', () => {
		beforeEach(() => {
			vi.mocked(chrome.tabs.query).mockResolvedValue([{ id: 123 } as any]);
			vi.mocked(chrome.tabs.sendMessage)
				.mockResolvedValueOnce({ type: 'PONG' })
				.mockResolvedValueOnce({ type: 'HIGHLIGHT_SUCCESS' });
		});

		it('should forward HIGHLIGHT_ALL messages', async () => {
			await import('../service-worker');

			const sendResponse = vi.fn();
			await messageListener(
				{ type: 'HIGHLIGHT_ALL', results: { violations: [] } },
				{},
				sendResponse
			);

			await vi.waitFor(() => {
				expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(123, {
					type: 'HIGHLIGHT_ALL',
					results: { violations: [] },
				});
			});
		});

		it('should forward SCROLL_TO_ELEMENT messages', async () => {
			await import('../service-worker');

			const sendResponse = vi.fn();
			await messageListener(
				{ type: 'SCROLL_TO_ELEMENT', selector: '#test' },
				{},
				sendResponse
			);

			await vi.waitFor(() => {
				expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(123, {
					type: 'SCROLL_TO_ELEMENT',
					selector: '#test',
				});
			});
		});

		it('should forward CLEAR_HIGHLIGHT messages', async () => {
			await import('../service-worker');

			const sendResponse = vi.fn();
			await messageListener({ type: 'CLEAR_HIGHLIGHT' }, {}, sendResponse);

			await vi.waitFor(() => {
				expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(123, {
					type: 'CLEAR_HIGHLIGHT',
				});
			});
		});
	});
});
