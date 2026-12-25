/**
 * POST /api/license/activate
 *
 * Activates a license key for this extension instance.
 */

import type { Env, ActivateRequest, LicenseResponse } from '../types';
import { activateLicense } from '../lib/lemonsqueezy';
import { activateOnPolar } from '../lib/polar';

export async function handleActivate(
	request: Request,
	env: Env
): Promise<Response> {
	// Parse request body
	let body: ActivateRequest;
	try {
		body = await request.json() as ActivateRequest;
	} catch {
		return jsonResponse({ valid: false, error: 'Invalid request body' }, 400);
	}

	// Validate required fields
	if (!body.license_key || typeof body.license_key !== 'string') {
		return jsonResponse({ valid: false, error: 'license_key is required' }, 400);
	}

	const instanceName = body.instance_name || 'Chrome Extension';

	try {
		const polarResult = await activateOnPolar(body.license_key, instanceName, env);
		if (polarResult) {
			return jsonResponse(polarResult, polarResult.valid ? 200 : 400);
		}

		// Not on Polar yet
		const result = await activateLicense(body.license_key, instanceName, env);

		if (result.activated && result.license_key && result.instance) {
			const response: LicenseResponse = {
				valid: true,
				instance_id: result.instance.id,
				status: result.license_key.status,
				expires_at: result.license_key.expires_at,
				activation_limit: result.license_key.activation_limit,
				activation_usage: result.license_key.activation_usage,
			};
			return jsonResponse(response);
		}

		// Activation failed
		return jsonResponse({
			valid: false,
			error: result.error || 'Failed to activate license',
		}, 400);

	} catch (error) {
		console.error('Activation error:', error);
		return jsonResponse({
			valid: false,
			error: 'Failed to connect to license server',
		}, 500);
	}
}

function jsonResponse(data: LicenseResponse, status = 200): Response {
	return new Response(JSON.stringify(data), {
		status,
		headers: {
			'Content-Type': 'application/json',
		},
	});
}
