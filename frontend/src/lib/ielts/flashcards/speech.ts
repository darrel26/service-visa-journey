/** Minimal browser speech surface so pronunciation is testable without a DOM. */
export interface SpeechHost {
	speechSynthesis?: {
		cancel(): void;
		speak(utterance: SpeechSynthesisUtterance): void;
	};
	SpeechSynthesisUtterance?: new (text: string) => SpeechSynthesisUtterance;
}

export function isSpeechSupported(host: SpeechHost = globalThis as unknown as SpeechHost): boolean {
	return Boolean(host.speechSynthesis && host.SpeechSynthesisUtterance);
}

/** Pronounces `term` in British English, cancelling any prior utterance first. */
export function speakTerm(
	term: string,
	host: SpeechHost = globalThis as unknown as SpeechHost
): boolean {
	const text = term.trim();
	if (!text || !host.speechSynthesis || !host.SpeechSynthesisUtterance) return false;
	host.speechSynthesis.cancel();
	const utterance = new host.SpeechSynthesisUtterance(text);
	utterance.lang = 'en-GB';
	host.speechSynthesis.speak(utterance);
	return true;
}
