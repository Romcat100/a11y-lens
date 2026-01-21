/**
 * Shared type definitions for A11y Lens.
 */

export type Severity = 'critical' | 'serious' | 'moderate' | 'minor';

export const SEVERITY_ORDER: Severity[] = ['critical', 'serious', 'moderate', 'minor'];

export const SEVERITY_CONFIG: Record<
	Severity,
	{ label: string; colorClass: string; bgClass: string }
> = {
	critical: {
		label: 'Critical',
		colorClass: 'text-critical',
		bgClass: 'bg-critical',
	},
	serious: {
		label: 'Serious',
		colorClass: 'text-serious',
		bgClass: 'bg-serious',
	},
	moderate: {
		label: 'Moderate',
		colorClass: 'text-moderate',
		bgClass: 'bg-moderate',
	},
	minor: {
		label: 'Minor',
		colorClass: 'text-minor',
		bgClass: 'bg-minor',
	},
};

/**
 * Map of screenshot data URLs keyed by "violationId:nodeIndex"
 */
export type ScreenshotMap = Record<string, string>;
