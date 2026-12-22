import { readFileSync } from 'node:fs';
import path from 'node:path';

// The visual suite loads layers.css through its own setup, so it cannot catch this.
it('declares the cascade layer order before anything loads Primer CSS', () => {
  const entry = readFileSync(path.join(__dirname, 'index.tsx'), 'utf8');

  expect(/^import .*$/m.exec(entry)?.[0]).toBe("import './layers.css';");
});
