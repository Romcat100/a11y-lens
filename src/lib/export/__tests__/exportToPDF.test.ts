import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { AxeResults, Result, NodeResult } from 'axe-core';
import { exportToPDF } from '../exportToPDF';

describe('exportToPDF', () => {
	let mockPrintWindow: any;
	let windowOpenSpy: ReturnType<typeof vi.spyOn>;
	let alertSpy: ReturnType<typeof vi.spyOn>;

	beforeEach(() => {
		// Create mock print window
		mockPrintWindow = {
			document: {
				write: vi.fn(),
				close: vi.fn(),
			},
			focus: vi.fn(),
			print: vi.fn(),
			close: vi.fn(),
			onload: null as any,
			onafterprint: null as any,
		};

		windowOpenSpy = vi.spyOn(window, 'open').mockReturnValue(mockPrintWindow);
		alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
	});

	describe('print window handling', () => {
		it('should open print window with correct parameters', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToPDF(mockResults, 'wcag21aa', 'Test');

			expect(windowOpenSpy).toHaveBeenCalledWith('', '_blank');
		});

		it('should write HTML to print window', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToPDF(mockResults, 'wcag21aa', 'Test Page');

			expect(mockPrintWindow.document.write).toHaveBeenCalledWith(
				expect.stringContaining('<!DOCTYPE html>')
			);
			expect(mockPrintWindow.document.write).toHaveBeenCalledWith(
				expect.stringContaining('Test Page')
			);
		});

		it('should close document after writing', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToPDF(mockResults, 'wcag21aa', 'Test');

			expect(mockPrintWindow.document.close).toHaveBeenCalled();
		});

		it('should show alert if popup blocked', () => {
			windowOpenSpy.mockReturnValue(null);

			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToPDF(mockResults, 'wcag21aa', 'Test');

			expect(alertSpy).toHaveBeenCalledWith('Please allow popups to export PDF');
		});

		it('should not write to document if popup blocked', () => {
			windowOpenSpy.mockReturnValue(null);

			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToPDF(mockResults, 'wcag21aa', 'Test');

			expect(mockPrintWindow.document.write).not.toHaveBeenCalled();
		});
	});

	describe('print functionality', () => {
		it('should set onload handler', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToPDF(mockResults, 'wcag21aa', 'Test');

			expect(mockPrintWindow.onload).toBeInstanceOf(Function);
		});

		it('should focus and print when loaded', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToPDF(mockResults, 'wcag21aa', 'Test');

			// Trigger onload
			mockPrintWindow.onload();

			expect(mockPrintWindow.focus).toHaveBeenCalled();
			expect(mockPrintWindow.print).toHaveBeenCalled();
		});

		it('should set onafterprint handler', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToPDF(mockResults, 'wcag21aa', 'Test');

			mockPrintWindow.onload();

			expect(mockPrintWindow.onafterprint).toBeInstanceOf(Function);
		});

		it('should close window after printing', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToPDF(mockResults, 'wcag21aa', 'Test');

			mockPrintWindow.onload();
			mockPrintWindow.onafterprint();

			expect(mockPrintWindow.close).toHaveBeenCalled();
		});
	});

	describe('HTML generation', () => {
		it('should include print-optimized styles', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToPDF(mockResults, 'wcag21aa', 'Test');

			const html = mockPrintWindow.document.write.mock.calls[0][0];
			expect(html).toContain('@page');
			expect(html).toContain('size: A4');
			expect(html).toContain('print-color-adjust');
		});

		it('should include metadata', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com/test',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToPDF(mockResults, 'wcag21aa', 'My Page');

			const html = mockPrintWindow.document.write.mock.calls[0][0];
			expect(html).toContain('My Page');
			expect(html).toContain('https://example.com/test');
			expect(html).toContain('WCAG 2.1 AA');
		});

		it('should include violations', () => {
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'critical',
						help: 'Test violation',
						description: 'Test description',
						helpUrl: 'https://example.com',
						nodes: [{ target: ['#test'] } as NodeResult],
					} as Result,
				],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToPDF(mockResults, 'wcag21aa', 'Test');

			const html = mockPrintWindow.document.write.mock.calls[0][0];
			expect(html).toContain('Test violation');
			expect(html).toContain('critical');
		});

		it('should escape HTML entities', () => {
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'critical',
						help: '<script>alert(1)</script>',
						description: 'Test',
						helpUrl: 'https://example.com',
						nodes: [{ target: ['#test'] } as NodeResult],
					} as Result,
				],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToPDF(mockResults, 'wcag21aa', 'Test');

			const html = mockPrintWindow.document.write.mock.calls[0][0];
			expect(html).toContain('&lt;');
			expect(html).toContain('&gt;');
		});

		it('should handle WCAG 2.2', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToPDF(mockResults, 'wcag22aa', 'Test');

			const html = mockPrintWindow.document.write.mock.calls[0][0];
			expect(html).toContain('WCAG 2.2 AA');
		});

		it('should include summary with counts', () => {
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test1',
						impact: 'critical',
						help: 'Test',
						description: 'Test',
						helpUrl: 'https://example.com',
						nodes: [
							{ target: ['#test1'] } as NodeResult,
							{ target: ['#test2'] } as NodeResult,
						],
					} as Result,
				],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToPDF(mockResults, 'wcag21aa', 'Test');

			const html = mockPrintWindow.document.write.mock.calls[0][0];
			expect(html).toContain('Summary');
			expect(html).toMatch(/1.*issue/i);
			expect(html).toMatch(/2.*element/i);
		});

		it('should handle empty violations', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToPDF(mockResults, 'wcag21aa', 'Test');

			const html = mockPrintWindow.document.write.mock.calls[0][0];
			expect(html).toContain('<strong>0</strong>');
		});
	});

	describe('integration', () => {
		it('should complete full print flow', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToPDF(mockResults, 'wcag21aa', 'Test');

			// Verify window opened
			expect(windowOpenSpy).toHaveBeenCalled();

			// Verify HTML written
			expect(mockPrintWindow.document.write).toHaveBeenCalled();
			expect(mockPrintWindow.document.close).toHaveBeenCalled();

			// Trigger print flow
			mockPrintWindow.onload();

			expect(mockPrintWindow.focus).toHaveBeenCalled();
			expect(mockPrintWindow.print).toHaveBeenCalled();

			// Trigger cleanup
			mockPrintWindow.onafterprint();

			expect(mockPrintWindow.close).toHaveBeenCalled();
		});
	});
});
