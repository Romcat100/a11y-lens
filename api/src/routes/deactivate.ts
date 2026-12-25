/**
 * POST /api/license/deactivate
 *
 * Deactivates a license key instance (when user removes their license).
 */

import type { Env, DeactivateRequest, LicenseResponse } from '../types';
import { deactivateLicense } from '../lib/lemonsqueezy';
import { deactivateOnPolar } from '../lib/polar';

export async function handleDeactivate(
	request: Request,
	env: Env
): Promise<Response> {
	// Parse request body
	let body: DeactivateRequest;
	try {
		body = await request.json() as DeactivateRequest;
	} catch {
		return jsonResponse({ valid: false, error: 'Invalid request body' }, 400);
	}

	// Validate required fields
	if (!body.license_key || typeof body.license_key !== 'string') {
		return jsonResponse({ valid: false, error: 'license_key is required' }, 400);
	}

	if (!body.instance_id || typeof body.instance_id !== 'string') {
		return jsonResponse({ valid: false, error: 'instance_id is required' }, 400);
	}

	try {
		const polarResult = await deactivateOnPolar(body.license_key, body.instance_id, env);
		if (polarResult) {
			return jsonResponse(polarResult);
		}

		// Not on Polar yet
		const result = await deactivateLicense(body.license_key, body.instance_id);

		if (result.deactivated) {
			return jsonResponse({ valid: true });
		}

		return jsonResponse({
			valid: false,
			error: result.error || 'Failed to deactivate license',
		}, 400);

	} catch (error) {
		console.error('Deactivation error:', error);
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
