/**
 * POST /api/license/validate
 *
 * Validates an existing license key (periodic check).
 */

import type { Env, ValidateRequest, LicenseResponse } from '../types';
import { validateLicense } from '../lib/lemonsqueezy';
import { validateOnPolar } from '../lib/polar';

export async function handleValidate(
	request: Request,
	env: Env
): Promise<Response> {
	// Parse request body
	let body: ValidateRequest;
	try {
		body = await request.json() as ValidateRequest;
	} catch {
		return jsonResponse({ valid: false, error: 'Invalid request body' }, 400);
	}

	// Validate required fields
	if (!body.license_key || typeof body.license_key !== 'string') {
		return jsonResponse({ valid: false, error: 'license_key is required' }, 400);
	}

	try {
		const polarResult = await validateOnPolar(body.license_key, body.instance_id, env);
		if (polarResult) {
			return jsonResponse(polarResult, polarResult.valid ? 200 : 400);
		}

		// Not on Polar yet
		const result = await validateLicense(body.license_key, body.instance_id, env);

		if (result.valid && result.license_key) {
			const response: LicenseResponse = {
				valid: true,
				status: result.license_key.status,
				expires_at: result.license_key.expires_at,
				activation_limit: result.license_key.activation_limit,
				activation_usage: result.license_key.activation_usage,
			};

			// Include instance_id if we validated a specific instance
			if (result.instance) {
				response.instance_id = result.instance.id;
			}

			return jsonResponse(response);
		}

		// Validation failed
		return jsonResponse({
			valid: false,
			error: result.error || 'License key is not valid',
		}, 400);

	} catch (error) {
		console.error('Validation error:', error);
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
