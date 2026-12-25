/**
 * Environment bindings for Cloudflare Worker
 */
export interface Env {
	LEMONSQUEEZY_API_KEY: string;
	LEMONSQUEEZY_WEBHOOK_SECRET: string;
	LEMONSQUEEZY_STORE_ID: string;
	LEMONSQUEEZY_PRODUCT_ID: string;
	/** Polar is skipped until this is set */
	POLAR_ORGANIZATION_ID?: string;
	/** Override for testing against the Polar sandbox */
	POLAR_API_BASE?: string;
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

/**
 * Polar API types (only the fields we use)
 */
export interface PolarValidateResponse {
	limit_activations: number | null;
	expires_at: string | null;
}

export interface PolarActivationResponse {
	id: string;
	license_key: PolarValidateResponse;
}

export interface PolarErrorResponse {
	error: string;
	detail: string;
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
