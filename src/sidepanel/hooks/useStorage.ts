import { useState, useEffect, useCallback } from 'preact/hooks';
import { isValidLicenseKey } from '@/lib/licenseValidator';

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

const MAX_FREE_SCANS = 10;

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

function getCurrentMonthString(): string {
	const date = new Date();
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, '0');
	return `${year}-${month}`;
}

export function useStorage(): UseStorage {
	const [data, setData] = useState<StorageData>(DEFAULT_DATA);
	const [isLoading, setIsLoading] = useState(true);

	// Load data on mount
	useEffect(() => {
		const loadData = async () => {
			try {
				const result = await chrome.storage.local.get([
					'_meta_c',
					'_meta_d',
					'licenseKey',
				]);

				const currentMonth = getCurrentMonthString();
				const storedDate = typeof result._meta_d === 'string' ? result._meta_d : '';

				// Reset count if it's a new month
				const storedCount = typeof result._meta_c === 'number' ? result._meta_c : 0;
				const scanCount = storedDate === currentMonth ? storedCount : 0;

				const licenseKey = typeof result.licenseKey === 'string' ? result.licenseKey : '';

				setData({
					scanCount,
					scanDate: currentMonth,
					licenseKey,
				});

				// Update storage if month changed
				if (storedDate !== currentMonth) {
					await chrome.storage.local.set({
						_meta_c: 0,
						_meta_d: currentMonth,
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
		const currentMonth = getCurrentMonthString();

		try {
			await chrome.storage.local.set({
				_meta_c: newCount,
				_meta_d: currentMonth,
			});

			setData((prev) => ({
				...prev,
				scanCount: newCount,
				scanDate: currentMonth,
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
