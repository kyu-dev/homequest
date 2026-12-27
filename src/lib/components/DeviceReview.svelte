<script lang="ts">
	import { enhance } from '$app/forms';
	import Button from '#lib/ui/Button.svelte';

	type Device = { id: string; createdAt: Date; linkedBy: string | null; linkedByMemberId: string | null };

	let { devices, memberId, timezone }: { devices: Device[]; memberId: string; timezone: string } = $props();

	const formatMoment = (date: Date) =>
		new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: timezone }).format(date);

	const origin = (device: Device) => (device.linkedByMemberId === memberId ? 'depuis ton compte' : `par ${device.linkedBy ?? 'un ancien membre'}`);

	const review = enhance(() => ({ update }) => update({ navigate: false }));
</script>

{#each devices as device (device.id)}
	<form method="POST" class="review" {@attach review}>
		<input type="hidden" name="deviceId" value={device.id} />
		<h2>Un nouvel appareil est entré dans ton compte</h2>
		<p>{formatMoment(device.createdAt)}, avec un lien créé {origin(device)}.</p>
		<div class="actions">
			<Button type="submit" size="s" formaction="/members/access?/trust">C’était moi</Button>
			<Button type="submit" size="s" variant="secondary" formaction="/members/access?/evict">Pas moi, le déconnecter</Button>
		</div>
	</form>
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
