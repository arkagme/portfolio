<script lang="ts">
	import Panel from './Panel.svelte';
	import ProgramChip from './ProgramChip.svelte';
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

	/** The chip on a program's panel: research reads as "Other teams". */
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
		/** The combined other-teams-and-personal panel quotes commits, not a share. */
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
			<Panel>
				<div class="grid">
					<div class="left">
						<h3 class="sr-only" id={`program-${block.program.id}`}>{block.program.name}</h3>

						<span class="big-chip"><ProgramChip group={block.tag} /></span>

						<div class="stats">
							<div class="stat">
								<span class="stat-value">{number(block.figures.commits)}</span>
								<span class="stat-label">commits</span>
							</div>

							<div class="stat main">
								{#if block.figures.split}
									<span class="stat-value"
										>{number(block.figures.split.personal)} / {number(
											block.figures.split.other
										)}</span
									>
									<span class="stat-label">commits in personal / other-team repos</span>
								{:else}
									<span class="stat-value"
										>{block.figures.pct === null ? '—' : `${block.figures.pct}%`}</span
									>
									<span class="stat-label">my share</span>
								{/if}
							</div>

							<div class="stat">
								<span class="stat-value">{number(block.figures.lines)}</span>
								<span class="stat-label">lines written</span>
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
			</Panel>
		</section>
	{/each}

	<div class="closing">
		<Panel tone="main">
			<p class="thanks">Built with a lot of help from the people named above. Thank you.</p>
		</Panel>
	</div>
</div>

<style>
	.programs {
		display: flex;
		flex-direction: column;
		gap: 32px;
	}

	.grid {
		display: grid;
		grid-template-columns: 280px minmax(0, 1fr);
		align-items: start;
		gap: 40px;
	}

	.left {
		min-width: 0;
	}

	.big-chip {
		display: inline-block;
	}

	.big-chip :global(.chip) {
		padding: 4px 12px;
		font-size: 20px;
		font-weight: 600;
		line-height: 1.3;
	}

	.stats {
		display: flex;
		flex-direction: column;
		gap: 10px;
		margin-top: 20px;
	}

	.stat {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: 10px 12px;
		border: var(--border);
		border-radius: var(--radius);
	}

	.stat.main {
		background: var(--main);
	}

	.stat-value {
		font-size: 22px;
		font-weight: 800;
		line-height: 1.15;
		letter-spacing: -0.02em;
	}

	.stat-label {
		font-size: 13px;
		font-weight: 500;
		line-height: 1.3;
		color: var(--ink-3);
	}

	.stat.main .stat-label {
		color: var(--ink);
	}

	.right {
		min-width: 0;
	}

	.lede {
		margin: 0;
		max-width: 42em;
		font-size: 22px;
		font-weight: 700;
		line-height: 1.35;
		letter-spacing: -0.01em;
	}

	.points {
		margin: 20px 0 0;
		padding: 0;
		list-style: none;
	}

	.point {
		padding: 12px 0;
		border-top: 2px solid var(--ink);
		font-size: 16px;
		font-weight: 500;
		line-height: 1.55;
		color: var(--ink-2);
	}

	.point:last-child {
		padding-bottom: 0;
	}

	.closing {
		margin-top: 8px;
		transform: rotate(1deg);
	}

	.thanks {
		margin: 0;
		font-size: 20px;
		font-weight: 700;
		line-height: 1.4;
	}

	@media (max-width: 899px) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
			gap: 24px;
		}
	}

	@media (max-width: 639px) {
		.lede {
			font-size: 19px;
		}

		.point {
			font-size: 15px;
		}

		.closing {
			transform: none;
		}

		.thanks {
			font-size: 18px;
		}
	}
</style>
