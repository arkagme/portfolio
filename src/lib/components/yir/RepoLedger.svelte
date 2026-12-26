<script lang="ts">
	import { PERIOD_MONTHS } from './period';
	import Tooltip from './Tooltip.svelte';
	import type { GroupShare, Repo } from './types';

	interface Props {
		repos: Repo[];
		/** My share of each program's commits, from GitHub contributor stats. */
		groupShare: GroupShare[];
	}

	let { repos, groupShare }: Props = $props();

	type Measure = 'lines' | 'commits';

	const MEASURE_LABELS: Record<Measure, string> = {
		lines: 'Lines written',
		commits: 'Commits'
	};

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

	/** Squares in the activity strip: one per month of the period, 8px each, 3px apart. */
	const STRIP_STEP = 11;
	const STRIP_WIDTH = PERIOD_MONTHS * 8 + (PERIOD_MONTHS - 1) * 3;

	let measure = $state<Measure>('lines');
	let expanded = $state(false);

	let ledger = $state<HTMLDivElement>();
	let control = $state<HTMLDivElement>();

	interface Group {
		name: string;
		rows: Repo[];
		commits: number;
		lines: number;
		share: number | null;
	}

	let groups = $derived.by((): Group[] => {
		const map = new Map<string, Repo[]>();
		for (const repo of repos) {
			const bucket = map.get(repo.group) ?? [];
			bucket.push(repo);
			map.set(repo.group, bucket);
		}
		return [...map.entries()]
			.map(([name, rows]) => ({
				name,
				rows,
				commits: rows.reduce((sum, repo) => sum + repo.commits, 0),
				lines: rows.reduce((sum, repo) => sum + repo.linesAdded, 0),
				share: groupShare.find((entry) => entry.group === name)?.pct ?? null
			}))
			.sort((a, b) => b.lines - a.lines);
	});

	let mainGroups = $derived(
		groups
			.filter((group) => group.name !== 'Other teams' && group.name !== 'Personal')
			.map((group) => ({ ...group, rows: sortRows(group.rows) }))
	);
	let smallGroups = $derived(
		groups
			.filter((group) => group.name === 'Other teams' || group.name === 'Personal')
			.map((group) => ({ ...group, rows: sortRows(group.rows) }))
	);
	let smallCount = $derived(smallGroups.reduce((count, group) => count + group.rows.length, 0));

	let globalMax = $derived(repos.reduce((max, repo) => Math.max(max, measureOf(repo)), 0) || 1);
	let peakId = $derived(repos.find((repo) => measureOf(repo) === globalMax)?.id ?? null);

	/** Thousands with commas, en-US grouping: 68,237. */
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

	function stripFill(count: number): string {
		if (count <= 0) return 'transparent';
		if (count <= 2) return 'var(--chart-4)';
		if (count <= 6) return 'var(--chart-3)';
		if (count <= 15) return 'var(--chart-2)';
		return 'var(--chart-1)';
	}

	function shareLabel(repo: Repo): string {
		if (repo.share.pct === null) return 'branch';
		return `${Math.round(repo.share.pct)}%`;
	}

	function shareTooltip(repo: Repo): string {
		const share = repo.share;
		if (share.basis === 'solo') return 'Solo repository';
		if (share.pct === null) {
			return share.note ?? 'All of my commits are on feature branches';
		}
		const base = `${share.mine} of ${share.total} commits on this repository were mine (${Math.round(
			share.pct
		)}%)`;
		return share.note ? `${base}. ${share.note}` : base;
	}

	/**
	 * The two open-source mirrors hold imported code rather than hand-written lines,
	 * so the line measure reads "–" there instead of a misleading zero.
	 */
	function importedOnly(repo: Repo): boolean {
		return measure === 'lines' && repo.linesAdded === 0 && repo.importedLines > 0;
	}

	function valueOf(repo: Repo): string {
		return importedOnly(repo) ? '–' : number(measureOf(repo));
	}

	function importedNote(repo: Repo): string {
		return importedOnly(repo) ? ` · ${number(repo.importedLines)} imported, not counted` : '';
	}

	// Tooltip ---------------------------------------------------------------

	let tip = $state<{ x: number; y: number; lines: string[] } | null>(null);

	function showTip(event: PointerEvent | FocusEvent, lines: string[]) {
		if (!ledger) return;
		const mark = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const frame = ledger.getBoundingClientRect();
		tip = {
			x: mark.left + mark.width / 2 - frame.left,
			y: mark.top - frame.top,
			lines
		};
	}

	function hideTip() {
		tip = null;
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') hideTip();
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

<figure class="ledger-figure" aria-labelledby="ledger-heading">
	<div class="ledger" bind:this={ledger}>
		<div class="control">
			<div
				class="radiogroup"
				role="radiogroup"
				aria-label="Measure shown in the ledger"
				tabindex="-1"
				bind:this={control}
				onkeydown={onControlKey}
			>
				<button
					class="option mono"
					type="button"
					role="radio"
					aria-checked={measure === 'lines'}
					tabindex={measure === 'lines' ? 0 : -1}
					onclick={() => (measure = 'lines')}
				>
					Lines written
				</button>
				<button
					class="option mono"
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

		<div class="row column-head" aria-hidden="true">
			<span class="head-repo">Repository</span>
			<span class="head-activity">Activity by month</span>
			<span class="head-measure">{MEASURE_LABELS[measure]}</span>
			<span class="head-mine">Mine</span>
		</div>

		{#each mainGroups as group (group.name)}
			<section class="group" aria-label={group.name}>
				<div class="group-head">
					<h3 class="group-name">{group.name}</h3>
					<p class="group-meta">
						{group.rows.length} repos · {number(group.commits)} commits · {number(group.lines)} lines
						· my share
						<span class="share-accent"
							>{group.share === null ? '—' : `${Math.round(group.share)}%`}</span
						>
					</p>
				</div>

				{#each group.rows as repo (repo.id)}
					<div class="row">
						<div class="name">
							<span class="repo-name">{repo.name}</span>
							<span class="repo-meta"
								>{spanOf(repo)}{repo.branchOnlyCommits > 0
									? ` · ${repo.branchOnlyCommits} on branches`
									: ''}{importedNote(repo)}</span
							>
						</div>

						<svg class="strip" width={STRIP_WIDTH} height="8" aria-hidden="true" focusable="false">
							{#each repo.monthly as count, index (index)}
								<rect
									x={index * STRIP_STEP}
									y="0"
									width="8"
									height="8"
									fill={stripFill(count)}
									stroke={count <= 0 ? 'var(--rule)' : 'none'}
									stroke-width={count <= 0 ? 1 : 0}
								/>
							{/each}
						</svg>

						<div class="barbox" aria-hidden="true">
							<div
								class="bar"
								class:peak={repo.id === peakId}
								style="transform: scaleX({measureOf(repo) / globalMax})"
							></div>
						</div>

						<div class="value" class:muted={importedOnly(repo)}>{valueOf(repo)}</div>

						<div class="mine">
							<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (the meter is a focusable data mark by design) -->
							<span
								class="share"
								class:branch={repo.share.pct === null}
								tabindex="0"
								role="img"
								aria-label={shareTooltip(repo)}
								onpointerenter={(event) => showTip(event, [shareTooltip(repo)])}
								onpointerleave={hideTip}
								onfocus={(event) => showTip(event, [shareTooltip(repo)])}
								onblur={hideTip}
								onkeydown={onKeydown}
							>
								{#if repo.share.pct !== null}
									<span class="meter">
										<span class="meter-fill" style="width: {repo.share.pct}%"></span>
									</span>
								{/if}
								<span class="share-value">{shareLabel(repo)}</span>
							</span>
						</div>
					</div>
				{/each}
			</section>
		{/each}

		<button
			class="toggle mono"
			type="button"
			aria-expanded={expanded}
			onclick={() => (expanded = !expanded)}
		>
			{expanded ? 'Hide smaller repositories' : `Show ${smallCount} smaller repositories`}
		</button>

		{#if expanded}
			{#each smallGroups as group (group.name)}
				<section class="group" aria-label={group.name}>
					<div class="group-head">
						<h3 class="group-name">{group.name}</h3>
						<p class="group-meta">
							{group.rows.length} repos · {number(group.commits)} commits · {number(group.lines)} lines
							· my share
							<span class="share-accent"
								>{group.share === null ? '—' : `${Math.round(group.share)}%`}</span
							>
						</p>
					</div>

					{#each group.rows as repo (repo.id)}
						<div class="row">
							<div class="name">
								<span class="repo-name">{repo.name}</span>
								<span class="repo-meta"
									>{spanOf(repo)}{repo.branchOnlyCommits > 0
										? ` · ${repo.branchOnlyCommits} on branches`
										: ''}{importedNote(repo)}</span
								>
							</div>

							<svg
								class="strip"
								width={STRIP_WIDTH}
								height="8"
								aria-hidden="true"
								focusable="false"
							>
								{#each repo.monthly as count, index (index)}
									<rect
										x={index * STRIP_STEP}
										y="0"
										width="8"
										height="8"
										fill={stripFill(count)}
										stroke={count <= 0 ? 'var(--rule)' : 'none'}
										stroke-width={count <= 0 ? 1 : 0}
									/>
								{/each}
							</svg>

							<div class="barbox" aria-hidden="true">
								<div
									class="bar"
									class:peak={repo.id === peakId}
									style="transform: scaleX({measureOf(repo) / globalMax})"
								></div>
							</div>

							<div class="value" class:muted={importedOnly(repo)}>{valueOf(repo)}</div>

							<div class="mine">
								<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (the meter is a focusable data mark by design) -->
								<span
									class="share"
									class:branch={repo.share.pct === null}
									tabindex="0"
									role="img"
									aria-label={shareTooltip(repo)}
									onpointerenter={(event) => showTip(event, [shareTooltip(repo)])}
									onpointerleave={hideTip}
									onfocus={(event) => showTip(event, [shareTooltip(repo)])}
									onblur={hideTip}
									onkeydown={onKeydown}
								>
									{#if repo.share.pct !== null}
										<span class="meter">
											<span class="meter-fill" style="width: {repo.share.pct}%"></span>
										</span>
									{/if}
									<span class="share-value">{shareLabel(repo)}</span>
								</span>
							</div>
						</div>
					{/each}
				</section>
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

	<figcaption class="sr-only">
		Repositories grouped by program, ranked by {MEASURE_LABELS[measure].toLowerCase()}, with each
		repository's commits per month and my share of its commits.
	</figcaption>
</figure>

<style>
	.ledger-figure {
		margin: 0;
	}

	.ledger {
		position: relative;
		margin-top: 40px;
	}

	.control {
		display: flex;
		justify-content: flex-end;
		margin-bottom: 20px;
	}

	.radiogroup {
		display: inline-flex;
		height: 32px;
		border: 1px solid var(--rule-strong);
		border-radius: 6px;
		overflow: hidden;
	}

	.option {
		height: 100%;
		padding: 0 12px;
		border: 0;
		border-radius: 0;
		background: transparent;
		color: var(--ink-2);
		cursor: pointer;
		transition:
			background-color 150ms var(--ease),
			color 150ms var(--ease);
	}

	.option[aria-checked='true'] {
		background: var(--ink);
		color: var(--paper);
	}

	.row {
		display: grid;
		grid-template-columns: minmax(150px, 1.4fr) 140px minmax(80px, 1fr) 80px 88px;
		grid-template-areas: 'name strip bar value mine';
		column-gap: 16px;
		align-items: center;
		height: 48px;
		/* The row box is the content box: hairlines and hover paint stop at the content edges. */
		padding-inline: 8px;
		border-bottom: 1px solid var(--rule);
	}

	.row:hover {
		background: var(--paper-raised);
	}

	.column-head {
		height: 32px;
		border-bottom: 1px solid var(--rule);
		color: var(--ink-3);
		font-family: var(--font-mono);
		font-size: 12px;
		font-variant-numeric: tabular-nums;
	}

	.column-head:hover {
		background: transparent;
	}

	.head-repo {
		grid-area: name;
	}

	.head-activity {
		grid-area: strip;
	}

	.head-measure {
		grid-area: 1 / 3 / 2 / 5;
		text-align: right;
	}

	.head-mine {
		grid-area: 1 / 5 / 2 / 6;
		text-align: right;
	}

	.group-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 16px;
		padding: 32px 8px 8px;
		border-bottom: 1px solid var(--rule-strong);
	}

	.group-name {
		margin: 0;
		font-family: var(--font-serif);
		font-size: 22px;
		font-weight: 400;
		line-height: 1.2;
		letter-spacing: -0.01em;
	}

	.group-meta {
		margin: 0;
		color: var(--ink-2);
		font-family: var(--font-mono);
		font-size: 12px;
		font-variant-numeric: tabular-nums;
		text-align: right;
	}

	.share-accent {
		color: var(--accent-ink);
	}

	.name {
		grid-area: name;
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-width: 0;
	}

	.repo-name {
		font-family: var(--font-sans);
		font-size: 15px;
		line-height: 1.25;
		color: var(--ink);
	}

	.repo-meta {
		font-family: var(--font-mono);
		font-size: 12px;
		font-variant-numeric: tabular-nums;
		line-height: 1.3;
		color: var(--ink-3);
	}

	.strip {
		grid-area: strip;
		display: block;
		overflow: visible;
	}

	.barbox {
		grid-area: bar;
		height: 8px;
		min-width: 0;
	}

	.bar {
		height: 8px;
		background: var(--chart-2);
		transform-origin: left;
		transition: transform 150ms var(--ease);
	}

	.bar.peak {
		background: var(--accent);
	}

	.value {
		grid-area: value;
		font-family: var(--font-mono);
		font-size: 13px;
		font-variant-numeric: tabular-nums;
		text-align: right;
		color: var(--ink);
	}

	.value.muted {
		color: var(--ink-3);
	}

	.mine {
		grid-area: mine;
		display: flex;
		justify-content: flex-end;
		min-width: 0;
	}

	.share {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		cursor: default;
	}

	.meter {
		display: block;
		width: 40px;
		height: 6px;
		background: var(--chart-5);
		flex: none;
	}

	.meter-fill {
		display: block;
		height: 100%;
		background: var(--accent);
	}

	.share-value {
		font-family: var(--font-mono);
		font-size: 13px;
		font-variant-numeric: tabular-nums;
		color: var(--ink);
	}

	.share.branch {
		color: var(--ink-3);
	}

	.share.branch .share-value {
		color: var(--ink-3);
		font-size: 12px;
	}

	.toggle {
		margin-top: 20px;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--ink-2);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-decoration-color: var(--rule-strong);
		text-underline-offset: 3px;
		cursor: pointer;
	}

	.toggle:hover {
		text-decoration-color: var(--accent);
	}

	.tip-line {
		display: block;
	}

	@media (max-width: 719px) {
		.row {
			grid-template-columns: 140px minmax(0, 1fr) 80px;
			grid-template-areas:
				'name name mine'
				'strip bar value';
			height: auto;
			padding: 12px 8px;
			row-gap: 8px;
		}

		.column-head {
			display: none;
		}

		.group-head {
			flex-direction: column;
			align-items: flex-start;
			gap: 4px;
			padding: 24px 8px 8px;
		}

		.group-meta {
			text-align: left;
		}
	}
</style>
