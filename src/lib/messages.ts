/**
 * Type-safe message definitions for extension communication.
 *
 * Flow:
 * Side Panel -> Service Worker -> Content Script
 * Content Script -> Service Worker -> Side Panel
 */

import type { AxeResults } from 'axe-core';
import type { Severity } from './types';

// WCAG conformance levels we support
export type WcagLevel = 'wcag21aa' | 'wcag22aa';

// Messages from Side Panel to Service Worker
export interface ScanRequest {
	type: 'SCAN_REQUEST';
	wcagLevel: WcagLevel;
}

export interface HighlightAllRequest {
	type: 'HIGHLIGHT_ALL';
	results: AxeResults;
}

export interface ScrollToElementRequest {
	type: 'SCROLL_TO_ELEMENT';
	selector: string;
}

export interface ClearHighlightRequest {
	type: 'CLEAR_HIGHLIGHT';
}

export interface ClearActiveGlowRequest {
	type: 'CLEAR_ACTIVE_GLOW';
}

export interface UpdateHighlightVisibilityRequest {
	type: 'UPDATE_HIGHLIGHT_VISIBILITY';
	enabledSeverities: Severity[];
}

// Screenshot capture request - Side Panel to Service Worker
export interface CaptureScreenshotsRequest {
	type: 'CAPTURE_SCREENSHOTS';
	selectors: Array<{
		selector: string;
		violationId: string;
		nodeIndex: number;
	}>;
	padding: number;
}

// Get element bounds request - Service Worker to Content Script
export interface GetElementBoundsRequest {
	type: 'GET_ELEMENT_BOUNDS';
	selector: string;
}

export type SidePanelMessage =
	| ScanRequest
	| HighlightAllRequest
	| ScrollToElementRequest
	| ClearHighlightRequest
	| ClearActiveGlowRequest
	| UpdateHighlightVisibilityRequest
	| CaptureScreenshotsRequest
	| GetElementBoundsRequest;

// Messages from Content Script to Service Worker (responses)
export interface ScanSuccess {
	type: 'SCAN_SUCCESS';
	results: AxeResults;
}

export interface ScanError {
	type: 'SCAN_ERROR';
	error: string;
}

export interface HighlightSuccess {
	type: 'HIGHLIGHT_SUCCESS';
}

export interface HighlightError {
	type: 'HIGHLIGHT_ERROR';
	error: string;
}

export interface ContentScriptReady {
	type: 'CONTENT_SCRIPT_READY';
}

// Element bounds response - Content Script to Service Worker
export interface ElementBoundsResponse {
	type: 'ELEMENT_BOUNDS_RESULT';
	success: boolean;
	bounds?: {
		top: number;
		left: number;
		width: number;
		height: number;
		viewportWidth: number;
		viewportHeight: number;
	};
	error?: string;
}

// Screenshot capture complete - Service Worker to Side Panel
export interface CaptureScreenshotsResponse {
	type: 'CAPTURE_SCREENSHOTS_COMPLETE';
	screenshots: Record<string, string>; // "violationId:nodeIndex" → dataUrl
	errors: Array<{ selector: string; error: string }>;
}

// Screenshot progress update - Service Worker to Side Panel
export interface ScreenshotProgressUpdate {
	type: 'SCREENSHOT_PROGRESS';
	current: number;
	total: number;
	selector: string;
}

// Hover notification - Content Script to Side Panel (via service worker)
export interface ElementHovered {
	type: 'ELEMENT_HOVERED';
	selector: string;
}

export interface ElementUnhovered {
	type: 'ELEMENT_UNHOVERED';
}

export type ContentScriptMessage =
	| ScanSuccess
	| ScanError
	| HighlightSuccess
	| HighlightError
	| ContentScriptReady
	| ElementBoundsResponse
	| ElementHovered
	| ElementUnhovered;

// All message types
export type ExtensionMessage = SidePanelMessage | ContentScriptMessage;

// Helper to create typed messages
export function createMessage<T extends ExtensionMessage>(message: T): T {
	return message;
}

// Type guard helpers
export function isScanSuccess(msg: unknown): msg is ScanSuccess {
	return (msg as ScanSuccess)?.type === 'SCAN_SUCCESS';
}

export function isScanError(msg: unknown): msg is ScanError {
	return (msg as ScanError)?.type === 'SCAN_ERROR';
}

export function isElementBoundsResponse(msg: unknown): msg is ElementBoundsResponse {
	return (msg as ElementBoundsResponse)?.type === 'ELEMENT_BOUNDS_RESULT';
}

export function isCaptureScreenshotsResponse(msg: unknown): msg is CaptureScreenshotsResponse {
	return (msg as CaptureScreenshotsResponse)?.type === 'CAPTURE_SCREENSHOTS_COMPLETE';
}

export function isScreenshotProgressUpdate(msg: unknown): msg is ScreenshotProgressUpdate {
	return (msg as ScreenshotProgressUpdate)?.type === 'SCREENSHOT_PROGRESS';
}
