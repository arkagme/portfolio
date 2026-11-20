<script lang="ts">
	import Tip from './Tip.svelte';
	import type { Contributor, TeamShare, YearTotals } from '$lib/components/yir/types';

	interface Props {
		/** Contributor stats for every shared repository. */
		teamShare: TeamShare[];
		/** The year's totals carry the programme-wide share quoted in the header. */
		totals: YearTotals;
	}

	let { teamShare, totals }: Props = $props();

	/** Repositories outside the DemocratiseResearch organisation. */
	const OTHER_REPOS = new Set(['crumbs', 'cherrysoda']);
	/** Teammate colours in data order: the signal cobalt stays reserved for me. */
	const OTHER_FILLS = ['var(--n1)', 'var(--n2)', 'var(--n3)', 'var(--n4)'];

	let rows = $derived([...teamShare].sort((a, b) => b.pct - a.pct));
	let mainRows = $derived(rows.filter((row) => !OTHER_REPOS.has(row.repo)));
	let otherRows = $derived(rows.filter((row) => OTHER_REPOS.has(row.repo)));

	let share = $derived(totals.sharedRepoCommitShare);

	/** Thousands with commas, en-US grouping: 388. */
	function number(value: number): string {
		return value.toLocaleString('en-US');
	}

	function percentOf(commits: number, total: number): number {
		return total > 0 ? Math.round((commits / total) * 100) : 0;
	}

	/** Me first, then the rest in the order GitHub reports them. */
	function ordered(row: TeamShare): Contributor[] {
		return [
			...row.contributors.filter((contributor) => contributor.isMe),
			...row.contributors.filter((contributor) => !contributor.isMe)
		];
	}

	function fillOf(contributor: Contributor, index: number): string {
		if (contributor.isMe) return 'var(--signal)';
		return OTHER_FILLS[Math.max(0, index - 1) % OTHER_FILLS.length];
	}

	function contributorTooltip(row: TeamShare, contributor: Contributor): string {
		return `${contributor.login} · ${contributor.commits} commits · ${percentOf(
			contributor.commits,
			row.total
		)}%`;
	}

	// Tooltip ---------------------------------------------------------------

	let plot = $state<HTMLDivElement>();
	let tip = $state<{ x: number; y: number; lines: string[] } | null>(null);

	function showTip(event: PointerEvent | FocusEvent, row: TeamShare, contributor: Contributor) {
		if (!plot) return;
		const mark = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const frame = plot.getBoundingClientRect();
		tip = {
			x: mark.left + mark.width / 2 - frame.left,
			y: mark.top - frame.top,
			lines: [contributorTooltip(row, contributor)]
		};
	}

	function hideTip() {
		tip = null;
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') hideTip();
	}
</script>

{#snippet shareRow(row: TeamShare)}
	<div class="row">
		<span class="name">{row.name}</span>

		<div class="body">
			<div class="bar">
				{#each ordered(row) as contributor, index (contributor.login)}
					<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (a contributor is a focusable data mark by design) -->
					<span
						class="segment"
						style="flex-grow: {contributor.commits}; background: {fillOf(contributor, index)}"
						tabindex="0"
						role="img"
						aria-label={contributorTooltip(row, contributor)}
						onpointerenter={(event) => showTip(event, row, contributor)}
						onpointerleave={hideTip}
						onfocus={(event) => showTip(event, row, contributor)}
						onblur={hideTip}
						onkeydown={onKeydown}
					></span>
				{/each}
			</div>

			<p class="key">
				{#each ordered(row) as contributor, index (contributor.login)}
					{#if index > 0}<span class="sep">{' · '}</span>{/if}
					<span class:me={contributor.isMe}>{contributor.login} {contributor.commits}</span>
				{/each}
			</p>
		</div>

		<span class="figure">
			<span class="pct">{Math.round(row.pct)}%</span>
			<span class="sw-meta">{row.mine} of {row.total}</span>
		</span>
	</div>
{/snippet}

<div class="shares" bind:this={plot}>
	{#each mainRows as row (row.repo)}
		{@render shareRow(row)}
	{/each}

	<p class="subhead">Other teams' repositories</p>

	{#each otherRows as row (row.repo)}
		{@render shareRow(row)}
	{/each}

	{#if tip}
		<Tip x={tip.x} y={tip.y} visible>
			{#each tip.lines as line}
				<span class="tip-line">{line}</span>
			{/each}
		</Tip>
	{/if}

	<p class="sr-only">
		My commits (in cobalt) against everyone else's on each shared repository: {number(share.mine)} of
		{number(share.total)} commits across {number(share.repos)} team repositories, {Math.round(
			share.pct
		)}%.
	</p>
</div>

<style>
	.shares {
		position: relative;
	}

	.row {
		display: grid;
		grid-template-columns: 260px minmax(0, 1fr) 140px;
		align-items: start;
		gap: 24px;
		padding: 12px 0;
		border-bottom: 1px solid var(--rule);
	}

	.name {
		font-size: 15px;
		font-weight: 500;
		line-height: 1.4;
	}

	.body {
		min-width: 0;
	}

	.bar {
		display: flex;
		gap: 1px;
		height: 16px;
		background: var(--bg);
	}

	.segment {
		flex-basis: 0;
		min-width: 1px;
		height: 16px;
	}

	.key {
		margin: 6px 0 0;
		font-size: 12px;
		line-height: 1.45;
		color: var(--ink-2);
	}

	.me {
		font-weight: 600;
		color: var(--signal-ink);
	}

	.sep {
		color: var(--ink-3);
	}

	.figure {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 2px;
		text-align: right;
	}

	.pct {
		font-size: 22px;
		font-weight: 600;
		line-height: 1;
		letter-spacing: -0.02em;
		color: var(--signal-ink);
	}

	.subhead {
		margin: 0;
		padding: 24px 0 8px;
		font-size: 15px;
		font-weight: 600;
		line-height: 1.4;
	}

	.tip-line {
		display: block;
	}

	@media (max-width: 759px) {
		.row {
			grid-template-columns: minmax(0, 1fr) auto;
			row-gap: 8px;
		}

		.name {
			grid-column: 1;
			grid-row: 1;
		}

		.figure {
			grid-column: 2;
			grid-row: 1;
		}

		.body {
			grid-column: 1 / -1;
			grid-row: 2;
		}
	}
</style>
