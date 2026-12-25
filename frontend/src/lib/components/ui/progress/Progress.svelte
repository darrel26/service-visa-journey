<script lang="ts">
	import { cn } from '#lib/utils.ts';

	interface Props {
		value: number;
		max?: number;
		label?: string;
		tone?: 'primary' | 'ok' | 'warn' | 'danger';
		class?: string;
	}

	let { value, max = 100, label = 'Progress', tone = 'primary', class: className = '' }: Props =
		$props();

	const pct = $derived(Math.max(0, Math.min(100, max > 0 ? Math.round((value / max) * 100) : 0)));

	const barColor = $derived(
		tone === 'ok'
			? 'bg-ok'
			: tone === 'warn'
				? 'bg-warn'
				: tone === 'danger'
					? 'bg-danger'
					: 'bg-primary'
	);
</script>

<div
	role="progressbar"
	aria-label={label}
	aria-valuenow={pct}
	aria-valuemin={0}
	aria-valuemax={100}
	class={cn('h-2.5 w-full overflow-hidden rounded-full bg-secondary', className)}
>
	<div
		class={cn('h-full w-full origin-left rounded-full transition-transform duration-500 ease-out [print-color-adjust:exact]', barColor)}
		style="transform: scaleX({pct / 100})"
	></div>
</div>
