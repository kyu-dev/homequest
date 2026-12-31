<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { MascotName } from '#lib/brand/mascots/types.ts';
	import type { ItemIconName, ObjectName } from '#lib/brand/icons/objects.ts';
	import { EFFORT_LEVELS, TASK_ICONS, type EffortLevel } from '@homequest/domain';
	import MainNav from '#lib/ui/MainNav.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Check from '#lib/ui/Check.svelte';
	import Chip from '#lib/ui/Chip.svelte';
	import DayPicker from '#lib/ui/DayPicker.svelte';
	import Field from '#lib/ui/Field.svelte';
	import IconButton from '#lib/ui/IconButton.svelte';
	import LinkCard from '#lib/ui/LinkCard.svelte';
	import MascotPicker from '#lib/ui/MascotPicker.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import ObjectPicker from '#lib/ui/ObjectPicker.svelte';
	import Pill from '#lib/ui/Pill.svelte';
	import Progress from '#lib/ui/Progress.svelte';
	import QuestCard from '#lib/ui/QuestCard.svelte';
	import RewardCard from '#lib/ui/RewardCard.svelte';
	import Sheet from '#lib/ui/Sheet.svelte';
	import Segmented from '#lib/ui/Segmented.svelte';
	import Stepper from '#lib/ui/Stepper.svelte';
	import StreakWeek from '#lib/ui/StreakWeek.svelte';
	import Switch from '#lib/ui/Switch.svelte';
	import TaskCard from '#lib/ui/TaskCard.svelte';
	import Toast from '#lib/ui/Toast.svelte';
	import { navigation } from './screens/sample.ts';

	let { name }: { name: MascotName } = $props();

	const rooms: { label: string; object: ObjectName }[] = [
		{ label: 'Cuisine', object: 'pot' },
		{ label: 'Salle de bain', object: 'bath' },
		{ label: 'Chambre', object: 'bed' },
		{ label: 'Salon', object: 'sofa' }
	];

	let room = $state('Cuisine');
	let household = $state('Chez nous');
	let secret = $state('123');
	let rhythm = $state('days');
	let effort = $state<EffortLevel>('medium');
	let interval = $state(3);
	let days = $state([1, 4]);
	let reminders = $state(true);
	let icon = $state<ItemIconName>('broom');
	let avatar = $state<MascotName>('piou');
	let sheetOpen = $state(false);
	let tasks = $state([
		{
			title: 'Passer l’aspirateur',
			detail: 'Mercredi et dimanche',
			object: 'broom' as ObjectName,
			points: 20,
			done: false
		},
		{
			title: 'Faire les courses',
			detail: 'Le samedi',
			object: 'groceries' as ObjectName,
			points: 20,
			late: '2 jours de retard',
			done: false
		},
		{ title: 'Nettoyer les vitres', detail: 'Tous les mois', object: 'spray' as ObjectName, points: 30, done: true }
	]);
</script>

{#snippet group(title: string, content: Snippet)}
	<section class="group">
		<h3>{title}</h3>
		{@render content()}
	</section>
{/snippet}

{#snippet buttons()}
	<div class="row">
		<Button size="l">Créer notre foyer</Button>
		<Button variant="secondary">Annuler</Button>
		<Button variant="spark">Débloquer</Button>
		<Button variant="danger" glyph="trash">Supprimer</Button>
		<Button variant="ghost">Plus tard</Button>
	</div>
	<div class="row">
		<Button size="s" glyph="plus">Tâche</Button>
		<Button loading>Enregistrer</Button>
		<Button disabled>Pas encore</Button>
		<IconButton glyph="plus" label="Ajouter" tone="hero" />
		<IconButton glyph="edit" label="Modifier" />
		<IconButton glyph="calendar" label="Calendrier" />
	</div>
{/snippet}

{#snippet pills()}
	<div class="row">
		<Pill tone="flame" object="flame">12</Pill>
		<Pill tone="spark" object="spark">235</Pill>
		<Pill tone="good">Fait</Pill>
		<Pill tone="alert">En retard</Pill>
		<Pill tone="hero">Nouveau</Pill>
	</div>
	<div class="row">
		{#each rooms as item (item.label)}
			<Chip object={item.object} active={room === item.label} onclick={() => (room = item.label)}>{item.label}</Chip>
		{/each}
	</div>
{/snippet}

{#snippet fields()}
	<Field label="Nom du foyer" bind:value={household} hint="Visible par vous deux." />
	<Field
		label="Code secret"
		type="password"
		autocomplete="off"
		bind:value={secret}
		error={secret.length < 6 ? 'Il faut au moins 6 caractères.' : undefined}
	/>
{/snippet}

{#snippet recurrence()}
	<Segmented
		label="Rythme"
		bind:value={rhythm}
		options={[
			{ value: 'once', label: 'Une fois' },
			{ value: 'days', label: 'Tous les…' },
			{ value: 'week', label: 'Semaine' }
		]}
	/>
	<Stepper label="Intervalle" bind:value={interval} min={1} max={60} unit={interval > 1 ? 'jours' : 'jour'} />
	<DayPicker bind:value={days} />
	<Switch label="Nous le rappeler à 18 h" bind:checked={reminders} />
{/snippet}

{#snippet effortPicker()}
	<Segmented
		label="Niveau d’effort"
		bind:value={effort}
		options={EFFORT_LEVELS.map(({ value, label, points }) => ({ value, label: `${points} pts`, hint: label }))}
	/>
{/snippet}

{#snippet cards()}
	{#each tasks as task (task.title)}
		<TaskCard {...task}>
			{#snippet control()}
				<Check checked={task.done} label={task.title} onchange={(done) => (task.done = done)} />
			{/snippet}
		</TaskCard>
	{/each}
{/snippet}

{#snippet progress()}
	<Progress value={5} max={8} label="Progression du jour" size="l" />
	<Progress value={235} max={600} tone="spark" label="Progression de la cagnotte" />
	<Progress value={3} max={5} segmented label="Progression de la quête" />
{/snippet}

{#snippet quest()}
	<QuestCard
		title="Opération cuisine"
		object="pot"
		goal="Cuisine : les 3 tâches avant 19:45"
		done={1}
		target={3}
		bonus={20}
		timeLeft="1 h 40"
	/>
	<QuestCard title="À nous deux" object="heart" goal="" done={2} target={2} bonus={15} timeLeft="" won />
{/snippet}

{#snippet unlock()}<Button variant="spark" size="s" block>Débloquer pour 200</Button>{/snippet}

{#snippet rewards()}
	<RewardCard title="Soirée pizza" object="pizza" cost={200} balance={235} action={unlock} />
	<RewardCard title="Week-end surprise" object="suitcase" cost={600} balance={235} pinned action={unlock} />
{/snippet}

{#snippet streak()}
	<StreakWeek count={12} done={[true, true, true, true, false, false, false]} today={4} />
{/snippet}

{#snippet pickers()}
	<ObjectPicker label="Dessin de la tâche" name="kit-icon" options={TASK_ICONS.slice(0, 10)} bind:value={icon} />
	<MascotPicker label="Mascotte du profil" name="kit-mascot" bind:value={avatar} />
{/snippet}

{#snippet links()}
	<LinkCard href="#{name}" title="Arroser les plantes" detail="Demain, tous les 3 jours" object="plant">
		{#snippet trail()}<Pill size="s" tone="spark" object="spark">5</Pill>{/snippet}
	</LinkCard>
{/snippet}

{#snippet feedback()}
	<Notice tone="good">Profil mis à jour.</Notice>
	<Notice>Foyer ou mot de passe incorrect.</Notice>
	<div><Button variant="secondary" onclick={() => (sheetOpen = true)}>Ouvrir une confirmation</Button></div>
	<Toast mascot={name} onundo={() => {}}>Vaisselle, +10</Toast>
	<div class="nav"><MainNav items={navigation} current="today" /></div>
{/snippet}

<div class="kit">
	<div class="column">
		{@render group('Boutons', buttons)}
		{@render group('Tâches', cards)}
		{@render group('Récompenses', rewards)}
		{@render group('Champs', fields)}
		{@render group('Choix en images', pickers)}
		{@render group('Lien vers un détail', links)}
	</div>
	<div class="column">
		{@render group('Compteurs et filtres', pills)}
		{@render group('Récurrence', recurrence)}
		{@render group('Effort', effortPicker)}
		{@render group('Quête', quest)}
		{@render group('Série', streak)}
		{@render group('Progression', progress)}
		{@render group('Confirmation et navigation', feedback)}
	</div>
</div>

<Sheet bind:open={sheetOpen} mascot={name} title="Supprimer la vaisselle ?" text="Son historique partira avec elle.">
	<Button variant="danger" size="l" block onclick={() => (sheetOpen = false)}>Supprimer pour de bon</Button>
	<Button variant="ghost" block onclick={() => (sheetOpen = false)}>Non, on la garde</Button>
</Sheet>

<style>
	.kit {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		align-items: start;
		gap: 48px 56px;
	}

	.column {
		display: grid;
		gap: 48px;
		min-width: 0;
	}

	.group {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 16px;
		min-width: 0;
	}

	h3 {
		margin: 0;
		font: 800 1.375rem/1.1 var(--type-display);
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
	}

	.nav {
		overflow: hidden;
		border: 2px solid var(--line);
		border-top: 0;
		border-radius: 0 0 26px 26px;
	}

	@media (max-width: 900px) {
		.kit {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
