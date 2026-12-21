import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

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

function normalizeHtmlToText(html: string): string {
	return html
		.replace(/<script[\s\S]*?<\/script>/gi, ' ')
		.replace(/<style[\s\S]*?<\/style>/gi, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

export const POST: RequestHandler = async ({ request }) => {
	let body: { sources?: CheckRequestItem[] };
	try {
		body = (await request.json()) as { sources?: CheckRequestItem[] };
	} catch {
		return json({ error: 'Invalid JSON body' }, { status: 400 });
	}

	const sources = Array.isArray(body.sources) ? body.sources.slice(0, 10) : [];
	if (sources.length === 0) {
		return json({ results: [] });
	}

	const results = await Promise.all(
		sources.map(async (src) => {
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
				const response = await fetch(parsedUrl.toString(), {
					signal: controller.signal,
					headers: {
						'User-Agent': 'MobilityPrepPolicyMonitor/1.0 (+official-check)',
						Accept: 'text/html,application/xhtml+xml'
					}
				});

				if (!response.ok) {
					return {
						id: src.id,
						ok: false,
						error: `HTTP ${response.status} from ${parsedUrl.hostname}`
					};
				}

				const html = await response.text();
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
