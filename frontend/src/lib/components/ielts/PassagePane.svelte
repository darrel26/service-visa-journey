<script lang="ts">
	import type { ReadingPassage } from '#lib/ielts/types.ts';
	import { Highlighter, Trash2 } from '@lucide/svelte';

	export interface HighlightRange {
		paragraphIndex: number;
		start: number;
		end: number;
	}

	let {
		passage,
		highlights = [],
		onAddHighlight,
		onClearHighlights
	}: {
		passage: ReadingPassage;
		highlights?: HighlightRange[];
		onAddHighlight: (range: HighlightRange) => void;
		onClearHighlights: () => void;
	} = $props();

	function handleHighlightSelection() {
		if (typeof window === 'undefined') return;
		const sel = window.getSelection();
		if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
		const range = sel.getRangeAt(0);
		const el = range.startContainer.parentElement?.closest('[data-paragraph-index]');
		if (!el) return;
		const paragraphIndex = Number(el.getAttribute('data-paragraph-index'));
		if (!Number.isInteger(paragraphIndex)) return;
		const fullText = passage.paragraphs[paragraphIndex] ?? '';
		const selectedText = sel.toString();
		if (!selectedText.trim()) return;
		let start = -1;
		try {
			const preRange = document.createRange();
			preRange.setStart(el, 0);
			preRange.setEnd(range.startContainer, range.startOffset);
			start = preRange.toString().length;
		} catch {
			start = fullText.indexOf(selectedText.trim());
		}
		if (start < 0 || start >= fullText.length) return;
		onAddHighlight({
			paragraphIndex,
			start,
			end: Math.min(fullText.length, start + selectedText.length)
		});
		sel.removeAllRanges();
	}

	function sliceParagraph(text: string, paragraphIndex: number): Array<{ text: string; highlighted: boolean }> {
		const ranges = highlights
			.filter((h) => h.paragraphIndex === paragraphIndex && h.end > h.start)
			.sort((a, b) => a.start - b.start);
		if (ranges.length === 0) return [{ text, highlighted: false }];

		const merged: Array<{ start: number; end: number }> = [];
		for (const r of ranges) {
			const start = Math.max(0, Math.min(r.start, text.length));
			const end = Math.max(start, Math.min(r.end, text.length));
			const prev = merged[merged.length - 1];
			if (prev && start <= prev.end) {
				prev.end = Math.max(prev.end, end);
			} else {
				merged.push({ start, end });
			}
		}

		const segments: Array<{ text: string; highlighted: boolean }> = [];
		let cursor = 0;
		for (const m of merged) {
			if (m.start > cursor) {
				segments.push({ text: text.slice(cursor, m.start), highlighted: false });
			}
			segments.push({ text: text.slice(m.start, m.end), highlighted: true });
			cursor = m.end;
		}
		if (cursor < text.length) {
			segments.push({ text: text.slice(cursor), highlighted: false });
		}
		return segments;
	}
</script>

<article
	aria-label={`${passage.label}: ${passage.title}`}
	class="rounded-2xl border border-border bg-card p-5 overscroll-contain lg:max-h-[calc(100dvh-14rem)] lg:overflow-y-auto"
>
	<div class="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3">
		<div>
			<h2 class="text-lg font-bold tracking-tight text-foreground">
				{passage.title}
			</h2>
			<p class="mt-0.5 text-xs font-medium text-muted-foreground">
				{passage.label}{#if passage.subtitle} · {passage.subtitle}{/if}
			</p>
		</div>

		<div class="flex items-center gap-1.5">
			<button
				type="button"
				onpointerdown={(e) => e.preventDefault()}
				onclick={handleHighlightSelection}
				class="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-secondary"
			>
				<Highlighter size={13} />
				Highlight selection
			</button>
			{#if highlights.length > 0}
				<button
					type="button"
					onclick={onClearHighlights}
					aria-label="Clear passage highlights"
					class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border bg-background px-2.5 text-xs text-muted-foreground hover:bg-secondary hover:text-foreground"
				>
					<Trash2 size={13} />
				</button>
			{/if}
		</div>
	</div>

	<div class="mt-4 space-y-4 text-sm leading-relaxed text-foreground">
		{#each passage.paragraphs as para, idx (idx)}
			<p data-paragraph-index={idx} class="max-w-[72ch]">
				{#each sliceParagraph(para, idx) as seg}
					{#if seg.highlighted}
						<mark class="rounded bg-warn-tint px-0.5 text-foreground">{seg.text}</mark>
					{:else}
						{seg.text}
					{/if}
				{/each}
			</p>
		{/each}
	</div>
</article>
