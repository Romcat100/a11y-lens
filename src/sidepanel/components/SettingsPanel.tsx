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
		</div>
	);
}
