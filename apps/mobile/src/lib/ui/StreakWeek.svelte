<script lang="ts">
	import ObjectIcon from '../brand/icons/ObjectIcon.svelte';

	let { count, done, today }: { count: number; done: boolean[]; today: number } = $props();

	const days = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
</script>

<section class="streak">
	<header>
		<ObjectIcon name="flame" size={58} />
		<p><b>{count}</b> {count > 1 ? 'jours' : 'jour'} de série</p>
	</header>
	<ol>
		{#each days as day, index (index)}
			<li class={[done[index] && 'lit', index === today && 'today']}>
				<span>{day}</span>
				<i>
					{#if done[index]}<ObjectIcon name="flame" size={24} />{/if}
				</i>
			</li>
		{/each}
	</ol>
</section>

<style>
	.streak {
		display: grid;
		gap: 16px;
		padding: 18px;
		border-radius: var(--radius-l);
		background: var(--flame-soft);
		color: var(--flame-text);
	}

	header {
		display: flex;
		align-items: center;
		gap: 12px;
	}

	header p {
		margin: 0;
		font: 700 1.125rem/1.1 var(--type-display);
	}

	b {
		display: block;
		font-size: 2.5rem;
		font-weight: 900;
		line-height: 0.95;
	}

	ol {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: grid;
		justify-items: center;
		gap: 6px;
		font: 700 0.875rem/1 var(--type-display);
	}

	i {
		display: grid;
		place-items: center;
		width: 100%;
		max-width: 42px;
		aspect-ratio: 1;
		border-radius: 13px;
		background: color-mix(in oklab, var(--flame) 13%, transparent);
	}

	.lit i {
		background: var(--surface);
	}

	.today i {
		box-shadow: 0 0 0 3px var(--flame);
	}
</style>
