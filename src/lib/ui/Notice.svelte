<script lang="ts">
	import type { Snippet } from 'svelte';
	import Glyph from '../brand/icons/Glyph.svelte';

	let { tone = 'alert', children }: { tone?: 'alert' | 'good'; children: Snippet } = $props();
</script>

<p class={['notice', tone]} role={tone === 'alert' ? 'alert' : 'status'}>
	<Glyph name={tone === 'alert' ? 'close' : 'check'} size={18} weight={3.4} />
	<span>{@render children()}</span>
</p>

<style>
	.notice {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 0;
		padding: 14px 16px;
		border-radius: var(--radius-m);
		font: 700 1rem/1.3 var(--type-display);
	}

	.alert {
		background: var(--alert-soft);
		color: var(--alert-text);
	}

	.good {
		background: var(--good-soft);
		color: var(--good-text);
	}
</style>
