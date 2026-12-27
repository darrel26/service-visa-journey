<script lang="ts">
	import { ExternalLink, Lightbulb, Sparkles } from '@lucide/svelte';
	import type { IeltsTrack, WritingTaskPrompt } from '#lib/ielts/types.ts';
	import {
		detectWritingTheme,
		getWritingStructuresForTask,
		WRITING_STRUCTURE_REFERENCES,
		type WritingThemeId
	} from '#lib/ielts/writing-structures.ts';

	interface Props {
		task: WritingTaskPrompt;
		track: IeltsTrack;
	}

	let { task, track }: Props = $props();

	const structures = $derived(getWritingStructuresForTask(task, track));
	const detectedThemeId = $derived(detectWritingTheme(task, track));

	let selectedThemeId = $state<WritingThemeId | null>(null);

	const activeThemeId = $derived(
		selectedThemeId && structures.some((s) => s.id === selectedThemeId)
			? selectedThemeId
			: detectedThemeId
	);

	const activeGuide = $derived.by(() => {
		const base = structures.find((s) => s.id === activeThemeId) ?? structures[0];
		const custom = task.structureSuggestion;
		if (custom && custom.theme === base.id && custom.steps.length > 0) {
			return {
				...base,
				heading: custom.heading?.trim() || base.heading,
				overview: custom.overview?.trim() || base.overview,
				steps: custom.steps,
				checkNote: custom.checkNote?.trim() || base.checkNote,
				isTailored: true
			};
		}
		return { ...base, isTailored: false };
	});
</script>

<div
	id="writing-structure-{task.id}"
	class="mt-4 rounded-xl bg-secondary/50 p-4 text-sm text-foreground"
>
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex items-center gap-2">
			<span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
				<Lightbulb size={14} strokeWidth={2} />
			</span>
			<span class="text-xs font-bold text-foreground">Writing structure guide</span>
		</div>
		<span class="font-mono text-xs text-muted-foreground">
			{activeGuide.timingNote}
		</span>
	</div>

	<div class="mt-3">
		<p class="text-xs font-semibold text-muted-foreground">
			If this theme — choose a prompt type to see its structure:
		</p>
		<div class="mt-2 flex flex-wrap gap-1.5" role="tablist" aria-label="Writing prompt themes">
			{#each structures as guide (guide.id)}
				<button
					type="button"
					role="tab"
					aria-selected={guide.id === activeGuide.id}
					onclick={() => (selectedThemeId = guide.id)}
					class="spring-press inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition {guide.id ===
					activeGuide.id
						? 'bg-primary text-primary-foreground'
						: 'bg-card text-foreground hover:bg-accent hover:text-accent-foreground'}"
				>
					<span>{guide.shortLabel}</span>
					{#if guide.id === detectedThemeId}
						<span
							class="inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold {guide.id ===
							activeGuide.id
								? 'bg-primary-foreground/20 text-primary-foreground'
								: 'bg-accent text-primary'}"
						>
							<Sparkles size={10} strokeWidth={2} />
							Match
						</span>
					{/if}
				</button>
			{/each}
		</div>
	</div>

	<div class="mt-3.5 space-y-2.5 border-t border-border/80 pt-3.5">
		<div>
			<div class="flex flex-wrap items-center gap-2">
				<h3 class="text-sm font-bold text-foreground">{activeGuide.heading}</h3>
				{#if activeGuide.isTailored}
					<span class="rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-primary">
						Tailored for this prompt
					</span>
				{/if}
			</div>
			<p class="mt-1 text-xs leading-relaxed text-muted-foreground">
				<strong class="text-foreground">When to use:</strong>
				{activeGuide.whenToUse}
			</p>
			<p class="mt-1.5 text-xs leading-relaxed text-foreground">
				{activeGuide.overview}
			</p>
		</div>

		<ul class="space-y-1.5 pl-4 text-xs leading-relaxed text-foreground list-disc">
			{#each activeGuide.steps as step (step.label)}
				<li>
					<strong class="font-semibold text-foreground">{step.label}:</strong>
					{step.detail}
				</li>
			{/each}
		</ul>

		<p class="rounded-lg bg-card/80 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
			{activeGuide.checkNote}
		</p>

		<div class="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-muted-foreground">
			<span>
				{task.antiTemplateReminder ??
					'Use this as a paragraph blueprint, not memorized sentences—examiners penalize generic templates.'}
			</span>
			<div class="flex flex-wrap items-center gap-3">
				{#each WRITING_STRUCTURE_REFERENCES as ref (ref.url)}
					<a
						href={ref.url}
						target="_blank"
						rel="noopener noreferrer"
						class="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
					>
						{ref.label}
						<ExternalLink size={11} strokeWidth={2} />
					</a>
				{/each}
			</div>
		</div>
	</div>
</div>
