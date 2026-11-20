<script lang="ts">
	import type { Milestone } from './types';

	interface Props {
		/** All 32 dated events of the year, ascending. */
		milestones: Milestone[];
	}

	let { milestones }: Props = $props();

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
	const MONTHS_FULL = [
		'January',
		'February',
		'March',
		'April',
		'May',
		'June',
		'July',
		'August',
		'September',
		'October',
		'November',
		'December'
	];

	interface Month {
		key: string;
		label: string;
		entries: Milestone[];
	}

	/** Grouped by calendar month, keeping the chronological order of the data. */
	let months = $derived.by((): Month[] => {
		const out: Month[] = [];
		for (const milestone of milestones) {
			const key = milestone.date.slice(0, 7);
			const last = out[out.length - 1];
			if (last && last.key === key) {
				last.entries.push(milestone);
				continue;
			}
			const [year, month] = key.split('-').map(Number);
			out.push({
				key,
				label: `${MONTHS_FULL[month - 1]} ${year}`,
				entries: [milestone]
			});
		}
		return out;
	});

	/** "2026-04-12" -> "12 Apr" */
	function dayMonth(date: string): string {
		const [, month, day] = date.split('-').map(Number);
		return `${day} ${MONTHS[month - 1]}`;
	}
</script>

<div class="chronicle">
	{#each months as month (month.key)}
		<section class="month">
			<h3 class="month-name">{month.label}</h3>

			<ol class="entries">
				{#each month.entries as entry (`${entry.date}-${entry.title}`)}
					<li class="entry">
						<span class="date mono">{dayMonth(entry.date)}</span>
						<span class="program">
							<span class="dot" class:saral={entry.group === 'SARAL'}></span>{entry.group}
						</span>
						<span class="title">{entry.title}</span>
					</li>
				{/each}
			</ol>
		</section>
	{/each}
</div>

<style>
	.chronicle {
		margin-top: 48px;
	}

	/* The month name takes columns 1-3 on the page's 12-column measure. */
	.month {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		column-gap: 24px;
		align-items: start;
	}

	.month + .month {
		margin-top: 32px;
	}

	.month-name {
		grid-column: 1 / 4;
		margin: 0;
		padding-top: 6px;
		font-family: var(--font-serif);
		font-size: 20px;
		font-weight: 400;
		font-variant-numeric: lining-nums tabular-nums;
		line-height: 1.2;
		letter-spacing: -0.01em;
		color: var(--ink);
	}

	.entries {
		grid-column: 4 / 13;
		min-width: 0;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.entry {
		display: grid;
		grid-template-columns: 64px 88px minmax(0, 1fr);
		align-items: baseline;
		min-height: 40px;
		padding: 8px 0;
	}

	.entry + .entry {
		border-top: 1px solid var(--rule);
	}

	.date {
		color: var(--ink-3);
		line-height: 1.5;
	}

	.program {
		display: flex;
		align-items: center;
		gap: 6px;
		font-family: var(--font-mono);
		font-size: 12px;
		font-weight: 400;
		font-variant-numeric: tabular-nums;
		line-height: 1.5;
		letter-spacing: 0;
		color: var(--ink-2);
		white-space: nowrap;
		overflow: hidden;
	}

	.dot {
		flex: none;
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--chart-3);
	}

	.dot.saral {
		background: var(--accent);
	}

	.title {
		min-width: 0;
		font-family: var(--font-sans);
		font-size: 16px;
		line-height: 1.45;
		color: var(--ink);
	}

	@media (max-width: 719px) {
		.month {
			display: block;
		}

		.month + .month {
			margin-top: 24px;
		}

		.month-name {
			padding-top: 0;
			margin-bottom: 4px;
		}

		.entry {
			grid-template-columns: 64px minmax(0, 1fr);
			row-gap: 2px;
		}

		.title {
			grid-column: 1 / -1;
		}
	}
</style>
