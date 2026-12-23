<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.ts';

	const BADGE_BASE =
		'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight whitespace-nowrap';

	const BADGE_VARIANTS = {
		default: 'border-brand-border bg-accent text-accent-foreground',
		secondary: 'border-border bg-secondary text-foreground',
		outline: 'border-border-strong bg-card text-muted-foreground',
		ok: 'border-ok-border bg-ok-tint text-ok',
		warn: 'border-warn-border bg-warn-tint text-warn',
		danger: 'border-danger-border bg-danger-tint text-danger'
	} as const;

	type BadgeVariant = keyof typeof BADGE_VARIANTS;

	interface Props {
		variant?: BadgeVariant;
		class?: string;
		children: Snippet;
	}

	let { variant = 'secondary', class: className = '', children }: Props = $props();
</script>

<span class={cn(BADGE_BASE, BADGE_VARIANTS[variant], className)}>
	{@render children()}
</span>
