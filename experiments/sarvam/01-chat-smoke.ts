// Step 1 — smoke test: is the key valid, is the chat model reachable, and can it
// hold Hinglish? Run:
//   npx tsx experiments/sarvam/01-chat-smoke.ts
//   npx tsx experiments/sarvam/01-chat-smoke.ts --model sarvam-105b
import { chat, cliFlag } from './sarvam.ts';

async function main() {
  const model = cliFlag('model') ?? 'sarvam-30b';
  const res = await chat(
    [
      {
        role: 'system',
        content:
          'You are the voice of an Indian gym workout app. Reply in natural Hinglish ' +
          '(Hindi in Devanagari, gym vocabulary in English). One short sentence only.',
      },
      { role: 'user', content: 'Aaj leg day skip karne ka mann hai. Kuch bolo.' },
    ],
    { model },
  );

  console.log(`model:  ${res.model}`);
  console.log(`reply:  ${res.text.trim()}`);
  if (res.usage) {
    console.log(
      `tokens: ${res.usage.prompt_tokens ?? '?'} in / ${res.usage.completion_tokens ?? '?'} out`,
    );
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
