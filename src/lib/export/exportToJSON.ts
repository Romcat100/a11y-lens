import type {AxeResults} from 'axe-core';
import type {BrandingOptions} from './exportUtils';
import {buildMetadata, downloadFile, generateFilename} from './exportUtils';

/**
 * Generate and download JSON report
 */
export function exportToJSON(
	results: AxeResults,
	wcagLevel: string,
	pageTitle: string,
	branding?: BrandingOptions
): void {
	const metadata = buildMetadata(results, wcagLevel, pageTitle, branding);

	// Build metadata object, only including branding fields if they have values
	const metadataObj: Record<string, unknown> = {
		reportTitle: metadata.reportTitle,
		pageTitle: metadata.pageTitle,
		scannedUrl: metadata.scannedUrl,
		scanDate: metadata.scanDate,
		wcagLevel: metadata.wcagLevel,
		extensionVersion: metadata.extensionVersion,
		axeCoreVersion: metadata.axeCoreVersion,
	};

	// Add branding fields if present
	if (metadata.companyName) {
		metadataObj.companyName = metadata.companyName;
	}
	if (metadata.primaryColor) {
		metadataObj.primaryColor = metadata.primaryColor;
	}

	const jsonData = {
		metadata: metadataObj,
		summary: {
			totalIssues: metadata.totalIssues,
			totalElements: metadata.totalElements,
			issuesBySeverity: metadata.issuesBySeverity,
		},
		results: {
			violations: results.violations,
			url: results.url,
			timestamp: results.timestamp,
			toolOptions: results.toolOptions,
		},
	};

	const json = JSON.stringify(jsonData, null, 2);
	const filename = generateFilename(metadata.scannedUrl, metadata.scanDate, 'json');

	downloadFile(json, filename, 'application/json');
}
