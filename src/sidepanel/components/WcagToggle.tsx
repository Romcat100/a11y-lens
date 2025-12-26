import type { WcagLevel } from '@/lib/messages';

interface WcagToggleProps {
	value: WcagLevel;
	onChange: (level: WcagLevel) => void;
	disabled?: boolean;
}

export function WcagToggle({ value, onChange, disabled }: WcagToggleProps) {
	return (
		<div
			class="mb-4 inline-flex rounded-lg bg-surface-sunken p-1"
			role="radiogroup"
			aria-label="WCAG conformance level"
		>
			<button
				type="button"
				role="radio"
				aria-checked={value === 'wcag21aa'}
				onClick={() => onChange('wcag21aa')}
				disabled={disabled}
				class={`rounded-md px-3 py-1.5 text-sm font-medium transition-all ${
					value === 'wcag21aa'
						? 'bg-surface text-text shadow-sm'
						: 'text-text-secondary hover:text-text'
				} ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
			>
				WCAG 2.1 AA
			</button>
			<button
				type="button"
				role="radio"
				aria-checked={value === 'wcag22aa'}
				onClick={() => onChange('wcag22aa')}
				disabled={disabled}
				class={`rounded-md px-3 py-1.5 text-sm font-medium transition-all ${
					value === 'wcag22aa'
						? 'bg-surface text-text shadow-sm'
						: 'text-text-secondary hover:text-text'
				} ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
			>
				WCAG 2.2 AA
			</button>
		</div>
	);
}
