<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.ts';

	interface Props extends HTMLAttributes<HTMLDivElement> {
		padded?: boolean;
		children: Snippet;
	}

	let { padded = true, class: className = '', children, ...rest }: Props = $props();
</script>

<div
	class={cn(
		'rounded-2xl border border-border bg-card text-card-foreground print:break-inside-avoid print:shadow-none',
		padded ? 'p-5 sm:p-6' : '',
		className
	)}
	{...rest}
>
	{@render children()}
</div>
