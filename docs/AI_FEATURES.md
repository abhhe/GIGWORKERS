# KAAM-SETU — AI Features & Provider Architecture

## 1. Overview

KAAM-SETU provides optional, assistive AI features designed to reduce friction for skilled workers and customers while preserving full human control and deterministic reliability.

## 2. Implemented AI & Assistive Capabilities

1. **Natural-Language Job & Worker Search (`POST /api/v1/ai/parse-search`):**
   - Converts free-text requests (e.g., *"I need an electrician in Hyderabad tomorrow for fan installation"*) into structured discovery filters (`profession`, `skills[]`, `city`, `area`, `urgency`, `availability`, `workType`).
   - Populates editable filter controls in the UI so customers can review or adjust filters before searching.
   - Never invents missing locations or budgets; issues a clear warning when no city is specified.

2. **Worker Portfolio Description Assistant (`POST /api/v1/ai/portfolio-description`):**
   - Generates a clean, grammatical project description strictly from worker-supplied facts (`title`, `category`, `workPerformed`, `materialsUsed`, `duration`, `rawDescription`).
   - Requires explicit `consentConfirmed: true`.
   - Never auto-saves: the worker must click **Approve & Use Description** or **Restore Original** before saving.

3. **Voice-to-Profile & Voice Search Assistance (`POST /api/v1/ai/voice-parse` + `VoiceInputButton`):**
   - Uses Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) for `en-IN` and `hi-IN` after asking user permission.
   - Displays recognized text in an editable field before submission.
   - Provides a full text fallback when browsers do not support Web Speech API or microphone access is denied.

## 3. Provider Configuration & Deterministic Fallback

- **Server-side Configuration:** `GEMINI_API_KEY` (optional), `AI_MODEL` (default `gemini-2.0-flash`), `AI_TIMEOUT_MS` (default `8000`).
- **Timeouts & Retries:** `AbortController` enforces `AI_TIMEOUT_MS`; at most 1 retry on `429` or `5xx` responses.
- **Deterministic Fallback:** When `GEMINI_API_KEY` is omitted, or when the provider times out, rate-limits, or returns invalid JSON, all endpoints automatically fall back to deterministic keyword/template logic (`mode: "deterministic"`).

## 4. Known Limitations

- In the current local environment (`GEMINI_API_KEY` unset), all AI endpoints run in `deterministic` mode.
- English (`en`) and Hindi (`hi`) UI translations cover primary navigation, search, and completeness notices; secondary form labels remain in English.
