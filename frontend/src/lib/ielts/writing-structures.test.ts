import { describe, expect, test } from 'bun:test';
import {
	ACADEMIC_TASK1_STRUCTURES,
	detectWritingTheme,
	GENERAL_TASK1_STRUCTURES,
	getWritingStructuresForTask,
	TASK2_ESSAY_STRUCTURES
} from './writing-structures';

describe('writing-structures', () => {
	describe('getWritingStructuresForTask', () => {
		test('returns General Training letter structures for General Task 1', () => {
			const list = getWritingStructuresForTask({ id: 'task1', bulletPoints: ['a', 'b', 'c'] }, 'general');
			expect(list).toBe(GENERAL_TASK1_STRUCTURES);
			expect(list.map((s) => s.id)).toEqual(['letter_formal', 'letter_semi_formal', 'letter_informal']);
		});

		test('returns Academic visual report structures for Academic Task 1', () => {
			const list = getWritingStructuresForTask(
				{ id: 'task1', visual: { kind: 'table', title: 'Internet access' } },
				'academic'
			);
			expect(list).toBe(ACADEMIC_TASK1_STRUCTURES);
			expect(list.map((s) => s.id)).toEqual(['academic_data', 'academic_process', 'academic_map']);
		});

		test('returns all 5 essay structures for Task 2 regardless of track', () => {
			expect(getWritingStructuresForTask({ id: 'task2' }, 'academic')).toBe(TASK2_ESSAY_STRUCTURES);
			expect(getWritingStructuresForTask({ id: 'task2' }, 'general')).toBe(TASK2_ESSAY_STRUCTURES);
			expect(TASK2_ESSAY_STRUCTURES).toHaveLength(5);
		});
	});

	describe('detectWritingTheme', () => {
		test('prefers explicit structureSuggestion.theme when valid for task and track', () => {
			expect(
				detectWritingTheme(
					{
						id: 'task1',
						prompt: 'Write a letter about an everyday situation.',
						bulletPoints: ['a', 'b', 'c'],
						structureSuggestion: {
							theme: 'letter_semi_formal',
							steps: [
								{ label: 'Salutation', detail: 'Dear Ms Tan,' },
								{ label: 'Opening', detail: 'State why you are writing.' },
								{ label: 'Body', detail: 'One paragraph per bullet.' }
							]
						}
					},
					'general'
				)
			).toBe('letter_semi_formal');
		});

		test('detects General Training letter registers accurately', () => {
			expect(
				detectWritingTheme(
					{
						id: 'task1',
						prompt: 'A friend from another country is going to spend a week with you next month. Write a letter to your friend.',
						bulletPoints: ['a', 'b', 'c']
					},
					'general'
				)
			).toBe('letter_informal');

			expect(
				detectWritingTheme(
					{
						id: 'task1',
						prompt: 'You rent a flat. Building work next door has been very noisy. Write a letter to your landlord, Mr Hargreaves.',
						bulletPoints: ['a', 'b', 'c']
					},
					'general'
				)
			).toBe('letter_semi_formal');

			expect(
				detectWritingTheme(
					{
						id: 'task1',
						prompt: 'You recently bought a laptop from an online store and it arrived damaged. Write a letter to the customer service manager.',
						bulletPoints: ['a', 'b', 'c']
					},
					'general'
				)
			).toBe('letter_formal');
		});

		test('detects Academic Task 1 visual types accurately', () => {
			expect(
				detectWritingTheme(
					{
						id: 'task1',
						prompt: 'The table below shows the percentage of households with internet access.',
						visual: { kind: 'table', title: 'Households' }
					},
					'academic'
				)
			).toBe('academic_data');

			expect(
				detectWritingTheme(
					{
						id: 'task1',
						prompt: 'The diagram below shows the stages of recycling plastic bottles.',
						visual: { kind: 'process', title: 'Recycling' }
					},
					'academic'
				)
			).toBe('academic_process');

			expect(
				detectWritingTheme(
					{
						id: 'task1',
						prompt: 'The two maps below show a university campus in 1995 and today.',
						visual: { kind: 'map', title: 'Campus' }
					},
					'academic'
				)
			).toBe('academic_map');
		});

		test('detects all 5 Task 2 essay themes accurately', () => {
			expect(
				detectWritingTheme(
					{
						id: 'task2',
						prompt: 'Some people think all university students should complete unpaid community service. To what extent do you agree or disagree?'
					},
					'academic'
				)
			).toBe('essay_opinion');

			expect(
				detectWritingTheme(
					{
						id: 'task2',
						prompt: 'Some people think museums should be free. Others believe visitors should pay. Discuss both views and give your own opinion.'
					},
					'academic'
				)
			).toBe('essay_discussion');

			expect(
				detectWritingTheme(
					{
						id: 'task2',
						prompt: 'More people are working remotely from home. Do the advantages of this trend outweigh the disadvantages?'
					},
					'general'
				)
			).toBe('essay_advantages');

			expect(
				detectWritingTheme(
					{
						id: 'task2',
						prompt: 'Traffic congestion is worsening in major cities. What are the main causes of this problem and what solutions can you suggest?'
					},
					'academic'
				)
			).toBe('essay_problem_solution');

			expect(
				detectWritingTheme(
					{
						id: 'task2',
						prompt: 'More young adults are living with their parents until their late twenties. What are the reasons for this? Is it a positive or negative development?'
					},
					'general'
				)
			).toBe('essay_two_part');
		});
	});
});
