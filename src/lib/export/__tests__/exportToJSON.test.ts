import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { AxeResults, Result } from 'axe-core';
import { exportToJSON } from '../exportToJSON';
import * as exportUtils from '../exportUtils';

describe('exportToJSON', () => {
	let downloadFileSpy: ReturnType<typeof vi.spyOn>;

	beforeEach(() => {
		downloadFileSpy = vi.spyOn(exportUtils, 'downloadFile').mockImplementation(() => {});
	});

	it('should generate valid JSON structure', () => {
		const mockResults: AxeResults = {
			violations: [
				{ id: 'test', impact: 'critical', nodes: [{}] } as Result,
			],
			url: 'https://example.com',
			timestamp: '2025-06-15T10:00:00Z',
		} as AxeResults;

		exportToJSON(mockResults, 'wcag21aa', 'Test Page');

		expect(downloadFileSpy).toHaveBeenCalled();
		const jsonString = downloadFileSpy.mock.calls[0]?.[0] as string;
		const parsed = JSON.parse(jsonString);

		expect(parsed).toHaveProperty('metadata');
		expect(parsed).toHaveProperty('summary');
		expect(parsed).toHaveProperty('results');
	});

	it('should include complete metadata', () => {
		const mockResults: AxeResults = {
			violations: [],
			url: 'https://example.com',
			timestamp: '2025-06-15T10:00:00Z',
		} as AxeResults;

		exportToJSON(mockResults, 'wcag21aa', 'Test Page');

		const jsonString = downloadFileSpy.mock.calls[0]?.[0] as string;
		const parsed = JSON.parse(jsonString);

		expect(parsed.metadata).toMatchObject({
			reportTitle: 'Accessibility Scan Report',
			pageTitle: 'Test Page',
			scannedUrl: 'https://example.com',
			wcagLevel: 'WCAG 2.1 AA',
			axeCoreVersion: '4.11.0',
		});
		expect(parsed.metadata.extensionVersion).toMatch(/^\d+\.\d+\.\d+$/);
	});

	it('should include summary statistics', () => {
		const mockResults: AxeResults = {
			violations: [
				{ id: 'test1', impact: 'critical', nodes: [{}, {}] } as Result,
				{ id: 'test2', impact: 'serious', nodes: [{}] } as Result,
			],
			url: 'https://example.com',
			timestamp: '2025-06-15T10:00:00Z',
		} as AxeResults;

		exportToJSON(mockResults, 'wcag21aa', 'Test');

		const jsonString = downloadFileSpy.mock.calls[0]?.[0] as string;
		const parsed = JSON.parse(jsonString);

		expect(parsed.summary).toMatchObject({
			totalIssues: 2,
			totalElements: 3,
			issuesBySeverity: {
				critical: 1,
				serious: 1,
				moderate: 0,
				minor: 0,
			},
		});
	});

	it('should preserve complete axe results', () => {
		const mockResults: AxeResults = {
			violations: [
				{ id: 'test', impact: 'critical', help: 'Test help', description: 'Test desc', nodes: [{}] } as Result,
			],
			url: 'https://example.com',
			timestamp: '2025-06-15T10:00:00Z',
			toolOptions: { runOnly: { type: 'tag', values: ['wcag2a'] } },
		} as AxeResults;

		exportToJSON(mockResults, 'wcag21aa', 'Test');

		const jsonString = downloadFileSpy.mock.calls[0]?.[0] as string;
		const parsed = JSON.parse(jsonString);

		expect(parsed.results.violations).toHaveLength(1);
		expect(parsed.results.violations[0]).toMatchObject({
			id: 'test',
			impact: 'critical',
			help: 'Test help',
		});
		expect(parsed.results.url).toBe('https://example.com');
		expect(parsed.results.timestamp).toBe('2025-06-15T10:00:00Z');
	});

	it('should format JSON with proper indentation', () => {
		const mockResults: AxeResults = {
			violations: [],
			url: 'https://example.com',
			timestamp: '2025-06-15T10:00:00Z',
		} as AxeResults;

		exportToJSON(mockResults, 'wcag21aa', 'Test');

		const jsonString = downloadFileSpy.mock.calls[0]?.[0] as string;

		// Check for proper formatting (indentation)
		expect(jsonString).toContain('\n');
		expect(jsonString).toMatch(/\{\n\s+"metadata"/);
	});

	it('should call downloadFile with correct parameters', () => {
		const mockResults: AxeResults = {
			violations: [],
			url: 'https://example.com/page',
			timestamp: '2025-06-15T10:00:00Z',
		} as AxeResults;

		exportToJSON(mockResults, 'wcag21aa', 'Test');

		expect(downloadFileSpy).toHaveBeenCalledWith(
			expect.any(String),
			expect.stringMatching(/a11y-report-example-com-\d{4}-\d{2}-\d{2}\.json/),
			'application/json'
		);
	});

	it('should handle special characters in data without escaping issues', () => {
		const mockResults: AxeResults = {
			violations: [
				{ id: 'test', impact: 'critical', help: 'Test "quotes" and <tags>', nodes: [{}] } as Result,
			],
			url: 'https://example.com',
			timestamp: '2025-06-15T10:00:00Z',
		} as AxeResults;

		exportToJSON(mockResults, 'wcag21aa', 'Test');

		const jsonString = downloadFileSpy.mock.calls[0]?.[0] as string;
		const parsed = JSON.parse(jsonString); // Should not throw

		expect(parsed.results.violations[0]?.help).toBe('Test "quotes" and <tags>');
	});

	it('should handle empty violations array', () => {
		const mockResults: AxeResults = {
			violations: [],
			url: 'https://example.com',
			timestamp: '2025-06-15T10:00:00Z',
		} as AxeResults;

		exportToJSON(mockResults, 'wcag21aa', 'Test');

		const jsonString = downloadFileSpy.mock.calls[0]?.[0] as string;
		const parsed = JSON.parse(jsonString);

		expect(parsed.results.violations).toHaveLength(0);
		expect(parsed.summary.totalIssues).toBe(0);
	});

	it('should include WCAG level in metadata', () => {
		const mockResults: AxeResults = {
			violations: [],
			url: 'https://example.com',
			timestamp: '2025-06-15T10:00:00Z',
		} as AxeResults;

		exportToJSON(mockResults, 'wcag22aa', 'Test');

		const jsonString = downloadFileSpy.mock.calls[0]?.[0] as string;
		const parsed = JSON.parse(jsonString);

		expect(parsed.metadata.wcagLevel).toBe('WCAG 2.2 AA');
	});
});
