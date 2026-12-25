import { describe, expect, test } from 'bun:test';
import { rawToBand } from './scoring';

describe('rawToBand', () => {
	test('uses the Listening scale separately from Academic Reading', () => {
		expect(rawToBand(26, 'listening', 'academic')).toBe(6.5);
		expect(rawToBand(26, 'reading', 'academic')).toBe(6.0);
		expect(rawToBand(32, 'listening', 'general')).toBe(7.5);
		expect(rawToBand(32, 'reading', 'academic')).toBe(7.0);
		expect(rawToBand(18, 'listening', 'academic')).toBe(5.5);
		expect(rawToBand(18, 'reading', 'academic')).toBe(5.0);
	});

	test('uses the General Training Reading scale separately from Academic Reading', () => {
		expect(rawToBand(30, 'reading', 'general')).toBe(6.0);
		expect(rawToBand(30, 'reading', 'academic')).toBe(7.0);
		expect(rawToBand(34, 'reading', 'general')).toBe(7.0);
		expect(rawToBand(39, 'reading', 'general')).toBe(8.5);
		expect(rawToBand(40, 'reading', 'general')).toBe(9.0);
	});

	test('handles boundary scores and scaling when maxScore != 40', () => {
		expect(rawToBand(0, 'listening', 'academic')).toBe(0.0);
		expect(rawToBand(40, 'listening', 'academic')).toBe(9.0);
		expect(rawToBand(20, 'listening', 'academic', 20)).toBe(9.0);
		expect(rawToBand(13, 'listening', 'academic', 20)).toBe(6.5);
	});

	test('throws on invalid maxScore', () => {
		expect(() => rawToBand(10, 'reading', 'academic', 0)).toThrow();
	});
});
