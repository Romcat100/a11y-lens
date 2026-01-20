interface ColorPickerProps {
	value: string;
	onChange: (color: string) => void;
	label: string;
	id: string;
}

/**
 * Color picker with native input and hex text field
 */
export function ColorPicker({ value, onChange, label, id }: ColorPickerProps) {
	const handleColorChange = (e: Event) => {
		const target = e.target as HTMLInputElement;
		onChange(target.value);
	};

	const handleTextChange = (e: Event) => {
		const target = e.target as HTMLInputElement;
		let hex = target.value.trim();

		// Add # prefix if missing
		if (hex && !hex.startsWith('#')) {
			hex = '#' + hex;
		}

		// Only update if valid hex format (or empty)
		if (!hex || /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(hex)) {
			onChange(hex || '#4F46E5');
		}
	};

	return (
		<div class="space-y-1.5">
			<label
				htmlFor={id}
				class="block text-sm font-medium text-text"
			>
				{label}
			</label>
			<div class="flex items-center gap-2">
				<div class="relative">
					<input
						type="color"
						id={id}
						value={value}
						onInput={handleColorChange}
						class="h-10 w-12 cursor-pointer rounded-md border border-border bg-surface p-1"
						aria-label={`${label} color picker`}
					/>
				</div>
				<input
					type="text"
					value={value}
					onInput={handleTextChange}
					placeholder="#4F46E5"
					class="h-10 w-28 rounded-md border border-border bg-surface px-3 font-mono text-sm text-text placeholder:text-text-tertiary focus:border-primary-600 focus:outline-none focus:ring-1 focus:ring-primary-600"
					aria-label={`${label} hex value`}
				/>
			</div>
		</div>
	);
}
