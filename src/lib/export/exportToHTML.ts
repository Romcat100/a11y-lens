import type {AxeResults} from 'axe-core';
import type {ScreenshotMap} from '@/lib/types';
import type {BrandingOptions} from './exportUtils';
import {
	buildMetadata,
	downloadFile,
	formatDate,
	generateFilename,
	getSeverityColor,
	groupViolationsBySeverity,
} from './exportUtils';

/**
 * Generate and download HTML report
 */
export function exportToHTML(
	results: AxeResults,
	wcagLevel: string,
	pageTitle: string,
	branding?: BrandingOptions
): void {
	const metadata = buildMetadata(results, wcagLevel, pageTitle, branding);
	const grouped = groupViolationsBySeverity(results.violations || []);
	const html = generateHTMLReport(metadata, grouped, branding?.screenshots);
	const filename = generateFilename(metadata.scannedUrl, metadata.scanDate, 'html');

	downloadFile(html, filename, 'text/html');
}

/**
 * Generate complete HTML document
 */
function generateHTMLReport(
	metadata: ReturnType<typeof buildMetadata>,
	grouped: ReturnType<typeof groupViolationsBySeverity>,
	screenshots?: ScreenshotMap
): string {
	return `<!DOCTYPE html>
<html lang="en">
<head>
	<meta charset="UTF-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<title>${metadata.reportTitle} - ${metadata.pageTitle}</title>
	${getStyles()}
</head>
<body>
	<div class="container">
		${getHeader(metadata)}
		${getSummary(metadata)}
		${getViolations(grouped, screenshots)}
		${getFooter()}
	</div>
</body>
</html>`;
}

/**
 * Embedded CSS styles
 */
function getStyles(): string {
	return `<style>
		* {
			margin: 0;
			padding: 0;
			box-sizing: border-box;
		}

		body {
			font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
			line-height: 1.6;
			color: #1f2937;
			background: #f9fafb;
			padding: 2rem 1rem;
		}

		.container {
			max-width: 1200px;
			margin: 0 auto;
			background: white;
			border-radius: 8px;
			box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
			overflow: hidden;
		}

		.header {
			background: white;
			border-bottom: 1px solid #e5e7eb;
			overflow: hidden;
		}

		.header-accent {
			height: 4px;
			background: oklch(50% .13 240);
		}

		.header-main {
			padding: 1.5rem 2rem;
		}

		.header-brand {
			display: flex;
			align-items: center;
			gap: 1.25rem;
			margin-bottom: 0.75rem;
		}

		.logo {
			width: 36px;
			height: 36px;
			background: oklch(50% .13 240);
			border-radius: 8px;
			display: flex;
			align-items: center;
			justify-content: center;
			flex-shrink: 0;
		}

		.logo svg {
			color: white;
		}

		.logo-container {
			width: 48px;
			height: 48px;
			display: flex;
			align-items: center;
			justify-content: flex-start;
			flex-shrink: 0;
		}


		.custom-logo {
			max-width: 180px;
			max-height: 48px;
			width: auto;
			height: auto;
			object-fit: contain;
		}

		.brand-info {
			display: flex;
			flex-direction: column;
			gap: 0.125rem;
		}

		.company-name {
			font-size: 0.75rem;
			font-weight: 600;
			color: #6b7280;
			text-transform: uppercase;
			letter-spacing: 0.05em;
		}

		.header h1 {
			font-size: 1.5rem;
			font-weight: 700;
			color: #111827;
		}

		.brand-info h1 {
			font-size: 1.25rem;
		}

		.page-title {
			font-size: 1.125rem;
			font-weight: 600;
			color: #374151;
		}

		.header-url {
			padding: 1rem 2rem;
			border-top: 1px solid #e5e7eb;
		}

		.header-url .metadata-label {
			font-size: 0.75rem;
			font-weight: 600;
			color: #6b7280;
			text-transform: uppercase;
			letter-spacing: 0.025em;
			display: block;
			margin-bottom: 0.25rem;
		}

		.header-url .url-value {
			font-size: 0.875rem;
			color: #4338CA;
			word-break: break-all;
			text-decoration: none;
		}

		.header-url .url-value:hover {
			text-decoration: underline;
		}

		.header-meta {
			padding: 1rem 2rem;
			border-top: 1px solid #e5e7eb;
			background: #f9fafb;
			display: flex;
			flex-wrap: wrap;
			gap: 0.5rem 1.5rem;
			font-size: 0.875rem;
			color: #4b5563;
		}

		.header-meta strong {
			color: #374151;
		}

		.meta-separator {
			color: #9ca3af;
		}

		.summary {
			padding: 2rem;
			border-bottom: 1px solid #e5e7eb;
		}

		.summary h2 {
			font-size: 1.5rem;
			font-weight: 700;
			margin-bottom: 1rem;
			color: #111827;
		}

		.stats-grid {
			display: grid;
			grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
			gap: 1rem;
		}

		.stat-card {
			padding: 1rem;
			border-radius: 6px;
			border: 2px solid;
		}

		.stat-label {
			font-size: 0.875rem;
			font-weight: 600;
			text-transform: capitalize;
		}

		.stat-value {
			font-size: 2rem;
			font-weight: 700;
			margin-top: 0.25rem;
		}

		.violations {
			padding: 2rem;
		}

		.severity-section {
			margin-bottom: 2rem;
		}

		.severity-section:last-child {
			margin-bottom: 0;
		}

		.severity-header {
			display: flex;
			align-items: center;
			gap: 0.75rem;
			margin-bottom: 1rem;
			padding-bottom: 0.75rem;
			border-bottom: 2px solid #e5e7eb;
		}

		.severity-dot {
			width: 12px;
			height: 12px;
			border-radius: 50%;
		}

		.severity-title {
			font-size: 1.25rem;
			font-weight: 700;
			text-transform: capitalize;
		}

		.severity-count {
			color: #6b7280;
			font-size: 0.875rem;
		}

		.issue-card {
			border: 1px solid #e5e7eb;
			border-radius: 6px;
			margin-bottom: 1rem;
			overflow: hidden;
		}

		.issue-card:last-child {
			margin-bottom: 0;
		}

		.issue-header {
			padding: 1rem;
			background: #f9fafb;
			border-bottom: 1px solid #e5e7eb;
		}

		.issue-title {
			font-size: 1rem;
			font-weight: 600;
			color: #111827;
			margin-bottom: 0.25rem;
		}

		.issue-count {
			font-size: 0.875rem;
			color: #6b7280;
		}

		.issue-body {
			padding: 1rem;
		}

		.issue-description {
			color: #4b5563;
			margin-bottom: 1rem;
			line-height: 1.6;
		}

		.fix-section {
			margin-bottom: 1rem;
		}

		.fix-section h4 {
			font-size: 0.875rem;
			font-weight: 600;
			color: #111827;
			margin-bottom: 0.5rem;
		}

		.fix-list {
			margin-left: 1.5rem;
			color: #4b5563;
		}

		.fix-list li {
			margin-bottom: 0.25rem;
		}

		.elements-section h4 {
			font-size: 0.875rem;
			font-weight: 600;
			color: #111827;
			margin-bottom: 0.5rem;
		}

		.element-list {
			list-style: none;
		}

		.element-item {
			padding: 0.5rem;
			background: #f9fafb;
			border-radius: 4px;
			margin-bottom: 0.5rem;
			font-family: 'Courier New', Courier, monospace;
			font-size: 0.875rem;
			color: #1f2937;
			border-left: 3px solid #667eea;
		}

		.element-screenshot {
			margin-top: 0.5rem;
			margin-bottom: 0.75rem;
			padding: 0.5rem;
			background: #f3f4f6;
			border-radius: 4px;
			border: 1px solid #e5e7eb;
		}

		.element-screenshot img {
			max-width: 100%;
			height: auto;
			border-radius: 4px;
			border: 1px solid #d1d5db;
			display: block;
		}

		.element-screenshot-label {
			font-size: 0.75rem;
			color: #6b7280;
			margin-bottom: 0.375rem;
			font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
		}

		.learn-more {
			margin-top: 1rem;
			padding-top: 1rem;
			border-top: 1px solid #e5e7eb;
		}

		.learn-more a {
			color: #4338CA;
			text-decoration: none;
			font-size: 0.875rem;
			font-weight: 500;
		}

		.learn-more a:hover {
			text-decoration: underline;
		}

		.footer {
			padding: 1.5rem 2rem;
			background: #f9fafb;
			border-top: 1px solid #e5e7eb;
			text-align: center;
			color: #6b7280;
			font-size: 0.875rem;
		}

		.footer a {
			color: #4338CA;
			text-decoration: none;
			font-weight: 600;
		}

		.footer a:hover {
			text-decoration: underline;
		}

		@media print {
			body {
				padding: 0;
				background: white;
			}

			.container {
				box-shadow: none;
			}

			.issue-card {
				page-break-inside: avoid;
			}
		}
	</style>`;
}

/**
 * Generate header section
 */
function getHeader(metadata: ReturnType<typeof buildMetadata>): string {
	const accentColor = metadata.primaryColor || 'oklch(50% .13 240)';
	const hasCustomBranding = metadata.logoDataUrl || metadata.companyName;

	// Custom logo or default A11y Lens logo
	const logoHtml = metadata.logoDataUrl
		? `<img src="${metadata.logoDataUrl}" alt="${metadata.companyName ? escapeHtml(metadata.companyName) + ' logo' : 'Company logo'}" class="custom-logo" />`
		: `<div class="logo">
				<svg width="26" height="26" viewBox="0 0 24 24" fill="none">
					<circle cx="10" cy="10" r="6" stroke="currentColor" stroke-width="1.2" fill="none" />
					<rect x="13.5" y="15.5" width="8" height="1.8" rx="0.6" fill="currentColor" transform="rotate(45 16.5 16.5)" />
					<polyline points="7,10 9,12.5 13,8" stroke="currentColor" stroke-width="1.4" fill="none" />
				</svg>
			</div>`;

	// Title: company name + report title, or just report title
	const titleHtml = hasCustomBranding
		? `<div class="brand-info">
				${metadata.companyName ? `<div class="company-name">${escapeHtml(metadata.companyName)}</div>` : ''}
				<h1>${escapeHtml(metadata.reportTitle)}</h1>
			</div>`
		: `<h1>A11y Lens</h1>`;

	return `<header class="header">
		<div class="header-accent" style="background: ${accentColor};"></div>
		<div class="header-main">
			<div class="header-brand">
				${logoHtml}
				${titleHtml}
			</div>
			<div class="page-title">${escapeHtml(metadata.pageTitle)}</div>
		</div>
		<div class="header-url">
			<span class="metadata-label">Scanned URL</span>
			<a href="${escapeHtml(metadata.scannedUrl)}" target="_blank" rel="noopener" class="url-value">${escapeHtml(metadata.scannedUrl)}</a>
		</div>
		<div class="header-meta">
			<span><strong>Scan Date:</strong> ${formatDate(metadata.scanDate)}</span>
			<span class="meta-separator">•</span>
			<span><strong>Standard:</strong> ${metadata.wcagLevel}</span>
			<span class="meta-separator">•</span>
			<span><strong>Engine:</strong> axe-core ${metadata.axeCoreVersion}</span>
		</div>
	</header>`;
}

/**
 * Generate summary section
 */
function getSummary(metadata: ReturnType<typeof buildMetadata>): string {
	const severities: Array<keyof typeof metadata.issuesBySeverity> = [
		'critical',
		'serious',
		'moderate',
		'minor',
	];

	const statCards = severities
		.map((severity) => {
			const count = metadata.issuesBySeverity[severity];
			if (count === 0) return '';

			const colors = getSeverityColor(severity);
			return `<div class="stat-card" style="border-color: ${colors.border}; background-color: ${colors.bg};">
				<div class="stat-label" style="color: ${colors.text};">${severity}</div>
				<div class="stat-value" style="color: ${colors.text};">${count}</div>
			</div>`;
		})
		.filter(Boolean)
		.join('');

	return `<section class="summary">
		<h2>Summary</h2>
		<p style="margin-bottom: 1.5rem; color: #4b5563;">
			Found <strong>${metadata.totalIssues}</strong> ${metadata.totalIssues === 1 ? 'issue' : 'issues'}
			affecting <strong>${metadata.totalElements}</strong> ${metadata.totalElements === 1 ? 'element' : 'elements'}
		</p>
		<div class="stats-grid">
			${statCards}
		</div>
	</section>`;
}

/**
 * Generate violations section
 */
function getViolations(grouped: ReturnType<typeof groupViolationsBySeverity>, screenshots?: ScreenshotMap): string {
	const severities: Array<keyof typeof grouped> = ['critical', 'serious', 'moderate', 'minor'];

	const sections = severities
		.map((severity) => {
			const violations = grouped[severity];
			if (violations.length === 0) return '';

			const colors = getSeverityColor(severity);
			const totalElements = violations.reduce((sum, v) => sum + (v.nodes?.length || 0), 0);

			const issueCards = violations
				.map((violation) => {
					const nodes = violation.nodes || [];
					const fixSections = nodes[0]?.failureSummary
						? parseFixes(nodes[0].failureSummary)
						: [];

					// Render elements with optional screenshots
					const elementsHtml = nodes.map((node, nodeIndex) => {
						const screenshotKey = `${violation.id}:${nodeIndex}`;
						const screenshotDataUrl = screenshots?.[screenshotKey];

						return `<li class="element-item">
							${escapeHtml(node.target.join(', '))}
							${screenshotDataUrl ? `
								<div class="element-screenshot">
									<div class="element-screenshot-label">Visual context</div>
									<img src="${screenshotDataUrl}" alt="Screenshot of element with accessibility violation" />
								</div>
							` : ''}
						</li>`;
					}).join('');

					return `<div class="issue-card">
						<div class="issue-header">
							<div class="issue-title">${escapeHtml(violation.help)}</div>
							<div class="issue-count">${nodes.length} ${nodes.length === 1 ? 'element' : 'elements'} affected</div>
						</div>
						<div class="issue-body">
							<p class="issue-description">${escapeHtml(violation.description)}</p>

							${fixSections.map((section) => `<div class="fix-section">
								<h4>${section.title}</h4>
								<ul class="fix-list">
									${section.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
								</ul>
							</div>`).join('')}

							<div class="elements-section">
								<h4>Affected Elements (${nodes.length})</h4>
								<ul class="element-list">
									${elementsHtml}
								</ul>
							</div>

							<div class="learn-more">
								<a href="${escapeHtml(violation.helpUrl)}" target="_blank" rel="noopener noreferrer">
									Learn more about this issue →
								</a>
							</div>
						</div>
					</div>`;
				})
				.join('');

			return `<div class="severity-section">
				<div class="severity-header">
					<div class="severity-dot" style="background-color: ${colors.text};"></div>
					<h3 class="severity-title" style="color: ${colors.text};">${severity}</h3>
					<span class="severity-count">${violations.length} ${violations.length === 1 ? 'issue' : 'issues'}, ${totalElements} ${totalElements === 1 ? 'element' : 'elements'}</span>
				</div>
				${issueCards}
			</div>`;
		})
		.filter(Boolean)
		.join('');

	return `<section class="violations">
		${sections}
	</section>`;
}

/**
 * Generate footer section
 */
function getFooter(): string {
	return `<footer class="footer">
		Powered by <a href="https://a11ylens.com" target="_blank" rel="noopener">A11y Lens</a>
	</footer>`;
}

/**
 * Parse fix instructions from failureSummary
 */
function parseFixes(failureSummary: string): Array<{title: string; items: string[]}> {
	const sections: Array<{title: string; items: string[]}> = [];
	const lines = failureSummary.split('\n').map((line) => line.trim());

	let currentSection: {title: string; items: string[]} | null = null;

	for (const line of lines) {
		if (line.match(/^Fix (all|any) of the following:/i)) {
			if (currentSection) sections.push(currentSection);
			currentSection = {
				title: line,
				items: [],
			};
		} else if (line && currentSection) {
			currentSection.items.push(line.replace(/^[-•]\s*/, ''));
		}
	}

	if (currentSection) sections.push(currentSection);
	return sections;
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text: string): string {
	const div = document.createElement('div');
	div.textContent = text;
	return div.innerHTML;
}
