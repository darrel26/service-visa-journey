/** Formats a difficulty range for display, e.g. "Band 5.5-6.5" or "Band 6.0" when min equals max. */
export function formatDifficulty(min: number | null | undefined, max: number | null | undefined): string | null {
	if (typeof min !== 'number' || typeof max !== 'number') return null;
	const f = (n: number) => n.toFixed(1);
	return min === max ? `Band ${f(min)}` : `Band ${f(min)}-${f(max)}`;
}
