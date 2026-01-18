interface UpgradeBannerProps {
	scansRemaining: number;
	onUpgradeClick: () => void;
}

// Lemon Squeezy checkout URL for monthly subscription
const CHECKOUT_URL_MONTHLY = 'https://a11ylens.lemonsqueezy.com/checkout/buy/a2c36729-0e49-4a8c-a885-dca86d3553eb?discount=0';

export function UpgradeBanner({ scansRemaining, onUpgradeClick }: UpgradeBannerProps) {
	if (scansRemaining > 1) return null;

	const isBlocked = scansRemaining === 0;

	return (
		<div
			class={`mb-4 rounded-lg p-4 ${
				isBlocked
					? 'bg-critical/10 border border-critical/20'
					: 'bg-amber-50 border border-amber-200'
			}`}
		>
			{isBlocked ? (
				<>
					<p class="font-semibold text-critical">
						Monthly scan limit reached
					</p>
					<p class="mt-1 text-sm text-critical/80">
						You've used all 10 free scans this month. Upgrade to Pro for
						unlimited scanning.
					</p>
				</>
			) : (
				<>
					<p class="font-semibold text-amber-800">
						1 scan remaining this month
					</p>
					<p class="mt-1 text-sm text-amber-700">
						Upgrade to Pro for unlimited scans.
					</p>
				</>
			)}

			<a
				href={CHECKOUT_URL_MONTHLY}
				target="_blank"
				rel="noopener noreferrer"
				onClick={onUpgradeClick}
				class={`mt-3 inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
					isBlocked
						? 'bg-critical text-white hover:bg-critical/90'
						: 'bg-amber-600 text-white hover:bg-amber-700'
				}`}
			>
				Upgrade to Pro — $12/month
				<svg
					class="h-4 w-4"
					viewBox="0 0 20 20"
					fill="currentColor"
					aria-hidden="true"
				>
					<path
						fill-rule="evenodd"
						d="M3 10a.75.75 0 01.75-.75h10.638L10.23 5.29a.75.75 0 111.04-1.08l5.5 5.25a.75.75 0 010 1.08l-5.5 5.25a.75.75 0 11-1.04-1.08l4.158-3.96H3.75A.75.75 0 013 10z"
						clip-rule="evenodd"
					/>
				</svg>
			</a>
		</div>
	);
}
