export function EmptyState() {
	return (
		<div class="flex flex-col items-center py-8 text-center">
			<div class="mb-4 rounded-full bg-surface-sunken p-4">
				<svg
					width="32"
					height="32"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="1.5"
					class="text-text-tertiary"
					aria-hidden="true"
				>
					<circle cx="10" cy="10" r="6" />
					<path d="M14.5 14.5L20 20" stroke-linecap="round" />
				</svg>
			</div>
			<p class="text-sm text-text-secondary">
				Click <strong>Scan Page</strong> to check for accessibility issues
			</p>
		</div>
	);
}
