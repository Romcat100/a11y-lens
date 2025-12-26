import type { AxeResults, Result } from 'axe-core';
import { SeverityGroup } from './SeverityGroup';

interface ResultsPanelProps {
	results: AxeResults;
	onHighlight: (selector: string) => void;
}

type Severity = 'critical' | 'serious' | 'moderate' | 'minor';

const SEVERITY_ORDER: Severity[] = ['critical', 'serious', 'moderate', 'minor'];

export function ResultsPanel({ results, onHighlight }: ResultsPanelProps) {
	// Group violations by severity
	const groupedViolations = SEVERITY_ORDER.reduce(
		(acc, severity) => {
			acc[severity] = results.violations.filter(
				(v) => v.impact === severity
			);
			return acc;
		},
		{} as Record<Severity, Result[]>
	);

	const totalViolations = results.violations.length;
	const totalNodes = results.violations.reduce(
		(sum, v) => sum + v.nodes.length,
		0
	);

	return (
		<div>
			{/* Summary */}
			<div class="mb-4 rounded-lg bg-surface-sunken px-3 py-2">
				<p class="text-sm text-text-secondary">
					Found{' '}
					<span class="font-semibold text-text">
						{totalViolations} issue{totalViolations !== 1 ? 's' : ''}
					</span>{' '}
					affecting{' '}
					<span class="font-semibold text-text">
						{totalNodes} element{totalNodes !== 1 ? 's' : ''}
					</span>
				</p>
			</div>

			{/* Grouped violations */}
			{SEVERITY_ORDER.map((severity) => {
				const violations = groupedViolations[severity];
				if (violations && violations.length === 0) return null;

				return (
					<SeverityGroup
						key={severity}
						severity={severity}
						violations={violations ?? []}
						onHighlight={onHighlight}
					/>
				);
			})}
		</div>
	);
}
