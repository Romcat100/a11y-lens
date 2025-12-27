import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { AxeResults, Result } from 'axe-core';
import {
	buildMetadata,
	groupViolationsBySeverity,
	generateFilename,
	downloadFile,
	formatDate,
	getSeverityColor,
} from '../exportUtils';

describe('exportUtils', () => {
	describe('buildMetadata', () => {
		it('should calculate total issues correctly', () => {
			const mockResults: AxeResults = {
				violations: [
					{ id: 'test1', impact: 'critical', nodes: [{} as any, {} as any] } as Result,
					{ id: 'test2', impact: 'serious', nodes: [{} as any] } as Result,
				],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			const metadata = buildMetadata(mockResults, 'wcag21aa', 'Test Page');

			expect(metadata.totalIssues).toBe(2);
			expect(metadata.totalElements).toBe(3);
		});

		it('should group issues by severity correctly', () => {
			const mockResults: AxeResults = {
				violations: [
					{ id: 'test1', impact: 'critical', nodes: [{}] } as Result,
					{ id: 'test2', impact: 'critical', nodes: [{}] } as Result,
					{ id: 'test3', impact: 'serious', nodes: [{}] } as Result,
					{ id: 'test4', impact: 'moderate', nodes: [{}] } as Result,
					{ id: 'test5', impact: 'minor', nodes: [{}] } as Result,
				],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			const metadata = buildMetadata(mockResults, 'wcag21aa', 'Test Page');

			expect(metadata.issuesBySeverity).toEqual({
				critical: 2,
				serious: 1,
				moderate: 1,
				minor: 1,
			});
		});

		it('should handle missing impact gracefully (default to minor)', () => {
			const mockResults: AxeResults = {
				violations: [
					{ id: 'test1', nodes: [{} as any] } as Result,
				],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			const metadata = buildMetadata(mockResults, 'wcag21aa', 'Test Page');

			expect(metadata.issuesBySeverity.minor).toBe(1);
		});

		it('should handle empty violations array', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			const metadata = buildMetadata(mockResults, 'wcag21aa', 'Test Page');

			expect(metadata.totalIssues).toBe(0);
			expect(metadata.totalElements).toBe(0);
			expect(metadata.issuesBySeverity).toEqual({
				critical: 0,
				serious: 0,
				moderate: 0,
				minor: 0,
			});
		});

		it('should format WCAG level correctly (2.1)', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			const metadata = buildMetadata(mockResults, 'wcag21aa', 'Test Page');

			expect(metadata.wcagLevel).toBe('WCAG 2.1 AA');
		});

		it('should format WCAG level correctly (2.2)', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			const metadata = buildMetadata(mockResults, 'wcag22aa', 'Test Page');

			expect(metadata.wcagLevel).toBe('WCAG 2.2 AA');
		});

		it('should include page title from parameter', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			const metadata = buildMetadata(mockResults, 'wcag21aa', 'My Custom Page Title');

			expect(metadata.pageTitle).toBe('My Custom Page Title');
		});

		it('should use result URL', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com/page',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			const metadata = buildMetadata(mockResults, 'wcag21aa', 'Test');

			expect(metadata.scannedUrl).toBe('https://example.com/page');
		});

		it('should handle missing URL', () => {
			const mockResults: AxeResults = {
				violations: [],
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			const metadata = buildMetadata(mockResults, 'wcag21aa', 'Test');

			expect(metadata.scannedUrl).toBe('Unknown URL');
		});

		it('should handle violations with no nodes', () => {
			const mockResults: AxeResults = {
				violations: [
					{ id: 'test1', impact: 'critical', nodes: [] } as Result,
				],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			const metadata = buildMetadata(mockResults, 'wcag21aa', 'Test');

			expect(metadata.totalElements).toBe(0);
			expect(metadata.totalIssues).toBe(1);
		});
	});

	describe('groupViolationsBySeverity', () => {
		it('should group violations by severity', () => {
			const violations: Result[] = [
				{ id: 'test1', impact: 'critical' } as Result,
				{ id: 'test2', impact: 'serious' } as Result,
				{ id: 'test3', impact: 'critical' } as Result,
				{ id: 'test4', impact: 'moderate' } as Result,
				{ id: 'test5', impact: 'minor' } as Result,
			];

			const grouped = groupViolationsBySeverity(violations);

			expect(grouped.critical).toHaveLength(2);
			expect(grouped.serious).toHaveLength(1);
			expect(grouped.moderate).toHaveLength(1);
			expect(grouped.minor).toHaveLength(1);
		});

		it('should default missing impact to minor', () => {
			const violations: Result[] = [
				{ id: 'test1' } as Result,
			];

			const grouped = groupViolationsBySeverity(violations);

			expect(grouped.minor).toHaveLength(1);
		});

		it('should handle empty array', () => {
			const grouped = groupViolationsBySeverity([]);

			expect(grouped.critical).toHaveLength(0);
			expect(grouped.serious).toHaveLength(0);
			expect(grouped.moderate).toHaveLength(0);
			expect(grouped.minor).toHaveLength(0);
		});

		it('should preserve violation objects', () => {
			const violations: Result[] = [
				{ id: 'test1', impact: 'critical', description: 'Test' } as Result,
			];

			const grouped = groupViolationsBySeverity(violations);

			expect(grouped.critical[0]?.id).toBe('test1');
			expect(grouped.critical[0]?.description).toBe('Test');
		});
	});

	describe('generateFilename', () => {
		it('should extract domain and format date correctly', () => {
			const filename = generateFilename(
				'https://example.com/page',
				'2025-06-15T10:30:00Z',
				'html'
			);

			expect(filename).toBe('a11y-report-example-com-2025-06-15.html');
		});

		it('should handle subdomain', () => {
			const filename = generateFilename(
				'https://sub.example.com',
				'2025-06-15T10:30:00Z',
				'json'
			);

			expect(filename).toContain('sub-example-com');
		});

		it('should replace dots in domain with dashes', () => {
			const filename = generateFilename(
				'https://my.sub.example.co.uk',
				'2025-06-15T10:30:00Z',
				'pdf'
			);

			expect(filename).toBe('a11y-report-my-sub-example-co-uk-2025-06-15.pdf');
		});

		it('should handle invalid URL gracefully', () => {
			const filename = generateFilename(
				'not-a-url',
				'2025-06-15T10:30:00Z',
				'json'
			);

			expect(filename).toBe('a11y-report-unknown-2025-06-15.json');
		});

		it('should handle malformed URL', () => {
			const filename = generateFilename(
				'http://',
				'2025-06-15T10:30:00Z',
				'html'
			);

			expect(filename).toContain('unknown');
		});

		it('should format date from ISO string', () => {
			const filename = generateFilename(
				'https://example.com',
				'2025-12-25T10:30:00Z',
				'html'
			);

			expect(filename).toContain('2025-12-25');
		});

		it('should handle different extensions', () => {
			expect(generateFilename('https://test.com', '2025-01-01T00:00:00Z', 'html')).toContain('.html');
			expect(generateFilename('https://test.com', '2025-01-01T00:00:00Z', 'json')).toContain('.json');
			expect(generateFilename('https://test.com', '2025-01-01T00:00:00Z', 'pdf')).toContain('.pdf');
		});
	});

	describe('downloadFile', () => {
		beforeEach(() => {
			document.body.innerHTML = '';
		});

		it('should create blob and trigger download', () => {
			const appendChildSpy = vi.spyOn(document.body, 'appendChild');
			const removeChildSpy = vi.spyOn(document.body, 'removeChild');

			downloadFile('<html>test</html>', 'test.html', 'text/html');

			expect(appendChildSpy).toHaveBeenCalled();
			expect(removeChildSpy).toHaveBeenCalled();
			expect(URL.createObjectURL).toHaveBeenCalled();
			expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
		});

		it('should set correct download attributes', () => {
			let capturedLink: HTMLAnchorElement | null = null;

			const appendSpy = vi.spyOn(document.body, 'appendChild').mockImplementation((node) => {
				capturedLink = node as HTMLAnchorElement;
				return node;
			});

			const removeSpy = vi.spyOn(document.body, 'removeChild').mockImplementation((node) => {
				return node;
			});

			downloadFile('content', 'report.pdf', 'application/pdf');

			expect(capturedLink?.download).toBe('report.pdf');
			expect(capturedLink?.href).toBe('blob:mock-url');
			expect(capturedLink?.style.display).toBe('none');

			appendSpy.mockRestore();
			removeSpy.mockRestore();
		});

		it('should cleanup after download', () => {
			downloadFile('test', 'test.txt', 'text/plain');

			expect(document.body.children.length).toBe(0);
			expect(URL.revokeObjectURL).toHaveBeenCalled();
		});
	});

	describe('formatDate', () => {
		it('should format ISO date to readable string', () => {
			const formatted = formatDate('2025-06-15T10:30:00Z');

			expect(formatted).toContain('June');
			expect(formatted).toContain('15');
			expect(formatted).toContain('2025');
		});

		it('should include time', () => {
			const formatted = formatDate('2025-06-15T14:30:00Z');

			expect(formatted).toMatch(/\d{1,2}:\d{2}/);
		});

		it('should handle different months', () => {
			const jan = formatDate('2025-01-15T12:00:00Z');
			const dec = formatDate('2025-12-15T12:00:00Z');

			expect(jan).toContain('January');
			expect(dec).toContain('December');
		});
	});

	describe('getSeverityColor', () => {
		it('should return correct colors for critical', () => {
			const colors = getSeverityColor('critical');

			expect(colors).toEqual({
				bg: '#fef2f2',
				text: '#991b1b',
				border: '#fca5a5',
			});
		});

		it('should return correct colors for serious', () => {
			const colors = getSeverityColor('serious');

			expect(colors).toEqual({
				bg: '#fff7ed',
				text: '#9a3412',
				border: '#fdba74',
			});
		});

		it('should return correct colors for moderate', () => {
			const colors = getSeverityColor('moderate');

			expect(colors).toEqual({
				bg: '#fffbeb',
				text: '#92400e',
				border: '#fcd34d',
			});
		});

		it('should return correct colors for minor', () => {
			const colors = getSeverityColor('minor');

			expect(colors).toEqual({
				bg: '#f9fafb',
				text: '#374151',
				border: '#d1d5db',
			});
		});

		it('should return default colors for unknown severity', () => {
			const colors = getSeverityColor('unknown');

			expect(colors).toEqual({
				bg: '#f9fafb',
				text: '#374151',
				border: '#d1d5db',
			});
		});

		it('should return default colors for empty string', () => {
			const colors = getSeverityColor('');

			expect(colors).toEqual({
				bg: '#f9fafb',
				text: '#374151',
				border: '#d1d5db',
			});
		});
	});
});
