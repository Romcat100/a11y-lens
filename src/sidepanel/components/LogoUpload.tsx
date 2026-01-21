import { useRef } from 'preact/hooks';

interface LogoUploadProps {
	logoDataUrl: string;
	onUpload: (file: File) => Promise<{ success: boolean; error?: string }>;
	onRemove: () => void;
}

/**
 * Logo upload component with preview and remove functionality
 */
export function LogoUpload({ logoDataUrl, onUpload, onRemove }: LogoUploadProps) {
	const fileInputRef = useRef<HTMLInputElement>(null);

	const handleFileSelect = async (e: Event) => {
		const target = e.target as HTMLInputElement;
		const file = target.files?.[0];

		if (file) {
			const result = await onUpload(file);
			if (!result.success && result.error) {
				alert(result.error);
			}
		}

		// Reset file input so the same file can be selected again
		if (fileInputRef.current) {
			fileInputRef.current.value = '';
		}
	};

	const handleUploadClick = () => {
		fileInputRef.current?.click();
	};

	return (
		<div class="space-y-1.5">
			<span class="block text-sm font-medium text-text">
				Company Logo
			</span>
			<div class="flex items-start gap-3">
				{/* Logo preview */}
				<div class="flex h-16 w-24 items-center justify-center rounded-md border border-border bg-surface-sunken">
					{logoDataUrl ? (
						<img
							src={logoDataUrl}
							alt="Company logo preview"
							class="max-h-14 max-w-20 object-contain"
						/>
					) : (
						<svg
							class="h-8 w-8 text-text-tertiary"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="1.5"
							aria-hidden="true"
						>
							<rect x="3" y="3" width="18" height="18" rx="2" />
							<circle cx="8.5" cy="8.5" r="1.5" />
							<path d="M21 15l-5-5L5 21" />
						</svg>
					)}
				</div>

				{/* Upload/Remove buttons */}
				<div class="flex flex-col gap-2">
					<input
						ref={fileInputRef}
						type="file"
						accept="image/png,image/svg+xml"
						onChange={handleFileSelect}
						class="hidden"
						aria-label="Upload company logo"
					/>
					<button
						type="button"
						onClick={handleUploadClick}
						class="rounded-md border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text transition-colors hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2"
					>
						{logoDataUrl ? 'Change' : 'Upload'}
					</button>
					{logoDataUrl && (
						<button
							type="button"
							onClick={onRemove}
							class="rounded-md px-3 py-1.5 text-sm font-medium text-text-secondary transition-colors hover:text-critical focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2"
						>
							Remove
						</button>
					)}
				</div>
			</div>
			<p class="text-xs text-text-tertiary">
				PNG or SVG, max 250KB
			</p>
		</div>
	);
}
