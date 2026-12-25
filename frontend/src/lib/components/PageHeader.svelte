<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		subtitle: string;
		actions?: Snippet;
	}

	let { title, subtitle, actions }: Props = $props();
</script>

<header class="flex flex-wrap items-start justify-between gap-4">
	<div class="max-w-2xl">
		<h1 class="text-balance text-2xl font-extrabold tracking-tight text-foreground sm:text-[1.75rem]">
			{title}
		</h1>
		<p class="mt-1.5 text-pretty text-sm leading-relaxed text-muted-foreground">
			{subtitle}
		</p>
	</div>
	{#if actions}
		<div class="flex flex-wrap items-center gap-2 print:hidden">
			{@render actions()}
		</div>
	{/if}
</header>
