<script lang="ts">
	import { ArrowLeft, ArrowRight, Layers } from '@lucide/svelte';

	let { data } = $props();

	const skillLabel: Record<string, string> = {
		reading: 'Reading',
		writing: 'Writing',
		listening: 'Listening'
	};

	const personalDecks = $derived(data.decks.filter((d) => d.owner_user_id));
	const sharedDecks = $derived(data.decks.filter((d) => !d.owner_user_id));

	const trackLabel: Record<string, string> = {
		academic: 'Academic',
		general: 'General Training',
		both: 'All tracks'
	};
</script>

<svelte:head>
	<title>IELTS Flashcards — Mobility Prep</title>
</svelte:head>

{#snippet deckGrid(decks: typeof data.decks)}
	<ul class="grid gap-3 sm:grid-cols-2">
		{#each decks as deck (deck.id)}
			<li class="rounded-xl border border-border bg-card p-4">
				<div class="flex items-start justify-between gap-3">
					<div>
						<h2 class="text-base font-bold text-foreground">{deck.title}</h2>
						<p class="mt-0.5 text-xs text-muted-foreground">
							{deck.skill ? `From your ${skillLabel[deck.skill]} attempts` : trackLabel[deck.track]}
						</p>
					</div>
					<Layers class="size-5 text-muted-foreground" aria-hidden="true" />
				</div>
				{#if deck.description}
					<p class="mt-2 text-sm text-muted-foreground">{deck.description}</p>
				{/if}
				<p class="mt-3 text-sm text-foreground">
					<span class="font-bold">{deck.dueCards}</span> due · {deck.totalCards} cards
				</p>
				<a
					href={`/ielts/flashcards/${deck.id}`}
					class="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
				>
					{deck.dueCards > 0 ? 'Study now' : 'View deck'}
					<ArrowRight class="size-3.5" aria-hidden="true" />
				</a>
			</li>
		{/each}
	</ul>
{/snippet}

<div class="space-y-6">
	<div>
		<a
			href="/ielts"
			class="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
		>
			<ArrowLeft class="size-3.5" aria-hidden="true" /> IELTS hub
		</a>
		<h1 class="mt-2 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
			Flashcards
		</h1>
		<p class="mt-1 max-w-2xl text-sm text-muted-foreground">
			Short daily reviews. Cards you miss come back sooner; cards you know come back later.
		</p>
	</div>

	{#if data.loadError}
		<p role="alert" class="rounded-xl border border-border bg-card p-4 text-sm text-foreground">
			{data.loadError}
		</p>
	{:else if data.decks.length === 0}
		<p class="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
			No decks published yet.
		</p>
	{:else}
		{#if personalDecks.length > 0}
			<section class="space-y-3" aria-labelledby="weak-heading">
				<h2 id="weak-heading" class="text-sm font-bold text-foreground">My weaknesses</h2>
				{@render deckGrid(personalDecks)}
			</section>
		{/if}
		{#if sharedDecks.length > 0}
			<section
				class="space-y-3"
				aria-labelledby={personalDecks.length > 0 ? 'shared-heading' : undefined}
			>
				{#if personalDecks.length > 0}
					<h2 id="shared-heading" class="text-sm font-bold text-foreground">Study decks</h2>
				{/if}
				{@render deckGrid(sharedDecks)}
			</section>
		{/if}
	{/if}
</div>
