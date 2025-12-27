import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@/test/utils/testUtils';
import userEvent from '@testing-library/user-event';
import { Header } from '../Header';

describe('Header', () => {
	it('should render app title', () => {
		render(<Header scansRemaining={5} isPro={false} onSettingsClick={vi.fn()} />);

		expect(screen.getByText('A11y Lens')).toBeInTheDocument();
	});

	it('should render logo SVG', () => {
		const { container } = render(<Header scansRemaining={5} isPro={false} onSettingsClick={vi.fn()} />);

		const logoContainer = container.querySelector('.bg-primary-600');
		expect(logoContainer).toBeInTheDocument();
		const svg = logoContainer?.querySelector('svg');
		expect(svg).toBeInTheDocument();
		expect(svg).toHaveAttribute('aria-hidden', 'true');
	});

	it('should display scans remaining for free users', () => {
		render(<Header scansRemaining={3} isPro={false} onSettingsClick={vi.fn()} />);

		expect(screen.getByText('3 scans remaining this month')).toBeInTheDocument();
	});

	it('should display singular "scan" when 1 scan remaining', () => {
		render(<Header scansRemaining={1} isPro={false} onSettingsClick={vi.fn()} />);

		expect(screen.getByText('1 scan remaining this month')).toBeInTheDocument();
	});

	it('should display "Pro" badge for pro users instead of scan count', () => {
		render(<Header scansRemaining={5} isPro={true} onSettingsClick={vi.fn()} />);

		expect(screen.getByText('Pro')).toBeInTheDocument();
		expect(screen.queryByText(/scans left/i)).not.toBeInTheDocument();
	});

	it('should call onSettingsClick when settings button is clicked', async () => {
		const handleSettingsClick = vi.fn();
		render(<Header scansRemaining={5} isPro={false} onSettingsClick={handleSettingsClick} />);

		const settingsButton = screen.getByRole('button', { name: /settings/i });
		await userEvent.click(settingsButton);

		expect(handleSettingsClick).toHaveBeenCalledTimes(1);
	});

	it('should have settings button with correct ARIA label', () => {
		render(<Header scansRemaining={5} isPro={false} onSettingsClick={vi.fn()} />);

		const settingsButton = screen.getByRole('button', { name: /settings/i });
		expect(settingsButton).toHaveAttribute('aria-label', 'Settings');
	});

	it('should render settings icon as SVG', () => {
		const { container } = render(<Header scansRemaining={5} isPro={false} onSettingsClick={vi.fn()} />);

		const settingsButton = screen.getByRole('button', { name: /settings/i });
		const svg = settingsButton.querySelector('svg');
		expect(svg).toBeInTheDocument();
	});
});
