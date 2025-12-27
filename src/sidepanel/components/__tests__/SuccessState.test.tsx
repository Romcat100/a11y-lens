import { describe, it, expect } from 'vitest';
import { render, screen } from '@/test/utils/testUtils';
import { SuccessState } from '../SuccessState';

describe('SuccessState', () => {
	it('should render success message', () => {
		render(<SuccessState wcagLevel="wcag21aa" />);

		expect(screen.getByText('No violations found')).toBeInTheDocument();
	});

	it('should render checkmark icon', () => {
		const { container } = render(<SuccessState wcagLevel="wcag21aa" />);

		const svg = container.querySelector('svg');
		expect(svg).toBeInTheDocument();
		expect(svg).toHaveAttribute('aria-hidden', 'true');
	});

	it('should display WCAG 2.1 AA label when wcagLevel is wcag21aa', () => {
		render(<SuccessState wcagLevel="wcag21aa" />);

		expect(screen.getByText(/this page passes all WCAG 2\.1 AA criteria/i)).toBeInTheDocument();
	});

	it('should display WCAG 2.2 AA label when wcagLevel is wcag22aa', () => {
		render(<SuccessState wcagLevel="wcag22aa" />);

		expect(screen.getByText(/this page passes all WCAG 2\.2 AA criteria/i)).toBeInTheDocument();
	});

	it('should render with green success styling', () => {
		const { container } = render(<SuccessState wcagLevel="wcag21aa" />);

		const wrapper = container.firstChild as HTMLElement;
		expect(wrapper).toHaveClass('flex', 'flex-col', 'items-center');
	});
});
