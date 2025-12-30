import { useState, useEffect, useCallback, useRef } from 'preact/hooks';
import { isValidLicenseKey, isLegacyKey } from '@/lib/licenseValidator';
import { activateLicense, validateLicense, deactivateLicense } from '@/lib/licenseService';

interface StorageData {
	scanCount: number;
	scanDate: string;
	licenseKey: string;
	instanceId: string;
	validatedAt: number;
	validationStatus: 'active' | 'expired' | 'cancelled' | 'unknown' | '';
	activationLimit: number;
	activationUsage: number;
}

const DEFAULT_DATA: StorageData = {
	scanCount: 0,
	scanDate: '',
	licenseKey: '',
	instanceId: '',
	validatedAt: 0,
	validationStatus: '',
	activationLimit: 0,
	activationUsage: 0,
};

const MAX_FREE_SCANS = 10;
const PERIOD_DAYS = 30;
const VALIDATION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const OFFLINE_GRACE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

type ValidationStatus = 'active' | 'expired' | 'cancelled' | 'unknown' | '';

function parseValidationStatus(status: string | undefined): ValidationStatus {
	if (status === 'active' || status === 'expired' || status === 'cancelled') {
		return status;
	}
	return status ? 'unknown' : '';
}

export interface UseStorage {
	scanCount: number;
	scansRemaining: number;
	licenseKey: string;
	instanceId: string;
	isPro: boolean;
	canScan: boolean;
	isLoading: boolean;
	isValidating: boolean;
	validationError: string | null;
	activationLimit: number;
	activationUsage: number;
	incrementScanCount: () => Promise<void>;
	setLicenseKey: (key: string) => Promise<{ success: boolean; error?: string }>;
	removeLicenseKey: () => Promise<void>;
	revalidate: () => Promise<void>;
}

function getCurrentDateString(): string {
	const iso = new Date().toISOString();
	return iso.slice(0, 10); // "YYYY-MM-DD"
}

function daysSinceDate(dateString: string): number {
	const storedDate = Date.parse(dateString);
	if (isNaN(storedDate)) return Infinity;
	return (Date.now() - storedDate) / (1000 * 60 * 60 * 24);
}

export function useStorage(): UseStorage {
	const [data, setData] = useState<StorageData>(DEFAULT_DATA);
	const [isLoading, setIsLoading] = useState(true);
	const [isValidating, setIsValidating] = useState(false);
	const [validationError, setValidationError] = useState<string | null>(null);
	const validationInProgress = useRef(false);

	// Load data on mount
	useEffect(() => {
		const loadData = async () => {
			try {
				const result = await chrome.storage.local.get([
					'_meta_c',
					'_meta_d',
					'licenseKey',
					'instanceId',
					'validatedAt',
					'validationStatus',
					'activationLimit',
					'activationUsage',
				]);

				const storedDate = typeof result._meta_d === 'string' ? result._meta_d : '';
				const storedCount = typeof result._meta_c === 'number' ? result._meta_c : 0;

				// Reset count if 30+ days have passed
				const shouldReset = daysSinceDate(storedDate) >= PERIOD_DAYS;
				const scanCount = shouldReset ? 0 : storedCount;
				const periodStart = shouldReset ? getCurrentDateString() : storedDate;

				const licenseKey = typeof result.licenseKey === 'string' ? result.licenseKey : '';
				const instanceId = typeof result.instanceId === 'string' ? result.instanceId : '';
				const validatedAt = typeof result.validatedAt === 'number' ? result.validatedAt : 0;
				const validationStatus = result.validationStatus || '';
				const activationLimit = typeof result.activationLimit === 'number' ? result.activationLimit : 0;
				const activationUsage = typeof result.activationUsage === 'number' ? result.activationUsage : 0;

				setData({
					scanCount,
					scanDate: periodStart,
					licenseKey,
					instanceId,
					validatedAt,
					validationStatus,
					activationLimit,
					activationUsage,
				});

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

	// Auto-validate on load for non-legacy keys
	useEffect(() => {
		if (isLoading || !data.licenseKey || isLegacyKey(data.licenseKey)) {
			return;
		}

		const timeSinceValidation = Date.now() - data.validatedAt;
		const needsValidation = timeSinceValidation >= VALIDATION_TTL_MS;

		if (needsValidation && !validationInProgress.current) {
			revalidateInternal();
		}
	}, [isLoading, data.licenseKey, data.validatedAt]);

	const revalidateInternal = async (): Promise<void> => {
		if (!data.licenseKey || isLegacyKey(data.licenseKey) || validationInProgress.current) {
			return;
		}

		validationInProgress.current = true;
		setIsValidating(true);
		setValidationError(null);

		try {
			const result = await validateLicense(data.licenseKey, data.instanceId || undefined);

			if (result.valid) {
				const validationStatus = parseValidationStatus(result.status) || 'active';
				const updates = {
					validatedAt: Date.now(),
					validationStatus,
					activationLimit: result.activationLimit || 0,
					activationUsage: result.activationUsage || 0,
				};

				await chrome.storage.local.set(updates);

				setData((prev) => ({
					...prev,
					...updates,
				}));
			} else {
				// Validation failed - check offline grace period
				const timeSinceLastSuccess = Date.now() - data.validatedAt;

				if (data.validatedAt > 0 && timeSinceLastSuccess < OFFLINE_GRACE_MS) {
					// Within grace period, keep existing status
					console.log('[A11y Lens] Validation failed, using cached status (grace period)');
				} else {
					// Grace period expired, clear status
					setValidationError(result.error || 'License validation failed');

					await chrome.storage.local.set({
						validationStatus: 'expired',
					});

					setData((prev) => ({
						...prev,
						validationStatus: 'expired',
					}));
				}
			}
		} catch (error) {
			console.error('[A11y Lens] Validation error:', error);
			// Network error - use grace period logic
			const timeSinceLastSuccess = Date.now() - data.validatedAt;
			if (timeSinceLastSuccess >= OFFLINE_GRACE_MS) {
				setValidationError('Unable to validate license - please check your connection');
			}
		} finally {
			setIsValidating(false);
			validationInProgress.current = false;
		}
	};

	const incrementScanCount = useCallback(async (): Promise<void> => {
		const newCount = data.scanCount + 1;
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

	const setLicenseKey = useCallback(async (key: string): Promise<{ success: boolean; error?: string }> => {
		if (!key) {
			return { success: false, error: 'License key is required' };
		}

		// Check if it's a legacy key
		if (isLegacyKey(key)) {
			// Validate locally
			if (!isValidLicenseKey(key)) {
				return { success: false, error: 'Invalid license key' };
			}

			await chrome.storage.local.set({
				licenseKey: key.toUpperCase(),
				instanceId: '',
				validatedAt: 0,
				validationStatus: '',
				activationLimit: 0,
				activationUsage: 0,
			});

			setData((prev) => ({
				...prev,
				licenseKey: key.toUpperCase(),
				instanceId: '',
				validatedAt: 0,
				validationStatus: '',
				activationLimit: 0,
				activationUsage: 0,
			}));

			return { success: true };
		}

		// New Lemon Squeezy key - activate via API
		setIsValidating(true);
		setValidationError(null);

		try {
			const result = await activateLicense(key);

			if (result.valid && result.instanceId) {
				const validationStatus = parseValidationStatus(result.status) || 'active';
				const updates = {
					licenseKey: key,
					instanceId: result.instanceId,
					validatedAt: Date.now(),
					validationStatus,
					activationLimit: result.activationLimit || 0,
					activationUsage: result.activationUsage || 0,
				};

				await chrome.storage.local.set(updates);

				setData((prev) => ({
					...prev,
					...updates,
				}));

				return { success: true };
			}

			return { success: false, error: result.error || 'Failed to activate license' };
		} catch (error) {
			console.error('[A11y Lens] Activation error:', error);
			return { success: false, error: 'Unable to connect to license server' };
		} finally {
			setIsValidating(false);
		}
	}, []);

	const removeLicenseKey = useCallback(async (): Promise<void> => {
		// Deactivate if it's a new-format key with an instance ID
		if (data.licenseKey && data.instanceId && !isLegacyKey(data.licenseKey)) {
			try {
				await deactivateLicense(data.licenseKey, data.instanceId);
			} catch (error) {
				console.error('[A11y Lens] Deactivation error:', error);
				// Continue with removal even if deactivation fails
			}
		}

		await chrome.storage.local.remove([
			'licenseKey',
			'instanceId',
			'validatedAt',
			'validationStatus',
			'activationLimit',
			'activationUsage',
		]);

		setData((prev) => ({
			...prev,
			licenseKey: '',
			instanceId: '',
			validatedAt: 0,
			validationStatus: '',
			activationLimit: 0,
			activationUsage: 0,
		}));

		setValidationError(null);
	}, [data.licenseKey, data.instanceId]);

	const revalidate = useCallback(async (): Promise<void> => {
		await revalidateInternal();
	}, [data.licenseKey, data.instanceId, data.validatedAt]);

	// Determine Pro status
	const isPro = (() => {
		if (!data.licenseKey) return false;

		// Legacy key: use local validation
		if (isLegacyKey(data.licenseKey)) {
			return isValidLicenseKey(data.licenseKey);
		}

		// New key: check validation status
		const status = data.validationStatus;
		if (status === 'active') {
			return true;
		}

		// Check if within offline grace period
		if (data.validatedAt > 0) {
			const timeSinceLastSuccess = Date.now() - data.validatedAt;
			if (timeSinceLastSuccess < OFFLINE_GRACE_MS) {
				// Within grace period, consider valid if we have an instance ID
				// (means we successfully activated before)
				return data.instanceId !== '';
			}
		}

		return false;
	})();

	const scansRemaining = Math.max(0, MAX_FREE_SCANS - data.scanCount);
	const canScan = isPro || scansRemaining > 0;

	return {
		scanCount: data.scanCount,
		scansRemaining,
		licenseKey: data.licenseKey,
		instanceId: data.instanceId,
		isPro,
		canScan,
		isLoading,
		isValidating,
		validationError,
		activationLimit: data.activationLimit,
		activationUsage: data.activationUsage,
		incrementScanCount,
		setLicenseKey,
		removeLicenseKey,
		revalidate,
	};
}
