<script lang="ts">
	import { MediaQuery } from 'svelte/reactivity';
	import RouteTag from './RouteTag.svelte';
	import type { GroupShare, Repo, RepoGroup } from '$lib/components/yir/types';

	interface Props {
		/** Every repository of the year. */
		repos: Repo[];
		/** My share of each program's commits, from GitHub contributor stats. */
		groupShare: GroupShare[];
	}

	let { repos, groupShare }: Props = $props();

	const narrow = new MediaQuery('max-width: 759px', false);

	type Measure = 'lines' | 'commits';

	const MEASURE_LABELS: Record<Measure, string> = {
		lines: 'Lines written',
		commits: 'Commits'
	};

	/** Reading order of the board, the main programs first. */
	const GROUP_ORDER: RepoGroup[] = [
		'SARAL',
		'Pragyan',
		'AI-PMU',
		'AnumAPI',
		'Other teams',
		'Personal'
	];
	/** The odds and ends stay behind a toggle. */
	const COLLAPSED: RepoGroup[] = ['Other teams', 'Personal'];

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

	let measure = $state<Measure>('lines');
	let expanded = $state(false);
	let control = $state<HTMLDivElement>();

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
	let peakId = $derived(repos.find((repo) => measureOf(repo) === globalMax)?.id ?? null);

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

	function monthOf(date: string): string {
		const [, month] = date.split('-').map(Number);
		return MONTHS[month - 1];
	}

	/** "Apr – Nov", or just "Nov" when the whole work sits in one month. */
	function spanOf(repo: Repo): string {
		const first = monthOf(repo.first);
		const last = monthOf(repo.last);
		return first === last ? last : `${first} – ${last}`;
	}

	function activityFill(count: number): string {
		if (count <= 0) return 'var(--n5)';
		if (count <= 2) return 'var(--c1)';
		if (count <= 6) return 'var(--c2)';
		if (count <= 15) return 'var(--c3)';
		return 'var(--signal)';
	}

	/** Imported mirrors hold copied code, so their line measure reads "–" instead of zero. */
	function importedOnly(repo: Repo): boolean {
		return measure === 'lines' && repo.linesAdded === 0 && repo.importedLines > 0;
	}

	function valueOf(repo: Repo): string {
		return importedOnly(repo) ? '–' : number(measureOf(repo));
	}

	function importedNote(repo: Repo): string {
		return importedOnly(repo) ? ` · ${number(repo.importedLines)} imported, not counted` : '';
	}

	function shareTooltip(repo: Repo): string {
		const share = repo.share;
		if (share.basis === 'solo') return 'Solo repository';
		if (share.pct === null) return share.note ?? 'All of my commits are on feature branches';
		const base = `${number(share.mine)} of ${number(
			share.total
		)} commits on this repository were mine (${Math.round(share.pct)}%)`;
		return share.note ? `${base}. ${share.note}` : base;
	}

	function groupTooltip(group: Group): string {
		const share = group.share;
		if (!share) return group.name;
		return `${number(share.mine)} of ${number(share.total)} commits on ${
			group.name
		} were mine (${Math.round(share.pct)}%)`;
	}

	// Segmented control -----------------------------------------------------

	function onControlKey(event: KeyboardEvent) {
		if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
		event.preventDefault();
		measure = measure === 'lines' ? 'commits' : 'lines';
		const buttons = control?.querySelectorAll<HTMLButtonElement>('.option');
		buttons?.[measure === 'lines' ? 0 : 1]?.focus();
	}
</script>

{#snippet meter(pct: number | null, description: string)}
	<span class="meter" role="img" aria-label={description} title={description}>
		{#if pct === null}
			<span class="branch">branch</span>
		{:else}
			<span class="pct">{Math.round(pct)}%</span>
			<span class="track"><span class="fill" style="width: {pct}%"></span></span>
		{/if}
	</span>
{/snippet}

<div class="board-wrap">
	<div class="toolbar">
		<div
			class="radiogroup"
			role="radiogroup"
			aria-label="Measure shown in the board"
			tabindex="-1"
			bind:this={control}
			onkeydown={onControlKey}
		>
			<button
				class="option"
				type="button"
				role="radio"
				aria-checked={measure === 'lines'}
				tabindex={measure === 'lines' ? 0 : -1}
				onclick={() => (measure = 'lines')}
			>
				Lines written
			</button>
			<button
				class="option"
				type="button"
				role="radio"
				aria-checked={measure === 'commits'}
				tabindex={measure === 'commits' ? 0 : -1}
				onclick={() => (measure = 'commits')}
			>
				Commits
			</button>
		</div>
	</div>

	<table class="board">
		<colgroup>
			<col class="col-tag" />
			<col />
			<col class="col-months" />
			<col class="col-bar" />
			<col class="col-value" />
			<col class="col-mine" />
		</colgroup>
		<thead>
			<tr>
				<th scope="col"><span class="sr-only">Program</span></th>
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
					<th colspan={narrow.current ? 3 : 5} scope="rowgroup">
						<span class="group-head">
							<span class="group-name"><RouteTag group={group.name} size="md" /> {group.name}</span>
							<span class="sw-meta"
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
						<td></td>
						<td class="repo-cell">
							<span class="repo-name">{repo.name}</span>
							<span class="repo-meta sw-meta"
								>{spanOf(repo)}{repo.branchOnlyCommits > 0
									? ` · ${repo.branchOnlyCommits} on branches`
									: ''}{importedNote(repo)}</span
							>
						</td>
						<td class="c-months">
							<span class="strip" aria-hidden="true">
								{#each repo.monthly as count, index (index)}
									<span class="square" style="background: {activityFill(count)}"></span>
								{/each}
							</span>
						</td>
						<td class="c-bar">
							<span class="barbox" aria-hidden="true">
								<span
									class="bar"
									class:peak={repo.id === peakId}
									style="transform: scaleX({measureOf(repo) / globalMax})"
								></span>
							</span>
						</td>
						<td class="c-value" class:muted={importedOnly(repo)}>{valueOf(repo)}</td>
						<td class="c-mine">{@render meter(repo.share.pct, shareTooltip(repo))}</td>
					</tr>
				{/each}
			</tbody>
		{/each}

		<tbody>
			<tr>
				<td class="toggle-cell" colspan={narrow.current ? 4 : 6}>
					<button
						class="toggle"
						type="button"
						aria-expanded={expanded}
						onclick={() => (expanded = !expanded)}
					>
						{expanded ? 'Show fewer repositories' : `Show ${collapsedCount} more repositories`}
					</button>
				</td>
			</tr>
		</tbody>
	</table>
</div>

<style>
	.board-wrap {
		width: 100%;
	}

	.toolbar {
		display: flex;
		justify-content: flex-end;
		margin-bottom: 16px;
	}

	.radiogroup {
		display: inline-flex;
		border: 1px solid var(--rule-strong);
		border-radius: 2px;
	}

	.option {
		height: 30px;
		margin: 0;
		padding: 0 14px;
		border: 0;
		border-radius: 0;
		background: var(--bg);
		color: var(--ink);
		font: inherit;
		font-size: 13px;
		font-weight: 500;
		cursor: pointer;
		transition: background 120ms var(--ease);
	}

	.option + .option {
		border-left: 1px solid var(--rule-strong);
	}

	.option[aria-checked='true'] {
		background: var(--ink);
		color: var(--bg);
	}

	.board {
		width: 100%;
		table-layout: fixed;
		border-collapse: collapse;
	}

	.col-tag {
		width: 32px;
	}

	.col-months {
		width: 170px;
	}

	.col-bar {
		width: 160px;
	}

	.col-value {
		width: 96px;
	}

	.col-mine {
		width: 112px;
	}

	.board th {
		padding: 0 0 8px;
		border-bottom: 1px solid var(--rule);
		font-size: 12px;
		font-weight: 600;
		text-align: left;
		color: var(--ink-3);
	}

	.board th.c-value,
	.board th.c-mine {
		text-align: right;
	}

	.board td {
		font-size: 15px;
		vertical-align: middle;
	}

	.board .group-row th,
	.board .group-row td {
		border-top: 2px solid var(--rule-strong);
	}

	.board .group-row th {
		padding-top: 20px;
		border-bottom: 0;
	}

	.group-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 24px;
	}

	.group-name {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		font-size: 17px;
		font-weight: 600;
		line-height: 1.2;
		color: var(--ink);
	}

	.board .group-mine {
		padding-top: 20px;
		text-align: right;
	}

	.repo-row {
		height: 40px;
		transition: background 120ms var(--ease);
	}

	.repo-row:hover {
		background: var(--bg-2);
	}

	.repo-row td {
		padding: 4px 0;
		border-bottom: 1px solid var(--rule);
	}

	.repo-row td.repo-cell {
		padding-right: 16px;
	}

	.repo-name {
		display: block;
		font-weight: 500;
		line-height: 1.3;
	}

	.repo-meta {
		display: block;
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
	}

	.barbox {
		display: block;
		width: 100%;
		height: 8px;
	}

	.bar {
		display: block;
		width: 100%;
		height: 8px;
		background: var(--n2);
		transform-origin: left center;
		transition: transform 200ms var(--ease);
	}

	.bar.peak {
		background: var(--ink);
	}

	.repo-row td.c-value {
		padding-right: 16px;
		font-weight: 500;
		text-align: right;
	}

	.muted {
		color: var(--ink-3);
	}

	.repo-row td.c-mine {
		text-align: right;
	}

	.meter {
		display: inline-flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 3px;
	}

	.pct {
		font-size: 13px;
		font-weight: 600;
		line-height: 1;
	}

	.track {
		display: block;
		width: 48px;
		height: 8px;
		background: var(--n5);
	}

	.fill {
		display: block;
		height: 8px;
		background: var(--signal);
	}

	.branch {
		font-size: 13px;
		font-weight: 500;
		color: var(--ink-3);
	}

	.board td.toggle-cell {
		padding: 12px 0;
	}

	.toggle {
		margin: 0;
		padding: 0;
		border: 0;
		background: none;
		color: var(--ink);
		font: inherit;
		font-size: 15px;
		font-weight: 500;
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}

	@media (prefers-reduced-motion: reduce) {
		.bar,
		.option,
		.repo-row {
			transition: none;
		}
	}

	@media (max-width: 759px) {
		/* Tag, name, value and mine only. */
		.c-months,
		.c-bar {
			display: none;
		}

		.col-months,
		.col-bar {
			display: none;
		}

		.col-tag {
			width: 24px;
		}

		.col-value {
			width: 72px;
		}

		.col-mine {
			width: 72px;
		}

		.repo-row td.repo-cell {
			padding-right: 8px;
		}

		.repo-name {
			white-space: normal;
			overflow-wrap: anywhere;
		}

		.group-head {
			flex-direction: column;
			gap: 2px;
		}

		.board .group-row th {
			padding-top: 16px;
		}

		.board .group-mine {
			padding-top: 16px;
		}
	}
</style>
