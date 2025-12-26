import { useState, useEffect, useCallback } from 'preact/hooks';

interface StorageData {
	scanCount: number;
	scanDate: string;
	licenseKey: string;
}

const DEFAULT_DATA: StorageData = {
	scanCount: 0,
	scanDate: '',
	licenseKey: '',
};

const MAX_FREE_SCANS = 3;

export interface UseStorage {
	scanCount: number;
	scansRemaining: number;
	licenseKey: string;
	isPro: boolean;
	canScan: boolean;
	incrementScanCount: () => Promise<void>;
	setLicenseKey: (key: string) => Promise<void>;
	isLoading: boolean;
}

function getTodayDateString(): string {
	return new Date().toISOString().split('T')[0] ?? '';
}

function isValidLicenseKey(key: string): boolean {
	if (!key) return false;
	// Simple format validation: ALENS-XXXX-XXXX-XXXX
	const pattern = /^ALENS-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
	return pattern.test(key);
}

export function useStorage(): UseStorage {
	const [data, setData] = useState<StorageData>(DEFAULT_DATA);
	const [isLoading, setIsLoading] = useState(true);

	// Load data on mount
	useEffect(() => {
		const loadData = async () => {
			try {
				const result = await chrome.storage.local.get([
					'scanCount',
					'scanDate',
					'licenseKey',
				]);

				const today = getTodayDateString();
				const storedDate = (result.scanDate as string) || '';

				// Reset count if it's a new day
				const scanCount =
					storedDate === today ? ((result.scanCount as number) || 0) : 0;

				setData({
					scanCount,
					scanDate: today,
					licenseKey: (result.licenseKey as string) || '',
				});

				// Update storage if date changed
				if (storedDate !== today) {
					await chrome.storage.local.set({
						scanCount: 0,
						scanDate: today,
					});
				}
			} catch (error) {
				console.error('[A11y Lens] Failed to load storage:', error);
			} finally {
				setIsLoading(false);
			}
		};

		loadData();
	}, []);

	const incrementScanCount = useCallback(async (): Promise<void> => {
		const newCount = data.scanCount + 1;
		const today = getTodayDateString();

		try {
			await chrome.storage.local.set({
				scanCount: newCount,
				scanDate: today,
			});

			setData((prev) => ({
				...prev,
				scanCount: newCount,
				scanDate: today,
			}));
		} catch (error) {
			console.error('[A11y Lens] Failed to update scan count:', error);
		}
	}, [data.scanCount]);

	const setLicenseKey = useCallback(async (key: string): Promise<void> => {
		try {
			await chrome.storage.local.set({ licenseKey: key });
			setData((prev) => ({
				...prev,
				licenseKey: key,
			}));
		} catch (error) {
			console.error('[A11y Lens] Failed to save license key:', error);
		}
	}, []);

	const isPro = isValidLicenseKey(data.licenseKey);
	const scansRemaining = Math.max(0, MAX_FREE_SCANS - data.scanCount);
	const canScan = isPro || scansRemaining > 0;

	return {
		scanCount: data.scanCount,
		scansRemaining,
		licenseKey: data.licenseKey,
		isPro,
		canScan,
		incrementScanCount,
		setLicenseKey,
		isLoading,
	};
}
