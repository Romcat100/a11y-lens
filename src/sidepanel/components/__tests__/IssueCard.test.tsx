import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@/test/utils/testUtils';
import userEvent from '@testing-library/user-event';
import type { Result } from 'axe-core';
import { IssueCard } from '../IssueCard';

describe('IssueCard', () => {
	const mockViolation: Result = {
		id: 'image-alt',
		impact: 'critical',
		help: 'Images must have alternate text',
		description: 'Ensures <img> elements have alternate text or a role of none or presentation',
		helpUrl: 'https://dequeuniversity.com/rules/axe/4.7/image-alt',
		nodes: [
			{
				target: ['#image1'],
				failureSummary: 'Fix any of the following:\nElement does not have an alt attribute',
			} as any,
			{
				target: ['.image2'],
				failureSummary: 'Fix all of the following:\nElement has empty alt attribute',
			} as any,
		],
	} as Result;

	beforeEach(() => {
		// Mock clipboard API
		Object.defineProperty(navigator, 'clipboard', {
			value: {
				writeText: vi.fn().mockResolvedValue(undefined),
			},
			writable: true,
			configurable: true,
		});
	});

	it('should render violation title', () => {
		render(<IssueCard violation={mockViolation} onHighlight={vi.fn()} />);

		expect(screen.getByText('Images must have alternate text')).toBeInTheDocument();
	});

	it('should render element count with correct pluralization', () => {
		render(<IssueCard violation={mockViolation} onHighlight={vi.fn()} />);

		expect(screen.getByText('2 elements')).toBeInTheDocument();
	});

	it('should render singular element text when only one node', () => {
		const singleNodeViolation = {
			...mockViolation,
			nodes: [mockViolation.nodes[0]],
		};
		render(<IssueCard violation={singleNodeViolation} onHighlight={vi.fn()} />);

		expect(screen.getByText('1 element')).toBeInTheDocument();
	});

	it('should be collapsed by default', () => {
		render(<IssueCard violation={mockViolation} onHighlight={vi.fn()} />);

		const expandButton = screen.getByRole('button', { expanded: false });
		expect(expandButton).toHaveAttribute('aria-expanded', 'false');
	});

	it('should expand when header is clicked', async () => {
		render(<IssueCard violation={mockViolation} onHighlight={vi.fn()} />);

		const expandButton = screen.getByRole('button', { name: /images must have alternate text/i });
		await userEvent.click(expandButton);

		expect(expandButton).toHaveAttribute('aria-expanded', 'true');
		expect(screen.getByText(mockViolation.description)).toBeVisible();
	});

	it('should collapse when clicked again', async () => {
		render(<IssueCard violation={mockViolation} onHighlight={vi.fn()} />);

		const expandButton = screen.getByRole('button', { name: /images must have alternate text/i });

		// Expand
		await userEvent.click(expandButton);
		expect(expandButton).toHaveAttribute('aria-expanded', 'true');

		// Collapse
		await userEvent.click(expandButton);
		expect(expandButton).toHaveAttribute('aria-expanded', 'false');
	});

	it('should render all affected element selectors', async () => {
		render(<IssueCard violation={mockViolation} onHighlight={vi.fn()} />);

		// Expand first
		await userEvent.click(screen.getByRole('button', { name: /images must have alternate text/i }));

		expect(screen.getByText('#image1')).toBeInTheDocument();
		expect(screen.getByText('.image2')).toBeInTheDocument();
	});

	it('should call onHighlight when element selector is clicked', async () => {
		const handleHighlight = vi.fn();
		render(<IssueCard violation={mockViolation} onHighlight={handleHighlight} />);

		// Expand first
		await userEvent.click(screen.getByRole('button', { name: /images must have alternate text/i }));

		// Click first element
		await userEvent.click(screen.getByText('#image1'));

		expect(handleHighlight).toHaveBeenCalledWith('#image1');
	});

	it('should render learn more link with correct URL', async () => {
		render(<IssueCard violation={mockViolation} onHighlight={vi.fn()} />);

		// Expand first
		await userEvent.click(screen.getByRole('button', { name: /images must have alternate text/i }));

		const learnMoreLink = screen.getByRole('link', { name: /learn more/i });
		expect(learnMoreLink).toHaveAttribute('href', mockViolation.helpUrl);
		expect(learnMoreLink).toHaveAttribute('target', '_blank');
		expect(learnMoreLink).toHaveAttribute('rel', 'noopener noreferrer');
	});

	it('should copy issue details to clipboard when copy button is clicked', async () => {
		render(<IssueCard violation={mockViolation} onHighlight={vi.fn()} />);

		// Expand first
		await userEvent.click(screen.getByRole('button', { name: /images must have alternate text/i }));

		// Click copy button
		await userEvent.click(screen.getByRole('button', { name: /copy issue details/i }));

		await waitFor(() => {
			expect(navigator.clipboard.writeText).toHaveBeenCalled();
		});

		const copiedText = vi.mocked(navigator.clipboard.writeText).mock.calls[0][0];
		expect(copiedText).toContain('Images must have alternate text');
		expect(copiedText).toContain('Affected elements (2)');
		expect(copiedText).toContain('#image1');
		expect(copiedText).toContain('.image2');
	});

	it('should show "Copied!" text after copying', async () => {
		render(<IssueCard violation={mockViolation} onHighlight={vi.fn()} />);

		// Expand first
		await userEvent.click(screen.getByRole('button', { name: /images must have alternate text/i }));

		// Initially shows "Copy"
		expect(screen.getByText('Copy')).toBeInTheDocument();

		// Click copy button
		await userEvent.click(screen.getByRole('button', { name: /copy issue details/i }));

		await waitFor(() => {
			expect(screen.getByText('Copied!')).toBeInTheDocument();
		});
	});

	it('should parse and render "Fix any of the following" sections', async () => {
		render(<IssueCard violation={mockViolation} onHighlight={vi.fn()} />);

		// Expand first
		await userEvent.click(screen.getByRole('button', { name: /images must have alternate text/i }));

		expect(screen.getByText('Fix any of the following:')).toBeInTheDocument();
		expect(screen.getByText('Element does not have an alt attribute')).toBeInTheDocument();
	});

	it('should handle clipboard errors gracefully', async () => {
		const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
		vi.mocked(navigator.clipboard.writeText).mockRejectedValueOnce(new Error('Clipboard error'));

		render(<IssueCard violation={mockViolation} onHighlight={vi.fn()} />);

		// Expand first
		await userEvent.click(screen.getByRole('button', { name: /images must have alternate text/i }));

		// Click copy button
		await userEvent.click(screen.getByRole('button', { name: /copy issue details/i }));

		await waitFor(() => {
			expect(consoleErrorSpy).toHaveBeenCalledWith(
				'[A11y Lens] Failed to copy to clipboard:',
				expect.any(Error)
			);
		});

		consoleErrorSpy.mockRestore();
	});
});
