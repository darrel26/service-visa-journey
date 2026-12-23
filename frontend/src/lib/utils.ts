import type { ClassValue } from 'svelte/elements';

function appendClass(input: ClassValue | null | undefined, out: string[]): void {
	if (!input || typeof input === 'boolean') return;
	if (typeof input === 'string' || typeof input === 'number' || typeof input === 'bigint') {
		const trimmed = String(input).trim();
		if (trimmed) out.push(trimmed);
		return;
	}
	if (Array.isArray(input)) {
		for (let i = 0; i < input.length; i++) {
			appendClass(input[i], out);
		}
		return;
	}
	for (const key in input) {
		if (input[key]) out.push(key);
	}
}

export function cn(...inputs: (ClassValue | null | undefined)[]): string {
	const out: string[] = [];
	for (let i = 0; i < inputs.length; i++) {
		appendClass(inputs[i], out);
	}
	return out.join(' ');
}
