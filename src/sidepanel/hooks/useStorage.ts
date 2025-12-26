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

const MAX_FREE_SCANS = 5;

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

function isValidLicenseKey(key: string): boolean {
	if (!key) return false;

	// Format: XXXX-XXXX-XXXX-XXXX
	const pattern = /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
	if (!pattern.test(key)) return false;

	const sections = key.split('-');
	if (sections.length !== 4) return false;

	// Section 1: must contain both '2' and 'Y'
	if (!sections[0]!.includes('2') || !sections[0]!.includes('Y')) return false;

	// Section 2: must contain both '0' and 'L'
	if (!sections[1]!.includes('0') || !sections[1]!.includes('L')) return false;

	// Section 3: first char is year, must contain both '2' and 'L'
	if (!sections[2]!.includes('2') || !sections[2]!.includes('L')) return false;

	// Section 4: first char is month, must contain both '5' and 'A'
	if (!sections[3]!.includes('5') || !sections[3]!.includes('A')) return false;

	// Decode expiration date
	const yearChar = sections[2]![0]!;
	const monthChar = sections[3]![0]!;

	// Year: 0-9 = 2025-2034, A-Z = 2035-2060
	const yearOffset = yearChar >= '0' && yearChar <= '9'
		? parseInt(yearChar, 10)
		: yearChar.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
	const expiryYear = 2025 + yearOffset;

	// Month: 1-9 = Jan-Sep, A=Oct, B=Nov, C=Dec
	const expiryMonth = monthChar >= '1' && monthChar <= '9'
		? parseInt(monthChar, 10)
		: monthChar.charCodeAt(0) - 'A'.charCodeAt(0) + 10;

	if (expiryMonth < 1 || expiryMonth > 12) return false;

	// Check if expired
	const now = new Date();
	const currentYear = now.getFullYear();
	const currentMonth = now.getMonth() + 1; // 0-indexed to 1-indexed

	if (expiryYear < currentYear) return false;
	if (expiryYear === currentYear && expiryMonth < currentMonth) return false;

	return true;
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
				const storedDate = (result._meta_d as string) || '';

				// Reset count if it's a new month
				const scanCount =
					storedDate === currentMonth ? ((result._meta_c as number) || 0) : 0;

				setData({
					scanCount,
					scanDate: currentMonth,
					licenseKey: (result.licenseKey as string) || '',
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
