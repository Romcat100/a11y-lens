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

const PERIOD_DAYS = 30;

function getCurrentDateString(): string {
	const iso = new Date().toISOString();
	return iso.slice(0, 10); // "YYYY-MM-DD"
}

function daysSinceDate(dateString: string): number {
	const storedDate = Date.parse(dateString);
	if (isNaN(storedDate)) return Infinity; // Invalid date triggers reset
	return (Date.now() - storedDate) / (1000 * 60 * 60 * 24);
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

				const storedDate = typeof result._meta_d === 'string' ? result._meta_d : '';
				const storedCount = typeof result._meta_c === 'number' ? result._meta_c : 0;

				// Reset count if 30+ days have passed since period start
				const shouldReset = daysSinceDate(storedDate) >= PERIOD_DAYS;
				const scanCount = shouldReset ? 0 : storedCount;
				const periodStart = shouldReset ? getCurrentDateString() : storedDate;

				const licenseKey = typeof result.licenseKey === 'string' ? result.licenseKey : '';

				setData({
					scanCount,
					scanDate: periodStart,
					licenseKey,
				});

				// Update storage if period reset
				if (shouldReset) {
					await chrome.storage.local.set({
						_meta_c: 0,
						_meta_d: periodStart,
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
		// Keep the existing period start date (set on first scan or after reset)
		const periodStart = data.scanDate || getCurrentDateString();

		try {
			await chrome.storage.local.set({
				_meta_c: newCount,
				_meta_d: periodStart,
			});

			setData((prev) => ({
				...prev,
				scanCount: newCount,
				scanDate: periodStart,
			}));
		} catch (error) {
			console.error('[A11y Lens] Failed to update scan count:', error);
		}
	}, [data.scanCount, data.scanDate]);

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
