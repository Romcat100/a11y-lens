import { useState, useCallback } from 'preact/hooks';
import type { AxeResults } from 'axe-core';
import type {
	WcagLevel,
	ScanRequest,
	ContentScriptMessage,
} from '@/lib/messages';

export interface ScanState {
	status: 'idle' | 'scanning' | 'success' | 'error';
	results: AxeResults | null;
	error: string | null;
	scannedWcagLevel: WcagLevel | null;
}

export interface UseScanner {
	state: ScanState;
	scan: (wcagLevel: WcagLevel) => Promise<void>;
	highlightElement: (selector: string) => Promise<void>;
	clearHighlight: () => Promise<void>;
	clearActiveGlow: () => Promise<void>;
	clearResults: () => void;
}

export function useScanner(): UseScanner {
	const [state, setState] = useState<ScanState>({
		status: 'idle',
		results: null,
		error: null,
		scannedWcagLevel: null,
	});

	const scan = useCallback(async (wcagLevel: WcagLevel): Promise<void> => {
		setState({ status: 'scanning', results: null, error: null, scannedWcagLevel: null });

		try {
			const message: ScanRequest = {
				type: 'SCAN_REQUEST',
				wcagLevel,
			};

			const response = await chrome.runtime.sendMessage<
				ScanRequest,
				ContentScriptMessage
			>(message);

			if (response.type === 'SCAN_SUCCESS') {
				setState({
					status: 'success',
					results: response.results,
					error: null,
					scannedWcagLevel: wcagLevel,
				});

				// Highlight all violations on the page
				await chrome.runtime.sendMessage({
					type: 'HIGHLIGHT_ALL',
					results: response.results,
				});
			} else if (response.type === 'SCAN_ERROR') {
				setState({
					status: 'error',
					results: null,
					error: response.error,
					scannedWcagLevel: null,
				});
			}
		} catch (error) {
			setState({
				status: 'error',
				results: null,
				error: error instanceof Error ? error.message : 'Scan failed',
				scannedWcagLevel: null,
			});
		}
	}, []);

	const highlightElement = useCallback(
		async (selector: string): Promise<void> => {
			try {
				await chrome.runtime.sendMessage({
					type: 'SCROLL_TO_ELEMENT',
					selector,
				});
			} catch (error) {
				console.error('[A11y Lens] Failed to scroll to element:', error);
			}
		},
		[]
	);

	const clearHighlight = useCallback(async (): Promise<void> => {
		try {
			await chrome.runtime.sendMessage({ type: 'CLEAR_HIGHLIGHT' });
		} catch (error) {
			console.error('[A11y Lens] Failed to clear highlight:', error);
		}
	}, []);

	const clearActiveGlow = useCallback(async (): Promise<void> => {
		try {
			await chrome.runtime.sendMessage({ type: 'CLEAR_ACTIVE_GLOW' });
		} catch (error) {
			console.error('[A11y Lens] Failed to clear active glow:', error);
		}
	}, []);

	const clearResults = useCallback((): void => {
		setState({ status: 'idle', results: null, error: null, scannedWcagLevel: null });
	}, []);

	return { state, scan, highlightElement, clearHighlight, clearActiveGlow, clearResults };
}
