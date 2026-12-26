<script lang="ts">
	import { onMount } from 'svelte';
	import {
		DAY_MS,
		FIRST_MONTH,
		FIRST_YEAR,
		PERIOD_DAYS,
		PERIOD_DAYS_LABEL,
		PERIOD_MONTHS,
		PERIOD_MONTHS_LABEL,
		PERIOD_START,
		PERIOD_WEEKS
	} from '$lib/components/yir/period';
	import Tip from './Tip.svelte';
	import type { DayCount } from '$lib/components/yir/types';

	interface Props {
		/** One entry per day, ascending, across the period in `period.ts`. */
		daily: DayCount[];
		/** The busiest days; the top three are numbered below the grid. */
		busiest: DayCount[];
	}

	let { daily, busiest }: Props = $props();

	const START = PERIOD_START;
	/** The number of days in the period, inclusive. */
	const TOTAL_DAYS = PERIOD_DAYS;
	/** Monday-start weeks spanned by the period. */
	const WEEKS = PERIOD_WEEKS;

	/** Left gutter for the weekday letters, horizontal layout. */
	const GUTTER_X = 28;
	/** Top gutter for the month letters. */
	const HEADER_Y = 20;
	/** Air between squares, both axes. */
	const GAP = 2;

	const ROW_LABELS = [
		{ row: 0, label: 'M' },
		{ row: 2, label: 'W' },
		{ row: 4, label: 'F' }
	];
	const WEEKDAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
	const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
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

	/** The three numbered days, captioned below the grid. */
	const CAPTIONS: Record<string, string> = {
		'2026-11-07': 'AI-PMU Command Centre, built end to end',
		'2026-11-17': 'Daily quota system for SARAL',
		'2026-02-10': 'SARAL Analytics dashboard overhaul'
	};

	/** Five steps, from no commits to the signal cobalt. */
	const FILLS = ['var(--n5)', 'var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--signal)'];

	function utcOf(date: string): number {
		const [year, month, day] = date.split('-').map(Number);
		return Date.UTC(year, month - 1, day);
	}

	/** Days since the start of the period. */
	function indexOf(date: string): number {
		return Math.round((utcOf(date) - START) / DAY_MS);
	}

	function partsOf(date: string): { day: number; month: number; year: number } {
		const [year, month, day] = date.split('-').map(Number);
		return { day, month, year };
	}

	/** "7 Nov" */
	function formatDayMonth(date: string): string {
		const { day, month } = partsOf(date);
		return `${day} ${MONTHS[month - 1]}`;
	}

	/** "Fri 7 Nov 2026" */
	function formatLong(date: string): string {
		const { day, month, year } = partsOf(date);
		const weekday = (new Date(utcOf(date)).getUTCDay() + 6) % 7;
		return `${WEEKDAYS[weekday]} ${day} ${MONTHS[month - 1]} ${year}`;
	}

	function commitLabel(commits: number): string {
		return commits === 1 ? '1 commit' : `${commits} commits`;
	}

	function levelOf(commits: number): number {
		if (commits <= 0) return 0;
		if (commits <= 2) return 1;
		if (commits <= 5) return 2;
		if (commits <= 11) return 3;
		return 4;
	}

	interface Point extends DayCount {
		week: number;
		weekday: number;
	}

	let points = $derived.by(() => {
		const out: Point[] = [];
		for (const day of daily) {
			const index = indexOf(day.date);
			if (index < 0 || index >= TOTAL_DAYS) continue;
			out.push({ ...day, week: Math.floor(index / 7), weekday: index % 7 });
		}
		return out;
	});

	let numbered = $derived([...busiest].sort((a, b) => b.commits - a.commits).slice(0, 3));

	let ranks = $derived(
		new Map(numbered.map((day, index): [string, number] => [day.date, index + 1]))
	);

	/** The first week containing the 1st of each month, as a single letter. */
	let monthLabels = $derived.by(() => {
		const labels: { week: number; letter: string; year: number | null }[] = [];
		let year = FIRST_YEAR;
		let month = FIRST_MONTH + 1;
		for (let step = 0; step < PERIOD_MONTHS; step += 1) {
			const index = Math.round((Date.UTC(year, month - 1, 1) - START) / DAY_MS);
			if (index >= 0 && index < TOTAL_DAYS) {
				labels.push({
					week: Math.floor(index / 7),
					letter: MONTHS[month - 1].charAt(0),
					year: month === 1 ? year : null
				});
			}
			month += 1;
			if (month > 12) {
				month = 1;
				year += 1;
			}
		}
		return labels;
	});

	/** Monthly totals derived from the daily series, for the fallback table. */
	let monthlyTotals = $derived.by(() => {
		const rows: { month: string; label: string; commits: number }[] = [];
		for (const day of daily) {
			const month = day.date.slice(0, 7);
			const [year, monthNumber] = month.split('-').map(Number);
			const last = rows[rows.length - 1];
			if (last && last.month === month) {
				last.commits += day.commits;
			} else {
				rows.push({
					month,
					label: `${MONTHS_FULL[monthNumber - 1]} ${year}`,
					commits: day.commits
				});
			}
		}
		return rows;
	});

	// Layout ----------------------------------------------------------------

	let width = $state(0);
	let wrapper = $state<HTMLDivElement>();

	/** One column per week and 7 days side by side, or 7 columns and one row per week on a phone. */
	let horizontal = $derived(width >= 560);

	let cell = $derived(
		width > 0
			? horizontal
				? Math.max(0, Math.floor((width - GUTTER_X - (WEEKS - 1) * GAP) / WEEKS))
				: Math.min(20, Math.max(0, Math.floor((width - GUTTER_X - 6 * GAP) / 7)))
			: 0
	);

	let svgWidth = $derived(
		GUTTER_X + (horizontal ? WEEKS : 7) * cell + (horizontal ? WEEKS : 7) * GAP - GAP
	);
	let svgHeight = $derived(
		HEADER_Y + (horizontal ? 7 : WEEKS) * cell + (horizontal ? 7 : WEEKS) * GAP - GAP
	);
	let minHeight = $derived(width > 0 ? svgHeight : HEADER_Y + 7 * 16 + 6 * GAP);

	/** Rect x, column-major when narrow. */
	function xOf(point: Point): number {
		return GUTTER_X + (horizontal ? point.week : point.weekday) * (cell + GAP);
	}

	/** Rect y, row-major when wide. */
	function yOf(point: Point): number {
		return HEADER_Y + (horizontal ? point.weekday : point.week) * (cell + GAP);
	}

	// Reveal ----------------------------------------------------------------

	/** Static until the calendar is known to be below the fold. */
	let phase = $state<'static' | 'primed' | 'revealed'>('static');

	onMount(() => {
		if (!wrapper) return;
		// No observer or a reduced-motion preference: the figure is simply there.
		if (typeof IntersectionObserver === 'undefined') return;
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		// On screen at mount: the hero is already in view, so never ink it in behind the reader.
		if (wrapper.getBoundingClientRect().top < window.innerHeight) return;

		phase = 'primed';
		let observer: IntersectionObserver | undefined;
		const frame = requestAnimationFrame(() => {
			if (!wrapper) return;
			observer = new IntersectionObserver(
				(entries) => {
					if (entries.some((entry) => entry.isIntersecting)) {
						phase = 'revealed';
						observer?.disconnect();
						observer = undefined;
					}
				},
				{ threshold: 0.2 }
			);
			observer.observe(wrapper);
		});

		return () => {
			cancelAnimationFrame(frame);
			observer?.disconnect();
		};
	});

	// Tooltip ---------------------------------------------------------------

	let tip = $state<{ x: number; y: number; date: string; commits: number } | null>(null);

	function showTip(event: PointerEvent | FocusEvent, day: DayCount) {
		if (!wrapper) return;
		const mark = (event.currentTarget as SVGGraphicsElement).getBoundingClientRect();
		const frame = wrapper.getBoundingClientRect();
		tip = {
			x: mark.left + mark.width / 2 - frame.left,
			y: mark.top - frame.top,
			date: day.date,
			commits: day.commits
		};
	}

	function hideTip() {
		tip = null;
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') hideTip();
	}
</script>

<figure class="calendar">
	<div class="plot" bind:this={wrapper} bind:clientWidth={width} style="min-height: {minHeight}px">
		{#if width > 0}
			<svg
				class="svg"
				class:vertical={!horizontal}
				width={svgWidth}
				height={svgHeight}
				role="group"
				aria-label="Commits per day, {PERIOD_DAYS_LABEL}"
			>
				{#if horizontal}
					{#each monthLabels as month (month.week)}
						<text
							class="label"
							x={GUTTER_X + month.week * (cell + GAP)}
							y={HEADER_Y - 6}
							text-anchor="start">{month.letter}</text
						>
						{#if month.year}
							<text
								class="label"
								x={GUTTER_X + month.week * (cell + GAP) + 8}
								y={HEADER_Y - 6}
								text-anchor="start">{month.year}</text
							>
						{/if}
					{/each}
					{#each ROW_LABELS as label (label.row)}
						<text
							class="label"
							x="0"
							y={HEADER_Y + label.row * (cell + GAP) + cell / 2 + 4}
							text-anchor="start">{label.label}</text
						>
					{/each}
				{:else}
					{#each WEEKDAY_LETTERS as letter, index (index)}
						<text
							class="label"
							x={GUTTER_X + index * (cell + GAP) + cell / 2}
							y={HEADER_Y - 6}
							text-anchor="middle">{letter}</text
						>
					{/each}
					{#each monthLabels as month (month.week)}
						<text
							class="label"
							x={GUTTER_X - 6}
							y={HEADER_Y + month.week * (cell + GAP) + cell / 2 + 4}
							text-anchor="end">{month.letter}</text
						>
					{/each}
				{/if}

				{#each points as point (point.date)}
					{@const x = xOf(point)}
					{@const y = yOf(point)}
					{@const rank = ranks.get(point.date)}
					<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (a day with commits is a focusable data mark by design) -->
					<rect
						class="cell"
						{x}
						{y}
						width={cell}
						height={cell}
						style="fill: {phase === 'primed'
							? FILLS[0]
							: FILLS[levelOf(point.commits)]}; transition-delay: {point.week * 8}ms"
						tabindex={point.commits > 0 ? 0 : -1}
						role={point.commits > 0 ? 'img' : undefined}
						aria-label={point.commits > 0
							? `${formatLong(point.date)}: ${commitLabel(point.commits)}`
							: undefined}
						onpointerenter={(event) => showTip(event, point)}
						onpointerleave={hideTip}
						onfocus={(event) => showTip(event, point)}
						onblur={hideTip}
						onkeydown={onKeydown}
					/>
					{#if rank}
						<rect
							class="ring"
							x={x + 1}
							y={y + 1}
							width={Math.max(0, cell - 2)}
							height={Math.max(0, cell - 2)}
						/>
						<text class="rank" x={x + cell} y={y - 3} text-anchor="end">{rank}</text>
					{/if}
				{/each}
			</svg>

			{#if tip}
				<Tip x={tip.x} y={tip.y} visible>
					<span class="tip-line">{formatLong(tip.date)}</span>
					<span class="tip-line">{tip.commits === 0 ? 'No commits' : commitLabel(tip.commits)}</span
					>
				</Tip>
			{/if}
		{/if}
	</div>

	<ol class="busiest">
		{#each numbered as day, index (day.date)}
			<li class="busiest-item">
				<span class="busiest-rank">{index + 1}</span>
				<span class="busiest-text">
					<span class="busiest-day">{formatDayMonth(day.date)} · {commitLabel(day.commits)}</span>
					<span class="busiest-caption">{CAPTIONS[day.date] ?? ''}</span>
				</span>
			</li>
		{/each}
	</ol>

	<div class="legend sw-meta">
		<span>Less</span>
		{#each FILLS as fill, index (index)}
			<span class="chip" style="background: {fill}"></span>
		{/each}
		<span>More</span>
	</div>

	<div class="sr-only">
		<table>
			<caption>Commits per month, {PERIOD_MONTHS_LABEL}</caption>
			<thead>
				<tr>
					<th scope="col">Month</th>
					<th scope="col">Commits</th>
				</tr>
			</thead>
			<tbody>
				{#each monthlyTotals as row (row.month)}
					<tr>
						<th scope="row">{row.label}</th>
						<td>{row.commits}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</figure>

<style>
	.calendar {
		margin: 0;
	}

	.plot {
		position: relative;
	}

	.svg {
		display: block;
		overflow: visible;
	}

	/* Narrow layout: the capped squares sit as a centred block in the column. */
	.svg.vertical {
		margin-inline: auto;
	}

	.label {
		fill: var(--ink-3);
		font-size: 12px;
		font-weight: 500;
	}

	.cell {
		transition: fill 200ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.ring {
		fill: none;
		stroke: var(--ink);
		stroke-width: 2;
	}

	.rank {
		fill: var(--ink);
		font-size: 11px;
		font-weight: 600;
	}

	@media (prefers-reduced-motion: reduce) {
		.cell {
			transition: none;
		}
	}

	.busiest {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 24px;
		margin: 16px 0 0;
		padding: 0;
		list-style: none;
	}

	.busiest-item {
		display: flex;
		gap: 8px;
		align-items: flex-start;
	}

	.busiest-rank {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 18px;
		height: 18px;
		border-radius: 2px;
		background: var(--ink);
		color: var(--bg);
		font-size: 11px;
		font-weight: 600;
		line-height: 1;
		margin-top: 2px;
	}

	.busiest-text {
		display: block;
	}

	.busiest-day {
		display: block;
		font-size: 15px;
		font-weight: 500;
	}

	.busiest-caption {
		display: block;
		font-size: 13px;
		color: var(--ink-2);
	}

	.legend {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 4px;
		margin-top: 16px;
	}

	.chip {
		display: inline-block;
		width: 10px;
		height: 10px;
	}

	.tip-line {
		display: block;
	}

	@media (max-width: 639px) {
		.busiest {
			grid-template-columns: minmax(0, 1fr);
			gap: 12px;
		}
	}
</style>
