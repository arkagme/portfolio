<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** Radio options mark themselves checked and stay pressed. */
		radio?: boolean;
		checked?: boolean;
		/** Selected segments are black and already pressed into their shadow. */
		selected?: boolean;
		expanded?: boolean;
		tabIndex?: number;
		onclick?: (event: MouseEvent) => void;
		children: Snippet;
	}

	let {
		radio = false,
		checked = undefined,
		selected = false,
		expanded = undefined,
		tabIndex = undefined,
		onclick,
		children
	}: Props = $props();
</script>

<button
	class="press"
	class:selected
	type="button"
	role={radio ? 'radio' : undefined}
	aria-checked={radio ? checked : undefined}
	aria-expanded={expanded}
	tabindex={tabIndex}
	{onclick}
>
	{@render children()}
</button>

<style>
	.press {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		min-height: 38px;
		margin: 0;
		padding: 0 14px;
		background: var(--main);
		color: var(--ink);
		border: var(--border);
		border-radius: var(--radius);
		box-shadow: var(--shadow);
		font: inherit;
		font-size: 15px;
		font-weight: 600;
		line-height: 1.2;
		cursor: pointer;
		transition:
			transform 100ms ease-out,
			box-shadow 100ms ease-out;
	}

	.press:hover,
	.press:active {
		transform: translate(4px, 4px);
		box-shadow: none;
	}

	.press.selected {
		background: var(--ink);
		color: white;
		transform: translate(4px, 4px);
		box-shadow: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.press {
			transition: none;
		}
	}
</style>
