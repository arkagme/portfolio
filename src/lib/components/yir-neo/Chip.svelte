<script lang="ts">
	import type { Snippet } from 'svelte';

	type ChipTone = 'white' | 'main' | 'black' | 'blue' | 'green' | 'violet' | 'orange';

	interface Props {
		tone?: ChipTone;
		children: Snippet;
	}

	let { tone = 'white', children }: Props = $props();
</script>

<span
	class="chip"
	class:main={tone === 'main'}
	class:black={tone === 'black'}
	class:blue={tone === 'blue'}
	class:green={tone === 'green'}
	class:violet={tone === 'violet'}
	class:orange={tone === 'orange'}
>
	{@render children()}
</span>

<style>
	.chip {
		display: inline-block;
		padding: 2px 8px;
		background: var(--panel);
		color: var(--ink);
		border: var(--border);
		border-radius: var(--radius);
		font-size: 13px;
		font-weight: 600;
		line-height: 1.4;
		white-space: nowrap;
	}

	.chip.main {
		background: var(--main);
	}

	.chip.black {
		background: var(--ink);
		color: white;
	}

	.chip.blue {
		background: var(--c-blue);
	}

	.chip.green {
		background: var(--c-green);
	}

	.chip.violet {
		background: var(--c-violet);
	}

	.chip.orange {
		background: var(--c-orange);
	}
</style>
