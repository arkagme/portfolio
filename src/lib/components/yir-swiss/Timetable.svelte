<script lang="ts">
	import {
		FIRST_MONTH,
		FIRST_YEAR,
		PERIOD_MONTHS,
		PERIOD_MONTHS_LABEL
	} from '$lib/components/yir/period';
	import RouteTag from './RouteTag.svelte';
	import Tip from './Tip.svelte';
	import type { GroupShare, Milestone, Repo, RepoGroup } from '$lib/components/yir/types';

	interface Props {
		/** Every repository in the year; commits are summed by program and month. */
		repos: Repo[];
		/** My share of each program's commits, from GitHub contributor stats. */
		groupShare: GroupShare[];
		/** The year's dated events; the chronicle below reads the same series. */
		milestones: Milestone[];
	}

	let { repos, groupShare }: Props = $props();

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

	/** Label column, transposed gutter and lane heights, in px. */
	const LEFT = 200;
	const MOBILE_GUTTER = 64;
	const NARROW = 760;

	/** One entry per month of the period, from `period.ts`. */
	const months = Array.from({ length: PERIOD_MONTHS }, (_, index) => {
		const month = (FIRST_MONTH + index) % 12;
		const year = FIRST_YEAR + Math.floor((FIRST_MONTH + index) / 12);
		return { short: MONTHS[month], full: MONTHS_FULL[month], year };
	});

	interface Lane {
		group: RepoGroup;
		/** One entry per month of the period. */
		monthly: number[];
		commits: number;
		pct: number | null;
	}

	let lanes = $derived.by((): Lane[] => {
		const out: Lane[] = [];
		for (const group of LANE_ORDER) {
			const rows = repos.filter((repo) => repo.group === group);
			if (rows.length === 0) continue;

			const monthly = Array.from({ length: PERIOD_MONTHS }, () => 0);
			for (const repo of rows) {
				repo.monthly.forEach((count, index) => {
					monthly[index] += count;
				});
			}
			const commits = monthly.reduce((sum, count) => sum + count, 0);
			if (commits === 0) continue;

			const pct = groupShare.find((entry) => entry.group === group)?.pct ?? null;
			out.push({ group, monthly, commits, pct: pct === null ? null : Math.round(pct) });
		}
		return out;
	});

	let maxCell = $derived(
		lanes.reduce((max, lane) => Math.max(max, Math.max(0, ...lane.monthly)), 0) || 1
	);

	let width = $state(0);
	let frame = $state<HTMLElement>();

	let vertical = $derived(width > 0 && width < NARROW);
	let cellWidth = $derived(
		vertical
			? Math.max(0, width - MOBILE_GUTTER) / Math.max(1, lanes.length)
			: Math.max(0, width - LEFT) / PERIOD_MONTHS
	);

	/** Area, not width, carries the count: side = 4 + (cell - 4) * sqrt(c / max). */
	function sideOf(count: number): number {
		const span = Math.max(0, Math.min(cellWidth, 40) - 4);
		return 4 + span * Math.sqrt(count / maxCell);
	}

	function laneLabel(lane: Lane): string {
		const share = lane.pct === null ? '—' : `${lane.pct}%`;
		if (width > 0 && width < 1100) return `${lane.commits} · ${share}`;
		return `${lane.commits} commits · ${share} mine`;
	}

	function cellLabel(lane: Lane, index: number): string {
		const month = months[index];
		const commits = lane.monthly[index];
		return `${lane.group} · ${month.full} ${month.year} · ${commits === 1 ? '1 commit' : `${commits} commits`}`;
	}

	// Tooltip ---------------------------------------------------------------

	let tip = $state<{ x: number; y: number; lane: Lane; index: number } | null>(null);

	function showTip(event: PointerEvent | FocusEvent, lane: Lane, index: number) {
		if (!frame) return;
		const mark = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const box = frame.getBoundingClientRect();
		tip = {
			x: mark.left + mark.width / 2 - box.left,
			y: mark.top - box.top,
			lane,
			index
		};
	}

	function hideTip() {
		tip = null;
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') hideTip();
	}
</script>

<figure
	class="timetable"
	bind:this={frame}
	bind:clientWidth={width}
	style="--months: {PERIOD_MONTHS}"
>
	{#if width > 0}
		{#if !vertical}
			<div class="head-row">
				<span class="corner"></span>
				{#each months as month, index (index)}
					<span class="month"
						>{month.short}{#if index === 1}
							<span class="sw-meta"> {month.year}</span>
						{/if}</span
					>
				{/each}
			</div>
			<div class="sw-rule"></div>

			{#each lanes as lane (lane.group)}
				<div class="lane">
					<div class="label">
						<span class="lane-name"><RouteTag group={lane.group} /> {lane.group}</span>
						<span class="sw-meta lane-meta">{laneLabel(lane)}</span>
					</div>
					{#each lane.monthly as count, index (index)}
						<div class="cell">
							{#if count > 0}
								<button
									class="mark"
									class:saral={lane.group === 'SARAL'}
									type="button"
									style="width: {sideOf(count)}px; height: {sideOf(count)}px"
									aria-label={cellLabel(lane, index)}
									onpointerenter={(event) => showTip(event, lane, index)}
									onpointerleave={hideTip}
									onfocus={(event) => showTip(event, lane, index)}
									onblur={hideTip}
									onkeydown={onKeydown}
								></button>
							{/if}
						</div>
					{/each}
				</div>
			{/each}
		{:else}
			<div class="mob" style="--cols: {MOBILE_GUTTER}px repeat({lanes.length}, minmax(0, 1fr))">
				<span class="corner"></span>
				{#each lanes as lane (lane.group)}
					<span class="mob-tag"><RouteTag group={lane.group} /></span>
				{/each}

				<div class="sw-rule mob-rule"></div>

				{#each months as month, index (index)}
					<span class="mob-month">{month.short}</span>
					{#each lanes as lane (lane.group)}
						<div class="mob-cell">
							{#if lane.monthly[index] > 0}
								<button
									class="mark"
									class:saral={lane.group === 'SARAL'}
									type="button"
									style="width: {sideOf(lane.monthly[index])}px; height: {sideOf(
										lane.monthly[index]
									)}px"
									aria-label={cellLabel(lane, index)}
									onpointerenter={(event) => showTip(event, lane, index)}
									onpointerleave={hideTip}
									onfocus={(event) => showTip(event, lane, index)}
									onblur={hideTip}
									onkeydown={onKeydown}
								></button>
							{/if}
						</div>
					{/each}
				{/each}
			</div>
		{/if}

		{#if tip}
			<Tip x={tip.x} y={tip.y} visible>
				<span class="tip-line">{cellLabel(tip.lane, tip.index)}</span>
			</Tip>
		{/if}
	{/if}
</figure>

<style>
	.timetable {
		position: relative;
		margin: 0;
	}

	.head-row,
	.lane {
		display: grid;
		grid-template-columns: 200px repeat(var(--months), minmax(0, 1fr));
	}

	.head-row {
		margin-bottom: 8px;
	}

	.month {
		padding-left: 4px;
		font-size: 13px;
		font-weight: 500;
		line-height: 1.3;
		white-space: nowrap;
	}

	.lane {
		height: 48px;
		border-bottom: 1px solid var(--rule);
	}

	.label {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 2px;
		min-width: 0;
		padding-right: 16px;
	}

	.lane-name {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 15px;
		font-weight: 500;
		line-height: 1.3;
		white-space: nowrap;
	}

	.lane-meta {
		white-space: nowrap;
	}

	.cell {
		display: flex;
		align-items: center;
		justify-content: center;
		border-left: 1px solid var(--rule);
	}

	.cell:last-child {
		border-right: 1px solid var(--rule);
	}

	.mark {
		display: block;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 0;
		background: var(--n2);
		cursor: default;
	}

	.mark.saral {
		background: var(--signal);
	}

	.mob {
		display: grid;
		grid-template-columns: var(--cols);
	}

	.mob-tag {
		display: flex;
		align-items: center;
		justify-content: center;
		padding-bottom: 8px;
	}

	.mob-rule {
		grid-column: 1 / -1;
	}

	.mob-month {
		display: flex;
		align-items: center;
		height: 44px;
		padding-right: 8px;
		border-bottom: 1px solid var(--rule);
		font-size: 13px;
		font-weight: 500;
	}

	.mob-cell {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 44px;
		border-bottom: 1px solid var(--rule);
		border-left: 1px solid var(--rule);
	}

	.mob-cell:last-child {
		border-right: 1px solid var(--rule);
	}

	.tip-line {
		display: block;
	}
</style>
