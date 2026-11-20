<script lang="ts">
	import Chip from './Chip.svelte';
	import NeoTip from './NeoTip.svelte';
	import type { Contributor, TeamShare } from '$lib/components/yir/types';

	interface Props {
		/** Contributor stats for every shared repository. */
		teamShare: TeamShare[];
	}

	let { teamShare }: Props = $props();

	/** Repositories outside the DemocratiseResearch organisation. */
	const OTHER_REPOS = new Set(['crumbs', 'cherrysoda']);
	/** Teammate fills cycle the chart palette; amber stays reserved for me. */
	const OTHER_FILLS = [
		'var(--c-blue)',
		'var(--c-green)',
		'var(--c-violet)',
		'var(--c-orange)',
		'var(--panel)'
	];

	let rows = $derived([...teamShare].sort((a, b) => b.pct - a.pct));
	let mainRows = $derived(rows.filter((row) => !OTHER_REPOS.has(row.repo)));
	let otherRows = $derived(rows.filter((row) => OTHER_REPOS.has(row.repo)));

	/** Thousands with commas, en-US grouping: 1,259. */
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
		if (contributor.isMe) return 'var(--main)';
		return OTHER_FILLS[Math.max(0, index - 1) % OTHER_FILLS.length];
	}

	function contributorTooltip(row: TeamShare, contributor: Contributor): string {
		return `${contributor.login}: ${number(contributor.commits)} commits, ${percentOf(
			contributor.commits,
			row.total
		)}% of this repository`;
	}

	function contributorLine(row: TeamShare): string {
		return ordered(row)
			.map((contributor) => `${contributor.login} ${number(contributor.commits)}`)
			.join(', ');
	}

	// Tooltip ---------------------------------------------------------------

	let plot = $state<HTMLDivElement>();
	let tip = $state<{ x: number; y: number; text: string } | null>(null);

	function showTip(event: PointerEvent | FocusEvent, row: TeamShare, contributor: Contributor) {
		if (!plot) return;
		const mark = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const frame = plot.getBoundingClientRect();
		tip = {
			x: mark.left + mark.width / 2 - frame.left,
			y: mark.top - frame.top,
			text: contributorTooltip(row, contributor)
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
			<div class="bar" role="group" aria-label={`Commits on ${row.name} by contributor`}>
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

			<div class="chips">
				{#each ordered(row) as contributor (contributor.login)}
					<Chip tone={contributor.isMe ? 'main' : 'white'}>
						{contributor.login}
						{number(contributor.commits)}
					</Chip>
				{/each}
			</div>
		</div>

		<span class="figure">
			<span class="pct">{Math.round(row.pct)}%</span>
			<span class="meta">{number(row.mine)} of {number(row.total)}</span>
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
		<NeoTip x={tip.x} y={tip.y} visible>{tip.text}</NeoTip>
	{/if}

	<div class="sr-only">
		<table>
			<caption>My commits against everyone else's on each shared repository</caption>
			<thead>
				<tr>
					<th scope="col">Repository</th>
					<th scope="col">Mine</th>
					<th scope="col">Total</th>
					<th scope="col">My share</th>
					<th scope="col">Contributors</th>
				</tr>
			</thead>
			<tbody>
				{#each rows as row (row.repo)}
					<tr>
						<th scope="row">{row.name}</th>
						<td>{row.mine}</td>
						<td>{row.total}</td>
						<td>{Math.round(row.pct)}%</td>
						<td>{contributorLine(row)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>

<style>
	.shares {
		position: relative;
	}

	.row {
		display: grid;
		grid-template-columns: 220px minmax(0, 1fr) 120px;
		align-items: start;
		gap: 24px;
		padding: 16px 0;
		border-bottom: 1px solid var(--ink);
	}

	.row:first-child {
		padding-top: 0;
	}

	.name {
		font-size: 16px;
		font-weight: 700;
		line-height: 1.35;
	}

	.body {
		min-width: 0;
	}

	.bar {
		display: flex;
		gap: 2px;
		height: 24px;
		background: var(--ink);
		border: 2px solid var(--ink);
		box-sizing: border-box;
	}

	.segment {
		flex-basis: 0;
		min-width: 2px;
		height: 100%;
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-top: 8px;
	}

	.figure {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 2px;
		text-align: right;
	}

	.pct {
		font-size: 28px;
		font-weight: 800;
		line-height: 1;
		letter-spacing: -0.02em;
	}

	.meta {
		font-size: 13px;
		font-weight: 500;
		color: var(--ink-3);
	}

	.subhead {
		margin: 0;
		padding: 28px 0 4px;
		font-size: 16px;
		font-weight: 700;
		line-height: 1.3;
	}

	@media (max-width: 759px) {
		.row {
			grid-template-columns: minmax(0, 1fr) auto;
			row-gap: 10px;
			gap: 12px;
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
