<script lang="ts">
	import RouteTag from './RouteTag.svelte';
	import type { GroupShare, Program, Repo, RepoGroup } from '$lib/components/yir/types';

	interface Props {
		/** The five programs, largest first. */
		programs: Program[];
		/** Every repository in the year; the figures sum the program's groups. */
		repos: Repo[];
		/** My share of each program's commits, from GitHub contributor stats. */
		groupShare: GroupShare[];
	}

	let { programs, repos, groupShare }: Props = $props();

	/** Research combines the two umbrella groups the data keeps apart. */
	const GROUPS: Record<string, RepoGroup[]> = {
		saral: ['SARAL'],
		anumapi: ['AnumAPI'],
		aipmu: ['AI-PMU'],
		pragyan: ['Pragyan'],
		research: ['Other teams', 'Personal']
	};

	/** The tag on a program's block: research reads as "Other teams". */
	const TAGS: Record<string, RepoGroup> = {
		saral: 'SARAL',
		anumapi: 'AnumAPI',
		aipmu: 'AI-PMU',
		pragyan: 'Pragyan',
		research: 'Other teams'
	};

	interface Figures {
		commits: number;
		lines: number;
		pct: number | null;
		/** The combined other-teams-and-personal block quotes commits, not a share. */
		split: { personal: number; other: number } | null;
	}

	function figuresOf(program: Program): Figures {
		const groups = GROUPS[program.id] ?? [];
		const rows = repos.filter((repo) => groups.includes(repo.group));
		const shares = groupShare.filter((entry) => groups.includes(entry.group as RepoGroup));
		const mine = shares.reduce((sum, entry) => sum + entry.mine, 0);
		const total = shares.reduce((sum, entry) => sum + entry.total, 0);
		const commitsIn = (group: RepoGroup) =>
			rows.filter((repo) => repo.group === group).reduce((sum, repo) => sum + repo.commits, 0);
		return {
			commits: rows.reduce((sum, repo) => sum + repo.commits, 0),
			lines: rows.reduce((sum, repo) => sum + repo.linesAdded, 0),
			pct: total > 0 ? Math.round((mine / total) * 100) : null,
			split:
				groups.includes('Personal') && groups.includes('Other teams')
					? { personal: commitsIn('Personal'), other: commitsIn('Other teams') }
					: null
		};
	}

	let blocks = $derived(
		programs.map((program) => ({
			program,
			tag: TAGS[program.id] ?? 'Other teams',
			figures: figuresOf(program)
		}))
	);

	/** Thousands with commas, en-US grouping: 183,639. */
	function number(value: number): string {
		return value.toLocaleString('en-US');
	}
</script>

<div class="programs">
	{#each blocks as block (block.program.id)}
		<section class="program" aria-labelledby={`program-${block.program.id}`}>
			<div class="sw-grid">
				<div class="left">
					<div class="name">
						<RouteTag group={block.tag} size="md" />
						<h3 id={`program-${block.program.id}`}>{block.program.name}</h3>
					</div>

					<div class="figures">
						<div class="figure">
							<span class="value">{number(block.figures.commits)}</span>
							<span class="sw-meta">commits</span>
						</div>
						<div class="figure">
							{#if block.figures.split}
								<span class="value signal"
									>{number(block.figures.split.personal)} / {number(
										block.figures.split.other
									)}</span
								>
								<span class="sw-meta">commits in personal / other-team repos</span>
							{:else}
								<span class="value signal"
									>{block.figures.pct === null ? '—' : `${block.figures.pct}%`}</span
								>
								<span class="sw-meta">my share</span>
							{/if}
						</div>
						<div class="figure">
							<span class="value">{number(block.figures.lines)}</span>
							<span class="sw-meta">lines written</span>
						</div>
					</div>
				</div>

				<div class="right">
					<p class="lede">{block.program.lede}</p>

					<ul class="points">
						{#each block.program.points as point, index (index)}
							<li class="point">{point}</li>
						{/each}
					</ul>
				</div>
			</div>
		</section>
	{/each}

	<p class="closing">Built with a lot of help from the people named above. Thank you.</p>
</div>

<style>
	.program {
		padding-top: 32px;
		border-top: 2px solid var(--rule-strong);
	}

	.program + .program {
		margin-top: 48px;
	}

	.left {
		grid-column: 1 / 5;
		min-width: 0;
	}

	.right {
		grid-column: 5 / 13;
		min-width: 0;
	}

	.name {
		display: flex;
		align-items: center;
		gap: 12px;
	}

	.name h3 {
		margin: 0;
		font-size: 28px;
		font-weight: 600;
		line-height: 1.1;
		letter-spacing: -0.02em;
	}

	.figures {
		display: grid;
		gap: 16px;
		margin-top: 24px;
	}

	.figure {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.value {
		font-size: 32px;
		font-weight: 600;
		line-height: 1.1;
		letter-spacing: -0.02em;
	}

	.value.signal {
		color: var(--signal-ink);
	}

	.lede {
		margin: 0;
		max-width: 40em;
		font-size: 20px;
		font-weight: 500;
		line-height: 1.4;
		color: var(--ink);
	}

	.points {
		margin: 16px 0 0;
		padding: 0;
		list-style: none;
	}

	.point {
		padding: 12px 0;
		font-size: 15px;
		line-height: 1.55;
		color: var(--ink-2);
	}

	.point + .point {
		border-top: 1px solid var(--rule);
	}

	.closing {
		margin: 48px 0 0;
		font-size: 17px;
		font-weight: 500;
		line-height: 1.4;
		color: var(--ink-2);
	}

	@media (max-width: 899px) {
		.left,
		.right {
			grid-column: 1 / -1;
		}

		.right {
			margin-top: 24px;
		}
	}
</style>
