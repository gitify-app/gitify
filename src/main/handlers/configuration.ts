import fs from 'node:fs';
import path from 'node:path';

import { app, shell } from 'electron';
import type { Menubar } from 'electron-menubar';

import { EVENTS } from '../../shared/events';

import { getConfiguration } from '../configuration/service';
import { handleMainEvent, sendRendererEvent } from '../events';

export function registerConfigurationHandlers(mb: Menubar) {
  const service = getConfiguration();
  handleMainEvent(EVENTS.CONFIG_INITIALIZE, (_, legacy) => service.initialize(legacy));
  handleMainEvent(EVENTS.CONFIG_UPDATE, (_, { patch, previous }) =>
    service.update(patch, previous),
  );
  handleMainEvent(EVENTS.CONFIG_RELOAD, () => service.reload());
  handleMainEvent(EVENTS.CONFIG_RESET, () => service.reset());
  handleMainEvent(EVENTS.CONFIG_OPEN, async () => {
    try {
      // Resolve managed links before asking the OS to open the document.
      const target = fs.realpathSync(service.file.filename);
      if (path.extname(target).toLowerCase() !== '.json' || !fs.statSync(target).isFile()) {
        return false;
      }
      return (await shell.openPath(target)) === '';
    } catch {
      return false;
    }
  });
  handleMainEvent(EVENTS.CONFIG_REVEAL, () => {
    if (!fs.existsSync(service.file.filename)) {
      return false;
    }
    shell.showItemInFolder(service.file.filename);
    return true;
  });
  const stop = service.watch((snapshot) => {
    if (mb.window && !mb.window.isDestroyed()) {
      sendRendererEvent(mb, EVENTS.CONFIG_CHANGED, snapshot);
    }
  });
  app.once('will-quit', stop);
}
