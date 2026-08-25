// Step 2 — speech-to-text bakeoff on one clip: run the same audio through the
// three saaras:v3 output modes that matter for Kratos and compare.
//
//   transcribe – original language/script, numbers normalized
//   codemix    – English words (exercise names) stay Latin, Indic words native script
//   translate  – everything as English → feeds the existing English parse pipeline
//
// Record a Hinglish clip on your phone (e.g. "bench press sattar kg ka teen set")
// and run:
//   npx tsx experiments/sarvam/02-stt.ts path/to/clip.m4a
//   npx tsx experiments/sarvam/02-stt.ts clip.m4a --mode codemix   # a single mode
//   npx tsx experiments/sarvam/02-stt.ts clip.m4a --lang hi-IN     # skip auto-detect
import { speechToText, cliFlag, type SttMode } from './sarvam.ts';

async function main() {
  const file = process.argv[2];
  if (!file || file.startsWith('--')) {
    console.error('usage: npx tsx experiments/sarvam/02-stt.ts <audio-file> [--mode m] [--lang hi-IN]');
    process.exit(1);
  }
  const languageCode = cliFlag('lang');
  const only = cliFlag('mode') as SttMode | undefined;
  const modes: SttMode[] = only ? [only] : ['transcribe', 'codemix', 'translate'];

  for (const mode of modes) {
    const started = Date.now();
    try {
      const res = await speechToText(file, { mode, languageCode });
      const ms = Date.now() - started;
      console.log(`\n[${mode}] ${ms}ms  (detected: ${res.languageCode ?? 'n/a'})`);
      console.log(`  ${res.transcript || '(empty transcript)'}`);
    } catch (err) {
      console.log(`\n[${mode}] FAILED: ${err instanceof Error ? err.message : err}`);
    }
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
