<script lang="ts">
	let { checked = $bindable(false), label, name }: { checked?: boolean; label: string; name?: string } = $props();
</script>

<label class="switch">
	<span>{label}</span>
	<input type="checkbox" role="switch" {name} bind:checked />
</label>

<style>
	.switch {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		min-height: 44px;
		color: var(--ink);
		font: 700 1rem/1.25 var(--type-display);
		cursor: pointer;
	}

	input {
		position: relative;
		flex-shrink: 0;
		width: 60px;
		height: 36px;
		margin: 0;
		border-radius: var(--radius-full);
		background: var(--line-strong);
		appearance: none;
		cursor: pointer;
		transition: background 200ms ease-out;
	}

	input::before {
		content: '';
		position: absolute;
		top: 4px;
		left: 4px;
		width: 28px;
		height: 28px;
		border-radius: 50%;
		background: #fff;
		box-shadow: 0 2px 0 rgb(0 0 0 / 0.16);
		transition: transform 200ms var(--settle);
	}

	input:checked {
		background: var(--hero-500);
	}

	input:checked::before {
		transform: translateX(24px);
	}

	input:focus-visible {
		outline: 3px solid var(--hero-line);
		outline-offset: 3px;
	}
</style>
