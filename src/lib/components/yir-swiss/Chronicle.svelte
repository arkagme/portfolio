<script lang="ts">
	import RouteTag from './RouteTag.svelte';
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
	<h3 class="sub-title">Milestones</h3>

	<table class="table">
		<colgroup>
			<col class="col-date" />
			<col class="col-route" />
			<col />
		</colgroup>
		<tbody>
			{#each months as month (month.key)}
				<tr class="month-row">
					<th colspan="3" scope="colgroup">{month.label}</th>
				</tr>
				{#each month.entries as entry (`${entry.date}-${entry.title}`)}
					<tr class="entry">
						<td class="date">{dayMonth(entry.date)}</td>
						<td class="route"><RouteTag group={entry.group} /></td>
						<td class="title">{entry.title}</td>
					</tr>
				{/each}
			{/each}
		</tbody>
	</table>
</div>

<style>
	.chronicle {
		margin-top: 48px;
	}

	.sub-title {
		margin: 0 0 16px;
		font-size: 17px;
		font-weight: 600;
		line-height: 1.3;
	}

	.table {
		width: 100%;
		border-collapse: collapse;
	}

	.col-date {
		width: 88px;
	}

	.col-route {
		width: 32px;
	}

	.month-row th {
		padding: 20px 0 8px;
		border-top: 2px solid var(--rule-strong);
		font-size: 15px;
		font-weight: 600;
		line-height: 1.3;
		text-align: left;
	}

	.entry td {
		height: 40px;
		padding: 0;
		border-bottom: 1px solid var(--rule);
		vertical-align: middle;
	}

	.date {
		font-size: 15px;
		font-weight: 500;
		text-align: left;
	}

	.route {
		text-align: left;
	}

	.title {
		font-size: 15px;
		color: var(--ink);
	}

	@media (max-width: 639px) {
		.col-date {
			width: 64px;
		}

		.entry td {
			height: auto;
			padding: 10px 0;
		}
	}
</style>
