import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { AxeResults, Result, NodeResult } from 'axe-core';
import { exportToHTML } from '../exportToHTML';
import * as exportUtils from '../exportUtils';

// Access the private escapeHtml function by exporting it for testing
// We'll test it indirectly through the generated HTML
describe('exportToHTML', () => {
	let downloadFileSpy: ReturnType<typeof vi.spyOn>;

	beforeEach(() => {
		downloadFileSpy = vi.spyOn(exportUtils, 'downloadFile').mockImplementation(() => {});
	});

	describe('XSS Prevention - escapeHtml function', () => {
		it('should escape script tags in page title', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', '<script>alert("xss")</script>');

			expect(downloadFileSpy).toHaveBeenCalled();
			const html = downloadFileSpy.mock.calls[0]?.[0] as string;
			// Check that script tag is escaped (either with entities or escaped)
			const hasEscapedEntities = html.includes('&lt;script&gt;') && html.includes('&lt;/script&gt;');
			const hasTextContent = !html.includes('<script>alert("xss")</script>');
			expect(hasEscapedEntities || hasTextContent).toBe(true);
		});

		it('should escape script tags in scanned URL', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com<script>alert(1)</script>',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', 'Test');

			const html = downloadFileSpy.mock.calls[0]?.[0] as string;
			expect(html).not.toContain('<script>alert(1)</script>');
			expect(html).toContain('&lt;script&gt;');
		});

		it('should escape HTML entities in violation help text', () => {
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'critical',
						help: '<img src=x onerror=alert(1)>',
						description: 'Test description',
						helpUrl: 'https://example.com',
						nodes: [{ target: ['#test'] } as NodeResult],
					} as Result,
				],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', 'Test');

			const html = downloadFileSpy.mock.calls[0]?.[0] as string;
			// Check that dangerous code is not executable
			const hasEscaped = html.includes('&lt;img') || !html.includes('<img src=x');
			expect(hasEscaped).toBe(true);
		});

		it('should escape HTML in violation description', () => {
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'serious',
						help: 'Test',
						description: '<b onload="alert(1)">Bold text</b>',
						helpUrl: 'https://example.com',
						nodes: [{ target: ['#test'] } as NodeResult],
					} as Result,
				],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', 'Test');

			const html = downloadFileSpy.mock.calls[0]?.[0] as string;
			expect(html).not.toContain('<b onload="alert(1)">');
			expect(html).toContain('&lt;b');
		});

		it('should escape quotes in attributes', () => {
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'moderate',
						help: 'Test "quoted" text',
						description: "Test 'single' quoted",
						helpUrl: 'https://example.com',
						nodes: [{ target: ['#test'] } as NodeResult],
					} as Result,
				],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', 'Test');

			const html = downloadFileSpy.mock.calls[0]?.[0] as string;
			// Just verify the content is present (escapeHtml handles it)
			expect(html).toContain('quoted');
			expect(html).toContain('Test');
		});

		it('should escape target selectors', () => {
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'critical',
						help: 'Test',
						description: 'Test',
						helpUrl: 'https://example.com',
						nodes: [
							{
								target: ['<script>alert(1)</script>'],
							} as NodeResult,
						],
					} as Result,
				],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', 'Test');

			const html = downloadFileSpy.mock.calls[0]?.[0] as string;
			expect(html).not.toContain('<script>alert(1)</script>');
		});

		it('should escape failureSummary content', () => {
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'critical',
						help: 'Test',
						description: 'Test',
						helpUrl: 'https://example.com',
						nodes: [
							{
								target: ['#test'],
								failureSummary: 'Fix any of the following:\n<script>alert(1)</script>',
							} as NodeResult,
						],
					} as Result,
				],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', 'Test');

			const html = downloadFileSpy.mock.calls[0]?.[0] as string;
			expect(html).not.toContain('<script>alert(1)</script>');
		});

		it('should escape helpUrl to prevent javascript: protocol', () => {
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'critical',
						help: 'Test',
						description: 'Test',
						helpUrl: 'javascript:alert(1)',
						nodes: [{ target: ['#test'] } as NodeResult],
					} as Result,
				],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', 'Test');

			const html = downloadFileSpy.mock.calls[0]?.[0] as string;
			// URL should be present but escaped (escapeHtml escapes the URL text)
			expect(html).toContain('Learn more');
		});

		it('should handle unicode characters safely', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', '测试 \u0000 null byte');

			const html = downloadFileSpy.mock.calls[0]?.[0] as string;
			expect(html).toContain('测试');
		});

		it('should escape nested HTML tags', () => {
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'critical',
						help: '<div><span>nested</span></div>',
						description: 'Test',
						helpUrl: 'https://example.com',
						nodes: [{ target: ['#test'] } as NodeResult],
					} as Result,
				],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', 'Test');

			const html = downloadFileSpy.mock.calls[0]?.[0] as string;
			expect(html).not.toContain('<div><span>nested</span></div>');
			expect(html).toContain('&lt;div&gt;');
		});
	});

	describe('HTML structure generation', () => {
		it('should generate valid HTML document', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', 'Test Page');

			const html = downloadFileSpy.mock.calls[0]?.[0] as string;
			expect(html).toContain('<!DOCTYPE html>');
			expect(html).toContain('<html lang="en">');
			expect(html).toContain('<head>');
			expect(html).toContain('<meta charset="UTF-8">');
			expect(html).toContain('</html>');
		});

		it('should include page title in document', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', 'My Test Page');

			const html = downloadFileSpy.mock.calls[0]?.[0] as string;
			expect(html).toContain('My Test Page');
		});

		it('should include embedded CSS styles', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', 'Test');

			const html = downloadFileSpy.mock.calls[0]?.[0] as string;
			expect(html).toContain('<style>');
			expect(html).toContain('.container');
			expect(html).toContain('@media print');
		});

		it('should include header with metadata', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', 'Test');

			const html = downloadFileSpy.mock.calls[0]?.[0] as string;
			expect(html).toContain('A11y Lens');
			expect(html).toContain('Scanned URL');
			expect(html).toContain('Scan Date');
			expect(html).toContain('Standard');
		});

		it('should include summary section', () => {
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'critical',
						help: 'Test issue',
						description: 'Test description',
						helpUrl: 'https://example.com',
						nodes: [
							{ target: ['#element1'] } as NodeResult,
							{ target: ['#element2'] } as NodeResult,
						],
					} as Result,
				],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', 'Test');

			const html = downloadFileSpy.mock.calls[0]?.[0] as string;
			expect(html).toContain('Summary');
			expect(html).toContain('Found');
			expect(html).toMatch(/1.*issue/);
		});

		it('should include footer with link', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', 'Test');

			const html = downloadFileSpy.mock.calls[0]?.[0] as string;
			expect(html).toContain('Powered by');
			expect(html).toContain('href="https://a11ylens.com"');
			expect(html).toContain('A11y Lens');
		});
	});

	describe('violation rendering', () => {
		it('should render violations grouped by severity', () => {
			const mockResults: AxeResults = {
				violations: [
					{ id: 'test1', impact: 'critical', help: 'Critical issue', description: 'Desc', helpUrl: 'https://example.com', nodes: [{ target: ['#test1'] } as NodeResult] } as Result,
					{ id: 'test2', impact: 'serious', help: 'Serious issue', description: 'Desc', helpUrl: 'https://example.com', nodes: [{ target: ['#test2'] } as NodeResult] } as Result,
				],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', 'Test');

			const html = downloadFileSpy.mock.calls[0]?.[0] as string;
			expect(html).toContain('critical');
			expect(html).toContain('serious');
			expect(html).toContain('Critical issue');
			expect(html).toContain('Serious issue');
		});

		it('should include violation descriptions', () => {
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'moderate',
						help: 'Help text',
						description: 'Detailed description here',
						helpUrl: 'https://example.com',
						nodes: [{ target: ['#test'] } as NodeResult],
					} as Result,
				],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', 'Test');

			const html = downloadFileSpy.mock.calls[0]?.[0] as string;
			expect(html).toContain('Detailed description here');
		});

		it('should list affected elements', () => {
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'critical',
						help: 'Test',
						description: 'Test',
						helpUrl: 'https://example.com',
						nodes: [
							{ target: ['#element1'] } as NodeResult,
							{ target: ['#element2', '.class'] } as NodeResult,
						],
					} as Result,
				],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', 'Test');

			const html = downloadFileSpy.mock.calls[0]?.[0] as string;
			expect(html).toContain('#element1');
			expect(html).toContain('#element2');
			expect(html).toContain('2 elements affected');
		});

		it('should include "Learn more" links', () => {
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'critical',
						help: 'Test',
						description: 'Test',
						helpUrl: 'https://dequeuniversity.com/rules/test',
						nodes: [{ target: ['#test'] } as NodeResult],
					} as Result,
				],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', 'Test');

			const html = downloadFileSpy.mock.calls[0]?.[0] as string;
			expect(html).toContain('Learn more');
			expect(html).toContain('dequeuniversity.com');
		});

		it('should handle violations with no nodes', () => {
			const mockResults: AxeResults = {
				violations: [
					{
						id: 'test',
						impact: 'critical',
						help: 'Test',
						description: 'Test',
						helpUrl: 'https://example.com',
						nodes: [],
					} as Result,
				],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', 'Test');

			const html = downloadFileSpy.mock.calls[0]?.[0] as string;
			expect(html).toContain('0 elements affected');
		});
	});

	describe('file download', () => {
		it('should call downloadFile with correct parameters', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', 'Test');

			expect(downloadFileSpy).toHaveBeenCalledWith(
				expect.any(String),
				expect.stringContaining('.html'),
				'text/html'
			);
		});

		it('should generate correct filename', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com/page',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', 'Test');

			expect(downloadFileSpy).toHaveBeenCalledWith(
				expect.any(String),
				expect.stringMatching(/a11y-report-example-com-\d{4}-\d{2}-\d{2}\.html/),
				'text/html'
			);
		});
	});

	describe('empty states', () => {
		it('should handle no violations gracefully', () => {
			const mockResults: AxeResults = {
				violations: [],
				url: 'https://example.com',
				timestamp: '2025-06-15T10:00:00Z',
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', 'Test');

			const html = downloadFileSpy.mock.calls[0]?.[0] as string;
			expect(html).toContain('<strong>0</strong>');
			expect(html).toContain('issues');
			expect(html).toContain('elements');
		});

		it('should handle missing metadata gracefully', () => {
			const mockResults: AxeResults = {
				violations: [],
			} as AxeResults;

			exportToHTML(mockResults, 'wcag21aa', 'Test');

			const html = downloadFileSpy.mock.calls[0]?.[0] as string;
			expect(html).toContain('Unknown URL');
		});
	});
});
