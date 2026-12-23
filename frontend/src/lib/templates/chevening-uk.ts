import type { JourneyTemplate } from './types';

const CHEVENING_URLS = {
	apply: 'https://www.chevening.org/apply/',
	timeline: 'https://www.chevening.org/apply/application-timeline/',
	eligibility: 'https://www.chevening.org/scholarships/who-can-apply/eligibility/'
} as const;

export const CHEVENING_UK_TEMPLATE: JourneyTemplate = {
	id: 'chevening-uk',
	name: 'Chevening Scholarship (UK · Global)',
	shortName: 'Chevening UK',
	category: 'scholarship',
	originLabel: 'Global / Indonesia',
	destinationLabel: 'United Kingdom',
	cycleLabel: '2027–28 Academic Year',
	summary:
		'UK Government flagship 1-year Master’s scholarship: 2-year post-graduation work-experience audit (2,800 hrs), 4 leadership essays, 3 UK course choices, interview, and 8 July 2027 unconditional offer deadline.',
	disclaimer:
		'Unofficial application tracker. Not affiliated with the UK FCDO or Chevening Secretariat. Always verify country deadlines and eligibility on chevening.org.',
	lifecycleMode: 'staged_intake',
	clock: {
		agencyTzLabel: 'UTC',
		localTzLabel: 'WIB',
		localIanaTz: 'Asia/Jakarta',
		tzNote: '11:00 UTC = 18:00 WIB (UTC+7)',
		cutoffTimeLocal: '18:00 WIB',
		cutoffTimeAgency: '11:00 UTC',
		sprintDays: 30,
		targetWindowStartDay: 24,
		targetWindowEndDay: 27,
		blockerAlertDay: 21,
		defaultTriggerDateIso: '2027-09-15',
		defaultSimulatedTodayIso: '2026-12-21'
	},
	defaultPhaseId: 'pre_application',
	phases: [
		{
			id: 'pre_application',
			label: 'Pre-Application Prep',
			heading: 'Pre-Application Strategy & Essay Prep',
			shortBadge: 'PREP',
			description: 'Verify 2,800+ post-degree work hours, research 3 UK courses, and draft leadership/networking essays.'
		},
		{
			id: 'submission_sprint',
			label: '30-Day Submission Sprint',
			heading: 'Chevening Portal Submission Sprint',
			shortBadge: 'SUBMIT',
			description: 'Finalize 4 essays, confirm 2 referees, and submit ahead of the 11:00 UTC cutoff.',
			isSprintPhase: true
		},
		{
			id: 'interview_offer',
			label: 'Shortlisted · Interview & Unconditional Offer',
			heading: 'Interview & UK Unconditional Offer',
			shortBadge: 'INTERVIEW',
			description: 'Upload documents 7 working days before interview, attend embassy interview, and secure an unconditional UK offer by 8 July 2027.'
		},
		{
			id: 'next_cycle',
			label: 'Try Next Year Cycle',
			heading: 'Next Chevening Cycle Prep',
			shortBadge: 'NEXT YR',
			description: 'Strengthen leadership portfolio and reapply in the next annual window.'
		},
		{
			id: 'scholar',
			label: 'Selected Scholar · Visa & Departure',
			heading: 'Chevening Scholar Pre-Departure',
			shortBadge: 'SCHOLAR',
			description: 'CAS confirmation, UK Student Visa, TB test, and travel onboarding.',
			isCompletedPhase: true
		}
	],
	milestones: [
		{
			id: 'chev-shortlist',
			label: '2027–28 Shortlist Announced',
			dateIso: '2027-02-15',
			timeNote: 'Mid-February 2027 (Official)'
		},
		{
			id: 'chev-interview',
			label: 'Embassy Interviews Window',
			dateIso: '2027-03-01',
			timeNote: 'March–April 2027 (Upload docs 7 working days prior)'
		},
		{
			id: 'chev-results',
			label: 'Interview Results Announced',
			dateIso: '2027-06-15',
			timeNote: 'Mid-June 2027 onwards (Official)'
		},
		{
			id: 'chev-offer',
			label: 'Unconditional UK Offer Deadline',
			dateIso: '2027-07-08',
			timeNote: '17:00 BST (Official)'
		}
	],
	outcomeBanner: {
		titleByPhase: {
			pre_application: 'Ready to enter your final 30-day Chevening submission sprint?',
			submission_sprint: 'Submitted before 11:00 UTC? Update when shortlisted for interview',
			interview_offer: 'Update your Chevening interview & final award outcome',
			next_cycle: 'Ready to start preparing for the next Chevening cycle?'
		},
		subtitle:
			'Chevening enforces a strict 11:00 UTC (18:00 WIB) portal cutoff. Aim to submit 3–5 days early.'
	},
	outcomeActions: [
		{
			id: 'start-sprint',
			label: 'Start 30-day submission sprint',
			fromPhases: ['pre_application'],
			targetPhase: 'submission_sprint',
			variant: 'primary',
			requiresTriggerDate: true,
			triggerDatePrompt: 'Sprint start date (30 days before your country deadline)',
			confirmLabel: 'Activate Submission Sprint'
		},
		{
			id: 'shortlisted',
			label: 'Shortlisted for interview',
			fromPhases: ['pre_application', 'submission_sprint'],
			targetPhase: 'interview_offer',
			variant: 'secondary'
		},
		{
			id: 'selected-scholar',
			label: 'Selected as Chevening Scholar',
			fromPhases: ['interview_offer'],
			targetPhase: 'scholar',
			variant: 'primary'
		},
		{
			id: 'try-next',
			label: 'Reapply next cycle',
			fromPhases: ['pre_application', 'interview_offer'],
			targetPhase: 'next_cycle',
			variant: 'muted'
		},
		{
			id: 'restart-chevening',
			label: 'Start next cycle preparation',
			fromPhases: ['next_cycle'],
			targetPhase: 'pre_application',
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
			summary: 'Eligibility audit (2,800+ post-degree hours, 2+ yrs since graduation), 3 UK Master’s courses, referees'
		},
		{
			id: 'gate_2',
			label: 'Gate 2 · Day 11–20',
			dayRange: 'Day 11–20',
			dayStart: 11,
			dayEnd: 20,
			summary: 'Draft & peer-review all 4 essays (Leadership, Networking, Studying in UK, Career Plan)'
		},
		{
			id: 'gate_3',
			label: 'Gate 3 · Day 21–24',
			dayRange: 'Day 21–24',
			dayStart: 21,
			dayEnd: 24,
			summary: 'Document audit, English transcripts, Zero-PII ID check, and UK university application tracking'
		},
		{
			id: 'gate_4',
			label: 'Gate 4 · Day 25–27',
			dayRange: 'Day 25–27',
			dayStart: 25,
			dayEnd: 27,
			summary: 'Portal submission 3–5 days before 11:00 UTC (18:00 WIB) cutoff'
		}
	],
	initialChecklist: [
		{
			id: 'chev-hours',
			title: 'Post-Degree Work Experience Audit (>= 2 Years / 2,800 Hours)',
			gate: 'gate_1',
			status: 'not_started',
			translationStatus: 'not_needed',
			translationSummary: 'Entered directly in English on Chevening portal.',
			owner: 'Applicant',
			sourceUrl: CHEVENING_URLS.eligibility,
			sourceLabel: 'Chevening Eligibility',
			verification: 'official',
			notes: 'Must be acquired AFTER finishing your undergraduate degree, and you must have finished undergraduate studies at least 2 years before the application deadline.'
		},
		{
			id: 'chev-courses',
			title: '3 Eligible UK Full-Time Master’s Course Choices',
			gate: 'gate_1',
			status: 'not_started',
			translationStatus: 'not_needed',
			translationSummary: 'Verify courses start Autumn and are 1-year taught Master’s in the UK.',
			owner: 'Applicant',
			sourceUrl: CHEVENING_URLS.apply,
			sourceLabel: 'Chevening Apply',
			verification: 'official',
			notes: 'Apply directly to all 3 UK universities separately to secure at least one unconditional offer by 8 July 2027 (17:00 BST).'
		},
		{
			id: 'chev-essays',
			title: '4 Chevening Essays (Leadership, Networking, UK Study, Career Plan)',
			gate: 'gate_2',
			status: 'not_started',
			translationStatus: 'not_needed',
			translationSummary: 'Written in English; check current word limits on portal.',
			owner: 'Applicant',
			sourceUrl: CHEVENING_URLS.apply,
			sourceLabel: 'Chevening Apply',
			verification: 'official',
			notes: 'Use STAR examples with measurable outcomes and connect your 3 courses to a clear career trajectory.'
		},
		{
			id: 'chev-referees',
			title: '2 Referees Confirmed (Upload >= 7 Working Days Before Interview)',
			gate: 'gate_2',
			status: 'not_started',
			translationStatus: 'not_needed',
			translationSummary: 'Reference letters must be in English and uploaded at least 7 working days before your interview.',
			owner: 'Applicant',
			sourceUrl: CHEVENING_URLS.timeline,
			sourceLabel: 'Chevening Timeline',
			verification: 'official',
			notes: 'Share your CV and essay themes with referees early.'
		},
		{
			id: 'chev-transcripts',
			title: 'Undergraduate Degree Certificate & Transcripts',
			localTerm: 'Ijazah & Transkrip (English)',
			gate: 'gate_3',
			status: 'not_started',
			translationStatus: 'conditional',
			translationSummary: 'English translation required if original degree/transcript is not in English.',
			owner: 'Applicant',
			sourceUrl: CHEVENING_URLS.eligibility,
			sourceLabel: 'Chevening Eligibility',
			verification: 'official',
			notes: 'You must have your degree certificate ready by the time of your interview (upload >= 7 working days prior).'
		},
		{
			id: 'chev-ielts',
			title: 'English Test for UK University Unconditional Offer (IELTS / PTE)',
			gate: 'gate_3',
			status: 'not_started',
			translationStatus: 'not_needed',
			translationSummary: 'Check each UK university’s specific IELTS/TOEFL band requirements.',
			owner: 'Applicant',
			sourceUrl: CHEVENING_URLS.timeline,
			sourceLabel: 'Chevening Timeline',
			verification: 'official',
			notes: 'UK universities require an approved English score to issue an Unconditional Offer before 8 July 2027.'
		},
		{
			id: 'chev-submit',
			title: 'Final Chevening Portal Submission (Before 11:00 UTC)',
			gate: 'gate_4',
			status: 'not_started',
			translationStatus: 'not_needed',
			translationSummary: 'Submit 3–5 days early to avoid portal outages.',
			owner: 'Applicant',
			sourceUrl: CHEVENING_URLS.apply,
			sourceLabel: 'Chevening Apply',
			verification: 'official',
			notes: 'Double-check 11:00 UTC (18:00 WIB) vs your country page deadline.'
		}
	],
	translationGuide: {
		title: 'Chevening & UK University Document Standards',
		sourceUrl: CHEVENING_URLS.apply,
		showTranslationFilters: false,
		rules: [
			'All Chevening essays and reference letters must be submitted in English.',
			'Shortlisted candidates must upload photo ID, undergraduate certificate/diploma, and reference letters at least 7 working days before their interview.',
			'Academic transcripts and degree certificates not issued in English must include an official/sworn English translation for UK university applications.'
		]
	},
	money: {
		targetCurrency: 'GBP',
		homeCurrency: 'IDR',
		defaultFxHomePerTarget: 20500,
		defaultBalanceTarget: 0,
		defaultDailySavingsTarget: 8,
		sampleBalanceTarget: 350,
		sampleDailySavingsTarget: 8,
		mandatoryMinTarget: 650,
		bufferTarget: 1000,
		defaultTargetDateIso: '2027-07-01',
		complianceNote:
			'Chevening covers tuition, monthly stipend, flights, and UK visa fee for selected scholars. Track upfront costs (IELTS, UK university application fees, TB test, and arrival cushion before first stipend).',
		referenceCosts: [
			{ label: 'IELTS / English test for UK university offers', amountTarget: 210, required: true },
			{ label: 'UK university application fees (where charged)', amountTarget: 180, required: true },
			{ label: 'Document translations, TB test & passport renewal', amountTarget: 160, required: true },
			{ label: 'First-week UK arrival cash cushion before stipend', amountTarget: 100, required: true },
			{ label: 'Extra safety buffer', amountTarget: 350, required: false }
		]
	},
	idCheck: {
		subtitle:
			'Verify exact spelling across Passport, University Applications, Chevening Portal, and Transcripts.',
		documents: [
			{ id: 'passport', label: 'Passport' },
			{ id: 'chevening', label: 'Chevening Portal' },
			{ id: 'uniApp', label: 'UK Uni Apps' },
			{ id: 'transcript', label: 'Transcript' }
		],
		fields: [
			{ key: 'fullName', label: 'Full Name (exact spelling)', placeholder: 'e.g. BUDI SANTOSO' },
			{ key: 'dob', label: 'Date of Birth (YYYY-MM-DD)', placeholder: 'e.g. 2001-05-14' },
			{ key: 'passportNumber', label: 'Passport Number', placeholder: 'e.g. C1234567' }
		]
	},
	officialSources: [
		{
			id: 'chev-apply',
			title: 'Chevening Country Awards & Portal',
			url: CHEVENING_URLS.apply,
			lastCheckedLabel: 'Not checked live yet',
			status: 'manual_check',
			contentHash: 'pending-live-check',
			summary: 'Country-specific application status, award pages, and portal entry.'
		},
		{
			id: 'chev-timeline',
			title: 'Chevening Application Timeline',
			url: CHEVENING_URLS.timeline,
			lastCheckedLabel: 'Not checked live yet',
			status: 'manual_check',
			contentHash: 'pending-live-check',
			summary:
				'2027–28 official timeline: 11:00 UTC cutoff, Mid-Feb 2027 shortlist, Mar–Apr interviews (7 working days doc upload), 8 July 2027 17:00 BST unconditional offer deadline.'
		},
		{
			id: 'chev-elig',
			title: 'Chevening Eligibility Criteria',
			url: CHEVENING_URLS.eligibility,
			lastCheckedLabel: 'Not checked live yet',
			status: 'manual_check',
			contentHash: 'pending-live-check',
			summary:
				'2,800 hrs post-degree work experience, finished undergrad >= 2 years before deadline, non-UK residency at application, 2-year return commitment.'
		}
	],
	ruleVerifications: [
		{
			id: 'rv-chev-timeline',
			rule: '2027–28 Official Timeline & 11:00 UTC Cutoff',
			detail:
				'Verified on chevening.org/apply/application-timeline/: 11:00 UTC application cutoff, Mid-Feb 2027 shortlist, Mar–Apr 2027 interviews (upload docs >= 7 working days before interview), and 8 July 2027 17:00 BST unconditional offer deadline.',
			status: 'official',
			sourceUrl: CHEVENING_URLS.timeline
		},
		{
			id: 'rv-chev-work',
			rule: '2,800 Hours Post-Degree Work Experience & Residency Rules',
			detail:
				'Verified on chevening.org eligibility page: 2 years (2,800 hrs) acquired AFTER completing undergraduate degree, finished undergrad >= 2 years before deadline, not resident in UK at time of application, and 2-year home return.',
			status: 'official',
			sourceUrl: CHEVENING_URLS.eligibility
		}
	],
	primarySourceUrl: CHEVENING_URLS.apply,
	primarySourceLabel: 'Chevening Apply',
	defaultKeyEventDateIso: '2027-07-08',
	keyEventLabel: 'Unconditional Offer Deadline',
	postGrantReminders: [
		{
			title: 'Confirm CAS & book UK TB test if required',
			detail: 'Only apply for the UK Student Visa once your university issues your official CAS.'
		},
		{
			title: 'Respect the 2-year home-country return commitment',
			detail: 'Chevening requires scholars to return to their home country for at least 2 years after graduation.'
		}
	]
};
