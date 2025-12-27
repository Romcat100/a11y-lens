import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@/test/utils/testUtils';
import userEvent from '@testing-library/user-event';
import { SettingsPanel } from '../SettingsPanel';
import * as licenseValidator from '@/lib/licenseValidator';

vi.mock('@/lib/licenseValidator');

describe('SettingsPanel', () => {
	const defaultProps = {
		licenseKey: '',
		onLicenseKeyChange: vi.fn(),
		onClose: vi.fn(),
		isPro: false,
	};

	it('should render settings title', () => {
		render(<SettingsPanel {...defaultProps} />);

		expect(screen.getByText('Settings')).toBeInTheDocument();
	});

	it('should render license key input field', () => {
		render(<SettingsPanel {...defaultProps} />);

		expect(screen.getByLabelText('License Key')).toBeInTheDocument();
	});

	it('should render helper text', () => {
		render(<SettingsPanel {...defaultProps} />);

		expect(
			screen.getByText('Enter your Pro license key to unlock unlimited scans')
		).toBeInTheDocument();
	});

	it('should render input with correct placeholder', () => {
		render(<SettingsPanel {...defaultProps} />);

		const input = screen.getByLabelText('License Key');
		expect(input).toHaveAttribute('placeholder', 'XXXX-XXXX-XXXX-XXXX');
	});

	it('should render save button', () => {
		render(<SettingsPanel {...defaultProps} />);

		expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
	});

	it('should render close button with correct ARIA label', () => {
		render(<SettingsPanel {...defaultProps} />);

		expect(
			screen.getByRole('button', { name: 'Close settings' })
		).toBeInTheDocument();
	});

	it('should call onClose when close button is clicked', async () => {
		const handleClose = vi.fn();
		render(<SettingsPanel {...defaultProps} onClose={handleClose} />);

		await userEvent.click(screen.getByRole('button', { name: 'Close settings' }));

		expect(handleClose).toHaveBeenCalledTimes(1);
	});

	it('should update input value when typing', async () => {
		render(<SettingsPanel {...defaultProps} />);

		const input = screen.getByLabelText('License Key');
		await userEvent.type(input, 'TEST-KEY');

		expect(input).toHaveValue('TEST-KEY');
	});

	it('should clear error when typing in input', async () => {
		vi.mocked(licenseValidator.validateLicenseKey).mockReturnValue({
			valid: false,
			error: 'Invalid license key',
		});

		render(<SettingsPanel {...defaultProps} />);

		const input = screen.getByLabelText('License Key');

		// Enter invalid key and save to trigger error
		await userEvent.type(input, 'INVALID');
		await userEvent.click(screen.getByRole('button', { name: 'Save' }));

		expect(screen.getByText('Invalid license key')).toBeInTheDocument();

		// Type in input should clear error
		await userEvent.type(input, 'X');

		expect(screen.queryByText('Invalid license key')).not.toBeInTheDocument();
	});

	it('should call validateLicenseKey when save is clicked with non-empty input', async () => {
		const validateSpy = vi
			.mocked(licenseValidator.validateLicenseKey)
			.mockReturnValue({ valid: true });

		render(<SettingsPanel {...defaultProps} />);

		const input = screen.getByLabelText('License Key');
		await userEvent.type(input, 'VALID-KEY-1234-5678');
		await userEvent.click(screen.getByRole('button', { name: 'Save' }));

		expect(validateSpy).toHaveBeenCalledWith('VALID-KEY-1234-5678');
	});

	it('should save valid license key in uppercase and close', async () => {
		const handleLicenseKeyChange = vi.fn();
		const handleClose = vi.fn();
		vi.mocked(licenseValidator.validateLicenseKey).mockReturnValue({
			valid: true,
		});

		render(
			<SettingsPanel
				{...defaultProps}
				onLicenseKeyChange={handleLicenseKeyChange}
				onClose={handleClose}
			/>
		);

		const input = screen.getByLabelText('License Key');
		await userEvent.type(input, 'valid-key-1234-5678');
		await userEvent.click(screen.getByRole('button', { name: 'Save' }));

		await waitFor(() => {
			expect(handleLicenseKeyChange).toHaveBeenCalledWith('VALID-KEY-1234-5678');
			expect(handleClose).toHaveBeenCalledTimes(1);
		});
	});

	it('should show error message for invalid license key', async () => {
		vi.mocked(licenseValidator.validateLicenseKey).mockReturnValue({
			valid: false,
			error: 'License key is expired',
		});

		render(<SettingsPanel {...defaultProps} />);

		const input = screen.getByLabelText('License Key');
		await userEvent.type(input, 'INVALID-KEY');
		await userEvent.click(screen.getByRole('button', { name: 'Save' }));

		expect(screen.getByText('License key is expired')).toBeInTheDocument();
	});

	it('should show default error message if validateLicenseKey returns no error message', async () => {
		vi.mocked(licenseValidator.validateLicenseKey).mockReturnValue({
			valid: false,
		});

		render(<SettingsPanel {...defaultProps} />);

		const input = screen.getByLabelText('License Key');
		await userEvent.type(input, 'INVALID-KEY');
		await userEvent.click(screen.getByRole('button', { name: 'Save' }));

		expect(screen.getByText('Invalid license key')).toBeInTheDocument();
	});

	it('should not close when save fails validation', async () => {
		const handleClose = vi.fn();
		vi.mocked(licenseValidator.validateLicenseKey).mockReturnValue({
			valid: false,
			error: 'Invalid',
		});

		render(<SettingsPanel {...defaultProps} onClose={handleClose} />);

		const input = screen.getByLabelText('License Key');
		await userEvent.type(input, 'INVALID-KEY');
		await userEvent.click(screen.getByRole('button', { name: 'Save' }));

		expect(handleClose).not.toHaveBeenCalled();
	});

	it('should clear license key when save is clicked with empty input', async () => {
		const handleLicenseKeyChange = vi.fn();
		const handleClose = vi.fn();

		render(
			<SettingsPanel
				{...defaultProps}
				onLicenseKeyChange={handleLicenseKeyChange}
				onClose={handleClose}
			/>
		);

		await userEvent.click(screen.getByRole('button', { name: 'Save' }));

		await waitFor(() => {
			expect(handleLicenseKeyChange).toHaveBeenCalledWith('');
			expect(handleClose).toHaveBeenCalledTimes(1);
		});
	});

	it('should show "Pro license activated" message when isPro is true', () => {
		render(<SettingsPanel {...defaultProps} isPro={true} />);

		expect(screen.getByText('Pro license activated')).toBeInTheDocument();
	});

	it('should not show "Pro license activated" when isPro is false', () => {
		render(<SettingsPanel {...defaultProps} isPro={false} />);

		expect(screen.queryByText('Pro license activated')).not.toBeInTheDocument();
	});

	it('should not show "Pro license activated" when there is an error', async () => {
		vi.mocked(licenseValidator.validateLicenseKey).mockReturnValue({
			valid: false,
			error: 'Invalid',
		});

		render(<SettingsPanel {...defaultProps} isPro={true} />);

		const input = screen.getByLabelText('License Key');
		await userEvent.type(input, 'INVALID');
		await userEvent.click(screen.getByRole('button', { name: 'Save' }));

		expect(screen.queryByText('Pro license activated')).not.toBeInTheDocument();
	});

	it('should render "Remove license key" button when licenseKey exists', () => {
		render(<SettingsPanel {...defaultProps} licenseKey="SOME-KEY" />);

		expect(
			screen.getByRole('button', { name: 'Remove license key' })
		).toBeInTheDocument();
	});

	it('should not render "Remove license key" button when licenseKey is empty', () => {
		render(<SettingsPanel {...defaultProps} licenseKey="" />);

		expect(
			screen.queryByRole('button', { name: 'Remove license key' })
		).not.toBeInTheDocument();
	});

	it('should clear license key when "Remove license key" is clicked', async () => {
		const handleLicenseKeyChange = vi.fn();
		render(
			<SettingsPanel
				{...defaultProps}
				licenseKey="SOME-KEY"
				onLicenseKeyChange={handleLicenseKeyChange}
			/>
		);

		await userEvent.click(
			screen.getByRole('button', { name: 'Remove license key' })
		);

		expect(handleLicenseKeyChange).toHaveBeenCalledWith('');
	});

	it('should clear input value and error when "Remove license key" is clicked', async () => {
		vi.mocked(licenseValidator.validateLicenseKey).mockReturnValue({
			valid: false,
			error: 'Invalid',
		});

		render(<SettingsPanel {...defaultProps} licenseKey="SOME-KEY" />);

		const input = screen.getByLabelText('License Key');

		// Create an error first
		await userEvent.type(input, 'INVALID');
		await userEvent.click(screen.getByRole('button', { name: 'Save' }));
		expect(screen.getByText('Invalid')).toBeInTheDocument();

		// Clear should remove error and clear input
		await userEvent.click(
			screen.getByRole('button', { name: 'Remove license key' })
		);

		expect(screen.queryByText('Invalid')).not.toBeInTheDocument();
		expect(input).toHaveValue('');
	});

	it('should populate input with existing licenseKey prop', () => {
		render(<SettingsPanel {...defaultProps} licenseKey="EXISTING-KEY" />);

		const input = screen.getByLabelText('License Key');
		expect(input).toHaveValue('EXISTING-KEY');
	});
});
