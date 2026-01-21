import { useEffect, useRef, useState } from 'preact/hooks';
import type { AxeResults } from 'axe-core';
import type { Severity, ScreenshotMap } from '@/lib/types';
import type { BrandingOptions } from '@/lib/export/exportUtils';
import { SEVERITY_ORDER } from '@/lib/types';
import { exportToHTML } from '@/lib/export/exportToHTML';
import { exportToPDF } from '@/lib/export/exportToPDF';
import { exportToJSON } from '@/lib/export/exportToJSON';
import { useExportSettings } from '../hooks/useExportSettings';
import { useScreenshotCapture } from '../hooks/useScreenshotCapture';
import { ColorPicker } from './ColorPicker';
import { LogoUpload } from './LogoUpload';

interface ExportModalProps {
	isOpen: boolean;
	onClose: () => void;
	results: AxeResults;
	wcagLevel: string;
	pageTitle: string;
	enabledSeverities: Set<Severity>;
	onExportSuccess: () => void;
}

type ExportFormat = 'html' | 'pdf' | 'json';

export function ExportModal({
	isOpen,
	onClose,
	results,
	wcagLevel,
	pageTitle,
	enabledSeverities,
	onExportSuccess,
}: ExportModalProps) {
	const {
		settings,
		isLoading,
		updateSettings,
		checkAndResetForNewUrl,
		uploadLogo,
		removeLogo,
	} = useExportSettings();

	const { state: screenshotState, captureScreenshots, reset: resetScreenshots } = useScreenshotCapture();

	const modalRef = useRef<HTMLDivElement>(null);
	const closeButtonRef = useRef<HTMLButtonElement>(null);
	const [isExporting, setIsExporting] = useState(false);

	// Check if we should show the severity filter option
	const allSeveritiesEnabled = SEVERITY_ORDER.every((s) => enabledSeverities.has(s));

	// Check for URL change and reset report name if needed
	useEffect(() => {
		if (isOpen && results.url) {
			checkAndResetForNewUrl(results.url);
		}
	}, [isOpen, results.url, checkAndResetForNewUrl]);

	// Focus trap and escape key handling
	useEffect(() => {
		if (!isOpen) return;

		// Focus the close button when modal opens
		closeButtonRef.current?.focus();

		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				onClose();
			}

			// Focus trap
			if (e.key === 'Tab' && modalRef.current) {
				const focusableElements = modalRef.current.querySelectorAll<HTMLElement>(
					'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
				);
				const firstElement = focusableElements[0];
				const lastElement = focusableElements[focusableElements.length - 1];

				if (e.shiftKey && document.activeElement === firstElement) {
					e.preventDefault();
					lastElement?.focus();
				} else if (!e.shiftKey && document.activeElement === lastElement) {
					e.preventDefault();
					firstElement?.focus();
				}
			}
		};

		document.addEventListener('keydown', handleKeyDown);
		return () => document.removeEventListener('keydown', handleKeyDown);
	}, [isOpen, onClose]);

	// Filter results if severity filter is enabled
	const getFilteredResults = (): AxeResults => {
		if (!settings.applySeverityFilters || allSeveritiesEnabled) {
			return results;
		}

		return {
			...results,
			violations: results.violations.filter((v) =>
				enabledSeverities.has((v.impact || 'minor') as Severity)
			),
		};
	};

	const handleExport = async (format: ExportFormat) => {
		setIsExporting(true);

		try {
			const filteredResults = getFilteredResults();

			// Capture screenshots if enabled
			let screenshots: ScreenshotMap | undefined;
			if (settings.includeScreenshots) {
				screenshots = await captureScreenshots(filteredResults);
			}

			const branding: BrandingOptions = {
				companyName: settings.companyName || undefined,
				logoDataUrl: settings.logoDataUrl || undefined,
				primaryColor: settings.primaryColor || undefined,
				reportTitle: settings.reportName || undefined,
				screenshots,
			};

			// Update lastScannedUrl
			if (results.url) {
				await updateSettings({ lastScannedUrl: results.url });
			}

			switch (format) {
				case 'html':
					exportToHTML(filteredResults, wcagLevel, pageTitle, branding);
					break;
				case 'pdf':
					exportToPDF(filteredResults, wcagLevel, pageTitle, branding);
					break;
				case 'json':
					exportToJSON(filteredResults, wcagLevel, pageTitle, branding);
					break;
			}

			// Reset screenshot state after successful export
			resetScreenshots();

			onExportSuccess();
			onClose();
		} catch (error) {
			console.error('[A11y Lens] Export failed:', error);
			alert('Export failed. Please try again.');
			resetScreenshots();
		} finally {
			setIsExporting(false);
		}
	};

	if (!isOpen) return null;

	return (
		<div
			class="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
			role="dialog"
			aria-modal="true"
			aria-labelledby="export-modal-title"
			onClick={(e) => {
				if (e.target === e.currentTarget) onClose();
			}}
		>
			<div
				ref={modalRef}
				class="mx-4 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg bg-surface shadow-xl"
			>
				{/* Header */}
				<div class="flex items-center justify-between border-b border-border px-4 py-3">
					<h2 id="export-modal-title" class="text-lg font-semibold text-text">
						Export Report
					</h2>
					<button
						ref={closeButtonRef}
						type="button"
						onClick={onClose}
						class="rounded-md p-1 text-text-secondary transition-colors hover:bg-surface-sunken hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600"
						aria-label="Close"
					>
						<svg
							class="h-5 w-5"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							aria-hidden="true"
						>
							<path d="M18 6L6 18M6 6l12 12" stroke-linecap="round" />
						</svg>
					</button>
				</div>

				{/* Body */}
				<div class="space-y-5 p-4">
					{isLoading ? (
						<div class="flex items-center justify-center py-8">
							<div class="h-6 w-6 animate-spin rounded-full border-2 border-primary-600 border-t-transparent" />
						</div>
					) : (
						<>
							{/* Company Name */}
							<div class="space-y-1.5">
								<label
									htmlFor="company-name"
									class="block text-sm font-medium text-text"
								>
									Company Name
								</label>
								<input
									type="text"
									id="company-name"
									value={settings.companyName}
									onInput={(e) => updateSettings({ companyName: (e.target as HTMLInputElement).value })}
									placeholder="Optional"
									class="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text placeholder:text-text-tertiary focus:border-primary-600 focus:outline-none focus:ring-1 focus:ring-primary-600"
								/>
							</div>

							{/* Logo Upload */}
							<LogoUpload
								logoDataUrl={settings.logoDataUrl}
								onUpload={uploadLogo}
								onRemove={removeLogo}
							/>

							{/* Header Color */}
							<ColorPicker
								id="header-color"
								label="Header Color"
								value={settings.primaryColor}
								onChange={(color) => updateSettings({ primaryColor: color })}
							/>

							{/* Report Title */}
							<div class="space-y-1.5">
								<label
									htmlFor="report-name"
									class="block text-sm font-medium text-text"
								>
									Report Title
								</label>
								<input
									type="text"
									id="report-name"
									value={settings.reportName}
									onInput={(e) => updateSettings({ reportName: (e.target as HTMLInputElement).value })}
									placeholder="Accessibility Scan Report"
									class="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text placeholder:text-text-tertiary focus:border-primary-600 focus:outline-none focus:ring-1 focus:ring-primary-600"
								/>
							</div>

							{/* Severity Filter Option - only show if not all severities are enabled */}
							{!allSeveritiesEnabled && (
								<div class="space-y-1.5">
									<label class="flex items-start gap-2.5">
										<input
											type="checkbox"
											checked={settings.applySeverityFilters}
											onChange={(e) => updateSettings({ applySeverityFilters: (e.target as HTMLInputElement).checked })}
											class="mt-0.5 h-4 w-4 rounded border-border text-primary-600 focus:ring-2 focus:ring-primary-600 focus:ring-offset-2"
										/>
										<span class="text-sm text-text">
											Only include filtered severities
											<span class="ml-1 text-text-secondary">
												({SEVERITY_ORDER.filter(s => enabledSeverities.has(s)).map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(', ')})
											</span>
										</span>
									</label>
								</div>
							)}

							{/* Include Screenshots Option */}
							<div class="space-y-1.5">
								<label class="flex items-start gap-2.5">
									<input
										type="checkbox"
										checked={settings.includeScreenshots}
										onChange={(e) => updateSettings({ includeScreenshots: (e.target as HTMLInputElement).checked })}
										class="mt-0.5 h-4 w-4 rounded border-border text-primary-600 focus:ring-2 focus:ring-primary-600 focus:ring-offset-2"
									/>
									<span class="text-sm text-text">
										Include element screenshots
										<span class="block text-text-secondary">
											Capture visual context for each violation
										</span>
									</span>
								</label>
							</div>
						</>
					)}
				</div>

				{/* Footer - Export Buttons or Progress */}
				<div class="border-t border-border p-4">
					{screenshotState.isCapturing ? (
						<div class="space-y-3" role="status" aria-live="polite">
							<div class="flex items-center justify-between text-sm">
								<span class="font-medium text-text">Capturing screenshots...</span>
								<span class="text-text-secondary">
									{screenshotState.progress} / {screenshotState.total}
								</span>
							</div>
							<div class="h-2 overflow-hidden rounded-full bg-surface-sunken">
								<div
									class="h-full rounded-full bg-primary-600 transition-all duration-300"
									style={{ width: `${(screenshotState.progress / screenshotState.total) * 100}%` }}
								/>
							</div>
						</div>
					) : (
						<>
							<p class="mb-3 text-sm font-medium text-text">Export as:</p>
							<div class="flex gap-2">
								<button
									type="button"
									onClick={() => handleExport('html')}
									disabled={isLoading || isExporting}
									class="flex-1 rounded-md bg-primary-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 disabled:opacity-50"
								>
									HTML
								</button>
								<button
									type="button"
									onClick={() => handleExport('pdf')}
									disabled={isLoading || isExporting}
									class="flex-1 rounded-md bg-primary-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 disabled:opacity-50"
								>
									PDF
								</button>
								<button
									type="button"
									onClick={() => handleExport('json')}
									disabled={isLoading || isExporting}
									class="flex-1 rounded-md bg-primary-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 disabled:opacity-50"
								>
									JSON
								</button>
							</div>
						</>
					)}
				</div>
			</div>
		</div>
	);
}
