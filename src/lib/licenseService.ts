/**
 * License Service - API client for license operations
 *
 * Communicates with the A11y Lens API to activate, validate,
 * and deactivate license keys.
 */

// Some networks block workers.dev, so use our own domain. Versions up to 0.3.0
// still call a11y-lens-api.romneyben.workers.dev, so keep that address working.
const API_BASE = 'https://api.a11ylens.com';

export interface ActivationResult {
	valid: boolean;
	instanceId?: string;
	status?: string;
	expiresAt?: string | null;
	activationLimit?: number;
	activationUsage?: number;
	error?: string;
}

export interface ValidationResult {
	valid: boolean;
	status?: string;
	expiresAt?: string | null;
	activationLimit?: number;
	activationUsage?: number;
	error?: string;
}

interface ApiResponse {
	valid: boolean;
	instance_id?: string;
	status?: string;
	expires_at?: string | null;
	activation_limit?: number;
	activation_usage?: number;
	error?: string;
}

/**
 * Map API error messages to user-friendly text
 */
function humanizeError(error: string | undefined): string | undefined {
	if (!error) return undefined;

	if (error === 'license_key not found.') {
		return 'License key not found.';
	}

	return error;
}

/**
 * Activate a license key for this extension instance
 */
export async function activateLicense(licenseKey: string): Promise<ActivationResult> {
	try {
		const response = await fetch(`${API_BASE}/api/license/activate`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				license_key: licenseKey,
				instance_name: 'Chrome Extension',
			}),
		});

		const data = await response.json() as ApiResponse;

		return {
			valid: data.valid,
			instanceId: data.instance_id,
			status: data.status,
			expiresAt: data.expires_at,
			activationLimit: data.activation_limit,
			activationUsage: data.activation_usage,
			error: humanizeError(data.error),
		};
	} catch (error) {
		console.error('[A11y Lens] License activation failed:', error);
		return {
			valid: false,
			error: 'Unable to connect to license server',
		};
	}
}

/**
 * Validate an existing license key
 */
export async function validateLicense(
	licenseKey: string,
	instanceId?: string
): Promise<ValidationResult> {
	try {
		const body: Record<string, string> = { license_key: licenseKey };
		if (instanceId) {
			body.instance_id = instanceId;
		}

		const response = await fetch(`${API_BASE}/api/license/validate`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(body),
		});

		const data = await response.json() as ApiResponse;

		return {
			valid: data.valid,
			status: data.status,
			expiresAt: data.expires_at,
			activationLimit: data.activation_limit,
			activationUsage: data.activation_usage,
			error: humanizeError(data.error),
		};
	} catch (error) {
		console.error('[A11y Lens] License validation failed:', error);
		return {
			valid: false,
			error: 'Unable to connect to license server',
		};
	}
}

/**
 * Deactivate a license key instance
 */
export async function deactivateLicense(
	licenseKey: string,
	instanceId: string
): Promise<boolean> {
	try {
		const response = await fetch(`${API_BASE}/api/license/deactivate`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				license_key: licenseKey,
				instance_id: instanceId,
			}),
		});

		const data = await response.json() as ApiResponse;
		return data.valid;
	} catch (error) {
		console.error('[A11y Lens] License deactivation failed:', error);
		return false;
	}
}
