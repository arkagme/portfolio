<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** Amber fill for the key figures; white for everything else. */
		tone?: 'panel' | 'main';
		/** The hero stickers are the only panels allowed the deeper shadow. */
		shadow?: 'sm' | 'lg';
		/** Optional header strip: bottom rule, 12px 20px, 20px 700. */
		title?: Snippet;
		children: Snippet;
	}

	let { tone = 'panel', shadow = 'sm', title, children }: Props = $props();
</script>

<div class="panel" class:main={tone === 'main'} class:big={shadow === 'lg'}>
	{#if title}
		<div class="panel-head">{@render title()}</div>
	{/if}
	<div class="panel-body">{@render children()}</div>
</div>

<style>
	.panel {
		background: var(--panel);
		border: var(--border);
		border-radius: var(--radius);
		box-shadow: var(--shadow);
	}

	.panel.main {
		background: var(--main);
	}

	.panel.big {
		box-shadow: var(--shadow-lg);
	}

	.panel-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px 20px;
		padding: 12px 20px;
		border-bottom: 2px solid var(--ink);
	}

	.panel-body {
		padding: 24px;
	}

	@media (max-width: 639px) {
		.panel-head {
			padding: 10px 16px;
		}

		.panel-body {
			padding: 16px;
		}
	}
</style>
