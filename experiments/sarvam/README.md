# Sarvam AI experiments — India-first voice + language for Kratos

Standalone sandbox for evaluating [Sarvam AI](https://www.sarvam.ai) (India's sovereign-AI
platform: Indic ASR, LLMs, translation, TTS) against the Kratos voice pipeline, which today
runs on OpenAI (`transcribe` + `parse-utterance` edge functions).

**Nothing in this folder is imported by app code.** It's `npx tsx` scripts against the
hosted Sarvam API — the same pattern as `scripts/`, but isolated so it can be reshaped or
deleted freely.

## Why Sarvam for Kratos

The target: a general Indian audience speaking Hindi/Hinglish/Tamil/… to the app, where
**exercise names are always English** but everything around them is in the user's language.
That is precisely Sarvam's home turf:

- **`saaras:v3` (ASR)** has a **`codemix` output mode** — English words stay in English/Latin
  script (the exercise names), Indic words come out in native script. It also has a
  **`translate` mode** that renders the whole utterance as English, which would let the
  existing English `parse-utterance` pipeline run **unchanged**.
- **`sarvam-30b` / `sarvam-105b` (chat LLMs)** natively handle 10+ Indic languages + English,
  via an **OpenAI-compatible** `/v1/chat/completions` — so the existing pipeline's prompt
  style ports directly.
- Data is processed in India (relevant if the audience is Indian and residency ever matters).
- Free credits on signup, no card — fine for experiments.

Current model lineup (verified 2026-08): chat = `sarvam-30b` (64K ctx) and `sarvam-105b`
(128K ctx) — **`sarvam-m` is deprecated and rejected by the API**. ASR = `saaras:v3`
(default; modes `transcribe`/`translate`/`verbatim`/`translit`/`codemix`), `saarika:v2.5`
(legacy, same-language-only). Also on the platform: translation (`/translate`),
transliteration, language-ID, and TTS (Bulbul) for a future voice-out.

## Step-by-step: from zero to a running experiment

1. **Get a key.** Sign up at [dashboard.sarvam.ai](https://dashboard.sarvam.ai) (free
   credits, no card), create an API key.
2. **Store it server-side only.** Add `SARVAM_API_KEY=...` to the repo-root `.env`
   (gitignored). Hard rule unchanged: this key never ships in client code — production use
   goes through a Supabase edge function (step 8).
3. **Smoke-test chat** (key valid, model reachable, Hinglish OK):
   `npm run sarvam:chat` (or `npx tsx experiments/sarvam/01-chat-smoke.ts`).
4. **Record 3–5 real clips** on a phone — Hinglish gym utterances like
   *"bench press sattar kg ka teen set, aath aath rep"*, one pure-Hindi, one with a
   South-Indian language if possible. Any common format works (m4a/wav/mp3/…).
5. **Run the ASR mode bakeoff:** `npx tsx experiments/sarvam/02-stt.ts clip.m4a` — prints
   the same clip through `transcribe` vs `codemix` vs `translate`. **The key decision this
   folder exists to make:**
   - `translate` wins → keep the current English parse pipeline, only swap the ASR.
   - `codemix` wins (better exercise-name fidelity) → also swap the parse LLM to
     `sarvam-30b` (step 6) so parsing reads mixed-script text natively.
6. **Parse without ASR** (cheap to iterate): `npm run sarvam:parse` runs Hinglish/Devanagari
   fixture utterances through `sarvam-30b` → strict-JSON sets (zod-validated, English
   exercise names, kg). `--utterance "..."` for your own; `--model sarvam-105b` to compare.
7. **Probe UI localization:** `npx tsx experiments/sarvam/04-translate-ui.ts --lang hi-IN`
   translates real Kratos UI strings, comparing `formal` vs `code-mixed` modes (code-mixed
   keeps gym vocabulary English). This is a one-time batch tool for building locale files —
   never a runtime call.
8. **Promotion path (when the experiment graduates):** copy `edge/transcribe-sarvam.ts` to
   `supabase/functions/transcribe-sarvam/index.ts` (its header has the deno.json + deploy
   commands), `supabase secrets set SARVAM_API_KEY=...`, deploy, and point the client's
   transcribe call at it behind a flag. Then wire the eval harness: the existing
   `bakeoff/` + `eval/` machinery is exactly what should judge Sarvam-vs-OpenAI on the
   golden set before any real switch.

### What about self-hosting the open weights?

Sarvam publishes open weights ([sarvamai on Hugging Face](https://huggingface.co/sarvamai),
runnable via vLLM); the hosted chat API also serves some third-party open models. For
*experiments* the hosted API is the right call — the interesting ASR (`saaras:v3`) is
API-only, a 30B-class model needs serious GPU to self-host, and free credits cover this
whole folder. Revisit self-hosting only if cost-at-scale or offline requirements ever
demand it.

## Files

| File | What |
|---|---|
| `sarvam.ts` | Minimal fetch-based client: `chat()`, `speechToText()`, `translate()`. No SDK, no new deps. |
| `01-chat-smoke.ts` | Key + model + Hinglish sanity check. |
| `02-stt.ts` | One clip → three saaras:v3 modes, side by side. |
| `03-parse-workout.ts` | The core experiment: Indic utterance → structured sets JSON (English exercise names, kg). |
| `04-translate-ui.ts` | Kratos UI strings → target language, formal vs code-mixed. |
| `edge/transcribe-sarvam.ts` | Copy-ready Supabase edge function sketch (auth-guarded, key server-side). |

## API cheat sheet (as used here)

- Base `https://api.sarvam.ai`, header `api-subscription-key: <key>` (chat also accepts
  `Authorization: Bearer`).
- Chat: `POST /v1/chat/completions` — OpenAI shape; extras: `reasoning_effort`,
  `wiki_grounding`.
- STT: `POST /speech-to-text` — multipart `file` + `model=saaras:v3` + optional
  `language_code` (BCP-47: `hi-IN bn-IN gu-IN kn-IN ml-IN mr-IN od-IN pa-IN ta-IN te-IN en-IN`,
  omit → auto-detect) + `mode`.
- Translate: `POST /translate` — `{ input, source_language_code, target_language_code, mode }`.

Endpoint shapes were taken from docs/search on 2026-08-25; if a request 4xxs, check
[docs.sarvam.ai](https://docs.sarvam.ai) first — the scripts print the raw error body.
