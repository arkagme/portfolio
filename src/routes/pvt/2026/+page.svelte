<script lang="ts">
	import '@fontsource-variable/newsreader';
	import '@fontsource-variable/instrument-sans';
	import '@fontsource/ibm-plex-mono/400.css';
	import '@fontsource/ibm-plex-mono/500.css';

	import '$lib/components/yir/yir.css';
	import Chronicle from '$lib/components/yir/Chronicle.svelte';
	import LanguageBar from '$lib/components/yir/LanguageBar.svelte';
	import Margin from '$lib/components/yir/Margin.svelte';
	import MonthlyRhythm from '$lib/components/yir/MonthlyRhythm.svelte';
	import ProgramLanes from '$lib/components/yir/ProgramLanes.svelte';
	import Programs from '$lib/components/yir/Programs.svelte';
	import RepoLedger from '$lib/components/yir/RepoLedger.svelte';
	import SecurityLedger from '$lib/components/yir/SecurityLedger.svelte';
	import TeamShare from '$lib/components/yir/TeamShare.svelte';
	import YearCalendar from '$lib/components/yir/YearCalendar.svelte';
	import type { YearData } from '$lib/components/yir/types';

	// The data arrives from +page.server.ts (after the /pvt password check), never in the client bundle.
	let { data: pageData } = $props();
	const data = pageData.year as YearData;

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

	/** Thousands with commas, en-US grouping: 374,621. */
	function number(value: number): string {
		return value.toLocaleString('en-US');
	}

	/** "2026-10-30" -> "30 Oct" */
	function dayMonth(date: string): string {
		const [, month, day] = date.split('-').map(Number);
		return `${day} ${MONTHS[month - 1]}`;
	}

	const streakNote = `Longest run: ${data.totals.longestStreak.days} days in a row, ${dayMonth(
		data.totals.longestStreak.from
	)} to ${dayMonth(data.totals.longestStreak.to)}. ${data.totals.weekendDays} weekend days had commits.`;

	// The page is a printed object: paint the whole viewport with its paper.
	$effect(() => {
		document.body.classList.add('yir-body');

		return () => document.body.classList.remove('yir-body');
	});
</script>

<svelte:head>
	<title>2026, in commits · Arkaprava Gaine</title>
	<meta name="robots" content="noindex, nofollow, noarchive" />
	<meta name="googlebot" content="noindex, nofollow" />
	<meta name="theme-color" content="#f6f2ea" />
</svelte:head>

<div class="yir">
	<!-- SECTION A: masthead -->
	<section class="masthead yir-grid" aria-labelledby="masthead-heading">
		<div class="strip yir-col-wide">
			<a class="mono strip-home" href="/">arkagme.com</a>
			<span class="mono strip-meta">Private, not indexed · generated 26 Dec 2026</span>
		</div>

		<h1 class="yir-h1 headline yir-col-wide" id="masthead-heading">2026, in commits</h1>

		<p class="byline yir-col-wide">
			Arkaprava Gaine · software engineer on SARAL at DemocratiseResearch, IIIT Hyderabad
		</p>

		<p class="lede yir-col-main">
			Between 1 December 2025 and 26 December 2026 I made <span class="accent-figure"
				>{number(data.totals.commits)}</span
			>
			commits across {number(data.totals.repos)} repositories, on {number(data.totals.activeDays)} of
			{number(data.totals.calendarDays)} days. They add up to {number(data.totals.linesAdded)} lines of
			hand-written source, {number(data.totals.prsMerged)} merged pull requests and {number(
				data.totals.securityIssuesClosed
			)} closed security issues, most of it on SARAL. Across the {number(
				data.totals.sharedRepoCommitShare.repos
			)} team repositories I worked on, I wrote
			<span class="accent-figure">{Math.round(data.totals.sharedRepoCommitShare.pct)}%</span> of all commits.
		</p>
	</section>

	<!-- SECTION B: the year calendar, the hero figure -->
	<section class="yir-section yir-grid" aria-labelledby="calendar-heading">
		<div class="yir-col-margin">
			<Margin marker={1}>{streakNote}</Margin>
		</div>

		<h2 class="yir-h2 yir-col-main" id="calendar-heading">
			Code on {number(data.totals.activeDays)} of {number(data.totals.calendarDays)} days, with the busiest
			stretch in November
		</h2>

		<p class="yir-caption yir-col-main">
			Each dot is one day. Its area is the number of commits I authored that day. Vermilion marks
			the five busiest days.
		</p>

		<div class="yir-figure yir-col-wide">
			<YearCalendar daily={data.daily} busiest={data.busiestDays} />
		</div>
	</section>

	<!-- SECTION C: monthly rhythm -->
	<section class="yir-section yir-grid" aria-labelledby="rhythm-heading">
		<div class="yir-col-margin">
			<Margin marker={2}>
				November is the busiest month: 114 commits. December runs to the 26th.
			</Margin>
		</div>

		<h2 class="yir-h2 yir-col-main" id="rhythm-heading">
			Two peaks: February's analytics build and a November release run
		</h2>

		<p class="yir-caption yir-col-main">
			Commits per month above the line, lines of hand-written source below it.
		</p>

		<div class="yir-figure yir-col-main">
			<MonthlyRhythm monthly={data.monthly} />
		</div>
	</section>

	<!-- SECTION D: where the work went -->
	<section class="yir-section yir-grid" aria-labelledby="ledger-heading">
		<div class="yir-col-margin">
			<Margin marker={3}>
				Imported code, mirrors and copied open-source pushes ({number(data.totals.importedLines)}
				lines) are left out of the line counts.
			</Margin>
		</div>

		<h2 class="yir-h2 yir-col-main" id="ledger-heading">
			SARAL took three quarters of the commits; the rest went to four other programs
		</h2>

		<p class="yir-caption yir-col-main">
			Grouped by program. Bars show the selected measure; the strip shows activity by month.
		</p>

		<div class="yir-figure yir-col-main">
			<RepoLedger repos={data.repos} groupShare={data.groupShare} />
		</div>
	</section>

	<!-- SECTION E: share of the room -->
	<section class="yir-section yir-grid" aria-labelledby="share-heading">
		<div class="yir-col-margin">
			<Margin marker={4}>
				Bots and AI agents (claude, cursoragent, dependabot) are counted as GitHub reports them.
			</Margin>
		</div>

		<h2 class="yir-h2 yir-col-main" id="share-heading">
			Top committer on the SARAL backend, and close to sole author of three systems
		</h2>

		<p class="yir-caption yir-col-main">
			My commits (vermilion) against everyone else's on each shared repository since December 2025,
			from GitHub's contributor stats on default branches. Across these {number(
				data.totals.sharedRepoCommitShare.repos
			)} team repositories I wrote {number(data.totals.sharedRepoCommitShare.mine)} of {number(
				data.totals.sharedRepoCommitShare.total
			)}
			commits, {Math.round(data.totals.sharedRepoCommitShare.pct)}%.
		</p>

		<div class="yir-figure yir-col-main">
			<TeamShare teamShare={data.teamShare} />
		</div>
	</section>

	<!-- SECTION F: languages -->
	<section class="yir-section yir-grid" aria-labelledby="languages-heading">
		<h2 class="yir-h2 yir-col-main" id="languages-heading">
			TypeScript, Python and Go, in that order
		</h2>

		<p class="yir-caption yir-col-main">
			Hand-written source by language, {number(data.totals.linesAdded)} lines.
		</p>

		<div class="yir-figure yir-col-main">
			<LanguageBar languages={data.languages} />
		</div>
	</section>

	<!-- SECTION G: program lanes + chronicle -->
	<section class="yir-section yir-grid" aria-labelledby="lanes-heading">
		<h2 class="yir-h2 yir-col-main" id="lanes-heading">
			Five programs ran in parallel, with SARAL under all of it
		</h2>

		<p class="yir-caption yir-col-main">
			Each dot is one program in one month; its area is the commits I made there.
		</p>

		<div class="yir-figure yir-col-wide">
			<ProgramLanes repos={data.repos} groupShare={data.groupShare} milestones={data.milestones} />
		</div>

		<div class="yir-col-wide">
			<Chronicle milestones={data.milestones} />
		</div>
	</section>

	<!-- SECTION H: security -->
	<section class="yir-section yir-grid" aria-labelledby="security-heading">
		<div class="yir-col-margin">
			<Margin marker={5}>Gaps in the numbering are tracker issues I did not close.</Margin>
		</div>

		<h2 class="yir-h2 yir-col-main" id="security-heading">
			23 security issues closed in one October sprint
		</h2>

		<p class="yir-caption yir-col-main">
			Issues from the SARAL security tracker that I fixed between 7 and 26 October 2026, most with a
			scripted local check so they stay fixed.
		</p>

		<div class="yir-figure yir-col-main">
			<SecurityLedger security={data.security} totals={data.totals} />
		</div>
	</section>

	<!-- SECTION I: programs -->
	<section class="yir-section yir-grid" aria-labelledby="programs-heading">
		<h2 class="yir-h2 yir-col-main" id="programs-heading">What I built, program by program</h2>

		<div class="yir-figure yir-col-wide">
			<Programs programs={data.programs} />
		</div>
	</section>

	<!-- SECTION Z: notes, the footer -->
	<section class="yir-section notes-section yir-grid" aria-labelledby="notes-heading">
		<h2 class="yir-h2 yir-col-main" id="notes-heading">How these numbers were counted</h2>

		<ol class="notes yir-col-main">
			{#each data.notes as note}
				<li>{note}</li>
			{/each}
		</ol>

		<p class="source mono yir-col-main">
			Source: git history of {number(data.totals.repos)} repositories, authored by arkagme. Merges excluded
			({number(data.totals.mergeCommits)}).
			{number(data.totals.branchOnlyCommits)} commits live only on feature branches.
		</p>
	</section>
</div>

<style>
	.masthead {
		padding-top: 0;
	}

	.strip {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		height: 56px;
		border-bottom: 1px solid var(--rule);
	}

	.strip-home {
		color: var(--ink);
	}

	.strip-meta {
		color: var(--ink-3);
		text-align: right;
	}

	.headline {
		margin-top: 96px;
	}

	@media (max-width: 639px) {
		.headline {
			margin-top: 48px;
		}
	}

	.byline {
		margin: 16px 0 0;
		color: var(--ink-2);
		font-size: 16px;
		line-height: 1.6;
	}

	.lede {
		margin: 40px 0 0;
		max-width: 36em;
		font-family: var(--font-serif);
		font-size: 24px;
		font-weight: 400;
		line-height: 1.45;
		font-variant-numeric: lining-nums tabular-nums;
	}

	@media (max-width: 639px) {
		.lede {
			font-size: 20px;
		}
	}

	.accent-figure {
		color: var(--accent-ink);
		font-weight: 500;
	}

	.notes {
		display: grid;
		gap: 8px;
		margin: 24px 0 0;
		padding-left: 20px;
		max-width: 68ch;
		color: var(--ink-2);
		font-size: 14px;
		line-height: 1.55;
	}

	.source {
		margin: 24px 0 0;
		color: var(--ink-3);
		max-width: 68ch;
	}

	.notes-section {
		padding-bottom: 64px;
	}
</style>
