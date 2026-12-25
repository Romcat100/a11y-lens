/**
 * GET /buy/monthly and GET /buy/annual
 *
 * Redirects to the current checkout page. Published extensions link here, so the
 * payment provider can change without waiting for a store review.
 */

const CHECKOUT_URLS = new Map([
	['/buy/monthly', 'https://buy.polar.sh/polar_cl_CV3jsJVKzLvVxo0f9SXQmzcafRtMAHREXBKTQ4ehKhj'],
	['/buy/annual', 'https://buy.polar.sh/polar_cl_IP7oEikfCxUSjVqqoBUUmX9bcsx2RG1q7kBX11kMaiD'],
]);

export function handleBuy(path: string): Response | null {
	const url = CHECKOUT_URLS.get(path);
	if (!url) return null;

	return new Response(null, {
		status: 302,
		headers: { 'Location': url, 'Cache-Control': 'no-store' },
	});
}
