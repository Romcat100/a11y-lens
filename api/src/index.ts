/**
 * A11y Lens API - Cloudflare Worker
 *
 * Handles license activation, validation, and deactivation
 * via Polar, falling back to Lemon Squeezy for keys that haven't moved yet.
 * Also redirects /buy links to the current checkout page.
 */

import type { Env } from './types';
import { handleActivate } from './routes/activate';
import { handleValidate } from './routes/validate';
import { handleDeactivate } from './routes/deactivate';
import { handleWebhook } from './routes/webhook';
import { handleBuy } from './routes/buy';

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url);
		const path = url.pathname;
		const method = request.method;

		// Handle CORS preflight
		if (method === 'OPTIONS') {
			return handleCors();
		}

		// Route requests
		let response: Response;

		try {
			if (path === '/api/license/activate' && method === 'POST') {
				response = await handleActivate(request, env);
			} else if (path === '/api/license/validate' && method === 'POST') {
				response = await handleValidate(request, env);
			} else if (path === '/api/license/deactivate' && method === 'POST') {
				response = await handleDeactivate(request, env);
			} else if (path === '/webhooks/lemonsqueezy' && method === 'POST') {
				response = await handleWebhook(request, env);
			} else if (path === '/health' && method === 'GET') {
				response = new Response(JSON.stringify({ status: 'ok' }), {
					headers: { 'Content-Type': 'application/json' },
				});
			} else {
				const redirect = method === 'GET' ? handleBuy(path) : null;
				response = redirect ?? new Response('Not Found', { status: 404 });
			}
		} catch (error) {
			console.error('Unhandled error:', error);
			response = new Response(
				JSON.stringify({ valid: false, error: 'Internal server error' }),
				{ status: 500, headers: { 'Content-Type': 'application/json' } }
			);
		}

		// Add CORS headers to all responses
		return addCorsHeaders(response);
	},
};

/**
 * Handle CORS preflight requests
 */
function handleCors(): Response {
	return new Response(null, {
		status: 204,
		headers: {
			'Access-Control-Allow-Origin': '*',
			'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
			'Access-Control-Allow-Headers': 'Content-Type',
			'Access-Control-Max-Age': '86400',
		},
	});
}

/**
 * Add CORS headers to a response
 */
function addCorsHeaders(response: Response): Response {
	const newHeaders = new Headers(response.headers);
	newHeaders.set('Access-Control-Allow-Origin', '*');
	newHeaders.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
	newHeaders.set('Access-Control-Allow-Headers', 'Content-Type');

	return new Response(response.body, {
		status: response.status,
		statusText: response.statusText,
		headers: newHeaders,
	});
}
