import { describe, it, expect } from 'vitest';
import { nextVersion, section, dateUnreleased } from '../scripts/release.mjs';

const changelog = [
  '# Changelog',
  '',
  '## [Unreleased]',
  '',
  '### Fixed',
  '',
  '- Something.',
  '',
  '## [0.1.0] — 2026-08-17',
  '',
  'Initial release.',
  '',
].join('\n');

describe('nextVersion', () => {
  it('bumps patch, minor and major from the current version', () => {
    expect(nextVersion('1.2.3', 'patch')).toBe('1.2.4');
    expect(nextVersion('1.2.3', 'minor')).toBe('1.3.0');
    expect(nextVersion('1.2.3', 'major')).toBe('2.0.0');
  });

  it('accepts an explicit version that is after the current one', () => {
    expect(nextVersion('0.1.0', '0.10.0')).toBe('0.10.0');
  });

  it('refuses an explicit version that is not after the current one', () => {
    expect(() => nextVersion('0.2.0', '0.2.0')).toThrow('0.2.0 is not after 0.2.0');
    expect(() => nextVersion('0.10.0', '0.9.0')).toThrow('0.9.0 is not after 0.10.0');
  });

  it('refuses anything that is not a bump kind or X.Y.Z', () => {
    expect(() => nextVersion('0.1.0', 'v0.2.0')).toThrow('bump must be patch, minor, major or X.Y.Z');
  });
});

describe('section', () => {
  it('returns the body of a version up to the next heading', () => {
    expect(section(changelog, 'Unreleased')).toBe('\n### Fixed\n\n- Something.\n\n');
  });

  it('returns the last section up to the end of the file', () => {
    expect(section(changelog, '0.1.0')?.trim()).toBe('Initial release.');
  });

  it('returns undefined for a version that is not there', () => {
    expect(section(changelog, '9.9.9')).toBeUndefined();
  });
});

describe('dateUnreleased', () => {
  it('renames Unreleased to the dated version and opens an empty Unreleased above it', () => {
    const result = dateUnreleased(changelog, '0.2.0', '2026-12-22');

    expect(section(result, 'Unreleased')?.trim()).toBe('');
    expect(section(result, '0.2.0')?.trim()).toBe('### Fixed\n\n- Something.');
    expect(result).toContain('## [0.2.0] — 2026-12-22');
    expect(result.indexOf('## [Unreleased]')).toBeLessThan(result.indexOf('## [0.2.0]'));
  });

  it('refuses an empty Unreleased section', () => {
    const empty = dateUnreleased(changelog, '0.2.0', '2026-12-22');

    expect(() => dateUnreleased(empty, '0.3.0', '2026-12-23')).toThrow('nothing to release');
  });

  it('refuses a changelog without an Unreleased section', () => {
    expect(() => dateUnreleased('# Changelog\n', '0.2.0', '2026-12-22')).toThrow('no ## [Unreleased]');
  });

  it('refuses a version that already has a section', () => {
    expect(() => dateUnreleased(changelog, '0.1.0', '2026-12-22')).toThrow('already has a [0.1.0]');
  });
});
