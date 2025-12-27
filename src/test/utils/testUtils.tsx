import { render as preactRender, type RenderResult } from '@testing-library/preact';

/**
 * Custom render function for Preact components
 * Can be extended in the future to include providers if needed
 */
export function render(ui: JSX.Element): RenderResult {
	return preactRender(ui);
}

// Re-export everything from testing library
export * from '@testing-library/preact';
export { default as userEvent } from '@testing-library/user-event';
