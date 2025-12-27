import { describe, it, expect } from 'vitest';
import { render, screen } from '@/test/utils/testUtils';
import { EmptyState } from '../EmptyState';

describe('EmptyState', () => {
	it('should render instruction text', () => {
		render(<EmptyState />);

		expect(screen.getByText(/click/i)).toBeInTheDocument();
		expect(screen.getByText(/scan page/i)).toBeInTheDocument();
		expect(screen.getByText(/to check for accessibility issues/i)).toBeInTheDocument();
	});

	it('should render magnifying glass icon', () => {
		const { container } = render(<EmptyState />);

		const svg = container.querySelector('svg');
		expect(svg).toBeInTheDocument();
		expect(svg).toHaveAttribute('aria-hidden', 'true');
	});

	it('should render centered content', () => {
		const { container } = render(<EmptyState />);

		const wrapper = container.firstChild as HTMLElement;
		expect(wrapper).toHaveClass('flex', 'flex-col', 'items-center', 'text-center');
	});
});
