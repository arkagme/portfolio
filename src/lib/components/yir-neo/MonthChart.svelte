<script lang="ts">
	import { PERIOD_MONTHS_LABEL } from '$lib/components/yir/period';
	import NeoTip from './NeoTip.svelte';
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

	/** Tight axis labels: 30,993 -> "31k". */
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
	<span class="row-label top">Commits</span>

	<div class="plot" bind:this={plot}>
		<div class="bars" role="group" aria-label="Commits per month, {PERIOD_MONTHS_LABEL}">
			{#each months as month (month.month)}
				<button
					class="slot"
					type="button"
					aria-label={`${month.long}: ${commitLabel(month.commits)}, ${number(
						month.linesAdded
					)} lines written`}
					onpointerenter={(event) => showTip(event, month)}
					onpointerleave={hideTip}
					onfocus={(event) => showTip(event, month)}
					onblur={hideTip}
					onkeydown={onKeydown}
				>
					<span class="count" style="bottom: calc({heightOf(month)}% + 6px)">{month.commits}</span>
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
			<NeoTip x={tip.x} y={tip.y} visible>
				<span class="tip-line">{tip.month.long}</span>
				<span class="tip-line">{commitLabel(tip.month.commits)}</span>
				<span class="tip-line">{number(tip.month.linesAdded)} lines written</span>
			</NeoTip>
		{/if}
	</div>

	<span class="row-label spacer"></span>

	<div class="axis months" aria-hidden="true">
		{#each months as month (month.month)}
			<span class="short">{month.short}</span>
			<span class="initial">{month.initial}</span>
		{/each}
	</div>

	<span class="row-label lines">Lines written</span>

	<div class="axis lines values" aria-hidden="true">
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
		grid-template-columns: 110px minmax(0, 1fr);
		margin: 0;
	}

	.row-label {
		grid-column: 1;
		align-self: start;
		font-size: 13px;
		font-weight: 600;
		line-height: 1.3;
	}

	.row-label.top {
		grid-row: 1;
	}

	.row-label.spacer {
		grid-row: 2;
	}

	.row-label.lines {
		grid-row: 3;
		padding-top: 3px;
	}

	.plot {
		grid-column: 2;
		grid-row: 1;
		position: relative;
		height: 260px;
		padding-top: 28px;
		box-sizing: border-box;
		border-bottom: 2px solid var(--ink);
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
		color: inherit;
		font: inherit;
		cursor: default;
	}

	.bar {
		position: absolute;
		bottom: 0;
		left: 20%;
		width: 60%;
		background: var(--panel);
		border: 2px solid var(--ink);
		box-sizing: border-box;
	}

	.bar.feb {
		background: var(--c-blue);
	}

	.bar.nov {
		background: var(--main);
	}

	.count {
		position: absolute;
		left: 0;
		right: 0;
		text-align: center;
		font-size: 15px;
		font-weight: 800;
		line-height: 1.1;
	}

	.axis {
		grid-column: 2;
		display: grid;
		grid-template-columns: repeat(var(--months), minmax(0, 1fr));
		text-align: center;
	}

	.axis.months {
		grid-row: 2;
		padding-top: 10px;
		font-size: 13px;
		font-weight: 600;
		line-height: 1.3;
	}

	/* Single letters are the narrow fallback, one per month slot. */
	.axis.months .initial {
		display: none;
	}

	.axis.lines {
		grid-row: 3;
		font-size: 13px;
		font-weight: 600;
		line-height: 1.3;
		color: var(--ink-2);
	}

	.tip-line {
		display: block;
	}

	@media (max-width: 639px) {
		.chart {
			grid-template-columns: 64px minmax(0, 1fr);
		}

		.row-label {
			font-size: 11px;
		}

		.axis.months,
		.axis.lines {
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
</style>
