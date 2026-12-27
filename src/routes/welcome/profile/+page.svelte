<script lang="ts">
	import { enhance } from '$app/forms';
	import FormMessage from '#lib/components/FormMessage.svelte';
	import Mascot from '#lib/components/Mascot.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Qui es-tu ? · HomeQuest</title>
</svelte:head>

<main class="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),2rem)] pb-[max(env(safe-area-inset-bottom),1.5rem)]">
	<header class="mb-8 text-center">
		<Mascot mood="happy" size={110} class="mx-auto" />
		<p class="mt-2 text-sm font-black tracking-wide text-lavender-600 uppercase">{data.householdName}</p>
		<h1 class="page-title mt-1">Qui es-tu ?</h1>
	</header>

	<form method="POST" action="?/select" class="grid grid-cols-2 gap-3" {@attach enhance()}>
		{#each data.members as member (member.id)}
			<button
				name="memberId"
				value={member.id}
				class={[
					'card flex flex-col items-center gap-2 py-6 transition-transform active:scale-95',
					member.id === data.activeMemberId && 'ring-4 ring-lavender-200'
				]}
			>
				<span class="grid size-16 place-items-center rounded-full text-4xl" style:background-color="{member.color}33">
					{member.avatarEmoji}
				</span>
				<span class="text-lg font-extrabold">{member.name}</span>
			</button>
		{/each}
	</form>

	<div class="mt-4">
		<FormMessage error={form?.error} />
	</div>

	<form method="POST" action="?/logout" class="mt-auto pt-8 text-center">
		<button class="font-bold text-charcoal-soft">Changer de foyer</button>
	</form>
</main>
