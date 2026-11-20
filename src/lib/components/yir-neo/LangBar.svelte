<script lang="ts">
	import Chip from './Chip.svelte';
	import NeoTip from './NeoTip.svelte';
	import type { LanguageCount } from '$lib/components/yir/types';

	interface Props {
		/** Hand-written source lines by language, sorted descending. */
		languages: LanguageCount[];
	}

	let { languages }: Props = $props();

	type Tone = 'main' | 'blue' | 'green' | 'violet' | 'orange' | 'white';

	/** Palette by rank; everything past the fifth shares the white fill. */
	const FILLS: Tone[] = ['main', 'blue', 'green', 'violet', 'orange', 'white'];
	const FILL_VARS: Record<Tone, string> = {
		main: 'var(--main)',
		blue: 'var(--c-blue)',
		green: 'var(--c-green)',
		violet: 'var(--c-violet)',
		orange: 'var(--c-orange)',
		white: 'var(--panel)'
	};

	let total = $derived(languages.reduce((sum, language) => sum + language.lines, 0) || 1);

	interface Segment extends LanguageCount {
		fill: string;
		tone: Tone;
	}

	let segments = $derived(
		languages.map((language, index): Segment => {
			const tone = FILLS[Math.min(index, FILLS.length - 1)];
			return { ...language, tone, fill: FILL_VARS[tone] };
		})
	);

	/** Thousands with commas, en-US grouping: 120,249. */
	function number(value: number): string {
		return value.toLocaleString('en-US');
	}

	/** One decimal under 10%, whole numbers otherwise. */
	function percentOf(lines: number): string {
		const pct = (lines / total) * 100;
		return pct < 10 ? `${pct.toFixed(1)}%` : `${Math.round(pct)}%`;
	}

	// Tooltip ---------------------------------------------------------------

	let plot = $state<HTMLDivElement>();
	let tip = $state<{ x: number; y: number; segment: Segment } | null>(null);

	function showTip(event: PointerEvent | FocusEvent, segment: Segment) {
		if (!plot) return;
		const mark = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const frame = plot.getBoundingClientRect();
		tip = {
			x: mark.left + mark.width / 2 - frame.left,
			y: mark.top - frame.top,
			segment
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
	<div class="bar" role="group" aria-label="Hand-written source lines by language">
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
		{#each segments as segment (segment.name)}
			<Chip tone={segment.tone}>
				{segment.name}
				{number(segment.lines)} · {percentOf(segment.lines)}
			</Chip>
		{/each}
	</div>

	{#if tip}
		<NeoTip x={tip.x} y={tip.y} visible>
			<span class="tip-line">{tip.segment.name}</span>
			<span class="tip-line"
				>{number(tip.segment.lines)} lines · {percentOf(tip.segment.lines)}</span
			>
		</NeoTip>
	{/if}
</div>

<style>
	.languages {
		position: relative;
	}

	.bar {
		display: flex;
		gap: 2px;
		height: 28px;
		background: var(--ink);
		border: 2px solid var(--ink);
		box-sizing: border-box;
	}

	.segment {
		flex-basis: 0;
		min-width: 2px;
		height: 100%;
	}

	.labels {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-top: 16px;
	}

	.tip-line {
		display: block;
	}
</style>
