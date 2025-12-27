import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@/test/utils/testUtils';
import userEvent from '@testing-library/user-event';
import { WcagToggle } from '../WcagToggle';

describe('WcagToggle', () => {
	it('should render both WCAG 2.1 and 2.2 options', () => {
		render(<WcagToggle value="wcag21aa" onChange={vi.fn()} />);

		expect(screen.getByRole('radio', { name: /wcag 2\.1 aa/i })).toBeInTheDocument();
		expect(screen.getByRole('radio', { name: /wcag 2\.2 aa/i })).toBeInTheDocument();
	});

	it('should mark WCAG 2.1 as checked when value is wcag21aa', () => {
		render(<WcagToggle value="wcag21aa" onChange={vi.fn()} />);

		const wcag21Button = screen.getByRole('radio', { name: /wcag 2\.1 aa/i });
		const wcag22Button = screen.getByRole('radio', { name: /wcag 2\.2 aa/i });

		expect(wcag21Button).toHaveAttribute('aria-checked', 'true');
		expect(wcag22Button).toHaveAttribute('aria-checked', 'false');
	});

	it('should mark WCAG 2.2 as checked when value is wcag22aa', () => {
		render(<WcagToggle value="wcag22aa" onChange={vi.fn()} />);

		const wcag21Button = screen.getByRole('radio', { name: /wcag 2\.1 aa/i });
		const wcag22Button = screen.getByRole('radio', { name: /wcag 2\.2 aa/i });

		expect(wcag21Button).toHaveAttribute('aria-checked', 'false');
		expect(wcag22Button).toHaveAttribute('aria-checked', 'true');
	});

	it('should call onChange with wcag21aa when WCAG 2.1 button is clicked', async () => {
		const handleChange = vi.fn();
		render(<WcagToggle value="wcag22aa" onChange={handleChange} />);

		await userEvent.click(screen.getByRole('radio', { name: /wcag 2\.1 aa/i }));

		expect(handleChange).toHaveBeenCalledWith('wcag21aa');
	});

	it('should call onChange with wcag22aa when WCAG 2.2 button is clicked', async () => {
		const handleChange = vi.fn();
		render(<WcagToggle value="wcag21aa" onChange={handleChange} />);

		await userEvent.click(screen.getByRole('radio', { name: /wcag 2\.2 aa/i }));

		expect(handleChange).toHaveBeenCalledWith('wcag22aa');
	});

	it('should disable both buttons when disabled prop is true', () => {
		render(<WcagToggle value="wcag21aa" onChange={vi.fn()} disabled={true} />);

		expect(screen.getByRole('radio', { name: /wcag 2\.1 aa/i })).toBeDisabled();
		expect(screen.getByRole('radio', { name: /wcag 2\.2 aa/i })).toBeDisabled();
	});

	it('should not call onChange when disabled', async () => {
		const handleChange = vi.fn();
		render(<WcagToggle value="wcag21aa" onChange={handleChange} disabled={true} />);

		await userEvent.click(screen.getByRole('radio', { name: /wcag 2\.2 aa/i }));

		expect(handleChange).not.toHaveBeenCalled();
	});

	it('should have radiogroup role on container', () => {
		render(<WcagToggle value="wcag21aa" onChange={vi.fn()} />);

		expect(screen.getByRole('radiogroup')).toBeInTheDocument();
	});

	it('should have accessible label on radiogroup', () => {
		render(<WcagToggle value="wcag21aa" onChange={vi.fn()} />);

		expect(screen.getByRole('radiogroup')).toHaveAccessibleName('WCAG conformance level');
	});
});
