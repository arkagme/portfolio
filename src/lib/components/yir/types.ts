/**
 * Shape of `src/lib/data/year-2026.json`, the hand-audited git history for
 * the period defined in `period.ts`. See `.plan/design.md` for provenance.
 */

export interface YearPeriod {
	start: string;
	end: string;
	label: string;
}

export interface YearAuthor {
	login: string;
	name: string;
}

export interface LongestStreak {
	days: number;
	from: string;
	to: string;
}

/** My commits against everyone else's on shared repositories. */
export interface SharedRepoCommitShare {
	mine: number;
	total: number;
	pct: number;
	repos: number;
	scope: string;
}

export interface YearTotals {
	commits: number;
	mergeCommits: number;
	repos: number;
	activeDays: number;
	calendarDays: number;
	weekendDays: number;
	longestStreak: LongestStreak;
	linesAdded: number;
	linesRemoved: number;
	docsAdded: number;
	importedLines: number;
	prsOpened: number;
	prsMerged: number;
	branchOnlyCommits: number;
	securityIssuesClosed: number;
	sharedRepoCommitShare: SharedRepoCommitShare;
}

/** A single day of the calendar. `date` is `YYYY-MM-DD`. */
export interface DayCount {
	date: string;
	commits: number;
}

export interface MonthCount {
	/** `YYYY-MM` */
	month: string;
	commits: number;
	linesAdded: number;
}

export interface LanguageCount {
	name: string;
	lines: number;
}

export type RepoGroup = 'SARAL' | 'AnumAPI' | 'AI-PMU' | 'Pragyan' | 'Other teams' | 'Personal';

/**
 * My share of a repository's commits since December 2025, from GitHub
 * contributor stats. `pct` is null when my work is only on feature branches.
 */
export interface RepoShare {
	mine: number;
	total: number;
	pct: number | null;
	basis: 'team' | 'solo' | 'branches';
	note: string | null;
}

export interface Repo {
	id: string;
	name: string;
	group: RepoGroup;
	commits: number;
	linesAdded: number;
	linesRemoved: number;
	docsAdded: number;
	importedLines: number;
	activeDays: number;
	first: string;
	last: string;
	branchOnlyCommits: number;
	/** One entry per month of the period. */
	monthly: number[];
	share: RepoShare;
}

/** My share of the commits across one program's shared repositories. */
export interface GroupShare {
	group: string;
	mine: number;
	total: number;
	pct: number;
}

export interface Contributor {
	login: string;
	commits: number;
	isMe: boolean;
}

export interface TeamShare {
	repo: string;
	name: string;
	total: number;
	contributors: Contributor[];
	mine: number;
	pct: number;
}

export interface SecurityIssue {
	id: string;
	title: string;
}

export interface Milestone {
	date: string;
	group: RepoGroup;
	title: string;
}

export interface Program {
	id: string;
	name: string;
	lede: string;
	points: string[];
}

export interface YearData {
	period: YearPeriod;
	author: YearAuthor;
	totals: YearTotals;
	/** The five busiest days, sorted by commits descending. */
	busiestDays: DayCount[];
	/** One entry per day of the period, sorted ascending. */
	daily: DayCount[];
	/** One entry per month of the period, in time order. */
	monthly: MonthCount[];
	languages: LanguageCount[];
	repos: Repo[];
	teamShare: TeamShare[];
	groupShare: GroupShare[];
	security: SecurityIssue[];
	milestones: Milestone[];
	notes: string[];
	programs: Program[];
}
