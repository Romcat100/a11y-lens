import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@/test/utils/testUtils';
import userEvent from '@testing-library/user-event';
import type { Result } from 'axe-core';
import { SeverityGroup } from '../SeverityGroup';

describe('SeverityGroup', () => {
	const mockViolations: Result[] = [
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
			impact: 'critical',
			help: 'Links must have discernible text',
			description: 'Test description',
			helpUrl: 'https://example.com',
			nodes: [
				{ target: ['#link1'] } as any,
			],
		} as Result,
	];

	it('should render severity label for critical', () => {
		render(
			<SeverityGroup
				severity="critical"
				violations={mockViolations}
				onHighlight={vi.fn()}
			/>
		);

		expect(screen.getByText('Critical')).toBeInTheDocument();
	});

	it('should render severity label for serious', () => {
		render(
			<SeverityGroup
				severity="serious"
				violations={mockViolations}
				onHighlight={vi.fn()}
			/>
		);

		expect(screen.getByText('Serious')).toBeInTheDocument();
	});

	it('should render severity label for moderate', () => {
		render(
			<SeverityGroup
				severity="moderate"
				violations={mockViolations}
				onHighlight={vi.fn()}
			/>
		);

		expect(screen.getByText('Moderate')).toBeInTheDocument();
	});

	it('should render severity label for minor', () => {
		render(
			<SeverityGroup
				severity="minor"
				violations={mockViolations}
				onHighlight={vi.fn()}
			/>
		);

		expect(screen.getByText('Minor')).toBeInTheDocument();
	});

	it('should display correct violation count', () => {
		render(
			<SeverityGroup
				severity="critical"
				violations={mockViolations}
				onHighlight={vi.fn()}
			/>
		);

		expect(screen.getByText(/2 rules/i)).toBeInTheDocument();
	});

	it('should display singular "rule" when only one violation', () => {
		const singleViolation = [mockViolations[0]];
		render(
			<SeverityGroup
				severity="critical"
				violations={singleViolation}
				onHighlight={vi.fn()}
			/>
		);

		expect(screen.getByText(/1 rule/i)).toBeInTheDocument();
	});

	it('should display correct total element count', () => {
		render(
			<SeverityGroup
				severity="critical"
				violations={mockViolations}
				onHighlight={vi.fn()}
			/>
		);

		// 2 nodes + 1 node = 3 total elements
		expect(screen.getByText(/3 elements/i)).toBeInTheDocument();
	});

	it('should display singular "element" when only one node', () => {
		const singleNodeViolation = [
			{
				...mockViolations[0],
				nodes: [{ target: ['#img1'] } as any],
			},
		];
		render(
			<SeverityGroup
				severity="critical"
				violations={singleNodeViolation}
				onHighlight={vi.fn()}
			/>
		);

		expect(screen.getByText('1 rule, 1 element')).toBeInTheDocument();
	});

	it('should be expanded by default', () => {
		render(
			<SeverityGroup
				severity="critical"
				violations={mockViolations}
				onHighlight={vi.fn()}
			/>
		);

		const buttons = screen.getAllByRole('button');
		const severityButton = buttons.find(btn => btn.getAttribute('aria-expanded') !== null);
		expect(severityButton).toHaveAttribute('aria-expanded', 'true');
	});

	it('should collapse when header is clicked', async () => {
		render(
			<SeverityGroup
				severity="critical"
				violations={mockViolations}
				onHighlight={vi.fn()}
			/>
		);

		const buttons = screen.getAllByRole('button');
		const severityButton = buttons.find(btn => btn.getAttribute('aria-expanded') !== null);
		if (severityButton) {
			await userEvent.click(severityButton);
			expect(severityButton).toHaveAttribute('aria-expanded', 'false');
		}
	});

	it('should expand when clicked again', async () => {
		render(
			<SeverityGroup
				severity="critical"
				violations={mockViolations}
				onHighlight={vi.fn()}
			/>
		);

		const buttons = screen.getAllByRole('button');
		const severityButton = buttons.find(btn => btn.getAttribute('aria-expanded') !== null);

		if (severityButton) {
			// Collapse
			await userEvent.click(severityButton);
			expect(severityButton).toHaveAttribute('aria-expanded', 'false');

			// Expand
			await userEvent.click(severityButton);
			expect(severityButton).toHaveAttribute('aria-expanded', 'true');
		}
	});

	it('should render IssueCard for each violation', () => {
		render(
			<SeverityGroup
				severity="critical"
				violations={mockViolations}
				onHighlight={vi.fn()}
			/>
		);

		expect(screen.getByText('Images must have alternate text')).toBeInTheDocument();
		expect(screen.getByText('Links must have discernible text')).toBeInTheDocument();
	});

	it('should pass onHighlight handler to IssueCards', async () => {
		const handleHighlight = vi.fn();
		render(
			<SeverityGroup
				severity="critical"
				violations={mockViolations}
				onHighlight={handleHighlight}
			/>
		);

		// Expand first IssueCard
		const issueButton = screen.getByRole('button', { name: /images must have alternate text/i });
		await userEvent.click(issueButton);

		// Click an element selector
		await userEvent.click(screen.getByText('#img1'));

		expect(handleHighlight).toHaveBeenCalledWith('#img1');
	});

	it('should render severity color indicator', () => {
		const { container } = render(
			<SeverityGroup
				severity="critical"
				violations={mockViolations}
				onHighlight={vi.fn()}
			/>
		);

		const indicator = container.querySelector('.bg-critical');
		expect(indicator).toBeInTheDocument();
		expect(indicator).toHaveAttribute('aria-hidden', 'true');
	});

	it('should render chevron icon', () => {
		const { container } = render(
			<SeverityGroup
				severity="critical"
				violations={mockViolations}
				onHighlight={vi.fn()}
			/>
		);

		const svg = container.querySelector('svg');
		expect(svg).toBeInTheDocument();
		expect(svg).toHaveAttribute('aria-hidden', 'true');
	});
});
