import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@/test/utils/testUtils';
import { userEvent } from '@testing-library/user-event';
import type { Severity } from '@/lib/types';
import { SeverityFilter } from '../SeverityFilter';

describe('SeverityFilter', () => {
	const allSeverities = new Set<Severity>(['critical', 'serious', 'moderate', 'minor']);
	const defaultCounts: Record<Severity, number> = {
		critical: 2,
		serious: 3,
		moderate: 1,
		minor: 0,
	};

	it('should render chips for severities with violations', () => {
		render(
			<SeverityFilter
				enabledSeverities={allSeverities}
				onToggle={vi.fn()}
				violationCounts={defaultCounts}
			/>
		);

		expect(screen.getByRole('button', { name: /critical/i })).toBeInTheDocument();
		expect(screen.getByRole('button', { name: /serious/i })).toBeInTheDocument();
		expect(screen.getByRole('button', { name: /moderate/i })).toBeInTheDocument();
	});

	it('should not render chips for severities with zero violations', () => {
		render(
			<SeverityFilter
				enabledSeverities={allSeverities}
				onToggle={vi.fn()}
				violationCounts={defaultCounts}
			/>
		);

		// Minor has 0 violations
		expect(screen.queryByRole('button', { name: /minor/i })).not.toBeInTheDocument();
	});

	it('should return null when no severities have violations', () => {
		const { container } = render(
			<SeverityFilter
				enabledSeverities={allSeverities}
				onToggle={vi.fn()}
				violationCounts={{ critical: 0, serious: 0, moderate: 0, minor: 0 }}
			/>
		);

		expect(container.firstChild).toBeNull();
	});

	it('should show correct violation counts on each chip', () => {
		render(
			<SeverityFilter
				enabledSeverities={allSeverities}
				onToggle={vi.fn()}
				violationCounts={defaultCounts}
			/>
		);

		expect(screen.getByLabelText('2 issues')).toBeInTheDocument();
		expect(screen.getByLabelText('3 issues')).toBeInTheDocument();
		expect(screen.getByLabelText('1 issue')).toBeInTheDocument();
	});

	it('should have aria-pressed="true" for enabled severities', () => {
		render(
			<SeverityFilter
				enabledSeverities={allSeverities}
				onToggle={vi.fn()}
				violationCounts={defaultCounts}
			/>
		);

		const criticalButton = screen.getByRole('button', { name: /critical/i });
		expect(criticalButton).toHaveAttribute('aria-pressed', 'true');
	});

	it('should have aria-pressed="false" for disabled severities', () => {
		const partialSeverities = new Set<Severity>(['serious', 'moderate']);

		render(
			<SeverityFilter
				enabledSeverities={partialSeverities}
				onToggle={vi.fn()}
				violationCounts={defaultCounts}
			/>
		);

		const criticalButton = screen.getByRole('button', { name: /critical/i });
		expect(criticalButton).toHaveAttribute('aria-pressed', 'false');
	});

	it('should call onToggle with severity when chip is clicked', async () => {
		const user = userEvent.setup();
		const handleToggle = vi.fn();

		render(
			<SeverityFilter
				enabledSeverities={allSeverities}
				onToggle={handleToggle}
				violationCounts={defaultCounts}
			/>
		);

		const criticalButton = screen.getByRole('button', { name: /critical/i });
		await user.click(criticalButton);

		expect(handleToggle).toHaveBeenCalledWith('critical');
	});

	it('should have group role on container', () => {
		render(
			<SeverityFilter
				enabledSeverities={allSeverities}
				onToggle={vi.fn()}
				violationCounts={defaultCounts}
			/>
		);

		expect(screen.getByRole('group', { name: /severity filters/i })).toBeInTheDocument();
	});

	it('should have sr-only text describing toggle state', () => {
		const partialSeverities = new Set<Severity>(['critical']);

		render(
			<SeverityFilter
				enabledSeverities={partialSeverities}
				onToggle={vi.fn()}
				violationCounts={defaultCounts}
			/>
		);

		// Critical is enabled, should show "Showing"
		expect(screen.getByText('Showing')).toBeInTheDocument();
		// Serious is disabled, should show "Hiding"
		expect(screen.getAllByText('Hiding')).toHaveLength(2); // serious and moderate
	});

	it('should apply enabled styles when severity is enabled', () => {
		render(
			<SeverityFilter
				enabledSeverities={allSeverities}
				onToggle={vi.fn()}
				violationCounts={defaultCounts}
			/>
		);

		const criticalButton = screen.getByRole('button', { name: /critical/i });
		expect(criticalButton.className).toContain('bg-critical');
		expect(criticalButton.className).toContain('text-white');
	});

	it('should apply disabled styles when severity is disabled', () => {
		const partialSeverities = new Set<Severity>(['serious']);

		render(
			<SeverityFilter
				enabledSeverities={partialSeverities}
				onToggle={vi.fn()}
				violationCounts={defaultCounts}
			/>
		);

		const criticalButton = screen.getByRole('button', { name: /critical/i });
		expect(criticalButton.className).toContain('bg-white');
		expect(criticalButton.className).toContain('opacity-60');
	});
});
