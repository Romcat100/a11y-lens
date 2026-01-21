import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@/test/utils/testUtils';
import userEvent from '@testing-library/user-event';
import type { AxeResults } from 'axe-core';
import type { Severity } from '@/lib/types';
import { ExportButton } from '../ExportButton';
import * as exportToHTML from '@/lib/export/exportToHTML';
import * as exportToPDF from '@/lib/export/exportToPDF';
import * as exportToJSON from '@/lib/export/exportToJSON';

vi.mock('@/lib/export/exportToHTML');
vi.mock('@/lib/export/exportToPDF');
vi.mock('@/lib/export/exportToJSON');

describe('ExportButton', () => {
	const mockResults: AxeResults = {
		url: 'https://example.com',
		timestamp: '2025-06-15T10:00:00Z',
		violations: [],
	} as AxeResults;

	const defaultSeverities = new Set(['critical', 'serious', 'moderate', 'minor'] as Severity[]);

	beforeEach(() => {
		vi.clearAllMocks();

		// Mock chrome.tabs.query
		vi.mocked(chrome.tabs.query).mockResolvedValue([
			{ id: 1, title: 'Test Page' } as chrome.tabs.Tab,
		]);
	});

	it('should render export button', () => {
		render(<ExportButton results={mockResults} wcagLevel="wcag21aa" enabledSeverities={defaultSeverities} />);

		expect(screen.getByRole('button', { name: /export report/i })).toBeInTheDocument();
	});

	it('should have correct ARIA attributes', () => {
		render(<ExportButton results={mockResults} wcagLevel="wcag21aa" enabledSeverities={defaultSeverities} />);

		const button = screen.getByRole('button', { name: /export report/i });
		expect(button).toHaveAttribute('aria-expanded', 'false');
		expect(button).toHaveAttribute('aria-haspopup', 'true');
	});

	it('should open dropdown menu when clicked', async () => {
		render(<ExportButton results={mockResults} wcagLevel="wcag21aa" enabledSeverities={defaultSeverities} />);

		const button = screen.getByRole('button', { name: /export report/i });
		await userEvent.click(button);

		expect(button).toHaveAttribute('aria-expanded', 'true');
		expect(screen.getByRole('menu')).toBeInTheDocument();
	});

	it('should render all export format options', async () => {
		render(<ExportButton results={mockResults} wcagLevel="wcag21aa" enabledSeverities={defaultSeverities} />);

		await userEvent.click(screen.getByRole('button', { name: /export report/i }));

		expect(screen.getByRole('menuitem', { name: /html/i })).toBeInTheDocument();
		expect(screen.getByRole('menuitem', { name: /pdf/i })).toBeInTheDocument();
		expect(screen.getByRole('menuitem', { name: /json/i })).toBeInTheDocument();
	});

	it('should close dropdown when clicked again', async () => {
		render(<ExportButton results={mockResults} wcagLevel="wcag21aa" enabledSeverities={defaultSeverities} />);

		const button = screen.getByRole('button', { name: /export report/i });

		// Open
		await userEvent.click(button);
		expect(button).toHaveAttribute('aria-expanded', 'true');

		// Close
		await userEvent.click(button);
		expect(button).toHaveAttribute('aria-expanded', 'false');
		expect(screen.queryByRole('menu')).not.toBeInTheDocument();
	});

	it('should call exportToHTML when HTML option is clicked', async () => {
		const exportToHTMLSpy = vi.spyOn(exportToHTML, 'exportToHTML');
		render(<ExportButton results={mockResults} wcagLevel="wcag21aa" enabledSeverities={defaultSeverities} />);

		await userEvent.click(screen.getByRole('button', { name: /export report/i }));

		await userEvent.click(await screen.findByRole('menuitem', { name: /html/i }));

		await waitFor(() => {
			expect(exportToHTMLSpy).toHaveBeenCalledWith(mockResults, 'wcag21aa', expect.any(String));
		});
	});

	it('should call exportToPDF when PDF option is clicked', async () => {
		const exportToPDFSpy = vi.spyOn(exportToPDF, 'exportToPDF');
		render(<ExportButton results={mockResults} wcagLevel="wcag21aa" enabledSeverities={defaultSeverities} />);

		await userEvent.click(screen.getByRole('button', { name: /export report/i }));

		await userEvent.click(await screen.findByRole('menuitem', { name: /pdf/i }));

		await waitFor(() => {
			expect(exportToPDFSpy).toHaveBeenCalledWith(mockResults, 'wcag21aa', expect.any(String));
		});
	});

	it('should call exportToJSON when JSON option is clicked', async () => {
		const exportToJSONSpy = vi.spyOn(exportToJSON, 'exportToJSON');
		render(<ExportButton results={mockResults} wcagLevel="wcag21aa" enabledSeverities={defaultSeverities} />);

		await userEvent.click(screen.getByRole('button', { name: /export report/i }));

		await userEvent.click(await screen.findByRole('menuitem', { name: /json/i }));

		await waitFor(() => {
			expect(exportToJSONSpy).toHaveBeenCalledWith(mockResults, 'wcag21aa', expect.any(String));
		});
	});

	it('should close menu after exporting', async () => {
		render(<ExportButton results={mockResults} wcagLevel="wcag21aa" enabledSeverities={defaultSeverities} />);

		const button = screen.getByRole('button', { name: /export report/i });
		await userEvent.click(button);

		await userEvent.click(await screen.findByRole('menuitem', { name: /html/i }));

		await waitFor(() => {
			expect(button).toHaveAttribute('aria-expanded', 'false');
		});
	});

	it('should show success message after exporting', async () => {
		render(<ExportButton results={mockResults} wcagLevel="wcag21aa" enabledSeverities={defaultSeverities} />);

		await userEvent.click(screen.getByRole('button', { name: /export report/i }));

		await userEvent.click(await screen.findByRole('menuitem', { name: /html/i }));

		await waitFor(() => {
			expect(screen.getByText('Exported successfully!')).toBeInTheDocument();
		});
	});

	it('should close menu when clicking outside', async () => {
		render(
			<div>
				<div data-testid="outside">Outside</div>
				<ExportButton results={mockResults} wcagLevel="wcag21aa" enabledSeverities={defaultSeverities} />
			</div>
		);

		const button = screen.getByRole('button', { name: /export report/i });

		// Open menu
		await userEvent.click(button);
		expect(button).toHaveAttribute('aria-expanded', 'true');

		// Click outside
		await userEvent.click(screen.getByTestId('outside'));

		expect(button).toHaveAttribute('aria-expanded', 'false');
	});

	it('should close menu when Escape key is pressed', async () => {
		render(<ExportButton results={mockResults} wcagLevel="wcag21aa" enabledSeverities={defaultSeverities} />);

		const button = screen.getByRole('button', { name: /export report/i });

		// Open menu
		await userEvent.click(button);
		expect(button).toHaveAttribute('aria-expanded', 'true');

		// Press Escape
		await userEvent.keyboard('{Escape}');

		expect(button).toHaveAttribute('aria-expanded', 'false');
	});

	it('should handle export errors gracefully', async () => {
		const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
		const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
		vi.spyOn(exportToHTML, 'exportToHTML').mockImplementation(() => {
			throw new Error('Export failed');
		});

		render(<ExportButton results={mockResults} wcagLevel="wcag21aa" enabledSeverities={defaultSeverities} />);

		await userEvent.click(screen.getByRole('button', { name: /export report/i }));

		await userEvent.click(await screen.findByRole('menuitem', { name: /html/i }));

		await waitFor(() => {
			expect(consoleErrorSpy).toHaveBeenCalledWith('Export failed:', expect.any(Error));
			expect(alertSpy).toHaveBeenCalledWith('Failed to export report. Please try again.');
		});

		alertSpy.mockRestore();
		consoleErrorSpy.mockRestore();
	});

	it('should fetch page title on mount', async () => {
		render(<ExportButton results={mockResults} wcagLevel="wcag21aa" enabledSeverities={defaultSeverities} />);

		await waitFor(() => {
			expect(chrome.tabs.query).toHaveBeenCalledWith({
				active: true,
				currentWindow: true,
			});
		});
	});

	it('should use "Unknown Page" as default title if fetch fails', async () => {
		const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
		vi.mocked(chrome.tabs.query).mockRejectedValueOnce(new Error('Failed to query tabs'));
		const exportToHTMLSpy = vi.spyOn(exportToHTML, 'exportToHTML');

		render(<ExportButton results={mockResults} wcagLevel="wcag21aa" enabledSeverities={defaultSeverities} />);

		await userEvent.click(screen.getByRole('button', { name: /export report/i }));

		await userEvent.click(await screen.findByRole('menuitem', { name: /html/i }));

		await waitFor(() => {
			expect(exportToHTMLSpy).toHaveBeenCalledWith(mockResults, 'wcag21aa', 'Unknown Page');
		});

		consoleErrorSpy.mockRestore();
	});
});
