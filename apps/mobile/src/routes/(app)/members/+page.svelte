<script lang="ts">
	import { goto, refreshAll } from '$app/navigation';
	import { MAX_MEMBERS, MEMBER_COLORS } from '@homequest/domain';
	import { api, send } from '#lib/api/client.ts';
	import { signOut } from '#lib/api/account.ts';
	import { createAction } from '#lib/api/action.svelte.ts';
	import AppIcon from '#lib/brand/AppIcon.svelte';
	import { findMascot } from '#lib/brand/roster.ts';
	import QuestPaceSetting from '#lib/components/QuestPaceSetting.svelte';
	import SubmitForm from '#lib/components/SubmitForm.svelte';
	import Avatar from '#lib/ui/Avatar.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Field from '#lib/ui/Field.svelte';
	import IconButton from '#lib/ui/IconButton.svelte';
	import LinkCard from '#lib/ui/LinkCard.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let editing = $state(false);
	let adding = $state(false);
	let notice = $state<string | null>(null);

	const others = $derived(data.members.filter((member) => member.id !== data.member.id));

	async function updateMe(form: FormData) {
		await send(api.household.me.$put({ json: { name: String(form.get('name')), color: String(form.get('color')) } }));
		await refreshAll();
		editing = false;
		notice = 'Profil mis à jour.';
	}

	async function addMember(form: FormData) {
		const { id } = await send(api.household.members.$post({ json: { name: String(form.get('name')) } }));
		await goto(`/members/${id}`, { refreshAll: true });
	}

	const disconnect = createAction(async () => {
		await signOut();
		await goto('/welcome');
	});

	function describeAccess(member: { hasAccount: boolean }) {
		return member.hasAccount ? 'Dans la maison' : 'Pas encore là, envoie son invitation';
	}
</script>

<svelte:head>
	<title>Foyer · HomeQuest</title>
</svelte:head>

<div class="app-screen wide">
	<h1 class="page-title">{data.household.name}</h1>

	{#if notice}<Notice tone="good">{notice}</Notice>{/if}

	<div class="columns">
		<section class="column stack">
			<h2 class="section-title">Toi</h2>
			<article class="member me">
				<div class="row">
					<Avatar name={data.member.mascot} size={50} />
					<h3>{data.member.name}</h3>
					<IconButton
						glyph={editing ? 'close' : 'edit'}
						label={editing ? 'Fermer' : 'Modifier mon profil'}
						onclick={() => (editing = !editing)}
					/>
				</div>

				{#if editing}
					<div class="editor">
						<SubmitForm label="Enregistrer" size="m" onsubmit={updateMe}>
							<Field label="Ton prénom" name="name" value={data.member.name} maxlength={30} required />
							<div class="stack" role="radiogroup" aria-label="Ta couleur dans le journal">
								<span class="field-title">Ta couleur dans le journal</span>
								<div class="colors">
									{#each MEMBER_COLORS as color, index (color)}
										<label style:--color={color}>
											<input
												type="radio"
												name="color"
												value={color}
												checked={color === data.member.color}
												aria-label="Couleur {index + 1}"
											/>
										</label>
									{/each}
								</div>
							</div>
						</SubmitForm>
					</div>
				{/if}
			</article>
			<LinkCard
				href="/members/mascot"
				title="Ta mascotte, c’est {findMascot(data.member.mascot).label}"
				detail="Tes couleurs et ton icône"
			>
				{#snippet lead()}<AppIcon name={data.member.mascot} size={54} />{/snippet}
			</LinkCard>
		</section>

		<div class="column">
			<section class="stack">
				<h2 class="section-title">Avec toi</h2>
				{#each others as member (member.id)}
					<LinkCard href="/members/{member.id}" title={member.name} detail={describeAccess(member)}>
						{#snippet lead()}<Avatar name={member.mascot} size={50} />{/snippet}
					</LinkCard>
				{/each}

				{#if adding}
					<div class="member editor">
						<SubmitForm label="Ajouter au foyer" size="m" onsubmit={addMember}>
							<Field label="Prénom" name="name" maxlength={30} required hint="Tu lui enverras un lien juste après." />
						</SubmitForm>
						<Button variant="ghost" block onclick={() => (adding = false)}>Annuler</Button>
					</div>
				{:else if data.members.length < MAX_MEMBERS}
					<Button variant="secondary" glyph="plus" block onclick={() => (adding = true)}>Ajouter quelqu’un</Button>
				{/if}
			</section>
			<QuestPaceSetting pace={data.household.questPace} />
		</div>
	</div>

	{#if disconnect.error}<Notice>{disconnect.error}</Notice>{/if}
	<Button variant="ghost" block loading={disconnect.pending} onclick={() => disconnect.run()}>
		Déconnecter cet appareil
	</Button>
</div>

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
		gap: 12px;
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
