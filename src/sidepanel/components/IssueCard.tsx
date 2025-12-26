import { useState } from 'preact/hooks';
import type { Result } from 'axe-core';

interface IssueCardProps {
	violation: Result;
	onHighlight: (selector: string) => void;
}

export function IssueCard({ violation, onHighlight }: IssueCardProps) {
	const [isExpanded, setIsExpanded] = useState(false);

	return (
		<div class="rounded-lg border border-border bg-surface transition-shadow hover:shadow-sm">
			{/* Header - always visible */}
			<button
				type="button"
				onClick={() => setIsExpanded(!isExpanded)}
				class="flex w-full items-start justify-between gap-2 p-3 text-left"
				aria-expanded={isExpanded}
			>
				<div class="flex-1">
					<p class="font-medium leading-snug text-text">
						{violation.help}
					</p>
					<p class="mt-0.5 text-xs text-text-tertiary">
						{violation.nodes.length} element
						{violation.nodes.length !== 1 ? 's' : ''}
					</p>
				</div>
				<svg
					class={`mt-0.5 h-5 w-5 flex-shrink-0 text-text-tertiary transition-transform duration-200 ${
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

			{/* Expanded content */}
			<div class="grid transition-all duration-200 ease-in-out" style={{ gridTemplateRows: isExpanded ? "1fr" : "0fr" }}><div class="overflow-hidden">{ (
				<div class="border-t border-border px-3 pb-3 pt-2">
					{/* Description */}
					<p class="text-sm text-text-secondary">
						{violation.description}
					</p>

					{/* How to fix */}
					{violation.nodes[0]?.failureSummary && (() => {
						const fullSummary = violation.nodes[0].failureSummary;

						// Parse sections by splitting on "Fix all/any of the following:"
						const sections: Array<{ type: 'all' | 'any'; items: string[] }> = [];
						const lines = fullSummary.split('\n').map(line => line.trim()).filter(line => line);

						let currentSection: { type: 'all' | 'any'; items: string[] } | null = null;

						for (const line of lines) {
							if (/^Fix all of the following:?\s*$/i.test(line)) {
								if (currentSection) sections.push(currentSection);
								currentSection = { type: 'all', items: [] };
							} else if (/^Fix any of the following:?\s*$/i.test(line)) {
								if (currentSection) sections.push(currentSection);
								currentSection = { type: 'any', items: [] };
							} else if (line) {
								// If we haven't started a section yet, create a default one
								if (!currentSection) {
									// Check if the full summary starts with a fix prefix
									if (/^Fix all of the following:/i.test(fullSummary)) {
										currentSection = { type: 'all', items: [] };
									} else if (/^Fix any of the following:/i.test(fullSummary)) {
										currentSection = { type: 'any', items: [] };
									} else {
										currentSection = { type: 'any', items: [] };
									}
								}
								currentSection.items.push(line);
							}
						}

						if (currentSection) sections.push(currentSection);

						return (
							<div class="mt-3 space-y-3">
								{sections.map((section, sectionIdx) => (
									<div key={sectionIdx}>
										<p class="text-sm font-semibold text-text-secondary">
											{section.type === 'all' ? 'Fix all of the following:' : 'Fix any of the following:'}
										</p>
										<ul class="mt-1 list-disc space-y-1 pl-5 text-sm text-text-secondary">
											{section.items.map((item, itemIdx) => (
												<li key={itemIdx}>{item}</li>
											))}
										</ul>
									</div>
								))}
							</div>
						);
					})()}

					{/* Affected elements */}
					<div class="mt-3">
						<p class="text-xs font-semibold uppercase tracking-wide text-text-tertiary">
							Affected elements
						</p>
						<ul class="mt-1 space-y-1">
							{violation.nodes.map((node, idx) => (
								<li key={idx}>
									<button
										type="button"
										onClick={(e) => {
											e.stopPropagation();
											onHighlight(node.target[0] as string);
										}}
										class="group flex cursor-pointer items-center gap-1.5 text-sm text-primary-600 hover:text-primary-700"
									>
										<svg
											class="h-4 w-4 flex-shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
											viewBox="0 0 20 20"
											fill="currentColor"
											aria-hidden="true"
										>
											<path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
											<path
												fill-rule="evenodd"
												d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z"
												clip-rule="evenodd"
											/>
										</svg>
										<code class="truncate rounded bg-surface-sunken px-1.5 py-0.5 font-mono text-xs">
											{node.target[0]}
										</code>
									</button>
								</li>
							))}
						</ul>
					</div>

					{/* Learn more link */}
					<a
						href={violation.helpUrl}
						target="_blank"
						rel="noopener noreferrer"
						class="mt-3 inline-flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700 hover:underline"
					>
						Learn more
						<svg
							class="h-4 w-4"
							viewBox="0 0 20 20"
							fill="currentColor"
							aria-hidden="true"
						>
							<path
								fill-rule="evenodd"
								d="M4.25 5.5a.75.75 0 00-.75.75v8.5c0 .414.336.75.75.75h8.5a.75.75 0 00.75-.75v-4a.75.75 0 011.5 0v4A2.25 2.25 0 0112.75 17h-8.5A2.25 2.25 0 012 14.75v-8.5A2.25 2.25 0 014.25 4h5a.75.75 0 010 1.5h-5z"
								clip-rule="evenodd"
							/>
							<path
								fill-rule="evenodd"
								d="M6.194 12.753a.75.75 0 001.06.053L16.5 4.44v2.81a.75.75 0 001.5 0v-4.5a.75.75 0 00-.75-.75h-4.5a.75.75 0 000 1.5h2.553l-9.056 8.194a.75.75 0 00-.053 1.06z"
								clip-rule="evenodd"
							/>
						</svg>
					</a>
				</div>
			)}</div></div>
		</div>
	);
}
