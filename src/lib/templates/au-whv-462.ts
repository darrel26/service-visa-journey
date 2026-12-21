import type { JourneyTemplate } from './types';

const OFFICIAL_URLS = {
	latestNews: 'https://immi.homeaffairs.gov.au/what-we-do/whm-program/latest-news',
	indonesiaRules: 'https://immi.homeaffairs.gov.au/what-we-do/whm-program/indonesian-passport-holders',
	first462:
		'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/work-holiday-462/first-work-holiday-462',
	functionalEnglish:
		'https://immi.homeaffairs.gov.au/help-support/meeting-our-requirements/english-language/functional-english'
} as const;

export const AU_WHV_462_TEMPLATE: JourneyTemplate = {
	id: 'au-whv-462-id',
	name: 'Australia Work & Holiday Visa (Subclass 462 · Indonesia)',
	shortName: 'AU WHV 462',
	category: 'visa',
	originLabel: 'Indonesia',
	destinationLabel: 'Australia',
	cycleLabel: 'Indonesia · 2026–27 Cycle',
	summary:
		'Ballot registration, 28-calendar-day post-selection lodgement sprint, SKCK & sworn translations, AUD/IDR runway, and AEST→WIB cutoffs.',
	disclaimer:
		'Not affiliated with the Australian Government or a Registered Migration Agent. Always verify rules directly on immi.homeaffairs.gov.au.',
	lifecycleMode: 'ballot_sprint',
	clock: {
		agencyTzLabel: 'AEST',
		localTzLabel: 'WIB',
		localIanaTz: 'Asia/Jakarta',
		tzNote: 'AEST = WIB + 3h',
		cutoffTimeLocal: '21:00 WIB',
		cutoffTimeAgency: '00:00 AEST',
		sprintDays: 28,
		targetWindowStartDay: 25,
		targetWindowEndDay: 27,
		blockerAlertDay: 21,
		defaultTriggerDateIso: '2027-01-04',
		defaultSimulatedTodayIso: '2026-12-21',
		unlockTriggerDatesByPhase: {
			pre_selection: '2027-01-04',
			wait_draw_2: '2027-02-24'
		}
	},
	defaultPhaseId: 'pre_selection',
	phases: [
		{
			id: 'pre_selection',
			label: 'Pre-Selection Readiness',
			heading: 'Pre-Selection Readiness',
			shortBadge: 'PRE',
			description: 'Default state before Selection 1 draw.'
		},
		{
			id: 'sprint_28',
			label: '28-Day Lodgement Sprint',
			heading: '28-Day Lodgement Sprint',
			shortBadge: 'SPRINT',
			description: 'Active countdown from Notification of Selection date.',
			isSprintPhase: true
		},
		{
			id: 'wait_draw_2',
			label: 'Waiting for Selection 2 (24 Feb)',
			heading: 'Waiting for Selection 2',
			shortBadge: 'DRAW 2',
			description: 'Rolled forward after Selection 1.'
		},
		{
			id: 'try_next_year',
			label: 'Try Next Year (2027–28)',
			heading: '2027–28 Next-Cycle Prep',
			shortBadge: 'NEXT YR',
			description: 'Preserves progress and savings for the next cycle.'
		},
		{
			id: 'post_grant',
			label: 'Post-Grant Departure',
			heading: 'Post-Grant Departure Checklist',
			shortBadge: 'GRANT',
			description: 'Entry-within-12-months and arrival reminders.',
			isCompletedPhase: true
		}
	],
	milestones: [
		{
			id: 'reg-open',
			label: 'Ballot Registration Opens',
			dateIso: '2026-12-01',
			timeNote: '00:00 AEST'
		},
		{
			id: 'reg-close',
			label: 'Ballot Registration Closes',
			dateIso: '2026-12-21',
			timeNote: '21:00 WIB (00:00 AEST)'
		},
		{
			id: 'sel-1',
			label: 'Selection 1 Draw',
			dateIso: '2027-01-04',
			timeNote: 'AEST +3h'
		},
		{
			id: 'sel-2',
			label: 'Selection 2 Draw',
			dateIso: '2027-02-24',
			timeNote: 'AEST +3h'
		},
		{
			id: 'ballot-close',
			label: 'Ballot Program Year Close',
			dateIso: '2027-04-30',
			timeNote: 'No selections after 30 Apr 2027'
		}
	],
	outcomeBanner: {
		titleByPhase: {
			pre_selection: 'Selection 1 Draw (04 Jan 2027) is open — update your outcome',
			wait_draw_2: 'Selection 2 Draw (24 Feb 2027) is open — update your outcome',
			sprint_28: 'Lodged and granted? Advance to Post-Grant Departure',
			try_next_year: 'Ready to start preparing for the next ballot cycle?'
		},
		subtitle:
			'Check your ImmiAccount email for a Notification of Selection or visa grant notice. You can undo or change this anytime in Settings.'
	},
	outcomeActions: [
		{
			id: 'selected',
			label: "Yes, I'm selected",
			fromPhases: ['pre_selection', 'wait_draw_2'],
			targetPhase: 'sprint_28',
			variant: 'primary',
			requiresTriggerDate: true,
			triggerDatePrompt: 'Notification of Selection date (starts your 28-day clock)',
			confirmLabel: 'Activate 28-Day Sprint'
		},
		{
			id: 'wait-draw-2',
			label: "Sadly, let's wait for the second draw",
			fromPhases: ['pre_selection'],
			targetPhase: 'wait_draw_2',
			variant: 'secondary'
		},
		{
			id: 'try-next-year',
			label: 'Sadly, we should try next year',
			fromPhases: ['pre_selection', 'wait_draw_2'],
			targetPhase: 'try_next_year',
			variant: 'muted'
		},
		{
			id: 'mark-granted',
			label: 'Visa granted — move to Post-Grant Departure',
			fromPhases: ['sprint_28'],
			targetPhase: 'post_grant',
			variant: 'primary'
		},
		{
			id: 'restart-next-cycle',
			label: 'Start new ballot cycle preparation',
			fromPhases: ['try_next_year'],
			targetPhase: 'pre_selection',
			variant: 'primary'
		}
	],
	gates: [
		{
			id: 'gate_1',
			label: 'Gate 1 · Day 0–7',
			dayRange: 'Day 0–7',
			dayStart: 0,
			dayEnd: 7,
			summary:
				'Long-lead bottlenecks: SKCK, sworn Indonesian-to-English translations, Functional English result'
		},
		{
			id: 'gate_2',
			label: 'Gate 2 · Day 8–14',
			dayRange: 'Day 8–14',
			dayStart: 8,
			dayEnd: 14,
			summary: 'Application assembly: ImmiAccount 462 form, Zero-PII identity match, colour scans'
		},
		{
			id: 'gate_3',
			label: 'Gate 3 · Day 15–21',
			dayRange: 'Day 15–21',
			dayStart: 15,
			dayEnd: 21,
			summary:
				'Financial & final audit: steady bank statement & English bank reference letter on Day 21'
		},
		{
			id: 'gate_4',
			label: 'Gate 4 · Day 25–27',
			dayRange: 'Day 25–27',
			dayStart: 25,
			dayEnd: 27,
			summary: 'Target lodgement & AUD 840 payment via ImmiAccount (never wait until Day 28)'
		}
	],
	initialChecklist: [
		{
			id: 'doc-ktp',
			title: 'KTP (Both Sides)',
			localTerm: 'Kartu Tanda Penduduk',
			gate: 'gate_1',
			status: 'not_started',
			translationStatus: 'required',
			translationSummary:
				'Indonesian only — sworn English translation + colour scan of both sides required.',
			owner: 'Applicant',
			sourceUrl: OFFICIAL_URLS.first462,
			sourceLabel: 'Home Affairs 462',
			verification: 'official',
			notes: 'Name, DOB, and NIK must match passport and ballot registration identically.'
		},
		{
			id: 'doc-skck',
			title: 'Police Certificate (SKCK — keperluan luar negeri)',
			localTerm: 'SKCK Mabes Polri / Polda',
			gate: 'gate_1',
			status: 'not_started',
			translationStatus: 'conditional',
			translationSummary:
				'Overseas SKCK is typically bilingual Indonesian/English; translate if Indonesian only. Submit original colour scan without certifying the police certificate itself.',
			owner: 'Applicant',
			sourceUrl: OFFICIAL_URLS.first462,
			sourceLabel: 'Home Affairs 462',
			verification: 'official',
			notes:
				'Order immediately on Day 0. Include foreign police checks if you lived 12+ months in another country.'
		},
		{
			id: 'doc-english',
			title: 'Functional English Test Result',
			gate: 'gate_1',
			status: 'not_started',
			translationStatus: 'not_needed',
			translationSummary: 'Issued in English.',
			owner: 'Applicant',
			sourceUrl: OFFICIAL_URLS.functionalEnglish,
			sourceLabel: 'Functional English',
			verification: 'official',
			notes:
				'Tests on/after 7 Aug 2025: IELTS avg 4.5, PTE Academic 24, or TOEFL iBT 26 ("Taking TOEFL for Australia"). Test centre only within 12 months; no online/at-home tests.'
		},
		{
			id: 'doc-birth',
			title: 'Birth Certificate',
			localTerm: 'Akta Kelahiran',
			gate: 'gate_1',
			status: 'not_started',
			translationStatus: 'required',
			translationSummary: 'Translation required unless issued in official bilingual format.',
			owner: 'Applicant',
			sourceUrl: OFFICIAL_URLS.first462,
			sourceLabel: 'Home Affairs 462',
			verification: 'official',
			notes: 'Combine original colour scan and English translation into a single multi-page PDF.'
		},
		{
			id: 'doc-diploma',
			title: 'Diploma & Academic Transcript',
			localTerm: 'Ijazah & Transkrip Nilai',
			gate: 'gate_1',
			status: 'not_started',
			translationStatus: 'conditional',
			translationSummary:
				'Translation required if Indonesian only; not needed if university issued official English or bilingual versions.',
			owner: 'Applicant',
			sourceUrl: OFFICIAL_URLS.first462,
			sourceLabel: 'Home Affairs 462',
			verification: 'official',
			notes: 'Verify both diploma and full academic transcript are legible colour scans.'
		},
		{
			id: 'doc-passport',
			title: 'Indonesian Passport (Photo Page & Visa Stamps)',
			gate: 'gate_2',
			status: 'not_started',
			translationStatus: 'not_needed',
			translationSummary: 'Already bilingual Indonesian/English.',
			owner: 'Applicant',
			sourceUrl: OFFICIAL_URLS.first462,
			sourceLabel: 'Home Affairs 462',
			verification: 'official',
			notes: 'Verify validity and exact spelling against KTP and ballot registration in the Zero-PII ID Check.'
		},
		{
			id: 'doc-photo',
			title: 'Recent Passport-Style Photo',
			gate: 'gate_2',
			status: 'not_started',
			translationStatus: 'not_needed',
			translationSummary: 'No translation required.',
			owner: 'Applicant',
			sourceUrl: OFFICIAL_URLS.first462,
			sourceLabel: 'Home Affairs 462',
			verification: 'official',
			notes: 'Clear head-and-shoulders digital photo meeting Home Affairs specifications.'
		},
		{
			id: 'doc-civil-family',
			title: 'Supporting Civil / Family-Fund Documents (If Applicable)',
			localTerm: 'Kartu Keluarga / Bukti Sumber Dana',
			gate: 'gate_2',
			status: 'not_started',
			translationStatus: 'required',
			translationSummary:
				'Translation required for any Indonesian-only supporting civil or family-fund document.',
			owner: 'Applicant',
			sourceUrl: OFFICIAL_URLS.first462,
			sourceLabel: 'Home Affairs 462',
			verification: 'official',
			notes: 'Retain documentary proof of source of funds if any portion comes from family support.'
		},
		{
			id: 'doc-bank',
			title: 'Bank Statement & Bank Reference Letter',
			localTerm: 'Rekening Koran & Surat Referensi Bank',
			gate: 'gate_3',
			status: 'not_started',
			translationStatus: 'conditional',
			translationSummary:
				'Request an English bank reference letter and statement directly from your bank to avoid translation fees; translate if Indonesian only.',
			owner: 'Applicant',
			sourceUrl: OFFICIAL_URLS.first462,
			sourceLabel: 'Home Affairs 462',
			verification: 'official',
			notes: 'Obtain final steady-balance statement on Day 21 showing AUD 5,000+ initial stay funds in your own name.'
		},
		{
			id: 'doc-immi',
			title: 'ImmiAccount Setup & AUD-Enabled Payment Card',
			gate: 'gate_4',
			status: 'not_started',
			translationStatus: 'not_needed',
			translationSummary: 'No translation required.',
			owner: 'Applicant',
			sourceUrl: OFFICIAL_URLS.latestNews,
			sourceLabel: 'WHM Latest News',
			verification: 'official',
			notes: 'MFA enabled, verified email, and card confirmed for AUD 25 ballot + AUD 840 visa fee.'
		},
		{
			id: 'doc-health',
			title: 'Health Exam (Panel Clinic)',
			gate: 'gate_4',
			status: 'not_started',
			translationStatus: 'not_needed',
			translationSummary: 'Submitted directly in English via eMedical when requested after lodging.',
			owner: 'Applicant',
			sourceUrl: OFFICIAL_URLS.first462,
			sourceLabel: 'Home Affairs 462',
			verification: 'official',
			notes: 'Wait for HAP ID / health request letter after submitting the 462 application.'
		}
	],
	translationGuide: {
		title: 'Home Affairs Translation Compliance Guide',
		sourceUrl: OFFICIAL_URLS.first462,
		showTranslationFilters: true,
		rules: [
			'Upload colour scans of BOTH the original Indonesian document AND its English translation (combine multi-page files into one PDF).',
			'Translated in Australia: translator must be NAATI-accredited.',
			'Translated in Indonesia (outside Australia): does not strictly require NAATI (typically a Sworn Translator / Penerjemah Tersumpah), provided every translation includes in English: translator full name, address, telephone number, and qualifications/experience in the language.'
		]
	},
	money: {
		targetCurrency: 'AUD',
		homeCurrency: 'IDR',
		defaultFxHomePerTarget: 12540,
		defaultBalanceTarget: 0,
		defaultDailySavingsTarget: 24,
		sampleBalanceTarget: 4086.67,
		sampleDailySavingsTarget: 24,
		mandatoryMinTarget: 5840,
		bufferTarget: 6500,
		defaultTargetDateIso: '2027-01-25',
		complianceNote:
			'Funds must be genuinely available in your own name (steady balance preferred; avoid unexplained last-minute lump-sum deposits). Do not rely on borrowed funds.',
		referenceCosts: [
			{ label: 'Initial stay funds (bank statement in own name)', amountTarget: 5000, required: true },
			{ label: 'First Subclass 462 visa application fee (official)', amountTarget: 840, required: true },
			{ label: 'Ballot registration fee (non-refundable)', amountTarget: 25, required: false },
			{ label: 'Functional English test (IELTS / PTE / TOEFL)', amountTarget: 287, required: false },
			{
				label: 'SKCK, sworn translations, medical exam & return fare buffer',
				amountTarget: 348,
				required: false
			}
		]
	},
	idCheck: {
		subtitle:
			'Compare name, DOB, and ID numbers across your four records before submitting ImmiAccount.',
		documents: [
			{ id: 'passport', label: 'Passport' },
			{ id: 'ktp', label: 'KTP' },
			{ id: 'ballotReg', label: 'Ballot Reg.' },
			{ id: 'visaApp', label: 'Visa App.' }
		],
		fields: [
			{ key: 'fullName', label: 'Full Name (exact spelling & order)', placeholder: 'e.g. BUDI SANTOSO' },
			{ key: 'dob', label: 'Date of Birth (YYYY-MM-DD)', placeholder: 'e.g. 2001-05-14' },
			{ key: 'placeOfBirth', label: 'Place of Birth', placeholder: 'e.g. TANGERANG' },
			{ key: 'passportNumber', label: 'Passport Number', placeholder: 'e.g. C1234567' },
			{ key: 'ktpNik', label: 'KTP / NIK Number', placeholder: '16-digit NIK' }
		]
	},
	officialSources: [
		{
			id: 'whm-news',
			title: 'WHM Program Latest News',
			url: OFFICIAL_URLS.latestNews,
			lastCheckedLabel: 'Not checked live yet',
			status: 'manual_check',
			contentHash: 'pending-live-check',
			summary:
				'2026–27 Indonesia ballot dates: Reg 1–21 Dec 2026; Selection 1: 4 Jan 2027; Selection 2: 24 Feb 2027; Close: 30 Apr 2027. Avg processing ~3 months.'
		},
		{
			id: 'whm-indonesia',
			title: 'Indonesia Subclass 462 Ballot Rules',
			url: OFFICIAL_URLS.indonesiaRules,
			lastCheckedLabel: 'Not checked live yet',
			status: 'manual_check',
			contentHash: 'pending-live-check',
			summary:
				'Confirmed from 1 Dec 2026: ballot required, Letter of Support (SDUWHV) no longer required, 28 days to lodge upon selection, must be outside Australia at lodgement & decision.'
		},
		{
			id: 'first-462',
			title: 'First Work and Holiday (Subclass 462)',
			url: OFFICIAL_URLS.first462,
			lastCheckedLabel: 'Not checked live yet',
			status: 'manual_check',
			contentHash: 'pending-live-check',
			summary:
				'AUD 840 visa fee, AUD 5,000 initial stay funds + return fare, character/SKCK, colour scan & translation standards.'
		},
		{
			id: 'functional-english',
			title: 'Functional English Requirements',
			url: OFFICIAL_URLS.functionalEnglish,
			lastCheckedLabel: 'Not checked live yet',
			status: 'manual_check',
			contentHash: 'pending-live-check',
			summary:
				'Post-7 Aug 2025 scores: IELTS avg 4.5, PTE Academic 24, TOEFL iBT 26 ("Taking TOEFL for Australia"), CELPIP 5, MET 38. Online tests not accepted.'
		}
	],
	ruleVerifications: [
		{
			id: 'rv-ballot-dates',
			rule: '2026–27 Indonesia Ballot Registration & First Two Selection Dates',
			detail:
				'Verified on Home Affairs WHM Latest News: Registration 1–21 Dec 2026; Selection 1 on 4 Jan 2027; Selection 2 on 24 Feb 2027; Ballot closes 30 Apr 2027 (no selections after 30 Apr).',
			status: 'official',
			sourceUrl: OFFICIAL_URLS.latestNews
		},
		{
			id: 'rv-sduwhv',
			rule: 'Letter of Support (SDUWHV) No Longer Required',
			detail:
				'Verified on Home Affairs Indonesia Rules page (effective 1 Dec 2026): Indonesian passport holders no longer need a Letter of Support to register in the ballot or apply for a first Subclass 462 visa.',
			status: 'official',
			sourceUrl: OFFICIAL_URLS.indonesiaRules
		},
		{
			id: 'rv-pte-toefl',
			rule: 'Functional English Scores (Tests On/After 7 Aug 2025)',
			detail:
				'Verified on Home Affairs Table 2: IELTS Academic/General avg 4.5, PTE Academic overall 24, TOEFL iBT total 26 (must select "Taking TOEFL for Australia"), CELPIP General 5, MET 38, LANGUAGECERT Academic 38, OET 1020. No online/at-home tests.',
			status: 'official',
			sourceUrl: OFFICIAL_URLS.functionalEnglish
		},
		{
			id: 'rv-osr',
			rule: 'IELTS One Skill Retake (OSR) for Subclass 462',
			detail:
				'Home Affairs accepts IELTS OSR for eligible visas; confirm Subclass 462 eligibility on the First 462 visa page before relying on a single-skill retake.',
			status: 'unverified',
			sourceUrl: OFFICIAL_URLS.functionalEnglish
		},
		{
			id: 'rv-late-draw',
			rule: 'Potential Additional Draw Before 30 Apr 2027',
			detail:
				'Only two selection dates (4 Jan and 24 Feb) are scheduled; Home Affairs states there will be no selections after 30 April 2027.',
			status: 'assumed',
			sourceUrl: OFFICIAL_URLS.latestNews
		}
	],
	primarySourceUrl: OFFICIAL_URLS.first462,
	primarySourceLabel: 'Home Affairs 462',
	defaultKeyEventDateIso: '2027-01-04',
	keyEventLabel: 'Functional English Test',
	postGrantReminders: [
		{
			title: 'Enter Australia within 12 months of grant',
			detail: 'Your 12-month stay begins on your first arrival date in Australia. You must be outside Australia when your first 462 visa is granted.'
		},
		{
			title: 'Do not book non-refundable flights or resign before grant',
			detail: 'Home Affairs expects ~3 months average processing (not guaranteed). Note Condition 8547 (max 6 months work per employer unless exempt).'
		}
	]
};
