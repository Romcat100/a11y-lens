/**
 * A11y Lens - Background Service Worker
 *
 * Responsibilities:
 * - Opens side panel when extension icon is clicked
 * - Routes messages between side panel and content script
 * - Injects content script when needed
 */

import type { SidePanelMessage, ContentScriptMessage } from '@/lib/messages';

// Track which tabs have the content script injected
const injectedTabs = new Set<number>();

// Enable side panel to open on action click (also triggered by keyboard shortcut)
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

// Listen for messages from side panel
chrome.runtime.onMessage.addListener(
	(
		message: SidePanelMessage,
		_sender,
		sendResponse: (response: ContentScriptMessage) => void
	) => {
		handleMessage(message, sendResponse);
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
