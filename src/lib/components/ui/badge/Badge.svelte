<script lang="ts">
	import type { Snippet } from 'svelte';
	import { tv, type VariantProps } from 'tailwind-variants';
	import { cn } from '$lib/utils';

	const badgeVariants = tv({
		base: 'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight whitespace-nowrap',
		variants: {
			variant: {
				default: 'border-brand-border bg-accent text-accent-foreground',
				secondary: 'border-border bg-secondary text-foreground',
				outline: 'border-border-strong bg-card text-muted-foreground',
				ok: 'border-ok-border bg-ok-tint text-ok',
				warn: 'border-warn-border bg-warn-tint text-warn',
				danger: 'border-danger-border bg-danger-tint text-danger'
			}
		},
		defaultVariants: {
			variant: 'secondary'
		}
	});

	type Variants = VariantProps<typeof badgeVariants>;

	interface Props {
		variant?: Variants['variant'];
		class?: string;
		children: Snippet;
	}

	let { variant = 'secondary', class: className = '', children }: Props = $props();
</script>

<span class={cn(badgeVariants({ variant }), className)}>
	{@render children()}
</span>
