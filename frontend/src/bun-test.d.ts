// Minimal typings for the Bun test runner so `svelte-check` accepts *.test.ts files
// without adding @types/bun as a dependency.
declare module 'bun:test' {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	type Fn = (...args: any[]) => any;
	export const describe: (name: string, fn: () => void) => void;
	export const test: (name: string, fn: () => void | Promise<void>) => void;
	export const expect: (value: unknown) => Record<string, Fn> & { not: Record<string, Fn> };
}
