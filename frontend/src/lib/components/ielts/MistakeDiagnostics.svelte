<script lang="ts">
	import type { MistakeGroup } from '#lib/ielts/trends.ts';

	let { groups = [] }: { groups?: MistakeGroup[] } = $props();

	const causeLabels: Record<string, string> = {
		paraphrase: 'Paraphrase mismatch',
		false_vs_ng: 'False vs Not Given',
		spelling: 'Spelling error',
		word_limit: 'Word limit exceeded',
		distractor: 'Distractor trap',
		blank: 'Left blank',
		other: 'Other'
	};
</script>

{#if groups.length === 0}
	<p class="px-5 py-6 text-sm text-muted-foreground">
		No incorrect items grouped for this attempt.
	</p>
{:else}
	<div class="divide-y divide-border">
		{#each groups as group (group.questionKind)}
			<div class="p-5">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<h3 class="text-sm font-bold capitalize text-foreground">
						{group.questionKind.replaceAll('_', ' ')}
					</h3>
					<span class="tabular rounded-full bg-danger-tint px-2.5 py-0.5 font-mono text-xs font-semibold text-danger">
						{group.missedCount} missed
					</span>
				</div>

				<div class="mt-2 flex flex-wrap gap-1.5">
					{#each group.topCauses as c (c.cause)}
						<span class="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-muted-foreground">
							{causeLabels[c.cause] ?? c.cause}: <strong class="tabular font-mono text-foreground">{c.count}</strong>
						</span>
					{/each}
				</div>

				<ul class="mt-3 space-y-2">
					{#each group.items as item (item.questionId)}
						<li class="rounded-xl bg-secondary/40 p-3 text-xs leading-relaxed">
							<div class="flex flex-wrap items-center gap-2">
								<span class="tabular font-mono font-bold text-foreground">
									Q{item.questionNumber ?? item.questionId}
								</span>
								<span class="text-danger">Yours: {item.userAnswer || '(blank)'}</span>
								{#if item.expectedAnswer}
									<span class="text-ok-ink">Expected: {item.expectedAnswer}</span>
								{/if}
							</div>
							{#if item.note}
								<p class="mt-1 text-muted-foreground">{item.note}</p>
							{/if}
						</li>
					{/each}
				</ul>
			</div>
		{/each}
	</div>
{/if}
