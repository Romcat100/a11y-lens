import { useState, useCallback, useRef } from 'preact/hooks';
import type { AxeResults } from 'axe-core';
import type { ScreenshotMap } from '@/lib/types';
import type { CaptureScreenshotsResponse } from '@/lib/messages';
import { isScreenshotProgressUpdate } from '@/lib/messages';

export interface ScreenshotCaptureState {
	isCapturing: boolean;
	progress: number;
	total: number;
	errors: Array<{ selector: string; error: string }>;
}

export interface UseScreenshotCapture {
	state: ScreenshotCaptureState;
	captureScreenshots: (results: AxeResults, padding?: number) => Promise<ScreenshotMap>;
	reset: () => void;
}

const initialState: ScreenshotCaptureState = {
	isCapturing: false,
	progress: 0,
	total: 0,
	errors: [],
};

export function useScreenshotCapture(): UseScreenshotCapture {
	const [state, setState] = useState<ScreenshotCaptureState>(initialState);
	const listenerRef = useRef<((message: unknown) => void) | null>(null);

	const captureScreenshots = useCallback(
		async (results: AxeResults, padding: number = 75): Promise<ScreenshotMap> => {
			// Build list of all selectors to capture
			const selectors: Array<{
				selector: string;
				violationId: string;
				nodeIndex: number;
			}> = [];

			for (const violation of results.violations) {
				for (let i = 0; i < violation.nodes.length; i++) {
					const node = violation.nodes[i];
					if (!node) continue;
					const selector = node.target[0];
					if (typeof selector === 'string') {
						selectors.push({
							selector,
							violationId: violation.id,
							nodeIndex: i,
						});
					}
				}
			}

			if (selectors.length === 0) {
				return {};
			}

			setState({
				isCapturing: true,
				progress: 0,
				total: selectors.length,
				errors: [],
			});

			// Set up progress listener
			const progressListener = (message: unknown): void => {
				if (isScreenshotProgressUpdate(message)) {
					setState((prev) => ({
						...prev,
						progress: message.current,
					}));
				}
			};
			listenerRef.current = progressListener;
			chrome.runtime.onMessage.addListener(progressListener);

			try {
				const response: CaptureScreenshotsResponse = await chrome.runtime.sendMessage({
					type: 'CAPTURE_SCREENSHOTS',
					selectors,
					padding,
				});

				// Remove progress listener
				if (listenerRef.current) {
					chrome.runtime.onMessage.removeListener(listenerRef.current);
					listenerRef.current = null;
				}

				if (response.type === 'CAPTURE_SCREENSHOTS_COMPLETE') {
					setState((prev) => ({
						...prev,
						isCapturing: false,
						progress: selectors.length,
						errors: response.errors,
					}));

					return response.screenshots;
				}

				throw new Error('Unexpected response type');
			} catch (error) {
				// Remove progress listener on error
				if (listenerRef.current) {
					chrome.runtime.onMessage.removeListener(listenerRef.current);
					listenerRef.current = null;
				}

				setState((prev) => ({
					...prev,
					isCapturing: false,
					errors: [
						{
							selector: '',
							error: error instanceof Error ? error.message : 'Capture failed',
						},
					],
				}));

				return {};
			}
		},
		[]
	);

	const reset = useCallback(() => {
		setState(initialState);
	}, []);

	return { state, captureScreenshots, reset };
}
