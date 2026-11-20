<script lang="ts">
	import '@fontsource-variable/dm-sans';

	import '$lib/components/yir-neo/yir-neo.css';
	import Chip from '$lib/components/yir-neo/Chip.svelte';
	import DayGrid from '$lib/components/yir-neo/DayGrid.svelte';
	import LangBar from '$lib/components/yir-neo/LangBar.svelte';
	import MethodPanel from '$lib/components/yir-neo/MethodPanel.svelte';
	import Milestones from '$lib/components/yir-neo/Milestones.svelte';
	import MonthChart from '$lib/components/yir-neo/MonthChart.svelte';
	import Panel from '$lib/components/yir-neo/Panel.svelte';
	import ProgramLanes from '$lib/components/yir-neo/ProgramLanes.svelte';
	import RepoTable from '$lib/components/yir-neo/RepoTable.svelte';
	import SecurityPanel from '$lib/components/yir-neo/SecurityPanel.svelte';
	import Segmented from '$lib/components/yir-neo/Segmented.svelte';
	import WhatIBuilt from '$lib/components/yir-neo/WhatIBuilt.svelte';
	import WhoWrote from '$lib/components/yir-neo/WhoWrote.svelte';
	import type { YearData } from '$lib/components/yir/types';

	type Measure = 'lines' | 'commits';

	// The data arrives from +page.server.ts (after the /pvt password check), never in the client bundle.
	let { data: pageData } = $props();
	const data = pageData.year as YearData;

	/** Thousands with commas, en-US grouping: 374,621. */
	function number(value: number): string {
		return value.toLocaleString('en-US');
	}

	const share = Math.round(data.totals.sharedRepoCommitShare.pct);

	let measure = $state<Measure>('lines');

	const measureOptions = [
		{ value: 'lines', label: 'Lines written' },
		{ value: 'commits', label: 'Commits' }
	];

	// The page is a printed sticker sheet: paint the whole viewport with its stock.
	$effect(() => {
		document.body.classList.add('neo-body');

		return () => document.body.classList.remove('neo-body');
	});
</script>

<svelte:head>
	<title>2026, in commits — Arkaprava Gaine</title>
	<meta name="robots" content="noindex, nofollow, noarchive" />
	<meta name="googlebot" content="noindex, nofollow" />
	<meta name="theme-color" content="gold" />
</svelte:head>

{#snippet calendarTitle()}
	<h2 id="calendar-title" class="neo-panel-title">Every day of the year</h2>
{/snippet}

{#snippet monthsTitle()}
	<h2 id="months-title" class="neo-panel-title">Month by month</h2>
{/snippet}

{#snippet repositoriesTitle()}
	<h2 id="repositories-title" class="neo-panel-title">Every repository</h2>
	<Segmented
		label="Measure shown in the repositories table"
		options={measureOptions}
		value={measure}
		onchange={(value) => (measure = value as Measure)}
	/>
{/snippet}

{#snippet shareTitle()}
	<div class="neo-head-row">
		<h2 id="share-title" class="neo-panel-title">Who wrote what</h2>
		<p class="neo-meta">
			{number(data.totals.sharedRepoCommitShare.mine)} of {number(
				data.totals.sharedRepoCommitShare.total
			)} commits on {number(data.totals.sharedRepoCommitShare.repos)} team repositories — {share}%
		</p>
	</div>
{/snippet}

{#snippet languagesTitle()}
	<div class="neo-head-row">
		<h2 id="languages-title" class="neo-panel-title">Languages</h2>
		<p class="neo-meta">{number(data.totals.linesAdded)} hand-written lines</p>
	</div>
{/snippet}

{#snippet programsTitle()}
	<h2 id="programs-title" class="neo-panel-title">Programs by month</h2>
{/snippet}

{#snippet milestonesTitle()}
	<h2 id="milestones-title" class="neo-panel-title">Milestones</h2>
{/snippet}

{#snippet securityTitle()}
	<div class="neo-head-row">
		<h2 id="security-title" class="neo-panel-title">23 security fixes</h2>
		<p class="neo-meta">7–26 Oct 2026</p>
	</div>
{/snippet}

{#snippet methodTitle()}
	<h2 id="method-title" class="neo-panel-title">How this was counted</h2>
{/snippet}

<div class="neo">
	<div class="neo-wrap">
		<nav class="navbar" aria-label="Page">
			<a class="brand" href="/">arkagme.com</a>
			<Chip>2026 · private, not indexed</Chip>
		</nav>

		<!-- SECTION A: hero, three stat stickers -->
		<section class="hero" aria-labelledby="hero-title">
			<h1 id="hero-title" class="hero-title">
				2026, in <span class="highlight">commits</span>
			</h1>

			<div class="stickers">
				<div class="sticker">
					<Panel shadow="lg">
						<div class="numeral">{number(data.totals.commits)}</div>
						<p class="sticker-label">commits, {data.period.label}</p>
					</Panel>
				</div>
				<div class="sticker">
					<Panel tone="main" shadow="lg">
						<div class="numeral">{share}%</div>
						<p class="sticker-label">
							of commits on the {number(data.totals.sharedRepoCommitShare.repos)} team repositories I
							worked on
						</p>
					</Panel>
				</div>
				<div class="sticker">
					<Panel shadow="lg">
						<div class="numeral">
							{number(data.totals.activeDays)}<span class="of"
								>/{number(data.totals.calendarDays)}</span
							>
						</div>
						<p class="sticker-label">days with at least one commit</p>
					</Panel>
				</div>
			</div>
		</section>

		<!-- SECTION B: every day of the year -->
		<section class="neo-section" aria-labelledby="calendar-title">
			<Panel title={calendarTitle}>
				<DayGrid daily={data.daily} busiest={data.busiestDays} />
			</Panel>
		</section>

		<!-- SECTION C: monthly rhythm -->
		<section class="neo-section" aria-labelledby="months-title">
			<Panel title={monthsTitle}>
				<MonthChart monthly={data.monthly} />
			</Panel>
		</section>

		<!-- SECTION D: repositories -->
		<section class="neo-section" aria-labelledby="repositories-title">
			<Panel title={repositoriesTitle}>
				<RepoTable repos={data.repos} groupShare={data.groupShare} {measure} />
			</Panel>
		</section>

		<!-- SECTION E: who wrote what -->
		<section class="neo-section" aria-labelledby="share-title">
			<Panel title={shareTitle}>
				<WhoWrote teamShare={data.teamShare} />
			</Panel>
		</section>

		<!-- SECTION F: languages -->
		<section class="neo-section" aria-labelledby="languages-title">
			<Panel title={languagesTitle}>
				<LangBar languages={data.languages} />
			</Panel>
		</section>

		<!-- SECTION G: programs by month -->
		<section class="neo-section" aria-labelledby="programs-title">
			<Panel title={programsTitle}>
				<ProgramLanes
					repos={data.repos}
					groupShare={data.groupShare}
					milestones={data.milestones}
				/>
			</Panel>
		</section>

		<!-- SECTION H: milestones -->
		<section class="neo-section" aria-labelledby="milestones-title">
			<Panel title={milestonesTitle}>
				<Milestones milestones={data.milestones} />
			</Panel>
		</section>

		<!-- SECTION I: security -->
		<section class="neo-section" aria-labelledby="security-title">
			<Panel title={securityTitle}>
				<SecurityPanel security={data.security} />
			</Panel>
		</section>

		<!-- SECTION J: what I built -->
		<section class="neo-section" aria-labelledby="built-title">
			<h2 id="built-title" class="sr-only">What I built</h2>
			<WhatIBuilt programs={data.programs} repos={data.repos} groupShare={data.groupShare} />
		</section>

		<!-- SECTION K: method -->
		<section class="neo-section" aria-labelledby="method-title">
			<Panel title={methodTitle}>
				<MethodPanel notes={data.notes} totals={data.totals} />
			</Panel>
		</section>
	</div>
</div>

<style>
	.navbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		height: 56px;
		margin-top: 20px;
		padding: 0 20px;
		background: var(--panel);
		border: var(--border);
		border-radius: var(--radius);
		box-shadow: var(--shadow);
	}

	.navbar .brand {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 38px;
		padding: 0 14px;
		background: var(--main);
		color: var(--ink);
		border: var(--border);
		border-radius: var(--radius);
		box-shadow: var(--shadow);
		font-size: 14px;
		font-weight: 700;
		line-height: 1.2;
		text-decoration: none;
		transition:
			transform 100ms ease-out,
			box-shadow 100ms ease-out;
	}

	.navbar .brand:hover,
	.navbar .brand:active {
		transform: translate(4px, 4px);
		box-shadow: none;
	}

	.hero {
		margin-top: 56px;
	}

	.hero-title {
		margin: 0 0 44px;
		font-size: 48px;
		font-weight: 800;
		line-height: 1.15;
		letter-spacing: -0.02em;
	}

	.highlight {
		display: inline-block;
		padding: 0 8px;
		background: var(--main);
		border: var(--border);
		border-radius: var(--radius);
		transform: rotate(-1.5deg);
	}

	.stickers {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		align-items: start;
		gap: 32px;
		padding: 4px 8px 8px 0;
	}

	.sticker:nth-child(1) {
		transform: rotate(-2deg);
	}

	.sticker:nth-child(2) {
		transform: rotate(1.5deg);
	}

	.sticker:nth-child(3) {
		transform: rotate(-1deg);
	}

	.numeral {
		font-size: clamp(52px, 6vw, 92px);
		font-weight: 800;
		line-height: 0.9;
		letter-spacing: -0.04em;
		white-space: nowrap;
	}

	.of {
		font-size: 0.45em;
		letter-spacing: -0.02em;
	}

	.sticker-label {
		margin: 14px 0 0;
		font-size: 16px;
		font-weight: 600;
		line-height: 1.35;
	}

	@media (max-width: 639px) {
		.navbar {
			margin-top: 12px;
			padding: 0 12px;
			gap: 8px;
		}

		.navbar .brand {
			padding: 0 10px;
		}

		.hero {
			margin-top: 40px;
		}

		.hero-title {
			margin-bottom: 32px;
			font-size: 36px;
		}

		.stickers {
			grid-template-columns: minmax(0, 1fr);
			gap: 28px;
		}

		/* Stacked stickers keep only a hint of the rotation. */
		.sticker:nth-child(1) {
			transform: rotate(-1deg);
		}

		.sticker:nth-child(2) {
			transform: rotate(1deg);
		}

		.sticker:nth-child(3) {
			transform: rotate(-1deg);
		}

		.sticker-label {
			font-size: 15px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.navbar .brand {
			transition: none;
		}
	}
</style>
