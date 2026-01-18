import { useState } from 'preact/hooks';

interface SettingsPanelProps {
	licenseKey: string;
	onLicenseKeyChange: (key: string) => Promise<{ success: boolean; error?: string }>;
	onLicenseKeyRemove: () => Promise<void>;
	onClose: () => void;
	isPro: boolean;
	isValidating: boolean;
	activationLimit: number;
	activationUsage: number;
}

// Lemon Squeezy checkout URLs
const CHECKOUT_URL_MONTHLY = 'https://a11ylens.lemonsqueezy.com/checkout/buy/a2c36729-0e49-4a8c-a885-dca86d3553eb?discount=0';
const CHECKOUT_URL_ANNUAL = 'https://a11ylens.lemonsqueezy.com/checkout/buy/50136f9c-a74b-4ae4-afd2-28eac7f69326?discount=0';

export function SettingsPanel({
	licenseKey,
	onLicenseKeyChange,
	onLicenseKeyRemove,
	onClose,
	isPro,
	isValidating,
	activationLimit,
	activationUsage,
}: SettingsPanelProps) {
	const [inputValue, setInputValue] = useState(licenseKey);
	const [error, setError] = useState<string | null>(null);
	const [isSaving, setIsSaving] = useState(false);

	const handleSave = async () => {
		if (!inputValue) {
			setError(null);
			await onLicenseKeyRemove();
			onClose();
			return;
		}

		setIsSaving(true);
		setError(null);

		const result = await onLicenseKeyChange(inputValue);

		setIsSaving(false);

		if (!result.success) {
			setError(result.error || 'Invalid license key');
			return;
		}

		onClose();
	};

	const handleClear = async () => {
		setInputValue('');
		setError(null);
		await onLicenseKeyRemove();
	};

	const showActivationCount = isPro && activationLimit > 0;

	return (
		<div class="rounded-lg border border-border bg-surface-raised p-4">
			<div class="mb-4 flex items-center justify-between">
				<h2 class="font-semibold text-text">Settings</h2>
				<button
					type="button"
					onClick={onClose}
					class="rounded-md p-1 text-text-tertiary hover:bg-surface-sunken hover:text-text-secondary"
					aria-label="Close settings"
				>
					<svg
						width="20"
						height="20"
						viewBox="0 0 20 20"
						fill="currentColor"
						aria-hidden="true"
					>
						<path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
					</svg>
				</button>
			</div>

			{/* License Key Input */}
			<div>
				<label
					for="license-key"
					class="block text-sm font-medium text-text-secondary"
				>
					License Key
				</label>
				<p class="mt-0.5 text-xs text-text-tertiary">
					Enter your Pro license key to unlock unlimited scans and exports
				</p>
				<div class="mt-2 flex gap-2">
					<input
						id="license-key"
						type="text"
						value={inputValue}
						onInput={(e) => {
							setInputValue((e.target as HTMLInputElement).value);
							setError(null);
						}}
						placeholder="Enter license key"
						disabled={isSaving || isValidating}
						class="flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text placeholder:text-text-tertiary focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:opacity-50"
					/>
					<button
						type="button"
						onClick={handleSave}
						disabled={isSaving || isValidating}
						class="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-700 disabled:opacity-50"
					>
						{isSaving || isValidating ? 'Validating...' : 'Save'}
					</button>
				</div>

				{error && (
					<p class="mt-2 text-sm text-critical">{error}</p>
				)}

				{isPro && !error && (
					<div class="mt-2 flex items-center gap-1.5">
						<svg
							class="h-4 w-4 text-green-600"
							viewBox="0 0 20 20"
							fill="currentColor"
							aria-hidden="true"
						>
							<path
								fill-rule="evenodd"
								d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
								clip-rule="evenodd"
							/>
						</svg>
						<span class="text-sm text-green-600">
							Pro license activated
							{showActivationCount && ` (${activationUsage}/${activationLimit} devices)`}
						</span>
					</div>
				)}

				{licenseKey && (
					<button
						type="button"
						onClick={handleClear}
						disabled={isSaving || isValidating}
						class="mt-2 text-sm text-text-tertiary hover:text-text-secondary hover:underline disabled:opacity-50"
					>
						Remove license key
					</button>
				)}
			</div>

			{/* Upgrade to Pro Section - only show if not Pro */}
			{!isPro && (
				<div class="mt-6 border-t border-border pt-4">
					<h3 class="text-sm font-medium text-text-secondary">Upgrade to Pro</h3>

					<div class="mt-3 grid grid-cols-2 gap-2">
						{/* Monthly Card */}
						<a
							href={CHECKOUT_URL_MONTHLY}
							target="_blank"
							rel="noopener noreferrer"
							class="flex flex-col rounded-lg border border-border bg-surface p-3 transition-colors hover:border-border-strong hover:bg-surface-sunken"
						>
							<span class="text-xs font-medium text-text-secondary">Monthly</span>
							<span class="mt-0.5 text-lg font-bold text-text">$12</span>
							<span class="text-[10px] text-text-tertiary">/month</span>
						</a>

						{/* Annual Card */}
						<a
							href={CHECKOUT_URL_ANNUAL}
							target="_blank"
							rel="noopener noreferrer"
							class="relative flex flex-col rounded-lg border-2 border-text-tertiary bg-surface p-3 transition-colors hover:bg-surface-sunken"
						>
							<span class="absolute -top-2 right-2 rounded bg-text-tertiary px-1.5 py-0.5 text-[9px] font-semibold uppercase text-white">
								Best Value
							</span>
							<span class="text-xs font-medium text-text-secondary">Annual</span>
							<span class="mt-0.5 text-lg font-bold text-text">$99</span>
							<span class="text-[10px] text-text-tertiary">/year</span>
							<span class="mt-1 text-[10px] font-medium text-text-tertiary">Save $45</span>
						</a>
					</div>

					<p class="mt-2 text-center text-[10px] text-text-tertiary">
						License key sent via email • Use on 3 devices
					</p>
				</div>
			)}
		</div>
	);
}
