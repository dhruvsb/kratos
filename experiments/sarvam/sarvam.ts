// Minimal, dependency-free Sarvam AI client for the experiments in this folder.
// Plain global fetch (Node 18+, run via `npx tsx`) instead of an SDK, so every
// request shape stays visible and easy to tweak while we're still exploring the
// API. Nothing here is imported by app code — experiments only.
//
// Auth: SARVAM_API_KEY in the repo-root .env (create a key at
// https://dashboard.sarvam.ai — free credits, no card). Docs: https://docs.sarvam.ai
import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { basename, extname } from 'node:path';

const BASE = process.env.SARVAM_BASE_URL ?? 'https://api.sarvam.ai';

function apiKey(): string {
  const k = process.env.SARVAM_API_KEY;
  if (!k) {
    throw new Error(
      'SARVAM_API_KEY is not set. Create a key at https://dashboard.sarvam.ai and add ' +
        'SARVAM_API_KEY=... to the repo-root .env (gitignored, same file as the other keys).',
    );
  }
  return k;
}

async function parseResponse(res: Response, endpoint: string): Promise<unknown> {
  const text = await res.text();
  if (!res.ok) throw new Error(`${endpoint} → HTTP ${res.status}: ${text.slice(0, 600)}`);
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${endpoint} returned non-JSON: ${text.slice(0, 300)}`);
  }
}

// ---------------------------------------------------------------------------
// Chat completions — OpenAI-compatible. Models (2026-08): sarvam-30b (64K ctx),
// sarvam-105b (128K ctx). sarvam-m is deprecated and rejected by the API.
// ---------------------------------------------------------------------------

export type ChatRole = 'system' | 'user' | 'assistant';
export interface ChatMessage {
  role: ChatRole;
  content: string;
}
export interface ChatOptions {
  model?: 'sarvam-30b' | 'sarvam-105b' | (string & {});
  temperature?: number;
  maxTokens?: number;
  /** Sarvam extra: thinking budget. Omit for the default. */
  reasoningEffort?: 'low' | 'medium' | 'high';
  /** Sarvam extra: ground answers in Wikipedia. Irrelevant for parsing; off by default. */
  wikiGrounding?: boolean;
}
export interface ChatResult {
  text: string;
  model: string;
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
  raw: unknown;
}

export async function chat(messages: ChatMessage[], opts: ChatOptions = {}): Promise<ChatResult> {
  const body: Record<string, unknown> = {
    model: opts.model ?? 'sarvam-30b',
    messages,
    temperature: opts.temperature ?? 0.2,
  };
  if (opts.maxTokens != null) body.max_tokens = opts.maxTokens;
  if (opts.reasoningEffort) body.reasoning_effort = opts.reasoningEffort;
  if (opts.wikiGrounding != null) body.wiki_grounding = opts.wikiGrounding;

  const res = await fetch(`${BASE}/v1/chat/completions`, {
    method: 'POST',
    // The endpoint also accepts `Authorization: Bearer <key>` for OpenAI-compatible
    // tooling; the native header is used here to match the rest of the API.
    headers: { 'api-subscription-key': apiKey(), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = (await parseResponse(res, 'POST /v1/chat/completions')) as {
    model?: string;
    choices?: { message?: { content?: string } }[];
    usage?: ChatResult['usage'];
  };
  return {
    text: json.choices?.[0]?.message?.content ?? '',
    model: json.model ?? String(body.model),
    usage: json.usage,
    raw: json,
  };
}

// ---------------------------------------------------------------------------
// Speech-to-text — saaras:v3 (current default). `mode` picks the output style;
// for Kratos the interesting ones are:
//   transcribe – original language, formatted, numbers normalized
//   codemix    – English words stay English/Latin (exercise names!), Indic words
//                in native script
//   translate  – everything rendered as English (feeds the existing English
//                parse pipeline unchanged)
// language_code is optional BCP-47 (hi-IN, ta-IN, …); omit → auto-detect.
// ---------------------------------------------------------------------------

export type SttMode = 'transcribe' | 'translate' | 'verbatim' | 'translit' | 'codemix';
export interface SttOptions {
  model?: 'saaras:v3' | 'saarika:v2.5' | (string & {});
  languageCode?: string;
  mode?: SttMode;
}
export interface SttResult {
  transcript: string;
  languageCode?: string;
  raw: unknown;
}

const AUDIO_MIME: Record<string, string> = {
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/m4a',
  '.mp4': 'audio/mp4',
  '.aac': 'audio/aac',
  '.ogg': 'audio/ogg',
  '.opus': 'audio/opus',
  '.flac': 'audio/flac',
  '.webm': 'audio/webm',
  '.amr': 'audio/amr',
};

export async function speechToText(filePath: string, opts: SttOptions = {}): Promise<SttResult> {
  const bytes = await readFile(filePath);
  const mime = AUDIO_MIME[extname(filePath).toLowerCase()] ?? 'application/octet-stream';
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(bytes)], { type: mime }), basename(filePath));
  form.append('model', opts.model ?? 'saaras:v3');
  if (opts.languageCode) form.append('language_code', opts.languageCode);
  if (opts.mode) form.append('mode', opts.mode);

  const res = await fetch(`${BASE}/speech-to-text`, {
    method: 'POST',
    headers: { 'api-subscription-key': apiKey() },
    body: form,
  });
  const json = (await parseResponse(res, 'POST /speech-to-text')) as {
    transcript?: string;
    language_code?: string;
  };
  return { transcript: json.transcript ?? '', languageCode: json.language_code, raw: json };
}

// ---------------------------------------------------------------------------
// Translation — for one-time batch localization of UI strings (never a runtime
// dependency). `mode: 'code-mixed'` keeps English gym vocabulary in English,
// which is exactly the Kratos requirement.
// ---------------------------------------------------------------------------

export interface TranslateOptions {
  /** BCP-47 source; default 'auto' (detect). */
  source?: string;
  /** Omit → the server's current default translate model. */
  model?: string;
  mode?: 'formal' | 'modern-colloquial' | 'classic-colloquial' | 'code-mixed';
}
export interface TranslateResult {
  translated: string;
  sourceLanguageCode?: string;
  raw: unknown;
}

export async function translate(
  input: string,
  targetLanguageCode: string,
  opts: TranslateOptions = {},
): Promise<TranslateResult> {
  const body: Record<string, unknown> = {
    input,
    source_language_code: opts.source ?? 'auto',
    target_language_code: targetLanguageCode,
  };
  if (opts.model) body.model = opts.model;
  if (opts.mode) body.mode = opts.mode;

  const res = await fetch(`${BASE}/translate`, {
    method: 'POST',
    headers: { 'api-subscription-key': apiKey(), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = (await parseResponse(res, 'POST /translate')) as {
    translated_text?: string;
    source_language_code?: string;
  };
  return {
    translated: json.translated_text ?? '',
    sourceLanguageCode: json.source_language_code,
    raw: json,
  };
}

// Shared CLI helper: pull `--flag value` pairs out of argv.
export function cliFlag(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}
