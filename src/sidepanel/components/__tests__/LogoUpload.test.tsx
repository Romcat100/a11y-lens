import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/preact';
import { LogoUpload } from '../LogoUpload';

describe('LogoUpload', () => {
	const defaultProps = {
		logoDataUrl: '',
		onUpload: vi.fn().mockResolvedValue({ success: true }),
		onRemove: vi.fn(),
	};

	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe('rendering without logo', () => {
		it('should render upload button', () => {
			render(<LogoUpload {...defaultProps} />);

			expect(screen.getByRole('button', { name: 'Upload' })).toBeInTheDocument();
		});

		it('should render label', () => {
			render(<LogoUpload {...defaultProps} />);

			expect(screen.getByText('Company Logo')).toBeInTheDocument();
		});

		it('should render file format hint', () => {
			render(<LogoUpload {...defaultProps} />);

			expect(screen.getByText('PNG or SVG, max 250KB')).toBeInTheDocument();
		});

		it('should render placeholder icon when no logo', () => {
			render(<LogoUpload {...defaultProps} />);

			// Should not have an img element
			expect(screen.queryByRole('img')).not.toBeInTheDocument();
		});

		it('should not render remove button when no logo', () => {
			render(<LogoUpload {...defaultProps} />);

			expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument();
		});

		it('should have hidden file input', () => {
			render(<LogoUpload {...defaultProps} />);

			const fileInput = screen.getByLabelText('Upload company logo');
			expect(fileInput).toHaveClass('hidden');
		});

		it('should accept only PNG and SVG files', () => {
			render(<LogoUpload {...defaultProps} />);

			const fileInput = screen.getByLabelText('Upload company logo');
			expect(fileInput).toHaveAttribute('accept', 'image/png,image/svg+xml');
		});
	});

	describe('rendering with logo', () => {
		it('should render logo preview', () => {
			render(<LogoUpload {...defaultProps} logoDataUrl="data:image/png;base64,abc123" />);

			const img = screen.getByRole('img', { name: 'Company logo preview' });
			expect(img).toBeInTheDocument();
			expect(img).toHaveAttribute('src', 'data:image/png;base64,abc123');
		});

		it('should render Change button instead of Upload', () => {
			render(<LogoUpload {...defaultProps} logoDataUrl="data:image/png;base64,abc123" />);

			expect(screen.getByRole('button', { name: 'Change' })).toBeInTheDocument();
			expect(screen.queryByRole('button', { name: 'Upload' })).not.toBeInTheDocument();
		});

		it('should render Remove button', () => {
			render(<LogoUpload {...defaultProps} logoDataUrl="data:image/png;base64,abc123" />);

			expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument();
		});
	});

	describe('upload interaction', () => {
		it('should trigger file input when upload button clicked', () => {
			render(<LogoUpload {...defaultProps} />);

			const fileInput = screen.getByLabelText('Upload company logo');
			const clickSpy = vi.spyOn(fileInput, 'click');

			const uploadButton = screen.getByRole('button', { name: 'Upload' });
			fireEvent.click(uploadButton);

			expect(clickSpy).toHaveBeenCalled();
		});

		it('should call onUpload when file is selected', async () => {
			const onUpload = vi.fn().mockResolvedValue({ success: true });
			render(<LogoUpload {...defaultProps} onUpload={onUpload} />);

			const fileInput = screen.getByLabelText('Upload company logo');
			const file = new File(['test'], 'logo.png', { type: 'image/png' });

			Object.defineProperty(fileInput, 'files', {
				value: [file],
			});

			fireEvent.change(fileInput);

			await waitFor(() => {
				expect(onUpload).toHaveBeenCalledWith(file);
			});
		});

		it('should show alert on upload error', async () => {
			const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
			const onUpload = vi.fn().mockResolvedValue({ success: false, error: 'File too large' });
			render(<LogoUpload {...defaultProps} onUpload={onUpload} />);

			const fileInput = screen.getByLabelText('Upload company logo');
			const file = new File(['test'], 'logo.png', { type: 'image/png' });

			Object.defineProperty(fileInput, 'files', {
				value: [file],
			});

			fireEvent.change(fileInput);

			await waitFor(() => {
				expect(alertSpy).toHaveBeenCalledWith('File too large');
			});

			alertSpy.mockRestore();
		});

		it('should reset file input after selection', async () => {
			const onUpload = vi.fn().mockResolvedValue({ success: true });
			render(<LogoUpload {...defaultProps} onUpload={onUpload} />);

			const fileInput = screen.getByLabelText('Upload company logo') as HTMLInputElement;
			const file = new File(['test'], 'logo.png', { type: 'image/png' });

			Object.defineProperty(fileInput, 'files', {
				value: [file],
				configurable: true,
			});

			fireEvent.change(fileInput);

			await waitFor(() => {
				expect(onUpload).toHaveBeenCalled();
			});

			// File input value should be reset
			expect(fileInput.value).toBe('');
		});

		it('should not call onUpload if no file selected', () => {
			const onUpload = vi.fn();
			render(<LogoUpload {...defaultProps} onUpload={onUpload} />);

			const fileInput = screen.getByLabelText('Upload company logo');

			Object.defineProperty(fileInput, 'files', {
				value: [],
			});

			fireEvent.change(fileInput);

			expect(onUpload).not.toHaveBeenCalled();
		});
	});

	describe('remove interaction', () => {
		it('should call onRemove when remove button clicked', () => {
			const onRemove = vi.fn();
			render(<LogoUpload {...defaultProps} logoDataUrl="data:image/png;base64,abc123" onRemove={onRemove} />);

			const removeButton = screen.getByRole('button', { name: 'Remove' });
			fireEvent.click(removeButton);

			expect(onRemove).toHaveBeenCalled();
		});
	});

	describe('accessibility', () => {
		it('should have accessible file input label', () => {
			render(<LogoUpload {...defaultProps} />);

			expect(screen.getByLabelText('Upload company logo')).toBeInTheDocument();
		});

		it('should have proper button roles', () => {
			render(<LogoUpload {...defaultProps} logoDataUrl="data:image/png;base64,abc123" />);

			expect(screen.getByRole('button', { name: 'Change' })).toBeInTheDocument();
			expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument();
		});

		it('should have alt text on logo image', () => {
			render(<LogoUpload {...defaultProps} logoDataUrl="data:image/png;base64,abc123" />);

			const img = screen.getByRole('img');
			expect(img).toHaveAttribute('alt', 'Company logo preview');
		});
	});
});
