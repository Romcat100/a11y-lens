import type {AxeResults, Result} from 'axe-core';
import type {ScreenshotMap} from '@/lib/types';

/**
 * Custom branding options for Pro users
 */
export interface BrandingOptions {
	companyName?: string;
	logoDataUrl?: string;
	primaryColor?: string;
	reportTitle?: string;
	screenshots?: ScreenshotMap;
}

export interface ExportMetadata {
	reportTitle: string;
	pageTitle: string;
	scannedUrl: string;
	scanDate: string;
	wcagLevel: string;
	extensionVersion: string;
	axeCoreVersion: string;
	totalIssues: number;
	totalElements: number;
	issuesBySeverity: {
		critical: number;
		serious: number;
		moderate: number;
		minor: number;
	};
	// Branding fields (Pro feature)
	companyName?: string;
	logoDataUrl?: string;
	primaryColor?: string;
}

export interface GroupedViolations {
	critical: Result[];
	serious: Result[];
	moderate: Result[];
	minor: Result[];
}

/**
 * Build metadata object from scan results
 */
export function buildMetadata(
	results: AxeResults,
	wcagLevel: string,
	pageTitle: string,
	branding?: BrandingOptions
): ExportMetadata {
	const violations = results.violations || [];
	const totalElements = violations.reduce(
		(sum, v) => sum + (v.nodes?.length || 0),
		0
	);

	const issuesBySeverity = violations.reduce(
		(acc, v) => {
			const severity = v.impact || 'minor';
			acc[severity as keyof GroupedViolations] = (acc[severity as keyof GroupedViolations] || 0) + 1;
			return acc;
		},
		{critical: 0, serious: 0, moderate: 0, minor: 0}
	);

	return {
		reportTitle: branding?.reportTitle || 'Accessibility Scan Report',
		pageTitle,
		scannedUrl: results.url || 'Unknown URL',
		scanDate: results.timestamp || new Date().toISOString(),
		wcagLevel: wcagLevel === 'wcag21aa' ? 'WCAG 2.1 AA' : 'WCAG 2.2 AA',
		extensionVersion: '0.2.0',
		axeCoreVersion: '4.11.0',
		totalIssues: violations.length,
		totalElements,
		issuesBySeverity,
		// Branding (Pro feature)
		companyName: branding?.companyName || undefined,
		logoDataUrl: branding?.logoDataUrl || undefined,
		primaryColor: branding?.primaryColor || undefined,
	};
}

/**
 * Group violations by severity
 */
export function groupViolationsBySeverity(violations: Result[]): GroupedViolations {
	return violations.reduce(
		(acc, violation) => {
			const severity = violation.impact || 'minor';
			acc[severity as keyof GroupedViolations].push(violation);
			return acc;
		},
		{critical: [], serious: [], moderate: [], minor: []} as GroupedViolations
	);
}

/**
 * Generate filename for export
 */
export function generateFilename(url: string, date: string, extension: string): string {
	// Extract domain from URL
	let domain = 'unknown';
	try {
		const urlObj = new URL(url);
		domain = urlObj.hostname.replace(/\./g, '-');
	} catch {
		domain = 'unknown';
	}

	// Format date as YYYY-MM-DD
	const dateObj = new Date(date);
	const formattedDate = dateObj.toISOString().split('T')[0];

	return `a11y-report-${domain}-${formattedDate}.${extension}`;
}

/**
 * Trigger file download in browser
 */
export function downloadFile(content: string, filename: string, mimeType: string): void {
	const blob = new Blob([content], {type: mimeType});
	const url = URL.createObjectURL(blob);
	const link = document.createElement('a');
	link.href = url;
	link.download = filename;
	link.style.display = 'none';
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	URL.revokeObjectURL(url);
}

/**
 * Format date for display
 */
export function formatDate(isoDate: string): string {
	const date = new Date(isoDate);
	return date.toLocaleString('en-US', {
		year: 'numeric',
		month: 'long',
		day: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
	});
}

/**
 * Get severity color (for use in exports)
 */
export function getSeverityColor(severity: string): {bg: string; text: string; border: string} {
	switch (severity) {
		case 'critical':
			return {bg: '#fef2f2', text: '#991b1b', border: '#fca5a5'};
		case 'serious':
			return {bg: '#fff7ed', text: '#9a3412', border: '#fdba74'};
		case 'moderate':
			return {bg: '#fffbeb', text: '#92400e', border: '#fcd34d'};
		case 'minor':
			return {bg: '#f9fafb', text: '#374151', border: '#d1d5db'};
		default:
			return {bg: '#f9fafb', text: '#374151', border: '#d1d5db'};
	}
}
