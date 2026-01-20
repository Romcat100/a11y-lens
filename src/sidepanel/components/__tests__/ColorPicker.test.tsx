import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/preact';
import { ColorPicker } from '../ColorPicker';

describe('ColorPicker', () => {
	const defaultProps = {
		id: 'test-color',
		label: 'Test Color',
		value: '#4F46E5',
		onChange: vi.fn(),
	};

	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe('rendering', () => {
		it('should render with label', () => {
			render(<ColorPicker {...defaultProps} />);

			expect(screen.getByText('Test Color')).toBeInTheDocument();
		});

		it('should render color input with correct value', () => {
			render(<ColorPicker {...defaultProps} />);

			const colorInput = screen.getByLabelText('Test Color color picker');
			// Browser normalizes hex to lowercase
			expect(colorInput).toHaveValue('#4f46e5');
		});

		it('should render text input with correct value', () => {
			render(<ColorPicker {...defaultProps} />);

			const textInput = screen.getByLabelText('Test Color hex value');
			expect(textInput).toHaveValue('#4F46E5');
		});

		it('should have correct id on color input', () => {
			render(<ColorPicker {...defaultProps} />);

			const colorInput = document.getElementById('test-color');
			expect(colorInput).toBeInTheDocument();
			expect(colorInput).toHaveAttribute('type', 'color');
		});
	});

	describe('color input interaction', () => {
		it('should call onChange when color input changes', () => {
			const onChange = vi.fn();
			render(<ColorPicker {...defaultProps} onChange={onChange} />);

			const colorInput = screen.getByLabelText('Test Color color picker') as HTMLInputElement;
			// Simulate changing the value and triggering input event
			// Browser normalizes hex to lowercase
			colorInput.value = '#ff0000';
			fireEvent.input(colorInput);

			expect(onChange).toHaveBeenCalledWith('#ff0000');
		});
	});

	describe('text input interaction', () => {
		it('should call onChange with valid 6-digit hex', () => {
			const onChange = vi.fn();
			render(<ColorPicker {...defaultProps} onChange={onChange} />);

			const textInput = screen.getByLabelText('Test Color hex value');
			fireEvent.input(textInput, { target: { value: '#00FF00' } });

			expect(onChange).toHaveBeenCalledWith('#00FF00');
		});

		it('should call onChange with valid 3-digit hex', () => {
			const onChange = vi.fn();
			render(<ColorPicker {...defaultProps} onChange={onChange} />);

			const textInput = screen.getByLabelText('Test Color hex value');
			fireEvent.input(textInput, { target: { value: '#F00' } });

			expect(onChange).toHaveBeenCalledWith('#F00');
		});

		it('should add # prefix if missing', () => {
			const onChange = vi.fn();
			render(<ColorPicker {...defaultProps} onChange={onChange} />);

			const textInput = screen.getByLabelText('Test Color hex value');
			fireEvent.input(textInput, { target: { value: 'FF0000' } });

			expect(onChange).toHaveBeenCalledWith('#FF0000');
		});

		it('should not call onChange for invalid hex', () => {
			const onChange = vi.fn();
			render(<ColorPicker {...defaultProps} onChange={onChange} />);

			const textInput = screen.getByLabelText('Test Color hex value');
			fireEvent.input(textInput, { target: { value: '#GGGGGG' } });

			expect(onChange).not.toHaveBeenCalled();
		});

		it('should use default color when input is cleared', () => {
			const onChange = vi.fn();
			render(<ColorPicker {...defaultProps} onChange={onChange} />);

			const textInput = screen.getByLabelText('Test Color hex value');
			fireEvent.input(textInput, { target: { value: '' } });

			expect(onChange).toHaveBeenCalledWith('#4F46E5');
		});

		it('should handle lowercase hex values', () => {
			const onChange = vi.fn();
			render(<ColorPicker {...defaultProps} onChange={onChange} />);

			const textInput = screen.getByLabelText('Test Color hex value');
			fireEvent.input(textInput, { target: { value: '#abcdef' } });

			expect(onChange).toHaveBeenCalledWith('#abcdef');
		});

		it('should trim whitespace from input', () => {
			const onChange = vi.fn();
			render(<ColorPicker {...defaultProps} onChange={onChange} />);

			const textInput = screen.getByLabelText('Test Color hex value');
			fireEvent.input(textInput, { target: { value: '  #FF0000  ' } });

			expect(onChange).toHaveBeenCalledWith('#FF0000');
		});
	});

	describe('accessibility', () => {
		it('should have proper label association', () => {
			render(<ColorPicker {...defaultProps} />);

			const label = screen.getByText('Test Color');
			expect(label).toHaveAttribute('for', 'test-color');
		});

		it('should have aria-labels on inputs', () => {
			render(<ColorPicker {...defaultProps} />);

			expect(screen.getByLabelText('Test Color color picker')).toBeInTheDocument();
			expect(screen.getByLabelText('Test Color hex value')).toBeInTheDocument();
		});
	});
});
