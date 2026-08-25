// Step 4 — UI localization probe: what do real Kratos strings look like in an
// Indian language when gym vocabulary must stay English? Compares 'formal' vs
// 'code-mixed' translation modes — code-mixed is the hypothesis for Kratos
// ("everything around the exercise names in the local language").
//
// This is a one-time batch tool for building locale string files, never a
// runtime dependency of the app.
//
//   npx tsx experiments/sarvam/04-translate-ui.ts                # → hi-IN
//   npx tsx experiments/sarvam/04-translate-ui.ts --lang ta-IN   # Tamil, etc.
import { translate, cliFlag } from './sarvam.ts';

// A representative slice of real Kratos UI copy (Home, logging, finish, settings).
const UI_STRINGS = [
  'Start workout',
  'Log set',
  'Next exercise',
  'Finish workout',
  '12 day streak · best 21',
  'No workouts yet. Start your first one.',
  'Weight is stored in kilograms.',
  '3 sets logged from voice · Undo',
];

async function main() {
  const lang = cliFlag('lang') ?? 'hi-IN';
  console.log(`target: ${lang}\n`);
  for (const s of UI_STRINGS) {
    console.log(`en:         ${s}`);
    for (const mode of ['formal', 'code-mixed'] as const) {
      try {
        const res = await translate(s, lang, { source: 'en-IN', mode });
        console.log(`${mode.padEnd(11)} ${res.translated}`);
      } catch (err) {
        console.log(`${mode.padEnd(11)} FAILED: ${err instanceof Error ? err.message : err}`);
      }
    }
    console.log('');
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
