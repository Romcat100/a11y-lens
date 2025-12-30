/**
 * Webhook signature verification for Lemon Squeezy
 */

/**
 * Verify the webhook signature using HMAC-SHA256
 */
export async function verifyWebhookSignature(
	payload: string,
	signature: string,
	secret: string
): Promise<boolean> {
	const encoder = new TextEncoder();
	const keyData = encoder.encode(secret);
	const payloadData = encoder.encode(payload);

	const key = await crypto.subtle.importKey(
		'raw',
		keyData,
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['sign']
	);

	const signatureBuffer = await crypto.subtle.sign('HMAC', key, payloadData);
	const signatureArray = new Uint8Array(signatureBuffer);
	const computedSignature = Array.from(signatureArray)
		.map((b) => b.toString(16).padStart(2, '0'))
		.join('');

	// Constant-time comparison to prevent timing attacks
	return constantTimeCompare(computedSignature, signature);
}

/**
 * Constant-time string comparison
 */
function constantTimeCompare(a: string, b: string): boolean {
	if (a.length !== b.length) {
		return false;
	}

	let result = 0;
	for (let i = 0; i < a.length; i++) {
		result |= a.charCodeAt(i) ^ b.charCodeAt(i);
	}

	return result === 0;
}
