<script lang="ts">
	import PressButton from './PressButton.svelte';

	export interface SegmentOption {
		value: string;
		label: string;
	}

	interface Props {
		/** Accessible name for the set of radio buttons. */
		label: string;
		options: SegmentOption[];
		value: string;
		onchange: (value: string) => void;
	}

	let { label, options, value, onchange }: Props = $props();

	let group = $state<HTMLDivElement>();

	/** Left/right (and up/down) move the selection, roving tabindex style. */
	function onKeydown(event: KeyboardEvent) {
		const step = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
		const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : 0;
		const direction = step || forward;
		if (direction === 0) return;

		event.preventDefault();
		const index = options.findIndex((option) => option.value === value);
		const next = (index + direction + options.length) % options.length;
		onchange(options[next].value);
		const buttons = group?.querySelectorAll<HTMLButtonElement>('.press');
		buttons?.[next]?.focus();
	}
</script>

<div
	class="segmented"
	role="radiogroup"
	aria-label={label}
	tabindex="-1"
	bind:this={group}
	onkeydown={onKeydown}
>
	{#each options as option (option.value)}
		<PressButton
			radio
			checked={option.value === value}
			selected={option.value === value}
			tabIndex={option.value === value ? 0 : -1}
			onclick={() => onchange(option.value)}
		>
			{option.label}
		</PressButton>
	{/each}
</div>

<style>
	.segmented {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 10px;
	}
</style>
