<script lang="ts">
	import Tooltip from './Tooltip.svelte';
	import type { SecurityIssue, YearTotals } from './types';

	interface Props {
		/** The issues I closed, ascending by tracker number. */
		security: SecurityIssue[];
		/** Used for the figure's summary of how many of the tracked positions are closed. */
		totals: YearTotals;
	}

	let { security, totals }: Props = $props();

	/** The tracker ran to SARAL-058: 58 positions on the number line. */
	const POSITIONS = 58;

	/** Strips, dots and labels, in px. */
	const DOT_Y = 8;
	const DOT_R = 3.5;
	const TICK_TOP = 15;
	const TICK_BOTTOM = 23;
	const LABEL_Y = 37;
	const STRIP_HEIGHT = 42;

	let width = $state(0);
	let plot = $state<HTMLDivElement>();

	/** Tracker number of "SARAL-028" -> 28. */
	function issueNumber(id: string): number {
		return Number(id.split('-')[1]);
	}

	/** Numbers that get a printed label under the line. */
	const LABELLED = [1, 10, 20, 30, 40, 50, 58];

	function xOf(position: number): number {
		return 0.5 + ((position - 1) / (POSITIONS - 1)) * Math.max(0, width - 1);
	}

	function labelOf(position: number): string {
		return String(position).padStart(3, '0');
	}

	/** The first label starts at the edge, the last ends on it; the rest are centred. */
	function anchorOf(position: number): 'start' | 'middle' | 'end' {
		if (position === 1) return 'start';
		if (position === POSITIONS) return 'end';
		return 'middle';
	}

	// Tooltip ---------------------------------------------------------------

	let tip = $state<{ x: number; y: number; lines: string[] } | null>(null);

	function showTip(event: PointerEvent | FocusEvent, issue: SecurityIssue) {
		if (!plot) return;
		const mark = (event.currentTarget as SVGGraphicsElement).getBoundingClientRect();
		const box = plot.getBoundingClientRect();
		tip = {
			x: mark.left + mark.width / 2 - box.left,
			y: mark.top - box.top,
			lines: [issue.id, issue.title]
		};
	}

	function hideTip() {
		tip = null;
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') hideTip();
	}
</script>

<figure class="security" aria-labelledby="security-heading">
	<div class="plot" bind:this={plot} bind:clientWidth={width} style="min-height: {STRIP_HEIGHT}px">
		{#if width > 0}
			<svg
				class="svg"
				{width}
				height={STRIP_HEIGHT}
				role="group"
				aria-label="The {POSITIONS} positions in the SARAL security tracker, {totals.securityIssuesClosed} of them closed"
			>
				<line class="axis" x1="0" y1={TICK_BOTTOM} x2={width} y2={TICK_BOTTOM} />

				{#each Array.from({ length: POSITIONS }, (_, index) => index + 1) as position (position)}
					<line class="tick" x1={xOf(position)} y1={TICK_TOP} x2={xOf(position)} y2={TICK_BOTTOM} />
				{/each}

				{#each LABELLED as position (position)}
					<text class="label" x={xOf(position)} y={LABEL_Y} text-anchor={anchorOf(position)}
						>{labelOf(position)}</text
					>
				{/each}

				{#each security as issue (issue.id)}
					{@const position = issueNumber(issue.id)}
					<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (a closed issue is a focusable data mark by design) -->
					<circle
						class="dot"
						cx={xOf(position)}
						cy={DOT_Y}
						r={DOT_R}
						tabindex="0"
						role="img"
						aria-label={`${issue.id}: ${issue.title}`}
						onpointerenter={(event) => showTip(event, issue)}
						onpointerleave={hideTip}
						onfocus={(event) => showTip(event, issue)}
						onblur={hideTip}
						onkeydown={onKeydown}
					/>
				{/each}
			</svg>

			{#if tip}
				<Tooltip x={tip.x} y={tip.y} visible>
					{#each tip.lines as line}
						<span class="tip-line">{line}</span>
					{/each}
				</Tooltip>
			{/if}
		{/if}
	</div>

	<div class="grid">
		{#each security as issue (issue.id)}
			<div class="entry">
				<span class="id">{issue.id}</span>
				<span class="entry-title">{issue.title}</span>
			</div>
		{/each}
	</div>

	<figcaption class="sr-only">
		The {totals.securityIssuesClosed} issues I closed, marked in vermilion on a number line of the
		{POSITIONS} positions in the SARAL security tracker. Gaps are issues I did not close.
	</figcaption>
</figure>

<style>
	.security {
		margin: 0;
	}

	.plot {
		position: relative;
	}

	.svg {
		display: block;
		overflow: visible;
	}

	.axis {
		stroke: var(--rule);
		stroke-width: 1;
	}

	.tick {
		stroke: var(--rule-strong);
		stroke-width: 1;
	}

	.label {
		fill: var(--ink-3);
		font-family: var(--font-mono);
		font-size: 12px;
		font-weight: 400;
		font-variant-numeric: tabular-nums;
		letter-spacing: 0;
	}

	.dot {
		fill: var(--accent);
	}

	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		margin-top: 32px;
	}

	.entry {
		min-width: 0;
		padding: 12px 0;
		border-top: 1px solid var(--rule);
	}

	.id {
		display: block;
		font-family: var(--font-mono);
		font-size: 13px;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		letter-spacing: 0;
		line-height: 1.4;
		color: var(--accent-ink);
	}

	.entry-title {
		display: block;
		margin-top: 2px;
		font-family: var(--font-sans);
		font-size: 14px;
		line-height: 1.45;
		color: var(--ink-2);
	}

	.tip-line {
		display: block;
	}

	@media (min-width: 640px) {
		.grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: 24px;
		}
	}

	@media (min-width: 1024px) {
		.grid {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
</style>
