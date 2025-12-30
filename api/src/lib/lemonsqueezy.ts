/**
 * Lemon Squeezy API Client
 */

import type {
	Env,
	LemonSqueezyLicenseResponse,
	LemonSqueezyValidateResponse,
	LemonSqueezyDeactivateResponse,
} from '../types';

const LEMONSQUEEZY_API_BASE = 'https://api.lemonsqueezy.com/v1';

/**
 * Activate a license key
 */
export async function activateLicense(
	licenseKey: string,
	instanceName: string,
	env: Env
): Promise<LemonSqueezyLicenseResponse> {
	const response = await fetch(`${LEMONSQUEEZY_API_BASE}/licenses/activate`, {
		method: 'POST',
		headers: {
			'Accept': 'application/json',
			'Content-Type': 'application/json',
		},
		body: JSON.stringify({
			license_key: licenseKey,
			instance_name: instanceName,
		}),
	});

	const data = await response.json() as LemonSqueezyLicenseResponse;

	// Verify the license belongs to our product
	if (data.activated && data.meta) {
		const expectedStoreId = parseInt(env.LEMONSQUEEZY_STORE_ID, 10);
		const expectedProductId = parseInt(env.LEMONSQUEEZY_PRODUCT_ID, 10);

		if (data.meta.store_id !== expectedStoreId || data.meta.product_id !== expectedProductId) {
			return {
				activated: false,
				error: 'This license key is not valid for A11y Lens',
			};
		}
	}

	return data;
}

/**
 * Validate a license key (optionally with instance ID)
 */
export async function validateLicense(
	licenseKey: string,
	instanceId: string | undefined,
	env: Env
): Promise<LemonSqueezyValidateResponse> {
	const body: Record<string, string> = {
		license_key: licenseKey,
	};

	if (instanceId) {
		body.instance_id = instanceId;
	}

	const response = await fetch(`${LEMONSQUEEZY_API_BASE}/licenses/validate`, {
		method: 'POST',
		headers: {
			'Accept': 'application/json',
			'Content-Type': 'application/json',
		},
		body: JSON.stringify(body),
	});

	const data = await response.json() as LemonSqueezyValidateResponse;

	// Verify the license belongs to our product
	if (data.valid && data.meta) {
		const expectedStoreId = parseInt(env.LEMONSQUEEZY_STORE_ID, 10);
		const expectedProductId = parseInt(env.LEMONSQUEEZY_PRODUCT_ID, 10);

		if (data.meta.store_id !== expectedStoreId || data.meta.product_id !== expectedProductId) {
			return {
				valid: false,
				error: 'This license key is not valid for A11y Lens',
			};
		}
	}

	return data;
}

/**
 * Deactivate a license key instance
 */
export async function deactivateLicense(
	licenseKey: string,
	instanceId: string
): Promise<LemonSqueezyDeactivateResponse> {
	const response = await fetch(`${LEMONSQUEEZY_API_BASE}/licenses/deactivate`, {
		method: 'POST',
		headers: {
			'Accept': 'application/json',
			'Content-Type': 'application/json',
		},
		body: JSON.stringify({
			license_key: licenseKey,
			instance_id: instanceId,
		}),
	});

	return await response.json() as LemonSqueezyDeactivateResponse;
}
