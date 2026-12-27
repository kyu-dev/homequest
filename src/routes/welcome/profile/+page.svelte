<script lang="ts">
	import { enhance } from '$app/forms';
	import FormMessage from '#lib/components/FormMessage.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Qui es-tu ? · HomeQuest</title>
</svelte:head>

<main class="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),2rem)] pb-[max(env(safe-area-inset-bottom),1.5rem)]">
	<header class="mb-8 text-center">
		<p class="font-bold text-charcoal-soft">{data.householdName}</p>
		<h1 class="mt-1 text-3xl font-black">Qui es-tu ?</h1>
	</header>

	<form method="POST" action="?/select" class="grid grid-cols-2 gap-3" {@attach enhance()}>
		{#each data.members as member (member.id)}
			<button
				name="memberId"
				value={member.id}
				class={[
					'card flex flex-col items-center gap-2 py-6 transition-transform active:translate-y-1',
					member.id === data.activeMemberId && 'border-sage-500'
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
