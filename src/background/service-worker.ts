/**
 * A11y Lens - Background Service Worker
 *
 * Responsibilities:
 * - Opens side panel when extension icon is clicked
 * - Routes messages between side panel and content script
 * - Injects content script when needed
 */

import type {
	SidePanelMessage,
	ContentScriptMessage,
	CaptureScreenshotsRequest,
	CaptureScreenshotsResponse,
	ElementBoundsResponse,
} from '@/lib/messages';

// Track which tabs have the content script injected
const injectedTabs = new Set<number>();

// Enable side panel to open on action click (also triggered by keyboard shortcut)
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

// Listen for messages from side panel
chrome.runtime.onMessage.addListener(
	(
		message: SidePanelMessage,
		_sender,
		sendResponse: (response: ContentScriptMessage | CaptureScreenshotsResponse) => void
	) => {
		// Handle screenshot capture specially (orchestrated in service worker)
		if (message.type === 'CAPTURE_SCREENSHOTS') {
			handleCaptureScreenshots(message, sendResponse);
		} else {
			handleMessage(message, sendResponse);
		}
		return true; // Keep channel open for async response
	}
);

async function handleMessage(
	message: SidePanelMessage,
	sendResponse: (response: ContentScriptMessage) => void
): Promise<void> {
	try {
		// Get the active tab
		const [tab] = await chrome.tabs.query({
			active: true,
			currentWindow: true,
		});

		if (!tab?.id) {
			sendResponse({
				type: 'SCAN_ERROR',
				error: 'No active tab found',
			});
			return;
		}

		// Ensure content script is injected
		await ensureContentScriptInjected(tab.id);

		// Forward message to content script
		const response = await chrome.tabs.sendMessage(tab.id, message);
		sendResponse(response);
	} catch (error) {
		const errorMessage =
			error instanceof Error ? error.message : 'Unknown error';
		sendResponse({
			type: 'SCAN_ERROR',
			error: errorMessage,
		});
	}
}

/**
 * Handle screenshot capture request - orchestrates capturing screenshots
 * of multiple elements by scrolling each into view and capturing the tab.
 */
async function handleCaptureScreenshots(
	message: CaptureScreenshotsRequest,
	sendResponse: (response: CaptureScreenshotsResponse) => void
): Promise<void> {
	const screenshots: Record<string, string> = {};
	const errors: Array<{ selector: string; error: string }> = [];
	const { selectors, padding } = message;

	try {
		const [tab] = await chrome.tabs.query({
			active: true,
			currentWindow: true,
		});

		if (!tab?.id || !tab.windowId) {
			sendResponse({
				type: 'CAPTURE_SCREENSHOTS_COMPLETE',
				screenshots,
				errors: [{ selector: '', error: 'No active tab found' }],
			});
			return;
		}

		await ensureContentScriptInjected(tab.id);

		// Process each selector sequentially
		let progressCount = 0;
		const total = selectors.length;

		for (const { selector, violationId, nodeIndex } of selectors) {
			const key = `${violationId}:${nodeIndex}`;

			// Send progress update
			chrome.runtime.sendMessage({
				type: 'SCREENSHOT_PROGRESS',
				current: progressCount,
				total,
				selector,
			}).catch(() => {
				// Ignore errors if no listener (e.g., sidepanel closed)
			});

			try {
				// 1. Get element bounds (this also scrolls element into view)
				const boundsResponse: ElementBoundsResponse = await chrome.tabs.sendMessage(
					tab.id,
					{ type: 'GET_ELEMENT_BOUNDS', selector }
				);

				if (!boundsResponse.success || !boundsResponse.bounds) {
					errors.push({
						selector,
						error: boundsResponse.error || 'Failed to get bounds',
					});
					progressCount++;
					continue;
				}

				// 2. Small delay for any rendering to settle
				await new Promise((resolve) => setTimeout(resolve, 50));

				// 3. Capture the visible tab
				const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
					format: 'png',
				});

				// 4. Crop the image to the element bounds + padding
				const croppedDataUrl = await cropImage(
					dataUrl,
					boundsResponse.bounds,
					padding
				);

				screenshots[key] = croppedDataUrl;
			} catch (error) {
				const errorMsg = error instanceof Error ? error.message : 'Capture failed';
				errors.push({ selector, error: errorMsg });
			}

			progressCount++;
		}

		sendResponse({
			type: 'CAPTURE_SCREENSHOTS_COMPLETE',
			screenshots,
			errors,
		});
	} catch (error) {
		sendResponse({
			type: 'CAPTURE_SCREENSHOTS_COMPLETE',
			screenshots,
			errors: [
				{
					selector: '',
					error: error instanceof Error ? error.message : 'Unknown error',
				},
			],
		});
	}
}

/**
 * Crop an image data URL to specified bounds with padding.
 * Uses OffscreenCanvas which is available in service workers.
 */
async function cropImage(
	dataUrl: string,
	bounds: NonNullable<ElementBoundsResponse['bounds']>,
	padding: number
): Promise<string> {
	// Calculate crop area with padding, clamped to viewport
	const cropX = Math.max(0, bounds.left - padding);
	const cropY = Math.max(0, bounds.top - padding);
	const cropWidth = Math.min(
		bounds.width + padding * 2,
		bounds.viewportWidth - cropX
	);
	const cropHeight = Math.min(
		bounds.height + padding * 2,
		bounds.viewportHeight - cropY
	);

	// Fetch the image as a blob
	const response = await fetch(dataUrl);
	const blob = await response.blob();
	const imageBitmap = await createImageBitmap(blob);

	// Account for device pixel ratio (screenshot is in device pixels)
	const dpr = imageBitmap.width / bounds.viewportWidth;

	// Create offscreen canvas for cropping
	const canvas = new OffscreenCanvas(
		Math.round(cropWidth * dpr),
		Math.round(cropHeight * dpr)
	);
	const ctx = canvas.getContext('2d');
	if (!ctx) {
		throw new Error('Could not get canvas context');
	}

	// Draw the cropped region
	ctx.drawImage(
		imageBitmap,
		Math.round(cropX * dpr),
		Math.round(cropY * dpr),
		Math.round(cropWidth * dpr),
		Math.round(cropHeight * dpr),
		0,
		0,
		Math.round(cropWidth * dpr),
		Math.round(cropHeight * dpr)
	);

	// Convert to blob and then to data URL
	const croppedBlob = await canvas.convertToBlob({ type: 'image/png' });

	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onloadend = () => resolve(reader.result as string);
		reader.onerror = reject;
		reader.readAsDataURL(croppedBlob);
	});
}

async function ensureContentScriptInjected(tabId: number): Promise<void> {
	if (injectedTabs.has(tabId)) {
		return;
	}

	try {
		// Check if content script is already running
		await chrome.tabs.sendMessage(tabId, { type: 'PING' });
		injectedTabs.add(tabId);
	} catch {
		// Content script not running, inject it into main frame only
		await chrome.scripting.executeScript({
			target: { tabId, allFrames: false },
			files: ['content/content-script.js'],
		});
		injectedTabs.add(tabId);
	}
}

// Clean up when tabs are closed
chrome.tabs.onRemoved.addListener((tabId) => {
	injectedTabs.delete(tabId);
});

// Clean up when tab navigates to a new page
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
	if (changeInfo.status === 'loading') {
		injectedTabs.delete(tabId);
	}
});

// Clear session storage when navigating (for scan results)
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo) => {
	if (changeInfo.url) {
		// URL changed, clear stored scan results for this tab
		await chrome.storage.session.remove(`scanResults_${tabId}`);
	}
});
