<script lang="ts">
	import { enhance } from '$app/forms';
	import EmojiPicker from '#lib/components/EmojiPicker.svelte';
	import FormMessage from '#lib/components/FormMessage.svelte';
	import { AVATAR_EMOJIS, MEMBER_COLORS } from '#lib/constants.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let editingId = $state<string | null>(null);
	let adding = $state(false);

	const closeOnSuccess = enhance(() => async ({ result, update }) => {
		await update();
		if (result.type === 'success') {
			editingId = null;
			adding = false;
		}
	});
</script>

<svelte:head>
	<title>Membres · HomeQuest</title>
</svelte:head>

{#snippet colorPicker(selected: string)}
	<fieldset>
		<legend class="label">Couleur</legend>
		<div class="flex gap-2">
			{#each MEMBER_COLORS as color (color)}
				<label class="relative">
					<input class="peer sr-only" type="radio" name="color" value={color} checked={color === selected} />
					<span class="block size-9 rounded-full border-4 border-white ring-2 ring-cream-200 peer-checked:ring-charcoal" style:background-color={color}></span>
				</label>
			{/each}
		</div>
	</fieldset>
{/snippet}

<h1 class="mb-1 text-2xl font-black">Le foyer</h1>
<p class="mb-5 font-semibold text-charcoal-soft">Touche un profil pour devenir ce membre.</p>

<div class="mb-4"><FormMessage error={form?.error} /></div>
{#if form?.success}
	<p class="mb-4 rounded-2xl bg-sage-100 px-4 py-3 text-sm font-bold text-sage-700">{form.success}</p>
{/if}

<ul class="flex flex-col gap-3">
	{#each data.members as member (member.id)}
		{const isActive = $derived(member.id === data.member.id)}
		<li class={['card', isActive && 'border-sage-500']}>
			<div class="flex items-center gap-3">
				<form method="POST" action="?/switch" class="flex min-w-0 flex-1" {@attach enhance()}>
					<input type="hidden" name="memberId" value={member.id} />
					<button class="flex min-w-0 flex-1 items-center gap-3 text-left" disabled={isActive}>
						<span class="grid size-12 shrink-0 place-items-center rounded-full text-3xl" style:background-color="{member.color}33">{member.avatarEmoji}</span>
						<span class="min-w-0">
							<span class="block truncate text-lg font-extrabold">{member.name}</span>
							{#if isActive}<span class="text-xs font-bold text-sage-600">C'est toi</span>{/if}
						</span>
					</button>
				</form>
				<button class="btn btn-soft btn-sm" onclick={() => (editingId = editingId === member.id ? null : member.id)}>
					{editingId === member.id ? 'Fermer' : 'Modifier'}
				</button>
			</div>

			{#if editingId === member.id}
				<form method="POST" action="?/update" class="mt-4 flex flex-col gap-4 border-t-2 border-cream-100 pt-4" {@attach closeOnSuccess}>
					<input type="hidden" name="memberId" value={member.id} />
					<div>
						<label class="label" for="name-{member.id}">Prénom</label>
						<input class="input" id="name-{member.id}" name="name" value={member.name} maxlength="30" required />
					</div>
					<EmojiPicker name="avatarEmoji" label="Avatar" options={AVATAR_EMOJIS} value={member.avatarEmoji} />
					{@render colorPicker(member.color)}
					<div class="flex gap-2">
						<button class="btn btn-primary flex-1">Enregistrer</button>
						{#if !isActive}
							<button class="btn btn-danger" formaction="?/remove">Supprimer</button>
						{/if}
					</div>
				</form>
			{/if}
		</li>
	{/each}
</ul>

{#if data.members.length < 6}
	{#if adding}
		<form method="POST" action="?/add" class="card mt-3 flex flex-col gap-4" {@attach closeOnSuccess}>
			<div>
				<label class="label" for="new-name">Prénom</label>
				<input class="input" id="new-name" name="name" maxlength="30" required />
			</div>
			<EmojiPicker name="avatarEmoji" label="Avatar" options={AVATAR_EMOJIS} />
			{@render colorPicker(MEMBER_COLORS[data.members.length % MEMBER_COLORS.length])}
			<div class="flex gap-2">
				<button class="btn btn-primary flex-1">Ajouter</button>
				<button type="button" class="btn btn-soft" onclick={() => (adding = false)}>Annuler</button>
			</div>
		</form>
	{:else}
		<button class="btn btn-soft mt-3 w-full" onclick={() => (adding = true)}>+ Ajouter un membre</button>
	{/if}
{/if}

<form method="POST" action="?/logout" class="mt-10 text-center">
	<button class="font-bold text-charcoal-soft">Se déconnecter du foyer</button>
</form>
