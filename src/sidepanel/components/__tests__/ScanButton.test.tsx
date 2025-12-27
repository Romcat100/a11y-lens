import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@/test/utils/testUtils';
import userEvent from '@testing-library/user-event';
import { ScanButton } from '../ScanButton';

describe('ScanButton', () => {
	it('should render with default text when not scanning', () => {
		render(<ScanButton onClick={vi.fn()} isScanning={false} />);

		expect(screen.getByRole('button')).toHaveTextContent('Scan Page!');
	});

	it('should call onClick handler when clicked', async () => {
		const handleClick = vi.fn();
		render(<ScanButton onClick={handleClick} isScanning={false} />);

		await userEvent.click(screen.getByRole('button'));

		expect(handleClick).toHaveBeenCalledTimes(1);
	});

	it('should show scanning text when isScanning is true', () => {
		render(<ScanButton onClick={vi.fn()} isScanning={true} />);

		expect(screen.getByRole('button')).toHaveTextContent('Scanning...');
	});

	it('should be disabled when isScanning is true', () => {
		render(<ScanButton onClick={vi.fn()} isScanning={true} />);

		expect(screen.getByRole('button')).toBeDisabled();
	});

	it('should be disabled when disabled prop is true', () => {
		render(<ScanButton onClick={vi.fn()} isScanning={false} disabled={true} />);

		expect(screen.getByRole('button')).toBeDisabled();
	});

	it('should not call onClick when disabled', async () => {
		const handleClick = vi.fn();
		render(<ScanButton onClick={handleClick} isScanning={false} disabled={true} />);

		await userEvent.click(screen.getByRole('button'));

		expect(handleClick).not.toHaveBeenCalled();
	});

	it('should not call onClick when scanning', async () => {
		const handleClick = vi.fn();
		render(<ScanButton onClick={handleClick} isScanning={true} />);

		await userEvent.click(screen.getByRole('button'));

		expect(handleClick).not.toHaveBeenCalled();
	});
});
