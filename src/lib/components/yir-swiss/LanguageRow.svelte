<script lang="ts">
	import Tip from './Tip.svelte';
	import type { LanguageCount } from '$lib/components/yir/types';

	interface Props {
		/** Hand-written source lines by language, sorted descending. */
		languages: LanguageCount[];
	}

	let { languages }: Props = $props();

	/** Neutral steps by rank; everything past the fifth shares the lightest. */
	const FILLS = ['var(--n1)', 'var(--n2)', 'var(--n3)', 'var(--n4)', 'var(--n5)'];

	let total = $derived(languages.reduce((sum, language) => sum + language.lines, 0) || 1);

	interface Segment extends LanguageCount {
		fill: string;
	}

	let segments = $derived(
		languages.map(
			(language, index): Segment => ({
				...language,
				fill: FILLS[Math.min(index, FILLS.length - 1)]
			})
		)
	);

	let top = $derived(segments.slice(0, 5));
	let rest = $derived(segments.slice(5));

	/** Thousands with commas, en-US grouping: 120,249. */
	function number(value: number): string {
		return value.toLocaleString('en-US');
	}

	/** One decimal under 10%, whole numbers otherwise. */
	function percentOf(lines: number): string {
		const pct = (lines / total) * 100;
		return pct < 10 ? `${pct.toFixed(1)}%` : `${Math.round(pct)}%`;
	}

	let restLine = $derived(
		`Also ${rest.map((segment) => `${segment.name} ${percentOf(segment.lines)}`).join(', ')}`
	);

	// Tooltip ---------------------------------------------------------------

	let plot = $state<HTMLDivElement>();
	let tip = $state<{ x: number; y: number; lines: string[] } | null>(null);

	function showTip(event: PointerEvent | FocusEvent, segment: Segment) {
		if (!plot) return;
		const mark = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const frame = plot.getBoundingClientRect();
		tip = {
			x: mark.left + mark.width / 2 - frame.left,
			y: mark.top - frame.top,
			lines: [segment.name, `${number(segment.lines)} lines · ${percentOf(segment.lines)}`]
		};
	}

	function hideTip() {
		tip = null;
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') hideTip();
	}
</script>

<div class="languages" bind:this={plot}>
	<div class="bar">
		{#each segments as segment (segment.name)}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (a language is a focusable data mark by design) -->
			<span
				class="segment"
				style="flex-grow: {segment.lines}; background: {segment.fill}"
				tabindex="0"
				role="img"
				aria-label={`${segment.name}: ${number(segment.lines)} lines, ${percentOf(
					segment.lines
				)} of hand-written source`}
				onpointerenter={(event) => showTip(event, segment)}
				onpointerleave={hideTip}
				onfocus={(event) => showTip(event, segment)}
				onblur={hideTip}
				onkeydown={onKeydown}
			></span>
		{/each}
	</div>

	<div class="labels">
		{#each top as segment (segment.name)}
			<div class="label">
				<span class="name">{segment.name}</span>
				<span class="sw-meta">{number(segment.lines)} · {percentOf(segment.lines)}</span>
			</div>
		{/each}
	</div>

	{#if rest.length > 0}
		<p class="sw-meta rest">{restLine}</p>
	{/if}

	{#if tip}
		<Tip x={tip.x} y={tip.y} visible>
			{#each tip.lines as line}
				<span class="tip-line">{line}</span>
			{/each}
		</Tip>
	{/if}
</div>

<style>
	.languages {
		position: relative;
	}

	.bar {
		display: flex;
		gap: 1px;
		height: 16px;
		background: var(--bg);
	}

	.segment {
		flex-basis: 0;
		min-width: 1px;
		height: 16px;
	}

	.labels {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 24px;
		margin-top: 16px;
	}

	.label {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.name {
		font-size: 15px;
		font-weight: 500;
		line-height: 1.3;
	}

	.rest {
		margin: 16px 0 0;
	}

	.tip-line {
		display: block;
	}

	@media (max-width: 639px) {
		.labels {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
