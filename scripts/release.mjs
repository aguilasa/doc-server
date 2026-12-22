#!/usr/bin/env node
// Cut a release: bump the version and date CHANGELOG.md's [Unreleased] section.
//
// The changelog is written by hand under `## [Unreleased]`; a release renames that heading to
// `## [X.Y.Z] — YYYY-MM-DD` and opens a new empty [Unreleased] above it, so the release notes are
// the curated text, never regenerated from commits.
//
//   node scripts/release.mjs current                   # print the current version
//   node scripts/release.mjs bump patch|minor|major    # bump, date Unreleased, print the new version
//   node scripts/release.mjs bump 1.2.3 [--date D]     # same, to an explicit version
//   node scripts/release.mjs notes [X.Y.Z|Unreleased]  # print the changelog section of a version
//
// Used by .github/workflows/release.yml and the /release command; it runs the same way locally.
// The version lives only in package.json and package-lock.json, and `npm version` updates both.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const ROOT = new URL('../', import.meta.url);
const CHANGELOG = new URL('CHANGELOG.md', ROOT);
const PACKAGE_JSON = new URL('package.json', ROOT);
const SEMVER = /^\d+\.\d+\.\d+$/;
const UNRELEASED = 'Unreleased';

export function nextVersion(old, bump) {
  let next;
  if (SEMVER.test(bump)) {
    next = bump;
  } else if (bump === 'major' || bump === 'minor' || bump === 'patch') {
    const [major, minor, patch] = old.split('.').map(Number);
    next = {
      major: `${major + 1}.0.0`,
      minor: `${major}.${minor + 1}.0`,
      patch: `${major}.${minor}.${patch + 1}`,
    }[bump];
  } else {
    throw new Error(`bump must be patch, minor, major or X.Y.Z, not '${bump}'`);
  }
  if (compare(next, old) <= 0) {
    throw new Error(`${next} is not after ${old}`);
  }
  return next;
}

function compare(a, b) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  return pa[0] - pb[0] || pa[1] - pb[1] || pa[2] - pb[2];
}

// The body of `## [version]…` up to the next `## ` heading, or undefined when there is none.
export function section(text, version) {
  const escaped = version.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(`^## \\[${escaped}\\][^\\n]*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm').exec(text);
  return match ? match[1] : undefined;
}

// Renames [Unreleased] to the new version and opens an empty [Unreleased] above it.
export function dateUnreleased(text, version, date) {
  if (section(text, version) !== undefined) {
    throw new Error(`CHANGELOG.md already has a [${version}] section`);
  }
  const body = section(text, UNRELEASED);
  if (body === undefined) {
    throw new Error('CHANGELOG.md has no ## [Unreleased] section');
  }
  if (body.trim() === '') {
    throw new Error('the [Unreleased] section of CHANGELOG.md is empty: nothing to release');
  }
  return text.replace(`## [${UNRELEASED}]`, `## [${UNRELEASED}]\n\n## [${version}] — ${date}`);
}

function currentVersion() {
  return JSON.parse(readFileSync(PACKAGE_JSON, 'utf8')).version;
}

function bump(to, date) {
  const old = currentVersion();
  const version = nextVersion(old, to);
  const changelog = dateUnreleased(readFileSync(CHANGELOG, 'utf8'), version, date);
  // npm writes package.json and package-lock.json; it runs before the changelog is written, so a
  // failure here leaves nothing half-changed.
  execFileSync('npm', ['version', version, '--no-git-tag-version'], {
    cwd: ROOT,
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  writeFileSync(CHANGELOG, changelog);
  return version;
}

function notes(version) {
  const body = section(readFileSync(CHANGELOG, 'utf8'), version);
  if (body === undefined || body.trim() === '') {
    throw new Error(`CHANGELOG.md has no notes for ${version}`);
  }
  return body.trim();
}

function today() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function main(argv) {
  const [command, arg, ...rest] = argv;
  switch (command) {
    case 'current':
      return currentVersion();
    case 'bump': {
      if (arg === undefined) throw new Error('bump needs patch, minor, major or X.Y.Z');
      const dateFlag = rest.indexOf('--date');
      const date = dateFlag === -1 ? today() : rest[dateFlag + 1];
      if (date === undefined || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        throw new Error(`--date must be YYYY-MM-DD, not '${date}'`);
      }
      return bump(arg, date);
    }
    case 'notes':
      return notes(arg ?? currentVersion());
    default:
      throw new Error(`unknown command '${command ?? ''}': use current, bump or notes`);
  }
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log(main(process.argv.slice(2)));
  } catch (err) {
    console.error(`release: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}
