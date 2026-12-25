<script lang="ts">
	import type { ReviewSuggestion } from '#lib/ielts/types.ts';

	let {
		suggestions = [],
		fallbackImprovements = []
	}: {
		suggestions?: ReviewSuggestion[];
		fallbackImprovements?: string[];
	} = $props();

	const priorityOrder = { high: 0, medium: 1, low: 2 } as const;

	const topSuggestions = $derived(
		[...suggestions]
			.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority])
			.slice(0, 3)
	);

	function priorityBadge(priority: ReviewSuggestion['priority']): string {
		if (priority === 'high') return 'bg-danger-tint text-danger';
		if (priority === 'medium') return 'bg-warn-tint text-warn-ink';
		return 'bg-secondary text-muted-foreground';
	}
</script>

<section aria-labelledby="top-suggestions-heading" class="rounded-2xl border border-border bg-card">
	<div class="border-b border-border px-5 py-4">
		<h2 id="top-suggestions-heading" class="text-base font-bold tracking-tight text-foreground">
			Top priority suggestions
		</h2>
		<p class="mt-0.5 text-xs text-muted-foreground">
			Focus on these changes first for the fastest band gain.
		</p>
	</div>

	{#if topSuggestions.length > 0}
		<ol class="divide-y divide-border">
			{#each topSuggestions as s, idx (idx)}
				<li class="p-5">
					<div class="flex flex-wrap items-center justify-between gap-2">
						<span class="text-xs font-semibold uppercase tracking-wide text-foreground">
							{idx + 1}. {s.target.replaceAll('_', ' ')}
							{#if s.taskId}
								<span class="ml-1 font-mono text-muted-foreground">({s.taskId})</span>
							{/if}
						</span>
						<span class="rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize {priorityBadge(s.priority)}">
							{s.priority} priority
						</span>
					</div>

					<div class="mt-3 grid gap-3 sm:grid-cols-2">
						<div class="rounded-xl bg-danger-tint/40 p-3">
							<p class="text-xs font-semibold text-danger">Your original</p>
							<p class="mt-1 text-sm leading-relaxed text-foreground">{s.original}</p>
						</div>
						<div class="rounded-xl bg-ok-tint/50 p-3">
							<p class="text-xs font-semibold text-ok-ink">Suggested rewrite</p>
							<p class="mt-1 text-sm leading-relaxed text-foreground">{s.rewrite}</p>
						</div>
					</div>

					<p class="mt-3 text-sm leading-relaxed text-foreground">
						<span class="font-semibold">Why:</span> {s.reason}
					</p>
					<p class="mt-1.5 text-xs leading-relaxed text-muted-foreground">
						<span class="font-semibold text-foreground">Practice drill:</span> {s.practiceTask}
					</p>
				</li>
			{/each}
		</ol>
	{:else if fallbackImprovements.length > 0}
		<ul class="divide-y divide-border">
			{#each fallbackImprovements.slice(0, 5) as imp, idx (idx)}
				<li class="px-5 py-3.5 text-sm leading-relaxed text-foreground">{imp}</li>
			{/each}
		</ul>
	{:else}
		<p class="px-5 py-4 text-sm text-muted-foreground">No improvement items recorded.</p>
	{/if}
</section>
