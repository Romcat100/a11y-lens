import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@/test/utils/testUtils';
import userEvent from '@testing-library/user-event';
import { UpgradeBanner } from '../UpgradeBanner';

describe('UpgradeBanner', () => {
	it('should not render when scans remaining is greater than 1', () => {
		const { container } = render(
			<UpgradeBanner scansRemaining={3} onUpgradeClick={vi.fn()} />
		);

		expect(container).toBeEmptyDOMElement();
	});

	it('should render warning banner when scans remaining is 1', () => {
		render(<UpgradeBanner scansRemaining={1} onUpgradeClick={vi.fn()} />);

		expect(screen.getByText('1 scan remaining this month')).toBeInTheDocument();
		expect(screen.getByText(/upgrade to pro for unlimited scans/i)).toBeInTheDocument();
	});

	it('should render critical banner when scans remaining is 0', () => {
		render(<UpgradeBanner scansRemaining={0} onUpgradeClick={vi.fn()} />);

		expect(screen.getByText('Monthly scan limit reached')).toBeInTheDocument();
		expect(
			screen.getByText(/you've used all 10 free scans this month/i)
		).toBeInTheDocument();
	});

	it('should have upgrade link with correct href', () => {
		render(<UpgradeBanner scansRemaining={1} onUpgradeClick={vi.fn()} />);

		const link = screen.getByRole('link', { name: /upgrade to pro/i });
		expect(link).toHaveAttribute('href', expect.stringContaining('lemonsqueezy.com/checkout'));
		expect(link).toHaveAttribute('target', '_blank');
		expect(link).toHaveAttribute('rel', 'noopener noreferrer');
	});

	it('should call onUpgradeClick when link is clicked', async () => {
		const handleUpgradeClick = vi.fn();
		render(<UpgradeBanner scansRemaining={1} onUpgradeClick={handleUpgradeClick} />);

		await userEvent.click(screen.getByRole('link', { name: /upgrade to pro/i }));

		expect(handleUpgradeClick).toHaveBeenCalledTimes(1);
	});

	it('should display upgrade price in link text', () => {
		render(<UpgradeBanner scansRemaining={1} onUpgradeClick={vi.fn()} />);

		expect(screen.getByText(/\$12\/month/i)).toBeInTheDocument();
	});

	it('should use different styling for blocked state vs warning state', () => {
		const { container: warningContainer } = render(
			<UpgradeBanner scansRemaining={1} onUpgradeClick={vi.fn()} />
		);
		const warningBanner = warningContainer.querySelector('div');

		const { container: blockedContainer } = render(
			<UpgradeBanner scansRemaining={0} onUpgradeClick={vi.fn()} />
		);
		const blockedBanner = blockedContainer.querySelector('div');

		// Different background colors for different states
		expect(warningBanner?.className).toContain('amber');
		expect(blockedBanner?.className).toContain('critical');
	});
});
