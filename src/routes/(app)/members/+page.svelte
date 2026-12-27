<script lang="ts">
	import { enhance } from '$app/forms';
	import AppIcon from '#lib/brand/AppIcon.svelte';
	import { mascotNames, type MascotName } from '#lib/brand/mascots/types.ts';
	import { findMascot } from '#lib/brand/roster.ts';
	import { MAX_MEMBERS, MEMBER_COLORS } from '#lib/constants.ts';
	import Avatar from '#lib/ui/Avatar.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Field from '#lib/ui/Field.svelte';
	import IconButton from '#lib/ui/IconButton.svelte';
	import LinkCard from '#lib/ui/LinkCard.svelte';
	import MascotPicker from '#lib/ui/MascotPicker.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Sheet from '#lib/ui/Sheet.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let editingId = $state<string | null>(null);
	let adding = $state(false);
	let draftMascot = $state<MascotName>('mousse');
	let leaving = $state<{ id: string; name: string } | null>(null);
	let sheetOpen = $state(false);

	const freeMascot = $derived(mascotNames.find((name) => !data.members.some((member) => member.mascot === name)) ?? 'mousse');

	const closeOnSuccess = enhance(() => async ({ result, update }) => {
		await update();
		if (result.type === 'success') {
			editingId = null;
			adding = false;
		}
		sheetOpen = false;
	});

	function askRemoval(member: { id: string; name: string }) {
		leaving = member;
		sheetOpen = true;
	}

	function toggleEditing(member: { id: string; mascot: MascotName }) {
		adding = false;
		editingId = editingId === member.id ? null : member.id;
		draftMascot = member.mascot;
	}

	function startAdding() {
		editingId = null;
		adding = true;
		draftMascot = freeMascot;
	}
</script>

<svelte:head>
	<title>Foyer · HomeQuest</title>
</svelte:head>

{#snippet colorPicker(selected: string)}
	<div class="stack" role="radiogroup" aria-label="Couleur dans le journal">
		<span class="field-title">Couleur dans le journal</span>
		<div class="colors">
			{#each MEMBER_COLORS as color, index (color)}
				<label style:--color={color}>
					<input type="radio" name="color" value={color} checked={color === selected} aria-label="Couleur {index + 1}" />
				</label>
			{/each}
		</div>
	</div>
{/snippet}

<div class="app-screen">
	<h1 class="page-title">{data.household.name}</h1>

	{#if form && 'error' in form}<Notice>{form.error}</Notice>{/if}
	{#if form && 'success' in form}<Notice tone="good">{form.success}</Notice>{/if}

	<LinkCard href="/members/mascot" title="Ta mascotte, c’est {findMascot(data.mascot).label}" detail="Couleurs et icône de l’app">
		{#snippet lead()}<AppIcon name={data.mascot} size={54} />{/snippet}
	</LinkCard>

	<section class="stack">
		<h2 class="section-title">Qui vit ici</h2>
		{#each data.members as member (member.id)}
			{const isActive = $derived(member.id === data.member.id)}
			<article class={['member', isActive && 'active']}>
				<div class="row">
					<Avatar name={member.mascot} size={50} />
					<div class="who">
						<h3>{member.name}</h3>
						{#if isActive}<p>C’est toi</p>{/if}
					</div>
					{#if !isActive}
						<form method="POST" action="?/switch" {@attach enhance()}>
							<input type="hidden" name="memberId" value={member.id} />
							<Button type="submit" size="s" variant="secondary">C’est moi</Button>
						</form>
					{/if}
					<IconButton glyph={editingId === member.id ? 'close' : 'edit'} label={editingId === member.id ? 'Fermer' : `Modifier ${member.name}`} onclick={() => toggleEditing(member)} />
				</div>

				{#if editingId === member.id}
					<form method="POST" action="?/update" class="editor" {@attach closeOnSuccess}>
						<input type="hidden" name="memberId" value={member.id} />
						<Field label="Prénom" name="name" value={member.name} maxlength={30} required />
						<MascotPicker label="Mascotte de {member.name}" bind:value={draftMascot} />
						{@render colorPicker(member.color)}
						<div class="stack">
							<Button type="submit" block>Enregistrer</Button>
							{#if !isActive}<Button variant="ghost" glyph="trash" block onclick={() => askRemoval(member)}>Retirer du foyer</Button>{/if}
						</div>
					</form>
				{/if}
			</article>
		{/each}

		{#if adding}
			<form method="POST" action="?/add" class="member editor" {@attach closeOnSuccess}>
				<Field label="Prénom" name="name" maxlength={30} required />
				<MascotPicker label="Sa mascotte" bind:value={draftMascot} />
				{@render colorPicker(MEMBER_COLORS[data.members.length % MEMBER_COLORS.length])}
				<div class="stack">
					<Button type="submit" block>Ajouter au foyer</Button>
					<Button variant="ghost" block onclick={() => (adding = false)}>Annuler</Button>
				</div>
			</form>
		{:else if data.members.length < MAX_MEMBERS}
			<Button variant="secondary" glyph="plus" block onclick={startAdding}>Ajouter quelqu’un</Button>
		{/if}
	</section>

	<form method="POST" action="?/logout">
		<Button type="submit" variant="ghost" block>Quitter ce foyer sur cet appareil</Button>
	</form>
</div>

<Sheet bind:open={sheetOpen} mascot={data.mascot} title="Retirer {leaving?.name} du foyer ?" text="Ses tâches faites restent dans le journal, sans son nom.">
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

	.active {
		border-color: var(--hero-line);
	}

	.row {
		display: flex;
		align-items: center;
		gap: 12px;
	}

	.who {
		flex: 1;
		min-width: 0;
	}

	h3 {
		overflow: hidden;
		font: 700 1.1875rem/1.2 var(--type-display);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.who p {
		margin-top: 2px;
		color: var(--hero-text);
		font: 700 0.9375rem/1.2 var(--type-body);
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
