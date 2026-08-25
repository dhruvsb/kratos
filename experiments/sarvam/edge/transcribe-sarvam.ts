// SKETCH (not deployed): a Sarvam-backed twin of supabase/functions/transcribe.
// When the experiments in this folder look good, copy this file to
// supabase/functions/transcribe-sarvam/index.ts, add a deno.json next to it:
//   { "imports": { "@supabase/supabase-js": "npm:@supabase/supabase-js@^2.110.7" } }
// then:
//   supabase secrets set SARVAM_API_KEY=...
//   supabase functions deploy transcribe-sarvam
// and point the client's transcribe call at it behind a flag. The Sarvam key
// stays server-side — same hard rule as every other model key. (Langfuse tracing
// deliberately omitted from the sketch; graft it from transcribe/index.ts when
// this is promoted.)
//
// POST { audio_base64: string, mime_type?: string, filename?: string,
//        mode?: 'transcribe' | 'codemix' | 'translate', language_code?: string }
//   → { text: string, language_code?: string, mode: string }

import { createClient } from '@supabase/supabase-js';

// Deno globals, declared narrowly so this sketch also type-checks in the app's
// Node tsc graph (unlike supabase/functions/*, experiments/ is not tsc-excluded).
declare const Deno: {
  env: { get(name: string): string | undefined };
  serve(handler: (req: Request) => Response | Promise<Response>): void;
};

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

function decodeBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });
  if (req.method !== 'POST') return json(405, { error: 'POST only' });

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const sarvamKey = Deno.env.get('SARVAM_API_KEY');
  if (!sarvamKey) return json(500, { error: 'SARVAM_API_KEY secret not configured' });

  // Auth guard: identical to transcribe — a valid user JWT is required.
  const authHeader = req.headers.get('Authorization') ?? '';
  const db = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const {
    data: { user },
    error: authError,
  } = await db.auth.getUser();
  if (authError || !user) return json(401, { error: 'not authenticated' });

  let body: {
    audio_base64?: string;
    mime_type?: string;
    filename?: string;
    mode?: string;
    language_code?: string;
  };
  try {
    body = await req.json();
  } catch {
    return json(400, { error: 'invalid JSON body' });
  }
  if (!body.audio_base64) return json(400, { error: 'audio_base64 is required' });

  // Default 'codemix': English exercise names stay Latin, surrounding speech in
  // native script — the Kratos target. 'translate' instead yields plain English
  // and lets the existing parse-utterance pipeline run unchanged.
  const mode = body.mode ?? 'codemix';
  const bytes = decodeBase64(body.audio_base64);

  const form = new FormData();
  form.append(
    'file',
    new Blob([bytes as BlobPart], { type: body.mime_type ?? 'audio/m4a' }),
    body.filename ?? 'audio.m4a',
  );
  form.append('model', 'saaras:v3');
  form.append('mode', mode);
  if (body.language_code) form.append('language_code', body.language_code);

  try {
    const res = await fetch('https://api.sarvam.ai/speech-to-text', {
      method: 'POST',
      headers: { 'api-subscription-key': sarvamKey },
      body: form,
    });
    const text = await res.text();
    if (!res.ok) {
      console.error('sarvam speech-to-text failed:', res.status, text.slice(0, 500));
      return json(502, { error: 'transcribe failed', detail: `sarvam HTTP ${res.status}` });
    }
    const out = JSON.parse(text) as { transcript?: string; language_code?: string };
    return json(200, { text: out.transcript ?? '', language_code: out.language_code, mode });
  } catch (err) {
    console.error('transcribe-sarvam failed:', err);
    return json(502, {
      error: 'transcribe failed',
      detail: err instanceof Error ? err.message : String(err),
    });
  }
});
