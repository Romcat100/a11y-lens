import type { AxeResults, Result } from 'axe-core';
import type { WcagLevel } from '@/lib/messages';
import type { Severity } from '@/lib/types';
import { SEVERITY_ORDER } from '@/lib/types';
import { SeverityGroup } from './SeverityGroup';
import { SeverityFilter } from './SeverityFilter';
import { ExportButton } from './ExportButton';

interface ResultsPanelProps {
	results: AxeResults;
	onHighlight: (selector: string) => void;
	onClearHighlight: () => void;
	wcagLevel: WcagLevel;
	enabledSeverities: Set<Severity>;
	onToggleSeverity: (severity: Severity) => void;
	isPro?: boolean;
	hoveredSelector?: string | null;
}

export function ResultsPanel({
	results,
	onHighlight,
	onClearHighlight,
	wcagLevel,
	enabledSeverities,
	onToggleSeverity,
	isPro = false,
	hoveredSelector = null,
}: ResultsPanelProps) {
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

	// Calculate counts for filter chips
	const violationCounts = SEVERITY_ORDER.reduce(
		(acc, severity) => {
			acc[severity] = groupedViolations[severity]?.length || 0;
			return acc;
		},
		{} as Record<Severity, number>
	);

	// Total counts (all violations)
	const totalViolations = results.violations.length;
	const totalNodes = results.violations.reduce(
		(sum, v) => sum + v.nodes.length,
		0
	);

	// Filtered counts (only enabled severities)
	const filteredViolations = results.violations.filter(
		(v) => enabledSeverities.has(v.impact as Severity)
	);
	const filteredViolationCount = filteredViolations.length;
	const filteredNodeCount = filteredViolations.reduce(
		(sum, v) => sum + v.nodes.length,
		0
	);

	// Check if any filters are active
	const isFiltered = SEVERITY_ORDER.some(
		(severity) => violationCounts[severity] > 0 && !enabledSeverities.has(severity)
	);

	return (
		<div>
			{/* Severity Filter */}
			<SeverityFilter
				enabledSeverities={enabledSeverities}
				onToggle={onToggleSeverity}
				violationCounts={violationCounts}
			/>

			{/* Summary */}
			<div class="mb-4 rounded-lg bg-surface-sunken px-3 py-2">
				<div class="flex items-center justify-between gap-3">
					<p class="text-sm text-text-secondary">
						{isFiltered ? (
							<>
								Showing{' '}
								<span class="font-semibold text-text">
									{filteredViolationCount} of {totalViolations} issue{totalViolations !== 1 ? 's' : ''}
								</span>{' '}
								affecting{' '}
								<span class="font-semibold text-text">
									{filteredNodeCount} element{filteredNodeCount !== 1 ? 's' : ''}
								</span>
							</>
						) : (
							<>
								Found{' '}
								<span class="font-semibold text-text">
									{totalViolations} issue{totalViolations !== 1 ? 's' : ''}
								</span>{' '}
								affecting{' '}
								<span class="font-semibold text-text">
									{totalNodes} element{totalNodes !== 1 ? 's' : ''}
								</span>
							</>
						)}
					</p>
					<ExportButton
						results={results}
						wcagLevel={wcagLevel}
						isPro={isPro}
						enabledSeverities={enabledSeverities}
					/>
				</div>
			</div>

			{/* Grouped violations - only show enabled severities */}
			{SEVERITY_ORDER.map((severity) => {
				const violations = groupedViolations[severity];
				if (!violations || violations.length === 0) return null;
				if (!enabledSeverities.has(severity)) return null;

				return (
					<SeverityGroup
						key={severity}
						severity={severity}
						violations={violations}
						onHighlight={onHighlight}
						onClearHighlight={onClearHighlight}
						hoveredSelector={hoveredSelector}
					/>
				);
			})}

			{/* Empty state when all filtered out */}
			{filteredViolationCount === 0 && totalViolations > 0 && (
				<div class="py-8 text-center text-text-tertiary">
					<p>All issues are hidden by filters.</p>
					<p class="text-sm">Click a filter chip above to show issues.</p>
				</div>
			)}
		</div>
	);
}
