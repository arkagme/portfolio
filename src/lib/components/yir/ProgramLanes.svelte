<script lang="ts">
	import {
		DAY_MS,
		FIRST_MONTH,
		FIRST_YEAR,
		PERIOD_DAYS,
		PERIOD_MONTHS,
		PERIOD_MONTHS_LABEL,
		PERIOD_START
	} from './period';
	import Tooltip from './Tooltip.svelte';
	import type { GroupShare, Milestone, Repo, RepoGroup } from './types';

	interface Props {
		/** Every repository in the year; commits are summed by program and month. */
		repos: Repo[];
		/** My share of each program's commits, from GitHub contributor stats. */
		groupShare: GroupShare[];
		/** The year's dated events, drawn as ticks along the foot of the lanes. */
		milestones: Milestone[];
	}

	let { repos, groupShare, milestones }: Props = $props();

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

	/** Lanes in reading order: the story first, then the programs, then the odds and ends. */
	const LANE_ORDER: RepoGroup[] = [
		'SARAL',
		'AnumAPI',
		'AI-PMU',
		'Pragyan',
		'Other teams',
		'Personal'
	];
	const SHORT_NAMES: Record<RepoGroup, string> = {
		SARAL: 'SARAL',
		AnumAPI: 'Anum',
		'AI-PMU': 'PMU',
		Pragyan: 'Prag',
		'Other teams': 'Other',
		Personal: 'Pers'
	};

	/** `FIRST_MONTH` and `FIRST_YEAR` come from `period.ts`; the months run from there. */
	function monthIndexOf(index: number): number {
		return (FIRST_MONTH + index) % 12;
	}

	function yearOf(index: number): number {
		return FIRST_YEAR + Math.floor((FIRST_MONTH + index) / 12);
	}

	/** "Dec", "Jan 2026", ... */
	function monthLabelOf(index: number): string {
		const month = monthIndexOf(index);
		return month === 0 ? `${MONTHS[month]} ${yearOf(index)}` : MONTHS[month];
	}

	/** "April 2026" */
	function monthNameOf(index: number): string {
		return `${MONTHS_FULL[monthIndexOf(index)]} ${yearOf(index)}`;
	}

	const MONTH_LABELS = Array.from({ length: PERIOD_MONTHS }, (_, index) => monthLabelOf(index));
	const MONTH_SHORT = Array.from(
		{ length: PERIOD_MONTHS },
		(_, index) => MONTHS[monthIndexOf(index)]
	);
	const MONTH_NAMES = Array.from({ length: PERIOD_MONTHS }, (_, index) => monthNameOf(index));

	/** Label column, month band, lane height and the milestone strip, in px. */
	const LEFT = 136;
	const MONTH_BAND = 18;
	const LANE_HEIGHT = 48;
	const STRIP_HEIGHT = 16;
	const NARROW = 720;

	/** Transposed layout: month rows, program columns. */
	const MOBILE_GUTTER = 44;
	const MOBILE_HEADER = 20;
	const MOBILE_ROW = 32;

	const START = PERIOD_START;

	interface Lane {
		group: RepoGroup;
		short: string;
		/** One entry per month of the period. */
		monthly: number[];
		commits: number;
		/** My rounded share of the program's commits; null when there is no team. */
		share: number | null;
	}

	/**
	 * Commits come from the per-repository monthly series; the share of the room
	 * comes from `groupShare`, the audited contributor stats for each program.
	 */
	let lanes = $derived.by((): Lane[] => {
		const out: Lane[] = [];
		for (const group of LANE_ORDER) {
			const rows = repos.filter((repo) => repo.group === group);
			const monthly = Array.from({ length: PERIOD_MONTHS }, () => 0);
			for (const repo of rows) {
				repo.monthly.forEach((count, index) => {
					monthly[index] += count;
				});
			}
			const commits = monthly.reduce((sum, count) => sum + count, 0);
			if (commits === 0) continue;

			const pct = groupShare.find((entry) => entry.group === group)?.pct ?? null;

			out.push({
				group,
				short: SHORT_NAMES[group],
				monthly,
				commits,
				share: pct === null ? null : Math.round(pct)
			});
		}
		return out;
	});

	let maxCell = $derived(
		lanes.reduce((max, lane) => Math.max(max, Math.max(0, ...lane.monthly)), 0) || 1
	);

	let width = $state(0);
	let frame = $state<HTMLDivElement>();

	let vertical = $derived(width > 0 && width < NARROW);
	let plotWidth = $derived(Math.max(0, width - LEFT));
	let cellWidth = $derived(plotWidth / PERIOD_MONTHS);
	let columnWidth = $derived(
		width > 0 ? Math.max(0, (width - MOBILE_GUTTER) / Math.max(1, lanes.length)) : 0
	);

	let lanesBottom = $derived(MONTH_BAND + lanes.length * LANE_HEIGHT);
	let desktopHeight = $derived(lanesBottom + STRIP_HEIGHT);
	let mobileHeight = $derived(MOBILE_HEADER + PERIOD_MONTHS * MOBILE_ROW);

	/** Thousands with commas, en-US grouping: 1,259. */
	function number(value: number): string {
		return value.toLocaleString('en-US');
	}

	function commitLabel(commits: number): string {
		return commits === 1 ? '1 commit' : `${commits} commits`;
	}

	/** Area, not radius, carries the count: r = 2 + (cell * 0.42 - 2) * sqrt(c / max). */
	function radiusOf(count: number, cell: number): number {
		return 2 + (cell * 0.42 - 2) * Math.sqrt(count / maxCell);
	}

	/** Desktop dots use the month cell; rows cap them on the transposed layout. */
	function cellOf(): number {
		return vertical ? Math.min(columnWidth, MOBILE_ROW - 6, 48) : Math.min(cellWidth, 48);
	}

	function xOf(column: number): number {
		return vertical
			? MOBILE_GUTTER + column * columnWidth + columnWidth / 2
			: column * cellWidth + cellWidth / 2;
	}

	function yOf(row: number): number {
		return vertical
			? MOBILE_HEADER + row * MOBILE_ROW + MOBILE_ROW / 2
			: MONTH_BAND + row * LANE_HEIGHT + LANE_HEIGHT / 2;
	}

	function dotLines(lane: Lane, column: number): string[] {
		return [`${lane.group} · ${MONTH_NAMES[column]}`, commitLabel(lane.monthly[column])];
	}

	// Milestones ------------------------------------------------------------

	function utcOf(date: string): number {
		const [year, month, day] = date.split('-').map(Number);
		return Date.UTC(year, month - 1, day);
	}

	/** Days since the start of the period. */
	function dayIndexOf(date: string): number {
		return Math.round((utcOf(date) - START) / DAY_MS);
	}

	/** "12 Apr 2026" */
	function shortDateOf(date: string): string {
		const [year, month, day] = date.split('-').map(Number);
		return `${day} ${MONTHS[month - 1]} ${year}`;
	}

	interface Tick {
		key: string;
		/** Position along the strip, in px. */
		x: number;
		date: string;
		title: string;
	}

	let ticks = $derived.by((): Tick[] =>
		milestones.map((milestone) => ({
			key: `${milestone.date}-${milestone.title}`,
			x:
				(Math.min(Math.max(0, dayIndexOf(milestone.date)), PERIOD_DAYS - 1) / PERIOD_DAYS) *
				plotWidth,
			date: shortDateOf(milestone.date),
			title: milestone.title
		}))
	);

	// Tooltip ---------------------------------------------------------------

	let tip = $state<{ x: number; y: number; lines: string[] } | null>(null);

	function showTip(event: PointerEvent | FocusEvent, lines: string[]) {
		if (!frame) return;
		const mark = (event.currentTarget as SVGGraphicsElement).getBoundingClientRect();
		const box = frame.getBoundingClientRect();
		tip = {
			x: mark.left + mark.width / 2 - box.left,
			y: mark.top - box.top,
			lines
		};
	}

	function hideTip() {
		tip = null;
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') hideTip();
	}
</script>

<figure class="lanes-figure" aria-labelledby="lanes-heading">
	<div
		class="lanes"
		class:vertical
		bind:this={frame}
		bind:clientWidth={width}
		style="min-height: {vertical ? mobileHeight : desktopHeight}px"
	>
		{#if width > 0}
			{#if vertical}
				<svg
					class="svg"
					{width}
					height={mobileHeight}
					role="group"
					aria-label="Commits per program per month, {PERIOD_MONTHS_LABEL}"
				>
					{#each lanes as lane, column (lane.group)}
						<text class="month" x={xOf(column)} y="14" text-anchor="middle">{lane.short}</text>
					{/each}

					{#each MONTH_SHORT as label, row (row)}
						<text
							class="month"
							x={MOBILE_GUTTER - 8}
							y={yOf(row)}
							text-anchor="end"
							dominant-baseline="middle">{label}</text
						>
						<line
							class="gridline"
							x1={MOBILE_GUTTER}
							y1={MOBILE_HEADER + row * MOBILE_ROW}
							x2={width}
							y2={MOBILE_HEADER + row * MOBILE_ROW}
						/>
					{/each}
					<line
						class="gridline"
						x1={MOBILE_GUTTER}
						y1={MOBILE_HEADER + PERIOD_MONTHS * MOBILE_ROW}
						x2={width}
						y2={MOBILE_HEADER + PERIOD_MONTHS * MOBILE_ROW}
					/>

					{#each lanes as lane, column (lane.group)}
						{#each lane.monthly as count, row (row)}
							{#if count > 0}
								<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (a dot is a focusable data mark by design) -->
								<circle
									class="dot"
									class:accent={lane.group === 'SARAL'}
									cx={xOf(column)}
									cy={yOf(row)}
									r={radiusOf(count, cellOf())}
									tabindex="0"
									role="img"
									aria-label={`${lane.group} · ${MONTH_NAMES[row]}: ${commitLabel(count)}`}
									onpointerenter={(event) => showTip(event, dotLines(lane, row))}
									onpointerleave={hideTip}
									onfocus={(event) => showTip(event, dotLines(lane, row))}
									onblur={hideTip}
									onkeydown={onKeydown}
								/>
							{/if}
						{/each}
					{/each}
				</svg>
			{:else}
				<div class="labels" aria-hidden="true" style="width: {LEFT}px; padding-top: {MONTH_BAND}px">
					{#each lanes as lane (lane.group)}
						<div class="lane-label" style="height: {LANE_HEIGHT}px">
							<span class="lane-name">{lane.group}</span>
							<span class="lane-meta"
								>{number(lane.commits)} commits ·
								<span class="lane-share">{lane.share === null ? '—' : `${lane.share}%`} mine</span
								></span
							>
						</div>
					{/each}
					<div class="strip-space" style="height: {STRIP_HEIGHT}px"></div>
				</div>

				<svg
					class="svg"
					width={plotWidth}
					height={desktopHeight}
					role="group"
					aria-label="Commits per program per month, {PERIOD_MONTHS_LABEL}"
				>
					{#each MONTH_LABELS as label, column (column)}
						<text class="month" x={xOf(column)} y="12" text-anchor="middle">{label}</text>
					{/each}

					{#each MONTH_LABELS.slice(1) as _, column (column)}
						<line
							class="gridline"
							x1={cellWidth * (column + 1)}
							y1={MONTH_BAND}
							x2={cellWidth * (column + 1)}
							y2={lanesBottom}
						/>
					{/each}

					{#each lanes as _, row (row)}
						<line
							class="lane-rule"
							x1="0"
							y1={MONTH_BAND + row * LANE_HEIGHT}
							x2={plotWidth}
							y2={MONTH_BAND + row * LANE_HEIGHT}
						/>
					{/each}
					<line class="lane-rule" x1="0" y1={lanesBottom} x2={plotWidth} y2={lanesBottom} />

					{#each lanes as lane, row (lane.group)}
						{#each lane.monthly as count, column (column)}
							{#if count > 0}
								<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (a dot is a focusable data mark by design) -->
								<circle
									class="dot"
									class:accent={lane.group === 'SARAL'}
									cx={xOf(column)}
									cy={yOf(row)}
									r={radiusOf(count, cellOf())}
									tabindex="0"
									role="img"
									aria-label={`${lane.group} · ${MONTH_NAMES[column]}: ${commitLabel(count)}`}
									onpointerenter={(event) => showTip(event, dotLines(lane, column))}
									onpointerleave={hideTip}
									onfocus={(event) => showTip(event, dotLines(lane, column))}
									onblur={hideTip}
									onkeydown={onKeydown}
								/>
							{/if}
						{/each}
					{/each}

					{#each ticks as tick (tick.key)}
						<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (a milestone tick is a focusable data mark by design) -->
						<rect
							class="tick-hit"
							x={tick.x - 8}
							y={lanesBottom}
							width="16"
							height={STRIP_HEIGHT}
							tabindex="0"
							role="img"
							aria-label={`${tick.date}: ${tick.title}`}
							onpointerenter={(event) => showTip(event, [tick.date, tick.title])}
							onpointerleave={hideTip}
							onfocus={(event) => showTip(event, [tick.date, tick.title])}
							onblur={hideTip}
							onkeydown={onKeydown}
						/>
						<line class="tick" x1={tick.x} y1={lanesBottom + 5} x2={tick.x} y2={lanesBottom + 11} />
					{/each}
				</svg>
			{/if}
		{/if}

		{#if tip}
			<Tooltip x={tip.x} y={tip.y} visible>
				{#each tip.lines as line}
					<span class="tip-line">{line}</span>
				{/each}
			</Tooltip>
		{/if}
	</div>

	<div class="sr-only">
		<table>
			<caption>Commits per program per month, {PERIOD_MONTHS_LABEL}</caption>
			<thead>
				<tr>
					<th scope="col">Program</th>
					{#each MONTH_LABELS as label, column (column)}
						<th scope="col">{label}</th>
					{/each}
					<th scope="col">Total</th>
					<th scope="col">My share</th>
				</tr>
			</thead>
			<tbody>
				{#each lanes as lane (lane.group)}
					<tr>
						<th scope="row">{lane.group}</th>
						{#each lane.monthly as count, column (column)}
							<td>{count}</td>
						{/each}
						<td>{lane.commits}</td>
						<td>{lane.share === null ? '—' : `${lane.share}%`}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	<figcaption class="sr-only">
		One lane per program and one dot per month, with dot area showing the commits I made there.
		Vermilion marks SARAL. Ticks along the foot mark the milestones listed below.
	</figcaption>
</figure>

<style>
	.lanes-figure {
		margin: 0;
	}

	.lanes {
		position: relative;
		display: flex;
		align-items: flex-start;
	}

	.lanes.vertical {
		display: block;
	}

	.svg {
		display: block;
		flex: none;
		overflow: visible;
	}

	.svg text {
		font-family: var(--font-mono);
		font-size: 12px;
		font-weight: 400;
		font-variant-numeric: tabular-nums;
		letter-spacing: 0;
	}

	.month {
		fill: var(--ink-3);
	}

	.gridline {
		stroke: var(--rule);
		stroke-width: 1;
	}

	.lane-rule {
		stroke: var(--rule);
		stroke-width: 1;
	}

	.dot {
		fill: var(--chart-2);
		transition: opacity 150ms var(--ease);
	}

	.dot.accent {
		fill: var(--accent);
	}

	.tick {
		stroke: var(--rule-strong);
		stroke-width: 1;
		pointer-events: none;
	}

	.tick-hit {
		fill: transparent;
	}

	.labels {
		flex: none;
	}

	.lane-label {
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-width: 0;
	}

	.lane-name {
		font-family: var(--font-sans);
		font-size: 15px;
		line-height: 1.2;
		color: var(--ink);
	}

	.lane-meta {
		font-family: var(--font-mono);
		font-size: 12px;
		font-variant-numeric: tabular-nums;
		line-height: 1.2;
		color: var(--ink-3);
	}

	.lane-share {
		color: var(--accent-ink);
	}

	.strip-space {
		display: block;
	}

	.tip-line {
		display: block;
	}
</style>
