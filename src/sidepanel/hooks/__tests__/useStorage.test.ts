import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/preact';
import { useStorage } from '../useStorage';

// Mock the license service
vi.mock('@/lib/licenseService', () => ({
	activateLicense: vi.fn().mockResolvedValue({
		valid: true,
		instanceId: 'test-instance-123',
		status: 'active',
		activationLimit: 3,
		activationUsage: 1,
	}),
	validateLicense: vi.fn().mockResolvedValue({
		valid: true,
		status: 'active',
		activationLimit: 3,
		activationUsage: 1,
	}),
	deactivateLicense: vi.fn().mockResolvedValue(true),
}));

describe('useStorage', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.useFakeTimers({ shouldAdvanceTime: true });
		vi.setSystemTime(new Date('2025-06-15T12:00:00Z'));

		// Reset storage mock and re-apply implementations after clearAllMocks
		const storage = chrome.storage.local as any;
		storage._setStore({});

		// Re-apply mock implementations since clearAllMocks removes them
		storage.get.mockImplementation((keys?: string[] | string | null) => {
			const store = storage._getStore();
			if (!keys) {
				return Promise.resolve({ ...store });
			}
			const keyArray = Array.isArray(keys) ? keys : [keys];
			const result: Record<string, unknown> = {};
			keyArray.forEach((key: string) => {
				if (key in store) {
					result[key] = store[key];
				}
			});
			return Promise.resolve(result);
		});

		storage.set.mockImplementation((items: Record<string, unknown>) => {
			const store = storage._getStore();
			storage._setStore({ ...store, ...items });
			return Promise.resolve();
		});
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	describe('initial load', () => {
		it('should load stored data on mount', async () => {
			const store = (chrome.storage.local as any);
			store._setStore({
				_meta_c: 3,
				_meta_d: '2025-06-01', // Within 30 days of test date (2025-06-15)
				licenseKey: 'TEST-KEY',
			});

			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			expect(result.current.scanCount).toBe(3);
			expect(result.current.licenseKey).toBe('TEST-KEY');
		});

		it('should start with default values when storage is empty', async () => {
			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			expect(result.current.scanCount).toBe(0);
			expect(result.current.licenseKey).toBe('');
			expect(result.current.scansRemaining).toBe(10);
		});

		it('should reset scan count after 30 days', async () => {
			vi.setSystemTime(new Date('2025-07-15T12:00:00Z'));

			const store = (chrome.storage.local as any);
			store._setStore({
				_meta_c: 10,
				_meta_d: '2025-06-01', // 44 days before test date
				licenseKey: '',
			});

			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			expect(result.current.scanCount).toBe(0);
			expect(chrome.storage.local.set).toHaveBeenCalledWith({
				_meta_c: 0,
				_meta_d: '2025-07-15',
			});
		});

		it('should not reset if within 30 days', async () => {
			const store = (chrome.storage.local as any);
			store._setStore({
				_meta_c: 3,
				_meta_d: '2025-06-01', // 14 days before test date (2025-06-15)
			});

			const setMock = vi.mocked(chrome.storage.local.set);
			setMock.mockClear();

			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			expect(result.current.scanCount).toBe(3);
			expect(setMock).not.toHaveBeenCalled();
		});

		it('should handle invalid stored data gracefully', async () => {
			const store = (chrome.storage.local as any);
			store._setStore({
				_meta_c: 'invalid',
				_meta_d: 123,
				licenseKey: null,
			});

			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			expect(result.current.scanCount).toBe(0);
			expect(result.current.licenseKey).toBe('');
		});

		it('should set isLoading to true initially', () => {
			const { result } = renderHook(() => useStorage());

			expect(result.current.isLoading).toBe(true);
		});

		it('should set isLoading to false after loading', async () => {
			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});
		});
	});

	describe('incrementScanCount', () => {
		it('should increment count and update storage', async () => {
			const store = (chrome.storage.local as any);
			store._setStore({
				_meta_c: 2,
				_meta_d: '2025-06-01',
			});

			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			await result.current.incrementScanCount();

			await waitFor(() => {
				expect(result.current.scanCount).toBe(3);
			});

			expect(chrome.storage.local.set).toHaveBeenCalledWith({
				_meta_c: 3,
				_meta_d: '2025-06-01', // Preserves existing period start date
			});
		});

		it('should increment from 0', async () => {
			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			expect(result.current.scanCount).toBe(0);

			await result.current.incrementScanCount();

			await waitFor(() => {
				expect(result.current.scanCount).toBe(1);
			});
		});

		it('should allow incrementing beyond free limit', async () => {
			const store = (chrome.storage.local as any);
			store._setStore({
				_meta_c: 10,
				_meta_d: '2025-06-01',
			});

			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			await result.current.incrementScanCount();

			await waitFor(() => {
				expect(result.current.scanCount).toBe(11);
			});
		});

		it('should handle storage errors gracefully', async () => {
			const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			// Set up the mock to reject AFTER hook initialization
			vi.mocked(chrome.storage.local.set).mockRejectedValueOnce(new Error('Storage error'));

			await result.current.incrementScanCount();

			expect(consoleErrorSpy).toHaveBeenCalledWith(
				'[A11y Lens] Failed to update scan count:',
				expect.any(Error)
			);

			consoleErrorSpy.mockRestore();
		});
	});

	describe('scansRemaining calculation', () => {
		it('should calculate correctly for free users', async () => {
			const store = (chrome.storage.local as any);
			store._setStore({
				_meta_c: 2,
				_meta_d: '2025-06-01',
				licenseKey: '',
			});

			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.scansRemaining).toBe(8);
				expect(result.current.canScan).toBe(true);
				expect(result.current.isPro).toBe(false);
			});
		});

		it('should never go negative', async () => {
			const store = (chrome.storage.local as any);
			store._setStore({
				_meta_c: 10,
				_meta_d: '2025-06-01',
			});

			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.scansRemaining).toBe(0);
				expect(result.current.canScan).toBe(false);
			});
		});

		it('should be 10 when count is 0', async () => {
			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.scansRemaining).toBe(10);
			});
		});

		it('should be 0 when count is 10', async () => {
			const store = (chrome.storage.local as any);
			store._setStore({
				_meta_c: 10,
				_meta_d: '2025-06-01',
			});

			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.scansRemaining).toBe(0);
			});
		});

		it('should be 1 when count is 9', async () => {
			const store = (chrome.storage.local as any);
			store._setStore({
				_meta_c: 9,
				_meta_d: '2025-06-01',
			});

			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.scansRemaining).toBe(1);
			});
		});
	});

	describe('canScan logic', () => {
		it('should allow scanning when scans remaining', async () => {
			const store = (chrome.storage.local as any);
			store._setStore({
				_meta_c: 2,
				_meta_d: '2025-06-01',
			});

			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.canScan).toBe(true);
			});
		});

		it('should not allow scanning when limit reached', async () => {
			const store = (chrome.storage.local as any);
			store._setStore({
				_meta_c: 10,
				_meta_d: '2025-06-01',
			});

			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.canScan).toBe(false);
			});
		});

		it('should allow unlimited scans for pro users', async () => {
			const store = (chrome.storage.local as any);
			store._setStore({
				_meta_c: 100,
				_meta_d: '2025-06-01',
				licenseKey: '80e15db5-c796-436b-850c-8f9c98a48abe',
				instanceId: 'test-instance-123',
				validationStatus: 'active',
				validatedAt: Date.now(),
			});

			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.isPro).toBe(true);
				expect(result.current.canScan).toBe(true);
			});
		});

		it('should not allow scanning for free users at limit', async () => {
			const store = (chrome.storage.local as any);
			store._setStore({
				_meta_c: 11,
				_meta_d: '2025-06-01',
				licenseKey: '',
			});

			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.isPro).toBe(false);
				expect(result.current.canScan).toBe(false);
			});
		});
	});

	describe('isPro calculation', () => {
		it('should be false for empty license key', async () => {
			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.isPro).toBe(false);
			});
		});

		it('should be false for invalid license key', async () => {
			const store = (chrome.storage.local as any);
			store._setStore({
				licenseKey: 'INVALID-KEY',
			});

			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.isPro).toBe(false);
			});
		});

		it('should be true for valid license key', async () => {
			const store = (chrome.storage.local as any);
			store._setStore({
				licenseKey: '80e15db5-c796-436b-850c-8f9c98a48abe',
				instanceId: 'test-instance-123',
				validationStatus: 'active',
				validatedAt: Date.now(),
			});

			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.isPro).toBe(true);
			});
		});

		it('should be false for expired license key', async () => {
			const store = (chrome.storage.local as any);
			store._setStore({
				licenseKey: '80e15db5-c796-436b-850c-8f9c98a48abe',
				instanceId: 'test-instance-123',
				validationStatus: 'expired',
				validatedAt: Date.now() - (8 * 24 * 60 * 60 * 1000), // 8 days ago (past grace period)
			});

			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.isPro).toBe(false);
			});
		});
	});

	describe('setLicenseKey', () => {
		it('should activate new key via API and update state', async () => {
			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			// Use a UUID format key to trigger API activation
			const apiResult = await result.current.setLicenseKey('80e15db5-c796-436b-850c-8f9c98a48abe');

			expect(apiResult.success).toBe(true);

			await waitFor(() => {
				expect(result.current.licenseKey).toBe('80e15db5-c796-436b-850c-8f9c98a48abe');
				expect(result.current.instanceId).toBe('test-instance-123');
				expect(result.current.isPro).toBe(true);
			});
		});

		it('should update isPro when valid key is set', async () => {
			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			expect(result.current.isPro).toBe(false);

			await result.current.setLicenseKey('80e15db5-c796-436b-850c-8f9c98a48abe');

			await waitFor(() => {
				expect(result.current.isPro).toBe(true);
			});
		});

		it('should return error for empty string', async () => {
			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			const apiResult = await result.current.setLicenseKey('');

			expect(apiResult.success).toBe(false);
			expect(apiResult.error).toBe('License key is required');
		});

		it('should use removeLicenseKey to clear license', async () => {
			const store = (chrome.storage.local as any);
			store._setStore({
				licenseKey: '80e15db5-c796-436b-850c-8f9c98a48abe',
				instanceId: 'test-instance-123',
				validationStatus: 'active',
				validatedAt: Date.now(),
			});

			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.isPro).toBe(true);
			});

			await result.current.removeLicenseKey();

			await waitFor(() => {
				expect(result.current.licenseKey).toBe('');
				expect(result.current.isPro).toBe(false);
			});
		});

		it('should return error when API rejects license key', async () => {
			// Mock activateLicense to return an error
			const { activateLicense } = await import('@/lib/licenseService');
			vi.mocked(activateLicense).mockResolvedValueOnce({
				valid: false,
				error: 'Invalid license key',
			});

			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			const apiResult = await result.current.setLicenseKey('invalid-key');

			expect(apiResult.success).toBe(false);
			expect(apiResult.error).toBe('Invalid license key');
		});
	});

	describe('30-day period reset', () => {
		it('should reset count after 30 days', async () => {
			const store = (chrome.storage.local as any);
			store._setStore({
				_meta_c: 4,
				_meta_d: '2025-05-01', // 45 days before test date (2025-06-15)
			});

			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			expect(result.current.scanCount).toBe(0);
			expect(result.current.scansRemaining).toBe(10);
			expect(chrome.storage.local.set).toHaveBeenCalledWith({
				_meta_c: 0,
				_meta_d: '2025-06-15',
			});
		});

		it('should preserve license key during reset', async () => {
			const store = (chrome.storage.local as any);
			store._setStore({
				_meta_c: 10,
				_meta_d: '2025-05-01', // 45 days before test date
				licenseKey: 'PRESERVED-KEY',
			});

			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			expect(result.current.scanCount).toBe(0);
			expect(result.current.licenseKey).toBe('PRESERVED-KEY');
		});
	});

	describe('error handling', () => {
		it('should handle chrome.storage.local.get errors', async () => {
			const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
			vi.mocked(chrome.storage.local.get).mockRejectedValueOnce(new Error('Get error'));

			const { result } = renderHook(() => useStorage());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			expect(consoleErrorSpy).toHaveBeenCalledWith(
				'[A11y Lens] Failed to load storage:',
				expect.any(Error)
			);

			consoleErrorSpy.mockRestore();
		});
	});
});
