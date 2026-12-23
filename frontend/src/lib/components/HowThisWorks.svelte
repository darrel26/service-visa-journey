<script lang="ts">
	import { onboarding, type TourId } from '#lib/state/onboarding.svelte.ts';
	import { ChevronDown, HelpCircle, PlayCircle } from '@lucide/svelte';

	export interface GuideStep {
		title: string;
		detail: string;
	}

	interface Props {
		pageKey: string;
		title?: string;
		whenToUse: string;
		steps: GuideStep[];
		tourId?: TourId;
	}

	let {
		pageKey,
		title = 'How this page works',
		whenToUse,
		steps,
		tourId
	}: Props = $props();

	const isOpen = $derived(onboarding.isGuideOpen(pageKey));
</script>

<section
	aria-label={title}
	data-tour="how-this-works"
	class="overflow-hidden rounded-2xl border border-border bg-card"
>
	<div class="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
		<button
			type="button"
			aria-expanded={isOpen}
			aria-controls="guide-{pageKey}"
			onclick={() => onboarding.toggleGuide(pageKey)}
			class="flex min-w-0 flex-1 items-center gap-2.5 text-left"
		>
			<span
				class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground"
			>
				<HelpCircle size={15} strokeWidth={2} />
			</span>
			<div class="min-w-0">
				<span class="block text-sm font-semibold text-foreground">{title}</span>
				{#if !isOpen}
					<span class="block truncate text-xs text-muted-foreground">{whenToUse}</span>
				{/if}
			</div>
			<ChevronDown
				size={16}
				strokeWidth={2}
				class="ml-auto shrink-0 text-muted-foreground transition-transform duration-200 {isOpen
					? 'rotate-180'
					: ''}"
			/>
		</button>

		{#if tourId}
			<button
				type="button"
				onclick={() => onboarding.startTour(tourId)}
				class="spring-press inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground hover:bg-accent/80"
			>
				<PlayCircle size={14} strokeWidth={2} />
				Tour this page
			</button>
		{/if}
	</div>

	{#if isOpen}
		<div id="guide-{pageKey}" class="border-t border-border bg-background/60 px-5 py-4">
			<p class="text-xs font-medium text-muted-foreground">
				<strong class="text-foreground">When to use it:</strong>
				{whenToUse}
			</p>
			<ol class="mt-3.5 grid grid-cols-1 gap-3 md:grid-cols-3">
				{#each steps as step, idx}
					<li class="flex items-start gap-2.5">
						<span
							class="tabular mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-secondary font-mono text-xs font-bold text-foreground"
						>
							{idx + 1}
						</span>
						<div class="min-w-0">
							<p class="text-xs font-semibold text-foreground">{step.title}</p>
							<p class="mt-0.5 text-pretty text-xs leading-relaxed text-muted-foreground">
								{step.detail}
							</p>
						</div>
					</li>
				{/each}
			</ol>
		</div>
	{/if}
</section>
