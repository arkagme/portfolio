<script lang="ts">
	import { MediaQuery } from 'svelte/reactivity';
	import PressButton from './PressButton.svelte';
	import ProgramChip from './ProgramChip.svelte';
	import type { GroupShare, Repo, RepoGroup } from '$lib/components/yir/types';

	type Measure = 'lines' | 'commits';

	interface Props {
		/** Every repository of the year. */
		repos: Repo[];
		/** My share of each program's commits, from GitHub contributor stats. */
		groupShare: GroupShare[];
		measure: Measure;
	}

	let { repos, groupShare, measure }: Props = $props();

	const narrow = new MediaQuery('max-width: 759px', false);

	const MEASURE_LABELS: Record<Measure, string> = {
		lines: 'Lines written',
		commits: 'Commits'
	};

	/** Reading order of the table, the main programs first. */
	const GROUP_ORDER: RepoGroup[] = [
		'SARAL',
		'AnumAPI',
		'AI-PMU',
		'Pragyan',
		'Other teams',
		'Personal'
	];
	/** The odds and ends stay behind the button. */
	const COLLAPSED: RepoGroup[] = ['Other teams', 'Personal'];

	let expanded = $state(false);

	interface Group {
		name: RepoGroup;
		rows: Repo[];
		commits: number;
		lines: number;
		share: GroupShare | undefined;
	}

	let groups = $derived.by((): Group[] =>
		GROUP_ORDER.map((name) => {
			const rows = repos.filter((repo) => repo.group === name);
			return {
				name,
				rows: sortRows(rows),
				commits: rows.reduce((sum, repo) => sum + repo.commits, 0),
				lines: rows.reduce((sum, repo) => sum + repo.linesAdded, 0),
				share: groupShare.find((entry) => entry.group === name)
			};
		}).filter((group) => group.rows.length > 0)
	);

	let collapsedCount = $derived(
		groups
			.filter((group) => COLLAPSED.includes(group.name))
			.reduce((sum, group) => sum + group.rows.length, 0)
	);

	let visibleGroups = $derived(
		groups.filter((group) => expanded || !COLLAPSED.includes(group.name))
	);

	let globalMax = $derived(repos.reduce((max, repo) => Math.max(max, measureOf(repo)), 0) || 1);

	/** Thousands with commas, en-US grouping: 183,639. */
	function number(value: number): string {
		return value.toLocaleString('en-US');
	}

	function measureOf(repo: Repo): number {
		return measure === 'lines' ? repo.linesAdded : repo.commits;
	}

	function sortRows(rows: Repo[]): Repo[] {
		return [...rows].sort((a, b) => measureOf(b) - measureOf(a) || a.name.localeCompare(b.name));
	}

	function activityFill(count: number): string {
		if (count <= 0) return 'var(--ramp-0)';
		if (count <= 2) return 'var(--ramp-1)';
		if (count <= 5) return 'var(--ramp-2)';
		if (count <= 11) return 'var(--ramp-3)';
		return 'var(--ramp-4)';
	}

	/** Imported mirrors hold copied code, so their line measure reads "–" instead of zero. */
	function importedOnly(repo: Repo): boolean {
		return measure === 'lines' && repo.linesAdded === 0 && repo.importedLines > 0;
	}

	function valueOf(repo: Repo): string {
		return importedOnly(repo) ? '–' : number(measureOf(repo));
	}

	function barWidth(repo: Repo): number {
		return importedOnly(repo) ? 0 : (measureOf(repo) / globalMax) * 100;
	}

	function shareTooltip(pct: number | null, mine: number, total: number, fallback: string): string {
		if (pct === null) return fallback;
		return `${number(mine)} of ${number(total)} commits were mine (${Math.round(pct)}%)`;
	}

	function groupTooltip(group: Group): string {
		const share = group.share;
		if (!share) return group.name;
		return `${number(share.mine)} of ${number(share.total)} commits on ${
			group.name
		} were mine (${Math.round(share.pct)}%)`;
	}
</script>

{#snippet meter(pct: number | null, description: string)}
	<span class="meter">
		{#if pct === null}
			<span class="branch" role="img" aria-label={description} title={description}>branch</span>
		{:else}
			<span class="meter-track" role="img" aria-label={description} title={description}>
				<span class="meter-fill" style="width: {pct}%"></span>
			</span>
			<span class="meter-pct" aria-hidden="true">{Math.round(pct)}%</span>
		{/if}
	</span>
{/snippet}

<div class="board">
	<table class="repo-table">
		<colgroup>
			<col />
			<col class="col-months" />
			<col class="col-bar" />
			<col class="col-value" />
			<col class="col-mine" />
		</colgroup>
		<thead>
			<tr>
				<th scope="col">Repository</th>
				<th class="c-months" scope="col">Activity</th>
				<th class="c-bar" scope="col"
					><span class="sr-only">Share of the largest repository</span></th
				>
				<th class="c-value" scope="col">{MEASURE_LABELS[measure]}</th>
				<th class="c-mine" scope="col">Mine</th>
			</tr>
		</thead>

		{#each visibleGroups as group (group.name)}
			<tbody>
				<tr class="group-row">
					<th colspan={narrow.current ? 2 : 4} scope="rowgroup">
						<span class="group-head">
							<ProgramChip group={group.name} />
							<span class="group-totals"
								>{group.rows.length} repos · {number(group.commits)} commits · {number(group.lines)} lines</span
							>
						</span>
					</th>
					<td class="group-mine">
						{#if group.share}
							{@render meter(group.share.pct, groupTooltip(group))}
						{/if}
					</td>
				</tr>

				{#each group.rows as repo (repo.id)}
					<tr class="repo-row">
						<td class="repo-cell"><span class="repo-name">{repo.name}</span></td>
						<td class="c-months">
							<span class="strip" aria-hidden="true">
								{#each repo.monthly as count, index (index)}
									<span class="square" style="background: {activityFill(count)}"></span>
								{/each}
							</span>
						</td>
						<td class="c-bar">
							<span class="barbox" aria-hidden="true">
								<span class="bar" style="width: {barWidth(repo)}%"></span>
							</span>
						</td>
						<td class="c-value" class:imported={importedOnly(repo)}>
							<span class="value">{valueOf(repo)}</span>
							{#if importedOnly(repo)}
								<span class="imported-note">{number(repo.importedLines)} imported, not counted</span
								>
							{/if}
						</td>
						<td class="c-mine">
							{@render meter(
								repo.share.pct,
								shareTooltip(
									repo.share.pct,
									repo.share.mine,
									repo.share.total,
									repo.share.note ?? 'My commits are only on feature branches'
								)
							)}
						</td>
					</tr>
				{/each}
			</tbody>
		{/each}
	</table>

	<div class="board-foot">
		<PressButton {expanded} onclick={() => (expanded = !expanded)}>
			{expanded ? 'Show fewer repositories' : `Show ${collapsedCount} more repositories`}
		</PressButton>
	</div>
</div>

<style>
	.board {
		width: 100%;
	}

	.repo-table {
		width: 100%;
		table-layout: fixed;
		border-collapse: collapse;
	}

	.col-months {
		width: 170px;
	}

	.col-bar {
		width: 160px;
	}

	.col-value {
		width: 168px;
	}

	.col-mine {
		width: 132px;
	}

	.repo-table th {
		padding: 0 0 10px;
		border-bottom: 2px solid var(--ink);
		font-size: 13px;
		font-weight: 600;
		text-align: left;
	}

	.repo-table th.c-value,
	.repo-table th.c-mine {
		text-align: right;
	}

	.repo-table td {
		font-size: 15px;
		vertical-align: middle;
	}

	.group-row th,
	.group-row td {
		border-top: 2px solid var(--ink);
	}

	.group-row th {
		padding: 20px 0 8px;
		border-bottom: 0;
	}

	.group-head {
		display: flex;
		align-items: center;
		gap: 12px;
		flex-wrap: wrap;
	}

	.group-totals {
		font-size: 13px;
		font-weight: 500;
		color: var(--ink-2);
	}

	.group-mine {
		padding: 20px 0 8px;
		text-align: right;
	}

	.repo-row td {
		padding: 6px 0;
		border-bottom: 1px solid var(--ink);
	}

	.repo-cell {
		padding-right: 16px;
	}

	.repo-name {
		display: block;
		font-size: 16px;
		font-weight: 700;
		line-height: 1.3;
	}

	.strip {
		display: inline-flex;
		gap: 3px;
	}

	.square {
		display: block;
		width: 10px;
		height: 10px;
		border: 2px solid var(--ink);
		box-sizing: border-box;
	}

	.barbox {
		display: block;
		width: 100%;
		height: 14px;
		background: var(--panel);
		border: 2px solid var(--ink);
		box-sizing: border-box;
	}

	.bar {
		display: block;
		height: 100%;
		background: var(--main);
	}

	.c-value {
		padding-right: 16px;
		text-align: right;
	}

	.value {
		display: block;
		font-size: 15px;
		font-weight: 700;
		line-height: 1.3;
	}

	.c-value.imported .value {
		color: var(--ink-3);
	}

	.imported-note {
		display: block;
		font-size: 11px;
		font-weight: 500;
		line-height: 1.3;
		color: var(--ink-3);
	}

	.c-mine {
		text-align: right;
	}

	.meter {
		display: inline-flex;
		align-items: center;
		justify-content: flex-end;
		gap: 8px;
	}

	.meter-track {
		display: block;
		width: 64px;
		height: 12px;
		background: var(--panel);
		border: 2px solid var(--ink);
		box-sizing: border-box;
	}

	.meter-fill {
		display: block;
		height: 100%;
		background: var(--main);
	}

	.meter-pct {
		font-size: 15px;
		font-weight: 800;
		line-height: 1;
	}

	.branch {
		font-size: 13px;
		font-weight: 600;
	}

	.board-foot {
		display: flex;
		justify-content: flex-start;
		margin-top: 24px;
	}

	@media (max-width: 759px) {
		/* Name, value and mine only. */
		.c-months,
		.c-bar {
			display: none;
		}

		.col-months,
		.col-bar {
			display: none;
		}

		.col-value {
			width: 72px;
		}

		.col-mine {
			width: 104px;
		}

		.repo-table td.c-value {
			padding-right: 8px;
		}

		.group-totals {
			display: block;
			width: 100%;
		}

		.group-head {
			gap: 6px;
		}

		.repo-name {
			font-size: 15px;
			overflow-wrap: anywhere;
		}

		.imported-note {
			overflow-wrap: anywhere;
		}

		.meter-track {
			width: 48px;
		}
	}
</style>
