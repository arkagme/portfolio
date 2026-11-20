<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** Superscript marker tying this note to a figure. */
		marker: number;
		children: Snippet;
	}

	let { marker, children }: Props = $props();
</script>

<aside class="margin-note">
	<sup class="margin-marker">{marker}</sup>
	<span class="margin-text">{@render children()}</span>
</aside>

<style>
	.margin-note {
		display: flex;
		gap: 4px;
		max-width: 28ch;
		font-family: var(--font-mono);
		font-size: 12px;
		font-weight: 400;
		font-variant-numeric: tabular-nums;
		line-height: 1.5;
		letter-spacing: 0;
		color: var(--ink-2);
	}

	.margin-marker {
		flex: none;
		font-family: var(--font-mono);
		font-size: 12px;
		font-weight: 500;
		line-height: 1.5;
		color: var(--accent-ink);
	}

	.margin-text :global(p) {
		margin: 0;
	}
</style>
