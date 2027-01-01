<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { BookOpen, Eye, Lightbulb, Volume2 } from '@lucide/svelte';
	import { highlightTerm } from '#lib/ielts/flashcards/vocab.ts';
	import { isSpeechSupported, speakTerm } from '#lib/ielts/flashcards/speech.ts';

	interface VocabCardData {
		front: string;
		back: string;
		example: string | null;
		ipa?: string | null;
		part_of_speech?: string | null;
		usage_note?: string | null;
		source_ref?: string | null;
	}

	interface Props {
		card: VocabCardData;
		skill?: 'reading' | 'writing' | 'listening' | null;
		termEl?: HTMLElement | null;
		revealed?: boolean;
		showExampleHint?: boolean;
		showUsageHint?: boolean;
		children?: Snippet;
	}

	let {
		card,
		skill = null,
		termEl = $bindable(null),
		revealed = $bindable(false),
		showExampleHint = $bindable(false),
		showUsageHint = $bindable(false),
		children
	}: Props = $props();

	let ttsSupported = $state(false);

	onMount(() => {
		ttsSupported = isSpeechSupported();
	});

	const skillLabel: Record<string, string> = {
		reading: 'Reading',
		writing: 'Writing',
		listening: 'Listening'
	};

	const exampleSegments = $derived(card.example ? highlightTerm(card.example, card.front) : []);
	const sourceLabel = $derived(
		card.source_ref
			? skill && skillLabel[skill]
				? `${skillLabel[skill]} · ${card.source_ref}`
				: card.source_ref
			: null
	);
	const hasHints = $derived(Boolean(card.example || card.usage_note));
</script>

{#snippet exampleBlock()}
	{#if card.example}
		<div class="rounded-xl border border-border bg-secondary/40 px-3.5 py-3">
			<div class="flex items-start justify-between gap-2">
				<div class="min-w-0 space-y-1">
					<p class="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
						Usage example
					</p>
					<p class="text-sm leading-relaxed text-foreground">
						{#each exampleSegments as seg, i (i)}
							{#if seg.match}
								<mark class="rounded bg-primary/15 px-1 font-semibold text-foreground"
									>{seg.text}</mark
								>
							{:else}
								{seg.text}
							{/if}
						{/each}
					</p>
				</div>
				{#if ttsSupported}
					<button
						type="button"
						onclick={() => speakTerm(card.example ?? '')}
						aria-label="Listen to example sentence"
						class="inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
					>
						<Volume2 class="size-4" aria-hidden="true" />
					</button>
				{/if}
			</div>
		</div>
	{/if}
{/snippet}

{#snippet usageBlock()}
	{#if card.usage_note}
		<div class="rounded-xl bg-secondary/60 px-3.5 py-3">
			<p class="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
				<Lightbulb class="size-3.5 text-primary" aria-hidden="true" />
				How to use
			</p>
			<p class="mt-1 text-sm leading-relaxed text-foreground/90">
				{card.usage_note}
			</p>
		</div>
	{/if}
{/snippet}

<article class="rounded-2xl border border-border bg-card p-6 sm:p-8">
	<div class="flex items-start justify-between gap-4">
		<div class="min-w-0 space-y-2">
			{#if card.part_of_speech}
				<span
					class="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-muted-foreground"
				>
					{card.part_of_speech}
				</span>
			{/if}
			<h2
				bind:this={termEl}
				tabindex="-1"
				class="text-3xl font-extrabold tracking-tight text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary sm:text-4xl"
			>
				{card.front}
			</h2>
			{#if card.ipa}
				<p class="font-mono text-sm text-muted-foreground">{card.ipa}</p>
			{/if}
		</div>

		{#if ttsSupported}
			<button
				type="button"
				onclick={() => speakTerm(card.front)}
				aria-label={`Pronounce ${card.front}`}
				class="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full border border-border-strong bg-card text-primary hover:bg-secondary"
			>
				<Volume2 class="size-5" aria-hidden="true" />
			</button>
		{/if}
	</div>

	{#if !revealed}
		<div class="mt-6 space-y-4">
			{#if hasHints}
				<div class="flex flex-wrap gap-2">
					{#if card.usage_note}
						<button
							type="button"
							aria-expanded={showUsageHint}
							onclick={() => (showUsageHint = !showUsageHint)}
							class="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border bg-secondary/40 px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary"
						>
							<Lightbulb class="size-3.5 text-primary" aria-hidden="true" />
							{showUsageHint ? 'Hide usage hint' : 'Hint: How to use'}
							<kbd class="hidden rounded bg-card px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline"
								>H</kbd
							>
						</button>
					{/if}
					{#if card.example}
						<button
							type="button"
							aria-expanded={showExampleHint}
							onclick={() => (showExampleHint = !showExampleHint)}
							class="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border bg-secondary/40 px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary"
						>
							<BookOpen class="size-3.5 text-primary" aria-hidden="true" />
							{showExampleHint ? 'Hide example' : 'Usage example'}
							<kbd class="hidden rounded bg-card px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline"
								>E</kbd
							>
						</button>
					{/if}
				</div>
			{/if}

			{#if showUsageHint}
				{@render usageBlock()}
			{/if}

			{#if showExampleHint}
				{@render exampleBlock()}
			{/if}

			<button
				type="button"
				onclick={() => (revealed = true)}
				class="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90"
			>
				<Eye class="size-4" aria-hidden="true" />
				Show answer
				<kbd class="hidden rounded bg-primary-foreground/20 px-1.5 py-0.5 font-mono text-[10px] sm:inline"
					>Space</kbd
				>
			</button>
		</div>
	{:else}
		<div class="mt-6 space-y-4 border-t border-border pt-5">
			<div class="space-y-1">
				<p class="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
					Meaning
				</p>
				<p class="text-base leading-relaxed font-medium text-foreground">{card.back}</p>
			</div>

			{@render exampleBlock()}
			{@render usageBlock()}

			{#if sourceLabel}
				<div>
					<span
						class="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 font-mono text-xs font-medium text-muted-foreground"
					>
						{sourceLabel}
					</span>
				</div>
			{/if}
		</div>

		{#if children}
			{@render children()}
		{/if}
	{/if}
</article>
