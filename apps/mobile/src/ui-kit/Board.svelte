<script lang="ts">
	import { onMount } from 'svelte';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import type { MascotName } from '#lib/brand/mascots/types.ts';
	import { findMascot, roster } from '#lib/brand/roster.ts';
	import Avatar from '#lib/ui/Avatar.svelte';
	import IconButton from '#lib/ui/IconButton.svelte';
	import Identity from './Identity.svelte';
	import Kit from './Kit.svelte';
	import Lineup from './Lineup.svelte';
	import Screens from './Screens.svelte';
	import Spotlight from './Spotlight.svelte';

	let selected = $state<MascotName>('mousse');
	let dark = $state(false);

	const mascot = $derived(findMascot(selected));

	function readHash() {
		const match = roster.find((entry) => entry.name === location.hash.slice(1));
		if (match) selected = match.name;
	}

	function choose(name: MascotName) {
		selected = name;
		history.replaceState(history.state, '', `#${name}`);
	}

	onMount(() => {
		readHash();
		dark = matchMedia('(prefers-color-scheme: dark)').matches;
	});
</script>

<svelte:head>
	<title>HomeQuest, mascottes et UI kit</title>
</svelte:head>

<svelte:window onhashchange={readHash} />

<div class="book" data-mascot={selected} data-mode={dark ? 'dark' : 'light'}>
	<header>
		<span class="brand"><Wordmark height={30} /></span>
		<div class="picker" role="group" aria-label="Mascotte affichée">
			{#each roster as entry (entry.name)}
				<button
					type="button"
					aria-label={entry.label}
					aria-pressed={entry.name === selected}
					onclick={() => choose(entry.name)}
				>
					<Avatar name={entry.name} size={40} />
				</button>
			{/each}
		</div>
		<IconButton
			glyph={dark ? 'sun' : 'moon'}
			label={dark ? 'Passer en clair' : 'Passer en sombre'}
			onclick={() => (dark = !dark)}
		/>
	</header>

	<main>
		<section>
			<div class="intro">
				<h1>Choisis ta mascotte</h1>
				<p>Touche un personnage : le logo, les couleurs et toute l’application changent avec lui.</p>
			</div>
			<Lineup {selected} onselect={choose} />
		</section>

		<section><Spotlight {mascot} /></section>

		<section>
			<div class="intro">
				<h2>L’identité</h2>
				<p>Logo, icône, couleurs, lettres et pictos, tirés du dessin de {mascot.label}.</p>
			</div>
			<Identity name={selected} />
		</section>

		<section>
			<div class="intro">
				<h2>Le UI kit</h2>
				<p>Une règle partout : ce qui a de l’épaisseur se touche, ce qui est plat se lit.</p>
			</div>
			<Kit name={selected} />
		</section>

		<section>
			<div class="intro">
				<h2>Les écrans</h2>
				<p>Les mêmes composants, assemblés en application.</p>
			</div>
			<Screens {mascot} />
		</section>
	</main>
</div>

<style>
	.book {
		--gutter: 32px;

		min-height: 100vh;
		overflow-x: clip;
		background: var(--canvas);
		color: var(--ink);
		font-family: var(--type-body);
	}

	header {
		position: sticky;
		z-index: 20;
		top: 0;
		display: flex;
		align-items: center;
		gap: 16px;
		padding: calc(12px + env(safe-area-inset-top)) max(var(--gutter), calc(50vw - 640px)) 10px;
		background: var(--canvas);
	}

	.brand {
		min-width: 0;
		margin-right: auto;
		color: var(--logo);
	}

	.brand :global(svg) {
		max-width: 100%;
	}

	.picker {
		display: flex;
		gap: 4px;
	}

	.picker button {
		display: grid;
		place-items: center;
		width: 48px;
		height: 48px;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: none;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}

	.picker button[aria-pressed='true'] {
		box-shadow: inset 0 0 0 4px var(--hero-500);
	}

	.picker button:focus-visible {
		outline: 3px solid var(--hero-line);
		outline-offset: 2px;
	}

	main {
		display: grid;
		gap: 112px;
		max-width: 1280px;
		margin: 0 auto;
		padding: 34px var(--gutter) 60px;
		box-sizing: content-box;
	}

	section {
		min-width: 0;
	}

	.intro {
		margin-bottom: 30px;
	}

	h1,
	h2 {
		margin: 0;
		font: 900 clamp(2.5rem, 6vw, 4.5rem) / 0.96 var(--type-display);
		letter-spacing: -0.018em;
		text-wrap: balance;
	}

	h2 {
		font-size: clamp(2.125rem, 4.4vw, 3.25rem);
	}

	.intro p {
		max-width: 40em;
		margin: 14px 0 0;
		color: var(--ink-soft);
		font: 500 1.1875rem/1.5 var(--type-body);
	}

	@media (max-width: 900px) {
		.book {
			--gutter: 18px;
		}

		main {
			gap: 80px;
			box-sizing: border-box;
		}
	}

	@media (max-width: 560px) {
		header {
			gap: 8px;
		}

		.brand {
			display: none;
		}

		.picker {
			margin-right: auto;
		}
	}
</style>
