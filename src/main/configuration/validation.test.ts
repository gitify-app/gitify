import { configJsonSchema, configSchema } from '../../shared/configSchema';
import { SUPPORTED_LANGUAGES } from '../../shared/i18n/types';

import { Constants } from '../../renderer/constants';

import { DEFAULT_FILTERS_STATE, DEFAULT_SETTINGS_STATE } from '../../renderer/stores/defaults';

import { DesignLanguage, GroupBy, OpenPreference, Theme } from '../../renderer/types';

import {
  ALL_SEARCH_QUALIFIERS,
  issueStatusFilter,
  reasonFilter,
  reviewRequestTypeFilter,
  stateFilter,
  subjectTypeFilter,
  userTypeFilter,
} from '../../renderer/utils/notifications/filters';
import { keyboardEventToAccelerator } from '../../renderer/utils/system/keyboardShortcut';
import { sanitizeLegacy, validateConfig } from './validation';

vi.mock('../../renderer/i18n', () => ({ default: { t: (key: string) => key } }));
vi.mock('../../renderer/stores/useFiltersStore', () => ({ default: vi.fn() }));

const schema = configJsonSchema();
function properties(section: 'settings' | 'filters') {
  const group = schema.properties?.[section];
  if (typeof group !== 'object' || !group.properties) {
    throw new Error(`Missing schema properties for ${section}`);
  }
  return group.properties;
}

const settings = properties('settings');
const filters = properties('filters');

describe('portable configuration schema', () => {
  it('exports a strict Draft 7 schema for editors', () => {
    expect(schema).toMatchObject({
      $schema: 'http://json-schema.org/draft-07/schema#',
      additionalProperties: false,
      properties: {
        settings: { additionalProperties: false },
        filters: { additionalProperties: false },
      },
    });
  });

  it('keeps sparse documents sparse and supports an editor schema reference', () => {
    const doc = { $schema: './config.schema.json', settings: { playSound: false } };
    const before = structuredClone(doc);
    expect(configSchema.parse({ settings: {}, filters: {} })).toEqual({
      settings: {},
      filters: {},
    });
    expect(configSchema.parse(doc)).toEqual(before);
    validateConfig(doc);
    expect(doc).toEqual(before);
    expect(() => validateConfig({})).not.toThrow();
  });

  it('matches every app default except the machine-local account filter and system language', () => {
    const { accounts: _accounts, ...portable } = DEFAULT_FILTERS_STATE;
    const { language, ...preferences } = settings;
    expect(Object.keys(DEFAULT_SETTINGS_STATE)).toEqual(Object.keys(preferences));
    expect(Object.keys(portable)).toEqual(Object.keys(filters));
    expect(DEFAULT_SETTINGS_STATE).toMatchObject({
      theme: Theme.SYSTEM,
      playSound: true,
      openGitifyShortcut: 'CommandOrControl+Shift+Alt+G',
    });
    expect(Object.values(portable).every((values) => values.length === 0)).toBe(true);
    for (const [key, value] of Object.entries(DEFAULT_SETTINGS_STATE)) {
      expect(preferences[key]).toMatchObject({ default: value });
    }
    for (const [key, value] of Object.entries(portable)) {
      expect(filters[key]).toMatchObject({ default: value, uniqueItems: true });
    }
    expect(language).toMatchObject({ enum: SUPPORTED_LANGUAGES });
    validateConfig({ settings: DEFAULT_SETTINGS_STATE, filters: portable });
  });

  it('tracks the supported appearance, navigation and polling controls', () => {
    expect(settings).toMatchObject({
      theme: { enum: Object.values(Theme) },
      designLanguage: { enum: Object.values(DesignLanguage) },
      groupBy: { enum: Object.values(GroupBy) },
      openLinks: { enum: Object.values(OpenPreference) },
    });
    expect(settings.fetchInterval).toMatchObject({
      minimum: Constants.MIN_FETCH_NOTIFICATIONS_INTERVAL_MS,
      maximum: Constants.MAX_FETCH_NOTIFICATIONS_INTERVAL_MS,
      multipleOf: Constants.FETCH_NOTIFICATIONS_INTERVAL_STEP_MS,
    });
  });

  it('matches the available filter options and search qualifiers', () => {
    const groups = {
      userTypes: userTypeFilter,
      states: stateFilter,
      reasons: reasonFilter,
      subjectTypes: subjectTypeFilter,
      issueStatuses: issueStatusFilter,
      reviewRequestTypes: reviewRequestTypeFilter,
    };
    for (const key of Object.keys(groups) as Array<keyof typeof groups>) {
      const values = Object.keys(groups[key].FILTER_TYPES);
      expect(filters[key]).toMatchObject({ items: { enum: expect.arrayContaining(values) } });
      expect(filters[key]).toHaveProperty('items.enum.length', values.length);
    }

    const tokens = ALL_SEARCH_QUALIFIERS.map(({ prefix }) => prefix + 'value');
    expect(() => validateConfig({ filters: { includeSearchTokens: tokens } })).not.toThrow();
  });

  it('accepts controls at their limits and portable filters from every group', () => {
    expect(() =>
      validateConfig({
        settings: {
          language: 'zh-Hans',
          zoomPercentage: 120,
          notificationVolume: 0,
          fetchInterval: 3600000,
          automaticUpdates: 'disabled',
          trayIconAppearance: 'light',
        },
        filters: {
          includeSearchTokens: ['repo:gitify-app/gitify', 'org:gitify-app', 'title:修复'],
          excludeSearchTokens: ['author:renovate[bot]', 'commenter:someone'],
          states: ['open', 'draft', 'other'],
          issueStatuses: ['in_review', 'not_planned', 'other'],
          reasons: ['review_requested', 'mention', 'other'],
          subjectTypes: ['PullRequest', 'Issue', 'GitLabTodo', 'other'],
          userTypes: ['User', 'Bot', 'other'],
          reviewRequestTypes: ['direct', 'team', 'other'],
        },
      }),
    ).not.toThrow();
  });

  it('accepts accelerators produced by the keyboard recorder', () => {
    for (const code of [
      'KeyG',
      'Digit1',
      'F1',
      'F24',
      'Space',
      'Tab',
      'Minus',
      'Equal',
      'BracketLeft',
      'BracketRight',
      'Backslash',
      'Semicolon',
      'Quote',
      'Comma',
      'Period',
      'Slash',
      'Backquote',
      'IntlBackslash',
    ]) {
      const shortcut = keyboardEventToAccelerator({
        code,
        ctrlKey: true,
        shiftKey: true,
        altKey: true,
      } as KeyboardEvent);
      expect(() => validateConfig({ settings: { openGitifyShortcut: shortcut } })).not.toThrow();
    }
  });

  it.each([
    null,
    [],
    { version: 1 },
    { $schema: '' },
    { $schema: 3 },
    { settings: null },
    { settings: { playSound: undefined } },
    { settings: undefined },
    { filters: { reasons: undefined } },
    { $schema: undefined },
    { settings: new Date() },
    { settings: Object.create({ theme: 'DARK' }) },
    { filters: new Map() },
    { filters: [] },
    { accounts: [] },
    { settings: { reset: true } },
    { settings: { openAtStartup: true } },
    { filters: { accounts: [] } },
    JSON.parse('{"__proto__":{"theme":"DARK"}}'),
    JSON.parse('{"settings":{"__proto__":{}}}'),
    { filters: { constructor: {} } },
  ])('rejects invalid documents and unknown fields %#', (value) => {
    expect(() => validateConfig(value)).toThrow(/^\//);
  });

  it.each([
    ['playSound', 'false'],
    ['theme', 'dark'],
    ['language', 'es'],
    ['fetchInterval', 30000],
    ['fetchInterval', 90000],
    ['fetchInterval', 3660000],
    ['notificationVolume', 101],
    ['notificationVolume', -1],
    ['zoomPercentage', 121],
    ['zoomPercentage', -1],
    ['openGitifyShortcut', 'Shift+G'],
    ['openGitifyShortcut', 'CommandOrControl+Alt'],
    ['openGitifyShortcut', 'CommandOrControl+F25'],
    ['openGitifyShortcut', 'CommandOrControl+X+Y'],
  ])('rejects invalid settings at %s', (field, value) => {
    expect(() => validateConfig({ settings: { [field]: value } })).toThrow('/settings/' + field);
  });

  it.each([
    ['states', ['open', 'open']],
    ['states', 'open'],
    ['reasons', ['new_reason']],
    ['issueStatuses', ['unknown']],
    ['userTypes', ['Mannequin']],
    ['subjectTypes', [null]],
    ['reviewRequestTypes', ['everyone']],
    ['excludeSearchTokens', ['unqualified']],
    ['includeSearchTokens', ['title:two words']],
    ['includeSearchTokens', ['org:']],
    ['includeSearchTokens', ['repo:  ']],
    ['excludeSearchTokens', ['unknown:value']],
  ])('rejects malformed or duplicate filters at %s', (field, value) => {
    expect(() => validateConfig({ filters: { [field]: value } })).toThrow('/filters/' + field);
  });

  it('reports the constraint that an editor or agent needs to fix', () => {
    expect(() => validateConfig({ filters: { states: ['open', 'open'] } })).toThrow(
      '/filters/states must contain unique items',
    );
    expect(() => validateConfig({ settings: { fetchInterval: 90000 } })).toThrow(
      '/settings/fetchInterval must be a multiple of 60000',
    );
    expect(() => validateConfig({ settings: { notificationVolume: 101 } })).toThrow(
      '/settings/notificationVolume must be <= 100',
    );
  });

  it.each(['reasons', 'includeSearchTokens'])('stops at the first invalid item in %s', (key) => {
    const items = ['invalid', 'invalid'];
    const readNext = vi.fn(() => 'invalid');
    Object.defineProperty(items, '1', { get: readNext });
    expect(() => validateConfig({ filters: { [key]: items } })).toThrow(`/filters/${key}/0`);
    expect(readNext).not.toHaveBeenCalled();
  });

  it('keeps untrusted keys and values out of errors while identifying the invalid field', () => {
    expect(() => validateConfig({ settings: { privateValue: true } })).toThrow(
      /^\/settings contains unknown keys$/,
    );
    const invalid = () => validateConfig({ filters: { reasons: ['author', 'privateValue'] } });
    expect(invalid).toThrow('/filters/reasons/1');
    expect(invalid).not.toThrow(/privateValue/);
  });
});

describe('sanitizeLegacy', () => {
  it('imports only portable valid settings and filter entries without mutating local state', () => {
    const legacy = {
      accounts: [{ token: 'private' }],
      settings: { playSound: false, token: 'private', theme: 'DARK', zoomPercentage: -1 },
      filters: {
        accounts: ['local'],
        reasons: ['author', 'obsolete', 'author'],
        states: 'open',
        reset: [],
      },
    };
    const clean = sanitizeLegacy(legacy);
    expect(clean).toEqual({
      settings: { playSound: false, theme: 'DARK' },
      filters: { reasons: ['author'] },
    });
    expect(legacy.filters.reasons).toHaveLength(3);
    validateConfig(clean);
  });

  it.each([
    undefined,
    null,
    [],
    false,
    { settings: 'old', filters: null },
    { settings: { theme: undefined }, filters: { accounts: [] } },
  ])('ignores malformed legacy sections %#', (value) => {
    expect(sanitizeLegacy(value)).toEqual({});
  });
});
