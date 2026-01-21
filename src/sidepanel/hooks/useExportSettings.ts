import { useState, useEffect, useCallback } from 'preact/hooks';

export interface ExportSettings {
	companyName: string;
	logoDataUrl: string;
	primaryColor: string;
	reportName: string;
	lastScannedUrl: string;
	applySeverityFilters: boolean;
	includeScreenshots: boolean;
}

const STORAGE_KEYS = {
	companyName: 'export_company_name',
	logoDataUrl: 'export_logo',
	primaryColor: 'export_color',
	reportName: 'export_name',
	lastScannedUrl: 'export_last_url',
	applySeverityFilters: 'export_apply_filters',
	includeScreenshots: 'export_screenshots',
} as const;

const DEFAULT_SETTINGS: ExportSettings = {
	companyName: '',
	logoDataUrl: '',
	primaryColor: '#4F46E5', // Primary-600 in hex
	reportName: 'Accessibility Scan Report',
	lastScannedUrl: '',
	applySeverityFilters: false,
	includeScreenshots: false,
};

const DEFAULT_REPORT_NAME = 'Accessibility Scan Report';
const MAX_LOGO_SIZE = 200 * 1024; // 200KB

export interface UseExportSettings {
	settings: ExportSettings;
	isLoading: boolean;
	updateSettings: (updates: Partial<ExportSettings>) => Promise<void>;
	checkAndResetForNewUrl: (currentUrl: string) => Promise<boolean>;
	uploadLogo: (file: File) => Promise<{ success: boolean; error?: string }>;
	removeLogo: () => Promise<void>;
}

export function useExportSettings(): UseExportSettings {
	const [settings, setSettings] = useState<ExportSettings>(DEFAULT_SETTINGS);
	const [isLoading, setIsLoading] = useState(true);

	// Load settings on mount
	useEffect(() => {
		const loadSettings = async () => {
			try {
				const result = await chrome.storage.local.get([
					STORAGE_KEYS.companyName,
					STORAGE_KEYS.logoDataUrl,
					STORAGE_KEYS.primaryColor,
					STORAGE_KEYS.reportName,
					STORAGE_KEYS.lastScannedUrl,
					STORAGE_KEYS.applySeverityFilters,
					STORAGE_KEYS.includeScreenshots,
				]);

				setSettings({
					companyName: typeof result[STORAGE_KEYS.companyName] === 'string'
						? result[STORAGE_KEYS.companyName]
						: DEFAULT_SETTINGS.companyName,
					logoDataUrl: typeof result[STORAGE_KEYS.logoDataUrl] === 'string'
						? result[STORAGE_KEYS.logoDataUrl]
						: DEFAULT_SETTINGS.logoDataUrl,
					primaryColor: typeof result[STORAGE_KEYS.primaryColor] === 'string'
						? result[STORAGE_KEYS.primaryColor]
						: DEFAULT_SETTINGS.primaryColor,
					reportName: typeof result[STORAGE_KEYS.reportName] === 'string'
						? result[STORAGE_KEYS.reportName]
						: DEFAULT_SETTINGS.reportName,
					lastScannedUrl: typeof result[STORAGE_KEYS.lastScannedUrl] === 'string'
						? result[STORAGE_KEYS.lastScannedUrl]
						: DEFAULT_SETTINGS.lastScannedUrl,
					applySeverityFilters: typeof result[STORAGE_KEYS.applySeverityFilters] === 'boolean'
						? result[STORAGE_KEYS.applySeverityFilters]
						: DEFAULT_SETTINGS.applySeverityFilters,
					includeScreenshots: typeof result[STORAGE_KEYS.includeScreenshots] === 'boolean'
						? result[STORAGE_KEYS.includeScreenshots]
						: DEFAULT_SETTINGS.includeScreenshots,
				});
			} catch (error) {
				console.error('[A11y Lens] Failed to load export settings:', error);
			} finally {
				setIsLoading(false);
			}
		};

		loadSettings();
	}, []);

	const updateSettings = useCallback(async (updates: Partial<ExportSettings>): Promise<void> => {
		try {
			const storageUpdates: Record<string, unknown> = {};

			if (updates.companyName !== undefined) {
				storageUpdates[STORAGE_KEYS.companyName] = updates.companyName;
			}
			if (updates.logoDataUrl !== undefined) {
				storageUpdates[STORAGE_KEYS.logoDataUrl] = updates.logoDataUrl;
			}
			if (updates.primaryColor !== undefined) {
				storageUpdates[STORAGE_KEYS.primaryColor] = updates.primaryColor;
			}
			if (updates.reportName !== undefined) {
				storageUpdates[STORAGE_KEYS.reportName] = updates.reportName;
			}
			if (updates.lastScannedUrl !== undefined) {
				storageUpdates[STORAGE_KEYS.lastScannedUrl] = updates.lastScannedUrl;
			}
			if (updates.applySeverityFilters !== undefined) {
				storageUpdates[STORAGE_KEYS.applySeverityFilters] = updates.applySeverityFilters;
			}
			if (updates.includeScreenshots !== undefined) {
				storageUpdates[STORAGE_KEYS.includeScreenshots] = updates.includeScreenshots;
			}

			await chrome.storage.local.set(storageUpdates);

			setSettings((prev) => ({
				...prev,
				...updates,
			}));
		} catch (error) {
			console.error('[A11y Lens] Failed to update export settings:', error);
		}
	}, []);

	const checkAndResetForNewUrl = useCallback(async (currentUrl: string): Promise<boolean> => {
		// If the URL has changed, reset the report name to default
		if (settings.lastScannedUrl && settings.lastScannedUrl !== currentUrl) {
			await updateSettings({
				reportName: DEFAULT_REPORT_NAME,
				lastScannedUrl: currentUrl,
			});
			return true; // Report name was reset
		}

		// Update the last scanned URL if not set
		if (!settings.lastScannedUrl) {
			await updateSettings({ lastScannedUrl: currentUrl });
		}

		return false;
	}, [settings.lastScannedUrl, updateSettings]);

	const uploadLogo = useCallback(async (file: File): Promise<{ success: boolean; error?: string }> => {
		// Validate file type
		const validTypes = ['image/png', 'image/svg+xml'];
		if (!validTypes.includes(file.type)) {
			return { success: false, error: 'Please upload a PNG or SVG file' };
		}

		// Validate file size
		if (file.size > MAX_LOGO_SIZE) {
			return { success: false, error: 'Logo must be under 200KB' };
		}

		return new Promise((resolve) => {
			const reader = new FileReader();

			reader.onload = async (e) => {
				const dataUrl = e.target?.result as string;
				if (dataUrl) {
					await updateSettings({ logoDataUrl: dataUrl });
					resolve({ success: true });
				} else {
					resolve({ success: false, error: 'Failed to read file' });
				}
			};

			reader.onerror = () => {
				resolve({ success: false, error: 'Failed to read file' });
			};

			reader.readAsDataURL(file);
		});
	}, [updateSettings]);

	const removeLogo = useCallback(async (): Promise<void> => {
		await updateSettings({ logoDataUrl: '' });
	}, [updateSettings]);

	return {
		settings,
		isLoading,
		updateSettings,
		checkAndResetForNewUrl,
		uploadLogo,
		removeLogo,
	};
}
