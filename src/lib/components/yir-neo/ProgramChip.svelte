<script lang="ts">
	import Chip from './Chip.svelte';
	import type { RepoGroup } from '$lib/components/yir/types';

	interface Props {
		group: RepoGroup;
	}

	let { group }: Props = $props();

	const TONES: Record<RepoGroup, 'white' | 'main' | 'blue' | 'green' | 'violet' | 'orange'> = {
		SARAL: 'main',
		AnumAPI: 'green',
		'AI-PMU': 'violet',
		Pragyan: 'blue',
		'Other teams': 'white',
		Personal: 'orange'
	};
</script>

<Chip tone={TONES[group]}>{group}</Chip>
