<script lang="ts">
	import type { IeltsQuestion, QuestionGroup } from '#lib/ielts/types.ts';
	import { Flag } from '@lucide/svelte';

	let {
		questions,
		questionGroups = [],
		answers,
		flagged,
		onAnswer,
		onToggleFlag,
		onFocusQuestion
	}: {
		questions: IeltsQuestion[];
		questionGroups?: QuestionGroup[];
		answers: Record<string, string>;
		flagged: Record<string, boolean>;
		onAnswer: (questionId: string, value: string) => void;
		onToggleFlag: (questionId: string) => void;
		onFocusQuestion: (questionId: string) => void;
	} = $props();

	const groupByFirstQuestionId = $derived.by(() => {
		const map = new Map<string, QuestionGroup>();
		for (const g of questionGroups) {
			if (g.questionIds.length > 0) {
				map.set(g.questionIds[0], g);
			}
		}
		return map;
	});

	function parseMultiSelect(raw: string): string[] {
		if (!raw.trim()) return [];
		return raw
			.split(',')
			.map((s) => s.trim())
			.filter(Boolean);
	}

	function toggleMultiSelect(q: IeltsQuestion, opt: string) {
		const current = parseMultiSelect(answers[q.id] ?? '');
		const max = q.maxSelections ?? 2;
		let next: string[];
		if (current.includes(opt)) {
			next = current.filter((x) => x !== opt);
		} else {
			if (current.length >= max) return;
			next = [...current, opt];
		}
		onAnswer(q.id, next.join(', '));
	}
</script>

<div class="rounded-2xl border border-border bg-card overscroll-contain lg:max-h-[calc(100dvh-14rem)] lg:overflow-y-auto">
	<div class="divide-y divide-border">
		{#each questions as q (q.id)}
			{const isFlagged = $derived(Boolean(flagged[q.id]))}
			{const currentVal = $derived(answers[q.id] ?? '')}
			{const group = $derived(groupByFirstQuestionId.get(q.id))}
			{const isChoice = $derived(
				Boolean(q.options && q.options.length > 0) &&
					(q.kind === 'multiple_choice' ||
						q.kind === 'true_false_ng' ||
						q.kind === 'yes_no_ng' ||
						q.kind === 'matching')
			)}
			{const isMultiSelect = $derived(isChoice && (q.maxSelections ?? 1) > 1)}

			{#if group}
				<div class="bg-secondary/35 px-4 py-3.5 sm:px-5">
					<p class="text-xs font-bold text-foreground">{group.instruction}</p>
					{#if group.sharedOptions && group.sharedOptions.length > 0}
						<ul class="mt-2 grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">
							{#each group.sharedOptions as opt}
								<li>{opt}</li>
							{/each}
						</ul>
					{/if}
					{#if group.template}
						<pre class="mt-2 whitespace-pre-wrap rounded-xl bg-card p-3 font-sans text-xs leading-relaxed text-foreground">{group.template}</pre>
					{/if}
				</div>
			{/if}

			<div id={`q-item-${q.id}`} class="p-4 sm:p-5">
				<div class="flex items-start justify-between gap-3">
					<div class="min-w-0 flex-1">
						{#if q.instruction}
							<p class="mb-1.5 text-xs font-medium text-muted-foreground">{q.instruction}</p>
						{/if}
						{#if isChoice}
							<p id={`q-prompt-${q.id}`} class="text-sm font-semibold leading-snug text-foreground">
								<span class="tabular mr-1.5 font-mono text-primary">Q{q.number}.</span>
								{q.prompt}
							</p>
						{:else}
							<label
								for={`input-${q.id}`}
								class="block text-sm font-semibold leading-snug text-foreground"
							>
								<span class="tabular mr-1.5 font-mono text-primary">Q{q.number}.</span>
								{q.prompt}
							</label>
						{/if}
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
					{#if isMultiSelect && q.options}
						{const selectedList = $derived(parseMultiSelect(currentVal))}
						<div class="space-y-1.5" role="group" aria-labelledby={`q-prompt-${q.id}`}>
							{#each q.options as opt, idx}
								{const checked = $derived(selectedList.includes(opt))}
								{const disabled = $derived(!checked && selectedList.length >= (q.maxSelections ?? 2))}
								<label
									class="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition {checked
										? 'bg-accent font-medium text-accent-foreground'
										: disabled
											? 'bg-secondary/20 text-muted-foreground opacity-60'
											: 'bg-secondary/40 text-foreground hover:bg-secondary'}"
								>
									<input
										id={idx === 0 ? `input-${q.id}` : undefined}
										type="checkbox"
										value={opt}
										{checked}
										{disabled}
										onfocus={() => onFocusQuestion(q.id)}
										onchange={() => toggleMultiSelect(q, opt)}
										class="h-4 w-4 accent-primary"
									/>
									<span>{opt}</span>
								</label>
							{/each}
						</div>
					{:else if isChoice && q.options}
						<div class="space-y-1.5" role="radiogroup" aria-labelledby={`q-prompt-${q.id}`}>
							{#each q.options as opt, idx}
								{const selected = $derived(currentVal === opt)}
								<label
									class="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition {selected
										? 'bg-accent font-medium text-accent-foreground'
										: 'bg-secondary/40 text-foreground hover:bg-secondary'}"
								>
									<input
										id={idx === 0 ? `input-${q.id}` : undefined}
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
							class="min-h-11 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-base text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none sm:text-sm"
						/>
					{/if}
				</div>
			</div>
		{/each}
	</div>
</div>
