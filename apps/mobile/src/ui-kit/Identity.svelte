<script lang="ts">
	import AppIcon from '#lib/brand/AppIcon.svelte';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import Glyph from '#lib/brand/icons/Glyph.svelte';
	import ObjectIcon from '#lib/brand/icons/ObjectIcon.svelte';
	import { glyphNames } from '#lib/brand/icons/glyphs.ts';
	import { objectNames } from '#lib/brand/icons/objects.ts';
	import type { MascotName } from '#lib/brand/mascots/types.ts';

	let { name }: { name: MascotName } = $props();

	const contrast: Record<MascotName, string> = { tison: '6,1', mousse: '5,0', bzou: '9,0', octave: '4,9', piou: '5,6' };
	const ramp = [
		{ token: '--hero-100', role: 'Fond doux' },
		{ token: '--hero-300', role: 'Contour actif' },
		{ token: '--hero-500', role: 'Action' },
		{ token: '--hero-600', role: 'Épaisseur' },
		{ token: '--hero-700', role: 'Texte' }
	];
	const signals = [
		{ token: '--flame', role: 'Série' },
		{ token: '--spark', role: 'Points' },
		{ token: '--good', role: 'Réussi' },
		{ token: '--alert', role: 'Supprimer' },
		{ token: '--ink', role: 'Encre' }
	];
</script>

<div class="board">
	<div class="panel logo">
		<Wordmark height={86} />
		<p>Une maison dans le « o », une étincelle dans le « Q » : le foyer et les points, dans le nom.</p>
	</div>
	<div class="panel reversed"><Wordmark height={44} /></div>
	<div class="panel dark"><AppIcon {name} size={64} /><Wordmark height={34} /></div>

	<div class="panel icons">
		<AppIcon {name} size={208} />
		<div>
			<AppIcon {name} size={80} />
			<AppIcon {name} size={52} />
			<AppIcon {name} size={30} />
		</div>
		<p>L’icône reste lisible à 30 px : deux yeux, une couleur, une silhouette.</p>
	</div>

	<div class="panel colors">
		<ul class="ramp">
			{#each ramp as swatch (swatch.token)}
				<li><span style:background="var({swatch.token})"></span>{swatch.role}</li>
			{/each}
		</ul>
		<ul class="signals">
			{#each signals as swatch (swatch.token)}
				<li><span style:background="var({swatch.token})"></span>{swatch.role}</li>
			{/each}
		</ul>
		<p>
			Une seule couleur d’action par écran. Texte sur bouton : contraste {contrast[name]}:1, au-dessus du seuil AA de
			4,5.
		</p>
	</div>

	<div class="panel type">
		<p class="big">Gabarito</p>
		<p class="run">Vaisselle faite, +10</p>
		<p class="figures">0123456789</p>
		<p class="body">Figtree porte les textes courants : « Arroser les plantes, salon, tous les 3 jours ».</p>
	</div>

	<div class="panel objects">
		<ul>
			{#each objectNames as object (object)}
				<li><ObjectIcon name={object} size={52} /></li>
			{/each}
		</ul>
		<p>
			{objectNames.length} objets dessinés comme la mascotte : même lumière en haut, même ombre franche en bas. Ils
			remplacent les emojis, qui changent d’un téléphone à l’autre.
		</p>
	</div>

	<div class="panel glyphs">
		<ul>
			{#each glyphNames as glyph (glyph)}
				<li><Glyph name={glyph} size={28} tinted /></li>
			{/each}
		</ul>
		<p>{glyphNames.length} pictos d’interface, trait rond de 2,6 sur une grille de 24.</p>
	</div>
</div>

<style>
	.board {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		gap: 16px;
	}

	.panel {
		display: grid;
		align-content: center;
		gap: 20px;
		min-width: 0;
		padding: 32px;
		border-radius: 34px;
		background: var(--surface);
	}

	.panel :global(svg) {
		max-width: 100%;
	}

	p {
		max-width: 46ch;
		margin: 0;
		color: var(--ink-soft);
		font: 500 1.0625rem/1.5 var(--type-body);
	}

	.logo {
		grid-row: span 2;
		grid-column: span 8;
		min-height: 330px;
		color: var(--logo);
	}

	.logo :global(svg) {
		width: min(100%, 700px);
		height: auto;
	}

	.reversed {
		grid-column: span 4;
		place-content: center;
		background: var(--hero-500);
		color: var(--on-hero);
	}

	.dark {
		display: flex;
		grid-column: span 4;
		align-items: center;
		justify-content: center;
		gap: 14px;
		background: oklch(0.24 0.055 var(--tint));
		color: #fff;
	}

	.dark :global(svg:last-child) {
		min-width: 0;
		height: auto;
	}

	.icons {
		grid-column: span 5;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 24px;
	}

	.icons > div {
		display: grid;
		align-content: space-between;
	}

	.icons p {
		grid-column: 1 / -1;
	}

	.colors {
		grid-column: span 7;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.ramp,
	.signals {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 10px;
	}

	.ramp li,
	.signals li {
		display: grid;
		gap: 8px;
		color: var(--ink);
		font: 700 0.9375rem/1.2 var(--type-display);
	}

	.ramp span {
		height: 104px;
		border-radius: 22px;
	}

	.signals span {
		height: 52px;
		border-radius: 18px;
	}

	.type {
		grid-column: span 5;
		gap: 10px;
	}

	.type .big {
		color: var(--ink);
		font: 900 clamp(3.25rem, 7vw, 5.25rem) / 0.95 var(--type-display);
		letter-spacing: -0.02em;
	}

	.type .run {
		color: var(--hero-text);
		font: 800 1.75rem/1.1 var(--type-display);
	}

	.type .figures {
		color: var(--ink);
		font: 700 1.75rem/1.1 var(--type-display);
		font-variant-numeric: tabular-nums;
	}

	.type .body {
		margin-top: 8px;
	}

	.objects {
		grid-column: span 7;
	}

	.objects ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(62px, 1fr));
		gap: 18px 10px;
	}

	.objects li {
		display: grid;
		place-items: center;
	}

	.glyphs {
		grid-column: 1 / -1;
		color: var(--ink);
	}

	.glyphs ul {
		display: flex;
		flex-wrap: wrap;
		gap: 18px 26px;
	}

	@media (max-width: 900px) {
		.panel {
			grid-column: 1 / -1;
			padding: 26px 22px;
		}

		.logo {
			min-height: 220px;
		}

		.reversed,
		.dark {
			min-height: 130px;
		}

		.ramp li,
		.signals li {
			font-size: 0.8125rem;
		}

		.ramp span {
			height: 72px;
			border-radius: 18px;
		}
	}

	@media (max-width: 420px) {
		.icons > :global(svg) {
			width: 168px;
			height: 168px;
		}
	}
</style>
