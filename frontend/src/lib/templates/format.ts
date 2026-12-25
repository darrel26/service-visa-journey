import type { ClockConfig, ClockDisplayConfig, GateMeta } from './types';

export function getTodayIso(ianaTz?: string): string {
	const now = new Date();
	try {
		if (ianaTz) {
			const parts = new Intl.DateTimeFormat('en-CA', {
				timeZone: ianaTz,
				year: 'numeric',
				month: '2-digit',
				day: '2-digit'
			}).formatToParts(now);
			const y = parts.find((p) => p.type === 'year')?.value;
			const m = parts.find((p) => p.type === 'month')?.value;
			const d = parts.find((p) => p.type === 'day')?.value;
			if (y && m && d) return `${y}-${m}-${d}`;
		}
	} catch {
		// Fall back to local date if invalid IANA timezone
	}
	const y = now.getFullYear();
	const m = String(now.getMonth() + 1).padStart(2, '0');
	const d = String(now.getDate()).padStart(2, '0');
	return `${y}-${m}-${d}`;
}

export function pluralizeDays(count: number): string {
	const abs = Math.abs(count);
	return `${count} ${abs === 1 ? 'day' : 'days'}`;
}

export function addDaysIso(isoDate: string, days: number): string {
	if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return getTodayIso();
	const [y, m, d] = isoDate.split('-').map(Number);
	const dt = new Date(Date.UTC(y, m - 1, d + (Number.isFinite(days) ? days : 0)));
	if (Number.isNaN(dt.getTime())) return getTodayIso();
	return dt.toISOString().slice(0, 10);
}

export function formatShortDate(isoDate: string): string {
	if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || '—';
	const [y, m, d] = isoDate.split('-').map(Number);
	const dt = new Date(Date.UTC(y, m - 1, d));
	return dt.toLocaleDateString('en-GB', {
		day: '2-digit',
		month: 'short',
		year: 'numeric',
		timeZone: 'UTC'
	});
}

export function daysBetweenIso(fromIso: string, toIso: string): number {
	if (
		!fromIso ||
		!toIso ||
		!/^\d{4}-\d{2}-\d{2}$/.test(fromIso) ||
		!/^\d{4}-\d{2}-\d{2}$/.test(toIso)
	) {
		return 0;
	}
	const [fy, fm, fd] = fromIso.split('-').map(Number);
	const [ty, tm, td] = toIso.split('-').map(Number);
	const fromMs = Date.UTC(fy, fm - 1, fd);
	const toMs = Date.UTC(ty, tm - 1, td);
	if (Number.isNaN(fromMs) || Number.isNaN(toMs)) return 0;
	return Math.round((toMs - fromMs) / 86_400_000);
}

export interface SprintWindowDates {
	triggerIso: string;
	targetStartIso: string;
	targetEndIso: string;
	hardCutoffIso: string;
	blockerAlertIso: string;
	sprintDays: number;
	localCutoffLabel: string;
	agencyCutoffLabel: string;
}

export function computeSprintWindow(
	triggerIso: string,
	clock: ClockConfig,
	sprintDaysOverride?: number,
	displayClock?: ClockDisplayConfig
): SprintWindowDates {
	const sprintDays = Math.max(1, sprintDaysOverride ?? clock.sprintDays);
	const ratio = sprintDays / Math.max(1, clock.sprintDays);
	const targetStartDay = Math.max(
		1,
		Math.min(sprintDays - 1, Math.round(clock.targetWindowStartDay * ratio))
	);
	const targetEndDay = Math.max(
		targetStartDay,
		Math.min(sprintDays - 1, Math.round(clock.targetWindowEndDay * ratio))
	);
	const blockerDay = Math.max(1, Math.min(targetStartDay, Math.round(clock.blockerAlertDay * ratio)));

	const hardCutoffIso = addDaysIso(triggerIso, sprintDays);
	const localCutoff = displayClock?.cutoffTimeLocal ?? clock.cutoffTimeLocal;
	const agencyCutoff = displayClock?.cutoffTimeAgency ?? clock.cutoffTimeAgency;

	return {
		triggerIso,
		targetStartIso: addDaysIso(triggerIso, targetStartDay),
		targetEndIso: addDaysIso(triggerIso, targetEndDay),
		hardCutoffIso,
		blockerAlertIso: addDaysIso(triggerIso, blockerDay),
		sprintDays,
		localCutoffLabel: `${formatShortDate(hardCutoffIso)} · ${localCutoff}`,
		agencyCutoffLabel: agencyCutoff
	};
}

export function computeGateDueLabel(triggerIso: string, gate: GateMeta): string {
	const startIso = addDaysIso(triggerIso, gate.dayStart);
	const endIso = addDaysIso(triggerIso, gate.dayEnd);
	if (gate.dayStart === gate.dayEnd) {
		return formatShortDate(endIso);
	}
	if (gate.dayStart === 0) {
		return formatShortDate(endIso);
	}
	return `${formatShortDate(startIso)}–${formatShortDate(endIso)}`;
}

const ZERO_DECIMAL_CURRENCIES = new Set(['IDR', 'JPY', 'KRW', 'VND']);

export function formatCurrency(amount: number, currencyCode: string): string {
	const code = (currencyCode || 'USD').toUpperCase();
	const isZeroDecimal = ZERO_DECIMAL_CURRENCIES.has(code);

	if (code === 'IDR') {
		return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
	}

	const formattedNumber = amount.toLocaleString('en-US', {
		minimumFractionDigits: isZeroDecimal ? 0 : 2,
		maximumFractionDigits: isZeroDecimal ? 0 : 2
	});

	return `${code} ${formattedNumber}`;
}

export function formatNowTimestamp(tzLabel = 'WIB', ianaTz?: string): string {
	const now = new Date();
	const tzOption: { timeZone?: string } = {};
	if (ianaTz) {
		try {
			new Intl.DateTimeFormat('en-GB', { timeZone: ianaTz }).format(now);
			tzOption.timeZone = ianaTz;
		} catch {
			// Fall back to system timezone if invalid
		}
	}
	const datePart = now.toLocaleDateString('en-GB', {
		day: '2-digit',
		month: 'short',
		year: 'numeric',
		...tzOption
	});
	const timePart = now.toLocaleTimeString('en-GB', {
		hour: '2-digit',
		minute: '2-digit',
		hour12: false,
		...tzOption
	});
	return `${datePart} · ${timePart} ${tzLabel}`;
}
