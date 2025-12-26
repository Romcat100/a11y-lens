import { useState } from 'preact/hooks';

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
		const key = inputValue.toUpperCase();

		// Validate format: XXXX-XXXX-XXXX-XXXX
		const pattern = /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

		if (!inputValue) {
			setError(null);
			onLicenseKeyChange('');
			onClose();
			return;
		}

		if (!pattern.test(key)) {
			setError('Invalid license key format');
			return;
		}

		const sections = key.split('-');
		if (sections.length !== 4) {
			setError('Invalid license key format');
			return;
		}

		// Validate hidden pairs
		if (!sections[0]!.includes('2') || !sections[0]!.includes('Y') ||
			!sections[1]!.includes('0') || !sections[1]!.includes('L') ||
			!sections[2]!.includes('2') || !sections[2]!.includes('L') ||
			!sections[3]!.includes('5') || !sections[3]!.includes('A')) {
			setError('Invalid license key');
			return;
		}

		// Decode and validate expiration
		const yearChar = sections[2]![0]!;
		const monthChar = sections[3]![0]!;

		const yearOffset = yearChar >= '0' && yearChar <= '9'
			? parseInt(yearChar, 10)
			: yearChar.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
		const expiryYear = 2025 + yearOffset;

		const expiryMonth = monthChar >= '1' && monthChar <= '9'
			? parseInt(monthChar, 10)
			: monthChar.charCodeAt(0) - 'A'.charCodeAt(0) + 10;

		if (expiryMonth < 1 || expiryMonth > 12) {
			setError('Invalid license key');
			return;
		}

		// Check if expired
		const now = new Date();
		const currentYear = now.getFullYear();
		const currentMonth = now.getMonth() + 1;

		if (expiryYear < currentYear || (expiryYear === currentYear && expiryMonth < currentMonth)) {
			setError('License key has expired');
			return;
		}

		setError(null);
		onLicenseKeyChange(key);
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
					<a
						href="https://a11ylens.com"
						target="_blank"
						rel="noopener noreferrer"
						class="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary-700 hover:underline"
					>
						Get Pro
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
			)}
		</div>
	);
}
