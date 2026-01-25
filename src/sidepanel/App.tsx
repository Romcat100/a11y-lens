import { useState, useEffect, useCallback } from 'preact/hooks';
import { useScanner } from './hooks/useScanner';
import { useStorage } from './hooks/useStorage';
import { Header } from './components/Header';
import { WcagToggle } from './components/WcagToggle';
import { ScanButton } from './components/ScanButton';
import { SettingsPanel } from './components/SettingsPanel';
import { EmptyState } from './components/EmptyState';
import { SuccessState } from './components/SuccessState';
import { ResultsPanel } from './components/ResultsPanel';
import { UpgradeBanner } from './components/UpgradeBanner';
import type { WcagLevel, ContentScriptMessage } from '@/lib/messages';
import type { Severity } from '@/lib/types';
import { SEVERITY_ORDER } from '@/lib/types';

export function App() {
	const [wcagLevel, setWcagLevel] = useState<WcagLevel>('wcag21aa');
	const [showSettings, setShowSettings] = useState(false);
	const [enabledSeverities, setEnabledSeverities] = useState<Set<Severity>>(
		() => new Set(SEVERITY_ORDER)
	);
	const [hoveredSelector, setHoveredSelector] = useState<string | null>(null);
	const { state, scan, highlightElement, clearActiveGlow } = useScanner();
	const {
		scansRemaining,
		licenseKey,
		isPro,
		canScan,
		incrementScanCount,
		setLicenseKey,
		removeLicenseKey,
		isLoading,
		isValidating,
		activationLimit,
		activationUsage,
	} = useStorage();

	// Clear highlights on ALL tabs when side panel closes
	useEffect(() => {
		const handleVisibilityChange = async () => {
			if (document.visibilityState === 'hidden') {
				try {
					// Get all tabs, not just the active one
					const tabs = await chrome.tabs.query({});

					// Send clear message to each tab (will silently fail for tabs without content script)
					await Promise.allSettled(
						tabs
							.filter((tab) => tab.id !== undefined)
							.map((tab) => chrome.tabs.sendMessage(tab.id!, { type: 'CLEAR_HIGHLIGHT' }))
					);
				} catch (error) {
					// Silently fail
					console.error('[A11y Lens] Could not clear highlights:', error);
				}
			}
		};

		document.addEventListener('visibilitychange', handleVisibilityChange);

		return () => {
			document.removeEventListener('visibilitychange', handleVisibilityChange);
		};
	}, []);

	// Listen for hover events from content script
	useEffect(() => {
		const handleMessage = (message: ContentScriptMessage) => {
			if (message.type === 'ELEMENT_HOVERED') {
				setHoveredSelector(message.selector);
			} else if (message.type === 'ELEMENT_UNHOVERED') {
				setHoveredSelector(null);
			}
		};

		chrome.runtime.onMessage.addListener(handleMessage);
		return () => {
			chrome.runtime.onMessage.removeListener(handleMessage);
		};
	}, []);

	const handleScan = async () => {
		if (!canScan) return;
		await incrementScanCount();
		await scan(wcagLevel);
	};

	const handleToggleSeverity = useCallback(async (severity: Severity) => {
		const newEnabled = new Set(enabledSeverities);
		if (newEnabled.has(severity)) {
			newEnabled.delete(severity);
		} else {
			newEnabled.add(severity);
		}
		setEnabledSeverities(newEnabled);

		// Update highlights on the page
		try {
			await chrome.runtime.sendMessage({
				type: 'UPDATE_HIGHLIGHT_VISIBILITY',
				enabledSeverities: Array.from(newEnabled),
			});
		} catch (error) {
			console.error('[A11y Lens] Failed to update highlight visibility:', error);
		}
	}, [enabledSeverities]);

	const isScanning = state.status === 'scanning';
	const results = state.status === 'success' ? state.results : null;
	const hasViolations = results !== null && results.violations.length > 0;
	const scannedWcagLevel = state.scannedWcagLevel || wcagLevel;

	if (isLoading) {
		return (
			<div class="flex min-h-screen items-center justify-center bg-surface">
				<div class="h-6 w-6 animate-spin rounded-full border-2 border-primary-600 border-t-transparent"
				role="status"
				aria-label="Loading extension"
			/>
			</div>
		);
	}

	return (
		<div class="flex min-h-screen flex-col bg-surface p-4">
			<div class="flex-1">
				<Header
					scansRemaining={scansRemaining}
					isPro={isPro}
					onSettingsClick={() => setShowSettings(!showSettings)}
				/>

				{/* Settings Panel (expandable) */}
				{showSettings && (
					<div class="mb-4 animate-fadeIn">
						<SettingsPanel
							licenseKey={licenseKey}
							onLicenseKeyChange={setLicenseKey}
							onLicenseKeyRemove={removeLicenseKey}
							onClose={() => setShowSettings(false)}
							isPro={isPro}
							isValidating={isValidating}
							activationLimit={activationLimit}
							activationUsage={activationUsage}
						/>
					</div>
				)}

				{/* Upgrade Banner */}
				{!isPro && (
					<UpgradeBanner
						scansRemaining={scansRemaining}
						onUpgradeClick={() => {}}
					/>
				)}

				{/* WCAG Toggle */}
				<WcagToggle
					value={wcagLevel}
					onChange={setWcagLevel}
					disabled={isScanning}
				/>

				{/* Scan Button */}
				<ScanButton
					onClick={handleScan}
					isScanning={isScanning}
					disabled={!canScan}
				/>

				{/* Error State */}
				{state.status === 'error' && (
					<div class="mb-4 rounded-xl border border-critical/20 bg-critical/10 p-4">
						<p class="font-medium text-critical">Scan failed</p>
						<p class="mt-1 text-sm text-critical/80">{state.error}</p>
					</div>
				)}

				{/* Results */}
				{state.status === 'idle' && <EmptyState />}

				{results !== null && !hasViolations && (
					<SuccessState wcagLevel={scannedWcagLevel} />
				)}

				{results !== null && hasViolations && (
					<ResultsPanel
						results={results}
						onHighlight={highlightElement}
						onClearHighlight={clearActiveGlow}
						wcagLevel={scannedWcagLevel}
						enabledSeverities={enabledSeverities}
						onToggleSeverity={handleToggleSeverity}
						isPro={isPro}
						hoveredSelector={hoveredSelector}
					/>
				)}
			</div>

			{/* Footer */}
			<footer class="mt-8 border-t border-border pt-4 text-center text-xs text-text-tertiary">
				<a
					href="https://a11ylens.com/privacy-policy"
					target="_blank"
					rel="noopener noreferrer"
					class="hover:text-text-secondary underline"
				>
					Privacy
				</a>
				{' · '}
				<a
					href="https://a11ylens.com/terms-and-conditions"
					target="_blank"
					rel="noopener noreferrer"
					class="hover:text-text-secondary underline"
				>
					Terms
				</a>
			</footer>
		</div>
	);
}
