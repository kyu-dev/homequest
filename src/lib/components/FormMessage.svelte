<script lang="ts">
	let { error }: { error?: string | null } = $props();
</script>

{#if error}
	<p class="rounded-2xl bg-peach-100 px-4 py-3 text-sm font-bold text-peach-600" role="alert">
		{error}
	</p>
{/if}
