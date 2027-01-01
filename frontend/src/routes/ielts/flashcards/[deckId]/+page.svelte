<script lang="ts">
	import { tick } from 'svelte';
	import { enhance } from '$app/forms';
	import { ArrowLeft, CheckCircle2 } from '@lucide/svelte';
	import VocabCard from '#lib/components/ielts/VocabCard.svelte';
	import { initialState, schedule } from '#lib/ielts/flashcards/srs.ts';
	import { isSpeechSupported, speakTerm } from '#lib/ielts/flashcards/speech.ts';
	import type { FlashcardRating } from '#lib/ielts/flashcards/types.ts';

	let { data, form } = $props();
	let submitting = $state(false);
	let revealed = $state(false);
	let showExampleHint = $state(false);
	let showUsageHint = $state(false);
	let reviewedCount = $state(0);
	let termEl = $state<HTMLElement | null>(null);
	let doneHeadingEl = $state<HTMLElement | null>(null);
	let formEl = $state<HTMLFormElement | null>(null);

	const ratings: readonly { value: FlashcardRating; label: string; key: string }[] = [
		{ value: 'again', label: 'Again', key: '1' },
		{ value: 'hard', label: 'Hard', key: '2' },
		{ value: 'good', label: 'Good', key: '3' },
		{ value: 'easy', label: 'Easy', key: '4' }
	];

	function formatInterval(days: number): string {
		if (days <= 0) return 'Now';
		if (days === 1) return '1 day';
		if (days < 30) return `${days} days`;
		const months = Math.round(days / 30);
		return months === 1 ? '1 mo' : `${months} mo`;
	}

	const intervalPreview = $derived.by(() => {
		const now = new Date();
		const base = data.currentSrs ?? initialState(now);
		return {
			again: formatInterval(schedule(base, 'again', now).intervalDays),
			hard: formatInterval(schedule(base, 'hard', now).intervalDays),
			good: formatInterval(schedule(base, 'good', now).intervalDays),
			easy: formatInterval(schedule(base, 'easy', now).intervalDays)
		} satisfies Record<FlashcardRating, string>;
	});

	const sessionTotal = $derived(reviewedCount + data.remaining);
	const progressPct = $derived(
		sessionTotal > 0 ? Math.min(100, Math.round((reviewedCount / sessionTotal) * 100)) : 0
	);

	function formatDate(iso: string): string {
		return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
	}

	function handleKeydown(event: KeyboardEvent) {
		if (!data.current || submitting) return;
		if (event.metaKey || event.ctrlKey || event.altKey) return;
		const target = event.target as HTMLElement | null;
		if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

		const key = event.key.toLowerCase();
		if (!revealed) {
			if (event.code === 'Space') {
				event.preventDefault();
				revealed = true;
			} else if (key === 'h' && data.current.usage_note) {
				event.preventDefault();
				showUsageHint = !showUsageHint;
			} else if (key === 'e' && data.current.example) {
				event.preventDefault();
				showExampleHint = !showExampleHint;
			} else if (key === 'p' && isSpeechSupported()) {
				event.preventDefault();
				speakTerm(data.current.front);
			}
			return;
		}

		if (key === 'p' && isSpeechSupported()) {
			event.preventDefault();
			speakTerm(data.current.front);
			return;
		}

		const match = ratings.find((r) => r.key === key);
		if (match && formEl) {
			event.preventDefault();
			const btn = formEl.querySelector<HTMLButtonElement>(`button[value="${match.value}"]`);
			btn?.click();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<svelte:head>
	<title>{data.deck.title} — Flashcards</title>
</svelte:head>

<div class="mx-auto max-w-xl space-y-5">
	<div>
		<a
			href="/ielts/flashcards"
			class="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
		>
			<ArrowLeft class="size-3.5" aria-hidden="true" /> All decks
		</a>
		<h1 class="mt-1 text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
			{data.deck.title}
		</h1>
		{#if data.current}
			<div class="mt-2 space-y-1.5">
				<div class="flex items-center justify-between text-xs text-muted-foreground" aria-live="polite">
					<span>{reviewedCount > 0 ? `${reviewedCount} studied · ` : ''}{data.remaining} left this session</span>
					{#if sessionTotal > 0}
						<span class="font-mono">{progressPct}%</span>
					{/if}
				</div>
				<div class="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
					<div
						class="h-full rounded-full bg-primary transition-[width] duration-300"
						style={`width: ${progressPct}%`}
					></div>
				</div>
			</div>
		{/if}
	</div>

	{#if form?.error}
		<p role="alert" class="rounded-xl border border-border bg-card p-3 text-sm text-foreground">
			{form.error}
		</p>
	{/if}

	{#if data.current}
		{#key data.current.id}
			<VocabCard
				card={data.current}
				skill={data.deck.skill ?? null}
				bind:termEl
				bind:revealed
				bind:showExampleHint
				bind:showUsageHint
			>
				<form
					bind:this={formEl}
					method="POST"
					action="?/review"
					class="mt-5"
					{@attach (node) => {
						const action = enhance(node, () => {
							submitting = true;
							return async ({ result, update }) => {
								await update();
								submitting = false;
								if (result.type === 'success') {
									reviewedCount += 1;
									revealed = false;
									showExampleHint = false;
									showUsageHint = false;
								}
								await tick();
								(termEl ?? doneHeadingEl)?.focus();
							};
						});
						return () => action.destroy();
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
								class="flex min-h-11 flex-col items-center justify-center rounded-xl border border-border-strong bg-card px-2 py-2 text-sm font-semibold text-foreground hover:bg-secondary disabled:opacity-50"
							>
								<span class="flex items-center gap-1">
									{r.label}
									<kbd
										class="hidden rounded bg-secondary px-1 py-0.5 font-mono text-[10px] font-normal text-muted-foreground sm:inline"
										>{r.key}</kbd
									>
								</span>
								<span class="text-[11px] font-normal text-muted-foreground"
									>{intervalPreview[r.value]}</span
								>
							</button>
						{/each}
					</div>
				</form>
			</VocabCard>
			<p class="hidden text-center text-xs text-muted-foreground sm:block">
				Shortcuts: <kbd class="rounded bg-secondary px-1 py-0.5 font-mono">H</kbd> hint ·
				<kbd class="rounded bg-secondary px-1 py-0.5 font-mono">E</kbd> example ·
				<kbd class="rounded bg-secondary px-1 py-0.5 font-mono">P</kbd> pronounce ·
				<kbd class="rounded bg-secondary px-1 py-0.5 font-mono">Space</kbd> reveal ·
				<kbd class="rounded bg-secondary px-1 py-0.5 font-mono">1–4</kbd> rate
			</p>
		{/key}
	{:else}
		<div class="rounded-2xl border border-border bg-card p-6 text-center">
			<CheckCircle2 class="mx-auto size-8 text-primary" aria-hidden="true" />
			<h2
				bind:this={doneHeadingEl}
				tabindex="-1"
				class="mt-3 text-lg font-bold text-foreground outline-none"
			>
				All caught up
			</h2>
			<p class="mt-1 text-sm text-muted-foreground">
				{#if data.nextDueAt}
					Next review: {formatDate(data.nextDueAt)}
				{:else}
					This deck has no cards yet.
				{/if}
			</p>
			<a
				href="/ielts/flashcards"
				class="mt-4 inline-flex min-h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90"
			>
				Back to decks
			</a>
		</div>
	{/if}
</div>
