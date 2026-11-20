<script lang="ts">
	import Tooltip from './Tooltip.svelte';
	import type { LanguageCount } from './types';

	interface Props {
		/** Hand-written source lines by language, sorted descending. */
		languages: LanguageCount[];
	}

	let { languages }: Props = $props();

	const FILLS = [
		'var(--chart-1)',
		'var(--chart-2)',
		'var(--chart-3)',
		'var(--chart-4)',
		'var(--chart-5)'
	];
	/** Two paper-coloured gaps at each boundary, as separate rects. */
	const GAP = 2;

	let width = $state(0);
	let plot = $state<HTMLDivElement>();

	let total = $derived(languages.reduce((sum, language) => sum + language.lines, 0) || 1);

	interface Segment {
		name: string;
		lines: number;
		share: string;
		x: number;
		w: number;
		aria: string;
	}

	let segments = $derived.by((): Segment[] => {
		const out: Segment[] = [];
		let offset = 0;
		languages.forEach((language, index) => {
			const fraction = language.lines / total;
			const x = offset * width;
			offset += fraction;
			out.push({
				name: language.name,
				lines: language.lines,
				share: FILLS[Math.min(index, FILLS.length - 1)],
				x,
				w: Math.max(0, fraction * width - GAP),
				aria: `${language.name}: ${number(language.lines)} lines, ${formatPercent(
					language.lines
				)} of hand-written source`
			});
		});
		return out;
	});

	/** Thousands with commas, en-US grouping: 120,249. */
	function number(value: number): string {
		return value.toLocaleString('en-US');
	}

	/** One decimal under 10%, whole numbers otherwise. */
	function formatPercent(lines: number): string {
		const pct = (lines / total) * 100;
		return pct < 10 ? `${pct.toFixed(1)}%` : `${Math.round(pct)}%`;
	}

	let firstFour = $derived(segments.slice(0, 4));
	let rest = $derived(segments.slice(4));

	let restLine = $derived(
		`Also ${rest.map((segment) => `${segment.name} ${formatPercent(segment.lines)}`).join(', ')}`
	);

	// Tooltip ---------------------------------------------------------------

	let tip = $state<{ x: number; y: number; lines: string[] } | null>(null);

	function showTip(event: PointerEvent | FocusEvent, segment: Segment) {
		if (!plot) return;
		const mark = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const frame = plot.getBoundingClientRect();
		tip = {
			x: mark.left + mark.width / 2 - frame.left,
			y: mark.top - frame.top,
			lines: [segment.name, `${number(segment.lines)} lines · ${formatPercent(segment.lines)}`]
		};
	}

	function hideTip() {
		tip = null;
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') hideTip();
	}
</script>

<figure class="languages" aria-labelledby="languages-heading">
	<div
		class="plot"
		class:narrow={width > 0 && width < 640}
		bind:this={plot}
		bind:clientWidth={width}
	>
		{#if width > 0}
			<div class="bar">
				{#each segments as segment (segment.name)}
					<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (a language is a focusable data mark by design) -->
					<span
						class="segment"
						style="left: {segment.x}px; width: {segment.w}px; background: {segment.share}"
						tabindex="0"
						role="img"
						aria-label={segment.aria}
						onpointerenter={(event) => showTip(event, segment)}
						onpointerleave={hideTip}
						onfocus={(event) => showTip(event, segment)}
						onblur={hideTip}
						onkeydown={onKeydown}
					></span>
				{/each}
			</div>

			<div class="labels">
				{#each firstFour as segment (segment.name)}
					<div class="label" style="left: {segment.x}px">
						<span class="label-name">{segment.name}</span>
						<span class="label-meta">{number(segment.lines)} · {formatPercent(segment.lines)}</span>
					</div>
				{/each}
			</div>

			<p class="rest mono">{restLine}</p>

			{#if tip}
				<Tooltip x={tip.x} y={tip.y} visible>
					{#each tip.lines as line}
						<span class="tip-line">{line}</span>
					{/each}
				</Tooltip>
			{/if}
		{/if}
	</div>

	<div class="sr-only">
		<table>
			<caption>Hand-written source by language</caption>
			<thead>
				<tr>
					<th scope="col">Language</th>
					<th scope="col">Lines</th>
					<th scope="col">Share</th>
				</tr>
			</thead>
			<tbody>
				{#each languages as language (language.name)}
					<tr>
						<th scope="row">{language.name}</th>
						<td>{language.lines}</td>
						<td>{formatPercent(language.lines)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	<figcaption class="sr-only">
		One bar split by language; TypeScript, Python and Go make up most of the hand-written source.
	</figcaption>
</figure>

<style>
	.languages {
		margin: 0;
	}

	.plot {
		position: relative;
		min-height: 112px;
	}

	.bar {
		position: relative;
		height: 28px;
	}

	.segment {
		position: absolute;
		top: 0;
		height: 28px;
	}

	.labels {
		position: relative;
		height: 44px;
		margin-top: 8px;
	}

	.label {
		position: absolute;
		top: 0;
		display: flex;
		flex-direction: column;
		min-width: 0;
		max-width: 132px;
	}

	.label-name {
		font-family: var(--font-mono);
		font-size: 12px;
		font-variant-numeric: tabular-nums;
		line-height: 1.5;
		color: var(--ink);
	}

	.label-meta {
		font-family: var(--font-mono);
		font-size: 12px;
		font-variant-numeric: tabular-nums;
		line-height: 1.5;
		color: var(--ink-3);
		white-space: nowrap;
	}

	.rest {
		margin: 0;
		color: var(--ink-3);
		line-height: 1.5;
	}

	.tip-line {
		display: block;
	}

	.plot.narrow {
		min-height: 156px;
	}

	.plot.narrow .labels {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px 16px;
		height: auto;
		margin-top: 12px;
	}

	.plot.narrow .label {
		position: static;
		max-width: none;
	}

	.plot.narrow .rest {
		margin-top: 12px;
	}
</style>
