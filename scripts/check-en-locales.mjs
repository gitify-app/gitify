#!/usr/bin/env node
/**
 * Guard English defaults and translated keys, interpolation and markup.
 * Empty or key-path English values indicate a missing t() default or a
 * --trust-derived extraction that replaced the text with its key.
 *
 * Checks both namespaces by default. Pass an English resource path to
 * check its defaults independently.
 */
import { readdir, readFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const localePaths = process.argv[2]
  ? [process.argv[2]]
  : ['../src/renderer/i18n/locales/en.json', '../src/shared/i18n/locales/en/native.json'].map(
      (path) => fileURLToPath(new URL(path, import.meta.url)),
    );

function flatten(value, prefix = '', entries = {}) {
  for (const [key, child] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof child === 'string') {
      entries[path] = child;
    } else {
      flatten(child, path, entries);
    }
  }
  return entries;
}

const tokens = (value) =>
  [...value.matchAll(/{{\s*([^}]+?)\s*}}|<\/?([\w]+)\s*\/?\s*>/g)]
    .map((match) => match[0])
    .sort((a, b) => a.localeCompare(b));

for (const localePath of localePaths) {
  const source = flatten(JSON.parse(await readFile(localePath, 'utf8')));
  const namespace = basename(localePath) === 'native.json' ? 'native' : 'translation';

  const issues = [];
  for (const [key, value] of Object.entries(source)) {
    const text = value.trim();
    if (!text || text === key || text === `${namespace}:${key}`) {
      issues.push(`${key}: missing English default`);
    }
  }
  if (!process.argv[2]) {
    const translatedFiles =
      namespace === 'native'
        ? (await readdir(dirname(dirname(localePath)), { withFileTypes: true }))
            .filter((entry) => entry.isDirectory() && entry.name !== 'en')
            .map((entry) => ({
              language: entry.name,
              path: join(dirname(dirname(localePath)), entry.name, 'native.json'),
            }))
        : (await readdir(dirname(localePath), { withFileTypes: true }))
            .filter(
              (entry) => entry.isFile() && entry.name.endsWith('.json') && entry.name !== 'en.json',
            )
            .map((entry) => ({
              language: entry.name.replace(/\.json$/, ''),
              path: join(dirname(localePath), entry.name),
            }));

    for (const { language, path: translatedPath } of translatedFiles) {
      const translated = flatten(JSON.parse(await readFile(translatedPath, 'utf8')));
      for (const key of new Set([...Object.keys(source), ...Object.keys(translated)])) {
        if (!Object.hasOwn(source, key) || !Object.hasOwn(translated, key)) {
          issues.push(`${language} ${key}: locale key mismatch`);
        } else if (!translated[key].trim()) {
          issues.push(`${language} ${key}: empty translation`);
        } else if (
          JSON.stringify(tokens(source[key])) !== JSON.stringify(tokens(translated[key]))
        ) {
          issues.push(`${language} ${key}: interpolation or component tags differ`);
        }
      }
    }
  }
  if (issues.length) {
    for (const issue of issues) {
      console.error(`  - ${basename(localePath)}: ${issue}`);
    }
    process.exit(1);
  }
  console.log(`✅ ${basename(localePath)}: ${Object.keys(source).length} keys checked`);
}
