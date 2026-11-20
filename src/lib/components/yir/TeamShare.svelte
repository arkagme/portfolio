<script lang="ts">
	import Tooltip from './Tooltip.svelte';
	import type { Contributor, TeamShare } from './types';

	interface Props {
		/** Sorted by my share descending. */
		teamShare: TeamShare[];
	}

	let { teamShare }: Props = $props();

	/** Repositories outside the DemocratiseResearch organisation. */
	const OTHER_REPOS = new Set(['crumbs', 'cherrysoda']);

	const NAME_WIDTH = 240;
	/** Wide enough for "111 of 122 · 91%" at 12px mono, so the share never overflows. */
	const VALUE_WIDTH = 128;
	const GAP = 16;

	const OTHER_FILLS = ['var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)'];
	const LIGHT_FILLS = new Set(['var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)']);

	let width = $state(0);
	let plot = $state<HTMLDivElement>();

	let narrow = $derived(width > 0 && width < 720);

	/** The stacked bar spans everything but the name and the share columns. */
	let barWidth = $derived(
		width <= 0 ? 0 : narrow ? width : Math.max(0, width - NAME_WIDTH - VALUE_WIDTH - GAP * 2)
	);

	let rows = $derived([...teamShare].sort((a, b) => b.pct - a.pct));
	let mainRows = $derived(rows.filter((row) => !OTHER_REPOS.has(row.repo)));
	let otherRows = $derived(rows.filter((row) => OTHER_REPOS.has(row.repo)));

	interface Segment {
		login: string;
		commits: number;
		share: string;
		/** Run the 2px paper gap out of the segment width, so neighbours don't touch. */
		x: number;
		w: number;
		label: string | null;
		aria: string;
	}

	/** Thousands with commas, en-US grouping: 1,259. */
	function number(value: number): string {
		return value.toLocaleString('en-US');
	}

	function percentOf(commits: number, total: number): number {
		return total > 0 ? Math.round((commits / total) * 100) : 0;
	}

	function ordered(row: TeamShare): Contributor[] {
		const me = row.contributors.filter((contributor) => contributor.isMe);
		const others = row.contributors.filter((contributor) => !contributor.isMe);
		return [...me, ...others];
	}

	function segmentsOf(row: TeamShare): Segment[] {
		const contributors = ordered(row);
		const total = contributors.reduce((sum, contributor) => sum + contributor.commits, 0) || 1;
		const segments: Segment[] = [];
		let offset = 0;
		let otherIndex = 0;

		for (const contributor of contributors) {
			const share = contributor.commits / total;
			const x = offset * barWidth;
			offset += share;
			const w = Math.max(0, share * barWidth - 2);
			const fill = contributor.isMe
				? 'var(--accent)'
				: OTHER_FILLS[otherIndex++ % OTHER_FILLS.length];
			const label = `${contributor.login} ${contributor.commits}`;
			const percent = percentOf(contributor.commits, row.total);
			segments.push({
				login: contributor.login,
				commits: contributor.commits,
				share: fill,
				x,
				w,
				// Only label a segment that is wide enough, and only when the text fits.
				label: w >= 72 && label.length * 7 + 14 <= w ? label : null,
				aria: `${contributor.login} ${contributor.commits} commits, ${percent}% of ${number(
					row.total
				)}`
			});
		}

		return segments;
	}

	function textFillOf(segment: Segment): string {
		return LIGHT_FILLS.has(segment.share) ? 'var(--ink)' : 'var(--paper)';
	}

	/** Narrow segments leave contributors unnamed, so the row gets a written key. */
	function needsLegend(row: TeamShare): boolean {
		return segmentsOf(row).some((segment) => segment.label === null);
	}

	// Tooltip ---------------------------------------------------------------

	let tip = $state<{ x: number; y: number; lines: string[] } | null>(null);

	function showTip(event: PointerEvent | FocusEvent, row: TeamShare, segment: Segment) {
		if (!plot) return;
		const mark = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const frame = plot.getBoundingClientRect();
		tip = {
			x: mark.left + mark.width / 2 - frame.left,
			y: mark.top - frame.top,
			lines: [
				segment.login,
				`${segment.commits} commits · ${percentOf(segment.commits, row.total)}% of ${number(
					row.total
				)}`
			]
		};
	}

	function hideTip() {
		tip = null;
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') hideTip();
	}

	function topOther(row: TeamShare): string {
		const others = row.contributors.filter((contributor) => !contributor.isMe);
		if (!others.length) return '—';
		const top = others.reduce((best, contributor) =>
			contributor.commits > best.commits ? contributor : best
		);
		return `${top.login} (${top.commits})`;
	}
</script>

<figure class="share-figure" aria-labelledby="share-heading">
	<div class="plot" bind:this={plot} bind:clientWidth={width}>
		{#each mainRows as row (row.repo)}
			<div class="row" class:narrow>
				<span class="name">{row.name}</span>
				<div class="bar">
					<div class="band">
						{#each segmentsOf(row) as segment (segment.login)}
							<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (a segment is a focusable data mark by design) -->
							<span
								class="segment"
								style="left: {segment.x}px; width: {segment.w}px; background: {segment.share}; color: {textFillOf(
									segment
								)}"
								tabindex="0"
								role="img"
								aria-label={segment.aria}
								onpointerenter={(event) => showTip(event, row, segment)}
								onpointerleave={hideTip}
								onfocus={(event) => showTip(event, row, segment)}
								onblur={hideTip}
								onkeydown={onKeydown}
							>
								{#if segment.label}
									<span class="segment-label">{segment.label}</span>
								{/if}
							</span>
						{/each}
					</div>
					{#if needsLegend(row)}
						<p class="legend mono">
							{#each ordered(row) as contributor (contributor.login)}<span
									class="legend-entry"
									class:me={contributor.isMe}>{contributor.login} {contributor.commits}</span
								>{/each}
						</p>
					{/if}
				</div>
				<span class="value">{row.mine} of {row.total} · {Math.round(row.pct)}%</span>
			</div>
		{/each}

		{#if otherRows.length > 0}
			<h3 class="subhead">Other teams' repositories</h3>
			{#each otherRows as row (row.repo)}
				<div class="row" class:narrow>
					<span class="name">{row.name}</span>
					<div class="bar">
						<div class="band">
							{#each segmentsOf(row) as segment (segment.login)}
								<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (a segment is a focusable data mark by design) -->
								<span
									class="segment"
									style="left: {segment.x}px; width: {segment.w}px; background: {segment.share}; color: {textFillOf(
										segment
									)}"
									tabindex="0"
									role="img"
									aria-label={segment.aria}
									onpointerenter={(event) => showTip(event, row, segment)}
									onpointerleave={hideTip}
									onfocus={(event) => showTip(event, row, segment)}
									onblur={hideTip}
									onkeydown={onKeydown}
								>
									{#if segment.label}
										<span class="segment-label">{segment.label}</span>
									{/if}
								</span>
							{/each}
						</div>
						{#if needsLegend(row)}
							<p class="legend mono">
								{#each ordered(row) as contributor (contributor.login)}<span
										class="legend-entry"
										class:me={contributor.isMe}>{contributor.login} {contributor.commits}</span
									>{/each}
							</p>
						{/if}
					</div>
					<span class="value">{row.mine} of {row.total} · {Math.round(row.pct)}%</span>
				</div>
			{/each}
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
			<caption>My commits against everyone else's on each shared repository</caption>
			<thead>
				<tr>
					<th scope="col">Repository</th>
					<th scope="col">My commits</th>
					<th scope="col">Total</th>
					<th scope="col">Share</th>
					<th scope="col">Top other contributor</th>
				</tr>
			</thead>
			<tbody>
				{#each rows as row (row.repo)}
					<tr>
						<th scope="row">{row.name}</th>
						<td>{row.mine}</td>
						<td>{row.total}</td>
						<td>{Math.round(row.pct)}%</td>
						<td>{topOther(row)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	<figcaption class="sr-only">
		Each bar is one repository, split by contributor. My commits are the vermilion segment first.
	</figcaption>
</figure>

<style>
	.share-figure {
		margin: 0;
	}

	.plot {
		position: relative;
	}

	.row {
		display: grid;
		grid-template-columns: 240px minmax(0, 1fr) 128px;
		grid-template-areas: 'name bar value';
		column-gap: 16px;
		align-items: center;
		min-height: 44px;
		padding: 10px 8px;
		margin-inline: -8px;
		border-bottom: 1px solid var(--rule);
	}

	.name {
		grid-area: name;
		font-family: var(--font-sans);
		font-size: 15px;
		line-height: 1.3;
		color: var(--ink);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.bar {
		grid-area: bar;
		min-width: 0;
	}

	/* Only the segments are positioned; the key below sits in normal flow. */
	.band {
		position: relative;
		height: 24px;
	}

	.segment {
		position: absolute;
		top: 0;
		height: 24px;
		display: flex;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		white-space: nowrap;
	}

	.legend {
		margin: 4px 0 0;
		color: var(--ink-3);
		line-height: 1.5;
		white-space: normal;
	}

	.legend-entry + .legend-entry::before {
		content: '· ';
		color: var(--ink-3);
		font-weight: 400;
	}

	.legend-entry.me {
		color: var(--accent-ink);
		font-weight: 500;
	}

	.segment-label {
		font-family: var(--font-mono);
		font-size: 12px;
		font-weight: 400;
		font-variant-numeric: tabular-nums;
		letter-spacing: 0;
		pointer-events: none;
	}

	.value {
		grid-area: value;
		font-family: var(--font-mono);
		font-size: 12px;
		font-variant-numeric: tabular-nums;
		text-align: right;
		color: var(--ink-2);
		white-space: nowrap;
	}

	.subhead {
		margin: 32px 0 0;
		padding-bottom: 4px;
		font-family: var(--font-sans);
		font-size: 15px;
		font-weight: 400;
		color: var(--ink-2);
	}

	.tip-line {
		display: block;
	}

	.row.narrow {
		grid-template-columns: minmax(0, 1fr) auto;
		grid-template-areas:
			'name value'
			'bar bar';
		row-gap: 8px;
		padding: 12px 8px;
	}

	.row.narrow .name {
		white-space: normal;
	}
</style>
