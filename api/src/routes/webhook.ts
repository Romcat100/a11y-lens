/**
 * POST /webhooks/lemonsqueezy
 *
 * Handles webhook events from Lemon Squeezy.
 */

import type { Env, WebhookPayload } from '../types';
import { verifyWebhookSignature } from '../lib/signature';

export async function handleWebhook(
	request: Request,
	env: Env
): Promise<Response> {
	// Get signature from header
	const signature = request.headers.get('X-Signature');
	if (!signature) {
		return new Response('Missing signature', { status: 401 });
	}

	// Get raw body for signature verification
	const rawBody = await request.text();

	// Verify signature
	const isValid = await verifyWebhookSignature(
		rawBody,
		signature,
		env.LEMONSQUEEZY_WEBHOOK_SECRET
	);

	if (!isValid) {
		console.error('Webhook signature verification failed');
		return new Response('Invalid signature', { status: 401 });
	}

	// Parse the webhook payload
	let payload: WebhookPayload;
	try {
		payload = JSON.parse(rawBody) as WebhookPayload;
	} catch {
		return new Response('Invalid JSON', { status: 400 });
	}

	const eventName = payload.meta.event_name;
	console.log(`Received webhook: ${eventName}`);

	// Handle different event types
	switch (eventName) {
		case 'order_created':
			console.log('New order:', payload.data.id);
			break;

		case 'subscription_created':
		case 'subscription_updated':
			console.log('Subscription event:', payload.data.id, payload.data.attributes);
			break;

		case 'subscription_cancelled':
		case 'subscription_expired':
			console.log('Subscription ended:', payload.data.id);
			break;

		case 'license_key_created':
		case 'license_key_updated':
			console.log('License key event:', payload.data.id);
			break;

		default:
			console.log('Unhandled event:', eventName);
	}

	// Always return 200 to acknowledge receipt
	return new Response('OK', { status: 200 });
}
