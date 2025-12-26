interface ScanButtonProps {
	onClick: () => void;
	isScanning: boolean;
	disabled?: boolean;
}

export function ScanButton({ onClick, isScanning, disabled }: ScanButtonProps) {
	return (
		<button
			type="button"
			onClick={onClick}
			disabled={disabled || isScanning}
			class="group relative mb-6 w-full overflow-hidden rounded-lg bg-primary-600 px-4 py-3.5 font-semibold text-white shadow-md transition-all hover:bg-primary-700 hover:shadow-lg active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-primary-600 disabled:hover:shadow-md disabled:active:scale-100"
		>
			<span class="relative z-10 flex items-center justify-center gap-2">
				{isScanning ? (
					<>
						<svg
							class="h-5 w-5 animate-spin"
							viewBox="0 0 24 24"
							fill="none"
							aria-hidden="true"
						>
							<circle
								cx="12"
								cy="12"
								r="10"
								stroke="currentColor"
								stroke-width="2"
								opacity="0.25"
							/>
							<path
								d="M12 2a10 10 0 0110 10"
								stroke="currentColor"
								stroke-width="2"
								stroke-linecap="round"
							/>
						</svg>
						Scanning...
					</>
				) : (
					<>
						<svg
							class="h-5 w-5"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							aria-hidden="true"
						>
							<circle cx="10" cy="10" r="6" />
							<path d="M14.5 14.5L20 20" stroke-linecap="round" />
						</svg>
						Scan Page!
					</>
				)}
			</span>
		</button>
	);
}
