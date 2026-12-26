<script lang="ts">
	import { PERIOD_MONTHS_LABEL } from '$lib/components/yir/period';
	import Tip from './Tip.svelte';
	import type { MonthCount } from '$lib/components/yir/types';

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

	interface Month extends MonthCount {
		short: string;
		initial: string;
		long: string;
	}

	let months = $derived(
		monthly.map((entry): Month => {
			const [year, month] = entry.month.split('-').map(Number);
			return {
				...entry,
				short: MONTHS[month - 1],
				initial: MONTHS[month - 1].charAt(0),
				long: `${MONTHS_FULL[month - 1]} ${year}`
			};
		})
	);

	let maxCommits = $derived(months.reduce((max, month) => Math.max(max, month.commits), 0) || 1);

	/** Thousands with commas, en-US grouping: 30,993. */
	function number(value: number): string {
		return value.toLocaleString('en-US');
	}

	/** Tight second-line labels: 30,993 -> "31k". */
	function thousands(value: number): string {
		return `${Math.round(value / 1000)}k`;
	}

	function commitLabel(commits: number): string {
		return commits === 1 ? '1 commit' : `${commits} commits`;
	}

	function heightOf(month: Month): number {
		return (month.commits / maxCommits) * 100;
	}

	// Tooltip ---------------------------------------------------------------

	let plot = $state<HTMLDivElement>();
	let tip = $state<{ x: number; y: number; month: Month } | null>(null);

	function showTip(event: PointerEvent | FocusEvent, month: Month) {
		if (!plot) return;
		const slot = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const frame = plot.getBoundingClientRect();
		tip = {
			x: slot.left + slot.width / 2 - frame.left,
			y: slot.top - frame.top + slot.height * (1 - heightOf(month) / 100),
			month
		};
	}

	function hideTip() {
		tip = null;
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') hideTip();
	}
</script>

<figure class="chart" style="--months: {months.length}">
	<span class="row-label top sw-meta">Commits</span>

	<div class="plot" bind:this={plot}>
		<div class="bars" role="group" aria-label="Commits per month, {PERIOD_MONTHS_LABEL}">
			{#each months as month (month.month)}
				<button
					class="slot"
					type="button"
					aria-label={`${month.long} · ${commitLabel(month.commits)} · ${number(
						month.linesAdded
					)} lines`}
					onpointerenter={(event) => showTip(event, month)}
					onpointerleave={hideTip}
					onfocus={(event) => showTip(event, month)}
					onblur={hideTip}
					onkeydown={onKeydown}
				>
					<span
						class="count"
						class:nov={month.month === '2026-11'}
						style="bottom: calc({heightOf(month)}% + 4px)">{month.commits}</span
					>
					<span
						class="bar"
						class:feb={month.month === '2026-02'}
						class:nov={month.month === '2026-11'}
						style="height: {heightOf(month)}%"
					></span>
				</button>
			{/each}
		</div>

		{#if tip}
			<Tip x={tip.x} y={tip.y} visible>
				{tip.month.long} · {commitLabel(tip.month.commits)} ·
				{number(tip.month.linesAdded)} lines
			</Tip>
		{/if}
	</div>

	<span class="row-label spacer"></span>

	<div class="axis months" aria-hidden="true">
		{#each months as month (month.month)}
			<span class="short">{month.short}</span>
			<span class="initial">{month.initial}</span>
		{/each}
	</div>

	<span class="row-label lines sw-meta">Lines written</span>

	<div class="axis values" aria-hidden="true">
		{#each months as month (month.month)}
			<span>{thousands(month.linesAdded)}</span>
		{/each}
	</div>

	<div class="sr-only">
		<table>
			<caption>Commits and lines written per month, {PERIOD_MONTHS_LABEL}</caption>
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
</figure>

<style>
	.chart {
		display: grid;
		grid-template-columns: 96px minmax(0, 1fr);
		grid-template-rows: auto auto auto;
		margin: 0;
	}

	.row-label {
		grid-column: 1;
		font-size: 12px;
		font-weight: 500;
		color: var(--ink-3);
		line-height: 1.3;
	}

	.row-label.top {
		grid-row: 1;
		align-self: start;
	}

	.row-label.spacer {
		grid-row: 2;
	}

	.row-label.lines {
		grid-row: 3;
		align-self: start;
		padding-top: 3px;
	}

	.plot {
		grid-column: 2;
		grid-row: 1;
		position: relative;
		height: 240px;
		padding-top: 22px;
		box-sizing: border-box;
		border-bottom: 2px solid var(--rule-strong);
	}

	.bars {
		display: grid;
		grid-template-columns: repeat(var(--months), minmax(0, 1fr));
		height: 100%;
	}

	.slot {
		position: relative;
		height: 100%;
		appearance: none;
		margin: 0;
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		color: inherit;
		cursor: default;
		transition: background 120ms var(--ease);
	}

	.slot:hover,
	.slot:focus-visible {
		background: var(--bg-2);
	}

	.bar {
		position: absolute;
		bottom: 0;
		left: 18%;
		width: 64%;
		background: var(--n3);
	}

	.bar.feb {
		background: var(--n1);
	}

	.bar.nov {
		background: var(--signal);
	}

	.count {
		position: absolute;
		left: 0;
		right: 0;
		text-align: center;
		font-size: 13px;
		font-weight: 600;
		line-height: 1.2;
	}

	.count.nov {
		color: var(--signal-ink);
	}

	.axis {
		grid-column: 2;
		display: grid;
		grid-template-columns: repeat(var(--months), minmax(0, 1fr));
		text-align: center;
	}

	.axis.months {
		grid-row: 2;
		padding-top: 8px;
		font-size: 13px;
		font-weight: 500;
		line-height: 1.3;
	}

	/* Single letters are the narrow fallback, one per month slot. */
	.axis.months .initial {
		display: none;
	}

	.axis.values {
		grid-row: 3;
		font-size: 12px;
		font-weight: 500;
		line-height: 1.3;
		color: var(--ink-3);
	}

	@media (prefers-reduced-motion: reduce) {
		.slot {
			transition: none;
		}
	}

	@media (max-width: 639px) {
		.axis.months,
		.axis.values {
			font-size: 11px;
		}

		.count {
			font-size: 12px;
		}

		.axis.months .short {
			display: none;
		}

		.axis.months .initial {
			display: inline;
		}
	}

	/* The second line is the first to go: the tooltip and the table keep the numbers. */
	@media (max-width: 479px) {
		.row-label.lines,
		.axis.values {
			display: none;
		}
	}
</style>
