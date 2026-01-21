/**
 * A11y Lens - Content Script
 *
 * Runs in the context of web pages.
 * Responsibilities:
 * - Execute axe-core accessibility scans
 * - Highlight all violations with severity-colored outlines
 * - Scroll to specific elements when clicked
 */

import axe from 'axe-core';
import type {
	SidePanelMessage,
	ContentScriptMessage,
	WcagLevel,
	ElementBoundsResponse,
} from '@/lib/messages';
import type { AxeResults } from 'axe-core';
import type { Severity } from '@/lib/types';

// All highlight overlays currently on the page
const highlightOverlays: HTMLElement[] = [];
const SEVERITY_COLORS: Record<Severity, string> = {
	critical: 'oklch(0.55 0.22 25)', // red
	serious: 'oklch(0.62 0.20 65)', // orange
	moderate: 'oklch(0.58 0.16 80)', // amber
	minor: 'oklch(0.55 0.02 250)', // gray
};

// WCAG tag mapping
const WCAG_TAGS: Record<WcagLevel, string[]> = {
	wcag21aa: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
	wcag22aa: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
};

// Listen for messages from service worker
chrome.runtime.onMessage.addListener(
	(
		message: SidePanelMessage | { type: 'PING' },
		_sender,
		sendResponse: (response: ContentScriptMessage | ElementBoundsResponse | { type: 'PONG' }) => void
	) => {
		if (message.type === 'PING') {
			sendResponse({ type: 'PONG' });
			return;
		}

		handleMessage(message, sendResponse);
		return true; // Keep channel open for async response
	}
);

async function handleMessage(
	message: SidePanelMessage,
	sendResponse: (response: ContentScriptMessage | ElementBoundsResponse) => void
): Promise<void> {
	switch (message.type) {
		case 'SCAN_REQUEST':
			await handleScan(message.wcagLevel, sendResponse);
			break;

		case 'HIGHLIGHT_ALL':
			handleHighlightAll(message.results, sendResponse);
			break;

		case 'SCROLL_TO_ELEMENT':
			handleScrollToElement(message.selector, sendResponse);
			break;

		case 'CLEAR_HIGHLIGHT':
			clearAllHighlights();
			sendResponse({ type: 'HIGHLIGHT_SUCCESS' });
			break;

		case 'UPDATE_HIGHLIGHT_VISIBILITY':
			handleUpdateVisibility(message.enabledSeverities, sendResponse);
			break;

		case 'GET_ELEMENT_BOUNDS':
			await handleGetElementBounds(message.selector, sendResponse);
			break;
	}
}

async function handleScan(
	wcagLevel: WcagLevel,
	sendResponse: (response: ContentScriptMessage) => void
): Promise<void> {
	try {
		// Clear any existing highlights before scanning to avoid affecting results
		clearAllHighlights();

		const results = await axe.run(document, {
			runOnly: {
				type: 'tag',
				values: WCAG_TAGS[wcagLevel],
			},
			resultTypes: ['violations'],
			iframes: true,
			elementRef: false, // Don't include element references (can't serialize)
		});

		sendResponse({
			type: 'SCAN_SUCCESS',
			results,
		});
	} catch (error) {
		sendResponse({
			type: 'SCAN_ERROR',
			error: error instanceof Error ? error.message : 'Scan failed',
		});
	}
}

function handleHighlightAll(
	results: AxeResults,
	sendResponse: (response: ContentScriptMessage) => void
): void {
	try {
		// Clear existing highlights first
		clearAllHighlights();

		// Create highlights for all violations
		for (const violation of results.violations) {
			const severity = violation.impact ?? 'minor';

			for (const node of violation.nodes) {
				const selector = node.target[0];
				if (typeof selector !== 'string') continue;

				const element = document.querySelector(selector);
				if (!element) continue;

				const overlay = createHighlightOverlay(element, severity, selector);
				highlightOverlays.push(overlay);
				document.body.appendChild(overlay);
			}
		}

		sendResponse({ type: 'HIGHLIGHT_SUCCESS' });
	} catch (error) {
		sendResponse({
			type: 'HIGHLIGHT_ERROR',
			error: error instanceof Error ? error.message : 'Highlight all failed',
		});
	}
}

function handleScrollToElement(
	selector: string,
	sendResponse: (response: ContentScriptMessage) => void
): void {
	try {
		const element = document.querySelector(selector);
		if (!element) {
			sendResponse({
				type: 'HIGHLIGHT_ERROR',
				error: `Element not found: ${selector}`,
			});
			return;
		}

		// Find the target overlay
		const targetOverlay = highlightOverlays.find(
			(overlay) => overlay.dataset.selector === selector
		);

		// If clicking the already-active element, toggle it off
		if (targetOverlay?.classList.contains('a11y-lens-active')) {
			targetOverlay.classList.remove('a11y-lens-active');
			sendResponse({ type: 'HIGHLIGHT_SUCCESS' });
			return;
		}

		// Remove glow from all overlays
		for (const overlay of highlightOverlays) {
			overlay.classList.remove('a11y-lens-active');
		}

		// Add glow to the clicked overlay
		if (targetOverlay) {
			targetOverlay.classList.add('a11y-lens-active');
		}

		// Scroll element into view
		element.scrollIntoView({
			behavior: 'smooth',
			block: 'center',
			inline: 'center',
		});

		sendResponse({ type: 'HIGHLIGHT_SUCCESS' });
	} catch (error) {
		sendResponse({
			type: 'HIGHLIGHT_ERROR',
			error: error instanceof Error ? error.message : 'Scroll failed',
		});
	}
}

function handleUpdateVisibility(
	enabledSeverities: Severity[],
	sendResponse: (response: ContentScriptMessage) => void
): void {
	try {
		const enabledSet = new Set(enabledSeverities);

		for (const overlay of highlightOverlays) {
			// Clear any active glow when toggling filters
			overlay.classList.remove('a11y-lens-active');

			const severity = overlay.dataset.severity as Severity;
			if (enabledSet.has(severity)) {
				overlay.style.display = '';
			} else {
				overlay.style.display = 'none';
			}
		}

		sendResponse({ type: 'HIGHLIGHT_SUCCESS' });
	} catch (error) {
		sendResponse({
			type: 'HIGHLIGHT_ERROR',
			error: error instanceof Error ? error.message : 'Update visibility failed',
		});
	}
}

async function handleGetElementBounds(
	selector: string,
	sendResponse: (response: ElementBoundsResponse) => void
): Promise<void> {
	try {
		const element = document.querySelector(selector);
		if (!element) {
			sendResponse({
				type: 'ELEMENT_BOUNDS_RESULT',
				success: false,
				error: `Element not found: ${selector}`,
			});
			return;
		}

		// Scroll element into view (instant for faster capture)
		element.scrollIntoView({
			behavior: 'instant',
			block: 'center',
			inline: 'center',
		});

		// Small delay to ensure scroll and any layout shifts complete
		await new Promise((resolve) => setTimeout(resolve, 100));

		// Get element bounds relative to viewport
		const rect = element.getBoundingClientRect();

		sendResponse({
			type: 'ELEMENT_BOUNDS_RESULT',
			success: true,
			bounds: {
				top: rect.top,
				left: rect.left,
				width: rect.width,
				height: rect.height,
				viewportWidth: window.innerWidth,
				viewportHeight: window.innerHeight,
			},
		});
	} catch (error) {
		sendResponse({
			type: 'ELEMENT_BOUNDS_RESULT',
			success: false,
			error: error instanceof Error ? error.message : 'Failed to get element bounds',
		});
	}
}

function createHighlightOverlay(
	element: Element,
	severity: Severity,
	selector: string
): HTMLElement {
	const rect = element.getBoundingClientRect();
	const scrollX = window.scrollX;
	const scrollY = window.scrollY;
	const color = SEVERITY_COLORS[severity];

	const overlay = document.createElement('div');
	overlay.className = 'a11y-lens-highlight';
	overlay.dataset.severity = severity;
	overlay.dataset.selector = selector;
	// Use max z-index to ensure highlights appear above all page content
	// This is the standard approach used by other accessibility tools
	overlay.style.cssText = `
		position: absolute;
		top: ${rect.top + scrollY - 4}px;
		left: ${rect.left + scrollX - 4}px;
		width: ${rect.width + 8}px;
		height: ${rect.height + 8}px;
		border: 4px solid ${color};
		border-radius: 4px;
		background: transparent;
		pointer-events: none;
		z-index: 2147483647;
		box-sizing: border-box;
		--highlight-color: ${color};
	`;

	return overlay;
}

function clearAllHighlights(): void {
	for (const overlay of highlightOverlays) {
		overlay.remove();
	}
	highlightOverlays.length = 0;
}

// Inject CSS for active/focus glow effect
const style = document.createElement('style');
style.textContent = `
	.a11y-lens-active {
		box-shadow: 0 0 0 4px var(--highlight-color), 0 0 16px 4px var(--highlight-color) !important;
	}
`;
document.head.appendChild(style);

// Update highlight positions on scroll/resize
function updateAllHighlightPositions(): void {
	for (const overlay of highlightOverlays) {
		const selector = overlay.dataset.selector;
		if (!selector) continue;

		const element = document.querySelector(selector);
		if (!element) continue;

		const rect = element.getBoundingClientRect();
		overlay.style.top = `${rect.top + window.scrollY - 4}px`;
		overlay.style.left = `${rect.left + window.scrollX - 4}px`;
		overlay.style.width = `${rect.width + 8}px`;
		overlay.style.height = `${rect.height + 8}px`;
	}
}

// Debounce helper for scroll/resize events
// Using a very short delay (16ms ~= 1 frame at 60fps) for performance
function debounce<T extends (...args: unknown[]) => void>(
	fn: T,
	delay: number
): (...args: Parameters<T>) => void {
	let timeoutId: number | undefined;
	return function (...args: Parameters<T>) {
		if (timeoutId !== undefined) {
			clearTimeout(timeoutId);
		}
		timeoutId = window.setTimeout(() => fn(...args), delay);
	};
}

const debouncedUpdatePositions = debounce(updateAllHighlightPositions, 16);

// Smart update handler: only debounce when there are 100+ overlays
function handlePositionUpdate(): void {
	if (highlightOverlays.length >= 100) {
		debouncedUpdatePositions();
	} else {
		updateAllHighlightPositions();
	}
}

window.addEventListener('scroll', handlePositionUpdate, { passive: true });
window.addEventListener('resize', handlePositionUpdate, { passive: true });

console.log('[A11y Lens] Content script loaded');
