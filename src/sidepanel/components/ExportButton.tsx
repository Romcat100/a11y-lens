import {useState, useRef, useEffect} from 'preact/hooks';
import type {AxeResults} from 'axe-core';
import type {Severity} from '@/lib/types';
import {exportToHTML} from '@/lib/export/exportToHTML';
import {exportToPDF} from '@/lib/export/exportToPDF';
import {exportToJSON} from '@/lib/export/exportToJSON';
import {ExportModal} from './ExportModal';

interface ExportButtonProps {
	results: AxeResults;
	wcagLevel: string;
	isPro?: boolean;
	enabledSeverities?: Set<Severity>;
}

type ExportFormat = 'html' | 'pdf' | 'json';

export function ExportButton({results, wcagLevel, isPro = false, enabledSeverities}: ExportButtonProps) {
	const [isOpen, setIsOpen] = useState(false);
	const [showModal, setShowModal] = useState(false);
	const [showSuccess, setShowSuccess] = useState(false);
	const [pageTitle, setPageTitle] = useState<string>('Unknown Page');
	const menuRef = useRef<HTMLDivElement>(null);

	// Fetch page title on mount
	useEffect(() => {
		const getPageTitle = async (): Promise<void> => {
			try {
				const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
				if (tab?.title) {
					setPageTitle(tab.title);
				}
			} catch (error) {
				console.error('Failed to get page title:', error);
			}
		};

		getPageTitle();
	}, []);

	// Close menu when clicking outside
	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
				setIsOpen(false);
			}
		};

		if (isOpen) {
			document.addEventListener('mousedown', handleClickOutside);
		}

		return () => {
			document.removeEventListener('mousedown', handleClickOutside);
		};
	}, [isOpen]);

	const handleExport = (format: ExportFormat): void => {
		try {
			switch (format) {
				case 'html':
					exportToHTML(results, wcagLevel, pageTitle);
					break;
				case 'pdf':
					exportToPDF(results, wcagLevel, pageTitle);
					break;
				case 'json':
					exportToJSON(results, wcagLevel, pageTitle);
					break;
			}

			setIsOpen(false);
			setShowSuccess(true);
			setTimeout(() => setShowSuccess(false), 2000);
		} catch (error) {
			console.error('Export failed:', error);
			alert('Failed to export report. Please try again.');
		}
	};

	const handleKeyDown = (event: KeyboardEvent): void => {
		if (event.key === 'Escape') {
			setIsOpen(false);
		}
	};

	const handleButtonClick = (): void => {
		if (isPro) {
			setShowModal(true);
		} else {
			setIsOpen(!isOpen);
		}
	};

	const handleExportSuccess = (): void => {
		setShowSuccess(true);
		setTimeout(() => setShowSuccess(false), 2000);
	};

	return (
		<div class="relative" ref={menuRef}>
			<button
				type="button"
				onClick={handleButtonClick}
				onKeyDown={handleKeyDown}
				class="flex items-center gap-2 rounded-lg border-2 border-primary-600 bg-white px-4 py-2 font-semibold text-primary-600 transition-all hover:bg-primary-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
				aria-label="Export report"
				aria-expanded={isOpen}
				aria-haspopup="true"
			>
				<svg
					class="h-5 w-5"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					aria-hidden="true"
				>
					<path
						d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
					<polyline points="7 10 12 15 17 10" stroke-linecap="round" stroke-linejoin="round" />
					<line x1="12" y1="15" x2="12" y2="3" stroke-linecap="round" />
				</svg>
				Export Report
				<svg
					class={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					aria-hidden="true"
				>
					<polyline points="6 9 12 15 18 9" stroke-linecap="round" stroke-linejoin="round" />
				</svg>
			</button>

			{isOpen && (
				<div
					class="absolute right-0 z-10 mt-2 w-48 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg"
					role="menu"
					aria-orientation="vertical"
				>
					<button
						type="button"
						onClick={() => handleExport('html')}
						class="flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-gray-700 transition-colors hover:bg-gray-50 focus:bg-gray-50 focus:outline-none"
						role="menuitem"
					>
						<svg
							class="h-5 w-5 text-gray-500"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							aria-hidden="true"
						>
							<path
								d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
								stroke-linecap="round"
								stroke-linejoin="round"
							/>
							<polyline points="14 2 14 8 20 8" stroke-linecap="round" stroke-linejoin="round" />
							<line x1="16" y1="13" x2="8" y2="13" stroke-linecap="round" />
							<line x1="16" y1="17" x2="8" y2="17" stroke-linecap="round" />
							<polyline points="10 9 9 9 8 9" stroke-linecap="round" stroke-linejoin="round" />
						</svg>
						<span class="font-medium">HTML</span>
					</button>

					<button
						type="button"
						onClick={() => handleExport('pdf')}
						class="flex w-full items-center gap-3 border-t border-gray-100 px-4 py-3 text-left text-sm text-gray-700 transition-colors hover:bg-gray-50 focus:bg-gray-50 focus:outline-none"
						role="menuitem"
					>
						<svg
							class="h-5 w-5 text-gray-500"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							aria-hidden="true"
						>
							<path
								d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
								stroke-linecap="round"
								stroke-linejoin="round"
							/>
							<polyline points="14 2 14 8 20 8" stroke-linecap="round" stroke-linejoin="round" />
							<path d="M12 18v-6" stroke-linecap="round" />
							<path d="M9 15h6" stroke-linecap="round" />
						</svg>
						<span class="font-medium">PDF</span>
					</button>

					<button
						type="button"
						onClick={() => handleExport('json')}
						class="flex w-full items-center gap-3 border-t border-gray-100 px-4 py-3 text-left text-sm text-gray-700 transition-colors hover:bg-gray-50 focus:bg-gray-50 focus:outline-none"
						role="menuitem"
					>
						<svg
							class="h-5 w-5 text-gray-500"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							aria-hidden="true"
						>
							<path
								d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
								stroke-linecap="round"
								stroke-linejoin="round"
							/>
							<polyline points="14 2 14 8 20 8" stroke-linecap="round" stroke-linejoin="round" />
							<path d="M9 13h1" stroke-linecap="round" />
							<path d="M14 13h1" stroke-linecap="round" />
							<path d="M9 17h1" stroke-linecap="round" />
							<path d="M14 17h1" stroke-linecap="round" />
						</svg>
						<span class="font-medium">JSON</span>
					</button>
				</div>
			)}

			{showSuccess && (
				<div
					class="absolute right-0 top-full z-20 mt-2 rounded-lg bg-green-50 px-4 py-2 text-sm font-medium text-green-700 shadow-lg"
					role="status"
					aria-live="polite"
				>
					Exported successfully!
				</div>
			)}

			{/* Pro user export modal */}
			{isPro && enabledSeverities && (
				<ExportModal
					isOpen={showModal}
					onClose={() => setShowModal(false)}
					results={results}
					wcagLevel={wcagLevel}
					pageTitle={pageTitle}
					enabledSeverities={enabledSeverities}
					onExportSuccess={handleExportSuccess}
				/>
			)}
		</div>
	);
}
