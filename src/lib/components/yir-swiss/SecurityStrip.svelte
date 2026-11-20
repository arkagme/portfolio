<script lang="ts">
	import Tip from './Tip.svelte';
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
						class="mark closed"
						type="button"
						aria-label={`${issue.id} · ${issue.title}`}
						onpointerenter={(event) => showTip(event, issue)}
						onpointerleave={hideTip}
						onfocus={(event) => showTip(event, issue)}
						onblur={hideTip}
						onkeydown={onKeydown}
					></button>
				{:else}
					<span class="mark open"></span>
				{/if}

				{#if LABELLED.includes(position)}
					<span class="num sw-meta">{labelOf(position)}</span>
				{/if}
			</div>
		{/each}
	</div>

	<p class="sw-meta note">Blue: issues I closed. Grey: issues closed by others or still open.</p>

	<div class="list">
		{#each security as issue (issue.id)}
			<div class="entry">
				<span class="id">{issue.id}</span>
				<span class="entry-title">{issue.title}</span>
			</div>
		{/each}
	</div>

	{#if tip}
		<Tip x={tip.x} y={tip.y} visible>
			<span class="tip-line">{tip.issue.id} · {tip.issue.title}</span>
		</Tip>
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
		gap: 1px;
	}

	.slot {
		display: flex;
		flex-direction: column;
		gap: 6px;
		min-width: 0;
	}

	.mark {
		display: block;
		width: 100%;
		height: 32px;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 0;
	}

	.mark.closed {
		background: var(--signal);
		cursor: default;
	}

	.mark.open {
		background: var(--n5);
	}

	.num {
		font-size: 11px;
		line-height: 1;
		letter-spacing: 0;
		white-space: nowrap;
	}

	.note {
		margin: 12px 0 0;
	}

	.list {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		column-gap: 24px;
		margin-top: 32px;
	}

	.entry {
		min-width: 0;
		padding: 12px 0;
		border-top: 1px solid var(--rule);
	}

	.id {
		display: block;
		font-size: 13px;
		font-weight: 600;
		line-height: 1.4;
		color: var(--signal-ink);
	}

	.entry-title {
		display: block;
		margin-top: 2px;
		font-size: 14px;
		line-height: 1.45;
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
		.list {
			grid-template-columns: minmax(0, 1fr);
		}

		.num {
			display: none;
		}
	}
</style>
