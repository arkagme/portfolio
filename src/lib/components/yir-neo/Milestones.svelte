<script lang="ts">
	import ProgramChip from './ProgramChip.svelte';
	import type { Milestone } from '$lib/components/yir/types';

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
		<section class="month" aria-labelledby={`milestones-${month.key}`}>
			<h3 class="strip" id={`milestones-${month.key}`}>{month.label}</h3>

			<ol class="entries">
				{#each month.entries as entry (`${entry.date}-${entry.title}`)}
					<li class="entry">
						<time class="date" datetime={entry.date}>{dayMonth(entry.date)}</time>
						<span class="program"><ProgramChip group={entry.group} /></span>
						<span class="title">{entry.title}</span>
					</li>
				{/each}
			</ol>
		</section>
	{/each}
</div>

<style>
	.chronicle {
		display: flex;
		flex-direction: column;
		gap: 28px;
	}

	.strip {
		margin: 0;
		padding: 6px 12px;
		background: var(--ink);
		color: white;
		border-radius: var(--radius);
		font-size: 15px;
		font-weight: 700;
		line-height: 1.4;
	}

	.entries {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.entry {
		display: grid;
		grid-template-columns: 88px 142px minmax(0, 1fr);
		align-items: center;
		gap: 16px;
		padding: 10px 0;
		border-bottom: 2px solid var(--ink);
	}

	.date {
		font-size: 15px;
		font-weight: 700;
		line-height: 1.3;
	}

	.program {
		min-width: 0;
	}

	.title {
		font-size: 16px;
		font-weight: 500;
		line-height: 1.4;
		color: var(--ink-2);
	}

	@media (max-width: 639px) {
		.chronicle {
			gap: 24px;
		}

		.entry {
			grid-template-columns: auto minmax(0, 1fr);
			gap: 6px 10px;
			padding: 10px 0;
		}

		.date {
			font-size: 14px;
		}

		.title {
			grid-column: 1 / -1;
			font-size: 15px;
		}
	}
</style>
