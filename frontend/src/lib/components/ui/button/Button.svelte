<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.ts';

	const BUTTON_BASE =
		'spring-press inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-45';

	const BUTTON_VARIANTS = {
		default: 'bg-primary text-primary-foreground hover:bg-primary-hover',
		secondary: 'bg-secondary text-secondary-foreground hover:bg-muted',
		outline: 'border border-border-strong bg-card text-foreground hover:bg-secondary/70',
		soft: 'bg-accent text-accent-foreground hover:bg-accent/80',
		ghost: 'text-muted-foreground hover:bg-secondary hover:text-foreground',
		destructive: 'bg-destructive text-destructive-foreground hover:opacity-90'
	} as const;

	const BUTTON_SIZES = {
		sm: 'h-8 [@media(pointer:coarse)]:min-h-11 px-3 text-xs rounded-lg',
		default: 'h-10 [@media(pointer:coarse)]:min-h-11 px-4 text-sm rounded-xl',
		lg: 'h-11 px-5 text-sm rounded-xl',
		icon: 'h-9 w-9 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 p-0 text-sm rounded-xl'
	} as const;

	type ButtonVariant = keyof typeof BUTTON_VARIANTS;
	type ButtonSize = keyof typeof BUTTON_SIZES;

	type Props = {
		variant?: ButtonVariant;
		size?: ButtonSize;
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
	<a {href} class={cn(BUTTON_BASE, BUTTON_VARIANTS[variant], BUTTON_SIZES[size], className)} {...rest}>
		{@render children()}
	</a>
{:else}
	<button
		{type}
		class={cn(BUTTON_BASE, BUTTON_VARIANTS[variant], BUTTON_SIZES[size], className)}
		{...rest}
	>
		{@render children()}
	</button>
{/if}
