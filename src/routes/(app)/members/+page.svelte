<script lang="ts">
	import { enhance } from '$app/forms';
	import AppIcon from '#lib/brand/AppIcon.svelte';
	import { findMascot } from '#lib/brand/roster.ts';
	import { MAX_MEMBERS, MEMBER_COLORS } from '#lib/constants.ts';
	import Avatar from '#lib/ui/Avatar.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Field from '#lib/ui/Field.svelte';
	import IconButton from '#lib/ui/IconButton.svelte';
	import LinkCard from '#lib/ui/LinkCard.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Sheet from '#lib/ui/Sheet.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let editing = $state(false);
	let adding = $state(false);
	let leaving = $state<{ id: string; name: string } | null>(null);
	let sheetOpen = $state(false);

	const others = $derived(data.members.filter((member) => member.id !== data.member.id));

	const closeOnSuccess = enhance(() => async ({ result, update }) => {
		await update();
		if (result.type === 'success') {
			editing = false;
			adding = false;
		}
		sheetOpen = false;
	});

	function askRemoval(member: { id: string; name: string }) {
		leaving = member;
		sheetOpen = true;
	}
</script>

<svelte:head>
	<title>Foyer · HomeQuest</title>
</svelte:head>

<div class="app-screen">
	<h1 class="page-title">{data.household.name}</h1>

	{#if form && 'error' in form}<Notice>{form.error}</Notice>{/if}
	{#if form && 'success' in form}<Notice tone="good">{form.success}</Notice>{/if}

	<section class="stack">
		<h2 class="section-title">Toi</h2>
		<article class="member me">
			<div class="row">
				<Avatar name={data.member.mascot} size={50} />
				<h3>{data.member.name}</h3>
				<IconButton glyph={editing ? 'close' : 'edit'} label={editing ? 'Fermer' : 'Modifier mon profil'} onclick={() => (editing = !editing)} />
			</div>

			{#if editing}
				<form method="POST" action="?/updateMe" class="editor" {@attach closeOnSuccess}>
					<Field label="Ton prénom" name="name" value={data.member.name} maxlength={30} required />
					<div class="stack" role="radiogroup" aria-label="Ta couleur dans le journal">
						<span class="field-title">Ta couleur dans le journal</span>
						<div class="colors">
							{#each MEMBER_COLORS as color, index (color)}
								<label style:--color={color}>
									<input type="radio" name="color" value={color} checked={color === data.member.color} aria-label="Couleur {index + 1}" />
								</label>
							{/each}
						</div>
					</div>
					<Button type="submit" block>Enregistrer</Button>
				</form>
			{/if}
		</article>
		<LinkCard href="/members/mascot" title="Ta mascotte, c’est {findMascot(data.member.mascot).label}" detail="Tes couleurs et ton icône">
			{#snippet lead()}<AppIcon name={data.member.mascot} size={54} />{/snippet}
		</LinkCard>
	</section>

	<section class="stack">
		<h2 class="section-title">Avec toi</h2>
		{#each others as member (member.id)}
			<article class="member row">
				<Avatar name={member.mascot} size={50} />
				<h3>{member.name}</h3>
				<IconButton tone="quiet" glyph="trash" label="Retirer {member.name} du foyer" onclick={() => askRemoval(member)} />
			</article>
		{/each}

		{#if adding}
			<form method="POST" action="?/add" class="member editor" {@attach closeOnSuccess}>
				<Field label="Prénom" name="name" maxlength={30} required hint="Chacun choisit ensuite sa mascotte sur son propre appareil." />
				<div class="stack">
					<Button type="submit" block>Ajouter au foyer</Button>
					<Button variant="ghost" block onclick={() => (adding = false)}>Annuler</Button>
				</div>
			</form>
		{:else if data.members.length < MAX_MEMBERS}
			<Button variant="secondary" glyph="plus" block onclick={() => (adding = true)}>Ajouter quelqu’un</Button>
		{/if}
	</section>

	<form method="POST" action="?/logout">
		<Button type="submit" variant="ghost" block>Déconnecter cet appareil</Button>
	</form>
</div>

<Sheet bind:open={sheetOpen} mascot={data.mascot} title="Retirer {leaving?.name} du foyer ?" text="Ses tâches faites restent dans le journal, sans son nom.">
	<form method="POST" action="?/remove" {@attach closeOnSuccess}>
		<input type="hidden" name="memberId" value={leaving?.id} />
		<Button type="submit" variant="danger" size="l" block>Retirer du foyer</Button>
	</form>
	<Button variant="ghost" block onclick={() => (sheetOpen = false)}>Annuler</Button>
</Sheet>

<style>
	.member {
		padding: 14px;
		border: 2px solid var(--line);
		border-radius: var(--radius-l);
		background: var(--surface);
	}

	.me {
		border-color: var(--hero-line);
	}

	.row {
		display: flex;
		align-items: center;
		gap: 12px;
	}

	.member > :global(.quiet) {
		margin: 0 -4px 0 0;
	}

	h3 {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		font: 700 1.1875rem/1.2 var(--type-display);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.editor {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 20px;
	}

	.row + .editor {
		margin-top: 18px;
	}

	.colors {
		display: flex;
		justify-content: space-between;
	}

	.colors label {
		position: relative;
		width: 44px;
		height: 44px;
		border: 5px solid var(--surface);
		border-radius: 50%;
		background: var(--color);
		cursor: pointer;
	}

	.colors label:has(:checked) {
		box-shadow: 0 0 0 3px var(--ink);
	}

	.colors label:has(:focus-visible) {
		outline: 3px solid var(--hero-line);
		outline-offset: 5px;
	}

	.colors input {
		position: absolute;
		inset: 0;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}
</style>
