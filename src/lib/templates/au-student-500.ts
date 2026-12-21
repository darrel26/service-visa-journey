import type { JourneyTemplate } from './types';

const STUDENT_500_URLS = {
	overview: 'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500',
	financial:
		'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500#Eligibility',
	gsRequirement:
		'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500/genuine-student-requirement'
} as const;

export const AU_STUDENT_500_TEMPLATE: JourneyTemplate = {
	id: 'au-student-500',
	name: 'Australia Student Visa (Subclass 500)',
	shortName: 'AU Student 500',
	category: 'study_abroad',
	originLabel: 'Indonesia / International',
	destinationLabel: 'Australia',
	cycleLabel: '2027 Semester 1 / 2 Intake',
	summary:
		'Fixed-intake study-abroad visa workflow: CoE, OSHC health cover, Genuine Student (GS) 150-word form responses, AUD 29,710 living cost proof, and pre-intake lodgement sprint.',
	disclaimer:
		'Not affiliated with the Australian Government or a Registered Migration Agent. Always verify financial capacity thresholds and ASEAN visa fee concessions on immi.homeaffairs.gov.au.',
	lifecycleMode: 'staged_intake',
	clock: {
		agencyTzLabel: 'AEST',
		localTzLabel: 'WIB',
		localIanaTz: 'Asia/Jakarta',
		tzNote: 'AEST = WIB + 3h',
		cutoffTimeLocal: '21:00 WIB',
		cutoffTimeAgency: '00:00 AEST',
		sprintDays: 30,
		targetWindowStartDay: 22,
		targetWindowEndDay: 26,
		blockerAlertDay: 18,
		defaultTriggerDateIso: '2027-04-01',
		defaultSimulatedTodayIso: '2026-12-21'
	},
	defaultPhaseId: 'pre_offer',
	phases: [
		{
			id: 'pre_offer',
			label: 'Pre-Offer & University Prep',
			heading: 'Pre-Offer & CoE Preparation',
			shortBadge: 'PRE-COE',
			description: 'Secure university offer, English score, and assemble tuition + living proof of funds.'
		},
		{
			id: 'lodgement_sprint',
			label: '30-Day Lodgement Sprint',
			heading: 'Subclass 500 Lodgement Sprint',
			shortBadge: 'LODGE',
			description: 'CoE received — assemble OSHC, Genuine Student responses, and lodge well ahead of orientation.',
			isSprintPhase: true
		},
		{
			id: 'defer_intake',
			label: 'Defer to Next Intake',
			heading: 'Next Semester Intake Prep',
			shortBadge: 'DEFER',
			description: 'Preserves documents and savings for the next university semester intake.'
		},
		{
			id: 'post_grant',
			label: 'Post-Grant & Arrival',
			heading: 'Student Visa Granted — Departure Prep',
			shortBadge: 'GRANT',
			description: 'Orientation, accommodation, OSHC activation, and arrival checklist.',
			isCompletedPhase: true
		}
	],
	milestones: [
		{
			id: 'offer-accept',
			label: 'Target Offer Acceptance & CoE',
			dateIso: '2027-04-01',
			timeNote: 'AEST +3h'
		},
		{
			id: 'target-lodge',
			label: 'Target Visa Lodgement (8–10 wks pre-intake)',
			dateIso: '2027-05-01',
			timeNote: '21:00 WIB (00:00 AEST)'
		},
		{
			id: 'orientation',
			label: 'Indicative Semester 2 Orientation',
			dateIso: '2027-07-19',
			timeNote: 'AEST'
		}
	],
	outcomeBanner: {
		titleByPhase: {
			pre_offer: 'Received your Confirmation of Enrolment (CoE)? Start your lodgement sprint',
			lodgement_sprint: 'Student visa granted? Move to Post-Grant & Arrival',
			defer_intake: 'Ready to prepare for your next semester intake?'
		},
		subtitle:
			'Once your university issues your CoE, activate the 30-day sprint to lodge well ahead of semester start.'
	},
	outcomeActions: [
		{
			id: 'coe-received',
			label: 'CoE received — start 30-day lodgement sprint',
			fromPhases: ['pre_offer'],
			targetPhase: 'lodgement_sprint',
			variant: 'primary',
			requiresTriggerDate: true,
			triggerDatePrompt: 'CoE issue date (starts your 30-day lodgement sprint)',
			confirmLabel: 'Activate Lodgement Sprint'
		},
		{
			id: 'defer-next',
			label: 'Defer to next semester intake',
			fromPhases: ['pre_offer'],
			targetPhase: 'defer_intake',
			variant: 'muted'
		},
		{
			id: 'student-granted',
			label: 'Visa granted — move to Post-Grant & Arrival',
			fromPhases: ['lodgement_sprint'],
			targetPhase: 'post_grant',
			variant: 'primary'
		},
		{
			id: 'restart-intake',
			label: 'Start next semester intake prep',
			fromPhases: ['defer_intake'],
			targetPhase: 'pre_offer',
			variant: 'primary'
		}
	],
	gates: [
		{
			id: 'gate_1',
			label: 'Gate 1 · Day 0–10',
			dayRange: 'Day 0–10',
			dayStart: 0,
			dayEnd: 10,
			summary: 'Mandatory anchors: CoE, OSHC policy certificate, passport, and English test result'
		},
		{
			id: 'gate_2',
			label: 'Gate 2 · Day 11–18',
			dayRange: 'Day 11–18',
			dayStart: 11,
			dayEnd: 18,
			summary: 'Genuine Student (GS) 150-word form responses, academic/employment evidence, and sworn translations'
		},
		{
			id: 'gate_3',
			label: 'Gate 3 · Day 19–24',
			dayRange: 'Day 19–24',
			dayStart: 19,
			dayEnd: 24,
			summary: 'Financial capacity evidence (AUD 29,710 living + tuition + AUD 2,000 travel) & Zero-PII ID match'
		},
		{
			id: 'gate_4',
			label: 'Gate 4 · Day 25–28',
			dayRange: 'Day 25–28',
			dayStart: 25,
			dayEnd: 28,
			summary: 'ImmiAccount lodgement, visa fee payment, biometrics & eMedical panel booking'
		}
	],
	initialChecklist: [
		{
			id: 's500-coe',
			title: 'Confirmation of Enrolment (CoE)',
			gate: 'gate_1',
			status: 'not_started',
			translationStatus: 'not_needed',
			translationSummary: 'Issued in English by your Australian CRICOS education provider.',
			owner: 'Applicant',
			sourceUrl: STUDENT_500_URLS.overview,
			sourceLabel: 'Home Affairs 500',
			verification: 'official',
			notes: 'Ensure CoE start/end dates and course code match your OSHC policy.'
		},
		{
			id: 's500-oshc',
			title: 'Overseas Student Health Cover (OSHC)',
			gate: 'gate_1',
			status: 'not_started',
			translationStatus: 'not_needed',
			translationSummary: 'Issued in English by an approved Australian OSHC insurer.',
			owner: 'Applicant',
			sourceUrl: STUDENT_500_URLS.overview,
			sourceLabel: 'Home Affairs 500',
			verification: 'official',
			notes: 'Must cover the entire duration of your student visa stay.'
		},
		{
			id: 's500-english',
			title: 'English Language Test Result (IELTS / PTE / TOEFL)',
			gate: 'gate_1',
			status: 'not_started',
			translationStatus: 'not_needed',
			translationSummary: 'Issued in English.',
			owner: 'Applicant',
			sourceUrl: STUDENT_500_URLS.overview,
			sourceLabel: 'Home Affairs 500',
			verification: 'official',
			notes: 'Confirm both university admission and Subclass 500 visa English minimums (test centre only).'
		},
		{
			id: 's500-gs',
			title: 'Genuine Student (GS) Form Responses (150 words each) & Evidence',
			gate: 'gate_2',
			status: 'not_started',
			translationStatus: 'conditional',
			translationSummary: 'GS answers must be in English; translate any non-English employment or tie-to-home evidence.',
			owner: 'Applicant',
			sourceUrl: STUDENT_500_URLS.gsRequirement,
			sourceLabel: 'Genuine Student Req.',
			verification: 'official',
			notes: 'Home Affairs prefers responses directly in the online form (150-word limit per question) rather than a separate attached essay, backed by supporting documents.'
		},
		{
			id: 's500-academic',
			title: 'Academic Transcripts, Diploma & CV',
			localTerm: 'Ijazah & Transkrip Nilai',
			gate: 'gate_2',
			status: 'not_started',
			translationStatus: 'conditional',
			translationSummary: 'Translate if Indonesian only; include colour scans of originals + translations.',
			owner: 'Applicant',
			sourceUrl: STUDENT_500_URLS.overview,
			sourceLabel: 'Home Affairs 500',
			verification: 'official',
			notes: 'Explain any study gaps longer than 2 months during an academic year clearly.'
		},
		{
			id: 's500-financial',
			title: 'Financial Capacity Evidence (AUD 29,710 Living + Tuition + AUD 2,000 Travel)',
			localTerm: 'Rekening Koran / Sponsorship / Scholarship LoG',
			gate: 'gate_3',
			status: 'not_started',
			translationStatus: 'conditional',
			translationSummary: 'Request English bank letters or translate non-English statements.',
			owner: 'Applicant',
			sourceUrl: STUDENT_500_URLS.financial,
			sourceLabel: 'Home Affairs 500',
			verification: 'official',
			notes: 'Official threshold: AUD 29,710 12-month living + AUD 2,000 offshore travel + first-year tuition (or parent/partner annual income AUD 87,856+ / AUD 102,500+ with family). Provide transaction history, not just a single-day balance certificate.'
		},
		{
			id: 's500-health-bio',
			title: 'ImmiAccount Lodgement, Biometrics & Panel Health Exam',
			gate: 'gate_4',
			status: 'not_started',
			translationStatus: 'not_needed',
			translationSummary: 'Completed via ImmiAccount, VFS biometrics, and eMedical clinic.',
			owner: 'Applicant',
			sourceUrl: STUDENT_500_URLS.overview,
			sourceLabel: 'Home Affairs 500',
			verification: 'official',
			notes: 'Book biometrics and health exam promptly after receiving referral letters. Offshore applications lodged on/after 14 Nov 2025 are prioritized under Ministerial Direction 115.'
		}
	],
	translationGuide: {
		title: 'Home Affairs Student Visa Document & Translation Rules',
		sourceUrl: STUDENT_500_URLS.overview,
		showTranslationFilters: true,
		rules: [
			'Provide colour scans of both the original non-English document and its certified/sworn English translation.',
			'Outside Australia: translators must include their full name, address, phone number, and qualifications/experience in English on each translated document.',
			'Inside Australia: translations must be completed by a NAATI-accredited translator.'
		]
	},
	money: {
		targetCurrency: 'AUD',
		homeCurrency: 'IDR',
		defaultFxHomePerTarget: 12540,
		defaultBalanceTarget: 0,
		defaultDailySavingsTarget: 50,
		sampleBalanceTarget: 18000,
		sampleDailySavingsTarget: 50,
		mandatoryMinTarget: 34210,
		bufferTarget: 38500,
		defaultTargetDateIso: '2027-04-25',
		complianceNote:
			'Adjust Mandatory Minimum to add your unpaid first-year tuition deposit (or reduce if covered by a scholarship LoG). A single-day bank balance certificate alone does not prove genuine accumulation—keep recent transaction statements.',
		referenceCosts: [
			{ label: '12-month living cost proof (official Home Affairs threshold)', amountTarget: 29710, required: true },
			{ label: 'Subclass 500 visa charge (from AUD 2,500; lower ASEAN concession applies)', amountTarget: 2500, required: true },
			{ label: 'Offshore travel cost proof (official outside Australia)', amountTarget: 2000, required: true },
			{ label: 'OSHC cover, bond & settlement buffer', amountTarget: 4290, required: false }
		]
	},
	idCheck: {
		subtitle:
			'Match your exact identity details across Passport, CoE, OSHC certificate, and ImmiAccount before lodging.',
		documents: [
			{ id: 'passport', label: 'Passport' },
			{ id: 'coe', label: 'CoE' },
			{ id: 'oshc', label: 'OSHC' },
			{ id: 'immi', label: 'ImmiAccount' }
		],
		fields: [
			{ key: 'fullName', label: 'Full Name (exact spelling)', placeholder: 'e.g. BUDI SANTOSO' },
			{ key: 'dob', label: 'Date of Birth (YYYY-MM-DD)', placeholder: 'e.g. 2001-05-14' },
			{ key: 'passportNumber', label: 'Passport Number', placeholder: 'e.g. C1234567' },
			{ key: 'coeCode', label: 'CoE Reference Code', placeholder: 'e.g. 8A1B2C3D' }
		]
	},
	officialSources: [
		{
			id: 's500-main',
			title: 'Student Visa (Subclass 500) Overview',
			url: STUDENT_500_URLS.overview,
			lastCheckedLabel: 'Not checked live yet',
			status: 'manual_check',
			contentHash: 'pending-live-check',
			summary:
				'From AUD 2,500 visa charge (ASEAN/Pacific concessions apply), AUD 29,710 living + AUD 2,000 travel proof, Ministerial Direction 115 priorities.'
		},
		{
			id: 's500-gs',
			title: 'Genuine Student (GS) Requirement',
			url: STUDENT_500_URLS.gsRequirement,
			lastCheckedLabel: 'Not checked live yet',
			status: 'manual_check',
			contentHash: 'pending-live-check',
			summary: 'Official GS criteria (150-word limit per online form question) and supporting evidence guidance.'
		}
	],
	ruleVerifications: [
		{
			id: 'rv-s500-funds',
			rule: '12-Month Living Cost (AUD 29,710) & Travel Proof (AUD 2,000)',
			detail:
				'Verified on Home Affairs Student 500 page: AUD 29,710 living + AUD 2,000 travel outside Australia (or parent/partner annual income AUD 87,856 / AUD 102,500 with family).',
			status: 'official',
			sourceUrl: STUDENT_500_URLS.financial
		},
		{
			id: 'rv-s500-fee',
			rule: 'Subclass 500 Visa Charge (From AUD 2,500; ASEAN Concession Applies)',
			detail:
				'Verified on Home Affairs Student 500 page: base charge starts from AUD 2,500, with lower cost concessions for eligible ASEAN, Pacific Island, Timor-Leste, and ELICOS/Non-Award applicants. Extra Onshore Application Charge applies onshore from 28 Nov 2026.',
			status: 'official',
			sourceUrl: STUDENT_500_URLS.overview
		},
		{
			id: 'rv-s500-gs',
			rule: 'Genuine Student (GS) 150-Word Online Form Limit',
			detail:
				'Verified on Home Affairs GS page: answer directly in the online form (150 words max per response) and attach supporting evidence.',
			status: 'official',
			sourceUrl: STUDENT_500_URLS.gsRequirement
		}
	],
	primarySourceUrl: STUDENT_500_URLS.overview,
	primarySourceLabel: 'Home Affairs 500',
	defaultKeyEventDateIso: '2027-04-01',
	keyEventLabel: 'Target CoE Issue Date',
	postGrantReminders: [
		{
			title: 'Verify work-hour cap & visa conditions (e.g., Condition 8105)',
			detail: 'Check your VEVO grant notice before starting any part-time work in Australia.'
		},
		{
			title: 'Keep OSHC active for your entire stay',
			detail: 'Maintaining continuous OSHC is a mandatory Student Visa condition.'
		}
	]
};
