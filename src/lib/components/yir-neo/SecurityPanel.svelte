<script lang="ts">
	import Chip from './Chip.svelte';
	import NeoTip from './NeoTip.svelte';
	import type { SecurityIssue } from '$lib/components/yir/types';

	interface Props {
		/** The issues I closed, ascending by tracker number. */
		security: SecurityIssue[];
	}

	let { security }: Props = $props();

	/** The tracker ran to SARAL-058: 58 positions on the strip. */
	const POSITIONS = 58;
	/** Numbers that get a printed label under the strip. */
	const LABELLED = [1, 10, 20, 30, 40, 50, 58];

	let closed = $derived(new Map(security.map((issue) => [Number(issue.id.split('-')[1]), issue])));
	let cells = Array.from({ length: POSITIONS }, (_, index) => index + 1);

	function labelOf(position: number): string {
		return String(position).padStart(3, '0');
	}

	// Tooltip ---------------------------------------------------------------

	let plot = $state<HTMLElement>();
	let tip = $state<{ x: number; y: number; issue: SecurityIssue } | null>(null);

	function showTip(event: PointerEvent | FocusEvent, issue: SecurityIssue) {
		if (!plot) return;
		const mark = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const frame = plot.getBoundingClientRect();
		tip = {
			x: mark.left + mark.width / 2 - frame.left,
			y: mark.top - frame.top,
			issue
		};
	}

	function hideTip() {
		tip = null;
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') hideTip();
	}
</script>

<figure class="security" bind:this={plot}>
	<div
		class="strip"
		role="group"
		aria-label="The {POSITIONS} positions in the SARAL security tracker, {security.length} of them closed"
	>
		{#each cells as position (position)}
			{@const issue = closed.get(position)}
			<div class="slot">
				{#if issue}
					<button
						class="cell closed"
						type="button"
						aria-label={`${issue.id} · ${issue.title}`}
						onpointerenter={(event) => showTip(event, issue)}
						onpointerleave={hideTip}
						onfocus={(event) => showTip(event, issue)}
						onblur={hideTip}
						onkeydown={onKeydown}
					></button>
				{:else}
					<span class="cell open"></span>
				{/if}

				{#if LABELLED.includes(position)}
					<span class="num">{labelOf(position)}</span>
				{/if}
			</div>
		{/each}
	</div>

	<p class="note">Amber: issues I closed. White: closed by others or still open.</p>

	<ul class="list">
		{#each security as issue (issue.id)}
			<li class="entry">
				<Chip tone="main">{issue.id}</Chip>
				<span class="entry-title">{issue.title}</span>
			</li>
		{/each}
	</ul>

	{#if tip}
		<NeoTip x={tip.x} y={tip.y} visible>
			<span class="tip-line">{tip.issue.id} · {tip.issue.title}</span>
		</NeoTip>
	{/if}
</figure>

<style>
	.security {
		position: relative;
		margin: 0;
	}

	.strip {
		display: grid;
		grid-template-columns: repeat(58, minmax(0, 1fr));
		gap: 2px;
	}

	.slot {
		display: flex;
		flex-direction: column;
		gap: 6px;
		min-width: 0;
	}

	.cell {
		display: block;
		width: 100%;
		height: 32px;
		margin: 0;
		padding: 0;
		border: 2px solid var(--ink);
		border-radius: 2px;
		box-sizing: border-box;
	}

	.cell.closed {
		background: var(--main);
		cursor: default;
	}

	.cell.open {
		background: var(--panel);
	}

	.num {
		font-size: 10px;
		font-weight: 600;
		line-height: 1;
		white-space: nowrap;
		color: var(--ink-3);
	}

	.note {
		margin: 12px 0 0;
		font-size: 13px;
		font-weight: 500;
		color: var(--ink-3);
	}

	.list {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 12px;
		margin: 28px 0 0;
		padding: 0;
		list-style: none;
	}

	.entry {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 6px;
		min-width: 0;
		padding: 10px 12px;
		border: var(--border);
		border-radius: var(--radius);
	}

	.entry-title {
		font-size: 14px;
		font-weight: 500;
		line-height: 1.4;
		color: var(--ink-2);
	}

	.tip-line {
		display: block;
	}

	@media (max-width: 999px) {
		.list {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 639px) {
		.cell {
			height: 24px;
			border-width: 1.5px;
		}

		.num {
			display: none;
		}

		.list {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
