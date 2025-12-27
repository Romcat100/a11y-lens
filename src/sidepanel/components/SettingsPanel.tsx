import { useState } from 'preact/hooks';
import { validateLicenseKey } from '@/lib/licenseValidator';

interface SettingsPanelProps {
	licenseKey: string;
	onLicenseKeyChange: (key: string) => void;
	onClose: () => void;
	isPro: boolean;
}

export function SettingsPanel({
	licenseKey,
	onLicenseKeyChange,
	onClose,
	isPro,
}: SettingsPanelProps) {
	const [inputValue, setInputValue] = useState(licenseKey);
	const [error, setError] = useState<string | null>(null);

	const handleSave = () => {
		if (!inputValue) {
			setError(null);
			onLicenseKeyChange('');
			onClose();
			return;
		}

		const result = validateLicenseKey(inputValue);

		if (!result.valid) {
			setError(result.error || 'Invalid license key');
			return;
		}

		setError(null);
		onLicenseKeyChange(inputValue.toUpperCase());
		onClose();
	};

	const handleClear = () => {
		setInputValue('');
		onLicenseKeyChange('');
		setError(null);
	};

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
					Enter your Pro license key to unlock unlimited scans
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
						placeholder="XXXX-XXXX-XXXX-XXXX"
						class="flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text placeholder:text-text-tertiary focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
					/>
					<button
						type="button"
						onClick={handleSave}
						class="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-700"
					>
						Save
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
						</span>
					</div>
				)}

				{licenseKey && (
					<button
						type="button"
						onClick={handleClear}
						class="mt-2 text-sm text-text-tertiary hover:text-text-secondary hover:underline"
					>
						Remove license key
					</button>
				)}
			</div>

			{/* Upgrade prompt for free users */}
			{!isPro && (
				<div class="mt-4 rounded-lg bg-primary-50 p-3">
					<p class="text-sm font-medium text-primary-700">
						Upgrade to Pro
					</p>
					<p class="mt-0.5 text-xs text-primary-600">
						Unlimited scans for $12/month
					</p>
					<div class="mt-3 flex flex-col gap-2">
						<a
							href="mailto:hello@a11ylens.com?subject=A11y%20Lens%20Pro%20License"
							class="inline-flex items-center justify-center gap-2 rounded-md bg-primary-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-700"
						>
							<svg
								class="h-4 w-4"
								viewBox="0 0 20 20"
								fill="currentColor"
								aria-hidden="true"
							>
								<path d="M3 4a2 2 0 00-2 2v1.161l8.441 4.221a1.25 1.25 0 001.118 0L19 7.162V6a2 2 0 00-2-2H3z" />
								<path d="M19 8.839l-7.77 3.885a2.75 2.75 0 01-2.46 0L1 8.839V14a2 2 0 002 2h14a2 2 0 002-2V8.839z" />
							</svg>
							Email us to purchase
						</a>
						<a
							href="https://a11ylens.com"
							target="_blank"
							rel="noopener noreferrer"
							class="inline-flex items-center justify-center gap-1 text-xs text-primary-700 hover:underline"
						>
							Learn more
							<svg
								class="h-3 w-3"
								viewBox="0 0 20 20"
								fill="currentColor"
								aria-hidden="true"
							>
								<path
									fill-rule="evenodd"
									d="M4.25 5.5a.75.75 0 00-.75.75v8.5c0 .414.336.75.75.75h8.5a.75.75 0 00.75-.75v-4a.75.75 0 011.5 0v4A2.25 2.25 0 0112.75 17h-8.5A2.25 2.25 0 012 14.75v-8.5A2.25 2.25 0 014.25 4h5a.75.75 0 010 1.5h-5z"
									clip-rule="evenodd"
								/>
								<path
									fill-rule="evenodd"
									d="M6.194 12.753a.75.75 0 001.06.053L16.5 4.44v2.81a.75.75 0 001.5 0v-4.5a.75.75 0 00-.75-.75h-4.5a.75.75 0 000 1.5h2.553l-9.056 8.194a.75.75 0 00-.053 1.06z"
									clip-rule="evenodd"
								/>
							</svg>
						</a>
					</div>
				</div>
			)}
		</div>
	);
}
