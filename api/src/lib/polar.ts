/**
 * Polar API Client
 *
 * Checks license keys against Polar while customers move over from Lemon Squeezy.
 *
 * Each function returns null when Polar doesn't have the key yet, which means
 * "ask Lemon Squeezy instead". Once Polar has a key, only Polar's answer counts:
 * a key refunded on Polar can still be valid on Lemon Squeezy.
 *
 * Each function throws when Polar can't give an answer (outage, bad config), so
 * the extension's offline grace period applies instead of the key being rejected.
 */

import type {
	Env,
	LicenseResponse,
	PolarActivationResponse,
	PolarErrorResponse,
	PolarValidateResponse,
} from '../types';

const POLAR_API_BASE = 'https://api.polar.sh';
const POLAR_VERSION = '2026-10';

// Polar has these keys but no longer accepts them, so don't ask Lemon Squeezy
const REJECTED_DETAILS = [
	'License key is no longer active.',
	'License key has expired.',
];

// Polar answers 422 instead of 404 for IDs that aren't version 4 UUIDs
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Activate a license key
 */
export async function activateOnPolar(
	licenseKey: string,
	instanceName: string,
	env: Env
): Promise<LicenseResponse | null> {
	if (!env.POLAR_ORGANIZATION_ID) return null;

	const response = await callPolar('activate', {
		key: licenseKey,
		label: instanceName,
	}, env);

	if (response.status === 200) {
		const activation = await response.json() as PolarActivationResponse;
		return {
			...toLicenseResponse(activation.license_key),
			instance_id: activation.id,
		};
	}

	// Revoked, expired, or no device slots left
	if (response.status === 403) {
		const { detail } = await response.json() as PolarErrorResponse;
		return { valid: false, error: detail };
	}

	if (response.status === 404) return null;

	throw unexpectedStatus('activate', response);
}

/**
 * Validate a license key (optionally with instance ID)
 */
export async function validateOnPolar(
	licenseKey: string,
	instanceId: string | undefined,
	env: Env
): Promise<LicenseResponse | null> {
	if (!env.POLAR_ORGANIZATION_ID) return null;

	if (instanceId && UUID_V4.test(instanceId)) {
		const result = await validateKey(licenseKey, instanceId, env);
		if (result) {
			return 'error' in result
				? { valid: false, error: result.error }
				: { ...toLicenseResponse(result), instance_id: instanceId };
		}
	}

	// Polar gives the same "Not found" for an unknown key and an unknown device,
	// so check the key alone to tell them apart
	const result = await validateKey(licenseKey, undefined, env);
	if (!result) return null;
	if ('error' in result) return { valid: false, error: result.error };

	// Keys without a device limit have no activations to match
	if (instanceId && result.limit_activations !== null) {
		return {
			valid: false,
			error: 'This device is no longer activated. Remove your license key, then add it again.',
		};
	}

	return toLicenseResponse(result);
}

/**
 * Deactivate a license key instance
 */
export async function deactivateOnPolar(
	licenseKey: string,
	instanceId: string,
	env: Env
): Promise<LicenseResponse | null> {
	if (!env.POLAR_ORGANIZATION_ID || !UUID_V4.test(instanceId)) return null;

	const response = await callPolar('deactivate', {
		key: licenseKey,
		activation_id: instanceId,
	}, env);

	if (response.status === 204) return { valid: true };
	if (response.status === 404) return null;

	throw unexpectedStatus('deactivate', response);
}

/**
 * Returns the key if Polar accepts it, an error if Polar rejects it, or null if
 * Polar can't find the key or the activation.
 */
async function validateKey(
	licenseKey: string,
	activationId: string | undefined,
	env: Env
): Promise<PolarValidateResponse | { error: string } | null> {
	const body: Record<string, string> = { key: licenseKey };
	if (activationId) {
		body.activation_id = activationId;
	}

	const response = await callPolar('validate', body, env);

	if (response.status === 200) {
		return await response.json() as PolarValidateResponse;
	}

	if (response.status === 404) {
		const { detail } = await response.json() as PolarErrorResponse;
		return REJECTED_DETAILS.includes(detail) ? { error: detail } : null;
	}

	throw unexpectedStatus('validate', response);
}

/**
 * Call a public license key endpoint. These need the organization ID but no
 * access token, so there is no secret to store or rotate.
 */
function callPolar(
	action: 'activate' | 'validate' | 'deactivate',
	body: Record<string, string>,
	env: Env
): Promise<Response> {
	const base = env.POLAR_API_BASE || POLAR_API_BASE;

	return fetch(`${base}/v1/customer-portal/license-keys/${action}`, {
		method: 'POST',
		headers: {
			'Accept': 'application/json',
			'Content-Type': 'application/json',
			'Polar-Version': POLAR_VERSION,
		},
		body: JSON.stringify({ ...body, organization_id: env.POLAR_ORGANIZATION_ID }),
	});
}

/**
 * Convert to the format installed extensions already understand.
 *
 * - Polar's "granted" becomes "active", the only status the extension treats as Pro.
 * - activation_limit is left out because Polar doesn't return the number of devices
 *   in use here (its "usage" field is a different counter). Without a limit, the
 *   extension hides the device count instead of showing "0/3 devices".
 */
function toLicenseResponse(key: PolarValidateResponse): LicenseResponse {
	return {
		valid: true,
		status: 'active',
		expires_at: key.expires_at,
	};
}

function unexpectedStatus(action: string, response: Response): Error {
	return new Error(`Polar ${action} returned ${response.status}`);
}
