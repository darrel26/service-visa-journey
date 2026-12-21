<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';
	import { tv, type VariantProps } from 'tailwind-variants';
	import { cn } from '$lib/utils';

	const buttonVariants = tv({
		base: 'spring-press inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-45',
		variants: {
			variant: {
				default: 'bg-primary text-primary-foreground hover:bg-primary-hover',
				secondary: 'bg-secondary text-secondary-foreground hover:bg-muted',
				outline:
					'border border-border-strong bg-card text-foreground hover:bg-secondary/70',
				soft: 'bg-accent text-accent-foreground hover:bg-accent/80',
				ghost: 'text-muted-foreground hover:bg-secondary hover:text-foreground',
				destructive: 'bg-destructive text-destructive-foreground hover:opacity-90'
			},
			size: {
				sm: 'h-8 px-3 text-xs rounded-lg',
				default: 'h-10 px-4 text-sm',
				lg: 'h-11 px-5 text-sm',
				icon: 'h-9 w-9 p-0'
			}
		},
		defaultVariants: {
			variant: 'default',
			size: 'default'
		}
	});

	type Variants = VariantProps<typeof buttonVariants>;

	type Props = {
		variant?: Variants['variant'];
		size?: Variants['size'];
		href?: string;
		class?: string;
		children: Snippet;
	} & Omit<HTMLButtonAttributes, 'class'> &
		Omit<HTMLAnchorAttributes, 'class'>;

	let {
		variant = 'default',
		size = 'default',
		href = undefined,
		class: className = '',
		children,
		type = 'button',
		...rest
	}: Props = $props();
</script>

{#if href}
	<a {href} class={cn(buttonVariants({ variant, size }), className)} {...rest}>
		{@render children()}
	</a>
{:else}
	<button {type} class={cn(buttonVariants({ variant, size }), className)} {...rest}>
		{@render children()}
	</button>
{/if}
