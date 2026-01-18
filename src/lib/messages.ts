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

export interface UpdateHighlightVisibilityRequest {
	type: 'UPDATE_HIGHLIGHT_VISIBILITY';
	enabledSeverities: Severity[];
}

export type SidePanelMessage =
	| ScanRequest
	| HighlightAllRequest
	| ScrollToElementRequest
	| ClearHighlightRequest
	| UpdateHighlightVisibilityRequest;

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

export type ContentScriptMessage =
	| ScanSuccess
	| ScanError
	| HighlightSuccess
	| HighlightError
	| ContentScriptReady;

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
