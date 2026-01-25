import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@/test/utils/testUtils';
import userEvent from '@testing-library/user-event';
import type { AxeResults } from 'axe-core';
import { App } from '../App';
import * as useScanner from '../hooks/useScanner';
import * as useStorage from '../hooks/useStorage';

vi.mock('../hooks/useScanner');
vi.mock('../hooks/useStorage');
vi.mock('@/lib/export/exportToHTML');
vi.mock('@/lib/export/exportToPDF');
vi.mock('@/lib/export/exportToJSON');

describe('App', () => {
	const mockScan = vi.fn();
	const mockHighlightElement = vi.fn();
	const mockIncrementScanCount = vi.fn();
	const mockSetLicenseKey = vi.fn();

	beforeEach(() => {
		vi.clearAllMocks();

		// Mock chrome.tabs for ExportButton
		vi.mocked(chrome.tabs.query).mockResolvedValue([
			{ id: 1, title: 'Test Page' } as chrome.tabs.Tab,
		]);

		// Default useScanner mock
		vi.mocked(useScanner.useScanner).mockReturnValue({
			state: { status: 'idle' },
			scan: mockScan,
			highlightElement: mockHighlightElement,
			clearHighlight: vi.fn(),
			clearResults: vi.fn(),
		});

		// Default useStorage mock
		vi.mocked(useStorage.useStorage).mockReturnValue({
			scansRemaining: 5,
			licenseKey: '',
			isPro: false,
			canScan: true,
			isLoading: false,
			incrementScanCount: mockIncrementScanCount,
			setLicenseKey: mockSetLicenseKey,
		});
	});

	it('should render loading state when isLoading is true', () => {
		vi.mocked(useStorage.useStorage).mockReturnValue({
			scansRemaining: 5,
			licenseKey: '',
			isPro: false,
			canScan: true,
			isLoading: true,
			incrementScanCount: mockIncrementScanCount,
			setLicenseKey: mockSetLicenseKey,
		});

		render(<App />);

		expect(screen.getByRole('status', { name: /loading extension/i })).toBeInTheDocument();
	});

	it('should render Header component', () => {
		render(<App />);

		expect(screen.getByText('A11y Lens')).toBeInTheDocument();
	});

	it('should render WcagToggle component', () => {
		render(<App />);

		expect(screen.getByRole('radiogroup', { name: /wcag conformance level/i })).toBeInTheDocument();
	});

	it('should render ScanButton component', () => {
		render(<App />);

		expect(screen.getByRole('button', { name: /scan page/i })).toBeInTheDocument();
	});

	it('should render EmptyState when status is idle', () => {
		render(<App />);

		expect(screen.getByText(/click/i)).toBeInTheDocument();
		expect(screen.getByText(/to check for accessibility issues/i)).toBeInTheDocument();
	});

	it('should show UpgradeBanner when not pro and scans remaining <= 1', () => {
		vi.mocked(useStorage.useStorage).mockReturnValue({
			scansRemaining: 1,
			licenseKey: '',
			isPro: false,
			canScan: true,
			isLoading: false,
			incrementScanCount: mockIncrementScanCount,
			setLicenseKey: mockSetLicenseKey,
		});

		render(<App />);

		// Should show upgrade link
		expect(screen.getByRole('link', { name: /upgrade to pro/i })).toBeInTheDocument();
		expect(screen.getByText(/upgrade to pro for unlimited scans\./i)).toBeInTheDocument();
	});

	it('should not show UpgradeBanner when pro', () => {
		vi.mocked(useStorage.useStorage).mockReturnValue({
			scansRemaining: 5,
			licenseKey: 'VALID-KEY',
			isPro: true,
			canScan: true,
			isLoading: false,
			incrementScanCount: mockIncrementScanCount,
			setLicenseKey: mockSetLicenseKey,
		});

		render(<App />);

		expect(screen.queryByText(/scan remaining/i)).not.toBeInTheDocument();
	});

	it('should open settings panel when settings button is clicked', async () => {
		render(<App />);

		await userEvent.click(screen.getByRole('button', { name: /settings/i }));

		expect(screen.getByText('License Key')).toBeInTheDocument();
	});

	it('should close settings panel when close button is clicked', async () => {
		render(<App />);

		// Open settings
		await userEvent.click(screen.getByRole('button', { name: /settings/i }));
		expect(screen.getByText('License Key')).toBeInTheDocument();

		// Close settings
		await userEvent.click(screen.getByRole('button', { name: /close settings/i }));
		expect(screen.queryByText('License Key')).not.toBeInTheDocument();
	});

	it('should call incrementScanCount and scan when scan button is clicked', async () => {
		render(<App />);

		await userEvent.click(screen.getByRole('button', { name: /scan page/i }));

		await waitFor(() => {
			expect(mockIncrementScanCount).toHaveBeenCalledTimes(1);
			expect(mockScan).toHaveBeenCalledWith('wcag21aa');
		});
	});

	it('should not call scan when canScan is false', async () => {
		vi.mocked(useStorage.useStorage).mockReturnValue({
			scansRemaining: 0,
			licenseKey: '',
			isPro: false,
			canScan: false,
			isLoading: false,
			incrementScanCount: mockIncrementScanCount,
			setLicenseKey: mockSetLicenseKey,
		});

		render(<App />);

		await userEvent.click(screen.getByRole('button', { name: /scan page/i }));

		expect(mockIncrementScanCount).not.toHaveBeenCalled();
		expect(mockScan).not.toHaveBeenCalled();
	});

	it('should change WCAG level when toggle is clicked', async () => {
		render(<App />);

		await userEvent.click(screen.getByRole('radio', { name: /wcag 2\.2 aa/i }));

		// Should be able to scan with new WCAG level
		await userEvent.click(screen.getByRole('button', { name: /scan page/i }));

		await waitFor(() => {
			expect(mockScan).toHaveBeenCalledWith('wcag22aa');
		});
	});

	it('should disable scan button when scanning', () => {
		vi.mocked(useScanner.useScanner).mockReturnValue({
			state: { status: 'scanning' },
			scan: mockScan,
			highlightElement: mockHighlightElement,
			clearHighlight: vi.fn(),
			clearResults: vi.fn(),
		});

		render(<App />);

		const scanButton = screen.getByRole('button', { name: /scanning/i });
		expect(scanButton).toBeDisabled();
	});

	it('should disable WCAG toggle when scanning', () => {
		vi.mocked(useScanner.useScanner).mockReturnValue({
			state: { status: 'scanning' },
			scan: mockScan,
			highlightElement: mockHighlightElement,
			clearHighlight: vi.fn(),
			clearResults: vi.fn(),
		});

		render(<App />);

		const wcag21Radio = screen.getByRole('radio', { name: /wcag 2\.1 aa/i });
		expect(wcag21Radio).toBeDisabled();
	});

	it('should render error state when scan fails', () => {
		vi.mocked(useScanner.useScanner).mockReturnValue({
			state: {
				status: 'error',
				error: 'Failed to connect to page',
			},
			scan: mockScan,
			highlightElement: mockHighlightElement,
			clearHighlight: vi.fn(),
			clearResults: vi.fn(),
		});

		render(<App />);

		expect(screen.getByText('Scan failed')).toBeInTheDocument();
		expect(screen.getByText('Failed to connect to page')).toBeInTheDocument();
	});

	it('should render SuccessState when scan completes with no violations', () => {
		const mockResults: AxeResults = {
			url: 'https://example.com',
			timestamp: '2025-06-15T10:00:00Z',
			violations: [],
		} as AxeResults;

		vi.mocked(useScanner.useScanner).mockReturnValue({
			state: {
				status: 'success',
				results: mockResults,
				scannedWcagLevel: 'wcag21aa',
			},
			scan: mockScan,
			highlightElement: mockHighlightElement,
			clearHighlight: vi.fn(),
			clearResults: vi.fn(),
		});

		render(<App />);

		expect(screen.getByText('No violations found')).toBeInTheDocument();
	});

	it('should render ResultsPanel when scan completes with violations', () => {
		const mockResults: AxeResults = {
			url: 'https://example.com',
			timestamp: '2025-06-15T10:00:00Z',
			violations: [
				{
					id: 'image-alt',
					impact: 'critical',
					help: 'Images must have alternate text',
					description: 'Test description',
					helpUrl: 'https://example.com',
					nodes: [{ target: ['#img1'] } as any],
				},
			],
		} as AxeResults;

		vi.mocked(useScanner.useScanner).mockReturnValue({
			state: {
				status: 'success',
				results: mockResults,
				scannedWcagLevel: 'wcag21aa',
			},
			scan: mockScan,
			highlightElement: mockHighlightElement,
			clearHighlight: vi.fn(),
			clearResults: vi.fn(),
		});

		render(<App />);

		expect(screen.getByText('1 issue')).toBeInTheDocument();
		expect(screen.getByText('Images must have alternate text')).toBeInTheDocument();
	});

	it('should use scannedWcagLevel from state for results display', () => {
		const mockResults: AxeResults = {
			url: 'https://example.com',
			timestamp: '2025-06-15T10:00:00Z',
			violations: [],
		} as AxeResults;

		vi.mocked(useScanner.useScanner).mockReturnValue({
			state: {
				status: 'success',
				results: mockResults,
				scannedWcagLevel: 'wcag22aa',
			},
			scan: mockScan,
			highlightElement: mockHighlightElement,
			clearHighlight: vi.fn(),
			clearResults: vi.fn(),
		});

		render(<App />);

		expect(screen.getByText(/this page passes all WCAG 2\.2 AA criteria/i)).toBeInTheDocument();
	});

	it('should send CLEAR_HIGHLIGHT message to all tabs when visibility changes to hidden', async () => {
		const sendMessageSpy = vi.mocked(chrome.tabs.sendMessage);
		// Mock multiple tabs
		vi.mocked(chrome.tabs.query).mockResolvedValueOnce([
			{ id: 1 } as chrome.tabs.Tab,
			{ id: 2 } as chrome.tabs.Tab,
			{ id: 3 } as chrome.tabs.Tab,
		]);

		render(<App />);

		// Simulate visibility change to hidden
		Object.defineProperty(document, 'visibilityState', {
			value: 'hidden',
			writable: true,
			configurable: true,
		});

		document.dispatchEvent(new Event('visibilitychange'));

		await waitFor(() => {
			// Should query all tabs (empty query object)
			expect(chrome.tabs.query).toHaveBeenCalledWith({});
			// Should send CLEAR_HIGHLIGHT to all tabs
			expect(sendMessageSpy).toHaveBeenCalledWith(1, { type: 'CLEAR_HIGHLIGHT' });
			expect(sendMessageSpy).toHaveBeenCalledWith(2, { type: 'CLEAR_HIGHLIGHT' });
			expect(sendMessageSpy).toHaveBeenCalledWith(3, { type: 'CLEAR_HIGHLIGHT' });
		});
	});

	it('should handle errors when clearing highlights on visibility change', async () => {
		const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
		vi.mocked(chrome.tabs.query).mockRejectedValueOnce(new Error('Tab not found'));

		render(<App />);

		// Simulate visibility change to hidden
		Object.defineProperty(document, 'visibilityState', {
			value: 'hidden',
			writable: true,
			configurable: true,
		});

		document.dispatchEvent(new Event('visibilitychange'));

		await waitFor(() => {
			expect(consoleErrorSpy).toHaveBeenCalledWith(
				'[A11y Lens] Could not clear highlights:',
				expect.any(Error)
			);
		});

		consoleErrorSpy.mockRestore();
	});

	it('should not send CLEAR_HIGHLIGHT when visibility is not hidden', async () => {
		const sendMessageSpy = vi.mocked(chrome.tabs.sendMessage);

		render(<App />);

		// Simulate visibility change to visible
		Object.defineProperty(document, 'visibilityState', {
			value: 'visible',
			writable: true,
			configurable: true,
		});

		document.dispatchEvent(new Event('visibilitychange'));

		// Wait a bit to ensure no message is sent
		await new Promise(resolve => setTimeout(resolve, 100));

		expect(sendMessageSpy).not.toHaveBeenCalled();
	});

	it('should clean up visibility change listener on unmount', () => {
		const removeEventListenerSpy = vi.spyOn(document, 'removeEventListener');

		const { unmount } = render(<App />);

		unmount();

		expect(removeEventListenerSpy).toHaveBeenCalledWith(
			'visibilitychange',
			expect.any(Function)
		);

		removeEventListenerSpy.mockRestore();
	});
});
