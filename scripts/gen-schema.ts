// npm run schema
// Writes app.schema.json from the rules in src/lib/schema.ts, so editors such as VS Code
// can autocomplete and check apps/*/app.json while you type.
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { appSchema } from '../src/lib/schema';

const schema = z.toJSONSchema(appSchema, { io: 'input', unrepresentable: 'any' }) as Record<string, unknown>;
const out = {
  ...schema,
  title: 'timking.org app',
  description: 'apps/<slug>/app.json. See HOW-TO.md.',
};
fs.writeFileSync(path.join(process.cwd(), 'app.schema.json'), JSON.stringify(out, null, 2) + '\n');
console.log('Wrote app.schema.json');
