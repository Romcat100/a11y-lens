import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@/test/utils/testUtils';
import userEvent from '@testing-library/user-event';
import { SettingsPanel } from '../SettingsPanel';

describe('SettingsPanel', () => {
	const defaultProps = {
		licenseKey: '',
		onLicenseKeyChange: vi.fn().mockResolvedValue({ success: true }),
		onLicenseKeyRemove: vi.fn().mockResolvedValue(undefined),
		onClose: vi.fn(),
		isPro: false,
		isValidating: false,
		activationLimit: 0,
		activationUsage: 0,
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
			screen.getByText('Enter your Pro license key to unlock unlimited scans and exports')
		).toBeInTheDocument();
	});

	it('should render input with correct placeholder', () => {
		render(<SettingsPanel {...defaultProps} />);

		const input = screen.getByLabelText('License Key');
		expect(input).toHaveAttribute('placeholder', 'Enter license key');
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
		const handleLicenseKeyChange = vi.fn().mockResolvedValue({
			success: false,
			error: 'Invalid license key',
		});

		render(<SettingsPanel {...defaultProps} onLicenseKeyChange={handleLicenseKeyChange} />);

		const input = screen.getByLabelText('License Key');

		// Enter invalid key and save to trigger error
		await userEvent.type(input, 'INVALID');
		await userEvent.click(screen.getByRole('button', { name: 'Save' }));

		await waitFor(() => {
			expect(screen.getByText('Invalid license key')).toBeInTheDocument();
		});

		// Type in input should clear error
		await userEvent.type(input, 'X');

		expect(screen.queryByText('Invalid license key')).not.toBeInTheDocument();
	});

	it('should call onLicenseKeyChange when save is clicked with non-empty input', async () => {
		const handleLicenseKeyChange = vi.fn().mockResolvedValue({ success: true });

		render(<SettingsPanel {...defaultProps} onLicenseKeyChange={handleLicenseKeyChange} />);

		const input = screen.getByLabelText('License Key');
		await userEvent.type(input, 'VALID-KEY-1234-5678');
		await userEvent.click(screen.getByRole('button', { name: 'Save' }));

		expect(handleLicenseKeyChange).toHaveBeenCalledWith('VALID-KEY-1234-5678');
	});

	it('should save valid license key and close', async () => {
		const handleLicenseKeyChange = vi.fn().mockResolvedValue({ success: true });
		const handleClose = vi.fn();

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
			expect(handleLicenseKeyChange).toHaveBeenCalledWith('valid-key-1234-5678');
			expect(handleClose).toHaveBeenCalledTimes(1);
		});
	});

	it('should show error message for invalid license key', async () => {
		const handleLicenseKeyChange = vi.fn().mockResolvedValue({
			success: false,
			error: 'License key is expired',
		});

		render(<SettingsPanel {...defaultProps} onLicenseKeyChange={handleLicenseKeyChange} />);

		const input = screen.getByLabelText('License Key');
		await userEvent.type(input, 'INVALID-KEY');
		await userEvent.click(screen.getByRole('button', { name: 'Save' }));

		await waitFor(() => {
			expect(screen.getByText('License key is expired')).toBeInTheDocument();
		});
	});

	it('should show default error message if onLicenseKeyChange returns no error message', async () => {
		const handleLicenseKeyChange = vi.fn().mockResolvedValue({
			success: false,
		});

		render(<SettingsPanel {...defaultProps} onLicenseKeyChange={handleLicenseKeyChange} />);

		const input = screen.getByLabelText('License Key');
		await userEvent.type(input, 'INVALID-KEY');
		await userEvent.click(screen.getByRole('button', { name: 'Save' }));

		await waitFor(() => {
			expect(screen.getByText('Invalid license key')).toBeInTheDocument();
		});
	});

	it('should not close when save fails validation', async () => {
		const handleClose = vi.fn();
		const handleLicenseKeyChange = vi.fn().mockResolvedValue({
			success: false,
			error: 'Invalid',
		});

		render(
			<SettingsPanel
				{...defaultProps}
				onLicenseKeyChange={handleLicenseKeyChange}
				onClose={handleClose}
			/>
		);

		const input = screen.getByLabelText('License Key');
		await userEvent.type(input, 'INVALID-KEY');
		await userEvent.click(screen.getByRole('button', { name: 'Save' }));

		await waitFor(() => {
			expect(screen.getByText('Invalid')).toBeInTheDocument();
		});

		expect(handleClose).not.toHaveBeenCalled();
	});

	it('should call onLicenseKeyRemove and close when save is clicked with empty input', async () => {
		const handleLicenseKeyRemove = vi.fn().mockResolvedValue(undefined);
		const handleClose = vi.fn();

		render(
			<SettingsPanel
				{...defaultProps}
				onLicenseKeyRemove={handleLicenseKeyRemove}
				onClose={handleClose}
			/>
		);

		await userEvent.click(screen.getByRole('button', { name: 'Save' }));

		await waitFor(() => {
			expect(handleLicenseKeyRemove).toHaveBeenCalled();
			expect(handleClose).toHaveBeenCalledTimes(1);
		});
	});

	it('should show "Pro license activated" message when isPro is true', () => {
		render(<SettingsPanel {...defaultProps} isPro={true} licenseKey="SOME-KEY" />);

		expect(screen.getByText(/Pro license activated/)).toBeInTheDocument();
	});

	it('should not show "Pro license activated" when isPro is false', () => {
		render(<SettingsPanel {...defaultProps} isPro={false} />);

		expect(screen.queryByText(/Pro license activated/)).not.toBeInTheDocument();
	});

	it('should not show "Pro license activated" when there is an error', async () => {
		const handleLicenseKeyChange = vi.fn().mockResolvedValue({
			success: false,
			error: 'Invalid',
		});

		render(
			<SettingsPanel
				{...defaultProps}
				isPro={true}
				licenseKey="SOME-KEY"
				onLicenseKeyChange={handleLicenseKeyChange}
			/>
		);

		const input = screen.getByLabelText('License Key');
		await userEvent.type(input, 'INVALID');
		await userEvent.click(screen.getByRole('button', { name: 'Save' }));

		await waitFor(() => {
			expect(screen.getByText('Invalid')).toBeInTheDocument();
		});

		expect(screen.queryByText(/Pro license activated/)).not.toBeInTheDocument();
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

	it('should call onLicenseKeyRemove when "Remove license key" is clicked', async () => {
		const handleLicenseKeyRemove = vi.fn().mockResolvedValue(undefined);
		render(
			<SettingsPanel
				{...defaultProps}
				licenseKey="SOME-KEY"
				onLicenseKeyRemove={handleLicenseKeyRemove}
			/>
		);

		await userEvent.click(
			screen.getByRole('button', { name: 'Remove license key' })
		);

		expect(handleLicenseKeyRemove).toHaveBeenCalled();
	});

	it('should clear input value and error when "Remove license key" is clicked', async () => {
		const handleLicenseKeyChange = vi.fn().mockResolvedValue({
			success: false,
			error: 'Invalid',
		});
		const handleLicenseKeyRemove = vi.fn().mockResolvedValue(undefined);

		render(
			<SettingsPanel
				{...defaultProps}
				licenseKey="SOME-KEY"
				onLicenseKeyChange={handleLicenseKeyChange}
				onLicenseKeyRemove={handleLicenseKeyRemove}
			/>
		);

		const input = screen.getByLabelText('License Key');

		// Create an error first
		await userEvent.type(input, 'INVALID');
		await userEvent.click(screen.getByRole('button', { name: 'Save' }));

		await waitFor(() => {
			expect(screen.getByText('Invalid')).toBeInTheDocument();
		});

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

	it('should show activation count when isPro and has activation info', () => {
		render(
			<SettingsPanel
				{...defaultProps}
				isPro={true}
				licenseKey="SOME-UUID-KEY"
				activationLimit={3}
				activationUsage={2}
			/>
		);

		expect(screen.getByText(/2\/3 devices/)).toBeInTheDocument();
	});

	it('should show validating state when isValidating is true', () => {
		render(<SettingsPanel {...defaultProps} isValidating={true} />);

		expect(screen.getByRole('button', { name: 'Validating...' })).toBeInTheDocument();
	});

	it('should disable input and button when isValidating is true', () => {
		render(<SettingsPanel {...defaultProps} isValidating={true} />);

		const input = screen.getByLabelText('License Key');
		expect(input).toBeDisabled();
		expect(screen.getByRole('button', { name: 'Validating...' })).toBeDisabled();
	});

	it('should render upgrade section when not Pro', () => {
		render(<SettingsPanel {...defaultProps} isPro={false} />);

		expect(screen.getByText('Upgrade to Pro')).toBeInTheDocument();
		expect(screen.getByText('Annual')).toBeInTheDocument();
		expect(screen.getByText('Monthly')).toBeInTheDocument();
		expect(screen.getByText('$99')).toBeInTheDocument();
		expect(screen.getByText('$12')).toBeInTheDocument();
	});

	it('should not render upgrade section when Pro', () => {
		render(<SettingsPanel {...defaultProps} isPro={true} licenseKey="KEY" />);

		expect(screen.queryByText('Upgrade to Pro')).not.toBeInTheDocument();
	});
});
