<script lang="ts">
	import '@fontsource-variable/archivo/wdth.css';

	import '$lib/components/yir-swiss/yir-swiss.css';
	import Chronicle from '$lib/components/yir-swiss/Chronicle.svelte';
	import DeparturesBoard from '$lib/components/yir-swiss/DeparturesBoard.svelte';
	import LanguageRow from '$lib/components/yir-swiss/LanguageRow.svelte';
	import MonthBars from '$lib/components/yir-swiss/MonthBars.svelte';
	import ProgramBlocks from '$lib/components/yir-swiss/ProgramBlocks.svelte';
	import SecurityStrip from '$lib/components/yir-swiss/SecurityStrip.svelte';
	import ShareBoard from '$lib/components/yir-swiss/ShareBoard.svelte';
	import SquareCalendar from '$lib/components/yir-swiss/SquareCalendar.svelte';
	import Timetable from '$lib/components/yir-swiss/Timetable.svelte';
	import type { YearData } from '$lib/components/yir/types';

	// The data arrives from +page.server.ts (after the /pvt password check), never in the client bundle.
	let { data: pageData } = $props();
	const data = pageData.year as YearData;

	/** Thousands with commas, en-US grouping: 374,621. */
	function number(value: number): string {
		return value.toLocaleString('en-US');
	}

	const share = Math.round(data.totals.sharedRepoCommitShare.pct);
	/** Thirty repositories across six programs. */
	const programCount = new Set(data.repos.map((repo) => repo.group)).size;

	// The page is a printed timetable: paint the whole viewport with its stock.
	$effect(() => {
		document.body.classList.add('sw-body');

		return () => document.body.classList.remove('sw-body');
	});
</script>

<svelte:head>
	<title>2026 in commits — Arkaprava Gaine</title>
	<meta name="robots" content="noindex, nofollow, noarchive" />
	<meta name="googlebot" content="noindex, nofollow" />
	<meta name="theme-color" content="white" />
</svelte:head>

<div class="sw">
	<div class="sw-wrap">
		<h1 class="sr-only">2026 in commits</h1>

		<div class="bar">
			<a class="bar-home" href="/">arkagme.com</a>
			<span class="sw-meta">2026 · private, not indexed</span>
		</div>
		<div class="sw-rule"></div>

		<!-- SECTION A: hero, three figures over the year calendar -->
		<section class="hero" aria-label="The year in figures">
			<div class="figures">
				<figure class="figure">
					<div class="numeral">{number(data.totals.commits)}</div>
					<figcaption class="figure-label">
						commits, <span class="date">1&nbsp;Dec&nbsp;2025&nbsp;–&nbsp;20&nbsp;Nov&nbsp;2026</span
						>
					</figcaption>
				</figure>
				<figure class="figure">
					<div class="numeral signal">{share}%</div>
					<figcaption class="figure-label">
						of all commits on the {number(data.totals.sharedRepoCommitShare.repos)} team repositories
						I worked on
					</figcaption>
				</figure>
				<figure class="figure">
					<div class="numeral">
						{number(data.totals.activeDays)}<span class="of"
							>/{number(data.totals.calendarDays)}</span
						>
					</div>
					<figcaption class="figure-label">days with at least one commit</figcaption>
				</figure>
			</div>

			<div class="calendar-col">
				<SquareCalendar daily={data.daily} busiest={data.busiestDays} />
			</div>

			<div class="hero-foot">
				<div class="sw-rule"></div>
				<p class="hero-line">
					Arkaprava Gaine · software engineer, SARAL · DemocratiseResearch, IIIT Hyderabad ·
					{number(data.totals.commits)} commits across {number(data.totals.repos)} repositories, {number(
						data.totals.linesAdded
					)} lines of hand-written source, {number(data.totals.prsMerged)} merged pull requests
				</p>
			</div>
		</section>

		<!-- SECTION B: monthly rhythm -->
		<section class="sw-section" aria-labelledby="rhythm-heading">
			<div class="sw-rule"></div>
			<div class="sw-head">
				<h2 id="rhythm-heading">Monthly rhythm</h2>
				<p class="sw-meta">Peak: November, 106 commits in 20 days</p>
			</div>

			<MonthBars monthly={data.monthly} />
		</section>

		<!-- SECTION C: repositories, the departures board -->
		<section class="sw-section" aria-labelledby="repositories-heading">
			<div class="sw-rule"></div>
			<div class="sw-head">
				<h2 id="repositories-heading">Repositories</h2>
				<p class="sw-meta">
					{number(data.totals.repos)} repositories · {programCount} programs · {number(
						data.totals.linesAdded
					)} lines
				</p>
			</div>

			<DeparturesBoard repos={data.repos} groupShare={data.groupShare} />
		</section>

		<!-- SECTION D: my share of the team repositories -->
		<section class="sw-section" aria-labelledby="share-heading">
			<div class="sw-rule"></div>
			<div class="sw-head">
				<h2 id="share-heading">Who wrote what</h2>
				<p class="sw-meta">
					{number(data.totals.sharedRepoCommitShare.mine)} of {number(
						data.totals.sharedRepoCommitShare.total
					)} commits on {number(data.totals.sharedRepoCommitShare.repos)} team repositories — {share}%
				</p>
			</div>

			<ShareBoard teamShare={data.teamShare} totals={data.totals} />
		</section>

		<!-- SECTION E: languages -->
		<section class="sw-section" aria-labelledby="languages-heading">
			<div class="sw-rule"></div>
			<div class="sw-head">
				<h2 id="languages-heading">Languages</h2>
				<p class="sw-meta">{number(data.totals.linesAdded)} hand-written lines</p>
			</div>

			<LanguageRow languages={data.languages} />
		</section>

		<!-- SECTION F: programs by month, then the chronicle -->
		<section class="sw-section" aria-labelledby="timetable-heading">
			<div class="sw-rule"></div>
			<div class="sw-head">
				<h2 id="timetable-heading">Programs by month</h2>
				<p class="sw-meta">SARAL ran all 12 months</p>
			</div>

			<Timetable repos={data.repos} groupShare={data.groupShare} milestones={data.milestones} />
			<Chronicle milestones={data.milestones} />
		</section>

		<!-- SECTION G: security -->
		<section class="sw-section" aria-labelledby="security-heading">
			<div class="sw-rule"></div>
			<div class="sw-head">
				<h2 id="security-heading">Security</h2>
				<p class="sw-meta">{number(data.security.length)} tracker issues closed, 7–26 Oct 2026</p>
			</div>

			<SecurityStrip security={data.security} />
		</section>

		<!-- SECTION H: the programs in words -->
		<section class="sw-section" aria-labelledby="programs-heading">
			<div class="sw-rule"></div>
			<div class="sw-head">
				<h2 id="programs-heading">What I built</h2>
				<p class="sw-meta">{data.programs.length} programs</p>
			</div>

			<ProgramBlocks programs={data.programs} repos={data.repos} groupShare={data.groupShare} />
		</section>

		<!-- SECTION Z: method, the footer -->
		<section class="sw-section notes" aria-labelledby="notes-heading">
			<div class="sw-rule"></div>
			<div class="sw-head">
				<h2 id="notes-heading">Method</h2>
				<p class="sw-meta">Generated 20 Nov 2026 from git history</p>
			</div>

			<div class="sw-grid">
				<ol class="notes-list">
					{#each data.notes as note}
						<li>{note}</li>
					{/each}
				</ol>

				<div class="notes-facts sw-meta">
					<p>Merges excluded: {number(data.totals.mergeCommits)}</p>
					<p>Commits only on feature branches: {number(data.totals.branchOnlyCommits)}</p>
					<p>Imported lines not counted: {number(data.totals.importedLines)}</p>
				</div>
			</div>
		</section>
	</div>
</div>

<style>
	.bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		height: 48px;
		font-size: 15px;
	}

	.bar-home {
		font-weight: 500;
	}

	.hero {
		padding-top: 48px;
	}

	/* One row across the full content width: three figures, four columns each. */
	.figures {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 24px;
		align-items: start;
	}

	.calendar-col {
		margin-top: 48px;
	}

	.figure {
		margin: 0;
	}

	.numeral {
		font-size: clamp(80px, 10vw, 152px);
		font-weight: 600;
		line-height: 0.85;
		letter-spacing: -0.045em;
		font-variation-settings: 'wdth' 112;
		color: var(--ink);
	}

	.numeral.signal {
		color: var(--signal-ink);
	}

	.of {
		font-size: 0.45em;
		font-weight: 500;
		letter-spacing: 0;
		color: var(--ink-3);
	}

	.figure-label {
		margin-top: 10px;
		max-width: 26ch;
		font-size: 15px;
		font-weight: 500;
		color: var(--ink-2);
	}

	.date {
		white-space: nowrap;
	}

	.hero-foot {
		margin-top: 48px;
	}

	.hero-line {
		margin: 12px 0 0;
		font-size: 15px;
		color: var(--ink-2);
	}

	.notes {
		padding-bottom: 96px;
	}

	.notes-list {
		grid-column: 1 / 9;
		display: grid;
		gap: 8px;
		margin: 0;
		padding-left: 20px;
		list-style: decimal;
		font-size: 14px;
		color: var(--ink-2);
	}

	.notes-list li::marker {
		color: var(--ink-3);
	}

	.notes-facts {
		grid-column: 9 / 13;
		display: grid;
		align-content: start;
		gap: 4px;
	}

	.notes-facts p {
		margin: 0;
	}

	@media (max-width: 899px) {
		.notes-list,
		.notes-facts {
			grid-column: 1 / -1;
		}

		/* The figures stay a three-column row, smaller. */
		.figures {
			gap: 16px;
		}

		.figure {
			min-width: 0;
		}

		.numeral {
			font-size: clamp(40px, 12vw, 64px);
			letter-spacing: -0.04em;
		}

		.figure-label {
			font-size: 12px;
		}

		.notes-facts {
			margin-top: 24px;
		}
	}

	/* Tablet: the three figures stay a row, and the date may break. */
	@media (min-width: 640px) and (max-width: 899px) {
		.date {
			white-space: normal;
		}
	}

	/* Phone: the figures become three stacked rows, numeral beside its label. */
	@media (max-width: 639px) {
		.figures {
			grid-template-columns: minmax(0, 1fr);
			gap: 16px;
		}

		.figure {
			display: grid;
			grid-template-columns: auto minmax(0, 1fr);
			align-items: end;
			gap: 16px;
			padding-bottom: 16px;
			border-bottom: 1px solid var(--rule);
		}

		.figure:last-child {
			padding-bottom: 0;
			border-bottom: 0;
		}

		.numeral {
			font-size: clamp(48px, 15vw, 64px);
		}

		.figure-label {
			align-self: end;
			margin-top: 0;
			padding-bottom: 6px;
			font-size: 13px;
		}
	}
</style>
