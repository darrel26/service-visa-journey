<script lang="ts">
	import type { ItemStatus, TranslationStatus, VerificationStatus } from '#lib/templates/types.ts';
	import Badge from '#lib/components/ui/badge/Badge.svelte';
	import { AlertTriangle, CheckCircle2, Circle, Clock, FileText } from '@lucide/svelte';

	interface Props {
		kind: 'item' | 'translation' | 'verification';
		value: ItemStatus | TranslationStatus | VerificationStatus;
	}

	let { kind, value }: Props = $props();

	const config = $derived.by(() => {
		if (kind === 'item') {
			switch (value) {
				case 'done':
					return { label: 'Done', variant: 'ok' as const, icon: CheckCircle2 };
				case 'in_progress':
					return { label: 'In progress', variant: 'default' as const, icon: Clock };
				default:
					return { label: 'Not started', variant: 'secondary' as const, icon: Circle };
			}
		}
		if (kind === 'translation') {
			switch (value) {
				case 'required':
					return { label: 'Needs translation', variant: 'danger' as const, icon: FileText };
				case 'conditional':
					return { label: 'Conditional', variant: 'warn' as const, icon: AlertTriangle };
				default:
					return { label: 'No translation', variant: 'ok' as const, icon: CheckCircle2 };
			}
		}
		switch (value) {
			case 'official':
				return { label: 'Verified Official', variant: 'ok' as const, icon: CheckCircle2 };
			case 'assumed':
				return { label: 'ASSUMED', variant: 'warn' as const, icon: AlertTriangle };
			default:
				return { label: 'UNVERIFIED', variant: 'danger' as const, icon: AlertTriangle };
		}
	});
</script>

<Badge variant={config.variant}>
	<config.icon size={12} strokeWidth={2} />
	<span>{config.label}</span>
</Badge>
