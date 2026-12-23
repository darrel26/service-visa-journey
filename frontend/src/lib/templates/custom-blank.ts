import type { JourneyTemplate } from './types';

export const CUSTOM_BLANK_TEMPLATE: JourneyTemplate = {
	id: 'custom-blank',
	name: 'Custom Cross-Border Journey (Blank)',
	shortName: 'Custom Journey',
	category: 'custom',
	originLabel: 'Any Origin',
	destinationLabel: 'Any Destination',
	cycleLabel: 'Custom Cycle',
	summary:
		'Start from a clean slate for any visa, scholarship, work permit, or relocation flow with fully editable milestones, official source URLs, currencies, reference costs, and ID fields.',
	disclaimer:
		'Personal organizational tracker. Always verify requirements, fees, and deadlines directly against the relevant official government or institution website.',
	lifecycleMode: 'staged_intake',
	clock: {
		agencyTzLabel: 'UTC',
		localTzLabel: 'Local',
		localIanaTz: 'Asia/Jakarta',
		tzNote: 'Edit local & agency timezone labels in Settings',
		cutoffTimeLocal: '23:59 Local',
		cutoffTimeAgency: '23:59 UTC',
		sprintDays: 30,
		targetWindowStartDay: 24,
		targetWindowEndDay: 27,
		blockerAlertDay: 21,
		defaultTriggerDateIso: '2027-02-01',
		defaultSimulatedTodayIso: '2026-12-21'
	},
	defaultPhaseId: 'prep',
	phases: [
		{
			id: 'prep',
			label: 'Preparation',
			heading: 'Preparation & Readiness',
			shortBadge: 'PREP',
			description: 'Collect prerequisites, build savings runway, and monitor official requirements.'
		},
		{
			id: 'active_sprint',
			label: 'Active Submission Sprint',
			heading: 'Active Submission Sprint',
			shortBadge: 'SPRINT',
			description: 'Time-boxed sprint toward your target submission window.',
			isSprintPhase: true
		},
		{
			id: 'next_cycle',
			label: 'Next Cycle Rollover',
			heading: 'Next Cycle Preparation',
			shortBadge: 'NEXT',
			description: 'Carry forward your completed documents and savings to the next window.'
		},
		{
			id: 'completed',
			label: 'Completed / Approved',
			heading: 'Post-Approval Checklist',
			shortBadge: 'DONE',
			description: 'Final departure, onboarding, and arrival reminders.',
			isCompletedPhase: true
		}
	],
	milestones: [
		{
			id: 'custom-start',
			label: 'Target Sprint Start / Window Open',
			dateIso: '2027-02-01',
			timeNote: 'Editable in Settings'
		}
	],
	outcomeBanner: {
		titleByPhase: {
			prep: 'Ready to start your timed submission sprint?',
			active_sprint: 'Submitted and approved? Mark this journey completed',
			next_cycle: 'Ready to start preparing for the next cycle?'
		},
		subtitle: 'Activate the sprint once your window opens or you receive an invitation/offer.'
	},
	outcomeActions: [
		{
			id: 'custom-sprint',
			label: 'Start submission sprint',
			fromPhases: ['prep'],
			targetPhase: 'active_sprint',
			variant: 'primary',
			requiresTriggerDate: true,
			triggerDatePrompt: 'Sprint start / trigger date',
			confirmLabel: 'Activate Sprint'
		},
		{
			id: 'custom-done',
			label: 'Mark approved / completed',
			fromPhases: ['prep', 'active_sprint'],
			targetPhase: 'completed',
			variant: 'secondary'
		},
		{
			id: 'custom-next',
			label: 'Rollover to next cycle',
			fromPhases: ['prep'],
			targetPhase: 'next_cycle',
			variant: 'muted'
		},
		{
			id: 'custom-restart',
			label: 'Return to preparation',
			fromPhases: ['next_cycle'],
			targetPhase: 'prep',
			variant: 'primary'
		}
	],
	gates: [
		{
			id: 'gate_1',
			label: 'Gate 1 · Long-Lead Items',
			dayRange: 'Day 0–10',
			dayStart: 0,
			dayEnd: 10,
			summary: 'Police checks, language exams, translations, or official letters'
		},
		{
			id: 'gate_2',
			label: 'Gate 2 · Core Assembly',
			dayRange: 'Day 11–20',
			dayStart: 11,
			dayEnd: 20,
			summary: 'Application forms, essays, supporting documents, and Zero-PII identity match'
		},
		{
			id: 'gate_3',
			label: 'Gate 3 · Final Audit & Submit',
			dayRange: 'Day 21–27',
			dayStart: 21,
			dayEnd: 27,
			summary: 'Final financial statements, fee payment, and submission ahead of deadline'
		}
	],
	initialChecklist: [
		{
			id: 'custom-doc-1',
			title: 'Valid Passport & Identity Documents',
			gate: 'gate_1',
			status: 'not_started',
			translationStatus: 'conditional',
			translationSummary: 'Check whether official translations are required.',
			owner: 'Applicant',
			sourceUrl: '',
			sourceLabel: 'Official Portal',
			verification: 'unverified',
			notes: 'Edit this item or add your own checklist items using the + Add item button.',
			custom: true
		},
		{
			id: 'custom-doc-2',
			title: 'Application Form & Supporting Evidence',
			gate: 'gate_2',
			status: 'not_started',
			translationStatus: 'not_needed',
			translationSummary: 'No translation required unless specified.',
			owner: 'Applicant',
			sourceUrl: '',
			sourceLabel: 'Official Portal',
			verification: 'unverified',
			notes: 'Add your official agency URLs on Policy & Alerts and milestones in Settings.',
			custom: true
		}
	],
	translationGuide: {
		title: 'Document & Translation Best Practices',
		sourceUrl: '',
		showTranslationFilters: true,
		rules: [
			'Keep high-resolution colour scans of both original documents and any required sworn/certified translations.',
			'Confirm whether the receiving agency requires specific translator accreditation (e.g., NAATI, sworn translator, apostille).'
		]
	},
	money: {
		targetCurrency: 'USD',
		homeCurrency: 'IDR',
		defaultFxHomePerTarget: 16200,
		defaultBalanceTarget: 0,
		defaultDailySavingsTarget: 15,
		sampleBalanceTarget: 1000,
		sampleDailySavingsTarget: 15,
		mandatoryMinTarget: 2500,
		bufferTarget: 3500,
		defaultTargetDateIso: '2027-02-25',
		complianceNote:
			'Configure your mandatory minimum, buffer targets, and editable reference costs to match your exact proof-of-funds, application fees, and travel cushion.',
		referenceCosts: [
			{ label: 'Primary application / visa fee', amountTarget: 500, required: true },
			{ label: 'Required proof-of-funds or upfront deposit', amountTarget: 2000, required: true },
			{ label: 'Travel, tests & contingency buffer', amountTarget: 1000, required: false }
		]
	},
	idCheck: {
		subtitle:
			'Cross-check exact spelling, date of birth, and ID numbers across your passport, national ID, and application form.',
		documents: [
			{ id: 'passport', label: 'Passport' },
			{ id: 'nationalId', label: 'National ID' },
			{ id: 'application', label: 'Application Form' }
		],
		fields: [
			{ key: 'fullName', label: 'Full Name (exact spelling)', placeholder: 'e.g. ALEX TAN' },
			{ key: 'dob', label: 'Date of Birth (YYYY-MM-DD)', placeholder: 'e.g. 1999-08-21' },
			{ key: 'passportNumber', label: 'Passport Number', placeholder: 'e.g. A1234567' },
			{ key: 'nationalId', label: 'National ID Number', placeholder: 'ID number' }
		]
	},
	officialSources: [],
	ruleVerifications: [
		{
			id: 'rv-custom-1',
			rule: 'Verify official eligibility, fees, and deadlines',
			detail:
				'Custom journeys start with no pre-verified rules — add your official URLs on Policy & Alerts and verify directly against the agency portal.',
			status: 'unverified',
			sourceUrl: ''
		}
	],
	primarySourceUrl: '',
	primarySourceLabel: 'Official Portal',
	defaultKeyEventDateIso: '2027-02-01',
	keyEventLabel: 'Key Exam / Submission Milestone',
	postGrantReminders: [
		{
			title: 'Confirm approval conditions and validity window',
			detail: 'Record your entry deadline and any mandatory post-approval steps.'
		}
	]
};
