import { expect, test } from 'bun:test';
import { formatDifficulty } from './difficulty';

test('formats a range', () => expect(formatDifficulty(5.5, 6.5)).toBe('Band 5.5-6.5'));
test('formats a single band', () => expect(formatDifficulty(6, 6)).toBe('Band 6.0'));
test('returns null when missing', () => expect(formatDifficulty(undefined, null)).toBeNull());
