<script lang="ts">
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
	import Chip from './Chip.svelte';
	import NeoTip from './NeoTip.svelte';
	import type { DayCount } from '$lib/components/yir/types';

	interface Props {
		/** One entry per day, ascending, across the period in `period.ts`. */
		daily: DayCount[];
		/** The five busiest days; the top three are numbered on the grid. */
		busiest: DayCount[];
	}

	let { daily, busiest }: Props = $props();

	const START = PERIOD_START;
	/** The number of days in the period, inclusive. */
	const TOTAL_DAYS = PERIOD_DAYS;
	/** Monday-start weeks spanned by the period. */
	const WEEKS = PERIOD_WEEKS;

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
	const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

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

	/** "7 Nov" */
	function formatDayMonth(date: string): string {
		const { day, month } = partsOf(date);
		return `${day} ${MONTHS[month - 1]}`;
	}

	/** "Fri 7 Nov 2026" */
	function formatLong(date: string): string {
		const { day, month, year } = partsOf(date);
		return `${WEEKDAYS[weekdayOf(date)]} ${day} ${MONTHS[month - 1]} ${year}`;
	}

	function commitLabel(commits: number): string {
		return commits === 1 ? '1 commit' : `${commits} commits`;
	}

	function fillOf(commits: number): string {
		if (commits <= 0) return 'var(--ramp-0)';
		if (commits <= 2) return 'var(--ramp-1)';
		if (commits <= 5) return 'var(--ramp-2)';
		if (commits <= 11) return 'var(--ramp-3)';
		return 'var(--ramp-4)';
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

	let numbered = $derived([...busiest].sort((a, b) => b.commits - a.commits).slice(0, 3));

	let ranks = $derived(
		new Map(numbered.map((day, index): [string, number] => [day.date, index + 1]))
	);

	/** The first week containing the 1st of each month, as a single letter. */
	let monthMarks = $derived.by(() => {
		const marks: { week: number; letter: string }[] = [];
		let year = FIRST_YEAR;
		let month = FIRST_MONTH + 1;
		for (let step = 0; step < PERIOD_MONTHS; step += 1) {
			const index = Math.round((Date.UTC(year, month - 1, 1) - START) / DAY_MS);
			if (index >= 0 && index < TOTAL_DAYS) {
				marks.push({ week: Math.floor(index / 7), letter: MONTHS[month - 1].charAt(0) });
			}
			month += 1;
			if (month > 12) {
				month = 1;
				year += 1;
			}
		}
		return marks;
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

	// Tooltip ---------------------------------------------------------------

	let tip = $state<{ x: number; y: number; date: string; commits: number } | null>(null);

	function showTip(event: PointerEvent | FocusEvent, day: DayCount) {
		if (!wrapper) return;
		const mark = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const frame = wrapper.getBoundingClientRect();
		tip = {
			x: mark.left + mark.width / 2 - frame.left,
			y: mark.top - frame.top,
			date: day.date,
			commits: day.commits
		};
	}

	function enter(event: PointerEvent | FocusEvent, day: DayCount) {
		if (day.commits > 0) showTip(event, day);
	}

	function hideTip() {
		tip = null;
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') hideTip();
	}
</script>

<figure class="calendar" aria-labelledby="calendar-caption" style="--weeks: {WEEKS}">
	<figcaption id="calendar-caption" class="sr-only">
		Commits per day, {PERIOD_DAYS_LABEL}
	</figcaption>

	<div class="plot" bind:this={wrapper} bind:clientWidth={width}>
		{#if width > 0}
			{#if horizontal}
				<div class="months" aria-hidden="true">
					{#each monthMarks as mark (mark.week)}
						<span class="month" style="grid-column: {mark.week + 1}">{mark.letter}</span>
					{/each}
				</div>
			{/if}

			<div class="grid" class:vertical={!horizontal} role="group" aria-label="Commits per day">
				{#each points as point (point.date)}
					{@const rank = ranks.get(point.date)}
					<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (a day with commits is a focusable data mark by design) -->
					<span
						class="day"
						class:top={rank !== undefined}
						style="background: {fillOf(point.commits)}"
						tabindex={point.commits > 0 ? 0 : -1}
						role={point.commits > 0 ? 'img' : undefined}
						aria-label={point.commits > 0
							? `${formatLong(point.date)}: ${commitLabel(point.commits)}`
							: undefined}
						onpointerenter={(event) => enter(event, point)}
						onpointerleave={hideTip}
						onfocus={(event) => enter(event, point)}
						onblur={hideTip}
						onkeydown={onKeydown}
					>
						{#if rank}
							<span class="rank"><Chip tone="black">{rank}</Chip></span>
						{/if}
					</span>
				{/each}
			</div>

			{#if tip}
				<NeoTip x={tip.x} y={tip.y} visible>
					<span class="tip-line">{formatLong(tip.date)}</span>
					<span class="tip-line">{commitLabel(tip.commits)}</span>
				</NeoTip>
			{/if}
		{/if}
	</div>

	<div class="callouts">
		{#each numbered as day, index (day.date)}
			<Chip tone={index === 0 ? 'main' : 'white'}>
				{index + 1} · {formatDayMonth(day.date)} · {commitLabel(day.commits)}
			</Chip>
		{/each}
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
		min-height: 160px;
	}

	.months {
		display: grid;
		grid-template-columns: repeat(var(--weeks), minmax(0, 1fr));
		gap: 3px;
		margin-bottom: 6px;
	}

	.month {
		font-size: 11px;
		font-weight: 600;
		line-height: 1;
	}

	.grid {
		display: grid;
		grid-auto-flow: column;
		grid-template-columns: repeat(var(--weeks), minmax(0, 1fr));
		grid-template-rows: repeat(7, auto);
		gap: 3px;
		padding-top: 20px;
	}

	.grid.vertical {
		grid-auto-flow: row;
		grid-template-columns: repeat(7, 20px);
		grid-template-rows: repeat(var(--weeks), 20px);
		justify-content: center;
		padding-top: 0;
	}

	.day {
		position: relative;
		display: block;
		aspect-ratio: 1;
		border: 1.5px solid var(--ink);
		box-sizing: border-box;
	}

	.grid.vertical .day {
		width: 20px;
		height: 20px;
		aspect-ratio: auto;
	}

	.day.top {
		outline: 2px solid var(--main);
		outline-offset: 2px;
	}

	.rank {
		position: absolute;
		top: -18px;
		right: -7px;
		line-height: 1;
		z-index: 1;
	}

	.callouts {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 24px;
	}

	.tip-line {
		display: block;
	}

	@media (prefers-reduced-motion: reduce) {
		.day {
			transition: none;
		}
	}
</style>
