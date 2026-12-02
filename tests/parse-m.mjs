// Lexes and parses every Power Query file with Microsoft's own M parser (@microsoft/powerquery-parser).
//   npm install @microsoft/powerquery-parser && node tests/parse-m.mjs
import fs from 'node:fs';
import path from 'node:path';
import { DefaultSettings, TaskUtils } from '@microsoft/powerquery-parser';

const dir = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'power-query');
let failed = 0;
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.pq'))) {
  const task = await TaskUtils.tryLexParse(DefaultSettings, fs.readFileSync(path.join(dir, file), 'utf8'));
  if (TaskUtils.isParseStageOk(task)) console.log(`parsed ${file}`);
  else { failed += 1; console.log(`FAILED ${file}: ${task.error?.message ?? JSON.stringify(task.stage)}`); }
}
process.exit(failed ? 1 : 0);
