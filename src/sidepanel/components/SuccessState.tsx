interface SuccessStateProps {
	wcagLevel: string;
}

export function SuccessState({ wcagLevel }: SuccessStateProps) {
	const levelLabel = wcagLevel === 'wcag21aa' ? 'WCAG 2.1 AA' : 'WCAG 2.2 AA';

	return (
		<div class="flex flex-col items-center rounded-lg bg-green-50 py-8 text-center">
			<div class="mb-4 rounded-full bg-green-100 p-3">
				<svg
					width="32"
					height="32"
					viewBox="0 0 24 24"
					fill="none"
					class="text-green-600"
					aria-hidden="true"
				>
					<circle
						cx="12"
						cy="12"
						r="10"
						stroke="currentColor"
						stroke-width="2"
					/>
					<path
						d="M8 12l2.5 2.5L16 9"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</svg>
			</div>
			<p class="font-semibold text-green-800">No violations found</p>
			<p class="mt-1 text-sm text-green-700">
				This page passes all {levelLabel} criteria
			</p>
		</div>
	);
}
