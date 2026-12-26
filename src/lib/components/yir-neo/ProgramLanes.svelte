<script lang="ts">
	import {
		FIRST_MONTH,
		FIRST_YEAR,
		PERIOD_MONTHS,
		PERIOD_MONTHS_LABEL
	} from '$lib/components/yir/period';
	import NeoTip from './NeoTip.svelte';
	import ProgramChip from './ProgramChip.svelte';
	import type { GroupShare, Milestone, Repo, RepoGroup } from '$lib/components/yir/types';

	interface Props {
		/** Every repository in the year; commits are summed by program and month. */
		repos: Repo[];
		/** My share of each program's commits, from GitHub contributor stats. */
		groupShare: GroupShare[];
		/** The year's dated events, listed in the panel below. */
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
	const FILLS: Record<RepoGroup, string> = {
		SARAL: 'var(--main)',
		AnumAPI: 'var(--c-green)',
		'AI-PMU': 'var(--c-violet)',
		Pragyan: 'var(--c-blue)',
		'Other teams': 'var(--panel)',
		Personal: 'var(--c-orange)'
	};

	/** `FIRST_MONTH` and `FIRST_YEAR` come from `period.ts`; the months run from there. */
	function monthIndexOf(index: number): number {
		return (FIRST_MONTH + index) % 12;
	}

	function yearOf(index: number): number {
		return FIRST_YEAR + Math.floor((FIRST_MONTH + index) / 12);
	}

	/** "Dec", "Jan", "Feb", ... */
	function monthShortOf(index: number): string {
		return MONTHS[monthIndexOf(index)];
	}

	/** "December 2025", "January 2026", ... */
	function monthNameOf(index: number): string {
		return `${MONTHS_FULL[monthIndexOf(index)]} ${yearOf(index)}`;
	}

	const MONTH_SHORT = Array.from({ length: PERIOD_MONTHS }, (_, index) => monthShortOf(index));
	const MONTH_NAMES = Array.from({ length: PERIOD_MONTHS }, (_, index) => monthNameOf(index));

	/** Label column, month band and lane height, in px; kept in step with the CSS below. */
	const LABEL = 200;
	const LANE = 56;
	/** Below this the lanes transpose: months run down the page, programs across. */
	const NARROW = 760;
	const MOBILE_LABEL = 44;
	const MOBILE_ROW = 38;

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
	 * Commits come from the per-repository monthly series; the share comes from
	 * `groupShare`, the audited contributor stats for each program.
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

	/** The busiest month of any program sets the largest square. */
	let globalMax = $derived(
		Math.max(
			1,
			lanes.reduce((max, lane) => Math.max(max, ...lane.monthly), 0)
		)
	);

	let width = $state(0);
	let frame = $state<HTMLDivElement>();

	let vertical = $derived(width > 0 && width < NARROW);
	let cellWidth = $derived(Math.max(0, width - LABEL) / PERIOD_MONTHS);
	let squareMax = $derived(Math.max(0, Math.min(cellWidth, LANE) - 10));
	let columnWidth = $derived(
		width > 0 ? Math.max(0, (width - MOBILE_LABEL) / Math.max(1, lanes.length)) : 0
	);
	let mobileSquare = $derived(Math.max(0, Math.min(columnWidth, MOBILE_ROW) - 10));

	/** Thousands with commas, en-US grouping: 473. */
	function number(value: number): string {
		return value.toLocaleString('en-US');
	}

	function commitLabel(commits: number): string {
		return commits === 1 ? '1 commit' : `${commits} commits`;
	}

	/** Area, not side, carries the count. */
	function sideOf(count: number, max: number): number {
		return max * Math.sqrt(count / globalMax);
	}

	function shareLabel(lane: Lane): string {
		return lane.share === null ? 'no share' : `${lane.share}% mine`;
	}

	// Tooltip ---------------------------------------------------------------

	let tip = $state<{ x: number; y: number; lines: string[] } | null>(null);

	function showTip(event: PointerEvent | FocusEvent, lane: Lane, column: number) {
		if (!frame) return;
		const mark = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const box = frame.getBoundingClientRect();
		tip = {
			x: mark.left + mark.width / 2 - box.left,
			y: mark.top - box.top,
			lines: [`${lane.group} · ${MONTH_NAMES[column]}`, commitLabel(lane.monthly[column])]
		};
	}

	function hideTip() {
		tip = null;
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') hideTip();
	}
</script>

<figure class="lanes-figure">
	<div class="plot" bind:this={frame} bind:clientWidth={width} style="--months: {PERIOD_MONTHS}">
		{#if width > 0}
			{#if vertical}
				<div
					class="mobile"
					style="grid-template-columns: {MOBILE_LABEL}px repeat({lanes.length}, minmax(0, 1fr))"
					role="group"
					aria-label="Commits per program per month, {PERIOD_MONTHS_LABEL}"
				>
					<span></span>
					{#each lanes as lane (lane.group)}
						<span class="short">{lane.short}</span>
					{/each}

					{#each MONTH_SHORT as label, row (row)}
						<span class="month">{label}</span>
						{#each lanes as lane (lane.group)}
							{@const count = lane.monthly[row]}
							<span class="mcell">
								{#if count > 0}
									<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (a square is a focusable data mark by design) -->
									<span
										class="mark"
										style="width: {sideOf(count, mobileSquare)}px; height: {sideOf(
											count,
											mobileSquare
										)}px; background: {FILLS[lane.group]}"
										tabindex="0"
										role="img"
										aria-label={`${lane.group} · ${MONTH_NAMES[row]}: ${commitLabel(count)}`}
										onpointerenter={(event) => showTip(event, lane, row)}
										onpointerleave={hideTip}
										onfocus={(event) => showTip(event, lane, row)}
										onblur={hideTip}
										onkeydown={onKeydown}
									></span>
								{/if}
							</span>
						{/each}
					{/each}
				</div>
			{:else}
				<div class="band" aria-hidden="true">
					<span></span>
					{#each MONTH_SHORT as label, column (column)}
						<span class="month">{label}</span>
					{/each}
				</div>

				<div
					class="lane-list"
					role="group"
					aria-label="Commits per program per month, {PERIOD_MONTHS_LABEL}"
				>
					{#each lanes as lane (lane.group)}
						<div class="lane">
							<div class="lane-label">
								<ProgramChip group={lane.group} />
								<span class="lane-meta">{number(lane.commits)} · {shareLabel(lane)}</span>
							</div>

							{#each lane.monthly as count, column (column)}
								<span class="cell">
									{#if count > 0}
										<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (a square is a focusable data mark by design) -->
										<span
											class="mark"
											style="width: {sideOf(count, squareMax)}px; height: {sideOf(
												count,
												squareMax
											)}px; background: {FILLS[lane.group]}"
											tabindex="0"
											role="img"
											aria-label={`${lane.group} · ${MONTH_NAMES[column]}: ${commitLabel(count)}`}
											onpointerenter={(event) => showTip(event, lane, column)}
											onpointerleave={hideTip}
											onfocus={(event) => showTip(event, lane, column)}
											onblur={hideTip}
											onkeydown={onKeydown}
										></span>
									{/if}
								</span>
							{/each}
						</div>
					{/each}
				</div>
			{/if}
		{/if}

		{#if tip}
			<NeoTip x={tip.x} y={tip.y} visible>
				{#each tip.lines as line}
					<span class="tip-line">{line}</span>
				{/each}
			</NeoTip>
		{/if}
	</div>

	<div class="sr-only">
		<table>
			<caption>Commits per program per month, {PERIOD_MONTHS_LABEL}</caption>
			<thead>
				<tr>
					<th scope="col">Program</th>
					{#each MONTH_SHORT as _, column (column)}
						<th scope="col">{MONTH_NAMES[column]}</th>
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
		One lane per program and one square per month, with square area showing the commits I made
		there. {milestones.length} milestones are dated in the panel below.
	</figcaption>
</figure>

<style>
	.lanes-figure {
		margin: 0;
	}

	.plot {
		position: relative;
	}

	.band,
	.lane {
		display: grid;
		grid-template-columns: 200px repeat(var(--months), minmax(0, 1fr));
		align-items: center;
	}

	.band {
		height: 22px;
	}

	.month {
		font-size: 11px;
		font-weight: 600;
		line-height: 1;
		text-align: center;
		color: var(--ink-3);
	}

	.lane-list {
		border-bottom: 2px solid var(--ink);
	}

	.lane {
		min-height: 56px;
		border-top: 2px solid var(--ink);
	}

	.lane-label {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 4px;
		min-width: 0;
		padding-right: 12px;
	}

	.lane-meta {
		font-size: 13px;
		font-weight: 600;
		line-height: 1.3;
		color: var(--ink-2);
	}

	.cell {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 0;
		height: 100%;
	}

	.mark {
		display: block;
		border: 2px solid var(--ink);
		border-radius: 2px;
		box-sizing: border-box;
	}

	.mobile {
		display: grid;
		column-gap: 2px;
		row-gap: 2px;
		align-items: center;
	}

	.short {
		font-size: 12px;
		font-weight: 700;
		line-height: 1.2;
		text-align: center;
	}

	.mobile .month {
		font-size: 12px;
		line-height: 1.2;
		text-align: left;
	}

	.mcell {
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 38px;
	}

	.tip-line {
		display: block;
	}

	@media (max-width: 639px) {
		.month {
			font-size: 10px;
		}

		.mobile .month {
			font-size: 11px;
		}
	}
</style>
