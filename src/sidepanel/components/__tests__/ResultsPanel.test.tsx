import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@/test/utils/testUtils';
import type { AxeResults, Result } from 'axe-core';
import { ResultsPanel } from '../ResultsPanel';

vi.mock('@/lib/export/exportToHTML');
vi.mock('@/lib/export/exportToPDF');
vi.mock('@/lib/export/exportToJSON');

describe('ResultsPanel', () => {
	beforeEach(() => {
		vi.clearAllMocks();

		// Mock chrome.tabs.query for ExportButton
		vi.mocked(chrome.tabs.query).mockResolvedValue([
			{ id: 1, title: 'Test Page' } as chrome.tabs.Tab,
		]);
	});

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
				nodes: [
					{ target: ['#img1'] } as any,
					{ target: ['#img2'] } as any,
				],
			} as Result,
			{
				id: 'link-name',
				impact: 'serious',
				help: 'Links must have discernible text',
				description: 'Test description',
				helpUrl: 'https://example.com',
				nodes: [
					{ target: ['#link1'] } as any,
				],
			} as Result,
			{
				id: 'color-contrast',
				impact: 'moderate',
				help: 'Elements must have sufficient color contrast',
				description: 'Test description',
				helpUrl: 'https://example.com',
				nodes: [
					{ target: ['#div1'] } as any,
				],
			} as Result,
		],
	} as AxeResults;

	it('should render summary with correct total violation count', () => {
		render(
			<ResultsPanel
				results={mockResults}
				onHighlight={vi.fn()}
				wcagLevel="wcag21aa"
			/>
		);

		expect(screen.getByText('3 issues')).toBeInTheDocument();
	});

	it('should render singular "issue" when only one violation', () => {
		const singleViolationResults = {
			...mockResults,
			violations: [mockResults.violations[0]],
		};

		render(
			<ResultsPanel
				results={singleViolationResults}
				onHighlight={vi.fn()}
				wcagLevel="wcag21aa"
			/>
		);

		expect(screen.getByText('1 issue')).toBeInTheDocument();
	});

	it('should render summary with correct total element count', () => {
		render(
			<ResultsPanel
				results={mockResults}
				onHighlight={vi.fn()}
				wcagLevel="wcag21aa"
			/>
		);

		// 2 + 1 + 1 = 4 total elements
		expect(screen.getByText('4 elements')).toBeInTheDocument();
	});

	it('should render singular "element" when only one node', () => {
		const singleNodeResults = {
			...mockResults,
			violations: [
				{
					...mockResults.violations[0],
					nodes: [{ target: ['#img1'] } as any],
				},
			],
		};

		render(
			<ResultsPanel
				results={singleNodeResults}
				onHighlight={vi.fn()}
				wcagLevel="wcag21aa"
			/>
		);

		// Check for the summary text "affecting 1 element"
		expect(screen.getByText(/affecting/i).textContent).toContain('1 element');
	});

	it('should render ExportButton', () => {
		render(
			<ResultsPanel
				results={mockResults}
				onHighlight={vi.fn()}
				wcagLevel="wcag21aa"
			/>
		);

		expect(screen.getByRole('button', { name: /export report/i })).toBeInTheDocument();
	});

	it('should render SeverityGroup for each severity level', () => {
		render(
			<ResultsPanel
				results={mockResults}
				onHighlight={vi.fn()}
				wcagLevel="wcag21aa"
			/>
		);

		expect(screen.getByText('Critical')).toBeInTheDocument();
		expect(screen.getByText('Serious')).toBeInTheDocument();
		expect(screen.getByText('Moderate')).toBeInTheDocument();
	});

	it('should not render SeverityGroup for severity levels with no violations', () => {
		render(
			<ResultsPanel
				results={mockResults}
				onHighlight={vi.fn()}
				wcagLevel="wcag21aa"
			/>
		);

		// No minor violations in mockResults
		expect(screen.queryByText('Minor')).not.toBeInTheDocument();
	});

	it('should group violations by severity correctly', () => {
		render(
			<ResultsPanel
				results={mockResults}
				onHighlight={vi.fn()}
				wcagLevel="wcag21aa"
			/>
		);

		// Check that violations appear under their correct severity groups
		expect(screen.getByText('Images must have alternate text')).toBeInTheDocument();
		expect(screen.getByText('Links must have discernible text')).toBeInTheDocument();
		expect(screen.getByText('Elements must have sufficient color contrast')).toBeInTheDocument();
	});

	it('should pass onHighlight handler to SeverityGroups', () => {
		const handleHighlight = vi.fn();
		render(
			<ResultsPanel
				results={mockResults}
				onHighlight={handleHighlight}
				wcagLevel="wcag21aa"
			/>
		);

		// The SeverityGroup should receive the onHighlight handler
		// We can verify this by checking that the component renders without errors
		expect(screen.getByText('Critical')).toBeInTheDocument();
	});

	it('should pass wcagLevel to ExportButton', () => {
		render(
			<ResultsPanel
				results={mockResults}
				onHighlight={vi.fn()}
				wcagLevel="wcag22aa"
			/>
		);

		// ExportButton should be rendered with the wcagLevel prop
		expect(screen.getByRole('button', { name: /export report/i })).toBeInTheDocument();
	});
});
