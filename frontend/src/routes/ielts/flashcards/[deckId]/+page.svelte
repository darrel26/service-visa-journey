<script lang="ts">
	import { enhance } from '$app/forms';
	import { ArrowLeft, CheckCircle2 } from '@lucide/svelte';

	let { data, form } = $props();
	let submitting = $state(false);

	const ratings = [
		{ value: 'again', label: 'Again', hint: 'Forgot' },
		{ value: 'hard', label: 'Hard', hint: 'Barely' },
		{ value: 'good', label: 'Good', hint: 'Recalled' },
		{ value: 'easy', label: 'Easy', hint: 'Instantly' }
	];

	function formatDate(iso: string): string {
		return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
	}
</script>

<svelte:head>
	<title>{data.deck.title} — Flashcards</title>
</svelte:head>

<div class="mx-auto max-w-xl space-y-5">
	<div>
		<a
			href="/ielts/flashcards"
			class="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
		>
			<ArrowLeft class="size-3.5" aria-hidden="true" /> All decks
		</a>
		<h1 class="mt-2 text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
			{data.deck.title}
		</h1>
		{#if data.current}
			<p class="mt-0.5 text-xs text-muted-foreground" aria-live="polite">{data.remaining} left this session</p>
		{/if}
	</div>

	{#if form?.error}
		<p role="alert" class="rounded-xl border border-border bg-card p-3 text-sm text-foreground">
			{form.error}
		</p>
	{/if}

	{#if data.current}
		{#key data.current.id}
			<div class="rounded-2xl border border-border bg-card p-6">
				<p class="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Front</p>
				<p class="mt-2 text-2xl font-bold text-foreground">{data.current.front}</p>

				<details class="mt-6 group">
					<summary
						class="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-border-strong px-4 text-sm font-semibold text-foreground hover:bg-secondary"
					>
						Show answer
					</summary>
					<div class="mt-4 space-y-2 border-t border-border pt-4">
						<p class="text-base text-foreground">{data.current.back}</p>
						{#if data.current.example}
							<p class="text-sm italic text-muted-foreground">{data.current.example}</p>
						{/if}
					</div>

					<form
						method="POST"
						action="?/review"
						class="mt-5"
						use:enhance={() => {
							submitting = true;
							return async ({ update }) => {
								await update();
								submitting = false;
							};
						}}
					>
						<input type="hidden" name="card_id" value={data.current.id} />
						<div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
							{#each ratings as r (r.value)}
								<button
									type="submit"
									disabled={submitting}
									name="rating"
									value={r.value}
									class="flex min-h-11 flex-col items-center justify-center rounded-lg disabled:opacity-50 border border-border-strong bg-card px-2 py-2 text-sm font-semibold text-foreground hover:bg-secondary"
								>
									{r.label}
									<span class="text-[11px] font-normal text-muted-foreground">{r.hint}</span>
								</button>
							{/each}
						</div>
					</form>
				</details>
			</div>
		{/key}
	{:else}
		<div class="rounded-2xl border border-border bg-card p-6 text-center">
			<CheckCircle2 class="mx-auto size-8 text-primary" aria-hidden="true" />
			<h2 class="mt-3 text-lg font-bold text-foreground">All caught up</h2>
			<p class="mt-1 text-sm text-muted-foreground">
				{#if data.nextDueAt}
					Next review: {formatDate(data.nextDueAt)}
				{:else}
					This deck has no cards yet.
				{/if}
			</p>
			<a
				href="/ielts/flashcards"
				class="mt-4 inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90"
			>
				Back to decks
			</a>
		</div>
	{/if}
</div>
