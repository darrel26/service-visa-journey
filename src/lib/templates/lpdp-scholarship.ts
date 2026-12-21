import type { JourneyTemplate } from './types';

const LPDP_URLS = {
	portal: 'https://lpdp.kemenkeu.go.id/',
	kebijakan: 'https://lpdp.kemenkeu.go.id/beasiswa/kebijakan-umum/',
	pendaftaran: 'https://beasiswalpdp-terintegrasi.kemenkeu.go.id/',
	faq: 'https://bantuan.lpdp.kemenkeu.go.id/'
} as const;

export const LPDP_SCHOLARSHIP_TEMPLATE: JourneyTemplate = {
	id: 'lpdp-scholarship-id',
	name: 'LPDP Overseas Scholarship (Indonesia)',
	shortName: 'LPDP Overseas',
	category: 'scholarship',
	originLabel: 'Indonesia',
	destinationLabel: 'Global (Master / PhD)',
	cycleLabel: '2027 Intake · STEM / SHARE',
	summary:
		'Multi-stage Indonesian government scholarship prep (STEM Industri Strategis & SHARE tracks): English test, LoA Unconditional strategy, essays, SBS, and substantive interview.',
	disclaimer:
		'Unofficial study tracker. Not affiliated with LPDP or Kementerian Keuangan RI. Always verify dates, GPA, and IELTS/TOEFL cutoffs in the official LPDP Buku Panduan.',
	lifecycleMode: 'staged_intake',
	clock: {
		agencyTzLabel: 'WIB',
		localTzLabel: 'WIB',
		localIanaTz: 'Asia/Jakarta',
		tzNote: 'Official LPDP portal deadlines follow WIB (UTC+7)',
		cutoffTimeLocal: '23:59 WIB',
		cutoffTimeAgency: '23:59 WIB',
		sprintDays: 30,
		targetWindowStartDay: 25,
		targetWindowEndDay: 28,
		blockerAlertDay: 21,
		defaultTriggerDateIso: '2027-01-15',
		defaultSimulatedTodayIso: '2026-12-21'
	},
	defaultPhaseId: 'pre_intake',
	phases: [
		{
			id: 'pre_intake',
			label: 'Pre-Registration Prep',
			heading: 'Pre-Registration Preparation',
			shortBadge: 'PREP',
			description:
				'Build IELTS/TOEFL score, shortlist LPDP-approved universities, and draft essays before portal opens.'
		},
		{
			id: 'admin_sprint',
			label: '30-Day Application Sprint',
			heading: 'LPDP Portal Submission Sprint',
			shortBadge: 'APPLY',
			description:
				'Active submission window on beasiswalpdp-terintegrasi.kemenkeu.go.id for documents, essays, and recommendation letters.',
			isSprintPhase: true
		},
		{
			id: 'selection_stage',
			label: 'SBS & Substantive Interview',
			heading: 'Scholastic Test & Interview Stage',
			shortBadge: 'STAGE 2',
			description:
				'Passed admin screening (and Sanggah if needed); preparing for Seleksi Bakat Skolastik (SBS) and panel interview.'
		},
		{
			id: 'next_batch',
			label: 'Rollover to Next Batch',
			heading: 'Next Batch Preparation',
			shortBadge: 'BATCH 2',
			description: 'Preserves test scores, essays, and prep savings for the next LPDP intake.'
		},
		{
			id: 'awardee',
			label: 'Awardee & Pre-Departure',
			heading: 'Awardee Pre-Departure (PK & LoA)',
			shortBadge: 'AWARDEE',
			description:
				'Persiapan Keberangkatan (PK), LoA Unconditional finalization, and student visa filing.',
			isCompletedPhase: true
		}
	],
	milestones: [
		{
			id: 'batch1-open',
			label: 'Indicative 2027 Batch 1 Opening',
			dateIso: '2027-01-15',
			timeNote: 'WIB (Verify official 2027 calendar)'
		},
		{
			id: 'batch1-close',
			label: 'Indicative Registration Close',
			dateIso: '2027-02-14',
			timeNote: '23:59 WIB (Verify official guidebook)'
		},
		{
			id: 'sbs-window',
			label: 'Indicative SBS / Scholastic Test',
			dateIso: '2027-04-01',
			timeNote: 'Includes mandatory SBS Simulation'
		},
		{
			id: 'batch2-open',
			label: 'Indicative Batch 2 Opening',
			dateIso: '2027-06-30',
			timeNote: 'WIB (2026 Batch 2 opened 30 Jun)'
		}
	],
	outcomeBanner: {
		titleByPhase: {
			pre_intake: 'Ready to enter the LPDP application window or update your stage?',
			admin_sprint: 'Submitted your LPDP portal application? Advance to SBS & Interview',
			selection_stage: 'Update your SBS & Substantive Interview outcome',
			next_batch: 'Ready to prepare for the next LPDP batch?'
		},
		subtitle:
			'Advance your stage when the LPDP portal opens or results are announced. You can undo or edit dates anytime in Settings.'
	},
	outcomeActions: [
		{
			id: 'start-apply',
			label: 'Portal is open — start 30-day sprint',
			fromPhases: ['pre_intake'],
			targetPhase: 'admin_sprint',
			variant: 'primary',
			requiresTriggerDate: true,
			triggerDatePrompt: 'Registration opening date (starts your 30-day submission sprint)',
			confirmLabel: 'Start Application Sprint'
		},
		{
			id: 'advance-interview',
			label: 'Passed Admin -> Move to SBS & Interview',
			fromPhases: ['pre_intake', 'admin_sprint'],
			targetPhase: 'selection_stage',
			variant: 'secondary'
		},
		{
			id: 'awardee-granted',
			label: 'Selected as LPDP Awardee',
			fromPhases: ['selection_stage'],
			targetPhase: 'awardee',
			variant: 'primary'
		},
		{
			id: 'rollover-batch',
			label: 'Target next batch instead',
			fromPhases: ['pre_intake', 'selection_stage'],
			targetPhase: 'next_batch',
			variant: 'muted'
		},
		{
			id: 'restart-batch',
			label: 'Start next batch preparation',
			fromPhases: ['next_batch'],
			targetPhase: 'pre_intake',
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
			summary:
				'Long-lead items: IELTS/TOEFL official certificate, academic transcript & diploma legalization'
		},
		{
			id: 'gate_2',
			label: 'Gate 2 · Day 11–20',
			dayRange: 'Day 11–20',
			dayStart: 11,
			dayEnd: 20,
			summary: 'Core narrative: Contribution essay, study plan, CV, and valid recommendation letters'
		},
		{
			id: 'gate_3',
			label: 'Gate 3 · Day 21–25',
			dayRange: 'Day 21–25',
			dayStart: 21,
			dayEnd: 25,
			summary:
				'Audit & consistency: LoA Unconditional check (exempts SBS), Surat Pernyataan, Zero-PII ID check'
		},
		{
			id: 'gate_4',
			label: 'Gate 4 · Day 26–28',
			dayRange: 'Day 26–28',
			dayStart: 26,
			dayEnd: 28,
			summary: 'Final upload & submit on beasiswalpdp-terintegrasi.kemenkeu.go.id before traffic peak'
		}
	],
	initialChecklist: [
		{
			id: 'lpdp-english',
			title: 'Official English Proficiency Certificate (IELTS / TOEFL iBT)',
			gate: 'gate_1',
			status: 'not_started',
			translationStatus: 'not_needed',
			translationSummary: 'Issued in English. Must be valid at registration close.',
			owner: 'Applicant',
			sourceUrl: LPDP_URLS.kebijakan,
			sourceLabel: 'LPDP Policy',
			verification: 'unverified',
			notes:
				'Verify exact Master/PhD minimum score for your track (STEM Industri Strategis / SHARE / Afirmasi) in the current Buku Panduan.'
		},
		{
			id: 'lpdp-diploma',
			title: 'Legalized Diploma & Academic Transcript',
			localTerm: 'Ijazah & Transkrip Nilai Legalisir',
			gate: 'gate_1',
			status: 'not_started',
			translationStatus: 'conditional',
			translationSummary:
				'Indonesian documents accepted by LPDP; English translation needed for overseas university LoA.',
			owner: 'Applicant',
			sourceUrl: LPDP_URLS.kebijakan,
			sourceLabel: 'LPDP Policy',
			verification: 'official',
			notes: 'Confirm GPA threshold for your chosen LPDP scholarship track in the current booklet.'
		},
		{
			id: 'lpdp-ktp',
			title: 'Indonesian National ID (KTP) & Passport',
			localTerm: 'Kartu Tanda Penduduk',
			gate: 'gate_1',
			status: 'not_started',
			translationStatus: 'not_needed',
			translationSummary: 'No translation required for LPDP portal.',
			owner: 'Applicant',
			sourceUrl: LPDP_URLS.kebijakan,
			sourceLabel: 'LPDP Policy',
			verification: 'official',
			notes: 'Ensure exact name consistency across KTP, Ijazah, and Passport.'
		},
		{
			id: 'lpdp-reco',
			title: 'Recommendation Letter (Academic or Community/Work Leader)',
			localTerm: 'Surat Rekomendasi (Online / PDF Format)',
			gate: 'gate_2',
			status: 'not_started',
			translationStatus: 'not_needed',
			translationSummary: 'Must be issued and within validity period per current LPDP booklet.',
			owner: 'Applicant',
			sourceUrl: LPDP_URLS.kebijakan,
			sourceLabel: 'LPDP Policy',
			verification: 'official',
			notes: 'Request at least 2 weeks early; confirm online recommender form rules for this batch.'
		},
		{
			id: 'lpdp-essay',
			title: 'Commitment & Contribution to Indonesia Essay + Study Plan',
			localTerm: 'Esai Komitmen Kembali & Rencana Kontribusi',
			gate: 'gate_2',
			status: 'not_started',
			translationStatus: 'not_needed',
			translationSummary: 'Written in Bahasa Indonesia or English per track rules.',
			owner: 'Applicant',
			sourceUrl: LPDP_URLS.kebijakan,
			sourceLabel: 'LPDP Policy',
			verification: 'official',
			notes: 'Align concrete post-study impact with Indonesia national priorities (STEM / SHARE) and your chosen coursework.'
		},
		{
			id: 'lpdp-loa',
			title: 'Unconditional Letter of Acceptance (Optional / Exempts SBS)',
			gate: 'gate_3',
			status: 'not_started',
			translationStatus: 'not_needed',
			translationSummary:
				'Must state full name, study level, study program, and start date matching LPDP intake rules.',
			owner: 'Applicant',
			sourceUrl: LPDP_URLS.kebijakan,
			sourceLabel: 'LPDP Policy',
			verification: 'official',
			notes:
				'Official policy: STEM Industri Strategis & SHARE applicants with a compliant LoA Unconditional skip SBS and proceed directly to Seleksi Substansi.'
		},
		{
			id: 'lpdp-statement',
			title: 'Signed Declaration Letter (Surat Pernyataan LPDP)',
			localTerm: 'Surat Pernyataan (E-Meterai / Portal)',
			gate: 'gate_3',
			status: 'not_started',
			translationStatus: 'not_needed',
			translationSummary: 'Generated or signed directly in LPDP portal.',
			owner: 'Applicant',
			sourceUrl: LPDP_URLS.pendaftaran,
			sourceLabel: 'LPDP Portal',
			verification: 'official',
			notes: 'Double-check all personal details before final digital submission.'
		},
		{
			id: 'lpdp-submit',
			title: 'Final Portal Audit & Submission (Get Registration Code)',
			gate: 'gate_4',
			status: 'not_started',
			translationStatus: 'not_needed',
			translationSummary: 'Submit 48–72 hours before closing deadline and save registration code.',
			owner: 'Applicant',
			sourceUrl: LPDP_URLS.pendaftaran,
			sourceLabel: 'LPDP Portal',
			verification: 'official',
			notes: 'Save PDF receipt of submitted application and verify registration code + recommender status.'
		}
	],
	translationGuide: {
		title: 'LPDP & Overseas University Document Standards',
		sourceUrl: LPDP_URLS.kebijakan,
		showTranslationFilters: false,
		rules: [
			'LPDP portal accepts Indonesian official documents (KTP, Ijazah, Transkrip), while overseas target universities typically require official English transcripts and diplomas.',
			'LoA Unconditional may only carry 4 permitted conditions: funding sponsor, physical diploma, physical transcript, or minor admin conditions that cannot revoke admission.',
			'Always download the latest Buku Panduan (Guidebook) for your exact track (STEM Industri Strategis, SHARE, Kemitraan/Double Degree, or Kerjasama Khusus).'
		]
	},
	money: {
		targetCurrency: 'USD',
		homeCurrency: 'IDR',
		defaultFxHomePerTarget: 16200,
		defaultBalanceTarget: 0,
		defaultDailySavingsTarget: 12,
		sampleBalanceTarget: 600,
		sampleDailySavingsTarget: 12,
		mandatoryMinTarget: 950,
		bufferTarget: 1500,
		defaultTargetDateIso: '2027-02-10',
		complianceNote:
			'LPDP is fully funded once awarded (all LPDP application services are free of charge). This tracker covers upfront out-of-pocket prep costs: English test, university application fees, document legalization/translations, and emergency buffer.',
		referenceCosts: [
			{ label: 'IELTS / TOEFL iBT official test registration', amountTarget: 240, required: true },
			{ label: 'University application fees (2–3 target schools)', amountTarget: 300, required: true },
			{ label: 'Transcript legalization, sworn translations & courier', amountTarget: 160, required: true },
			{ label: 'Passport renewal, medical check & pre-departure buffer', amountTarget: 250, required: true },
			{ label: 'Test retake / extra application safety cushion', amountTarget: 550, required: false }
		]
	},
	idCheck: {
		subtitle:
			'Verify exact name, DOB, and ID numbers across your civil records, academic transcripts, and LPDP portal.',
		documents: [
			{ id: 'ktp', label: 'KTP' },
			{ id: 'passport', label: 'Passport' },
			{ id: 'transcript', label: 'Ijazah / Transcript' },
			{ id: 'portal', label: 'LPDP / LoA' }
		],
		fields: [
			{ key: 'fullName', label: 'Full Name (exact spelling)', placeholder: 'e.g. BUDI SANTOSO' },
			{ key: 'dob', label: 'Date of Birth (YYYY-MM-DD)', placeholder: 'e.g. 2001-05-14' },
			{ key: 'nik', label: 'KTP / NIK Number', placeholder: '16-digit NIK' },
			{ key: 'passportNumber', label: 'Passport Number', placeholder: 'e.g. C1234567' }
		]
	},
	officialSources: [
		{
			id: 'lpdp-kebijakan',
			title: 'LPDP Kebijakan Umum & Selection Schedule',
			url: LPDP_URLS.kebijakan,
			lastCheckedLabel: 'Not checked live yet',
			status: 'manual_check',
			contentHash: 'pending-live-check',
			summary:
				'Official policy, STEM Industri Strategis & SHARE tracks, LoA Unconditional criteria, and SBS exemption rules.'
		},
		{
			id: 'lpdp-pendaftaran',
			title: 'LPDP Integrated Registration Portal',
			url: LPDP_URLS.pendaftaran,
			lastCheckedLabel: 'Not checked live yet',
			status: 'manual_check',
			contentHash: 'pending-live-check',
			summary: 'Official online application portal (beasiswalpdp-terintegrasi.kemenkeu.go.id).'
		},
		{
			id: 'lpdp-main',
			title: 'LPDP Official Homepage & News',
			url: LPDP_URLS.portal,
			lastCheckedLabel: 'Not checked live yet',
			status: 'manual_check',
			contentHash: 'pending-live-check',
			summary: 'Batch opening announcements, official calendar, and Buku Panduan downloads.'
		},
		{
			id: 'lpdp-faq',
			title: 'LPDP Bantuan & FAQ Center',
			url: LPDP_URLS.faq,
			lastCheckedLabel: 'Not checked live yet',
			status: 'manual_check',
			contentHash: 'pending-live-check',
			summary: 'Official clarifications on LoA rules, recommendation letters, and Sanggah appeals.'
		}
	],
	ruleVerifications: [
		{
			id: 'rv-lpdp-tracks',
			rule: 'STEM Industri Strategis & SHARE Program Tracks',
			detail:
				'Verified on lpdp.kemenkeu.go.id/beasiswa/kebijakan-umum/: 2026 Batch 2 opened Beasiswa STEM Industri Strategis, Beasiswa SHARE, Kemitraan/Double Degree, and Kerjasama Khusus.',
			status: 'official',
			sourceUrl: LPDP_URLS.kebijakan
		},
		{
			id: 'rv-lpdp-loa-sbs',
			rule: 'SBS Exemption with Compliant LoA Unconditional',
			detail:
				'Verified on LPDP Policy page: STEM Industri Strategis and SHARE applicants with a valid LoA Unconditional (or Afirmasi Disabilitas) proceed directly to Seleksi Substansi without SBS.',
			status: 'official',
			sourceUrl: LPDP_URLS.kebijakan
		},
		{
			id: 'rv-lpdp-dates',
			rule: '2027 Batch 1 & Batch 2 Calendar Dates',
			detail:
				'2027 dates shown are indicative placeholders (2026 Batch 2 ran 30 Jun – 31 Jul 2026 for Jan 2027 start). Confirm exact 2027 schedule when published on lpdp.kemenkeu.go.id.',
			status: 'assumed',
			sourceUrl: LPDP_URLS.portal
		},
		{
			id: 'rv-lpdp-ielts',
			rule: 'Track-Specific English Score & GPA Thresholds',
			detail:
				'Verify current batch Buku Panduan for exact Master/PhD IELTS/TOEFL and GPA minimums for your chosen track.',
			status: 'unverified',
			sourceUrl: LPDP_URLS.kebijakan
		}
	],
	primarySourceUrl: LPDP_URLS.kebijakan,
	primarySourceLabel: 'LPDP Policy',
	defaultKeyEventDateIso: '2027-01-10',
	keyEventLabel: 'IELTS / TOEFL Exam Date',
	postGrantReminders: [
		{
			title: 'Attend Persiapan Keberangkatan (PK) & obtain LoA Unconditional',
			detail: 'Keep your Letter of Guarantee (LoG) timeline aligned with your target university intake.'
		},
		{
			title: 'Start student visa prep 3–4 months before classes begin',
			detail: 'You can launch a companion Student Visa journey from the Template Gallery.'
		}
	]
};
