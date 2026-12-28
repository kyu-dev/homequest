<script lang="ts">
	let {
		value,
		max,
		label,
		tone = 'hero',
		segmented = false,
		size = 'm'
	}: {
		value: number;
		max: number;
		label: string;
		tone?: 'hero' | 'spark' | 'flame';
		segmented?: boolean;
		size?: 'm' | 'l';
	} = $props();

	const ratio = $derived(max > 0 ? Math.min(1, value / max) : 0);
	const steps = $derived(Array.from({ length: max }, (_, index) => index < value));
</script>

<div
	class={['progress', tone, size, segmented && 'segmented']}
	role="progressbar"
	aria-label={label}
	aria-valuemin={0}
	aria-valuemax={max}
	aria-valuenow={value}
>
	{#if segmented}
		{#each steps as done, index (index)}<span class={['step', done && 'done']}></span>{/each}
	{:else}
		<span class="fill" style:width="{ratio * 100}%" style:min-width={ratio === 0 ? '0' : undefined}></span>
	{/if}
</div>

<style>
	.progress {
		--bar: var(--hero-500);
		--height: 16px;

		width: 100%;
		height: var(--height);
		border-radius: var(--radius-full);
	}

	.progress:not(.segmented) {
		overflow: hidden;
		background: var(--sunken);
	}

	.spark {
		--bar: var(--spark);
	}

	.flame {
		--bar: var(--flame);
	}

	.l {
		--height: 22px;
	}

	.fill,
	.step {
		position: relative;
		display: block;
		height: 100%;
		border-radius: var(--radius-full);
	}

	.fill {
		min-width: var(--height);
		background: var(--bar);
		transition: width 620ms var(--spring);
	}

	.fill::after,
	.done::after {
		content: '';
		position: absolute;
		top: 24%;
		right: calc(var(--height) * 0.5);
		left: calc(var(--height) * 0.5);
		height: 22%;
		border-radius: var(--radius-full);
		background: rgb(255 255 255 / 0.42);
	}

	.segmented {
		display: flex;
		gap: 5px;
	}

	.step {
		flex: 1;
		background: var(--sunken);
		transition: background 240ms ease-out;
	}

	.done {
		background: var(--bar);
	}

	@media (prefers-reduced-motion: reduce) {
		.fill {
			transition: none;
		}
	}
</style>
