import schema from '../../shared/config.schema.json';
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

const settings = schema.properties.settings.properties;
const filters = schema.properties.filters.properties;

describe('portable configuration schema', () => {
  it('keeps sparse documents sparse and supports an editor schema reference', () => {
    const doc = { version: 1, $schema: './config.schema.json', settings: { playSound: false } };
    const before = structuredClone(doc);
    validateConfig(doc);
    expect(doc).toEqual(before);
    expect(() => validateConfig({ version: 1 })).not.toThrow();
  });

  it('matches every app default except the machine-local account filter and system language', () => {
    const { accounts: _accounts, ...portable } = DEFAULT_FILTERS_STATE;
    const { language, ...preferences } = settings;
    const defaults = (fields: Record<string, { default: unknown }>) =>
      Object.fromEntries(Object.entries(fields).map(([name, field]) => [name, field.default]));
    expect(defaults(preferences)).toEqual(DEFAULT_SETTINGS_STATE);
    expect(defaults(filters)).toEqual(portable);
    expect(language.enum).toEqual(SUPPORTED_LANGUAGES);
    validateConfig({ version: 1, settings: DEFAULT_SETTINGS_STATE, filters: portable });
  });

  it('tracks the supported appearance, navigation and polling controls', () => {
    expect(settings.theme.enum).toEqual(Object.values(Theme));
    expect(settings.designLanguage.enum).toEqual(Object.values(DesignLanguage));
    expect(settings.groupBy.enum).toEqual(Object.values(GroupBy));
    expect(settings.openLinks.enum).toEqual(Object.values(OpenPreference));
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
      expect(new Set(filters[key].items.enum)).toEqual(
        new Set(Object.keys(groups[key].FILTER_TYPES)),
      );
    }

    const tokens = ALL_SEARCH_QUALIFIERS.map(({ prefix }) => prefix + 'value');
    expect(() =>
      validateConfig({ version: 1, filters: { includeSearchTokens: tokens } }),
    ).not.toThrow();
  });

  it('accepts controls at their limits and portable filters from every group', () => {
    expect(() =>
      validateConfig({
        version: 1,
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
      expect(() =>
        validateConfig({ version: 1, settings: { openGitifyShortcut: shortcut } }),
      ).not.toThrow();
    }
  });

  it.each([
    null,
    [],
    {},
    { version: '1' },
    { version: 2 },
    { version: 1, $schema: 3 },
    { version: 1, settings: null },
    { version: 1, settings: { playSound: undefined } },
    { version: 1, settings: new Date() },
    { version: 1, settings: Object.create({ theme: 'DARK' }) },
    { version: 1, filters: new Map() },
    { version: 1, filters: [] },
    { version: 1, accounts: [] },
    { version: 1, settings: { reset: true } },
    { version: 1, filters: { accounts: [] } },
    JSON.parse('{"version":1,"__proto__":{"theme":"DARK"}}'),
    JSON.parse('{"version":1,"settings":{"__proto__":{}}}'),
    { version: 1, filters: { constructor: {} } },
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
    expect(() => validateConfig({ version: 1, settings: { [field]: value } })).toThrow(
      '/settings/' + field,
    );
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
    expect(() => validateConfig({ version: 1, filters: { [field]: value } })).toThrow(
      '/filters/' + field,
    );
  });

  it('keeps untrusted keys and values out of errors while identifying the invalid field', () => {
    expect(() => validateConfig({ version: 1, settings: { privateValue: true } })).not.toThrow(
      /privateValue/,
    );
    const invalid = () =>
      validateConfig({ version: 1, filters: { reasons: ['author', 'privateValue'] } });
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
    validateConfig({ version: 1, ...clean });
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
