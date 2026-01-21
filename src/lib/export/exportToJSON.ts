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
	const screenshots = branding?.screenshots;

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

	// Add screenshots to violation nodes if available
	const violationsWithScreenshots = results.violations.map((violation) => {
		if (!screenshots) return violation;

		const nodesWithScreenshots = violation.nodes.map((node, nodeIndex) => {
			const screenshotKey = `${violation.id}:${nodeIndex}`;
			const screenshot = screenshots[screenshotKey];
			if (screenshot) {
				return {
					...node,
					screenshot,
				};
			}
			return node;
		});

		return {
			...violation,
			nodes: nodesWithScreenshots,
		};
	});

	const jsonData = {
		metadata: metadataObj,
		summary: {
			totalIssues: metadata.totalIssues,
			totalElements: metadata.totalElements,
			issuesBySeverity: metadata.issuesBySeverity,
		},
		results: {
			violations: violationsWithScreenshots,
			url: results.url,
			timestamp: results.timestamp,
			toolOptions: results.toolOptions,
		},
	};

	const json = JSON.stringify(jsonData, null, 2);
	const filename = generateFilename(metadata.scannedUrl, metadata.scanDate, 'json');

	downloadFile(json, filename, 'application/json');
}
