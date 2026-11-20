<script lang="ts">
	/**
	 * A program's route code, set as a solid square tag like a train line.
	 * The colours live in yir-swiss.css; this component only picks one.
	 */
	interface Props {
		group: string;
		size?: 'sm' | 'md';
	}

	let { group, size = 'sm' }: Props = $props();

	const TAGS: Record<string, { letter: string; color: string }> = {
		SARAL: { letter: 'S', color: 'var(--route-s)' },
		AnumAPI: { letter: 'A', color: 'var(--route-a)' },
		'AI-PMU': { letter: 'P', color: 'var(--route-p)' },
		Pragyan: { letter: 'G', color: 'var(--route-g)' },
		'Other teams': { letter: 'O', color: 'var(--route-o)' },
		Personal: { letter: 'X', color: 'var(--route-x)' }
	};

	let tag = $derived(TAGS[group] ?? { letter: 'O', color: 'var(--route-o)' });
</script>

<span
	class="tag"
	class:md={size === 'md'}
	style="background: {tag.color}"
	aria-label={group}
	title={group}>{tag.letter}</span
>

<style>
	.tag {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 18px;
		height: 18px;
		border-radius: 2px;
		color: var(--bg);
		font-size: 11px;
		font-weight: 600;
		line-height: 1;
		letter-spacing: 0;
		vertical-align: middle;
	}

	.tag.md {
		width: 28px;
		height: 28px;
		font-size: 15px;
	}
</style>
