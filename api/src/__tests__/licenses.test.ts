import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import worker from '../index';
import type { Env, LicenseResponse } from '../types';

const KEY = '11111111-2222-4333-8444-555555555555';
const DEVICE = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const ORG = '99999999-8888-4777-8666-555555555555';

const env: Env = {
	LEMONSQUEEZY_API_KEY: '',
	LEMONSQUEEZY_WEBHOOK_SECRET: '',
	LEMONSQUEEZY_STORE_ID: '1',
	LEMONSQUEEZY_PRODUCT_ID: '2',
	POLAR_ORGANIZATION_ID: ORG,
	ENVIRONMENT: 'test',
};

const polarKey = { status: 'granted', limit_activations: 3, usage: 0, expires_at: null };
const lemonKey = { status: 'active', activation_limit: 3, activation_usage: 1, expires_at: null };
const lemonMeta = { store_id: 1, product_id: 2 };

const notFound = (): Response => json({ error: 'ResourceNotFound', detail: 'Not found' }, 404);
const lemonValid = (): Response =>
	json({ valid: true, license_key: lemonKey, instance: { id: DEVICE }, meta: lemonMeta });

function json(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), { status });
}

type Handler = (body: Record<string, string>) => Response;
let polar: Handler;
let lemon: Handler;
let calls: { url: string; body: Record<string, string> }[];

const calledLemon = (): boolean => calls.some((c) => c.url.includes('lemonsqueezy.com'));

async function post(
	action: string,
	body: Record<string, string>,
	overrides: Partial<Env> = {}
): Promise<{ status: number; data: LicenseResponse }> {
	const request = new Request(`https://api.test/api/license/${action}`, {
		method: 'POST',
		body: JSON.stringify(body),
	});
	const response = await worker.fetch(request, { ...env, ...overrides });
	return { status: response.status, data: await response.json() as LicenseResponse };
}

beforeEach(() => {
	calls = [];
	polar = notFound;
	lemon = () => { throw new Error('Unexpected Lemon Squeezy call'); };
	vi.spyOn(console, 'error').mockImplementation(() => undefined);
	vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
		const body = JSON.parse(init.body as string) as Record<string, string>;
		calls.push({ url, body });
		return url.includes('polar.sh') ? polar(body) : lemon(body);
	});
});

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe('validate', () => {
	it('accepts a Polar key and reports it as active, without asking Lemon Squeezy', async () => {
		polar = () => json(polarKey);
		const { status, data } = await post('validate', { license_key: KEY, instance_id: DEVICE });

		expect(status).toBe(200);
		expect(data).toEqual({ valid: true, status: 'active', expires_at: null, instance_id: DEVICE });
		expect(calls).toEqual([{
			url: 'https://api.polar.sh/v1/customer-portal/license-keys/validate',
			body: { key: KEY, activation_id: DEVICE, organization_id: ORG },
		}]);
	});

	it('falls back to Lemon Squeezy when Polar does not have the key', async () => {
		lemon = lemonValid;
		const { status, data } = await post('validate', { license_key: KEY, instance_id: DEVICE });

		expect(status).toBe(200);
		expect(data).toMatchObject({ valid: true, status: 'active', activation_limit: 3, activation_usage: 1 });
	});

	it.each(['License key is no longer active.', 'License key has expired.'])(
		'rejects without asking Lemon Squeezy: %s',
		async (detail) => {
			polar = () => json({ error: 'ResourceNotFound', detail }, 404);
			const { status, data } = await post('validate', { license_key: KEY, instance_id: DEVICE });

			expect(status).toBe(400);
			expect(data).toEqual({ valid: false, error: detail });
			expect(calledLemon()).toBe(false);
		}
	);

	it('rejects an unknown device on a Polar key without asking Lemon Squeezy', async () => {
		polar = (body) => body.activation_id ? notFound() : json(polarKey);
		const { status, data } = await post('validate', { license_key: KEY, instance_id: DEVICE });

		expect(status).toBe(400);
		expect(data.error).toContain('no longer activated');
		expect(calledLemon()).toBe(false);
	});

	it('accepts any device when the Polar key has no device limit', async () => {
		polar = (body) => body.activation_id ? notFound() : json({ ...polarKey, limit_activations: null });
		const { data } = await post('validate', { license_key: KEY, instance_id: DEVICE });

		expect(data.valid).toBe(true);
	});

	it('never sends Polar an instance ID that is not a version 4 UUID', async () => {
		lemon = lemonValid;
		await post('validate', { license_key: KEY, instance_id: 'old-id' });

		expect(calls[0]?.body).toEqual({ key: KEY, organization_id: ORG });
		expect(calledLemon()).toBe(true);
	});

	it.each([422, 429, 503])('treats Polar status %i as an outage, not an invalid key', async (code) => {
		polar = () => json({}, code);
		const { status, data } = await post('validate', { license_key: KEY, instance_id: DEVICE });

		expect(status).toBe(500);
		expect(data.error).toBe('Failed to connect to license server');
		expect(calledLemon()).toBe(false);
	});
});

describe('activate', () => {
	it('activates on Polar and returns the activation ID', async () => {
		polar = () => json({ id: DEVICE, license_key: polarKey });
		const { status, data } = await post('activate', { license_key: KEY, instance_name: 'Chrome Extension' });

		expect(status).toBe(200);
		expect(data).toEqual({ valid: true, status: 'active', expires_at: null, instance_id: DEVICE });
		expect(calls[0]?.body).toEqual({ key: KEY, label: 'Chrome Extension', organization_id: ORG });
	});

	it('passes on the reason when Polar refuses, without asking Lemon Squeezy', async () => {
		const detail = 'License key activation limit already reached';
		polar = () => json({ error: 'NotPermitted', detail }, 403);
		const { status, data } = await post('activate', { license_key: KEY });

		expect(status).toBe(400);
		expect(data).toEqual({ valid: false, error: detail });
		expect(calledLemon()).toBe(false);
	});

	it('falls back to Lemon Squeezy when Polar does not have the key', async () => {
		lemon = () => json({ activated: true, license_key: lemonKey, instance: { id: DEVICE }, meta: lemonMeta });
		const { data } = await post('activate', { license_key: KEY });

		expect(data).toMatchObject({ valid: true, instance_id: DEVICE, activation_limit: 3 });
	});

	it('keeps the Lemon Squeezy error for a key neither service knows', async () => {
		lemon = () => json({ activated: false, error: 'license_key not found.' }, 404);
		const { status, data } = await post('activate', { license_key: 'nope' });

		expect(status).toBe(400);
		expect(data.error).toBe('license_key not found.');
	});
});

describe('deactivate', () => {
	it('frees the device on Polar', async () => {
		polar = () => new Response(null, { status: 204 });
		const { status, data } = await post('deactivate', { license_key: KEY, instance_id: DEVICE });

		expect(status).toBe(200);
		expect(data).toEqual({ valid: true });
		expect(calledLemon()).toBe(false);
	});

	it('falls back to Lemon Squeezy when Polar does not have the device', async () => {
		lemon = () => json({ deactivated: true });
		const { data } = await post('deactivate', { license_key: KEY, instance_id: DEVICE });

		expect(data).toEqual({ valid: true });
		expect(calledLemon()).toBe(true);
	});
});

describe('buy links', () => {
	it.each(['monthly', 'annual'])('redirects /buy/%s to Polar', async (plan) => {
		const response = await worker.fetch(new Request(`https://api.test/buy/${plan}`), env);

		expect(response.status).toBe(302);
		expect(response.headers.get('Location')).toMatch(/^https:\/\/buy\.polar\.sh\/polar_cl_/);
	});

	it('returns 404 for an unknown plan', async () => {
		const response = await worker.fetch(new Request('https://api.test/buy/weekly'), env);

		expect(response.status).toBe(404);
	});
});

describe('before Polar is set up', () => {
	it.each(['activate', 'validate', 'deactivate'])('%s only asks Lemon Squeezy', async (action) => {
		lemon = () => json({
			activated: true, valid: true, deactivated: true,
			license_key: lemonKey, instance: { id: DEVICE }, meta: lemonMeta,
		});
		const { status, data } = await post(
			action,
			{ license_key: KEY, instance_id: DEVICE },
			{ POLAR_ORGANIZATION_ID: undefined }
		);

		expect(status).toBe(200);
		expect(data.valid).toBe(true);
		expect(calls).toHaveLength(1);
		expect(calledLemon()).toBe(true);
	});
});
