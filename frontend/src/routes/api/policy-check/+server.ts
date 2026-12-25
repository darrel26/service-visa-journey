import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { isLimited, recordFailure } from '#lib/server/rate-limit.ts';

const POLICY_RATE_LIMIT_MAX = 10;
const POLICY_RATE_LIMIT_WINDOW_MS = 60_000;
const MAX_REDIRECT_HOPS = 3;

async function sha256Hex(input: string): Promise<string> {
	const data = new TextEncoder().encode(input);
	const hashBuffer = await crypto.subtle.digest('SHA-256', data);
	return Array.from(new Uint8Array(hashBuffer))
		.map((b) => b.toString(16).padStart(2, '0'))
		.join('');
}

const ALLOWED_HOSTS = new Set([
	'immi.homeaffairs.gov.au',
	'lpdp.kemenkeu.go.id',
	'beasiswalpdp-terintegrasi.kemenkeu.go.id',
	'bantuan.lpdp.kemenkeu.go.id',
	'www.chevening.org',
	'chevening.org'
]);

interface CheckRequestItem {
	id: string;
	url: string;
	previousHash?: string;
}

const MAX_BODY_BYTES = 512 * 1024;

async function readTextWithLimit(response: Response, maxBytes: number): Promise<string> {
	if (!response.body) {
		return (await response.text()).slice(0, maxBytes);
	}
	const reader = response.body.getReader();
	const decoder = new TextDecoder();
	let total = 0;
	let out = '';
	try {
		while (total < maxBytes) {
			const { done, value } = await reader.read();
			if (done) break;
			if (!value) continue;
			const remaining = maxBytes - total;
			const chunk = value.byteLength > remaining ? value.subarray(0, remaining) : value;
			out += decoder.decode(chunk, { stream: true });
			total += chunk.byteLength;
		}
		out += decoder.decode();
	} finally {
		reader.cancel().catch(() => {});
	}
	return out;
}

function normalizeHtmlToText(html: string): string {
	return html
		.replace(/<script[\s\S]*?<\/script>/gi, ' ')
		.replace(/<style[\s\S]*?<\/style>/gi, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

export const POST: RequestHandler = async ({ request, locals }) => {
	const userId = locals.user?.id ?? 'anon';
	const rateKey = `policy:${userId}`;
	const retryAfter = isLimited(rateKey, POLICY_RATE_LIMIT_MAX);
	if (retryAfter > 0) {
		return json(
			{ error: `Too many policy checks. Retry in ${retryAfter}s.` },
			{ status: 429, headers: { 'Retry-After': String(retryAfter) } }
		);
	}
	recordFailure(rateKey, POLICY_RATE_LIMIT_WINDOW_MS);

	let body: { sources?: unknown[] };
	try {
		body = (await request.json()) as { sources?: unknown[] };
	} catch {
		return json({ error: 'Invalid JSON body' }, { status: 400 });
	}

	const sources = Array.isArray(body.sources) ? body.sources.slice(0, 10) : [];
	if (sources.length === 0) {
		return json({ results: [] });
	}

	const results = await Promise.all(
		sources.map(async (rawSrc) => {
			if (
				!rawSrc ||
				typeof rawSrc !== 'object' ||
				typeof (rawSrc as CheckRequestItem).id !== 'string' ||
				typeof (rawSrc as CheckRequestItem).url !== 'string'
			) {
				return { id: '', ok: false, error: 'Invalid source entry' };
			}
			const src = rawSrc as CheckRequestItem;

			let parsedUrl: URL;
			try {
				parsedUrl = new URL(src.url);
			} catch {
				return { id: src.id, ok: false, error: 'Invalid URL format' };
			}

			if (parsedUrl.protocol !== 'https:' || !ALLOWED_HOSTS.has(parsedUrl.hostname)) {
				return {
					id: src.id,
					ok: false,
					error: 'Domain not in server allowlist — open and mark manually reviewed'
				};
			}

			const controller = new AbortController();
			const timeout = setTimeout(() => controller.abort(), 8000);

			try {
				let currentUrl = parsedUrl;
				let response: Response | null = null;
				for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop += 1) {
					const res = await fetch(currentUrl.toString(), {
						signal: controller.signal,
						redirect: 'manual',
						headers: {
							'User-Agent': 'MobilityPrepPolicyMonitor/1.0 (+official-check)',
							Accept: 'text/html,application/xhtml+xml'
						}
					});

					if (res.status >= 300 && res.status < 400) {
						const location = res.headers.get('location');
						res.body?.cancel().catch(() => {});
						if (!location || hop === MAX_REDIRECT_HOPS) {
							return {
								id: src.id,
								ok: false,
								error: 'Redirect limit exceeded or missing redirect target'
							};
						}
						let nextUrl: URL;
						try {
							nextUrl = new URL(location, currentUrl);
						} catch {
							return { id: src.id, ok: false, error: 'Invalid redirect URL' };
						}
						if (nextUrl.protocol !== 'https:' || !ALLOWED_HOSTS.has(nextUrl.hostname)) {
							return {
								id: src.id,
								ok: false,
								error: 'Redirect target outside server allowlist — open and review manually'
							};
						}
						currentUrl = nextUrl;
						continue;
					}

					response = res;
					break;
				}

				if (!response) {
					return { id: src.id, ok: false, error: 'No response received' };
				}

				if (!response.ok) {
					return {
						id: src.id,
						ok: false,
						error: `HTTP ${response.status} from ${currentUrl.hostname}`
					};
				}

				const html = await readTextWithLimit(response, MAX_BODY_BYTES);
				const normalized = normalizeHtmlToText(html);
				const digest = await sha256Hex(normalized);
				const shortHash = `sha256:${digest.slice(0, 12)}…${digest.slice(-4)}`;
				const hadRealPrev =
					typeof src.previousHash === 'string' &&
					src.previousHash.startsWith('sha256:') &&
					!src.previousHash.includes('pending');

				return {
					id: src.id,
					ok: true,
					hash: shortHash,
					changed: hadRealPrev && src.previousHash !== shortHash
				};
			} catch (err) {
				const message =
					err instanceof Error && err.name === 'AbortError'
						? 'Request timed out (8s)'
						: 'Network or TLS fetch failed — open and review manually';
				return { id: src.id, ok: false, error: message };
			} finally {
				clearTimeout(timeout);
			}
		})
	);

	return json({ results });
};
