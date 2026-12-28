<script lang="ts">
	import { refreshAll } from '$app/navigation';
	import { createAction } from '#lib/api/action.svelte.ts';
	import { api, send } from '#lib/api/client.ts';
	import Button from '#lib/ui/Button.svelte';
	import Notice from '#lib/ui/Notice.svelte';

	type Device = { id: string; createdAt: string; linkedBy: string | null; linkedByMemberId: string | null };

	let { devices, memberId, timezone }: { devices: Device[]; memberId: string; timezone: string } = $props();

	const formatMoment = (date: string) =>
		new Intl.DateTimeFormat('fr-FR', {
			weekday: 'long',
			day: 'numeric',
			month: 'long',
			hour: '2-digit',
			minute: '2-digit',
			timeZone: timezone
		}).format(new Date(date));

	const origin = (device: Device) =>
		device.linkedByMemberId === memberId ? 'depuis ton compte' : `par ${device.linkedBy ?? 'un ancien membre'}`;

	const review = createAction(async (deviceId: string, verdict: 'trust' | 'evict') => {
		await send(api.auth.account.devices.review.$post({ json: { deviceId, verdict } }));
		await refreshAll();
	});
</script>

{#if review.error}<Notice>{review.error}</Notice>{/if}
{#each devices as device (device.id)}
	<section class="review">
		<h2>Un nouvel appareil est entré dans ton compte</h2>
		<p>{formatMoment(device.createdAt)}, avec un lien créé {origin(device)}.</p>
		<div class="actions">
			<Button size="s" disabled={review.pending} onclick={() => review.run(device.id, 'trust')}>C’était moi</Button>
			<Button size="s" variant="secondary" disabled={review.pending} onclick={() => review.run(device.id, 'evict')}>
				Pas moi, le déconnecter
			</Button>
		</div>
	</section>
{/each}

<style>
	.review {
		display: grid;
		gap: 8px;
		padding: 16px;
		border-radius: var(--radius-l);
		background: var(--alert-soft);
		color: var(--alert-text);
	}

	h2 {
		font: 800 1.125rem/1.2 var(--type-display);
	}

	p {
		font: 500 1rem/1.4 var(--type-body);
	}

	p::first-letter {
		text-transform: uppercase;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 10px;
		margin-top: 6px;
	}
</style>
