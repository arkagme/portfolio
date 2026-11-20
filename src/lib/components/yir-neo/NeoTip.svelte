<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** Anchor inside the positioned wrapper, in pixels, horizontally centred. */
		x: number;
		/** Anchor inside the positioned wrapper, in pixels, for the top edge of the mark. */
		y: number;
		visible: boolean;
		children: Snippet;
	}

	let { x, y, visible, children }: Props = $props();

	let element = $state<HTMLDivElement>();
	let boxWidth = $state(0);
	/** Width of the positioned wrapper the tip is anchored to. */
	let room = $state(0);

	$effect(() => {
		if (!visible || !element) return;
		const parent = element.offsetParent as HTMLElement | null;
		room = parent ? parent.clientWidth : 0;
	});

	/** The box is centred on `x`, so it flips when its right edge would leave the wrapper. */
	let flip = $derived(room > 0 && x + boxWidth / 2 > room - 8);
</script>

{#if visible}
	<div
		class="tip"
		class:flip
		bind:this={element}
		bind:clientWidth={boxWidth}
		style="left: {x}px; top: {y}px"
		aria-hidden="true"
	>
		{@render children()}
	</div>
{/if}

<style>
	.tip {
		position: absolute;
		z-index: 3;
		pointer-events: none;
		transform: translate(-50%, calc(-100% - 8px));
		padding: 8px 10px;
		background: var(--panel);
		color: var(--ink);
		border: var(--border);
		border-radius: var(--radius);
		box-shadow: var(--shadow);
		font-size: 13px;
		font-weight: 600;
		line-height: 1.4;
		/* Long labels wrap instead of running off the page. */
		max-width: min(280px, calc(100vw - 32px));
		white-space: normal;
	}

	.tip.flip {
		transform: translate(calc(-100% + 6px), calc(-100% - 8px));
	}
</style>
