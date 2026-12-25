<script lang="ts">
	import type { ReviewSuggestion } from '#lib/ielts/types.ts';

	let {
		answers,
		suggestions = []
	}: {
		answers: Record<string, string>;
		suggestions?: ReviewSuggestion[];
	} = $props();

	const tasks = $derived(
		(['task1', 'task2'] as const)
			.filter((id) => (answers[id] ?? '').trim().length > 0)
			.map((id) => ({
				id,
				label: id === 'task1' ? 'Writing Task 1' : 'Writing Task 2',
				text: answers[id] ?? '',
				comments: suggestions.filter((s) => !s.taskId || s.taskId === id)
			}))
	);

	function highlightSegments(
		text: string,
		comments: ReviewSuggestion[]
	): Array<{ text: string; commentIndex: number | null }> {
		const spans: Array<{ start: number; end: number; commentIndex: number }> = [];
		comments.forEach((c, idx) => {
			const needle = c.original.trim();
			if (needle.length < 4) return;
			const start = text.indexOf(needle);
			if (start >= 0) {
				spans.push({ start, end: start + needle.length, commentIndex: idx + 1 });
			}
		});
		if (spans.length === 0) return [{ text, commentIndex: null }];
		spans.sort((a, b) => a.start - b.start);

		const result: Array<{ text: string; commentIndex: number | null }> = [];
		let cursor = 0;
		for (const s of spans) {
			if (s.start < cursor) continue;
			if (s.start > cursor) {
				result.push({ text: text.slice(cursor, s.start), commentIndex: null });
			}
			result.push({ text: text.slice(s.start, s.end), commentIndex: s.commentIndex });
			cursor = s.end;
		}
		if (cursor < text.length) {
			result.push({ text: text.slice(cursor), commentIndex: null });
		}
		return result;
	}
</script>

{#if tasks.length === 0}
	<p class="px-5 py-6 text-sm text-muted-foreground">No written responses found for this submission.</p>
{:else}
	<div class="divide-y divide-border">
		{#each tasks as task (task.id)}
			<div class="p-5">
				<h3 class="text-sm font-bold text-foreground">{task.label}</h3>
				<div class="mt-3 grid gap-4 lg:grid-cols-3">
					<div class="whitespace-pre-line text-sm leading-relaxed text-foreground lg:col-span-2">
						{#each highlightSegments(task.text, task.comments) as seg}
							{#if seg.commentIndex !== null}
								<mark class="rounded bg-warn-tint px-0.5 text-foreground">
									{seg.text}<sup class="ml-0.5 font-mono text-xs font-bold text-warn-ink">[{seg.commentIndex}]</sup>
								</mark>
							{:else}
								{seg.text}
							{/if}
						{/each}
					</div>

					<div class="space-y-2.5">
						{#if task.comments.length === 0}
							<p class="text-xs text-muted-foreground">No inline comments anchored to this task.</p>
						{:else}
							{#each task.comments as c, idx (idx)}
								<div class="rounded-xl bg-secondary/40 p-3 text-xs">
									<p class="font-semibold text-foreground">
										<span class="font-mono text-warn-ink">[{idx + 1}]</span>
										{c.target.replaceAll('_', ' ')}
									</p>
									<p class="mt-1 text-ok-ink">Rewrite: {c.rewrite}</p>
									<p class="mt-1 text-muted-foreground">{c.reason}</p>
								</div>
							{/each}
						{/if}
					</div>
				</div>
			</div>
		{/each}
	</div>
{/if}
