import { writeFile } from 'node:fs/promises';

import { runnerImport } from 'vite';

const {
  module: { configJsonSchema },
} = await runnerImport('./src/shared/configSchema.ts');
await writeFile(
  'src/shared/config.schema.json',
  JSON.stringify(configJsonSchema(), null, 2) + '\n',
);
