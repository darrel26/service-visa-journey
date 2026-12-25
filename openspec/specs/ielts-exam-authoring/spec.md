# ielts-exam-authoring Specification

## Purpose

Raises the quality, originality, format fidelity, and audio realism of generated IELTS exams through cross-exam uniqueness checks, blind-solver answer verification, richer additive question types, pure-SVG Writing Task 1 visuals, and a local offline multi-accent TTS pipeline.

## Requirements

### Requirement: Cross-exam uniqueness and pattern diversity checks
Before publishing, the exam fidelity and publish checks SHALL compare a draft exam against already-published exams in Supabase (not only cached research scrapes) to reject high lexical/shingle overlap or near-duplicate topic keywords, and SHALL warn when the draft repeats the same question-kind distribution as recent exams of the same skill and track.

#### Scenario: Draft reuses passages or near-duplicate topic from a published exam
- **WHEN** a draft exam shares more than the allowed 8-word shingle threshold or exceeds the topic similarity threshold against any published exam
- **THEN** `check-fidelity` / `publish-exam --dry-run` fails naming the conflicting published exam slug

### Requirement: Blind-solver verification and per-answer evidence
Every newly published Reading and Listening exam bundle SHALL include an `evidence` entry (`ref` and verbatim `quote`) in `answer_key` for every question ID. The authoring workflow SHALL provide a blind-solver verification step that strips `answer_key` and `rubric_notes`, solves the exam without keys, and reports every mismatch between solver answers and `answer_key` before publishing.

#### Scenario: Publishing a new Reading exam without answer evidence
- **WHEN** `publish-exam` validates a new Reading or Listening bundle missing `answer_key.evidence[questionId]`
- **THEN** validation fails listing the missing question IDs (while already-published legacy exams remain readable)

#### Scenario: Blind solver disagrees with answer key
- **WHEN** the blind-solver verification script runs against a draft exam and produces a different answer on `q19`
- **THEN** the script exits non-zero and reports `q19` with the solver's answer, expected answer, and stored evidence for author revision

### Requirement: Additive rich question types and multi-select support
The exam payload schema and exam renderer SHALL additively support `questionGroups` for `matching_headings` (shared heading pool), `summary_completion`, `table_completion`, `flowchart_completion` (structured templates with inline answer slots), `diagram_labelling` (SVG/diagram + labelled slots), and multi-select `multiple_choice` (`maxSelections > 1`), while continuing to render all existing flat `questions[]` exams without modification.

#### Scenario: Rendering a legacy exam alongside a new rich-format exam
- **WHEN** a user opens an existing exam with flat `questions[]` and a new exam using `questionGroups`
- **THEN** both render accurately, accept answers, autosave, and submit using the same `answers` key map

### Requirement: Structured Writing Task 1 visuals
Academic Writing Task 1 prompts SHALL support an optional structured `visual` specification (`bar_chart`, `line_chart`, `pie_chart`, `table`, `process`, or `map`) rendered as crisp, accessible pure-SVG charts/diagrams or semantic HTML tables, while retaining `visualDataSummary` as an accessible fallback for screen readers and legacy exams.

#### Scenario: Rendering an Academic Writing Task 1 line chart
- **WHEN** a Writing Task 1 prompt includes a `visual` object of kind `line_chart`
- **THEN** the exam workspace renders a labelled SVG line chart with axes, legend, and units alongside a collapsible accessible data table derived from `visualDataSummary`

### Requirement: Offline, free, secure multi-accent Listening audio pipeline
The exam authoring CLI SHALL include a local-only audio renderer (`render-audio`) that synthesizes multi-speaker, multi-accent English Listening scripts (`en-GB`, `en-AU`, `en-NZ`, `en-US`) 100% offline using **Kokoro-82M** (Apache 2.0, default) or **Piper** (OHF-Voice ONNX, low-resource fallback), stitches speaker turns with realistic pauses via `ffmpeg`, uploads the resulting MP3 to the `ielts-audio` Supabase Storage bucket, and writes `audioUrl` onto each `ListeningPart`. Exams without `audioUrl` SHALL continue to fall back gracefully to browser `speechSynthesis`.

#### Scenario: Rendering and attaching offline audio to a Listening exam
- **WHEN** the owner runs `render-audio` on a Listening bundle with speaker accent tags
- **THEN** audio is synthesized locally with zero cloud-API text transmission, uploaded to `ielts-audio`, and each `ListeningPart.audioUrl` is populated with the uploaded MP3 URL
