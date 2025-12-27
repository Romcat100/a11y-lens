import { useState } from 'preact/hooks';
import type { Result } from 'axe-core';
import { IssueCard } from './IssueCard';

type Severity = 'critical' | 'serious' | 'moderate' | 'minor';

interface SeverityGroupProps {
	severity: Severity;
	violations: Result[];
	onHighlight: (selector: string) => void;
}

const SEVERITY_CONFIG: Record<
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

export function SeverityGroup({
	severity,
	violations,
	onHighlight,
}: SeverityGroupProps) {
	const [isExpanded, setIsExpanded] = useState(true);
	const config = SEVERITY_CONFIG[severity];

	const totalNodes = violations.reduce(
		(sum, v) => sum + v.nodes.length,
		0
	);

	return (
		<div class="mb-4">
			<button
				type="button"
				onClick={() => setIsExpanded(!isExpanded)}
				class="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition-colors hover:bg-surface-sunken"
				aria-expanded={isExpanded}
			>
				<div class="flex items-center gap-2">
					<span
						class={`h-2 w-2 rounded-full ${config.bgClass}`}
						aria-hidden="true"
					/>
					<span class={`font-semibold ${config.colorClass}`}>
						{config.label}
					</span>
					<span class="text-sm text-text-tertiary">
						{violations.length} rule{violations.length !== 1 ? 's' : ''},{' '}
						{totalNodes} element{totalNodes !== 1 ? 's' : ''}
					</span>
				</div>
				<svg
					class={`h-5 w-5 text-text-tertiary transition-transform duration-200 ${
						isExpanded ? 'rotate-180' : ''
					}`}
					viewBox="0 0 20 20"
					fill="currentColor"
					aria-hidden="true"
				>
					<path
						fill-rule="evenodd"
						d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
						clip-rule="evenodd"
					/>
				</svg>
			</button>

			<div class="grid transition-all duration-200 ease-in-out" style={{ gridTemplateRows: isExpanded ? "1fr" : "0fr" }}>
				<div class="overflow-hidden">
					<ul class="mt-2 space-y-2 pl-5">
					{violations.map((violation) => (
						<li key={violation.id}>
							<IssueCard
								violation={violation}
								onHighlight={onHighlight}
							/>
						</li>
					))}
					</ul>
				</div>
			</div>
		</div>
	);
}
