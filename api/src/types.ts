/**
 * Environment bindings for Cloudflare Worker
 */
export interface Env {
	LEMONSQUEEZY_API_KEY: string;
	LEMONSQUEEZY_WEBHOOK_SECRET: string;
	LEMONSQUEEZY_STORE_ID: string;
	LEMONSQUEEZY_PRODUCT_ID: string;
	ENVIRONMENT: string;
}

/**
 * API request/response types
 */
export interface ActivateRequest {
	license_key: string;
	instance_name?: string;
}

export interface ValidateRequest {
	license_key: string;
	instance_id?: string;
}

export interface DeactivateRequest {
	license_key: string;
	instance_id: string;
}

export interface LicenseResponse {
	valid: boolean;
	instance_id?: string;
	status?: string;
	expires_at?: string | null;
	activation_limit?: number;
	activation_usage?: number;
	error?: string;
}

/**
 * Lemon Squeezy API types
 */
export interface LemonSqueezyLicenseResponse {
	activated: boolean;
	error?: string;
	license_key?: {
		id: number;
		status: string;
		key: string;
		activation_limit: number;
		activation_usage: number;
		expires_at: string | null;
	};
	instance?: {
		id: string;
		name: string;
	};
	meta?: {
		store_id: number;
		product_id: number;
		variant_id: number;
		customer_id: number;
		customer_name: string;
		customer_email: string;
	};
}

export interface LemonSqueezyValidateResponse {
	valid: boolean;
	error?: string;
	license_key?: {
		id: number;
		status: string;
		key: string;
		activation_limit: number;
		activation_usage: number;
		expires_at: string | null;
	};
	instance?: {
		id: string;
		name: string;
	};
	meta?: {
		store_id: number;
		product_id: number;
		variant_id: number;
		customer_id: number;
	};
}

export interface LemonSqueezyDeactivateResponse {
	deactivated: boolean;
	error?: string;
}

export interface WebhookPayload {
	meta: {
		event_name: string;
		custom_data?: Record<string, unknown>;
	};
	data: {
		id: string;
		type: string;
		attributes: Record<string, unknown>;
	};
}
