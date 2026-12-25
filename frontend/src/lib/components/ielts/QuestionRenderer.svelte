<script lang="ts">
	import type { IeltsQuestion } from '#lib/ielts/types.ts';
	import { Flag } from '@lucide/svelte';

	let {
		questions,
		answers,
		flagged,
		onAnswer,
		onToggleFlag,
		onFocusQuestion
	}: {
		questions: IeltsQuestion[];
		answers: Record<string, string>;
		flagged: Record<string, boolean>;
		onAnswer: (questionId: string, value: string) => void;
		onToggleFlag: (questionId: string) => void;
		onFocusQuestion: (questionId: string) => void;
	} = $props();
</script>

<div class="rounded-2xl border border-border bg-card lg:max-h-[calc(100vh-14rem)] lg:overflow-y-auto">
	<div class="divide-y divide-border">
		{#each questions as q (q.id)}
			{@const isFlagged = Boolean(flagged[q.id])}
			{@const currentVal = answers[q.id] ?? ''}
			<div id={`q-item-${q.id}`} class="p-4 sm:p-5">
				<div class="flex items-start justify-between gap-3">
					<div class="min-w-0 flex-1">
						{#if q.instruction}
							<p class="mb-1.5 text-xs font-medium text-muted-foreground">{q.instruction}</p>
						{/if}
						<label
							for={`input-${q.id}`}
							class="block text-sm font-semibold leading-snug text-foreground"
						>
							<span class="tabular mr-1.5 font-mono text-primary">Q{q.number}.</span>
							{q.prompt}
						</label>
						{#if q.wordLimit}
							<p class="mt-1 text-xs font-medium text-warn-ink">{q.wordLimit}</p>
						{/if}
					</div>

					<button
						type="button"
						onclick={() => onToggleFlag(q.id)}
						aria-pressed={isFlagged}
						aria-label={isFlagged ? `Unflag question ${q.number}` : `Flag question ${q.number} for review`}
						class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition {isFlagged
							? 'bg-warn-tint text-warn-ink'
							: 'text-muted-foreground hover:bg-secondary hover:text-foreground'}"
					>
						<Flag size={15} />
					</button>
				</div>

				<div class="mt-3">
					{#if q.options && q.options.length > 0 && (q.kind === 'multiple_choice' || q.kind === 'true_false_ng' || q.kind === 'yes_no_ng' || q.kind === 'matching')}
						<div class="space-y-1.5" role="radiogroup" aria-label={`Question ${q.number} options`}>
							{#each q.options as opt}
								{@const selected = currentVal === opt}
								<label
									class="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition {selected
										? 'bg-accent font-medium text-accent-foreground'
										: 'bg-secondary/40 text-foreground hover:bg-secondary'}"
								>
									<input
										id={opt === q.options[0] ? `input-${q.id}` : undefined}
										type="radio"
										name={`q-${q.id}`}
										value={opt}
										checked={selected}
										onfocus={() => onFocusQuestion(q.id)}
										onchange={() => onAnswer(q.id, opt)}
										class="h-4 w-4 accent-primary"
									/>
									<span>{opt}</span>
								</label>
							{/each}
						</div>
					{:else}
						<input
							id={`input-${q.id}`}
							type="text"
							value={currentVal}
							onfocus={() => onFocusQuestion(q.id)}
							oninput={(e) => onAnswer(q.id, (e.currentTarget as HTMLInputElement).value)}
							placeholder="Type your answer..."
							autocomplete="off"
							class="min-h-11 w-full rounded-xl border border-border-strong bg-background px-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
						/>
					{/if}
				</div>
			</div>
		{/each}
	</div>
</div>
