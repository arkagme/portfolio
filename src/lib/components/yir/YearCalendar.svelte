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
	} from './period';
	import Tooltip from './Tooltip.svelte';
	import type { DayCount } from './types';

	interface Props {
		/** One entry per day, ascending. */
		daily: DayCount[];
		/** The busiest days, each marked with the accent fill. */
		busiest: DayCount[];
	}

	let { daily, busiest }: Props = $props();

	const START = PERIOD_START;
	/** The number of days in the period, inclusive. */
	const TOTAL_DAYS = PERIOD_DAYS;
	/** Monday-start weeks spanned by the period. */
	const COLUMNS = PERIOD_WEEKS;

	/** Left gutter and top gutter, horizontal layout. */
	const GUTTER_X = 32;
	const HEADER_Y = 28;
	/** Left gutter and weekday letter row, vertical layout. */
	const GUTTER_X_NARROW = 40;
	const HEADER_Y_NARROW = 20;

	const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
	const ROW_LABELS = [
		{ row: 0, label: 'Mon' },
		{ row: 2, label: 'Wed' },
		{ row: 4, label: 'Fri' }
	];
	const WEEKDAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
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

	/** The three numbered days, captioned below the figure. */
	const CAPTIONS: Record<string, string> = {
		'2026-11-07': 'the AI-PMU Command Centre, built end to end',
		'2026-11-17': 'the daily quota system for SARAL',
		'2026-02-10': 'the SARAL Analytics dashboard overhaul'
	};

	function utcOf(date: string): number {
		const [year, month, day] = date.split('-').map(Number);
		return Date.UTC(year, month - 1, day);
	}

	/** Days since the start of the period. */
	function indexOf(date: string): number {
		return Math.round((utcOf(date) - START) / DAY_MS);
	}

	/** 0 for Monday through 6 for Sunday. */
	function weekdayOf(date: string): number {
		return (new Date(utcOf(date)).getUTCDay() + 6) % 7;
	}

	function partsOf(date: string): { day: number; month: number; year: number } {
		const [year, month, day] = date.split('-').map(Number);
		return { day, month, year };
	}

	/** "7 Nov 2026" */
	function formatShort(date: string): string {
		const { day, month, year } = partsOf(date);
		return `${day} ${MONTHS[month - 1]} ${year}`;
	}

	/** "Fri 7 Nov 2026" */
	function formatLong(date: string): string {
		const { day, month, year } = partsOf(date);
		return `${WEEKDAYS[weekdayOf(date)]} ${day} ${MONTHS[month - 1]} ${year}`;
	}

	function commitLabel(commits: number): string {
		return commits === 1 ? '1 commit' : `${commits} commits`;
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
			out.push({ ...day, week: Math.floor(index / 7), weekday: weekdayOf(day.date) });
		}
		return out;
	});

	let maxCommits = $derived(points.reduce((max, point) => Math.max(max, point.commits), 0) || 1);

	let accentDates = $derived(new Set(busiest.map((day) => day.date)));

	let ranks = $derived(
		new Map(
			[...busiest]
				.sort((a, b) => b.commits - a.commits)
				.slice(0, 3)
				.map((day, index): [string, number] => [day.date, index + 1])
		)
	);

	let numbered = $derived([...busiest].sort((a, b) => b.commits - a.commits).slice(0, 3));

	/** The first column whose week contains the 1st of each month. */
	let monthLabels = $derived.by(() => {
		const labels: { week: number; label: string; short: string }[] = [];
		let year = FIRST_YEAR;
		let month = FIRST_MONTH + 1;
		for (let step = 0; step < PERIOD_MONTHS; step += 1) {
			const index = Math.round((Date.UTC(year, month - 1, 1) - START) / DAY_MS);
			if (index >= 0 && index < TOTAL_DAYS) {
				labels.push({
					week: Math.floor(index / 7),
					label: month === 1 ? `Jan ${year}` : MONTHS[month - 1],
					short: MONTHS[month - 1]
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

	let horizontal = $derived(width >= 640);

	let cell = $derived(
		width > 0
			? horizontal
				? Math.min(22, Math.max(0, Math.floor((width - GUTTER_X) / COLUMNS)))
				: Math.min(22, Math.max(0, Math.floor((width - GUTTER_X_NARROW) / 7)))
			: 0
	);

	let svgWidth = $derived(horizontal ? GUTTER_X + COLUMNS * cell : GUTTER_X_NARROW + 7 * cell);
	let svgHeight = $derived(horizontal ? HEADER_Y + 7 * cell : HEADER_Y_NARROW + COLUMNS * cell);
	let minHeight = $derived(width > 0 ? svgHeight : HEADER_Y + 7 * 20);

	function xOf(column: number): number {
		return (horizontal ? GUTTER_X : GUTTER_X_NARROW) + column * cell + cell / 2;
	}

	function yOf(row: number): number {
		return (horizontal ? HEADER_Y : HEADER_Y_NARROW) + row * cell + cell / 2;
	}

	function radiusOf(commits: number): number {
		if (commits <= 0) return 1.25;
		return 2.25 + (cell * 0.47 - 2.25) * Math.sqrt(commits / maxCommits);
	}

	function fillOf(day: DayCount): string {
		if (day.commits <= 0) return 'var(--chart-4)';
		return accentDates.has(day.date) ? 'var(--accent)' : 'var(--ink)';
	}

	// Reveal ----------------------------------------------------------------

	let isHidden = $state(false);
	let revealed = $state(false);

	let clipPath = $derived(
		isHidden
			? horizontal
				? 'inset(0 100% 0 0)'
				: 'inset(0 0 100% 0)'
			: revealed
				? 'inset(0 0 0 0)'
				: undefined
	);

	onMount(() => {
		if (!wrapper) return;
		// No observer or a reduced-motion preference: the figure is simply there.
		if (typeof IntersectionObserver === 'undefined') return;
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		// Already scrolled past the top of the figure: never ink it in behind the reader.
		if (wrapper.getBoundingClientRect().top < 0) return;

		isHidden = true;
		let observer: IntersectionObserver | undefined;
		const frame = requestAnimationFrame(() => {
			if (!wrapper) return;
			observer = new IntersectionObserver(
				(entries) => {
					if (entries.some((entry) => entry.isIntersecting)) {
						revealed = true;
						isHidden = false;
						observer?.disconnect();
						observer = undefined;
					}
				},
				{ threshold: 0.25 }
			);
			observer.observe(wrapper);
		});

		return () => {
			cancelAnimationFrame(frame);
			observer?.disconnect();
		};
	});

	// Tooltip ---------------------------------------------------------------

	let tip = $state<{
		x: number;
		y: number;
		date: string;
		commits: number;
	} | null>(null);
	let activeDate = $state<string | null>(null);

	function showTip(event: PointerEvent | FocusEvent, day: DayCount) {
		if (!wrapper) return;
		const mark = (event.currentTarget as SVGGraphicsElement).getBoundingClientRect();
		const frame = wrapper.getBoundingClientRect();
		const x = mark.left + mark.width / 2 - frame.left;
		tip = {
			x,
			y: mark.top - frame.top,
			date: day.date,
			commits: day.commits
		};
		activeDate = day.date;
	}

	function hideTip() {
		tip = null;
		activeDate = null;
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') hideTip();
	}
</script>

<figure class="calendar" aria-labelledby="calendar-heading">
	<div class="plot" bind:this={wrapper} bind:clientWidth={width} style="min-height: {minHeight}px">
		{#if width > 0}
			<div class="reveal" style="clip-path: {clipPath ?? 'none'}">
				<svg
					class="svg"
					width={svgWidth}
					height={svgHeight}
					role="group"
					aria-label="Commits per day, {PERIOD_DAYS_LABEL}"
				>
					{#if horizontal}
						{#each monthLabels as month (month.week)}
							<text class="meta" x={GUTTER_X + month.week * cell} y="12" text-anchor="start">
								{month.label}
							</text>
							<line
								class="tick"
								x1={GUTTER_X + month.week * cell}
								y1="15"
								x2={GUTTER_X + month.week * cell}
								y2="19"
							/>
						{/each}
						{#each ROW_LABELS as label (label.row)}
							<text class="meta" x="0" y={yOf(label.row) + 4} text-anchor="start">
								{label.label}
							</text>
						{/each}
					{:else}
						{#each WEEKDAY_LETTERS as letter, column (column)}
							<text class="meta" x={xOf(column)} y="12" text-anchor="middle">{letter}</text>
						{/each}
						{#each monthLabels as month (month.week)}
							<text class="meta" x={GUTTER_X_NARROW - 6} y={yOf(month.week) + 4} text-anchor="end">
								{month.short}
							</text>
						{/each}
					{/if}

					{#each points as point (point.date)}
						{@const cx = horizontal ? xOf(point.week) : xOf(point.weekday)}
						{@const cy = horizontal ? yOf(point.weekday) : yOf(point.week)}
						{@const r = radiusOf(point.commits)}
						{@const rank = ranks.get(point.date)}
						<circle
							class="hit"
							{cx}
							{cy}
							r={cell * 0.44}
							onpointerenter={(event) => showTip(event, point)}
							onpointerleave={hideTip}
						/>
						<!-- svelte-ignore a11y_no_noninteractive_tabindex (a day with commits is a focusable data mark by design) -->
						<circle
							class="dot"
							class:active={activeDate === point.date}
							{cx}
							{cy}
							{r}
							fill={fillOf(point)}
							tabindex={point.commits > 0 ? 0 : -1}
							role={point.commits > 0 ? 'img' : undefined}
							aria-label={point.commits > 0
								? `${formatShort(point.date)}: ${commitLabel(point.commits)}`
								: undefined}
							onfocus={(event) => showTip(event, point)}
							onblur={hideTip}
							onkeydown={onKeydown}
						/>
						{#if rank}
							<text class="rank" x={cx + r * 0.75 + 2} y={cy - r * 0.75 - 1} text-anchor="middle"
								>{rank}</text
							>
						{/if}
					{/each}
				</svg>
			</div>

			{#if tip}
				<Tooltip x={tip.x} y={tip.y} visible>
					<span class="tip-line">{formatLong(tip.date)}</span>
					<span class="tip-line">{tip.commits === 0 ? 'No commits' : commitLabel(tip.commits)}</span
					>
				</Tooltip>
			{/if}
		{/if}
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

	<figcaption class="notes">
		<ol class="rank-list">
			{#each numbered as day, index (day.date)}
				<li class="rank-item">
					<span class="rank-number">{index + 1}</span>
					<span class="rank-text">
						{formatShort(day.date)} · {commitLabel(day.commits)} · {CAPTIONS[day.date] ?? ''}
					</span>
				</li>
			{/each}
		</ol>
	</figcaption>
</figure>

<style>
	.calendar {
		margin: 0;
	}

	.plot {
		position: relative;
	}

	.reveal {
		transition: clip-path 900ms var(--ease);
	}

	@media (prefers-reduced-motion: reduce) {
		.reveal {
			transition: none;
		}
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

	.meta {
		fill: var(--ink-3);
	}

	.tick {
		stroke: var(--rule);
		stroke-width: 1;
	}

	.hit {
		fill: transparent;
	}

	.dot {
		pointer-events: none;
		stroke: transparent;
		stroke-width: 1.5;
	}

	.dot.active {
		stroke: var(--accent);
	}

	.rank {
		fill: var(--accent-ink);
		font-size: 10px;
		font-weight: 500;
	}

	.tip-line {
		display: block;
	}

	.notes {
		margin-top: 24px;
	}

	.rank-list {
		display: grid;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
		font-family: var(--font-mono);
		font-size: 12px;
		font-weight: 400;
		font-variant-numeric: tabular-nums;
		line-height: 1.5;
		color: var(--ink-2);
	}

	.rank-item {
		display: flex;
		gap: 6px;
	}

	.rank-number {
		flex: none;
		color: var(--accent-ink);
		font-weight: 500;
	}
</style>
