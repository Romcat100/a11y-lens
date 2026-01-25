import { useState, useEffect, useRef } from 'preact/hooks';
import type { Result } from 'axe-core';

interface IssueCardProps {
	violation: Result;
	onHighlight: (selector: string) => void;
	onClearHighlight: () => void;
	hoveredSelector?: string | null;
}

export function IssueCard({ violation, onHighlight, onClearHighlight, hoveredSelector = null }: IssueCardProps) {
	const [isExpanded, setIsExpanded] = useState(false);
	const [copied, setCopied] = useState(false);
	const cardRef = useRef<HTMLDivElement>(null);
	const elementRefs = useRef<Map<string, HTMLSpanElement>>(new Map());

	// Check if any of this card's nodes match the hovered selector
	const hasMatchingNode = hoveredSelector
		? violation.nodes.some((node) => node.target[0] === hoveredSelector)
		: false;

	// Auto-expand and scroll to the specific element tag when hovered from page
	useEffect(() => {
		if (hasMatchingNode && hoveredSelector) {
			// Expand the card if collapsed
			if (!isExpanded) {
				setIsExpanded(true);
			}

			// Scroll the specific element tag into view after the expansion animation completes
			const timeoutId = setTimeout(() => {
				const tagEl = elementRefs.current.get(hoveredSelector);
				if (tagEl) {
					tagEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
				} else {
					// Fallback to card if tag ref not found
					cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
				}
			}, 220); // Wait for 200ms transition + buffer

			return () => clearTimeout(timeoutId);
		}
	}, [hasMatchingNode, hoveredSelector, isExpanded]);

	const handleCopy = async () => {
		// Format the violation as text
		let text = `${violation.help}\n\n`;
		text += `Description: ${violation.description}\n\n`;

		// Add failure summary if available
		if (violation.nodes[0]?.failureSummary) {
			text += `How to fix:\n${violation.nodes[0].failureSummary}\n\n`;
		}

		// Add affected elements
		text += `Affected elements (${violation.nodes.length}):\n`;
		violation.nodes.forEach((node, idx) => {
			text += `${idx + 1}. ${node.target[0]}\n`;
		});

		// Add learn more URL
		text += `\nLearn more: ${violation.helpUrl}`;

		try {
			await navigator.clipboard.writeText(text);
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		} catch (error) {
			console.error('[A11y Lens] Failed to copy to clipboard:', error);
		}
	};

	return (
		<div ref={cardRef} class="rounded-lg border border-border bg-surface transition-shadow hover:shadow-sm">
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
			<div class="grid transition-all duration-200 ease-in-out" style={{ gridTemplateRows: isExpanded ? "1fr" : "0fr" }}>
				<div class="overflow-hidden">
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
							{violation.nodes.map((node, idx) => {
								const selector = node.target[0] as string;
								const isHovered = selector === hoveredSelector;
								return (
									<li key={idx}>
										<span
											ref={(el) => {
												if (el) {
													elementRefs.current.set(selector, el);
												}
											}}
											onMouseEnter={() => onHighlight(selector)}
											onMouseLeave={onClearHighlight}
											class={`group flex min-w-0 items-center gap-1.5 overflow-hidden text-sm ${
												isHovered ? 'text-primary-700' : 'text-primary-600'
											}`}
										>
											<svg
												class={`h-4 w-4 flex-shrink-0 transition-opacity ${
													isHovered ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
												}`}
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
												{selector}
											</code>
										</span>
									</li>
								);
							})}
						</ul>
					</div>

					{/* Actions */}
					<div class="mt-3 flex items-center justify-between">
						<a
							href={violation.helpUrl}
							target="_blank"
							rel="noopener noreferrer"
							class="inline-flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700 hover:underline"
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

						<button
							type="button"
							onClick={handleCopy}
							class="inline-flex cursor-pointer items-center gap-1 text-sm text-text-secondary hover:text-text"
							aria-label="Copy issue details"
						>
							{copied ? (
								<>
									<svg
										class="h-4 w-4"
										viewBox="0 0 20 20"
										fill="currentColor"
										aria-hidden="true"
									>
										<path
											fill-rule="evenodd"
											d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
											clip-rule="evenodd"
										/>
									</svg>
									Copied!
								</>
							) : (
								<>
									<svg
										class="h-4 w-4"
										viewBox="0 0 20 20"
										fill="currentColor"
										aria-hidden="true"
									>
										<path d="M7 3.5A1.5 1.5 0 018.5 2h3.879a1.5 1.5 0 011.06.44l3.122 3.12A1.5 1.5 0 0117 6.622V12.5a1.5 1.5 0 01-1.5 1.5h-1v-3.379a3 3 0 00-.879-2.121L10.5 5.379A3 3 0 008.379 4.5H7v-1z" />
										<path d="M4.5 6A1.5 1.5 0 003 7.5v9A1.5 1.5 0 004.5 18h7a1.5 1.5 0 001.5-1.5v-5.879a1.5 1.5 0 00-.44-1.06L9.44 6.439A1.5 1.5 0 008.378 6H4.5z" />
									</svg>
									Copy
								</>
							)}
						</button>
					</div>
					</div>
				</div>
			</div>
		</div>
	);
}
