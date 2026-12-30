<script lang="ts">
	import { formatDayLabel, formatTime, joinNames } from '@homequest/domain';
	import Mascot from '#lib/brand/mascots/Mascot.svelte';
	import AppHeader from '#lib/components/AppHeader.svelte';
	import Avatar from '#lib/ui/Avatar.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Pill from '#lib/ui/Pill.svelte';
	import Segmented from '#lib/ui/Segmented.svelte';
	import Tile from '#lib/ui/Tile.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const metricOptions = [
		{ value: 'tasksDone', label: 'Tâches faites' },
		{ value: 'points', label: 'Points gagnés' }
	];

	let metric = $state<string>('tasksDone');

	const recap = $derived(
		data.members
			.map((member) => {
				const week = data.weekly.byMember.find((row) => row.memberId === member.id);
				return { ...member, tasksDone: week?.tasksDone ?? 0, points: week?.points ?? 0 };
			})
			.map((member) => ({ ...member, value: metric === 'points' ? member.points : member.tasksDone }))
			.sort((a, b) => b.value - a.value || a.name.localeCompare(b.name, 'fr'))
	);
	const maxValue = $derived(Math.max(1, ...recap.map((member) => member.value)));

	const kindLabels = { task: 'Tâche', quest: 'Quête réussie', reward: 'Récompense' };
	const kindTones = { task: 'neutral', quest: 'hero', reward: 'spark' } as const;
</script>

<svelte:head>
	<title>Journal · HomeQuest</title>
</svelte:head>

<div class="app-screen wide">
	<AppHeader {data} />
	<header class="page-heading"><h1 class="page-title">Journal</h1></header>

	<div class="columns">
		<div class="column">
			<section class="recap">
				<div class="scene">
					<Mascot name={data.mascot} mood={data.weekly.tasksDone > 0 ? 'cheer' : 'nudge'} size={104} />
					<h2>{data.weekly.tasksDone > 0 ? 'Belle semaine, l’équipe' : 'On s’y met cette semaine ?'}</h2>
				</div>
				<dl>
					<div>
						<dt>{data.weekly.tasksDone > 1 ? 'tâches faites' : 'tâche faite'}</dt>
						<dd>{data.weekly.tasksDone}</dd>
					</div>
					<div>
						<dt>{data.weekly.pointsEarned > 1 ? 'points gagnés' : 'point gagné'}</dt>
						<dd>{data.weekly.pointsEarned}</dd>
					</div>
				</dl>
				<div class="switch">
					<Segmented label="Afficher par membre" name="recapMetric" bind:value={metric} options={metricOptions} />
				</div>
				<ul aria-label={metric === 'points' ? 'Points gagnés par membre' : 'Tâches faites par membre'}>
					{#each recap as member (member.id)}
						<li>
							<Avatar name={member.mascot} size={36} />
							<span class="name">{member.name}</span>
							<span class="track">
								<i style:width="{(member.value / maxValue) * 100}%" style:background={member.color}></i>
							</span>
							<b>{member.value}</b>
						</li>
					{/each}
				</ul>
			</section>
		</div>
		<div class="column">
			{#each data.days as group (group.day)}
				<section class="stack">
					<h2 class="section-title first-letter:uppercase">{formatDayLabel(group.day, data.today)}</h2>
					<ul class="feed">
						{#each group.events as event (event.kind + event.id)}
							<li>
								<Tile object={event.icon} size={46} tone={kindTones[event.kind]} />
								<span class="body">
									<b>{event.title}</b>
									<small>
										{event.participantNames.length > 0 ? joinNames(event.participantNames) : kindLabels[event.kind]},
										{formatTime(new Date(event.at), data.household.timezone)}
									</small>
								</span>
								<Pill size="s" tone={event.points < 0 ? 'neutral' : 'spark'} object="spark">
									{event.points > 0 ? '+' : '−'}{Math.abs(event.points)}
								</Pill>
							</li>
						{/each}
					</ul>
				</section>
			{:else}
				<EmptyState
					mascot={data.mascot}
					title="L’aventure commence ici"
					text="Chaque tâche faite s’écrira dans ce journal."
				/>
			{/each}
		</div>
	</div>
</div>

<style>
	.recap {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		overflow: hidden;
		border: 2px solid var(--line);
		border-radius: var(--radius-l);
		background: var(--surface);

		@media (min-width: 768px) {
			position: sticky;
			top: 28px;
		}
	}

	.scene {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 16px 18px 12px 14px;
		background: linear-gradient(var(--scene-from), var(--scene-to));
		color: var(--on-scene);
	}

	h2 {
		text-wrap: balance;
	}

	.scene h2 {
		font: 900 1.4375rem/1.1 var(--type-display);
	}

	dl {
		display: grid;
		grid-template-columns: 1fr 1fr;
		padding: 16px 18px 4px;
	}

	dl > div {
		display: flex;
		flex-direction: column-reverse;
		gap: 2px;
	}

	dt {
		color: var(--ink-soft);
		font: 600 0.9375rem/1.2 var(--type-body);
	}

	dd {
		margin: 0;
		font: 900 2.25rem/1 var(--type-display);
		font-variant-numeric: tabular-nums;
	}

	.switch {
		padding: 8px 18px 0;
	}

	.recap ul {
		display: grid;
		gap: 10px;
		padding: 14px 18px 18px;
	}

	.recap li {
		display: grid;
		grid-template-columns: 36px minmax(0, 84px) minmax(0, 1fr) 1.5em;
		align-items: center;
		gap: 10px;
		font: 700 0.9375rem/1.2 var(--type-display);
	}

	.name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.track {
		height: 14px;
		overflow: hidden;
		border-radius: var(--radius-full);
		background: var(--sunken);
	}

	.track i {
		display: block;
		height: 100%;
		border-radius: inherit;
	}

	.recap b {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}

	.feed {
		display: grid;
		gap: 14px;
	}

	.feed li {
		display: flex;
		align-items: center;
		gap: 12px;
		min-width: 0;
	}

	.body {
		display: grid;
		flex: 1;
		gap: 3px;
		min-width: 0;
	}

	.body > * {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.body b {
		font: 700 1.0625rem/1.2 var(--type-display);
	}

	.body small {
		color: var(--ink-soft);
		font: 600 0.875rem/1.2 var(--type-body);
	}
</style>
