/**
 * Small in-memory failure limiter for the login action.
 * Supabase sees the server's IP for server-side sign-ins, so its per-IP limits are shared by
 * every user. This keeps one client from burning that shared budget.
 * State is per process, which matches the single-container deployment.
 */
type Entry = { count: number; resetAt: number };

const MAX_BUCKETS = 10_000;
const SWEEP_INTERVAL_MS = 30_000;
const buckets = new Map<string, Entry>();
let lastSweepAt = 0;

export function isLimited(key: string, max: number, now = Date.now()): number {
	const entry = buckets.get(key);
	if (!entry || entry.resetAt <= now) return 0;
	return entry.count >= max ? Math.ceil((entry.resetAt - now) / 1000) : 0;
}

export function recordFailure(key: string, windowMs: number, now = Date.now()): void {
	if (buckets.size >= MAX_BUCKETS && now - lastSweepAt >= SWEEP_INTERVAL_MS) {
		lastSweepAt = now;
		for (const [k, v] of buckets) {
			if (v.resetAt <= now) buckets.delete(k);
		}
	}
	const entry = buckets.get(key);
	if (!entry || entry.resetAt <= now) {
		if (!entry && buckets.size >= MAX_BUCKETS) {
			const oldestKey = buckets.keys().next().value;
			if (oldestKey !== undefined) buckets.delete(oldestKey);
		}
		buckets.set(key, { count: 1, resetAt: now + windowMs });
	} else {
		entry.count += 1;
	}
}

export function clearFailures(key: string): void {
	buckets.delete(key);
}
