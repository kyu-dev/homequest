<script lang="ts">
	import type { Snippet } from 'svelte';

	let { caption, scenic = false, children }: { caption: string; scenic?: boolean; children: Snippet } = $props();
</script>

<figure>
	<div class="phone">
		<div class="screen">
			<div class={['status', scenic && 'scenic']} aria-hidden="true">
				<span>9:41</span>
				<svg viewBox="0 0 54 14" width="54" height="14" fill="currentColor">
					<path d="M1 10h3v4H1zM6 7h3v7H6zM11 4h3v10h-3zM16 1h3v13h-3z" />
					<path d="M28 1h20a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4H28a4 4 0 0 1-4-4V5a4 4 0 0 1 4-4z" opacity="0.35" />
					<rect x="26" y="3" width="19" height="8" rx="2.5" />
				</svg>
			</div>
			{@render children()}
		</div>
	</div>
	<figcaption>{caption}</figcaption>
</figure>

<style>
	figure {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 18px;
		width: min(384px, calc(100vw - 2 * var(--gutter)));
		margin: 0;
	}

	.phone {
		padding: 11px;
		border-radius: 58px;
		background: oklch(0.24 0.03 var(--tint));
		box-shadow: 0 34px 60px -34px oklch(0.3 0.09 var(--tint) / 0.55);
	}

	.screen {
		position: relative;
		display: flex;
		flex-direction: column;
		height: 766px;
		overflow: hidden;
		border-radius: 47px;
		background: var(--canvas);
		color: var(--ink);
		isolation: isolate;
	}

	.status {
		position: absolute;
		z-index: 5;
		inset: 0 0 auto;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 16px 30px 0 36px;
		font: 700 0.9375rem/1 var(--type-display);
		pointer-events: none;
	}

	.scenic {
		color: var(--on-scene);
	}

	figcaption {
		color: var(--ink-soft);
		font: 600 1rem/1.4 var(--type-body);
		text-align: center;
	}
</style>
