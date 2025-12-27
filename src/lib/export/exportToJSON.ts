import type {AxeResults} from 'axe-core';
import {buildMetadata, downloadFile, generateFilename} from './exportUtils';

/**
 * Generate and download JSON report
 */
export function exportToJSON(results: AxeResults, wcagLevel: string, pageTitle: string): void {
	const metadata = buildMetadata(results, wcagLevel, pageTitle);
	const jsonData = {
		metadata: {
			reportTitle: metadata.reportTitle,
			pageTitle: metadata.pageTitle,
			scannedUrl: metadata.scannedUrl,
			scanDate: metadata.scanDate,
			wcagLevel: metadata.wcagLevel,
			extensionVersion: metadata.extensionVersion,
			axeCoreVersion: metadata.axeCoreVersion,
		},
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
