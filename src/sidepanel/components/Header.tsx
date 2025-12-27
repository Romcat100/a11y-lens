interface HeaderProps {
	scansRemaining: number;
	isPro: boolean;
	onSettingsClick: () => void;
}

export function Header({ scansRemaining, isPro, onSettingsClick }: HeaderProps) {
	return (
		<header class="mb-6 flex items-start justify-between">
			<div class="flex items-center gap-3">
				{/* Logo */}
				<div class="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-600 shadow-sm">
					<svg
						width="24"
						height="24"
						viewBox="0 0 24 24"
						fill="none"
						class="text-white"
						aria-hidden="true"
					>
						{/* Magnifying glass with checkmark - matches PNG icon design */}
						<circle
							cx="10.5"
							cy="10.5"
							r="8.2"
							stroke="currentColor"
							stroke-width="1.5"
							fill="none"
						/>
						<path
							d="M16.5 16.5L22 22"
							stroke="currentColor"
							stroke-width="1.7"
							stroke-linecap="round"
						/>
						<path
							d="M7 10.5L9.5 13.5L15 7.5"
							stroke="currentColor"
							stroke-width="1.7"
							stroke-linecap="round"
							stroke-linejoin="round"
						/>
					</svg>
				</div>

				<div>
					<h1 class="text-lg font-semibold tracking-tight text-text">
						A11y Lens
					</h1>
					{!isPro && (
						<p class="text-xs text-text-tertiary">
							{scansRemaining} scan{scansRemaining !== 1 ? 's' : ''} remaining this month
						</p>
					)}
					{isPro && (
						<p class="text-xs font-medium text-primary-600">Pro</p>
					)}
				</div>
			</div>

			{/* Settings button */}
			<button
				type="button"
				onClick={onSettingsClick}
				class="rounded-lg p-2 text-text-tertiary transition-colors hover:bg-surface-sunken hover:text-text-secondary"
				aria-label="Settings"
			>
				<svg
					width="20"
					height="20"
					viewBox="0 0 20 20"
					fill="none"
					stroke="currentColor"
					stroke-width="1.5"
					aria-hidden="true"
				>
					<path
						d="M10 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
					<path
						d="M16.167 12.5a1.375 1.375 0 00.275 1.517l.05.05a1.667 1.667 0 11-2.359 2.358l-.05-.05a1.375 1.375 0 00-1.516-.275 1.375 1.375 0 00-.834 1.258v.142a1.667 1.667 0 11-3.333 0v-.075a1.375 1.375 0 00-.9-1.258 1.375 1.375 0 00-1.517.275l-.05.05a1.667 1.667 0 11-2.358-2.359l.05-.05a1.375 1.375 0 00.275-1.516 1.375 1.375 0 00-1.258-.834h-.142a1.667 1.667 0 110-3.333h.075a1.375 1.375 0 001.258-.9 1.375 1.375 0 00-.275-1.517l-.05-.05a1.667 1.667 0 112.359-2.358l.05.05a1.375 1.375 0 001.516.275h.067a1.375 1.375 0 00.833-1.258v-.142a1.667 1.667 0 113.334 0v.075a1.375 1.375 0 00.833 1.258 1.375 1.375 0 001.517-.275l.05-.05a1.667 1.667 0 112.358 2.359l-.05.05a1.375 1.375 0 00-.275 1.516v.067a1.375 1.375 0 001.258.833h.142a1.667 1.667 0 010 3.334h-.075a1.375 1.375 0 00-1.258.833z"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</svg>
			</button>
		</header>
	);
}
