import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { app, shell } from 'electron';
import log from 'electron-log';
import type { Menubar } from 'electron-menubar';

import { APPLICATION } from '../shared/constants';
import { logError, logInfo, toError } from '../shared/logger';

/**
 * Returns true when the app is running in development mode (i.e. not packaged).
 */
export function isDevMode(): boolean {
  return !app.isPackaged;
}

/** Protocols that external links are allowed to use. */
const ALLOWED_EXTERNAL_PROTOCOLS = new Set(['http:', 'https:']);

/**
 * Validates and normalizes a URL before it is handed to the operating system.
 *
 * Only absolute HTTP(S) URLs are accepted. Relative URLs, non-web schemes
 * (e.g. `file:`, `javascript:` or custom app protocols) and URLs with embedded
 * credentials are rejected.
 *
 * @param value - The URL to validate.
 * @returns The normalized URL, or `null` when it is not safe to open.
 */
export function sanitizeExternalUrl(value: string): string | null {
  const url = URL.parse(value);

  if (!url || !ALLOWED_EXTERNAL_PROTOCOLS.has(url.protocol)) {
    return null;
  }

  if (url.hostname === '' || url.username !== '' || url.password !== '') {
    return null;
  }

  return url.href;
}

/**
 * Capture the current window contents and save a PNG file to the user's home directory.
 * The filename includes an ISO timestamp and the application name.
 * @param mb - The menubar instance whose window is captured.
 */
export function takeScreenshot(mb: Menubar) {
  const date = new Date();
  const dateStr = date.toISOString().replaceAll(':', '-');

  const capturedPicFilePath = path.join(
    os.homedir(),
    `${dateStr}-${APPLICATION.NAME}-screenshot.png`,
  );

  if (!mb.window) {
    return;
  }

  mb.window
    .capturePage()
    .then((img) => {
      fs.writeFile(capturedPicFilePath, img.toPNG(), () =>
        logInfo('takeScreenshot', `Screenshot saved ${capturedPicFilePath}`),
      );
    })
    .catch((err) => {
      logError('takeScreenshot', 'Failed to capture window', toError(err));
    });
}

/**
 * Open the directory containing the application log file in the OS file manager.
 * Logs an error if the log file path cannot be resolved.
 */
export function openLogsDirectory() {
  const logFilePath = log.transports.file?.getFile()?.path;

  if (!logFilePath) {
    logError(
      'openLogsDirectory',
      'Could not find log directory!',
      new Error('Directory not found'),
    );
    return;
  }

  const logDirectory = path.dirname(logFilePath);
  shell.openPath(logDirectory).catch((err) => {
    logError('openLogsDirectory', 'Failed to open logs directory', toError(err));
  });
}
