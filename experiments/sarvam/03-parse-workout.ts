// Step 3 — the experiment that actually matters for Kratos: can sarvam-30b turn a
// Hindi/Hinglish (or Tamil/Telugu/…) gym utterance into the structured sets the
// app logs, with exercise names in canonical English?
//
// This is a standalone mirror of the parse-utterance concept — it deliberately
// does NOT import the production pipeline, so it can be reshaped freely.
//
//   npx tsx experiments/sarvam/03-parse-workout.ts                 # built-in fixtures
//   npx tsx experiments/sarvam/03-parse-workout.ts --utterance "स्क्वाट सौ किलो पाँच रेप तीन सेट"
//   npx tsx experiments/sarvam/03-parse-workout.ts --model sarvam-105b
import { z } from 'zod';
import { chat, cliFlag } from './sarvam.ts';

const Entry = z.object({
  exercise: z.string().min(1),
  weight_kg: z.number().nullable(),
  reps: z.number().int().positive().nullable(),
  sets: z.number().int().positive(),
});
const Parsed = z.object({ entries: z.array(Entry) });
type Parsed = z.infer<typeof Parsed>;

const SYSTEM_PROMPT = `You parse gym workout utterances spoken by Indian users into structured data.
The utterance may be Hindi, Hinglish, or any Indian language, in any script; exercise
names are always English (possibly with Indian pronunciation spellings).

Return ONLY a JSON object, no prose, no markdown fences:
{"entries":[{"exercise":"<canonical English exercise name>","weight_kg":<number|null>,"reps":<int|null>,"sets":<int>}]}

Rules:
- Convert spoken number words from any language: "sattar"=70, "sau"=100, "paanch"=5,
  "ढाई सौ"=250, "dedh"=1.5, etc.
- Weight is kilograms unless pounds are explicit (then convert, 1 lb = 0.45359237 kg).
- Bodyweight / no weight mentioned → weight_kg null. Sets not mentioned → 1.
- "aath aath rep, teen set" means 3 sets of 8 reps.
- Normalize exercise names to standard gym English: "lat pull" → "Lat Pulldown".`;

// Fixtures cover: Hinglish in Latin script, Devanagari, mixed-script, and a
// distributive-reps phrasing. Expected values noted for eyeballing.
const FIXTURES = [
  'bench press sattar kg ka teen set, aath aath rep', // 70kg 3×8
  'स्क्वाट सौ बीस किलो पाँच रेप दो सेट', // Squat 120kg 2×5
  'lat pulldown pachaas kg, dus rep', // 50kg 1×10
  'deadlift ek sau chalees kilo, teen rep ka ek set aur phir ek sau pachaas pe ek rep', // 140kg 1×3 + 150kg 1×1
  'push ups pandrah baar, chaar set', // bodyweight 4×15
];

function stripFences(text: string): string {
  return text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/, '')
    .trim();
}

async function parseOne(utterance: string, model: string): Promise<void> {
  console.log(`\nutterance: ${utterance}`);
  const started = Date.now();
  const res = await chat(
    [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: utterance },
    ],
    { model, temperature: 0 },
  );
  const ms = Date.now() - started;

  let parsed: Parsed;
  try {
    parsed = Parsed.parse(JSON.parse(stripFences(res.text)));
  } catch (err) {
    console.log(`  ✗ invalid output (${ms}ms): ${err instanceof Error ? err.message.slice(0, 200) : err}`);
    console.log(`  raw: ${res.text.slice(0, 300)}`);
    return;
  }
  for (const e of parsed.entries) {
    const w = e.weight_kg == null ? 'BW' : `${e.weight_kg}kg`;
    console.log(`  ✓ ${e.exercise} — ${w} × ${e.reps ?? '?'} reps × ${e.sets} sets`);
  }
  const tok = res.usage ? ` · ${res.usage.total_tokens ?? '?'} tokens` : '';
  console.log(`  (${ms}ms${tok})`);
}

async function main() {
  const model = cliFlag('model') ?? 'sarvam-30b';
  const single = cliFlag('utterance');
  const utterances = single ? [single] : FIXTURES;
  console.log(`model: ${model} — ${utterances.length} utterance(s)`);
  for (const u of utterances) await parseOne(u, model);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
