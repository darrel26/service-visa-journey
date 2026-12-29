import { describe, expect, test } from 'bun:test';
import { isSpeechSupported, speakTerm, type SpeechHost } from './speech';

function fakeHost() {
	const calls: string[] = [];
	const spoken: { text: string; lang: string }[] = [];

	class FakeUtterance {
		text: string;
		lang = '';
		constructor(text: string) {
			this.text = text;
		}
	}

	const host: SpeechHost = {
		SpeechSynthesisUtterance: FakeUtterance as unknown as SpeechHost['SpeechSynthesisUtterance'],
		speechSynthesis: {
			cancel() {
				calls.push('cancel');
			},
			speak(u) {
				calls.push('speak');
				spoken.push({ text: u.text, lang: u.lang });
			}
		}
	};
	return { host, calls, spoken };
}

describe('isSpeechSupported', () => {
	test('returns false when speechSynthesis is absent', () => {
		expect(isSpeechSupported({})).toBe(false);
		expect(isSpeechSupported({ speechSynthesis: undefined })).toBe(false);
	});

	test('returns true when both speechSynthesis and SpeechSynthesisUtterance exist', () => {
		const { host } = fakeHost();
		expect(isSpeechSupported(host)).toBe(true);
	});
});

describe('speakTerm', () => {
	test('cancels prior utterance and speaks in en-GB', () => {
		const { host, calls, spoken } = fakeHost();
		expect(speakTerm('  mitigate ', host)).toBe(true);
		expect(calls).toEqual(['cancel', 'speak']);
		expect(spoken).toEqual([{ text: 'mitigate', lang: 'en-GB' }]);
	});

	test('returns false when unsupported or blank', () => {
		const { host, calls } = fakeHost();
		expect(speakTerm('mitigate', {})).toBe(false);
		expect(speakTerm('   ', host)).toBe(false);
		expect(calls).toEqual([]);
	});
});
