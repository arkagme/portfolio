<script lang="ts">
	import type { YearTotals } from '$lib/components/yir/types';

	interface Props {
		/** How the year was counted, in the order the data states it. */
		notes: string[];
		/** The audit figures quoted beside the notes. */
		totals: YearTotals;
	}

	let { notes, totals }: Props = $props();

	/** Thousands with commas, en-US grouping: 185,871. */
	function number(value: number): string {
		return value.toLocaleString('en-US');
	}
</script>

<div class="method">
	<ol class="notes">
		{#each notes as note, index (index)}
			<li>{note}</li>
		{/each}
	</ol>

	<div class="boxes">
		<div class="box">
			<span class="value">{number(totals.mergeCommits)}</span>
			<span class="label">merges excluded</span>
		</div>
		<div class="box">
			<span class="value">{number(totals.branchOnlyCommits)}</span>
			<span class="label">branch-only commits</span>
		</div>
		<div class="box">
			<span class="value">{number(totals.importedLines)}</span>
			<span class="label">imported lines</span>
		</div>
	</div>
</div>

<style>
	.notes {
		display: flex;
		flex-direction: column;
		gap: 10px;
		margin: 0;
		padding-left: 24px;
	}

	.notes li {
		font-size: 15px;
		font-weight: 500;
		line-height: 1.55;
		color: var(--ink-2);
	}

	.notes li::marker {
		font-weight: 700;
		color: var(--ink);
	}

	.boxes {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 12px;
		margin-top: 28px;
	}

	.box {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
		padding: 12px;
		border: var(--border);
		border-radius: var(--radius);
	}

	.value {
		font-size: 24px;
		font-weight: 800;
		line-height: 1.1;
		letter-spacing: -0.02em;
	}

	.label {
		font-size: 13px;
		font-weight: 500;
		line-height: 1.3;
		color: var(--ink-3);
	}

	@media (max-width: 639px) {
		.notes li {
			font-size: 14px;
		}

		.boxes {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
