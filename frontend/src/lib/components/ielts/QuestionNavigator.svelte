<script lang="ts">
	import { Flag, ChevronUp, ChevronDown } from '@lucide/svelte';

	export interface NavQuestionItem {
		id: string;
		number: number;
		sectionIndex: number;
	}

	let {
		items,
		answers,
		flagged,
		activeQuestionId = '',
		onSelect
	}: {
		items: NavQuestionItem[];
		answers: Record<string, string>;
		flagged: Record<string, boolean>;
		activeQuestionId?: string;
		onSelect: (item: NavQuestionItem) => void;
	} = $props();

	let mobileExpanded = $state(false);

	const answeredCount = $derived(
		items.filter((item) => (answers[item.id] ?? '').trim().length > 0).length
	);
	const flaggedCount = $derived(items.filter((item) => Boolean(flagged[item.id])).length);
</script>

{#if items.length > 0}
	<nav
		aria-label="Question navigator"
		class="sticky bottom-0 z-20 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm print:hidden"
	>
		<div class="mx-auto max-w-[1440px] px-4 py-2 sm:px-6">
			<div class="flex items-center justify-between gap-3">
				<div class="flex items-center gap-3 text-xs text-muted-foreground">
					<span class="tabular font-mono font-semibold text-foreground">
						{answeredCount}/{items.length} answered
					</span>
					{#if flaggedCount > 0}
						<span class="inline-flex items-center gap-1 font-medium text-warn-ink">
							<Flag size={12} />
							{flaggedCount} flagged
						</span>
					{/if}
					<span class="hidden text-muted-foreground xl:inline">
						Shortcuts: Alt+N next · Alt+P prev · Alt+F flag
					</span>
				</div>

				<button
					type="button"
					onclick={() => (mobileExpanded = !mobileExpanded)}
					aria-expanded={mobileExpanded}
					class="inline-flex min-h-11 items-center gap-1 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground sm:hidden [@media(max-height:520px)]:inline-flex"
				>
					Questions
					{#if mobileExpanded}
						<ChevronDown size={14} />
					{:else}
						<ChevronUp size={14} />
					{/if}
				</button>
			</div>

			<div
				class="mt-2 max-h-[38dvh] flex-wrap gap-1.5 overflow-y-auto overscroll-contain {mobileExpanded
					? 'flex'
					: 'hidden sm:flex [@media(max-height:520px)]:hidden'}"
			>
				{#each items as item (item.id)}
					{const isAnswered = $derived((answers[item.id] ?? '').trim().length > 0)}
					{const isFlagged = $derived(Boolean(flagged[item.id]))}
					{const isCurrent = $derived(activeQuestionId === item.id)}
					<button
						type="button"
						onclick={() => {
							onSelect(item);
							mobileExpanded = false;
						}}
						aria-label={`Question ${item.number}${isAnswered ? ', answered' : ', unanswered'}${isFlagged ? ', flagged' : ''}`}
						aria-current={isCurrent ? 'step' : undefined}
						class="tabular relative inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 font-mono text-xs font-semibold transition [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 {isCurrent
							? 'border-primary bg-primary text-primary-foreground'
							: isAnswered
								? 'border-ok-border bg-ok-tint text-ok-ink'
								: 'border-border bg-background text-foreground hover:bg-secondary'}"
					>
						{item.number}
						{#if isFlagged}
							<span
								aria-hidden="true"
								class="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-warn-ink"
							></span>
						{/if}
					</button>
				{/each}
			</div>
		</div>
	</nav>
{/if}
