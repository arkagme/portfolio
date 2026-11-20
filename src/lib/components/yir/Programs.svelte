<script lang="ts">
	import type { Program } from './types';

	interface Props {
		/** The five programs, largest first. */
		programs: Program[];
	}

	let { programs }: Props = $props();
</script>

<div class="programs">
	{#each programs as program (program.id)}
		<section class="program" aria-labelledby={`program-${program.id}`}>
			<h3 class="program-name" id={`program-${program.id}`}>{program.name}</h3>

			<div class="program-body">
				<p class="lede">{program.lede}</p>

				<ul class="points">
					{#each program.points as point, index (index)}
						<li class="point">{point}</li>
					{/each}
				</ul>
			</div>
		</section>
	{/each}

	<div class="closing-row">
		<p class="closing">Built with a lot of help from the people named above. Thank you.</p>
	</div>
</div>

<style>
	/* Each program sits on the page's 12-column measure: name in 1-3, body in 4-12. */
	.program {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		column-gap: 24px;
		align-items: start;
		padding-top: 32px;
		border-top: 1px solid var(--rule-strong);
	}

	.program + .program {
		margin-top: 48px;
	}

	.program-name {
		grid-column: 1 / 4;
		position: sticky;
		top: 24px;
		margin: 0;
		font-family: var(--font-serif);
		font-size: 28px;
		font-weight: 400;
		font-variant-numeric: lining-nums tabular-nums;
		line-height: 1.15;
		letter-spacing: -0.01em;
		color: var(--ink);
	}

	.program-body {
		grid-column: 4 / 13;
		min-width: 0;
	}

	.lede {
		margin: 0;
		max-width: 34em;
		font-family: var(--font-serif);
		font-size: 22px;
		font-weight: 400;
		font-variant-numeric: lining-nums tabular-nums;
		line-height: 1.4;
		color: var(--ink);
	}

	.points {
		margin: 10px 0 0;
		padding: 0;
		max-width: 68ch;
		list-style: none;
	}

	.point {
		padding: 14px 0;
		font-family: var(--font-sans);
		font-size: 16px;
		line-height: 1.6;
		color: var(--ink-2);
	}

	.point + .point {
		border-top: 1px solid var(--rule);
	}

	.closing-row {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		column-gap: 24px;
		margin-top: 48px;
	}

	.closing {
		grid-column: 4 / 13;
		margin: 0;
		font-family: var(--font-serif);
		font-size: 20px;
		font-weight: 400;
		line-height: 1.4;
		color: var(--ink-2);
	}

	@media (max-width: 1023px) {
		.program {
			display: block;
		}

		.program-name {
			position: static;
			margin-bottom: 16px;
		}

		.closing-row {
			display: block;
		}
	}
</style>
