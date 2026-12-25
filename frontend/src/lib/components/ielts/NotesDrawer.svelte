<script lang="ts">
	import { X } from '@lucide/svelte';

	let {
		open = false,
		notes = $bindable(''),
		onClose
	}: {
		open: boolean;
		notes: string;
		onClose: () => void;
	} = $props();
</script>

{#if open}
	<aside
		aria-label="Exam scratchpad notes"
		class="fixed inset-y-0 right-0 z-40 flex w-full max-w-sm flex-col border-l border-border bg-card shadow-lg"
	>
		<div class="flex items-center justify-between border-b border-border px-4 py-3">
			<div>
				<h2 class="text-sm font-bold text-foreground">Scratchpad notes</h2>
				<p class="text-xs text-muted-foreground">Saved locally in this browser only.</p>
			</div>
			<button
				type="button"
				onclick={onClose}
				aria-label="Close notes"
				class="inline-flex h-11 w-11 items-center justify-center rounded-xl text-muted-foreground hover:bg-secondary hover:text-foreground"
			>
				<X size={16} />
			</button>
		</div>

		<div class="flex-1 p-4">
			<textarea
				bind:value={notes}
				rows={16}
				placeholder="Jot down keywords, paragraph summaries, or essay outlines..."
				class="h-full w-full resize-none rounded-xl border border-border-strong bg-background p-3 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
			></textarea>
		</div>
	</aside>
{/if}
