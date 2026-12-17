import { configJsonSchema } from '../../shared/configSchema';

import type { ConfigurationFile } from './file';

/** Read-only commands are available even while another instance owns the tray. */
export function configurationCommand(args: string[], file: ConfigurationFile) {
  if (args.includes('--config-path')) {
    return { output: file.filename, code: 0 };
  }
  if (args.includes('--config-schema')) {
    return { output: JSON.stringify(configJsonSchema(), null, 2), code: 0 };
  }
  if (args.includes('--config-check')) {
    const { error, detail, readOnly } = file.check();
    return {
      output: JSON.stringify({ path: file.filename, valid: !error, readOnly, error, detail }),
      code: error ? 1 : 0,
    };
  }
  return undefined;
}
