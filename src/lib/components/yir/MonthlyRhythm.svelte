<script lang="ts">
	import { PERIOD_MONTHS_LABEL } from './period';
	import Tooltip from './Tooltip.svelte';
	import type { MonthCount } from './types';

	interface Props {
		/** One entry per month of the period, from `period.ts`. */
		monthly: MonthCount[];
	}

	let { monthly }: Props = $props();

	const MONTHS = [
		'Jan',
		'Feb',
		'Mar',
		'Apr',
		'May',
		'Jun',
		'Jul',
		'Aug',
		'Sep',
		'Oct',
		'Nov',
		'Dec'
	];
	const MONTHS_FULL = [
		'January',
		'February',
		'March',
		'April',
		'May',
		'June',
		'July',
		'August',
		'September',
		'October',
		'November',
		'December'
	];

	/** Room for the commit labels above the tallest bar. */
	const TOP = 24;
	/** Upper panel: commits, upward from the band. */
	const UPPER = 200;
	/** The 20px band that carries the month labels, between the two rules. */
	const BAND = 20;
	/** Lower panel: hand-written lines, downward from the band. */
	const LOWER = 96;
	/** Room for the "31k" labels under the lowest bar. */
	const BOTTOM = 24;

	/** The upper bars end on the baseline, the top edge of the label band. */
	const UPPER_BASE = TOP + UPPER;
	const BASELINE = UPPER_BASE;
	/** The lower bars start on this second rule, the bottom edge of the band. */
	const LOWER_BASE = UPPER_BASE + BAND;
	/** Labels sit in the clear 20px band between the two rules, never on them. */
	const LABEL_MID = UPPER_BASE + BAND / 2;
	const TOTAL = TOP + UPPER + BAND + LOWER + BOTTOM;

	interface Month extends MonthCount {
		short: string;
		long: string;
	}

	let months = $derived(
		monthly.map((entry): Month => {
			const [year, month] = entry.month.split('-').map(Number);
			return {
				...entry,
				short: MONTHS[month - 1],
				long: `${MONTHS_FULL[month - 1]} ${year}`
			};
		})
	);

	let maxCommits = $derived(months.reduce((max, month) => Math.max(max, month.commits), 0) || 1);
	let maxLines = $derived(months.reduce((max, month) => Math.max(max, month.linesAdded), 0) || 1);

	let width = $state(0);
	let plot = $state<HTMLDivElement>();

	let slot = $derived(width > 0 ? width / Math.max(1, months.length) : 0);
	let barWidth = $derived(slot * 0.56);

	/** Thousands with commas, en-US grouping: 30,993. */
	function number(value: number): string {
		return value.toLocaleString('en-US');
	}

	/** Tight chart labels: 30,993 -> "31k". */
	function thousands(value: number): string {
		return `${Math.round(value / 1000)}k`;
	}

	function commitLabel(commits: number): string {
		return commits === 1 ? '1 commit' : `${commits} commits`;
	}

	function upperFillOf(month: Month): string {
		if (month.month === '2026-11') return 'var(--accent)';
		if (month.month === '2026-02') return 'var(--chart-1)';
		return 'var(--chart-3)';
	}

	function lowerFillOf(month: Month): string {
		if (month.month === '2026-11') return 'var(--accent-soft)';
		return 'var(--chart-4)';
	}

	function xOf(index: number): number {
		return slot * index + (slot - barWidth) / 2;
	}

	function centreOf(index: number): number {
		return slot * index + slot / 2;
	}

	function upperHeight(month: Month): number {
		return (month.commits / maxCommits) * UPPER;
	}

	function lowerHeight(month: Month): number {
		return (month.linesAdded / maxLines) * LOWER;
	}

	// Tooltip ---------------------------------------------------------------

	let tip = $state<{ x: number; y: number; month: Month } | null>(null);
	let active = $state<string | null>(null);

	function showTip(month: Month, index: number) {
		tip = { x: centreOf(index), y: UPPER_BASE - upperHeight(month), month };
		active = month.month;
	}

	function hideTip() {
		tip = null;
		active = null;
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') hideTip();
	}
</script>

<figure class="rhythm" aria-labelledby="rhythm-heading">
	<div class="plot" bind:this={plot} bind:clientWidth={width} style="min-height: {TOTAL}px">
		{#if width > 0}
			<svg
				class="svg"
				{width}
				height={TOTAL}
				role="group"
				aria-label="Commits and hand-written lines per month, {PERIOD_MONTHS_LABEL}"
			>
				{#each months as month, index (month.month)}
					{#if active === month.month}
						<rect
							class="band"
							x={slot * index}
							y={TOP - 8}
							width={slot}
							height={LOWER_BASE + LOWER + 8 - (TOP - 8)}
						/>
					{/if}
				{/each}

				<line class="baseline" x1="0" y1={BASELINE} x2={width} y2={BASELINE} />
				<line class="band-rule" x1="0" y1={LOWER_BASE} x2={width} y2={LOWER_BASE} />

				{#each months as month, index (month.month)}
					<rect
						x={xOf(index)}
						y={UPPER_BASE - upperHeight(month)}
						width={barWidth}
						height={upperHeight(month)}
						fill={upperFillOf(month)}
					/>
					<text
						class="commit"
						class:accent={month.month === '2026-11'}
						x={centreOf(index)}
						y={UPPER_BASE - upperHeight(month) - 6}
						text-anchor="middle"
					>
						{month.commits}
					</text>

					<rect
						x={xOf(index)}
						y={LOWER_BASE}
						width={barWidth}
						height={lowerHeight(month)}
						fill={lowerFillOf(month)}
					/>
					<text
						class="lines"
						x={centreOf(index)}
						y={LOWER_BASE + lowerHeight(month) + 16}
						text-anchor="middle"
					>
						{thousands(month.linesAdded)}
					</text>
				{/each}

				{#each months as month, index (month.month)}
					<text
						class="month"
						x={centreOf(index)}
						y={LABEL_MID}
						text-anchor="middle"
						dominant-baseline="middle"
					>
						{month.short}
					</text>
				{/each}

				{#each months as month, index (month.month)}
					<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (a month column is a focusable data mark by design) -->
					<rect
						class="hit"
						x={slot * index}
						y={TOP - 8}
						width={slot}
						height={LOWER_BASE + LOWER + 8 - (TOP - 8)}
						tabindex="0"
						role="img"
						aria-label={`${month.long}: ${commitLabel(month.commits)}, ${number(
							month.linesAdded
						)} lines`}
						onpointerenter={() => showTip(month, index)}
						onpointerleave={hideTip}
						onfocus={() => showTip(month, index)}
						onblur={hideTip}
						onkeydown={onKeydown}
					/>
				{/each}
			</svg>

			{#if tip}
				<Tooltip x={tip.x} y={tip.y} visible>
					<span class="tip-line">{tip.month.long}</span>
					<span class="tip-line"
						>{commitLabel(tip.month.commits)} · {number(tip.month.linesAdded)} lines</span
					>
				</Tooltip>
			{/if}
		{/if}
	</div>

	<div class="sr-only">
		<table>
			<caption>Commits and hand-written lines per month, {PERIOD_MONTHS_LABEL}</caption>
			<thead>
				<tr>
					<th scope="col">Month</th>
					<th scope="col">Commits</th>
					<th scope="col">Lines</th>
				</tr>
			</thead>
			<tbody>
				{#each months as month (month.month)}
					<tr>
						<th scope="row">{month.long}</th>
						<td>{month.commits}</td>
						<td>{month.linesAdded}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	<figcaption class="sr-only">
		Commits per month above the line, lines of hand-written source below it. February and November
		are the two peaks.
	</figcaption>
</figure>

<style>
	.rhythm {
		margin: 0;
	}

	.plot {
		position: relative;
	}

	.svg {
		display: block;
		overflow: visible;
	}

	.svg text {
		font-family: var(--font-mono);
		font-size: 12px;
		font-weight: 400;
		font-variant-numeric: tabular-nums;
		letter-spacing: 0;
	}

	.baseline {
		stroke: var(--rule-strong);
		stroke-width: 1;
	}

	.band-rule {
		stroke: var(--rule);
		stroke-width: 1;
	}

	.band {
		fill: var(--paper-raised);
	}

	.month {
		fill: var(--ink-3);
	}

	.commit {
		fill: var(--ink-2);
	}

	.commit.accent {
		fill: var(--accent-ink);
		font-weight: 500;
	}

	.lines {
		fill: var(--ink-3);
	}

	.hit {
		fill: transparent;
	}

	.hit:focus-visible {
		outline: none;
		stroke: var(--accent);
		stroke-width: 1.5;
	}

	.tip-line {
		display: block;
	}
</style>
