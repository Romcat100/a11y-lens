import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/preact';
import { useExportSettings } from '../useExportSettings';

describe('useExportSettings', () => {
	let mockStorage: Record<string, unknown>;

	beforeEach(() => {
		mockStorage = {};
		vi.clearAllMocks();

		// Mock chrome.storage.local
		global.chrome = {
			...global.chrome,
			storage: {
				...global.chrome?.storage,
				local: {
					get: vi.fn().mockImplementation(() => Promise.resolve(mockStorage)),
					set: vi.fn().mockImplementation((data) => {
						Object.assign(mockStorage, data);
						return Promise.resolve();
					}),
				},
			},
		} as unknown as typeof chrome;
	});

	describe('initialization', () => {
		it('should load default settings when storage is empty', async () => {
			const { result } = renderHook(() => useExportSettings());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			expect(result.current.settings).toEqual({
				companyName: '',
				logoDataUrl: '',
				primaryColor: '#4F46E5',
				reportName: 'Accessibility Scan Report',
				lastScannedUrl: '',
				applySeverityFilters: false,
				includeScreenshots: false,
			});
		});

		it('should load settings from storage', async () => {
			mockStorage = {
				export_company_name: 'Test Company',
				export_logo: 'data:image/png;base64,abc123',
				export_color: '#FF0000',
				export_name: 'Custom Report',
				export_last_url: 'https://example.com',
				export_apply_filters: true,
			};

			const { result } = renderHook(() => useExportSettings());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			expect(result.current.settings).toEqual({
				companyName: 'Test Company',
				logoDataUrl: 'data:image/png;base64,abc123',
				primaryColor: '#FF0000',
				reportName: 'Custom Report',
				lastScannedUrl: 'https://example.com',
				applySeverityFilters: true,
				includeScreenshots: false,
			});
		});

		it('should handle storage errors gracefully', async () => {
			const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
			(chrome.storage.local.get as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('Storage error'));

			const { result } = renderHook(() => useExportSettings());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			expect(consoleSpy).toHaveBeenCalled();
			consoleSpy.mockRestore();
		});

		it('should use defaults for invalid storage values', async () => {
			mockStorage = {
				export_company_name: 123, // Should be string
				export_apply_filters: 'yes', // Should be boolean
			};

			const { result } = renderHook(() => useExportSettings());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			expect(result.current.settings.companyName).toBe('');
			expect(result.current.settings.applySeverityFilters).toBe(false);
		});
	});

	describe('updateSettings', () => {
		it('should update company name', async () => {
			const { result } = renderHook(() => useExportSettings());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			await act(async () => {
				await result.current.updateSettings({ companyName: 'New Company' });
			});

			expect(result.current.settings.companyName).toBe('New Company');
			expect(chrome.storage.local.set).toHaveBeenCalledWith({
				export_company_name: 'New Company',
			});
		});

		it('should update multiple settings at once', async () => {
			const { result } = renderHook(() => useExportSettings());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			await act(async () => {
				await result.current.updateSettings({
					companyName: 'Test Co',
					primaryColor: '#00FF00',
					applySeverityFilters: true,
				});
			});

			expect(result.current.settings.companyName).toBe('Test Co');
			expect(result.current.settings.primaryColor).toBe('#00FF00');
			expect(result.current.settings.applySeverityFilters).toBe(true);
		});

		it('should handle update errors gracefully', async () => {
			const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
			const { result } = renderHook(() => useExportSettings());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			(chrome.storage.local.set as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Update error'));

			await act(async () => {
				await result.current.updateSettings({ companyName: 'Test' });
			});

			expect(consoleSpy).toHaveBeenCalled();
			consoleSpy.mockRestore();
		});
	});

	describe('checkAndResetForNewUrl', () => {
		it('should reset report name when URL changes', async () => {
			mockStorage = {
				export_last_url: 'https://old-url.com',
				export_name: 'Old Report',
			};

			const { result } = renderHook(() => useExportSettings());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			let wasReset: boolean = false;
			await act(async () => {
				wasReset = await result.current.checkAndResetForNewUrl('https://new-url.com');
			});

			expect(wasReset).toBe(true);
			expect(result.current.settings.reportName).toBe('Accessibility Scan Report');
			expect(result.current.settings.lastScannedUrl).toBe('https://new-url.com');
		});

		it('should not reset report name when URL is the same', async () => {
			mockStorage = {
				export_last_url: 'https://same-url.com',
				export_name: 'Custom Report',
			};

			const { result } = renderHook(() => useExportSettings());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			let wasReset: boolean = false;
			await act(async () => {
				wasReset = await result.current.checkAndResetForNewUrl('https://same-url.com');
			});

			expect(wasReset).toBe(false);
			expect(result.current.settings.reportName).toBe('Custom Report');
		});

		it('should set lastScannedUrl when not previously set', async () => {
			const { result } = renderHook(() => useExportSettings());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			await act(async () => {
				await result.current.checkAndResetForNewUrl('https://first-url.com');
			});

			expect(result.current.settings.lastScannedUrl).toBe('https://first-url.com');
		});
	});

	describe('uploadLogo', () => {
		it('should reject invalid file types', async () => {
			const { result } = renderHook(() => useExportSettings());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			const invalidFile = new File(['test'], 'test.jpg', { type: 'image/jpeg' });

			let uploadResult: { success: boolean; error?: string };
			await act(async () => {
				uploadResult = await result.current.uploadLogo(invalidFile);
			});

			expect(uploadResult!.success).toBe(false);
			expect(uploadResult!.error).toBe('Please upload a PNG or SVG file');
		});

		it('should reject files over 200KB', async () => {
			const { result } = renderHook(() => useExportSettings());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			// Create a file larger than 200KB
			const largeContent = 'x'.repeat(201 * 1024);
			const largeFile = new File([largeContent], 'large.png', { type: 'image/png' });

			let uploadResult: { success: boolean; error?: string };
			await act(async () => {
				uploadResult = await result.current.uploadLogo(largeFile);
			});

			expect(uploadResult!.success).toBe(false);
			expect(uploadResult!.error).toBe('Logo must be under 200KB');
		});

		it('should accept valid PNG files', async () => {
			const { result } = renderHook(() => useExportSettings());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			const validFile = new File(['test content'], 'logo.png', { type: 'image/png' });

			// Mock FileReader class
			class MockFileReader {
				result: string | null = 'data:image/png;base64,dGVzdCBjb250ZW50';
				onload: ((e: ProgressEvent) => void) | null = null;
				onerror: (() => void) | null = null;
				readAsDataURL() {
					setTimeout(() => {
						this.onload?.({ target: this } as unknown as ProgressEvent);
					}, 0);
				}
			}

			vi.stubGlobal('FileReader', MockFileReader);

			let uploadResult: { success: boolean; error?: string };
			await act(async () => {
				uploadResult = await result.current.uploadLogo(validFile);
			});

			expect(uploadResult!.success).toBe(true);
			vi.unstubAllGlobals();
		});

		it('should accept valid SVG files', async () => {
			const { result } = renderHook(() => useExportSettings());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			const validFile = new File(['<svg></svg>'], 'logo.svg', { type: 'image/svg+xml' });

			class MockFileReader {
				result: string | null = 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=';
				onload: ((e: ProgressEvent) => void) | null = null;
				onerror: (() => void) | null = null;
				readAsDataURL() {
					setTimeout(() => {
						this.onload?.({ target: this } as unknown as ProgressEvent);
					}, 0);
				}
			}

			vi.stubGlobal('FileReader', MockFileReader);

			let uploadResult: { success: boolean; error?: string };
			await act(async () => {
				uploadResult = await result.current.uploadLogo(validFile);
			});

			expect(uploadResult!.success).toBe(true);
			vi.unstubAllGlobals();
		});

		it('should handle FileReader errors', async () => {
			const { result } = renderHook(() => useExportSettings());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			const validFile = new File(['test'], 'logo.png', { type: 'image/png' });

			class MockFileReader {
				result: string | null = null;
				onload: ((e: ProgressEvent) => void) | null = null;
				onerror: (() => void) | null = null;
				readAsDataURL() {
					setTimeout(() => {
						this.onerror?.();
					}, 0);
				}
			}

			vi.stubGlobal('FileReader', MockFileReader);

			let uploadResult: { success: boolean; error?: string };
			await act(async () => {
				uploadResult = await result.current.uploadLogo(validFile);
			});

			expect(uploadResult!.success).toBe(false);
			expect(uploadResult!.error).toBe('Failed to read file');
			vi.unstubAllGlobals();
		});
	});

	describe('removeLogo', () => {
		it('should clear the logo data URL', async () => {
			mockStorage = {
				export_logo: 'data:image/png;base64,abc123',
			};

			const { result } = renderHook(() => useExportSettings());

			await waitFor(() => {
				expect(result.current.isLoading).toBe(false);
			});

			expect(result.current.settings.logoDataUrl).toBe('data:image/png;base64,abc123');

			await act(async () => {
				await result.current.removeLogo();
			});

			expect(result.current.settings.logoDataUrl).toBe('');
		});
	});
});
