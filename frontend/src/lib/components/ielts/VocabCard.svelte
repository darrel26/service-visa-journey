<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { Volume2 } from '@lucide/svelte';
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
		children?: Snippet;
	}

	let { card, skill = null, termEl = $bindable(null), children }: Props = $props();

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
</script>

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

	<details class="mt-6 group">
		<summary
			class="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-border-strong px-4 text-sm font-semibold text-foreground hover:bg-secondary"
		>
			Show answer
		</summary>

		<div class="mt-5 space-y-4 border-t border-border pt-5">
			<p class="text-base leading-relaxed font-medium text-foreground">{card.back}</p>

			{#if card.example}
				<p class="text-sm leading-relaxed text-muted-foreground">
					{#each exampleSegments as seg, i (i)}
						{#if seg.match}
							<mark class="rounded bg-secondary px-1 font-semibold text-foreground">{seg.text}</mark>
						{:else}
							{seg.text}
						{/if}
					{/each}
				</p>
			{/if}

			{#if card.usage_note}
				<p class="rounded-xl bg-secondary/60 px-3.5 py-2.5 text-sm text-muted-foreground">
					{card.usage_note}
				</p>
			{/if}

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
	</details>
</article>
