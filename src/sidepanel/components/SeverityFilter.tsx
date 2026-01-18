import type { Severity } from '@/lib/types';
import { SEVERITY_ORDER, SEVERITY_CONFIG } from '@/lib/types';

interface SeverityFilterProps {
	enabledSeverities: Set<Severity>;
	onToggle: (severity: Severity) => void;
	violationCounts: Record<Severity, number>;
}

export function SeverityFilter({
	enabledSeverities,
	onToggle,
	violationCounts,
}: SeverityFilterProps) {
	// Only show chips for severities that have violations
	const visibleSeverities = SEVERITY_ORDER.filter(
		(severity) => violationCounts[severity] > 0
	);

	if (visibleSeverities.length === 0) return null;

	return (
		<div class="mb-3">
			<fieldset>
				<legend class="sr-only">Filter by severity</legend>
				<div
					class="flex flex-wrap gap-2"
					role="group"
					aria-label="Severity filters"
				>
					{visibleSeverities.map((severity) => {
						const config = SEVERITY_CONFIG[severity];
						const count = violationCounts[severity];
						const isEnabled = enabledSeverities.has(severity);

						return (
							<button
								key={severity}
								type="button"
								onClick={() => onToggle(severity)}
								aria-pressed={isEnabled}
								class={`
									inline-flex items-center gap-1.5 rounded-full px-3 py-1
									text-sm font-medium transition-all
									focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2
									${isEnabled
										? `${config.bgClass} text-white`
										: `bg-white ${config.colorClass} ring-1 ring-inset ring-current opacity-60`
									}
								`}
							>
								<span class="sr-only">{isEnabled ? 'Showing' : 'Hiding'}</span>
								{config.label}
								<span
									class={`
										rounded-full px-1.5 py-0.5 text-xs font-semibold
										${isEnabled
											? 'bg-white/20'
											: 'bg-current/10'
										}
									`}
									aria-label={`${count} ${count === 1 ? 'issue' : 'issues'}`}
								>
									{count}
								</span>
							</button>
						);
					})}
				</div>
			</fieldset>
		</div>
	);
}
